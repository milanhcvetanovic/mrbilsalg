<?php
/**
 * MR BILSALG AS — FINN.no listings proxy.
 *
 * GET /api/cars.php          List this dealer's active cars (one preview image per car).
 * GET /api/cars.php?id=123   Load an active car's gallery and specifications.
 * GET /api/cars.php?id=123&summary=1   Load the gearbox label only.
 *
 * Place mrbilsalg-finn.config.php ONE LEVEL ABOVE public_html (see README.md),
 * or configure the FINN_API_KEY environment variable. Never commit the key.
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

const FINN_ORG_ID = '559131';
const FINN_FEED_TTL = 600;     // 10 minutes
const FINN_GALLERY_TTL = 3600; // 1 hour
const ATOM_NS = 'http://www.w3.org/2005/Atom';
const FINN_NS = 'http://xmlns.finn.no/atom-ad-extensions/1.0';
const MEDIA_NS = 'http://search.yahoo.com/mrss/';

function sendJson(array $data, int $status = 200): void
{
    http_response_code($status);
    header('Cache-Control: ' . ($status === 200 ? 'public, max-age=60' : 'no-store'));
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function getApiKey(): string
{
    $key = getenv('FINN_API_KEY');
    if (is_string($key) && trim($key) !== '') {
        return trim($key);
    }

    // DOCUMENT_ROOT is public_html for both / and /test/ installations.
    $documentRoot = $_SERVER['DOCUMENT_ROOT'] ?? '';
    if (!is_string($documentRoot) || $documentRoot === '') {
        return '';
    }
    $configFile = dirname(rtrim($documentRoot, DIRECTORY_SEPARATOR)) . '/mrbilsalg-finn.config.php';
    if (!is_file($configFile)) {
        return '';
    }

    $config = require $configFile;
    return is_array($config) && isset($config['api_key']) && is_string($config['api_key'])
        ? trim($config['api_key']) : '';
}

function cachePath(string $name): string
{
    // Per-installation prefix; neither the API key nor API response goes in the path.
    return sys_get_temp_dir() . '/mrbilsalg-finn-' . hash('sha256', __FILE__) . '-' . $name . '.json';
}

function readCache(string $name, int $ttl): ?array
{
    $path = cachePath($name);
    if (!is_file($path) || time() - (int) @filemtime($path) >= $ttl) {
        return null;
    }
    $data = json_decode((string) @file_get_contents($path), true);
    return is_array($data) ? $data : null;
}

function saveCache(string $name, array $data): void
{
    $path = cachePath($name);
    // An atomic rename avoids serving a partially-written feed to simultaneous visitors.
    $temp = $path . '-' . bin2hex(random_bytes(4));
    $encoded = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($encoded === false || @file_put_contents($temp, $encoded, LOCK_EX) === false) {
        @unlink($temp);
        return;
    }
    @chmod($temp, 0600);
    if (!@rename($temp, $path)) {
        @unlink($temp);
    }
}

function isFinnApiUrl(string $url): bool
{
    $parts = parse_url($url);
    return is_array($parts)
        && ($parts['scheme'] ?? '') === 'https'
        && in_array(strtolower($parts['host'] ?? ''), ['cache.api.finn.no', 'api.finn.no'], true)
        && !isset($parts['port'])
        && strpos($parts['path'] ?? '', '/iad/') === 0;
}

function finnGet(string $url, string $apiKey): string
{
    if (!isFinnApiUrl($url)) {
        throw new RuntimeException('Invalid FINN API URL');
    }
    $ch = curl_init($url);
    if ($ch === false) {
        throw new RuntimeException('Could not initialize cURL');
    }
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => false, // Do not send the API key to redirect destinations.
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_HTTPHEADER => [
            'x-FINN-apikey: ' . $apiKey,
            'Accept: application/atom+xml',
        ],
    ]);
    $response = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_error($ch);
    curl_close($ch);
    if ($response === false) {
        throw new RuntimeException('FINN transport error: ' . $curlError);
    }
    if ($status !== 200) {
        throw new RuntimeException('FINN returned HTTP ' . $status, $status);
    }
    return $response;
}

function atomXml(string $response): SimpleXMLElement
{
    $old = libxml_use_internal_errors(true);
    try {
        $xml = simplexml_load_string($response, 'SimpleXMLElement', LIBXML_NONET);
    } finally {
        libxml_clear_errors();
        libxml_use_internal_errors($old);
    }
    if ($xml === false) {
        throw new RuntimeException('FINN returned invalid XML');
    }
    $xml->registerXPathNamespace('atom', ATOM_NS);
    $xml->registerXPathNamespace('finn', FINN_NS);
    $xml->registerXPathNamespace('media', MEDIA_NS);
    return $xml;
}

function xpathValue(SimpleXMLElement $node, string $query): string
{
    $matches = $node->xpath($query);
    return $matches && isset($matches[0]) ? trim((string) $matches[0]) : '';
}

function imagesFromEntry(SimpleXMLElement $entry): array
{
    $images = [];
    $nodes = $entry->xpath('./media:content[@medium="image"]');
    foreach ($nodes ?: [] as $node) {
        $url = trim((string) $node['url']);
        // Images are served directly from FINN's CDN, never through our PHP proxy.
        $parts = parse_url($url);
        if (is_array($parts) && ($parts['scheme'] ?? '') === 'https'
            && in_array(strtolower($parts['host'] ?? ''), ['images.finncdn.no', 'finncdn.no'], true)) {
            $images[] = $url;
        }
    }
    return array_values(array_unique($images));
}

function detailField(SimpleXMLElement $entry, string $name): string
{
    // $name is used only with fixed, internal field names, never user input.
    return xpathValue($entry, './finn:adata/finn:field[@name="' . $name . '"]/@value');
}

function formattedNumber(string $value, string $unit = ''): string
{
    return is_numeric($value)
        ? number_format((float) $value, 0, ',', ' ') . $unit
        : '';
}

function adSpecifications(SimpleXMLElement $entry): array
{
    $engine = './finn:adata/finn:field[@name="engine"]/finn:field';
    $weight = './finn:adata/finn:field[@name="weight"]/finn:field';
    $price = './finn:adata/finn:price';
    $volume = xpathValue($entry, $engine . '[@name="volume"]/@value');

    // FINN's Atom fields are optional; emit only values actually present in the ad.
    // Labels match the public FINN listing, but no content is scraped from its HTML.
    $fields = [
        ['Omregistrering', formattedNumber(xpathValue($entry, $price . '[@name="registration_tax"]/@value'), ' kr')],
        ['Pris ekskl. omreg.', formattedNumber(xpathValue($entry, $price . '[@name="net"]/@value'), ' kr')],
        ['Merke', detailField($entry, 'make')],
        ['Modell', detailField($entry, 'model')],
        ['Modellår', detailField($entry, 'year')],
        ['Karosseri', detailField($entry, 'body_type')],
        ['Drivstoff', xpathValue($entry, $engine . '[@name="fuel"]/@value')],
        ['Effekt', formattedNumber(xpathValue($entry, $engine . '[@name="effect"]/@value'), ' hk')],
        ['Slagvolum', $volume !== '' ? str_replace('.', ',', $volume) . ' L' : ''],
        ['CO₂-utslipp', formattedNumber(detailField($entry, 'co2_emissions'), ' g/km')],
        ['Kilometerstand', formattedNumber(detailField($entry, 'mileage'), ' km')],
        ['Drivstofforbruk', detailField($entry, 'fuel_consumption')],
        ['Girkasse', detailField($entry, 'transmission')],
        ['Maksimal tilhengervekt', formattedNumber(detailField($entry, 'max_trailer_weight'), ' kg')],
        ['Hjuldrift', detailField($entry, 'wheel_drive')],
        ['Vekt', formattedNumber(xpathValue($entry, $weight . '[@name="main"]/@value'), ' kg')],
        ['Seter', detailField($entry, 'seats')],
        ['Dører', detailField($entry, 'doors')],
        ['Størrelse på bagasjerom', formattedNumber(detailField($entry, 'trunk_size'), ' L')],
        ['Farge', detailField($entry, 'exterior_color')],
        ['Bilen står i', detailField($entry, 'car_location')],
        ['Neste frist for EU-kontroll', detailField($entry, 'eu_check_next')],
        ['Avgiftsklasse', detailField($entry, 'registration_class')],
        ['Registreringsnummer', detailField($entry, 'registration_number')],
        ['Chassis nr. (VIN)', detailField($entry, 'chassis_number')],
        ['1. gang registrert', detailField($entry, 'first_registration')],
        ['Garanti', detailField($entry, 'warranty')],
        ['Garantiens varighet', formattedNumber(detailField($entry, 'warranty_duration'), ' måneder')],
        ['Salgsform', detailField($entry, 'sales_form')],
        ['Batterikapasitet', formattedNumber(detailField($entry, 'battery_capacity'), ' kWh')],
        ['Rekkevidde', formattedNumber(detailField($entry, 'driving_range'), ' km')],
        ['Antall eiere', detailField($entry, 'owners')],
    ];
    // Keep missing fields out; never infer a value not supplied by FINN.
    $specifications = [];
    foreach ($fields as [$label, $value]) {
        if ($value !== '') {
            $specifications[] = ['label' => $label, 'value' => $value];
        }
    }
    return $specifications;
}

function adEquipment(SimpleXMLElement $entry): array
{
    $items = [];
    $nodes = $entry->xpath('./finn:adata/finn:field[@name="equipment"]/finn:value');
    foreach ($nodes ?: [] as $node) {
        $value = trim((string) $node);
        if ($value !== '') {
            $items[] = $value;
        }
    }
    return array_values(array_unique($items));
}

function adDescription(SimpleXMLElement $entry): string
{
    $raw = xpathValue($entry, './finn:adata/finn:field[@name="description"]');
    // Treat seller-supplied HTML as plain text; React will escape it again.
    $raw = preg_replace('~<br\\s*/?>|</(?:p|div|li|h[1-6])>~i', "\n", $raw);
    $raw = strip_tags($raw);
    $raw = html_entity_decode($raw, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $raw = preg_replace('/[ \\t]+/u', ' ', $raw);
    return trim((string) preg_replace('/\\n{3,}/', "\n\n", (string) $raw));
}

