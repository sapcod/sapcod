<?php
/**
 * One-time SAPCOD Open Graph image generator.
 *
 * Purpose:
 * - Uses the EXISTING assets/sapcod_logo.png file.
 * - Creates assets/og-image.jpg at 1200x630.
 * - After generating the image successfully, delete this PHP file from the server.
 *
 * Run in browser:
 * https://sapcod.com/generate-og-image.php
 *
 * Or via CLI:
 * php generate-og-image.php
 */

$width  = 1200;
$height = 630;

$logoPath   = __DIR__ . '/assets/sapcod_logo.png';
$outputPath = __DIR__ . '/assets/og-image.jpg';

if (!extension_loaded('gd')) {
    http_response_code(500);
    exit('GD extension is required to generate the Open Graph image.');
}

if (!is_file($logoPath)) {
    http_response_code(404);
    exit('Logo not found: assets/sapcod_logo.png');
}

// Create canvas.
$canvas = imagecreatetruecolor($width, $height);
if (!$canvas) {
    http_response_code(500);
    exit('Unable to create image canvas.');
}

// Brand colors.
$white      = imagecolorallocate($canvas, 255, 255, 255);
$dark       = imagecolorallocate($canvas, 7, 17, 31);
$muted      = imagecolorallocate($canvas, 76, 92, 114);
$blue       = imagecolorallocate($canvas, 0, 102, 255);
$green      = imagecolorallocate($canvas, 51, 153, 102);
$softBlue   = imagecolorallocate($canvas, 235, 244, 255);
$softGreen  = imagecolorallocate($canvas, 236, 248, 242);

imagefill($canvas, 0, 0, $white);

// Soft background blocks.
imagefilledellipse($canvas, 1050, 40, 420, 420, $softGreen);
imagefilledellipse($canvas, 80, 600, 520, 520, $softBlue);

// Top brand accent.
imagefilledrectangle($canvas, 0, 0, $width, 10, $blue);
imagefilledrectangle($canvas, (int)($width * 0.62), 0, $width, 10, $green);

// Load logo.
$logoInfo = @getimagesize($logoPath);
if (!$logoInfo) {
    http_response_code(500);
    exit('Unable to read the SAPCOD logo image.');
}

$logoMime = $logoInfo['mime'] ?? '';

switch ($logoMime) {
    case 'image/png':
        $logo = @imagecreatefrompng($logoPath);
        break;
    case 'image/jpeg':
        $logo = @imagecreatefromjpeg($logoPath);
        break;
    case 'image/webp':
        $logo = function_exists('imagecreatefromwebp') ? @imagecreatefromwebp($logoPath) : false;
        break;
    default:
        $logo = false;
}

if (!$logo) {
    http_response_code(500);
    exit('Unsupported or unreadable logo format.');
}

$logoW = imagesx($logo);
$logoH = imagesy($logo);

// Resize logo proportionally.
$maxLogoW = 520;
$maxLogoH = 170;

$scale = min($maxLogoW / max(1, $logoW), $maxLogoH / max(1, $logoH), 1.0);
$newLogoW = max(1, (int)round($logoW * $scale));
$newLogoH = max(1, (int)round($logoH * $scale));

$logoX = 90;
$logoY = 115;

imagecopyresampled(
    $canvas,
    $logo,
    $logoX,
    $logoY,
    0,
    0,
    $newLogoW,
    $newLogoH,
    $logoW,
    $logoH
);

// Typography helpers.
function findFont(): ?string {
    $fonts = [
        __DIR__ . '/assets/fonts/DejaVuSans-Bold.ttf',
        '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
        '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
        '/Library/Fonts/Arial.ttf',
        'C:\\Windows\\Fonts\\arial.ttf',
    ];

    foreach ($fonts as $font) {
        if (is_file($font)) {
            return $font;
        }
    }

    return null;
}

$font = findFont();

$title1 = 'AI-Powered IT Solutions';
$title2 = '& Web Development';
$sub    = 'Web Development  |  AI Integration  |  Digital Marketing';

if ($font && function_exists('imagettftext')) {
    imagettftext($canvas, 40, 0, 90, 360, $dark, $font, $title1);
    imagettftext($canvas, 40, 0, 90, 415, $dark, $font, $title2);
    imagettftext($canvas, 18, 0, 92, 485, $muted, $font, $sub);
    imagettftext($canvas, 18, 0, 92, 550, $blue, $font, 'sapcod.com');
} else {
    imagestring($canvas, 5, 90, 340, $title1, $dark);
    imagestring($canvas, 5, 90, 375, $title2, $dark);
    imagestring($canvas, 4, 90, 440, $sub, $muted);
    imagestring($canvas, 4, 90, 500, 'sapcod.com', $blue);
}

// Decorative brand bars.
imagefilledrectangle($canvas, 880, 445, 1085, 463, $blue);
imagefilledrectangle($canvas, 950, 478, 1120, 496, $green);

// Save JPEG.
if (!imagejpeg($canvas, $outputPath, 92)) {
    imagedestroy($logo);
    imagedestroy($canvas);
    http_response_code(500);
    exit('Could not save assets/og-image.jpg. Check folder permissions.');
}

imagedestroy($logo);
imagedestroy($canvas);

if (PHP_SAPI === 'cli') {
    echo "Created: assets/og-image.jpg (1200x630)\n";
} else {
    header('Content-Type: text/html; charset=UTF-8');
    echo '<!doctype html><html><head><meta charset="utf-8"><title>SAPCOD OG Image Created</title></head>';
    echo '<body style="font-family:Arial,sans-serif;padding:40px;line-height:1.6">';
    echo '<h1>Open Graph image created successfully.</h1>';
    echo '<p><strong>File:</strong> assets/og-image.jpg</p>';
    echo '<p><strong>Size:</strong> 1200 × 630 px</p>';
    echo '<img src="assets/og-image.jpg?v=' . time() . '" alt="SAPCOD social preview" style="max-width:100%;height:auto;border:1px solid #ddd">';
    echo '<p><strong>Security:</strong> Delete generate-og-image.php from your server after this image is generated.</p>';
    echo '</body></html>';
}
