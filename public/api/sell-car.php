<?php
declare(strict_types=1);

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\SMTP;

require_once __DIR__ . '/vendor/PHPMailer/src/Exception.php';
require_once __DIR__ . '/vendor/PHPMailer/src/SMTP.php';
require_once __DIR__ . '/vendor/PHPMailer/src/PHPMailer.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');

const SELL_MAIL_TO = 'post@mrbilsalg.no';
const SELL_MAX_PHOTOS = 10;
const SELL_MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const SELL_MAX_TOTAL_BYTES = 25 * 1024 * 1024;
const VEGVESEN_LOOKUP = 'https://www.vegvesen.no/kjoretoy/kjop-og-salg/kjoretoyopplysninger/sjekk-kjoretoyopplysninger/?registreringsnummer=';

final class SellCarRequestException extends RuntimeException
{
    public int $httpStatus;

    public function __construct(string $message, int $httpStatus = 400)
    {
        parent::__construct($message);
        $this->httpStatus = $httpStatus;
    }
}

function jsonResponse(int $status, array $payload): array
{
    return ['status' => $status, 'payload' => $payload];
}

function requestText(string $key, int $maxBytes, bool $required = false): string
{
    $value = $_POST[$key] ?? '';
    if (!is_string($value)) {
        throw new SellCarRequestException('Ugyldig skjemadata. Kontroller feltene og prøv igjen.');
    }
    $value = trim(str_replace("\0", '', $value));
    if (strlen($value) > $maxBytes) {
        throw new SellCarRequestException('Et av tekstfeltene er for langt.');
    }
    if ($required && $value === '') {
        throw new SellCarRequestException('Fyll ut alle obligatoriske felt.');
    }
    return $value;
}

function decodeStringList(string $key): array
{
    $raw = requestText($key, 12000);
    if ($raw === '') {
        return [];
    }
    $values = json_decode($raw, true);
    if (!is_array($values)) {
        throw new SellCarRequestException('Ugyldige valg i skjemaet.');
    }
    return array_values(array_filter($values, static fn($value): bool => is_string($value)));
}

function decodeStringMap(string $key): array
{
    $raw = requestText($key, 12000);
    if ($raw === '') {
        return [];
    }
    $values = json_decode($raw, true);
    if (!is_array($values)) {
        throw new SellCarRequestException('Ugyldige valg i skjemaet.');
    }
    return $values;
}

function cleanAllowedValues(array $input, array $allowed): array
{
    $result = [];
    foreach ($allowed as $key => $values) {
        $value = $input[$key] ?? '';
        if (!is_string($value) || !in_array($value, $values, true)) {
            $value = '';
        }
        if ($value !== '') {
            $result[$key] = $value;
        }
    }
    return $result;
}

function htmlEscape(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function htmlMultiline(string $value): string
{
    return nl2br(htmlEscape($value), false);
}

function postSizeLimit(string $value): int
{
    $value = trim($value);
    if ($value === '') {
        return 0;
    }
    $unit = strtolower(substr($value, -1));
    $number = (int) $value;
    return match ($unit) {
        'g' => $number * 1024 * 1024 * 1024,
        'm' => $number * 1024 * 1024,
        'k' => $number * 1024,
        default => $number,
    };
}

function enforceSameOrigin(): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if (!is_string($origin) || $origin === '') {
        return;
    }
    $originHost = parse_url($origin, PHP_URL_HOST);
    $requestHost = parse_url('https://' . ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST);
    if (!is_string($originHost) || !is_string($requestHost)
        || !hash_equals(strtolower($requestHost), strtolower($originHost))) {
        throw new SellCarRequestException('Forespørselen kunne ikke bekreftes. Oppdater siden og prøv igjen.', 403);
    }
}

