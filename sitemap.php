<?php
$page_title = "Sitemap";
require_once 'config.php';
include 'header.php';
?>

<!-- ============================================ -->
<!-- SITEMAP PAGE -->
<!-- ============================================ -->

<!-- Page Banner -->
<section class="sm-banner">
    <div class="sm-banner-bg">
        <div class="sm-banner-orb"></div>
        <div class="sm-banner-grid"></div>
    </div>
    <div class="container">
        <div class="sm-banner-content">
            <div class="sm-breadcrumb">
                <a href="index.php">Home</a> <i class="fas fa-chevron-right"></i> 
                <span>Sitemap</span>
            </div>
            <h1>Website <span class="gradient-text">Sitemap</span></h1>
            <p class="sm-subtitle">A complete overview of all pages and sections available on the SapCod website. Use this page to easily navigate to any part of our site.</p>
        </div>
    </div>
</section>

<!-- Sitemap Content -->
<section class="sm-content">
    <div class="container">
        <div class="sm-wrapper">
            
            <!-- Main Pages -->
            <div class="sm-section">
                <div class="sm-section-header">
                    <div class="sm-section-icon"><i class="fas fa-home"></i></div>
                    <h2>Main Pages</h2>
                </div>
                <div class="sm-grid">
                    <a href="index.php" class="sm-card">
                        <div class="sm-card-icon main-icon"><i class="fas fa-home"></i></div>
                        <div class="sm-card-info">
                            <h4>Home Page</h4>
                            <p>The main landing page with hero section, services overview, and company introduction</p>
                        </div>
                        <i class="fas fa-arrow-right sm-arrow"></i>
                    </a>
                    <a href="index.php#about" class="sm-card">
                        <div class="sm-card-icon main-icon"><i class="fas fa-info-circle"></i></div>
                        <div class="sm-card-info">
                            <h4>About Us</h4>
                            <p>Learn about SapCod's mission, vision, team, and our journey since 2014</p>
                        </div>
                        <i class="fas fa-arrow-right sm-arrow"></i>
                    </a>
                    <a href="index.php#services" class="sm-card">
                        <div class="sm-card-icon main-icon"><i class="fas fa-cogs"></i></div>
                        <div class="sm-card-info">
                            <h4>Services Overview</h4>
                            <p>Overview of all six core services offered by SapCod</p>
                        </div>
                        <i class="fas fa-arrow-right sm-arrow"></i>
                    </a>
                    <a href="index.php#testimonials" class="sm-card">
                        <div class="sm-card-icon main-icon"><i class="fas fa-star"></i></div>
                        <div class="sm-card-info">
                            <h4>Testimonials</h4>
                            <p>Read what our clients say about working with SapCod</p>
                        </div>
                        <i class="fas fa-arrow-right sm-arrow"></i>
                    </a>
                    <a href="index.php#faq" class="sm-card">
                        <div class="sm-card-icon main-icon"><i class="fas fa-question-circle"></i></div>
                        <div class="sm-card-info">
                            <h4>FAQ</h4>
                            <p>Frequently asked questions about our services, process, and support</p>
                        </div>
                        <i class="fas fa-arrow-right sm-arrow"></i>
                    </a>
                    <a href="index.php#contact" class="sm-card">
                        <div class="sm-card-icon main-icon"><i class="fas fa-envelope"></i></div>
                        <div class="sm-card-info">
                            <h4>Contact Us</h4>
                            <p>Get in touch with our team for inquiries, quotes, and support</p>
                        </div>
                        <i class="fas fa-arrow-right sm-arrow"></i>
                    </a>
                </div>
            </div>
            
            <!-- Service Pages -->
