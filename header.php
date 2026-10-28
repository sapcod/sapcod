<?php
/**
 * SAPCOD global header
 * Technical SEO + Open Graph + reusable page metadata.
 * Page-specific variables should be defined BEFORE including this file.
 */

ob_start();

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// --------------------------------------------------
// SITE CONSTANTS
// Keep one preferred hostname everywhere.
// If your server permanently redirects to www.sapcod.com,
// change SITE_URL here once to https://www.sapcod.com.
// --------------------------------------------------
if (!defined('SITE_URL')) {
    define('SITE_URL', 'https://sapcod.com');
}
if (!defined('SITE_NAME')) {
    define('SITE_NAME', 'SapCod');
}

// --------------------------------------------------
// PAGE-LEVEL VARIABLES
// --------------------------------------------------
$page_title = isset($page_title) && trim((string)$page_title) !== ''
    ? trim((string)$page_title)
    : 'AI-Powered IT Solutions & Web Development Company';

$page_description = isset($page_description) && trim((string)$page_description) !== ''
    ? trim((string)$page_description)
    : 'SapCod provides web development, custom software, AI integration, auto trading development, branding and digital marketing solutions for businesses.';

$page_robots = isset($page_robots) && trim((string)$page_robots) !== ''
    ? trim((string)$page_robots)
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

$page_type = isset($page_type) && trim((string)$page_type) !== ''
    ? trim((string)$page_type)
    : 'website';

$page_locale = isset($page_locale) && trim((string)$page_locale) !== ''
    ? trim((string)$page_locale)
    : 'en_US';

// --------------------------------------------------
// CANONICAL URL
// Normalize homepage /index.php to the preferred root URL.
// A page can override this by setting $page_canonical.
// --------------------------------------------------
$request_uri  = isset($_SERVER['REQUEST_URI']) ? (string)$_SERVER['REQUEST_URI'] : '/';
$request_path = parse_url($request_uri, PHP_URL_PATH);
$request_path = is_string($request_path) && $request_path !== '' ? $request_path : '/';

// Normalize repeated slashes and homepage filename.
$request_path = preg_replace('#/+#', '/', $request_path);
if ($request_path === '/index.php' || $request_path === '/index.php/') {
    $request_path = '/';
} elseif ($request_path !== '/') {
    $request_path = rtrim($request_path, '/');
}

if (!empty($page_canonical)) {
    $canonical_url = (string)$page_canonical;
} else {
    $canonical_url = rtrim(SITE_URL, '/') . ($request_path === '/' ? '/' : $request_path);
}

$share_url = $canonical_url;

// --------------------------------------------------
// SOCIAL SHARE IMAGE
// Preferred: assets/og-image.jpg (1200x630 recommended).
// If it does not exist, automatically use the existing SAPCOD logo
// so shared links still have an image preview.
// --------------------------------------------------
$default_og_image = 'assets/og-image.jpg';
$logo_fallback    = 'assets/sapcod_logo.png';

$requested_image = !empty($page_image) ? ltrim((string)$page_image, '/') : $default_og_image;
$requested_path  = __DIR__ . '/' . $requested_image;

if (is_file($requested_path)) {
    $og_image_rel = $requested_image;
    $og_image_path = $requested_path;
} else {
    $og_image_rel = $logo_fallback;
    $og_image_path = __DIR__ . '/' . $logo_fallback;
}

$og_image_url = rtrim(SITE_URL, '/') . '/' . ltrim($og_image_rel, '/');

// Detect image metadata when possible so social crawlers receive accurate values.
$og_image_width  = null;
$og_image_height = null;
$og_image_type   = null;

if (is_file($og_image_path) && function_exists('getimagesize')) {
    $image_info = @getimagesize($og_image_path);
    if (is_array($image_info)) {
        $og_image_width  = isset($image_info[0]) ? (int)$image_info[0] : null;
        $og_image_height = isset($image_info[1]) ? (int)$image_info[1] : null;
        $og_image_type   = isset($image_info['mime']) ? (string)$image_info['mime'] : null;
    }
}

$full_title = $page_title . ' | ' . SITE_NAME;
$og_title   = !empty($page_og_title) ? trim((string)$page_og_title) : $full_title;