function checkRateLimit(): void
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    if (!is_string($ip) || $ip === '') {
        $ip = 'unknown';
    }
    // Store only a one-way, date-scoped hash; never persist the raw IP address.
    $key = hash('sha256', date('Y-m-d') . '|' . $ip);
    $path = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'mrbilsalg-sell-' . $key . '.json';
    $handle = @fopen($path, 'c+');
    if ($handle === false) {
        // If the host disallows temporary rate-limit files, continue without blocking a valid request.
        return;
    }
    try {
        if (!flock($handle, LOCK_EX)) {
            return;
        }
        $contents = stream_get_contents($handle);
        $state = json_decode(is_string($contents) ? $contents : '', true);
        $count = is_array($state) && isset($state['count']) ? (int) $state['count'] : 0;
        $updatedAt = is_array($state) && isset($state['updated']) ? (int) $state['updated'] : 0;
        if (time() - $updatedAt > 3600) {
            $count = 0;
        }
        if ($count >= 5) {
            throw new SellCarRequestException('For mange forsøk fra nettverket ditt. Vent litt, eller kontakt oss direkte.', 429);
        }
        $count++;
        rewind($handle);
        ftruncate($handle, 0);
        fwrite($handle, json_encode(['count' => $count, 'updated' => time()]));
        fflush($handle);
        @chmod($path, 0600);
    } finally {
        flock($handle, LOCK_UN);
        fclose($handle);
    }
}

function normalizePhotos(array &$temporaryFiles): array
{
    if (!isset($_FILES['photos'])) {
        return [];
    }
    $files = $_FILES['photos'];
    if (!is_array($files) || !isset($files['name'], $files['tmp_name'], $files['error'], $files['size'])
        || !is_array($files['name']) || !is_array($files['tmp_name'])
        || !is_array($files['error']) || !is_array($files['size'])) {
        throw new SellCarRequestException('Bildefilene kunne ikke leses. Velg bildene på nytt.');
    }
    if (count($files['name']) > SELL_MAX_PHOTOS) {
        throw new SellCarRequestException('Du kan laste opp maksimalt 10 bilder.');
    }

    $allowedMimes = ['image/jpeg' => true, 'image/png' => true, 'image/webp' => true];
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $totalBytes = 0;
    $result = [];
    foreach ($files['name'] as $index => $originalName) {
        $error = (int) ($files['error'][$index] ?? UPLOAD_ERR_NO_FILE);
        if ($error === UPLOAD_ERR_NO_FILE) {
            continue;
        }
        if ($error !== UPLOAD_ERR_OK) {
            throw new SellCarRequestException('En bildefil ble ikke lastet opp. Velg færre eller mindre bilder og prøv igjen.');
        }
        $tmpName = $files['tmp_name'][$index] ?? '';
        $size = (int) ($files['size'][$index] ?? 0);
        if (!is_string($tmpName) || !is_uploaded_file($tmpName) || $size < 1 || $size > SELL_MAX_PHOTO_BYTES) {
            throw new SellCarRequestException('Hvert bilde må være mindre enn 8 MB.');
        }
        $totalBytes += $size;
        if ($totalBytes > SELL_MAX_TOTAL_BYTES) {
            throw new SellCarRequestException('Samlet bildestørrelse kan ikke overstige 25 MB.');
        }
        $mime = $finfo->file($tmpName);
        $imageInfo = @getimagesize($tmpName);
        if (!is_string($mime) || !isset($allowedMimes[$mime]) || !is_array($imageInfo)
            || ($imageInfo['mime'] ?? '') !== $mime) {
            throw new SellCarRequestException('Bruk kun ekte JPG-, PNG- eller WebP-bilder.');
        }
        $width = (int) ($imageInfo[0] ?? 0);
        $height = (int) ($imageInfo[1] ?? 0);
        if ($width < 1 || $height < 1 || $width > 8000 || $height > 8000 || $width * $height > 20000000) {
            throw new SellCarRequestException('Et bilde har for høy oppløsning. Velg et mindre bilde.');
        }
        if (!function_exists('imagecreatefromstring') || !function_exists('imagejpeg')) {
            throw new SellCarRequestException('Bildebehandling er ikke tilgjengelig på serveren. Kontakt oss direkte.', 503);
        }
        $contents = @file_get_contents($tmpName);
        $source = is_string($contents) ? @imagecreatefromstring($contents) : false;
        if ($source === false) {
            throw new SellCarRequestException('Et bilde kunne ikke behandles. Velg et annet bilde.');
        }
        $maxDimension = 1800;
        $scale = min(1, $maxDimension / max($width, $height));
        $outWidth = max(1, (int) round($width * $scale));
        $outHeight = max(1, (int) round($height * $scale));
        $optimized = imagecreatetruecolor($outWidth, $outHeight);
        if ($optimized === false) {
            imagedestroy($source);
            throw new SellCarRequestException('Et bilde kunne ikke behandles. Prøv igjen med et mindre bilde.');
        }
        $white = imagecolorallocate($optimized, 255, 255, 255);
        imagefill($optimized, 0, 0, $white);
        imagecopyresampled($optimized, $source, 0, 0, 0, 0, $outWidth, $outHeight, $width, $height);
        imagedestroy($source);

        $safePath = tempnam(sys_get_temp_dir(), 'mrbsell-photo-');
        if (!is_string($safePath)) {
            imagedestroy($optimized);
            throw new SellCarRequestException('Serveren kunne ikke behandle bildene. Prøv igjen senere.', 503);
        }
        $temporaryFiles[] = $safePath;
        $saved = imagejpeg($optimized, $safePath, 82);
        imagedestroy($optimized);
        if (!$saved) {
            throw new SellCarRequestException('Et bilde kunne ikke behandles. Velg et annet bilde.');
        }
        $number = count($result) + 1;
        $result[] = [
            'path' => $safePath,
            'cid' => 'carphoto' . $number . '.' . bin2hex(random_bytes(8)) . '@mrbilsalg.no',
            'name' => 'Bilbilde ' . $number . '.jpg',
        ];
    }
    return $result;
}