<div class="sm-section">
    <div class="sm-section-header">
        <div class="sm-section-icon service-icon-bg"><i class="fas fa-briefcase"></i></div>
        <h2>Service Pages</h2>
    </div>
    <div class="sm-grid">
        <a href="web-development.php" class="sm-card">
            <div class="sm-card-icon icon-blue"><i class="fas fa-globe"></i></div>
            <div class="sm-card-info">
                <h4>Web Development</h4>
                <p>Custom websites, e-commerce, PWAs, CMS, and landing pages</p>
                <span class="sm-card-tag">Popular</span>
            </div>
            <i class="fas fa-arrow-right sm-arrow"></i>
        </a>
        <a href="program-development.php" class="sm-card">
            <div class="sm-card-icon icon-green"><i class="fas fa-code"></i></div>
            <div class="sm-card-info">
                <h4>Program Development</h4>
                <p>Desktop apps, cloud solutions, API development, database systems</p>
            </div>
            <i class="fas fa-arrow-right sm-arrow"></i>
        </a>
        <a href="auto-trading.php" class="sm-card">
            <div class="sm-card-icon icon-purple"><i class="fas fa-chart-line"></i></div>
            <div class="sm-card-info">
                <h4>Auto Trading Strategy</h4>
                <p>AI strategy builder, backtesting, risk management, live trading bots</p>
                <span class="sm-card-tag new-tag">Trending</span>
            </div>
            <i class="fas fa-arrow-right sm-arrow"></i>
        </a>
        <a href="branding-solutions.php" class="sm-card">
            <div class="sm-card-icon icon-amber"><i class="fas fa-paint-brush"></i></div>
            <div class="sm-card-info">
                <h4>Branding Solutions</h4>
                <p>Logo design, visual identity, brand guidelines, social media branding</p>
            </div>
            <i class="fas fa-arrow-right sm-arrow"></i>
        </a>
        <a href="ai-integration.php" class="sm-card">
            <div class="sm-card-icon icon-teal"><i class="fas fa-robot"></i></div>
            <div class="sm-card-info">
                <h4>AI Integration</h4>
                <p>Chatbots, predictive analytics, process automation, computer vision</p>
                <span class="sm-card-tag ai-tag">AI</span>
            </div>
            <i class="fas fa-arrow-right sm-arrow"></i>
        </a>
        <a href="digital-marketing.php" class="sm-card">
            <div class="sm-card-icon icon-rose"><i class="fas fa-search"></i></div>
            <div class="sm-card-info">
                <h4>SEO & Digital Marketing</h4>
                <p>SEO optimization, Google Ads, social media, content & email marketing</p>
            </div>
            <i class="fas fa-arrow-right sm-arrow"></i>
        </a>
    </div>
</div>
            
            <!-- Legal Pages -->
            <div class="sm-section">
                <div class="sm-section-header">
                    <div class="sm-section-icon legal-icon"><i class="fas fa-gavel"></i></div>
                    <h2>Legal Pages</h2>
                </div>
                <div class="sm-grid sm-grid-3">
                    <a href="privacy-policy.php" class="sm-card">
                        <div class="sm-card-icon pp-icon"><i class="fas fa-shield-alt"></i></div>
                        <div class="sm-card-info">
                            <h4>Privacy Policy</h4>
                            <p>How we collect, use, and protect your personal information</p>
                        </div>
                        <i class="fas fa-arrow-right sm-arrow"></i>
                    </a>
                    <a href="terms-of-service.php" class="sm-card">
                        <div class="sm-card-icon tos-icon"><i class="fas fa-file-contract"></i></div>
                        <div class="sm-card-info">
                            <h4>Terms of Service</h4>
                            <p>Terms and conditions governing the use of our services</p>
                        </div>
                        <i class="fas fa-arrow-right sm-arrow"></i>
                    </a>
                    <a href="cookie-policy.php" class="sm-card">
                        <div class="sm-card-icon cp-icon"><i class="fas fa-cookie-bite"></i></div>
                        <div class="sm-card-info">
                            <h4>Cookie Policy</h4>
                            <p>Information about cookies used on our website</p>
                        </div>
                        <i class="fas fa-arrow-right sm-arrow"></i>
                    </a>
                </div>
            </div>
            
            <!-- Quick Links -->
            <div class="sm-section">
                <div class="sm-section-header">
                    <div class="sm-section-icon quick-icon"><i class="fas fa-link"></i></div>
                    <h2>Quick Links</h2>
                </div>
                <div class="sm-quick-links">
                    <a href="index.php#quote" class="sm-quick-card">
                        <div class="sm-quick-icon"><i class="fas fa-paper-plane"></i></div>
                        <span>Get a Free Quote</span>
                    </a>
                    <a href="index.php#contact" class="sm-quick-card">
                        <div class="sm-quick-icon"><i class="fas fa-envelope"></i></div>
                        <span>Contact Us</span>
                    </a>
                    <a href="mailto:info@sapcod.com" class="sm-quick-card">
                        <div class="sm-quick-icon"><i class="fas fa-at"></i></div>
                        <span>Email Support</span>
                    </a>
                    <a href="tel:+919876543210" class="sm-quick-card">
                        <div class="sm-quick-icon"><i class="fas fa-phone"></i></div>
                        <span>Call Us</span>
                    </a>
                    <a href="https://wa.me/919876543210" target="_blank" class="sm-quick-card">
                        <div class="sm-quick-icon"><i class="fab fa-whatsapp"></i></div>
                        <span>WhatsApp Chat</span>
                    </a>
                    <a href="#" class="sm-quick-card" id="backToTop">
                        <div class="sm-quick-icon"><i class="fas fa-arrow-up"></i></div>
                        <span>Back to Top</span>
                    </a>
                </div>
            </div>
            
            <!-- XML Sitemap Info -->
            <div class="sm-xml-info">
                <div class="sm-xml-card">
                    <div class="sm-xml-icon"><i class="fas fa-sitemap"></i></div>
                    <div>
                        <h3>XML Sitemap for Search Engines</h3>
                        <p>Our XML sitemap is available at <a href="sitemap.xml"><code>/sitemap.xml</code></a> for search engine crawlers. This HTML sitemap is designed for human visitors to easily navigate our website.</p>
                    </div>
                </div>
            </div>
            
        </div>
    </div>
