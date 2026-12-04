# MR Bilsalg AS website

React / TypeScript / Vite frontend with a PHP proxy for the dealer's active FINN.no ads.

The responsive hero cycles through four showroom photos plus a self-hosted muted background video. For replacing the temporary clips with your own optimized desktop/mobile videos, see [HERO_VIDEO_GUIDE.md](HERO_VIDEO_GUIDE.md). The «Selg din bil» wizard and its private SMTP setup are documented in [SELL_CAR_SETUP.md](SELL_CAR_SETUP.md).

## Run locally

```bash
npm ci
npm run dev
```

Localhost intentionally shows demo cars: Vite cannot run PHP. To test real ads on your Windows computer before publishing, use PHP as follows:

1. Install PHP with the **cURL** and **SimpleXML** extensions (for example, via XAMPP or Laragon). Keep your FINN key out of the repo.
2. In PowerShell, from the project directory, run `npm run build`.
3. In the **same PowerShell session**, enter your key temporarily and start the local PHP server:

   ```powershell
   $env:FINN_API_KEY = Read-Host "FINN API key"
   php -S 127.0.0.1:8000 -t dist
   ```

   If PHP is installed through XAMPP but not on `PATH`, replace `php` with `& "C:\xampp\php\php.exe"`.
4. Open `http://127.0.0.1:8000/?liveCars=1`. The `?liveCars=1` flag opts into the real API only for this local PHP test. **Do not** use it with `npm run dev`, because Vite serves `cars.php` as a static file instead of executing it. Visit `http://127.0.0.1:8000/api/cars.php` to inspect the JSON directly. On a card, use **Vis flere bilder** for the photo carousel or **Se detaljer** for a larger gallery and the specifications/utstyr supplied by the FINN API. Stop the server with Ctrl+C; you can clear the key from that PowerShell session using `Remove-Item Env:FINN_API_KEY`.

## Deploy to Domene.no (`/test/` or `/`)

1. Run `npm run build` and upload **the contents of `dist/`** to `public_html/test/` (or to `public_html/` for the main site). Include the complete `media/` directory, the complete `api/` directory (including `sell-car.php` and its bundled mailer), and the logo PNG files alongside `index.html`. Paths are relative to the page; do not edit the bundled JS to insert `/test`.
2. In Domene.no File Manager, create a file named `mrbilsalg-finn.config.php` **one directory above** `public_html`, e.g. `/home/YOUR_ACCOUNT/mrbilsalg-finn.config.php`. Put this in it:

   ```php
   <?php
   return ['api_key' => 'PASTE_YOUR_NEW_FINN_API_KEY_HERE'];
   ```

   The website's `api/cars.php` reads this file via `dirname($_SERVER['DOCUMENT_ROOT'])`. Alternatively, set the `FINN_API_KEY` environment variable in your PHP hosting. Do not upload the config file into `public_html`, commit it to Git, or paste your key in frontend code.
3. Visit `https://mrbilsalg.no/test/api/cars.php`. You should see a JSON array containing active cars, not an error object. If there are no ads, `[]` is normal. `/test/api/cars.php?id=AD_ID` returns photos and the FINN API's available **Spesifikasjoner**, equipment and description for an active ad; `?id=AD_ID&summary=1` returns only its gearbox for the four card tiles. Ad details are cached for an hour. Specifications absent from FINN's Atom API are omitted instead of guessed.

If the JSON reports `FINN_API_KEY is not configured on the server`, check the config location and file name. If it reports `upstream_status: 401` or `403`, check the key and dealer access. Domene.no must have the PHP cURL and SimpleXML extensions enabled.

**Security:** An older version of the repository contained the FINN key in source control. Rotate that key in FINN/Dealer Hub and store the replacement only in the server-side config above. Deleting the key from the current source does not remove it from Git history.