function smtpConfiguration(): array
{
    $documentRoot = $_SERVER['DOCUMENT_ROOT'] ?? '';
    if (!is_string($documentRoot) || $documentRoot === '') {
        throw new RuntimeException('Missing document root');
    }
    $configPath = dirname(rtrim($documentRoot, DIRECTORY_SEPARATOR)) . DIRECTORY_SEPARATOR . 'mrbilsalg-sell-car.config.php';
    if (!is_file($configPath) || !is_readable($configPath)) {
        throw new RuntimeException('SMTP configuration is missing');
    }
    $config = require $configPath;
    if (!is_array($config)) {
        throw new RuntimeException('SMTP configuration is invalid');
    }
    $required = ['smtp_host', 'smtp_port', 'smtp_username', 'smtp_password', 'smtp_secure'];
    foreach ($required as $key) {
        if (!isset($config[$key]) || !is_scalar($config[$key]) || trim((string) $config[$key]) === '') {
            throw new RuntimeException('SMTP configuration is incomplete');
        }
    }
    $secure = strtolower(trim((string) $config['smtp_secure']));
    $port = (int) $config['smtp_port'];
    if (!in_array($secure, ['ssl', 'tls'], true) || $port < 1 || $port > 65535) {
        throw new RuntimeException('SMTP transport configuration is invalid');
    }
    $username = trim((string) $config['smtp_username']);
    if (!filter_var($username, FILTER_VALIDATE_EMAIL)) {
        throw new RuntimeException('SMTP username must be an email address');
    }
    return [
        'smtp_host' => trim((string) $config['smtp_host']),
        'smtp_port' => $port,
        'smtp_username' => $username,
        'smtp_password' => (string) $config['smtp_password'],
        'smtp_secure' => $secure,
    ];
}