// --------------------------------------------------
// STRUCTURED DATA
// Built as PHP arrays + json_encode to prevent broken JSON.
// --------------------------------------------------
$organization_schema = [
    '@type' => 'Organization',
    '@id'   => rtrim(SITE_URL, '/') . '/#organization',
    'name'  => SITE_NAME,
    'url'   => rtrim(SITE_URL, '/') . '/',
    'logo'  => [
        '@type' => 'ImageObject',
        'url'   => rtrim(SITE_URL, '/') . '/assets/sapcod_logo.png',
    ],
    'image'       => $og_image_url,
    'description' => $page_description,
];

if (!empty($social_profiles) && is_array($social_profiles)) {
    $organization_schema['sameAs'] = array_values(array_filter($social_profiles));
}

$website_schema = [
    '@type'      => 'WebSite',
    '@id'        => rtrim(SITE_URL, '/') . '/#website',
    'url'        => rtrim(SITE_URL, '/') . '/',
    'name'       => SITE_NAME,
    'publisher'  => ['@id' => rtrim(SITE_URL, '/') . '/#organization'],
    'inLanguage' => 'en-US',
];

$webpage_schema = [
    '@type'       => 'WebPage',
    '@id'         => $canonical_url . '#webpage',
    'url'         => $canonical_url,
    'name'        => $full_title,
    'description' => $page_description,
    'isPartOf'    => ['@id' => rtrim(SITE_URL, '/') . '/#website'],
    'about'       => ['@id' => rtrim(SITE_URL, '/') . '/#organization'],
    'primaryImageOfPage' => [
        '@type' => 'ImageObject',
        'url'   => $og_image_url,
    ],
    'inLanguage' => 'en-US',
];

$schema_graph = [
    $organization_schema,
    $website_schema,
    $webpage_schema,
];

if (!empty($page_schema) && is_array($page_schema)) {
    foreach ($page_schema as $schema_item) {
        if (is_array($schema_item) && !empty($schema_item)) {
            $schema_graph[] = $schema_item;
        }
    }
}

$structured_data = [
    '@context' => 'https://schema.org',
    '@graph'   => $schema_graph,
];

