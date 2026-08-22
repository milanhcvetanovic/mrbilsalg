<?php
/**
 * FINN.no API Proxy for Mr Bilsalg
 * 
 * Securely fetches active car listings from api.finn.no using the dealer's private API key,
 * parses the Atom XML format, and returns clean, easy-to-use JSON to the React frontend.
 * 
 * Put this file in your project's "public/api/cars.php" folder so Vite copies it to "dist/api/cars.php".
 */

// 1. Set Response Headers
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *"); // Optional: adjust to secure if needed

// 2. Your Private FINN.no API Key (Keep this secret on the server!)
// Replace 'YOUR_SECRET_API_KEY_HERE' with the token you get from Dealer Hub
define('FINN_API_KEY', '59f74881-c8ad-4a65-b4df-bca149f635b9');

// 3. Construct the API URL (e.g., fetching listings for your orgId)
// Replace 'YOUR_ORG_ID' with your actual FINN organization ID
$orgId = '559131'; 
$apiUrl = "https://api.finn.no/v1/search/car-norway?orgId=" . $orgId;

// 4. Initialize cURL request
$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $apiUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    "Authorization: Bearer " . FINN_API_KEY,
    "Accept: application/atom+xml, application/xml"
]);
curl_setopt($ch, CURLOPT_TIMEOUT, 10);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

// 5. Handle Errors
if ($response === false || $httpCode !== 200) {
    http_response_code(500);
    echo json_encode([
        "error" => "Kunne ikke hente data fra FINN.no API",
        "http_code" => $httpCode,
        "detail" => curl_error($ch)
    ]);
    exit;
}

// 6. Parse the Atom XML Feed
try {
    // Register the namespaces commonly used by FINN.no's hypermedia feed
    $xml = new SimpleXMLElement($response);
    $xml->registerXPathNamespace('atom', 'http://www.w3.org/2005/Atom');
    // Often there is a custom FINN namespace, e.g., 'http://www.finn.no/developer/...'
    $xml->registerXPathNamespace('finn', 'http://www.finn.no/developer/namespaces/');

    $parsedCars = [];

    // Atom feeds contain <entry> tags for each listing
    $entries = $xml->xpath('//atom:entry');

    foreach ($entries as $entry) {
        // Register namespace on the individual entry for deep parsing
        $entry->registerXPathNamespace('atom', 'http://www.w3.org/2005/Atom');
        
        // Extract basic Atom values
        $id = (string) $entry->id;
        $title = (string) $entry->title;
        
        // Find the canonical link to the actual FINN.no ad
        $link = "";
        $links = $entry->xpath('atom:link[@rel="alternate"]');
        if (!empty($links)) {
            $link = (string) $links[0]['href'];
        }

        // Extract custom FINN attributes (exact tags depend on the api.finn.no documentation)
        // This is typical parsing for used cars
        $price = $entry->xpath('.//finn:price') ? (string) $entry->xpath('.//finn:price')[0] : "Ring for pris";
        $year = $entry->xpath('.//finn:year') ? (int) $entry->xpath('.//finn:year')[0] : null;
        $mileage = $entry->xpath('.//finn:mileage') ? (string) $entry->xpath('.//finn:mileage')[0] . " km" : "";
        $transmission = $entry->xpath('.//finn:transmission') ? (string) $entry->xpath('.//finn:transmission')[0] : "";
        $fuel = $entry->xpath('.//finn:fuel') ? (string) $entry->xpath('.//finn:fuel')[0] : "";
        
        // Extract thumbnail/image
        $images = [];
        $media = $entry->xpath('.//atom:link[@rel="enclosure"]');
        if (!empty($media)) {
            foreach ($media as $item) {
                $images[] = (string) $item['href'];
            }
        }
        if (empty($images)) {
            $images = ["https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800"]; // fallback
        }
        $image = $images[0];

        $parsedCars[] = [
            "id" => $id,
            "name" => $title,
            "year" => $year,
            "km" => $mileage,
            "transmission" => $transmission,
            "fuel" => $fuel,
            "price" => number_format((float)$price, 0, ',', ' ') . " kr",
            "image" => $image,
            "images" => $images,
            "link" => $link
        ];
    }

    // 7. Output clean JSON array
    echo json_encode($parsedCars);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "error" => "Feil ved parsing av XML data fra FINN.no",
        "message" => $e->getMessage()
    ]);
}
