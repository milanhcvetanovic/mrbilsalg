# Selg din bil — setup and mail delivery

The «Selg din bil» wizard is a section in the existing single-page site. Its form submits to `api/sell-car.php`; it does **not** call Statens vegvesen or store vehicle details in a database.

## Required private SMTP configuration

The endpoint sends one authenticated SMTP message to `post@mrbilsalg.no`. If the seller entered an email address, that address receives a **BCC copy** of the same message, including the photos; their address is not exposed in the dealer's To/Cc fields. Set up a mailbox for `post@mrbilsalg.no` and create this file **one directory above `public_html`**, alongside `mrbilsalg-finn.config.php`:

```php
<?php
return [
    'smtp_host' => 'mail.mrbilsalg.no',
    'smtp_port' => 465,
    'smtp_username' => 'post@mrbilsalg.no',
    'smtp_password' => 'PUT_THE_MAILBOX_PASSWORD_HERE',
    'smtp_secure' => 'ssl', // Use 'tls' with port 587 if that is your mailbox's configured option.
];
```

Use the SMTP host, port, encryption mode and mailbox password shown in your Domene.no email settings if they differ. The website reads the file server-side; it is ignored by Git and must never be placed inside `public_html`, uploaded with the site, or pasted into source code. Restrict its filesystem permissions to the account/PHP process where the hosting control panel allows it.

The endpoint returns a clear temporary-failure message if the config is missing or SMTP delivery fails. It does not report success until the SMTP server accepts the message. Check the mailbox's spam folder during initial testing.

## Photo handling and email layout

- Up to 10 JPG, PNG or WebP photos; 8 MB each and 25 MB total.
- The server validates actual image content, dimensions and MIME type, then resizes/re-encodes each image as JPEG. This strips EXIF metadata such as camera GPS/location tags.
- Images are held only in private PHP temporary files while the request is processed; the endpoint removes its processed temporary files after sending. It does **not** create a public folder named after the registration number or retain a public image URL.
- Photos appear as a compact, responsive two-column **inline image gallery** in the HTML email. Email clients block JavaScript, so a scripted slideshow would not be dependable. The inline images travel with the message and are available to both recipients.
- `public/api/.user.ini` sets PHP's per-file/request upload limits for the wizard. If the host ignores per-directory `.user.ini` files, apply equivalent values through the hosting panel: `upload_max_filesize=8M`, `post_max_size=32M`, `max_file_uploads=12`, `max_execution_time=60`, `max_input_time=60`.

## Server requirements

Use PHP 8.0 or newer with OpenSSL, Fileinfo and GD enabled. PHPMailer 6.10.0 is bundled under `public/api/vendor/PHPMailer/` with its license; the vendor directory is blocked from direct HTTP access. No Composer install is required on the host.

## Test and deploy

1. Set up a **test-only** private SMTP config outside the local `dist` document root (for example, beside the project folder when using PHP's built-in server). Never commit it.
2. Build the site and start PHP with the build directory as document root. Open the site over localhost and submit a real test using an address you control. The mail endpoint is PHP; `npm run dev` alone cannot execute it.
3. Confirm the dealer message, optional seller BCC, the registration lookup link and inline photo gallery arrive. Confirm no upload directory or image file is created in `public_html`.
4. Deploy the **contents** of `dist/` to `/public_html/test/`, including `api/sell-car.php`, `api/.user.ini`, and `api/vendor/`. Keep `mrbilsalg-sell-car.config.php` above `public_html`; never upload the credentials file.