// Safe HTML escaping helper.
if (!function_exists('sapcod_e')) {
    function sapcod_e($value) {
        return htmlspecialchars((string)$value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title><?php echo sapcod_e($full_title); ?></title>
    <meta name="description" content="<?php echo sapcod_e($page_description); ?>">
    <meta name="author" content="SapCod">
    <meta name="robots" content="<?php echo sapcod_e($page_robots); ?>">
    <meta name="googlebot" content="<?php echo sapcod_e($page_robots); ?>">
    <meta name="theme-color" content="#0066ff">
    <meta name="format-detection" content="telephone=no">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">

    <!-- Canonical / language -->
    <link rel="canonical" href="<?php echo sapcod_e($canonical_url); ?>">
    <link rel="alternate" hreflang="en" href="<?php echo sapcod_e($canonical_url); ?>">
    <link rel="alternate" hreflang="x-default" href="<?php echo sapcod_e($canonical_url); ?>">

    <!-- Open Graph: WhatsApp, Facebook, LinkedIn and other crawlers -->
    <meta property="og:type" content="<?php echo sapcod_e($page_type); ?>">
    <meta property="og:site_name" content="<?php echo sapcod_e(SITE_NAME); ?>">
    <meta property="og:locale" content="<?php echo sapcod_e($page_locale); ?>">
    <meta property="og:title" content="<?php echo sapcod_e($og_title); ?>">
    <meta property="og:description" content="<?php echo sapcod_e($page_description); ?>">
    <meta property="og:url" content="<?php echo sapcod_e($share_url); ?>">
    <meta property="og:image" content="<?php echo sapcod_e($og_image_url); ?>">
    <meta property="og:image:secure_url" content="<?php echo sapcod_e($og_image_url); ?>">
<?php if ($og_image_type): ?>
    <meta property="og:image:type" content="<?php echo sapcod_e($og_image_type); ?>">
<?php endif; ?>
<?php if ($og_image_width && $og_image_height): ?>
    <meta property="og:image:width" content="<?php echo (int)$og_image_width; ?>">
    <meta property="og:image:height" content="<?php echo (int)$og_image_height; ?>">
<?php endif; ?>
    <meta property="og:image:alt" content="<?php echo sapcod_e(SITE_NAME . ' - ' . $page_title); ?>">

    <!-- X / Twitter -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="<?php echo sapcod_e($og_title); ?>">
    <meta name="twitter:description" content="<?php echo sapcod_e($page_description); ?>">
    <meta name="twitter:image" content="<?php echo sapcod_e($og_image_url); ?>">
    <meta name="twitter:image:alt" content="<?php echo sapcod_e(SITE_NAME . ' - ' . $page_title); ?>">

    <!-- Optional microdata-compatible image metadata -->
    <meta itemprop="name" content="<?php echo sapcod_e($og_title); ?>">
    <meta itemprop="description" content="<?php echo sapcod_e($page_description); ?>">
    <meta itemprop="image" content="<?php echo sapcod_e($og_image_url); ?>">

    <!-- Favicons -->
    <link rel="icon" type="image/png" href="assets/favicon.png">
    <link rel="apple-touch-icon" href="assets/favicon.png">

    <!-- Performance hints -->
    <link rel="preconnect" href="https://cdnjs.cloudflare.com" crossorigin>
    <link rel="dns-prefetch" href="//cdnjs.cloudflare.com">

    <!-- Structured data -->
    <script type="application/ld+json"><?php
        echo json_encode(
            $structured_data,
            JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT
        );
    ?></script>

    <!-- Existing SAPCOD stylesheets -->
    <link rel="stylesheet" href="styles.css">
    <link rel="stylesheet" href="css/header-v2.css">
    <link rel="stylesheet" href="css/hero-premium.css">
    <link rel="stylesheet" href="css/about-premium.css">
    <link rel="stylesheet" href="css/services-premium.css">
    <link rel="stylesheet" href="css/testimonials-premium.css">
    <link rel="stylesheet" href="css/faq-premium.css">
    <link rel="stylesheet" href="css/quote-premium.css">
    <link rel="stylesheet" href="css/contact-premium.css">
    <link rel="stylesheet" href="css/footer-premium.css">
    <link rel="stylesheet" href="css/service-page.css">
    <link rel="stylesheet" href="css/program-dev.css">
    <link rel="stylesheet" href="css/auto-trading.css">
    <link rel="stylesheet" href="css/branding.css">
    <link rel="stylesheet" href="css/ai-integration.css">
    <link rel="stylesheet" href="css/digital-marketing.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
</head>
<body>

    <!-- ============================================ -->
    <!-- SAPCOD HEADER V2 - ULTRA PREMIUM -->
    <!-- ============================================ -->
    <header class="sapcod-header-v2" id="sapcodHeaderV2">
        
        <!-- Main Navbar -->
        <nav class="sapcod-navbar-v2">
            <div class="navbar-inner">
                
                <!-- LOGO -->
                <a href="index.php" class="sapcod-logo-v2" title="SapCod - AI-Powered IT Solutions">
                    <div class="logo-text-v2">
                        <img src="assets/sapcod_logo.png" alt="SapCod Logo" height="45">
                    </div>
                </a>
                
                <!-- Navigation -->
                <ul class="sapcod-nav-v2" id="sapcodNavV2">
                    <li class="sapcod-nav-item-v2">
                        <a href="index.php" class="sapcod-nav-link-v2">Home</a>
                    </li>
                    <li class="sapcod-nav-item-v2">
                        <a href="index.php#about" class="sapcod-nav-link-v2">Who We Are</a>
                    </li>
                    
                    <!-- Mega Menu Trigger - Services -->
                    <li class="sapcod-nav-item-v2 sapcod-mega-trigger-v2" id="sapcodMegaTriggerV2">
                        <a href="index.php#services" class="sapcod-nav-link-v2">
                            What We Do
                            <i class="fas fa-chevron-down"></i>
                        </a>
                        
                        <!-- ===== MEGA MENU ===== -->
                        <div class="sapcod-mega-v2" id="sapcodMegaV2">
                            <div class="mega-inner-v2">
                                
                                <!-- Sidebar -->
                                <div class="mega-sidebar-v2">
                                    <div class="mega-sidebar-label">Core Services</div>
                                    <ul class="mega-tabs-v2">
                                        <li class="mega-tab-v2 active" data-panel="web-development">
                                            <i class="fas fa-globe"></i> Web Development
                                            <span class="tab-badge-v2 hot">Hot</span>
                                        </li>
                                        <li class="mega-tab-v2" data-panel="program-development">
                                            <i class="fas fa-code"></i> Program Development
                                        </li>
                                        <li class="mega-tab-v2" data-panel="trading-strategy">
                                            <i class="fas fa-chart-line"></i> Auto Trading
                                            <span class="tab-badge-v2 new">New</span>
                                        </li>
                                        <li class="mega-tab-v2" data-panel="branding-solutions">
                                            <i class="fas fa-paint-brush"></i> Branding
                                        </li>
                                        <li class="mega-tab-v2" data-panel="ai-integration">
                                            <i class="fas fa-robot"></i> AI Integration
                                            <span class="tab-badge-v2 ai">AI</span>
                                        </li>
                                        <li class="mega-tab-v2" data-panel="digital-marketing">
                                            <i class="fas fa-bullhorn"></i> Digital Marketing
                                        </li>
                                    </ul>
                                    <div class="mega-sidebar-footer-v2">
                                        <a href="index.php#quote" class="mega-footer-link">
                                            <i class="fas fa-paper-plane"></i> Get Custom Quote
                                        </a>
                                    </div>
                                </div>
                                
                                <!-- Content Panels -->
                                <div class="mega-content-v2">
                                    
                                    <!-- Web Development -->
                                    <div class="mega-panel-v2 active" id="mega-panel-v2-web-development">
                                        <div class="panel-header-v2">
                                            <div class="panel-icon-v2">🌐</div>
                                            <div>
                                                <div class="panel-title-v2">Web Development</div>
                                                <div class="panel-desc-v2">Custom, high-performance websites & web applications built with cutting-edge technologies</div>
                                            </div>
                                        </div>
                                        <div class="services-grid-v2">
                                            <a href="web-development.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-laptop-code"></i></div>
                                                <div class="service-info-v2"><h4>Custom Websites</h4><p>Tailored to your brand</p></div>
                                            </a>
                                            <a href="web-development.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-shopping-cart"></i></div>
                                                <div class="service-info-v2"><h4>E-Commerce</h4><p>Conversion optimized</p></div>
                                            </a>
                                            <a href="web-development.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-mobile-alt"></i></div>
                                                <div class="service-info-v2"><h4>PWAs</h4><p>App-like experience</p></div>
                                            </a>
                                            <a href="web-development.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-tachometer-alt"></i></div>
                                                <div class="service-info-v2"><h4>Optimization</h4><p>Blazing fast</p></div>
                                            </a>
                                        </div>
                                        <div class="featured-card-v2">
                                            <div class="featured-icon-v2">🏆</div>
                                            <div class="featured-info-v2">
                                                <h4>Web Development Services</h4>
                                                <p>Complete solutions from landing pages to enterprise platforms</p>
                                                <a href="web-development.php" class="featured-link-v2">View Details <i class="fas fa-arrow-right"></i></a>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <!-- Program Development -->
                                    <div class="mega-panel-v2" id="mega-panel-v2-program-development">
                                        <div class="panel-header-v2">
                                            <div class="panel-icon-v2">💻</div>
                                            <div>
                                                <div class="panel-title-v2">Program Development</div>
                                                <div class="panel-desc-v2">Robust software solutions for your business</div>
                                            </div>
                                        </div>
                                        <div class="services-grid-v2">
                                            <a href="program-development.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-desktop"></i></div>
                                                <div class="service-info-v2"><h4>Desktop Apps</h4><p>Cross-platform</p></div>
                                            </a>
                                            <a href="program-development.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-cloud"></i></div>
                                                <div class="service-info-v2"><h4>Cloud Solutions</h4><p>Scalable infra</p></div>
                                            </a>
                                            <a href="program-development.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-database"></i></div>
                                                <div class="service-info-v2"><h4>Databases</h4><p>Optimized</p></div>
                                            </a>
                                            <a href="program-development.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-plug"></i></div>
                                                <div class="service-info-v2"><h4>API Dev</h4><p>Seamless</p></div>
                                            </a>
                                        </div>
                                        <div class="featured-card-v2">
                                            <div class="featured-icon-v2">⚡</div>
                                            <div class="featured-info-v2">
                                                <h4>Program Development</h4>
                                                <p>Enterprise-grade software for performance & scale</p>
                                                <a href="program-development.php" class="featured-link-v2">View Details <i class="fas fa-arrow-right"></i></a>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <!-- Auto Trading -->
                                    <div class="mega-panel-v2" id="mega-panel-v2-trading-strategy">
                                        <div class="panel-header-v2">
                                            <div class="panel-icon-v2">📈</div>
                                            <div>
                                                <div class="panel-title-v2">Auto Trading Strategy</div>
                                                <div class="panel-desc-v2">AI-powered automated trading 24/7</div>
                                            </div>
                                        </div>
                                        <div class="services-grid-v2">
                                            <a href="auto-trading.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-brain"></i></div>
                                                <div class="service-info-v2"><h4>AI Strategy</h4><p>ML-powered</p></div>
                                            </a>
                                            <a href="auto-trading.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-history"></i></div>
                                                <div class="service-info-v2"><h4>Backtesting</h4><p>Historical data</p></div>
                                            </a>
                                            <a href="auto-trading.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-shield-alt"></i></div>
                                                <div class="service-info-v2"><h4>Risk Mgmt</h4><p>Protection</p></div>
                                            </a>
                                            <a href="auto-trading.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-robot"></i></div>
                                                <div class="service-info-v2"><h4>Live Bot</h4><p>24/7 execution</p></div>
                                            </a>
                                        </div>
                                        <div class="featured-card-v2">
                                            <div class="featured-icon-v2">🚀</div>
                                            <div class="featured-info-v2">
                                                <h4>Auto Trading Services</h4>
                                                <p>AI-driven strategies with proven returns</p>
                                                <a href="auto-trading.php" class="featured-link-v2">View Details <i class="fas fa-arrow-right"></i></a>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <!-- Branding -->
                                    <div class="mega-panel-v2" id="mega-panel-v2-branding-solutions">
                                        <div class="panel-header-v2">
                                            <div class="panel-icon-v2">🎨</div>
                                            <div>
                                                <div class="panel-title-v2">Branding Solutions</div>
                                                <div class="panel-desc-v2">Complete brand identity packages</div>
                                            </div>
                                        </div>
                                        <div class="services-grid-v2">
                                            <a href="branding-solutions.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-vector-square"></i></div>
                                                <div class="service-info-v2"><h4>Logo Design</h4><p>Memorable</p></div>
                                            </a>
                                            <a href="branding-solutions.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-palette"></i></div>
                                                <div class="service-info-v2"><h4>Visual Identity</h4><p>Design systems</p></div>
                                            </a>
                                            <a href="branding-solutions.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-file-alt"></i></div>
                                                <div class="service-info-v2"><h4>Guidelines</h4><p>Comprehensive</p></div>
                                            </a>
                                            <a href="branding-solutions.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-hashtag"></i></div>
                                                <div class="service-info-v2"><h4>Social Branding</h4><p>Cohesive</p></div>
                                            </a>
                                        </div>
                                        <div class="featured-card-v2">
                                            <div class="featured-icon-v2">💎</div>
                                            <div class="featured-info-v2">
                                                <h4>Branding Services</h4>
                                                <p>Complete identity for startups & enterprises</p>
                                                <a href="branding-solutions.php" class="featured-link-v2">View Details <i class="fas fa-arrow-right"></i></a>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <!-- AI Integration -->
                                    <div class="mega-panel-v2" id="mega-panel-v2-ai-integration">
                                        <div class="panel-header-v2">
                                            <div class="panel-icon-v2">🤖</div>
                                            <div>
                                                <div class="panel-title-v2">AI Integration</div>
                                                <div class="panel-desc-v2">Intelligent automation solutions</div>
                                            </div>
                                        </div>
                                        <div class="services-grid-v2">
                                            <a href="ai-integration.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-comments"></i></div>
                                                <div class="service-info-v2"><h4>Chatbots</h4><p>24/7 support</p></div>
                                            </a>
                                            <a href="ai-integration.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-chart-pie"></i></div>
                                                <div class="service-info-v2"><h4>Analytics</h4><p>Forecasting</p></div>
                                            </a>
                                            <a href="ai-integration.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-cogs"></i></div>
                                                <div class="service-info-v2"><h4>Automation</h4><p>Smart workflows</p></div>
                                            </a>
                                            <a href="ai-integration.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-eye"></i></div>
                                                <div class="service-info-v2"><h4>Vision</h4><p>Image analysis</p></div>
                                            </a>
                                        </div>
                                        <div class="featured-card-v2">
                                            <div class="featured-icon-v2">🧠</div>
                                            <div class="featured-info-v2">
                                                <h4>AI Integration Services</h4>
                                                <p>Transform your business with AI</p>
                                                <a href="ai-integration.php" class="featured-link-v2">View Details <i class="fas fa-arrow-right"></i></a>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <!-- Digital Marketing -->
                                    <div class="mega-panel-v2" id="mega-panel-v2-digital-marketing">
                                        <div class="panel-header-v2">
                                            <div class="panel-icon-v2">📢</div>
                                            <div>
                                                <div class="panel-title-v2">Digital Marketing</div>
                                                <div class="panel-desc-v2">Data-driven marketing strategies</div>
                                            </div>
                                        </div>
                                        <div class="services-grid-v2">
                                            <a href="digital-marketing.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-search"></i></div>
                                                <div class="service-info-v2"><h4>SEO</h4><p>Top rankings</p></div>
                                            </a>
                                            <a href="digital-marketing.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fab fa-google"></i></div>
                                                <div class="service-info-v2"><h4>Google Ads</h4><p>PPC campaigns</p></div>
                                            </a>
                                            <a href="digital-marketing.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-envelope-open-text"></i></div>
                                                <div class="service-info-v2"><h4>Email</h4><p>Automated</p></div>
                                            </a>
                                            <a href="digital-marketing.php" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-chart-bar"></i></div>
                                                <div class="service-info-v2"><h4>Analytics</h4><p>Insights</p></div>
                                            </a>
                                        </div>
                                        <div class="featured-card-v2">
                                            <div class="featured-icon-v2">📊</div>
                                            <div class="featured-info-v2">
                                                <h4>Digital Marketing</h4>
                                                <p>Data-driven strategies for measurable ROI</p>
                                                <a href="digital-marketing.php" class="featured-link-v2">View Details <i class="fas fa-arrow-right"></i></a>
                                            </div>
                                        </div>
                                    </div>
                                    
                                </div>
                            </div>
                        </div>
                    </li>
                    
                    <li class="sapcod-nav-item-v2">
                        <a href="index.php#testimonials" class="sapcod-nav-link-v2">Clients Say</a>
                    </li>
                    <li class="sapcod-nav-item-v2">
                        <a href="index.php#faq" class="sapcod-nav-link-v2">FAQ</a>
                    </li>
                    <li class="sapcod-nav-item-v2">
                        <a href="index.php#contact" class="sapcod-nav-link-v2">Connect</a>
                    </li>
                </ul>
                
                <!-- Actions -->
                <div class="sapcod-nav-actions-v2">
                    <!-- Theme Switcher -->
                    <div class="theme-switch-v2" id="themeSwitchV2" title="Toggle Dark/Light Mode">
                        <div class="theme-switch-track"><i class="fas fa-sun"></i></div>
                        <div class="theme-switch-icons">
                            <i class="fas fa-sun"></i><i class="fas fa-moon"></i>
                        </div>
                    </div>
                    
                    <!-- Client Login Button -->
                    <a href="client/index.php" class="nav-client-btn" title="Client Portal Login">
                        <i class="fas fa-user"></i> Client Login
                    </a>
                    
                    <!-- CTA -->
                    <a href="index.php#quote" class="nav-cta-btn-v2">
                        Get Quote <i class="fas fa-arrow-right"></i>
                    </a>
                    
                    <!-- Hamburger -->
                    <button class="nav-hamburger-v2" id="navHamburgerV2" aria-label="Menu">
                        <span></span><span></span><span></span>
                    </button>
                </div>
                
            </div>
        </nav>
    </header>
    
    <!-- Mega Menu Overlay -->
    <div class="mega-overlay-v2" id="sapcodMegaOverlayV2"></div>
    
    <!-- Mobile Menu Overlay -->
    <div class="mobile-menu-overlay-v2" id="mobileMenuOverlayV2"></div>

    <main>