function activeCars(string $apiKey): array
{
    $cached = readCache('feed', FINN_FEED_TTL);
    if ($cached !== null && isset($cached['cars'], $cached['detailUrls'])) {
        return $cached;
    }

    // The orgId is FINN's dealer identifier (not the company's organization number).
    $url = 'https://cache.api.finn.no/iad/search/car-norway?orgId=' . FINN_ORG_ID . '&rows=100';
    $feed = atomXml(finnGet($url, $apiKey));
    $cars = [];
    $detailUrls = [];
    $entries = $feed->xpath('./atom:entry');
    foreach ($entries ?: [] as $entry) {
        $entry->registerXPathNamespace('atom', ATOM_NS);
        $entry->registerXPathNamespace('finn', FINN_NS);
        $entry->registerXPathNamespace('media', MEDIA_NS);

        $id = xpathValue($entry, './finn:identifier');
        if ($id === '') {
            $id = preg_replace('/[^0-9]/', '', xpathValue($entry, './atom:id'));
        }
        if ($id === '' || !ctype_digit($id)) {
            continue;
        }

        $detailUrl = xpathValue($entry, './atom:link[@rel="self"]/@href');
        if (isFinnApiUrl($detailUrl) && strpos((string) parse_url($detailUrl, PHP_URL_PATH), '/iad/ad/') === 0) {
            $detailUrls[$id] = $detailUrl;
        }

        $price = xpathValue($entry, './finn:adata/finn:price[@name="main"]/@value');
        $year = xpathValue($entry, './finn:adata/finn:field[@name="year"]/@value');
        $mileage = xpathValue($entry, './finn:adata/finn:field[@name="mileage"]/@value');
        $images = imagesFromEntry($entry);
        $adLink = xpathValue($entry, './atom:link[@rel="alternate"]/@href');
        $adHost = parse_url($adLink, PHP_URL_HOST);
        if (!in_array($adHost, ['www.finn.no', 'finn.no'], true) || parse_url($adLink, PHP_URL_SCHEME) !== 'https') {
            $adLink = '';
        }

        $cars[] = [
            'id' => $id,
            'name' => xpathValue($entry, './atom:title') ?: 'Bil til salgs',
            'year' => ctype_digit($year) ? (int) $year : null,
            'km' => is_numeric($mileage) ? number_format((float) $mileage, 0, ',', ' ') . ' km' : 'Ikke oppgitt',
            'transmission' => xpathValue($entry, './finn:adata/finn:field[@name="transmission"]/@value') ?: 'Ikke oppgitt',
            // Some fields (e.g. fuel) are nested under an engine field.
            'fuel' => xpathValue($entry, './finn:adata//finn:field[@name="fuel"]/@value') ?: 'Ikke oppgitt',
            'price' => is_numeric($price) ? number_format((float) $price, 0, ',', ' ') . ' kr' : 'Ring for pris',
            'image' => $images[0] ?? '',
            'images' => $images,
            'hasGallery' => isset($detailUrls[$id]),
            'link' => $adLink,
        ];
    }
    $data = ['cars' => $cars, 'detailUrls' => $detailUrls];
    saveCache('feed', $data);
    return $data;
}

