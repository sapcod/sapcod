<?php
// Start output buffering for SEO
ob_start();

// Start session only if not already started
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="SapCod - Next-Gen IT Solutions. Expert website development, program development, auto trading strategies & branding solutions powered by AI.">
    <meta name="keywords" content="SapCod, IT company, website development, auto trading, branding, AI solutions">
    <meta name="author" content="SapCod">
    <meta name="robots" content="index, follow">
    <meta name="theme-color" content="#0066ff">
    
    <meta property="og:title" content="SapCod - AI-Powered IT Solutions">
    <meta property="og:description" content="Expert website development, auto trading strategies & branding solutions powered by AI">
    <meta property="og:type" content="website">
    <meta property="og:url" content="https://sapcod.com">
    
    <title><?php echo isset($page_title) ? $page_title . ' | ' . SITE_NAME : SITE_NAME . ' - AI-Powered IT Solutions'; ?></title>
    
    <link rel="canonical" href="<?php echo SITE_URL . $_SERVER['REQUEST_URI']; ?>">
    <link rel="icon" type="image/png" href="assets/favicon.png">
    
    <!-- Stylesheets -->
    <link rel="preload" href="styles.css" as="style">
    <link rel="preload" href="css/header-v2.css" as="style">
    <link rel="stylesheet" href="styles.css">
    <link rel="preload" href="styles.css" as="style">
    <link rel="preload" href="css/header-v2.css" as="style">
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
    <link rel="stylesheet" href="css/header-v2.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css" media="print" onload="this.media='all'">