</section>

<style>
/* ============================================ */
/* SITEMAP PAGE STYLES - FIXED ALIGNMENT */
/* ============================================ */

/* Banner */
.sm-banner {
    position: relative; padding: 140px 0 80px;
    background: #f8fafc; overflow: hidden; isolation: isolate;
}
[data-theme="dark"] .sm-banner { background: #0a0a14; }
.sm-banner-bg { position: absolute; inset: 0; pointer-events: none; z-index: 0; }
.sm-banner-orb {
    position: absolute; width: 400px; height: 400px;
    background: rgba(139,92,246,0.04); border-radius: 50%;
    filter: blur(80px); top: -100px; right: -100px;
}
.sm-banner-grid {
    position: absolute; inset: 0;
    background-image: linear-gradient(rgba(139,92,246,0.03) 1px, transparent 1px),
                      linear-gradient(90deg, rgba(139,92,246,0.03) 1px, transparent 1px);
    background-size: 40px 40px;
}
.sm-banner-content { position: relative; z-index: 1; text-align: center; max-width: 700px; margin: 0 auto; }
.sm-breadcrumb { font-size: 0.85rem; margin-bottom: 16px; }
.sm-breadcrumb a { color: #0066ff; text-decoration: none; }
.sm-breadcrumb span { color: #888; }
.sm-breadcrumb i { font-size: 0.6rem; color: #ccc; margin: 0 8px; }
.sm-banner-content h1 { font-size: clamp(2rem, 4vw, 3rem); font-weight: 800; color: #0f172a; margin-bottom: 12px; }
[data-theme="dark"] .sm-banner-content h1 { color: #e8e8f0; }
.gradient-text {
    background: linear-gradient(135deg, #0066ff, #339966);
    -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
}
.sm-banner-content p { color: #64748b; }
.sm-subtitle { font-size: 1rem; max-width: 550px; margin: 8px auto 0; line-height: 1.6; }

/* Content */
.sm-content { padding: 60px 0 80px; background: #fff; }
[data-theme="dark"] .sm-content { background: #0a0a1a; }
.sm-content .container { max-width: 1100px; margin: 0 auto; padding: 0 20px; }

/* Section */
.sm-section { margin-bottom: 50px; }
.sm-section:last-child { margin-bottom: 0; }

.sm-section-header {
    display: flex; align-items: center; gap: 14px; margin-bottom: 24px;
    padding-bottom: 14px; border-bottom: 2px solid #f1f5f9;
}
[data-theme="dark"] .sm-section-header { border-bottom-color: #1e293b; }
.sm-section-icon {
    width: 44px; height: 44px; border-radius: 12px;
    display: flex; align-items: center; justify-content: center;
    font-size: 1.1rem;
    flex-shrink: 0;
}
.sm-section-header .main-icon-bg { background: rgba(0,102,255,0.08); color: #0066ff; }
.sm-section-header .service-icon-bg { background: rgba(51,153,102,0.08); color: #339966; }
.sm-section-header .legal-icon-bg { background: rgba(139,92,246,0.08); color: #8b5cf6; }
.sm-section-header .quick-icon-bg { background: rgba(245,158,11,0.08); color: #f59e0b; }
.sm-section-header h2 { font-size: 1.4rem; font-weight: 700; color: #0f172a; margin: 0; }
[data-theme="dark"] .sm-section-header h2 { color: #e0e0e0; }

/* Grid - FIXED: Equal height rows */
.sm-grid { 
    display: grid; 
    grid-template-columns: repeat(2, 1fr); 
    gap: 14px; 
    align-items: stretch;
}
.sm-grid-3 { 
    grid-template-columns: repeat(3, 1fr); 
}

/* Cards - FIXED: Equal height and proper alignment */
.sm-card {
    display: flex; 
    align-items: flex-start;
    gap: 14px;
    padding: 20px; 
    background: #fff; 
    border-radius: 14px;
    border: 1px solid #e2e8f0; 
    text-decoration: none;
    transition: all 0.3s ease; 
    height: 100%;
    min-height: 90px;
}
[data-theme="dark"] .sm-card { background: #1a1a30; border-color: #2a2a4a; }
.sm-card:hover {
    transform: translateY(-4px); 
    box-shadow: 0 12px 30px rgba(0,0,0,0.06);
    border-color: rgba(0,102,255,0.2);
}
[data-theme="dark"] .sm-card:hover { box-shadow: 0 12px 30px rgba(0,0,0,0.3); }

/* Card Icon - FIXED: Consistent sizing */
.sm-card-icon {
    width: 46px; 
    height: 46px; 
    min-width: 46px;
    max-width: 46px;
    border-radius: 12px;
    display: flex; 
    align-items: center; 
    justify-content: center;
    font-size: 1.1rem; 
    transition: all 0.3s;
    flex-shrink: 0;
    margin-top: 2px;
}
.sm-card:hover .sm-card-icon { transform: scale(1.08) rotate(-5deg); }

/* Service icon colors */
.sm-card .icon-blue { background: rgba(0,102,255,0.08); color: #0066ff; }
.sm-card .icon-green { background: rgba(51,153,102,0.08); color: #339966; }
.sm-card .icon-purple { background: rgba(139,92,246,0.08); color: #8b5cf6; }
.sm-card .icon-amber { background: rgba(245,158,11,0.08); color: #f59e0b; }
.sm-card .icon-teal { background: rgba(20,184,166,0.08); color: #14b8a6; }
.sm-card .icon-rose { background: rgba(244,63,94,0.08); color: #f43f5e; }

/* Card Info - FIXED: Flex grow for equal content area */
.sm-card-info { 
    flex: 1; 
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
}
.sm-card-info h4 { 
    font-size: 0.95rem; 
    font-weight: 700; 
    color: #0f172a; 
    margin-bottom: 4px;
    line-height: 1.3;
}
[data-theme="dark"] .sm-card-info h4 { color: #e0e0e0; }
.sm-card-info p { 
    font-size: 0.78rem; 
    color: #64748b; 
    margin: 0; 
    line-height: 1.4;
}
[data-theme="dark"] .sm-card-info p { color: #94a3b8; }

/* Tags */
.sm-card-tag {
    display: inline-block; 
    padding: 2px 8px; 
    border-radius: 4px;
    font-size: 0.62rem; 
    font-weight: 700; 
    text-transform: uppercase; 
    letter-spacing: 0.5px;
    margin-top: 6px;
    align-self: flex-start;
    background: rgba(0,102,255,0.1); 
    color: #0066ff;
}
.sm-card-tag.new-tag { background: rgba(139,92,246,0.1); color: #8b5cf6; }
.sm-card-tag.ai-tag { background: rgba(20,184,166,0.1); color: #14b8a6; }

/* Arrow - FIXED: Proper alignment */
.sm-arrow {
    color: #cbd5e1; 
    font-size: 0.8rem; 
    transition: all 0.3s;
    flex-shrink: 0;
    align-self: center;
    margin-left: auto;
}
.sm-card:hover .sm-arrow {
    color: #0066ff; 
    transform: translateX(4px);
}

/* Quick Links */
.sm-quick-links { 
    display: grid; 
    grid-template-columns: repeat(6, 1fr); 
    gap: 12px; 
}
.sm-quick-card {
    display: flex; 
    flex-direction: column; 
    align-items: center; 
    gap: 8px;
    padding: 20px 14px; 
    background: #fff; 
    border-radius: 14px;
    border: 1px solid #e2e8f0; 
    text-decoration: none;
    text-align: center; 
    transition: all 0.3s;
}
[data-theme="dark"] .sm-quick-card { background: #1a1a30; border-color: #2a2a4a; }
.sm-quick-card:hover {
    transform: translateY(-4px); 
    box-shadow: 0 10px 25px rgba(0,0,0,0.05);
    border-color: rgba(245,158,11,0.3);
}
.sm-quick-icon {
    width: 42px; 
    height: 42px; 
    border-radius: 50%;
    background: rgba(245,158,11,0.06); 
    color: #f59e0b;
    display: flex; 
    align-items: center; 
    justify-content: center;
    font-size: 1rem; 
    transition: all 0.3s;
}
.sm-quick-card:hover .sm-quick-icon {
    background: #f59e0b; 
    color: #fff;
}
.sm-quick-card span {
    font-size: 0.78rem; 
    font-weight: 600; 
    color: #475569;
}
[data-theme="dark"] .sm-quick-card span { color: #94a3b8; }

/* XML Info */
.sm-xml-info { margin-top: 40px; }
.sm-xml-card {
    display: flex; 
    align-items: flex-start; 
    gap: 14px;
    padding: 24px; 
    background: #f8fafc; 
    border-radius: 16px;
    border: 1px solid #e2e8f0;
}
[data-theme="dark"] .sm-xml-card { background: #1a1a30; border-color: #2a2a4a; }
.sm-xml-icon {
    width: 48px; 
    height: 48px; 
    border-radius: 12px;
    background: rgba(139,92,246,0.08); 
    color: #8b5cf6;
    display: flex; 
    align-items: center; 
    justify-content: center;
    font-size: 1.2rem; 
    flex-shrink: 0;
}
.sm-xml-card h3 { font-size: 1rem; font-weight: 700; color: #0f172a; margin-bottom: 4px; }
[data-theme="dark"] .sm-xml-card h3 { color: #e0e0e0; }
.sm-xml-card p { font-size: 0.85rem; color: #64748b; margin: 0; }
.sm-xml-card code { background: #e2e8f0; padding: 2px 6px; border-radius: 3px; font-size: 0.82rem; }
[data-theme="dark"] .sm-xml-card code { background: #2a2a4a; }

/* ============================================ */
/*           MOBILE RESPONSIVE                   */
/* ============================================ */

@media (max-width: 1024px) {
    .sm-grid-3 { grid-template-columns: repeat(2, 1fr); }
    .sm-quick-links { grid-template-columns: repeat(3, 1fr); }
}

@media (max-width: 768px) {
    .sm-banner { padding: 120px 0 60px; }
    .sm-grid { grid-template-columns: 1fr; }
    .sm-grid-3 { grid-template-columns: 1fr; }
    .sm-quick-links { grid-template-columns: repeat(3, 1fr); }
    .sm-card { padding: 16px; min-height: auto; }
    .sm-card-icon { width: 40px; height: 40px; min-width: 40px; max-width: 40px; }
}

@media (max-width: 480px) {
    .sm-quick-links { grid-template-columns: repeat(2, 1fr); }
    .sm-section-header h2 { font-size: 1.2rem; }
    .sm-card-info h4 { font-size: 0.88rem; }
    .sm-card { padding: 14px; }
}
</style>

<script>
// Back to top button functionality
document.getElementById('backToTop')?.addEventListener('click', function(e) {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
});
</script>

<?php include 'footer.php'; ?>