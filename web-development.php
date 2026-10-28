<?php
$page_title = "Web Development Services";
require_once 'config.php';
include 'header.php';
?>

<!-- ============================================ -->
<!-- WEB DEVELOPMENT - ULTRA PREMIUM PAGE -->
<!-- ============================================ -->

<!-- Hero Banner -->
<section class="wd-hero">
    <div class="wd-hero-bg">
        <canvas id="wdCanvas"></canvas>
        <div class="wd-hero-orb wd-orb-1"></div>
        <div class="wd-hero-orb wd-orb-2"></div>
        <div class="wd-hero-grid"></div>
    </div>
    <div class="container">
        <div class="wd-hero-content">
            <div class="wd-hero-badge">
                <span class="badge-pulse"></span> Web Development Excellence
            </div>
            <h1>We Craft <span class="wd-gradient">Digital Experiences</span> That Convert</h1>
            <p>From stunning landing pages to complex enterprise platforms — we build websites that are fast, beautiful, and engineered for growth.</p>
            <div class="wd-hero-actions">
                <a href="#quote" class="wd-btn-primary">
                    <span>Start Your Project</span>
                    <i class="fas fa-arrow-right"></i>
                </a>
                <a href="#services-detail" class="wd-btn-outline">
                    <i class="fas fa-cubes"></i> Explore Services
                </a>
            </div>
            <div class="wd-hero-stats">
                <div class="wd-stat">
                    <div class="wd-stat-icon"><i class="fas fa-rocket"></i></div>
                    <div class="wd-stat-val"><span class="count-up" data-target="150">150</span>+</div>
                    <div class="wd-stat-lbl">Projects Delivered</div>
                </div>
                <div class="wd-stat">
                    <div class="wd-stat-icon"><i class="fas fa-bolt"></i></div>
                    <div class="wd-stat-val"><span class="count-up" data-target="99">99</span>%</div>
                    <div class="wd-stat-lbl">Performance Score</div>
                </div>
                <div class="wd-stat">
                    <div class="wd-stat-icon"><i class="fas fa-bullseye"></i></div>
                    <div class="wd-stat-val"><span class="count-up" data-target="99">99.8</span>%</div>
                    <div class="wd-stat-lbl">Client Satisfaction</div>
                </div>
            </div>
        </div>
    </div>
</section>