</head>
<body>

    <!-- ============================================ -->
    <!-- SAPCOD HEADER V2 - ULTRA PREMIUM -->
    <!-- ============================================ -->
    <header class="sapcod-header-v2" id="sapcodHeaderV2">
       
        
        <!-- Main Navbar -->
        <nav class="sapcod-navbar-v2">
            <div class="navbar-inner">
             <!-- LOGO --->
                <a href="index.php" class="sapcod-logo-v2" title="SapCod - AI-Powered IT Solutions">
                    <div class="logo-text-v2">
                         <img src="assets/sapcod_logo.png" alt="SapCod Logo" height="45">
                    </div>
                </a>
                
                <!-- Navigation -->
                <ul class="sapcod-nav-v2" id="sapcodNavV2">
                    <li class="sapcod-nav-item-v2">
                        <a href="index.php" class="sapcod-nav-link-v2">
                             Home
                        </a>
                    </li>
                    <li class="sapcod-nav-item-v2">
                        <a href="index.php#about" class="sapcod-nav-link-v2">
                             Who We Are
                        </a>
                    </li>
                    
                    <!-- Mega Menu Trigger - Services -->
                    <li class="sapcod-nav-item-v2 sapcod-mega-trigger-v2" id="sapcodMegaTriggerV2">
                        <a href="index.php#services" class="sapcod-nav-link-v2">
                         Do For You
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
                                            <a href="web-development.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-laptop-code"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>Custom Websites</h4>
                                                    <p>Tailored to your brand identity</p>
                                                </div>
                                            </a>
                                            <a href="web-development.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-shopping-cart"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>E-Commerce</h4>
                                                    <p>Conversion-optimized stores</p>
                                                </div>
                                            </a>
                                            <a href="web-development.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-mobile-alt"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>Progressive Web Apps</h4>
                                                    <p>Native app-like experience</p>
                                                </div>
                                            </a>
                                            <a href="web-development.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-tachometer-alt"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>Speed Optimization</h4>
                                                    <p>Blazing fast performance</p>
                                                </div>
                                            </a>
                                        </div>
                                        <div class="featured-card-v2">
                                            <div class="featured-icon-v2">🏆</div>
                                            <div class="featured-info-v2">
                                                <h4>Web Development Services</h4>
                                                <p>Complete web solutions from landing pages to enterprise platforms</p>
                                                <a href="web-development.php" class="featured-link-v2">View Full Service Page <i class="fas fa-arrow-right"></i></a>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <!-- Program Development -->
                                    <div class="mega-panel-v2" id="mega-panel-v2-program-development">
                                        <div class="panel-header-v2">
                                            <div class="panel-icon-v2">💻</div>
                                            <div>
                                                <div class="panel-title-v2">Program Development</div>
                                                <div class="panel-desc-v2">Robust software solutions tailored to your specific business processes</div>
                                            </div>
                                        </div>
                                        <div class="services-grid-v2">
                                            <a href="program-development.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-desktop"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>Desktop Applications</h4>
                                                    <p>Cross-platform solutions</p>
                                                </div>
                                            </a>
                                            <a href="program-development.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-cloud"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>Cloud Solutions</h4>
                                                    <p>Scalable infrastructure</p>
                                                </div>
                                            </a>
                                            <a href="program-development.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-database"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>Database Systems</h4>
                                                    <p>Optimized data management</p>
                                                </div>
                                            </a>
                                            <a href="program-development.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-plug"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>API Development</h4>
                                                    <p>Seamless integrations</p>
                                                </div>
                                            </a>
                                        </div>
                                        <div class="featured-card-v2">
                                            <div class="featured-icon-v2">⚡</div>
                                            <div class="featured-info-v2">
                                                <h4>Program Development Services</h4>
                                                <p>Enterprise-grade software engineered for performance and scale</p>
                                                <a href="program-development.php" class="featured-link-v2">View Full Service Page <i class="fas fa-arrow-right"></i></a>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <!-- Trading Strategy -->
                                    <div class="mega-panel-v2" id="mega-panel-v2-trading-strategy">
                                        <div class="panel-header-v2">
                                            <div class="panel-icon-v2">📈</div>
                                            <div>
                                                <div class="panel-title-v2">Auto Trading Strategy</div>
                                                <div class="panel-desc-v2">AI-powered automated trading that maximizes returns 24/7</div>
                                            </div>
                                        </div>
                                        <div class="services-grid-v2">
                                            <a href="auto-trading.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-brain"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>AI Strategy Builder</h4>
                                                    <p>ML-powered algorithms</p>
                                                </div>
                                            </a>
                                            <a href="auto-trading.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-history"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>Backtesting Engine</h4>
                                                    <p>Historical data validation</p>
                                                </div>
                                            </a>
                                            <a href="auto-trading.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-shield-alt"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>Risk Management</h4>
                                                    <p>Advanced protection</p>
                                                </div>
                                            </a>
                                            <a href="auto-trading.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-robot"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>Live Trading Bot</h4>
                                                    <p>24/7 automated execution</p>
                                                </div>
                                            </a>
                                        </div>
                                        <div class="featured-card-v2">
                                            <div class="featured-icon-v2">🚀</div>
                                            <div class="featured-info-v2">
                                                <h4>Auto Trading Services</h4>
                                                <p>AI-driven strategies with 40%+ annual returns</p>
                                                <a href="auto-trading.php" class="featured-link-v2">View Full Service Page <i class="fas fa-arrow-right"></i></a>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <!-- Branding -->
                                    <div class="mega-panel-v2" id="mega-panel-v2-branding-solutions">
                                        <div class="panel-header-v2">
                                            <div class="panel-icon-v2">🎨</div>
                                            <div>
                                                <div class="panel-title-v2">Branding Solutions</div>
                                                <div class="panel-desc-v2">Complete brand identity that makes your business unforgettable</div>
                                            </div>
                                        </div>
                                        <div class="services-grid-v2">
                                            <a href="branding-solutions.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-vector-square"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>Logo Design</h4>
                                                    <p>Memorable brand marks</p>
                                                </div>
                                            </a>
                                            <a href="branding-solutions.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-palette"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>Visual Identity</h4>
                                                    <p>Complete design systems</p>
                                                </div>
                                            </a>
                                            <a href="branding-solutions.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-file-alt"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>Brand Guidelines</h4>
                                                    <p>Comprehensive brand books</p>
                                                </div>
                                            </a>
                                            <a href="branding-solutions.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-hashtag"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>Social Branding</h4>
                                                    <p>Cohesive social presence</p>
                                                </div>
                                            </a>
                                        </div>
                                        <div class="featured-card-v2">
                                            <div class="featured-icon-v2">💎</div>
                                            <div class="featured-info-v2">
                                                <h4>Branding Services</h4>
                                                <p>Complete brand identity for startups and enterprises</p>
                                                <a href="branding-solutions.php" class="featured-link-v2">View Full Service Page <i class="fas fa-arrow-right"></i></a>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <!-- AI Integration -->
                                    <div class="mega-panel-v2" id="mega-panel-v2-ai-integration">
                                        <div class="panel-header-v2">
                                            <div class="panel-icon-v2">🤖</div>
                                            <div>
                                                <div class="panel-title-v2">AI Integration</div>
                                                <div class="panel-desc-v2">Intelligent automation and machine learning for smarter operations</div>
                                            </div>
                                        </div>
                                        <div class="services-grid-v2">
                                            <a href="ai-integration.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-comments"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>AI Chatbots</h4>
                                                    <p>Intelligent support 24/7</p>
                                                </div>
                                            </a>
                                            <a href="ai-integration.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-chart-pie"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>Predictive Analytics</h4>
                                                    <p>Data-driven forecasting</p>
                                                </div>
                                            </a>
                                            <a href="ai-integration.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-cogs"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>Process Automation</h4>
                                                    <p>Smart workflow automation</p>
                                                </div>
                                            </a>
                                            <a href="ai-integration.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-eye"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>Computer Vision</h4>
                                                    <p>Image & video analysis</p>
                                                </div>
                                            </a>
                                        </div>
                                        <div class="featured-card-v2">
                                            <div class="featured-icon-v2">🧠</div>
                                            <div class="featured-info-v2">
                                                <h4>AI Integration Services</h4>
                                                <p>Transform your business with cutting-edge artificial intelligence</p>
                                                <a href="ai-integration.php" class="featured-link-v2">View Full Service Page <i class="fas fa-arrow-right"></i></a>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <!-- Digital Marketing -->
                                    <div class="mega-panel-v2" id="mega-panel-v2-digital-marketing">
                                        <div class="panel-header-v2">
                                            <div class="panel-icon-v2">📢</div>
                                            <div>
                                                <div class="panel-title-v2">Digital Marketing</div>
                                                <div class="panel-desc-v2">Data-driven marketing that drives traffic and conversions</div>
                                            </div>
                                        </div>
                                        <div class="services-grid-v2">
                                            <a href="digital-marketing.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-search"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>SEO Optimization</h4>
                                                    <p>Top search rankings</p>
                                                </div>
                                            </a>
                                            <a href="digital-marketing.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fab fa-google"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>Google Ads</h4>
                                                    <p>Targeted PPC campaigns</p>
                                                </div>
                                            </a>
                                            <a href="digital-marketing.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-envelope-open-text"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>Email Marketing</h4>
                                                    <p>Automated campaigns</p>
                                                </div>
                                            </a>
                                            <a href="digital-marketing.php#services-detail" class="service-card-v2">
                                                <div class="service-icon-v2"><i class="fas fa-chart-bar"></i></div>
                                                <div class="service-info-v2">
                                                    <h4>Analytics</h4>
                                                    <p>Performance insights</p>
                                                </div>
                                            </a>
                                        </div>
                                        <div class="featured-card-v2">
                                            <div class="featured-icon-v2">📊</div>
                                            <div class="featured-info-v2">
                                                <h4>Digital Marketing Services</h4>
                                                <p>Data-driven strategies that deliver measurable ROI</p>
                                                <a href="digital-marketing.php" class="featured-link-v2">View Full Service Page <i class="fas fa-arrow-right"></i></a>
                                            </div>
                                        </div>
                                    </div>
                                    
                                </div>
                            </div>
                        </div>
                    </li>
                    
                    <li class="sapcod-nav-item-v2">
                        <a href="index.php#testimonials" class="sapcod-nav-link-v2">
                             Clients's Says
                        </a>
                    </li>
                    </li>
                      <li class="sapcod-nav-item-v2">
                        <a href="#faq" class="sapcod-nav-link-v2">
                             Your Questions
                        </a>
                    </li>
                    <li class="sapcod-nav-item-v2">
                        <a href="index.php#contact" class="sapcod-nav-link-v2">
                             Connect With Us
                        </a>
                    </li>
                </ul>
                
                <!-- Actions -->
                <div class="sapcod-nav-actions-v2">
                    <!-- Theme Switcher -->
                    <div class="theme-switch-v2" id="themeSwitchV2" title="Toggle Dark/Light Mode">
                        <div class="theme-switch-track">
                            <i class="fas fa-sun"></i>
                        </div>
                        <div class="theme-switch-icons">
                            <i class="fas fa-sun"></i>
                            <i class="fas fa-moon"></i>
                        </div>
                    </div>
                    
                    <!-- Search -->
                    <button class="nav-search-btn-v2" id="navSearchBtnV2" aria-label="Search">
                        <i class="fas fa-search"></i>
                    </button>
                    
                    <!-- CTA -->
                    <a href="index.php#quote" class="nav-cta-btn-v2">
                        Get Quote <i class="fas fa-arrow-right"></i>
                    </a>
                    
                    <!-- Hamburger -->
                    <button class="nav-hamburger-v2" id="navHamburgerV2" aria-label="Menu">
                        <span></span>
                        <span></span>
                        <span></span>
                    </button>
                </div>
                
            </div>
        </nav>
    </header>
    
    <!-- Mega Menu Overlay -->
    <div class="mega-overlay-v2" id="sapcodMegaOverlayV2"></div>
    
    <!-- Mobile Menu Overlay -->
    <div class="mobile-menu-overlay-v2" id="mobileMenuOverlayV2"></div>
    
    <!-- Search Overlay -->
    <div class="search-overlay-v2" id="searchOverlayV2">
        <button class="search-close-v2" id="searchCloseV2" aria-label="Close">&times;</button>
        <form class="search-form-v2" onsubmit="return false;">
            <input type="text" class="search-input-v2" placeholder="Search services, projects, and more...">
            <button type="submit" class="search-submit-v2"><i class="fas fa-search"></i></button>
        </form>
    </div>

    <main>