try {
    if (!function_exists('curl_init') || !function_exists('simplexml_load_string')) {
        sendJson(['error' => 'PHP extensions cURL and SimpleXML are required'], 503);
    }
    $apiKey = getApiKey();
    if ($apiKey === '') {
        sendJson(['error' => 'FINN_API_KEY is not configured on the server'], 503);
    }

    $id = $_GET['id'] ?? null;
    if ($id !== null && (!is_string($id) || !preg_match('/^[0-9]{1,16}$/D', $id))) {
        sendJson(['error' => 'Invalid ad ID'], 400);
    }

    $feed = activeCars($apiKey);
    if ($id === null) {
        sendJson($feed['cars']);
    }

    // Gallery requests are restricted to IDs in this dealer's current search results.
    if (!isset($feed['detailUrls'][$id])) {
        sendJson(['error' => 'Ad not found among active cars'], 404);
    }
    // Version the cache key so a previously cached image-only reply cannot
    // silently omit the new specifications after this release is deployed.
    $details = readCache('details-v2-' . $id, FINN_GALLERY_TTL);
    if ($details === null) {
        $entry = atomXml(finnGet($feed['detailUrls'][$id], $apiKey));
        $details = [
            'images' => imagesFromEntry($entry),
            'transmission' => detailField($entry, 'transmission'),
            'modelSpec' => detailField($entry, 'model_spec'),
            'specifications' => adSpecifications($entry),
            'equipment' => adEquipment($entry),
            'description' => adDescription($entry),
        ];
        saveCache('details-v2-' . $id, $details);
    }
    // The lightweight response fills the gearbox tile on visible cards;
    // the full photo list and ad details are fetched only when requested.
    if (($_GET['summary'] ?? '') === '1') {
        sendJson(['transmission' => $details['transmission']]);
    }
    sendJson($details);
} catch (Throwable $e) {
    // Keep the upstream response and the private API key out of public error output.
    error_log('MR Bilsalg FINN proxy: ' . $e->getMessage());
    $status = $e->getCode();
    sendJson([
        'error' => 'Kunne ikke hente aktive annonser fra FINN.no',
        'upstream_status' => ($status >= 100 && $status <= 599) ? $status : null,
    ], 502);
}
