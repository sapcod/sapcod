<?php
/**
 * SAPCOD Homepage
 * Keep homepage-specific SEO variables here.
 * Global SEO/meta/navigation stays in header.php.
 */

// --------------------------------------------------
// HOMEPAGE SEO
// --------------------------------------------------
$page_title = 'AI-Powered IT Solutions & Web Development Company';

$page_description = 'SapCod delivers web development, custom software, AI integration, auto trading development, branding and digital marketing solutions designed for modern businesses.';

// Preferred homepage URL.
// Keep this consistent with SITE_URL in header.php.
$page_canonical = 'https://sapcod.com/';

$page_type   = 'website';
$page_locale = 'en_US';

// Preferred 1200x630 social-share image.
// header.php automatically falls back to assets/sapcod_logo.png
// if this image does not exist yet.
$page_image = 'assets/og-image.jpg';

// Homepage service entities based on the services already present in your navigation.
$page_schema = [
    [
        '@type' => 'ItemList',
        '@id'   => 'https://sapcod.com/#services',
        'name'  => 'SapCod Services',
        'itemListElement' => [
            [
                '@type'    => 'ListItem',
                'position' => 1,
                'name'     => 'Web Development',
                'url'      => 'https://sapcod.com/web-development.php',
            ],
            [
                '@type'    => 'ListItem',
                'position' => 2,
                'name'     => 'Program Development',
                'url'      => 'https://sapcod.com/program-development.php',
            ],
            [
                '@type'    => 'ListItem',
                'position' => 3,
                'name'     => 'Auto Trading Development',
                'url'      => 'https://sapcod.com/auto-trading.php',
            ],
            [
                '@type'    => 'ListItem',
                'position' => 4,
                'name'     => 'Branding Solutions',
                'url'      => 'https://sapcod.com/branding-solutions.php',
            ],
            [
                '@type'    => 'ListItem',
                'position' => 5,
                'name'     => 'AI Integration',
                'url'      => 'https://sapcod.com/ai-integration.php',
            ],
            [
                '@type'    => 'ListItem',
                'position' => 6,
                'name'     => 'Digital Marketing',
                'url'      => 'https://sapcod.com/digital-marketing.php',
            ],
        ],
    ],
];

require_once __DIR__ . '/config.php';
include __DIR__ . '/header.php';
?>

<?php include __DIR__ . '/hero.php'; ?>
<?php include __DIR__ . '/about.php'; ?>
<?php include __DIR__ . '/servics.php'; ?>
<?php include __DIR__ . '/testimonial.php'; ?>
<?php include __DIR__ . '/faq.php'; ?>
<?php include __DIR__ . '/quote.php'; ?>
<?php include __DIR__ . '/contact.php'; ?>

<?php
// Campaign popup stays separate from header SEO/navigation,
// preventing style or script collisions.
include __DIR__ . '/diwali-campaign-popup.php';

include __DIR__ . '/footer.php';
?>