<!-- Services Showcase -->
<section class="wd-services" id="services-detail">
    <div class="container">
        <div class="wd-section-header">
            <span class="wd-chip">What We Build</span>
            <h2>Comprehensive <span class="highlight">Web Solutions</span></h2>
            <p>Every project is crafted with precision, powered by the latest technologies</p>
        </div>
        
        <div class="wd-services-showcase">
            <!-- Custom Websites -->
            <div class="wd-service-block">
                <div class="wd-service-visual">
                    <div class="wd-browser-mockup">
                        <div class="browser-header">
                            <span class="browser-dot red"></span>
                            <span class="browser-dot yellow"></span>
                            <span class="browser-dot green"></span>
                            <span class="browser-url">yourbrand.com</span>
                        </div>
                        <div class="browser-body">
                            <div class="browser-layout">
                                <div class="browser-sidebar"></div>
                                <div class="browser-main">
                                    <div class="browser-hero"></div>
                                    <div class="browser-cards">
                                        <div class="browser-card"></div>
                                        <div class="browser-card"></div>
                                        <div class="browser-card"></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="wd-float-tag tag-top">Custom Design</div>
                    <div class="wd-float-tag tag-bottom">Responsive</div>
                </div>
                <div class="wd-service-info">
                    <div class="wd-service-icon icon-blue"><i class="fas fa-laptop-code"></i></div>
                    <h3>Custom Website Development</h3>
                    <p>Bespoke websites tailored to your brand identity and business objectives. Every pixel is crafted with purpose, every interaction designed for conversion.</p>
                    <ul class="wd-feature-list">
                        <li><i class="fas fa-check-circle"></i> Unique, brand-focused designs that stand out</li>
                        <li><i class="fas fa-check-circle"></i> Mobile-first responsive architecture</li>
                        <li><i class="fas fa-check-circle"></i> SEO-optimized structure for better rankings</li>
                        <li><i class="fas fa-check-circle"></i> Lightning-fast performance under 1 second</li>
                        <li><i class="fas fa-check-circle"></i> Smooth animations and micro-interactions</li>
                    </ul>
                </div>
            </div>
            
            <!-- E-Commerce -->
            <div class="wd-service-block reverse">
                <div class="wd-service-visual">
                    <div class="wd-ecommerce-mockup">
                        <div class="ec-header">
                            <span class="ec-logo">SHOP</span>
                            <span class="ec-cart">🛒 3</span>
                        </div>
                        <div class="ec-grid">
                            <div class="ec-product">
                                <div class="ec-product-img"></div>
                                <div class="ec-product-info">
                                    <div class="ec-product-name"></div>
                                    <div class="ec-product-price"></div>
                                </div>
                            </div>
                            <div class="ec-product">
                                <div class="ec-product-img"></div>
                                <div class="ec-product-info">
                                    <div class="ec-product-name"></div>
                                    <div class="ec-product-price"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="wd-float-tag tag-top green-tag">Secure Payments</div>
                </div>
                <div class="wd-service-info">
                    <div class="wd-service-icon icon-green"><i class="fas fa-shopping-cart"></i></div>
                    <h3>E-Commerce Development</h3>
                    <p>Powerful online stores designed to maximize sales. Complete with secure payment processing, intuitive product management, and advanced analytics.</p>
                    <ul class="wd-feature-list">
                        <li><i class="fas fa-check-circle"></i> Multi-payment gateway integration</li>
                        <li><i class="fas fa-check-circle"></i> Advanced inventory management system</li>
                        <li><i class="fas fa-check-circle"></i> AI-powered product recommendations</li>
                        <li><i class="fas fa-check-circle"></i> Abandoned cart recovery automation</li>
                        <li><i class="fas fa-check-circle"></i> Real-time analytics and reporting dashboard</li>
                    </ul>
                </div>
            </div>
            
            <!-- Web Applications -->
            <div class="wd-service-block">
                <div class="wd-service-visual">
                    <div class="wd-app-mockup">
                        <div class="app-sidebar">
                            <div class="app-menu-item active"></div>
                            <div class="app-menu-item"></div>
                            <div class="app-menu-item"></div>
                            <div class="app-menu-item"></div>
                        </div>
                        <div class="app-content">
                            <div class="app-header"></div>
                            <div class="app-table">
                                <div class="app-table-row"></div>
                                <div class="app-table-row"></div>
                                <div class="app-table-row"></div>
                            </div>
                        </div>
                    </div>
                    <div class="wd-float-tag tag-top purple-tag">Scalable</div>
                </div>
                <div class="wd-service-info">
                    <div class="wd-service-icon icon-purple"><i class="fas fa-code"></i></div>
                    <h3>Web Application Development</h3>
                    <p>Complex, feature-rich web applications that solve real business problems. Built with scalability, security, and user experience at the core.</p>
                    <ul class="wd-feature-list">
                        <li><i class="fas fa-check-circle"></i> Custom dashboards and admin panels</li>
                        <li><i class="fas fa-check-circle"></i> Role-based authentication systems</li>
                        <li><i class="fas fa-check-circle"></i> Real-time data processing & APIs</li>
                        <li><i class="fas fa-check-circle"></i> Cloud-native architecture for scalability</li>
                        <li><i class="fas fa-check-circle"></i> Third-party service integrations</li>
                    </ul>
                </div>
            </div>
        </div>
    </div>
</section>