function renderEmail(array $data, array $photos): string
{
    $lookup = VEGVESEN_LOOKUP . rawurlencode($data['registration']);
    $tableRow = static function (string $label, string $value): string {
        return '<tr><th align="left" valign="top" style="width:34%;padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#475569;font-size:13px">'
            . htmlEscape($label) . '</th><td valign="top" style="padding:10px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:14px">'
            . ($value !== '' ? $value : '<span style="color:#94a3b8">Ikke oppgitt</span>') . '</td></tr>';
    };

    $html = '<!doctype html><html lang="no"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>'
        . '<body style="margin:0;padding:24px;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a">'
        . '<div style="max-width:720px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:18px;overflow:hidden">'
        . '<div style="padding:24px 28px;background:#020617;color:#fff"><p style="margin:0 0 8px;color:#22d3ee;font-size:12px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase">MR Bilsalg AS</p>'
        . '<h1 style="margin:0;font-size:24px;line-height:1.25">Ny forespørsel om bil</h1><p style="margin:8px 0 0;color:#cbd5e1">Registreringsnummer: <strong style="color:#fff">' . htmlEscape($data['registration']) . '</strong></p></div>'
        . '<div style="padding:24px 28px"><h2 style="margin:0 0 12px;font-size:17px">Bilopplysninger</h2>'
        . '<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse">'
        . $tableRow('Registreringsnummer', '<a href="' . htmlEscape($lookup) . '" style="color:#0891b2">' . htmlEscape($data['registration']) . ' – åpne hos Statens vegvesen</a>')
        . $tableRow('Kilometerstand', htmlEscape(number_format((int) $data['mileage'], 0, ',', ' ') . ' km'))
        . $tableRow('Kommentar om bilen', htmlMultiline($data['comment']))
        . '</table>';

    $equipment = $data['equipment'] ? htmlEscape(implode(', ', $data['equipment'])) : '';
    $html .= '<h2 style="margin:26px 0 12px;font-size:17px">Utstyr og tilstand</h2>'
        . '<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse">'
        . $tableRow('Valgt utstyr / opplysninger', $equipment);
    foreach ($data['conditionLabels'] as $key => $label) {
        $html .= $tableRow($label, htmlEscape($data['conditions'][$key] ?? ''));
    }
    foreach ($data['historyLabels'] as $key => $label) {
        $html .= $tableRow($label, htmlEscape($data['history'][$key] ?? ''));
    }
    $html .= $tableRow('Hvem har pant/heftelse?', htmlMultiline($data['lienDetails']))
        . $tableRow('Skader eller mangler', htmlMultiline($data['damageDetails']))
        . '</table><h2 style="margin:26px 0 12px;font-size:17px">Kontaktinformasjon</h2>'
        . '<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse">'
        . $tableRow('Navn', htmlEscape($data['fullName']))
        . $tableRow('Mobilnummer', '<a href="tel:' . htmlEscape(preg_replace('/[^0-9+]/', '', $data['phone'])) . '" style="color:#0891b2">' . htmlEscape($data['phone']) . '</a>')
        . $tableRow('E-post', $data['email'] !== '' ? '<a href="mailto:' . htmlEscape($data['email']) . '" style="color:#0891b2">' . htmlEscape($data['email']) . '</a>' : '')
        . '</table>';

    if ($photos) {
        $html .= '<h2 style="margin:26px 0 12px;font-size:17px">Bilder (' . count($photos) . ')</h2>'
            . '<table role="presentation" cellpadding="4" cellspacing="0" style="width:100%;border-collapse:collapse">';
        foreach (array_chunk($photos, 2) as $row) {
            $html .= '<tr>';
            foreach ($row as $photo) {
                $html .= '<td valign="top" style="width:50%;padding:4px"><img src="cid:' . htmlEscape($photo['cid'])
                    . '" alt="' . htmlEscape($photo['name']) . '" style="display:block;width:100%;max-width:320px;height:auto;border-radius:10px;border:1px solid #e2e8f0"></td>';
            }
            if (count($row) === 1) {
                $html .= '<td style="width:50%">&nbsp;</td>';
            }
            $html .= '</tr>';
        }
        $html .= '</table>';
    } else {
        $html .= '<p style="margin-top:26px;color:#64748b;font-size:14px">Ingen bilder ble lagt ved.</p>';
    }
    $html .= '</div><div style="padding:16px 28px;background:#f8fafc;color:#64748b;font-size:12px;line-height:1.5">'
        . 'Sendt fra skjemaet «Selg din bil» på mrbilsalg.no. Bildene er optimalisert og lagt ved inline i denne e-posten.'
        . '</div></div></body></html>';
    return $html;
}

function plainEmail(array $data, array $photos): string
{
    $lines = [
        'NY BILFORESPØRSEL — MR BILSALG AS',
        '',
        'REGISTRERINGSNUMMER: ' . $data['registration'],
        'Opplysninger hos Statens vegvesen: ' . VEGVESEN_LOOKUP . rawurlencode($data['registration']),
        'Kilometerstand: ' . number_format((int) $data['mileage'], 0, ',', ' ') . ' km',
        'Kommentar: ' . ($data['comment'] !== '' ? $data['comment'] : 'Ikke oppgitt'),
        '',
        'UTSTYR: ' . ($data['equipment'] ? implode(', ', $data['equipment']) : 'Ikke oppgitt'),
    ];
    foreach ($data['conditionLabels'] as $key => $label) {
        $lines[] = $label . ': ' . ($data['conditions'][$key] ?? 'Ikke oppgitt');
    }
    foreach ($data['historyLabels'] as $key => $label) {
        $lines[] = $label . ': ' . ($data['history'][$key] ?? 'Ikke oppgitt');
    }
    $lines = array_merge($lines, [
        'Heftelser – detaljer: ' . ($data['lienDetails'] !== '' ? $data['lienDetails'] : 'Ikke oppgitt'),
        'Skader/mangler: ' . ($data['damageDetails'] !== '' ? $data['damageDetails'] : 'Ikke oppgitt'),
        '',
        'KONTAKT',
        'Navn: ' . $data['fullName'],
        'Mobil: ' . $data['phone'],
        'E-post: ' . ($data['email'] !== '' ? $data['email'] : 'Ikke oppgitt'),
        'Bilder lagt ved: ' . count($photos),
    ]);
    return implode("\n", $lines);
}

function handleSellCarRequest(): array
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        return jsonResponse(405, ['ok' => false, 'error' => 'Denne forespørselen støttes ikke.']);
    }
    try {
        enforceSameOrigin();
        $contentLength = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
        $postLimit = postSizeLimit((string) ini_get('post_max_size'));
        if ($postLimit > 0 && $contentLength > $postLimit) {
            throw new SellCarRequestException('Forespørselen er for stor. Reduser antall eller størrelse på bildene.', 413);
        }
        if (!empty($_POST['website'] ?? '')) {
            // Quietly discard bot submissions without revealing the honeypot.
            return jsonResponse(200, ['ok' => true]);
        }
        $startedAt = filter_var($_POST['startedAt'] ?? null, FILTER_VALIDATE_INT);
        if ($startedAt !== false && $startedAt !== null && (int) floor(microtime(true) * 1000) - $startedAt < 1500) {
            throw new SellCarRequestException('Vent et øyeblikk og prøv å sende inn skjemaet på nytt.');
        }

        $registration = strtoupper((string) preg_replace('/[^A-Z0-9]/i', '', requestText('registration', 20, true)));
        if (!preg_match('/^[A-Z]{2}[0-9]{5}$/', $registration)) {
            throw new SellCarRequestException('Registreringsnummeret må bestå av to bokstaver og fem tall.');
        }
        $mileageText = requestText('mileage', 12, true);
        if (!preg_match('/^[0-9]{1,7}$/', $mileageText) || (int) $mileageText > 2000000) {
            throw new SellCarRequestException('Fyll inn en gyldig kilometerstand.');
        }
        $fullName = requestText('fullName', 600, true);
        if (strlen($fullName) < 2) {
            throw new SellCarRequestException('Fyll inn fullt navn.');
        }
        $phone = requestText('phone', 80, true);
        $phoneDigits = preg_replace('/\D/', '', $phone);
        if (!is_string($phoneDigits) || strlen($phoneDigits) < 6 || strlen($phoneDigits) > 15) {
            throw new SellCarRequestException('Fyll inn et gyldig mobilnummer.');
        }
        $email = requestText('email', 254);
        if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new SellCarRequestException('Kontroller e-postadressen.');
        }
        if (($_POST['contactConsent'] ?? '') !== '1') {
            throw new SellCarRequestException('Bekreft at MR Bilsalg kan kontakte deg om henvendelsen.');
        }

        $equipmentWhitelist = [
            'Vinterhjul følger med', 'Sommerhjul følger med', '2 originalnøkler',
            'Servicehefte / servicehistorikk', 'Hengerfeste', 'Ladekabel følger med (elbil)',
            'Tidligere kollisjonsskadet', 'Kjente skader eller mangler',
        ];
        $equipment = array_values(array_intersect(decodeStringList('equipment'), $equipmentWhitelist));
        $conditionLabels = [
            'body' => 'Karosseri og lakk', 'tires' => 'Dekk og hjul', 'engine' => 'Motor',
            'transmission' => 'Girkasse / clutch', 'glass' => 'Glass', 'interior' => 'Interiør', 'exhaust' => 'Eksosanlegg',
        ];
        $conditionValues = ['Svært god', 'God', 'Normal bruksslitasje', 'Bør undersøkes', 'Ukjent'];
        $conditions = cleanAllowedValues(decodeStringMap('conditions'), array_fill_keys(array_keys($conditionLabels), $conditionValues));
        $historyLabels = [
            'mileageAccurate' => 'Er kilometerstanden korrekt?', 'serviceHistory' => 'Finnes servicehistorikk?',
            'boughtNew' => 'Kjøpte du bilen ny?', 'rentalHistory' => 'Har bilen vært leasing- eller leiebil?',
            'equipmentWorks' => 'Fungerer utstyr og tilbehør?',
            'accidentHistory' => 'Har bilen vært skadet i en ulykke?', 'paintWork' => 'Har bilen hatt lakkarbeid?',
            'liens' => 'Er det heftelser på bilen?', 'salvageTitle' => 'Har bilen vært kondemnert / gjenoppbygd?',
        ];
        $history = cleanAllowedValues(decodeStringMap('history'), array_fill_keys(array_keys($historyLabels), ['Ja', 'Nei', 'Ukjent']));
        $data = [
            'registration' => $registration,
            'mileage' => $mileageText,
            'comment' => requestText('comment', 12000),
            'equipment' => $equipment,
            'conditions' => $conditions,
            'history' => $history,
            'conditionLabels' => $conditionLabels,
            'historyLabels' => $historyLabels,
            'lienDetails' => requestText('lienDetails', 1000),
            'damageDetails' => requestText('damageDetails', 12000),
            'fullName' => $fullName,
            'phone' => $phone,
            'email' => $email,
        ];

        checkRateLimit();
        $temporaryFiles = [];
        try {
            $photos = normalizePhotos($temporaryFiles);
            $config = smtpConfiguration();
            $mail = new PHPMailer(true);
            $mail->isSMTP();
            $mail->Host = $config['smtp_host'];
            $mail->SMTPAuth = true;
            $mail->Username = $config['smtp_username'];
            $mail->Password = $config['smtp_password'];
            $mail->SMTPSecure = $config['smtp_secure'] === 'ssl'
                ? PHPMailer::ENCRYPTION_SMTPS : PHPMailer::ENCRYPTION_STARTTLS;
            $mail->Port = $config['smtp_port'];
            $mail->Timeout = 25;
            $mail->SMTPDebug = SMTP::DEBUG_OFF;
            $mail->CharSet = PHPMailer::CHARSET_UTF8;
            $mail->Encoding = PHPMailer::ENCODING_BASE64;
            $mail->setFrom($config['smtp_username'], 'MR Bilsalg AS');
            $mail->addAddress(SELL_MAIL_TO, 'MR Bilsalg AS');
            if ($email !== '') {
                $mail->addBCC($email, $fullName);
                $mail->addReplyTo($email, $fullName);
            }
            foreach ($photos as $photo) {
                $mail->addEmbeddedImage($photo['path'], $photo['cid'], $photo['name'], 'base64', 'image/jpeg');
            }
            $mail->isHTML(true);
            $mail->Subject = 'Ny bilforespørsel – ' . $registration;
            $mail->Body = renderEmail($data, $photos);
            $mail->AltBody = plainEmail($data, $photos);
            $mail->send();
            return jsonResponse(200, ['ok' => true]);
        } catch (SellCarRequestException $exception) {
            return jsonResponse($exception->httpStatus, ['ok' => false, 'error' => $exception->getMessage()]);
        } catch (Throwable $exception) {
            $mailDiagnostic = isset($mail) && $mail instanceof PHPMailer ? $mail->ErrorInfo : $exception->getMessage();
            error_log('[sell-car] Submission could not be delivered (' . get_class($exception) . '): ' . $mailDiagnostic);
            return jsonResponse(503, ['ok' => false, 'error' => 'Vi fikk ikke sendt forespørselen akkurat nå. Prøv igjen senere, eller kontakt post@mrbilsalg.no.']);
        } finally {
            foreach ($temporaryFiles as $path) {
                if (is_file($path)) {
                    @unlink($path);
                }
            }
        }
    } catch (SellCarRequestException $exception) {
        return jsonResponse($exception->httpStatus, ['ok' => false, 'error' => $exception->getMessage()]);
    } catch (Throwable $exception) {
        error_log('[sell-car] Request rejected (' . get_class($exception) . ').');
        return jsonResponse(500, ['ok' => false, 'error' => 'Skjemaet kunne ikke behandles akkurat nå. Prøv igjen senere.']);
    }
}

$response = handleSellCarRequest();
http_response_code($response['status']);
echo json_encode($response['payload'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