<!-- Technology Stack -->
<section class="wd-tech">
    <div class="container">
        <div class="wd-section-header">
            <span class="wd-chip">Our Arsenal</span>
            <h2>Powered by <span class="highlight">Modern Technology</span></h2>
            <p>We use cutting-edge tools and frameworks to deliver exceptional results</p>
        </div>
        
        <div class="wd-tech-showcase">
            <div class="wd-tech-category">
                <div class="wd-tech-icon-wrap">
                    <i class="fas fa-paint-brush"></i>
                </div>
                <h4>Frontend</h4>
                <div class="wd-tech-orbit">
                    <span class="tech-bubble" style="--i:1">React</span>
                    <span class="tech-bubble" style="--i:2">Next.js</span>
                    <span class="tech-bubble" style="--i:3">Vue.js</span>
                    <span class="tech-bubble" style="--i:4">TypeScript</span>
                    <span class="tech-bubble" style="--i:5">Tailwind</span>
                    <span class="tech-bubble" style="--i:6">Angular</span>
                </div>
            </div>
            <div class="wd-tech-category">
                <div class="wd-tech-icon-wrap">
                    <i class="fas fa-server"></i>
                </div>
                <h4>Backend</h4>
                <div class="wd-tech-orbit">
                    <span class="tech-bubble" style="--i:1">Node.js</span>
                    <span class="tech-bubble" style="--i:2">PHP</span>
                    <span class="tech-bubble" style="--i:3">Python</span>
                    <span class="tech-bubble" style="--i:4">Laravel</span>
                    <span class="tech-bubble" style="--i:5">MySQL</span>
                    <span class="tech-bubble" style="--i:6">MongoDB</span>
                </div>
            </div>
            <div class="wd-tech-category">
                <div class="wd-tech-icon-wrap">
                    <i class="fas fa-cloud"></i>
                </div>
                <h4>Cloud & DevOps</h4>
                <div class="wd-tech-orbit">
                    <span class="tech-bubble" style="--i:1">AWS</span>
                    <span class="tech-bubble" style="--i:2">Docker</span>
                    <span class="tech-bubble" style="--i:3">Kubernetes</span>
                    <span class="tech-bubble" style="--i:4">CI/CD</span>
                    <span class="tech-bubble" style="--i:5">Nginx</span>
                    <span class="tech-bubble" style="--i:6">Cloudflare</span>
                </div>
            </div>
        </div>
    </div>
</section>

<!-- Process Timeline -->
<section class="wd-process">
    <div class="container">
        <div class="wd-section-header">
            <span class="wd-chip">How We Work</span>
            <h2>Our Proven <span class="highlight">Development Process</span></h2>
            <p>A systematic approach that ensures quality, transparency, and on-time delivery</p>
        </div>
        
        <div class="wd-process-flow">
            <div class="wd-process-card">
                <div class="wd-process-num">01</div>
                <div class="wd-process-icon-wrap p-blue">
                    <i class="fas fa-search"></i>
                </div>
                <h4>Discovery</h4>
                <p>Deep dive into your business goals, target audience, and competitive landscape</p>
                <span class="wd-process-tag">Research</span>
            </div>
            <div class="wd-process-connector">
                <div class="connector-line"></div>
                <div class="connector-arrow"><i class="fas fa-chevron-right"></i></div>
            </div>
            <div class="wd-process-card">
                <div class="wd-process-num">02</div>
                <div class="wd-process-icon-wrap p-green">
                    <i class="fas fa-pencil-ruler"></i>
                </div>
                <h4>Design</h4>
                <p>Wireframes, mockups, and interactive prototypes for your approval</p>
                <span class="wd-process-tag">Prototype</span>
            </div>
            <div class="wd-process-connector">
                <div class="connector-line"></div>
                <div class="connector-arrow"><i class="fas fa-chevron-right"></i></div>
            </div>
            <div class="wd-process-card">
                <div class="wd-process-num">03</div>
                <div class="wd-process-icon-wrap p-purple">
                    <i class="fas fa-code"></i>
                </div>
                <h4>Development</h4>
                <p>Clean code with regular sprints, updates, and milestone reviews</p>
                <span class="wd-process-tag">Build</span>
            </div>
            <div class="wd-process-connector">
                <div class="connector-line"></div>
                <div class="connector-arrow"><i class="fas fa-chevron-right"></i></div>
            </div>
            <div class="wd-process-card">
                <div class="wd-process-num">04</div>
                <div class="wd-process-icon-wrap p-orange">
                    <i class="fas fa-rocket"></i>
                </div>
                <h4>Launch</h4>
                <p>Rigorous testing, deployment, and ongoing support & optimization</p>
                <span class="wd-process-tag">Deploy</span>
            </div>
        </div>
    </div>
</section>

<!-- CTA -->
<section class="wd-cta" id="quote">
    <div class="container">
        <div class="wd-cta-wrapper">
            <div class="wd-cta-glow"></div>
            <h2>Ready to Build Something <span class="wd-gradient">Amazing</span>?</h2>
            <p>Let's discuss your project and turn your vision into a powerful digital reality</p>
            <div class="wd-cta-buttons">
                <a href="#contact" class="wd-btn-primary">
                    <i class="fas fa-paper-plane"></i> Get Free Consultation
                </a>
                <a href="tel:+919876543210" class="wd-btn-white">
                    <i class="fas fa-phone"></i> +91 7838 02 0709
                </a>
            </div>
        </div>
    </div>
</section>

<?php include 'footer.php'; ?>