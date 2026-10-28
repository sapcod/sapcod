<?php
$page_title = "Program Development Services";
require_once 'config.php';
include 'header.php';
?>

<!-- ============================================ -->
<!-- PROGRAM DEVELOPMENT - ULTRA PREMIUM PAGE -->
<!-- ============================================ -->

<!-- Hero Banner -->
<section class="pd-hero">
    <div class="pd-hero-bg">
        <canvas id="pdCanvas"></canvas>
        <div class="pd-hero-orb pd-orb-1"></div>
        <div class="pd-hero-orb pd-orb-2"></div>
        <div class="pd-hero-grid"></div>
        <div class="pd-code-rain"></div>
    </div>
    <div class="container">
        <div class="pd-hero-content">
            <div class="pd-hero-badge">
                <span class="badge-pulse"></span> Enterprise Software Development
            </div>
            <h1>We Engineer <span class="pd-gradient">Powerful Software</span> That Scales</h1>
            <p>From desktop applications to cloud-native platforms — we build robust, secure, and scalable software solutions tailored to your business processes.</p>
            <div class="pd-hero-actions">
                <a href="#quote" class="pd-btn-primary">
                    <span>Start Your Project</span>
                    <i class="fas fa-arrow-right"></i>
                </a>
                <a href="#services-detail" class="pd-btn-outline">
                    <i class="fas fa-cubes"></i> Explore Services
                </a>
            </div>
            <div class="pd-hero-stats">
                <div class="pd-stat">
                    <div class="pd-stat-icon">💻</div>
                    <div class="pd-stat-val"><span class="count-up" data-target="200">0</span>+</div>
                    <div class="pd-stat-lbl">Applications Built</div>
                </div>
                <div class="pd-stat">
                    <div class="pd-stat-icon">⚡</div>
                    <div class="pd-stat-val"><span class="count-up" data-target="99">0</span>.9%</div>
                    <div class="pd-stat-lbl">Uptime Guarantee</div>
                </div>
                <div class="pd-stat">
                    <div class="pd-stat-icon">🔒</div>
                    <div class="pd-stat-val"><span class="count-up" data-target="100">0</span>%</div>
                    <div class="pd-stat-lbl">Security Compliance</div>
                </div>
            </div>
        </div>
    </div>
</section>

<!-- Services Showcase -->
<section class="pd-services" id="services-detail">
    <div class="container">
        <div class="pd-section-header">
            <span class="pd-chip">What We Build</span>
            <h2>Comprehensive <span class="highlight">Software Solutions</span></h2>
            <p>Enterprise-grade applications engineered for performance, security, and scalability</p>
        </div>
        
        <div class="pd-services-showcase">
            
            <!-- Desktop Applications -->
            <div class="pd-service-block">
                <div class="pd-service-visual">
                    <div class="pd-desktop-mockup">
                        <div class="desktop-titlebar">
                            <span class="desktop-logo">🖥️</span>
                            <span class="desktop-title">Enterprise App v2.0</span>
                            <span class="desktop-controls">
                                <span class="desk-ctrl min">−</span>
                                <span class="desk-ctrl max">□</span>
                                <span class="desk-ctrl close">×</span>
                            </span>
                        </div>
                        <div class="desktop-toolbar">
                            <span class="toolbar-item active">File</span>
                            <span class="toolbar-item">Edit</span>
                            <span class="toolbar-item">View</span>
                            <span class="toolbar-item">Tools</span>
                            <span class="toolbar-item">Help</span>
                        </div>
                        <div class="desktop-content">
                            <div class="desktop-sidebar">
                                <div class="d-sidebar-item active"></div>
                                <div class="d-sidebar-item"></div>
                                <div class="d-sidebar-item"></div>
                                <div class="d-sidebar-item"></div>
                            </div>
                            <div class="desktop-main">
                                <div class="d-data-grid">
                                    <div class="d-data-row header">
                                        <div class="d-cell"></div><div class="d-cell"></div><div class="d-cell"></div>
                                    </div>
                                    <div class="d-data-row">
                                        <div class="d-cell"></div><div class="d-cell"></div><div class="d-cell"></div>
                                    </div>
                                    <div class="d-data-row">
                                        <div class="d-cell"></div><div class="d-cell"></div><div class="d-cell"></div>
                                    </div>
                                    <div class="d-data-row">
                                        <div class="d-cell"></div><div class="d-cell"></div><div class="d-cell"></div>
                                    </div>
                                </div>
                                <div class="d-statusbar">
                                    <span>Ready</span><span>Users: 1,247</span><span>CPU: 12%</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="pd-float-tag tag-top">Cross-Platform</div>
                    <div class="pd-float-tag tag-bottom">Native Performance</div>
                </div>
                <div class="pd-service-info">
                    <div class="pd-service-icon icon-blue"><i class="fas fa-desktop"></i></div>
                    <h3>Desktop Application Development</h3>
                    <p>Powerful native desktop applications for Windows, macOS, and Linux. Built with performance and user experience as top priorities.</p>
                    <ul class="pd-feature-list">
                        <li><i class="fas fa-check-circle"></i> Cross-platform compatibility (Windows, macOS, Linux)</li>
                        <li><i class="fas fa-check-circle"></i> Native performance with smooth UI/UX</li>
                        <li><i class="fas fa-check-circle"></i> Offline-first architecture with data sync</li>
                        <li><i class="fas fa-check-circle"></i> Advanced data visualization and reporting</li>
                        <li><i class="fas fa-check-circle"></i> Integration with hardware and peripherals</li>
                    </ul>
                </div>
            </div>
            
            <!-- Cloud Solutions -->
            <div class="pd-service-block reverse">
                <div class="pd-service-visual">
                    <div class="pd-cloud-mockup">
                        <div class="cloud-header">
                            <span>☁️ Cloud Infrastructure</span>
                            <span class="cloud-status online">● Active</span>
                        </div>
                        <div class="cloud-servers">
                            <div class="cloud-server">
                                <div class="server-icon">🖥️</div>
                                <div class="server-info">
                                    <div class="server-name">App Server 01</div>
                                    <div class="server-bar"><div class="server-fill" style="width:45%"></div></div>
                                </div>
                                <span class="server-status up">UP</span>
                            </div>
                            <div class="cloud-server">
                                <div class="server-icon">🗄️</div>
                                <div class="server-info">
                                    <div class="server-name">Database Primary</div>
                                    <div class="server-bar"><div class="server-fill" style="width:62%"></div></div>
                                </div>
                                <span class="server-status up">UP</span>
                            </div>
                            <div class="cloud-server">
                                <div class="server-icon">⚡</div>
                                <div class="server-info">
                                    <div class="server-name">Cache Layer</div>
                                    <div class="server-bar"><div class="server-fill" style="width:28%"></div></div>
                                </div>
                                <span class="server-status up">UP</span>
                            </div>
                            <div class="cloud-server">
                                <div class="server-icon">🔒</div>
                                <div class="server-info">
                                    <div class="server-name">Security Gateway</div>
                                    <div class="server-bar"><div class="server-fill" style="width:15%"></div></div>
                                </div>
                                <span class="server-status up">UP</span>
                            </div>
                        </div>
                    </div>
                    <div class="pd-float-tag tag-top green-tag">Auto-Scaling</div>
                </div>
                <div class="pd-service-info">
                    <div class="pd-service-icon icon-green"><i class="fas fa-cloud"></i></div>
                    <h3>Cloud-Native Solutions</h3>
                    <p>Scalable cloud applications that grow with your business. Microservices architecture with high availability and fault tolerance built-in.</p>
                    <ul class="pd-feature-list">
                        <li><i class="fas fa-check-circle"></i> Auto-scaling microservices architecture</li>
                        <li><i class="fas fa-check-circle"></i> Multi-cloud deployment (AWS, GCP, Azure)</li>
                        <li><i class="fas fa-check-circle"></i> Containerized with Docker & Kubernetes</li>
                        <li><i class="fas fa-check-circle"></i> Real-time monitoring and alerting</li>
                        <li><i class="fas fa-check-circle"></i> Disaster recovery and backup strategies</li>
                    </ul>
                </div>
            </div>
            
            <!-- API Development -->
            <div class="pd-service-block">
                <div class="pd-service-visual">
                    <div class="pd-api-mockup">
                        <div class="api-header">
                            <span class="api-method get">GET</span>
                            <span class="api-endpoint">/api/v2/users</span>
                            <span class="api-status">200 OK</span>
                        </div>
                        <div class="api-body">
                            <div class="api-code">
                                <div class="api-line"><span class="api-key">"status"</span>: <span class="api-string">"success"</span>,</div>
                                <div class="api-line"><span class="api-key">"data"</span>: {</div>
                                <div class="api-line indent"><span class="api-key">"users"</span>: [</div>
                                <div class="api-line indent2">{ <span class="api-key">"id"</span>: <span class="api-num">1024</span>, <span class="api-key">"name"</span>: <span class="api-string">"John"</span> },</div>
                                <div class="api-line indent2">{ <span class="api-key">"id"</span>: <span class="api-num">1025</span>, <span class="api-key">"name"</span>: <span class="api-string">"Jane"</span> }</div>
                                <div class="api-line indent">],</div>
                                <div class="api-line indent"><span class="api-key">"total"</span>: <span class="api-num">1247</span></div>
                                <div class="api-line">}</div>
                            </div>
                            <div class="api-response-time">
                                <span>⏱ Response Time: <strong>47ms</strong></span>
                            </div>
                        </div>
                    </div>
                    <div class="pd-float-tag tag-top purple-tag">RESTful & GraphQL</div>
                </div>
                <div class="pd-service-info">
                    <div class="pd-service-icon icon-purple"><i class="fas fa-plug"></i></div>
                    <h3>API Development & Integration</h3>
                    <p>Robust APIs that connect your systems seamlessly. RESTful, GraphQL, and WebSocket implementations for real-time data exchange.</p>
                    <ul class="pd-feature-list">
                        <li><i class="fas fa-check-circle"></i> RESTful & GraphQL API development</li>
                        <li><i class="fas fa-check-circle"></i> Third-party service integrations</li>
                        <li><i class="fas fa-check-circle"></i> Real-time WebSocket connections</li>
                        <li><i class="fas fa-check-circle"></i> Comprehensive API documentation</li>
                        <li><i class="fas fa-check-circle"></i> Rate limiting and security middleware</li>
                    </ul>
                </div>
            </div>
            
            <!-- Database Systems -->
            <div class="pd-service-block reverse">
                <div class="pd-service-visual">
                    <div class="pd-database-mockup">
                        <div class="db-header">
                            <span>🗄️ Database Architecture</span>
                        </div>
                        <div class="db-diagram">
                            <div class="db-table">
                                <div class="db-table-header">users</div>
                                <div class="db-table-row">id (PK)</div>
                                <div class="db-table-row">name</div>
                                <div class="db-table-row">email</div>
                                <div class="db-table-row">created_at</div>
                            </div>
                            <div class="db-relation">
                                <div class="db-rel-line"></div>
                                <span>1:N</span>
                            </div>
                            <div class="db-table">
                                <div class="db-table-header">orders</div>
                                <div class="db-table-row">id (PK)</div>
                                <div class="db-table-row">user_id (FK)</div>
                                <div class="db-table-row">total</div>
                                <div class="db-table-row">status</div>
                            </div>
                            <div class="db-relation">
                                <div class="db-rel-line"></div>
                                <span>1:N</span>
                            </div>
                            <div class="db-table">
                                <div class="db-table-header">items</div>
                                <div class="db-table-row">id (PK)</div>
                                <div class="db-table-row">order_id (FK)</div>
                                <div class="db-table-row">product</div>
                                <div class="db-table-row">quantity</div>
                            </div>
                        </div>
                    </div>
                    <div class="pd-float-tag tag-bottom">Optimized Queries</div>
                </div>
                <div class="pd-service-info">
                    <div class="pd-service-icon icon-orange"><i class="fas fa-database"></i></div>
                    <h3>Database Design & Optimization</h3>
                    <p>Well-architected database systems designed for performance, integrity, and scalability. From schema design to query optimization.</p>
                    <ul class="pd-feature-list">
                        <li><i class="fas fa-check-circle"></i> Relational & NoSQL database design</li>
                        <li><i class="fas fa-check-circle"></i> Query optimization and indexing</li>
                        <li><i class="fas fa-check-circle"></i> Data migration and ETL pipelines</li>
                        <li><i class="fas fa-check-circle"></i> Backup and recovery strategies</li>
                        <li><i class="fas fa-check-circle"></i> Real-time data synchronization</li>
                    </ul>
                </div>
            </div>
        </div>
    </div>
</section>

<!-- Technology Stack -->
<section class="pd-tech">
    <div class="container">
        <div class="pd-section-header">
            <span class="pd-chip">Our Tech Arsenal</span>
            <h2>Powered by <span class="highlight">Enterprise Technology</span></h2>
            <p>We leverage industry-leading tools and frameworks for robust software development</p>
        </div>
        
        <div class="pd-tech-showcase">
            <div class="pd-tech-category">
                <div class="pd-tech-icon-wrap">
                    <i class="fas fa-code"></i>
                </div>
                <h4>Programming Languages</h4>
                <div class="pd-tech-orbit">
                    <span class="tech-bubble" style="--i:1">Python</span>
                    <span class="tech-bubble" style="--i:2">C# .NET</span>
                    <span class="tech-bubble" style="--i:3">Java</span>
                    <span class="tech-bubble" style="--i:4">C++</span>
                    <span class="tech-bubble" style="--i:5">Go</span>
                    <span class="tech-bubble" style="--i:6">Rust</span>
                </div>
            </div>
            <div class="pd-tech-category">
                <div class="pd-tech-icon-wrap">
                    <i class="fas fa-cubes"></i>
                </div>
                <h4>Frameworks & Libraries</h4>
                <div class="pd-tech-orbit">
                    <span class="tech-bubble" style="--i:1">.NET Core</span>
                    <span class="tech-bubble" style="--i:2">Django</span>
                    <span class="tech-bubble" style="--i:3">Spring Boot</span>
                    <span class="tech-bubble" style="--i:4">FastAPI</span>
                    <span class="tech-bubble" style="--i:5">Electron</span>
                    <span class="tech-bubble" style="--i:6">Qt</span>
                </div>
            </div>
            <div class="pd-tech-category">
                <div class="pd-tech-icon-wrap">
                    <i class="fas fa-cloud-upload-alt"></i>
                </div>
                <h4>Cloud & Infrastructure</h4>
                <div class="pd-tech-orbit">
                    <span class="tech-bubble" style="--i:1">AWS</span>
                    <span class="tech-bubble" style="--i:2">Azure</span>
                    <span class="tech-bubble" style="--i:3">GCP</span>
                    <span class="tech-bubble" style="--i:4">Docker</span>
                    <span class="tech-bubble" style="--i:5">K8s</span>
                    <span class="tech-bubble" style="--i:6">Terraform</span>
                </div>
            </div>
        </div>
    </div>
</section>

<!-- Development Process -->
<section class="pd-process">
    <div class="container">
        <div class="pd-section-header">
            <span class="pd-chip">Our Methodology</span>
            <h2><span class="highlight">Agile Development</span> Process</h2>
            <p>An iterative approach that delivers value quickly with continuous improvement</p>
        </div>
        
        <div class="pd-process-flow">
            <div class="pd-process-card">
                <div class="pd-process-num">01</div>
                <div class="pd-process-icon-wrap pp-blue">
                    <i class="fas fa-clipboard-list"></i>
                </div>
                <h4>Requirements Analysis</h4>
                <p>Deep understanding of business needs, user stories, and technical specifications</p>
                <span class="pd-process-tag">Sprint 0</span>
            </div>
            <div class="pd-process-connector">
                <div class="pdc-line"></div>
                <div class="pdc-arrow"><i class="fas fa-chevron-right"></i></div>
            </div>
            <div class="pd-process-card">
                <div class="pd-process-num">02</div>
                <div class="pd-process-icon-wrap pp-green">
                    <i class="fas fa-archway"></i>
                </div>
                <h4>Architecture Design</h4>
                <p>Scalable system architecture with microservices, database schema, and API design</p>
                <span class="pd-process-tag">Design</span>
            </div>
            <div class="pd-process-connector">
                <div class="pdc-line"></div>
                <div class="pdc-arrow"><i class="fas fa-chevron-right"></i></div>
            </div>
            <div class="pd-process-card">
                <div class="pd-process-num">03</div>
                <div class="pd-process-icon-wrap pp-purple">
                    <i class="fas fa-code-branch"></i>
                </div>
                <h4>Agile Development</h4>
                <p>2-week sprints with daily standups, code reviews, and continuous integration</p>
                <span class="pd-process-tag">Sprints</span>
            </div>
            <div class="pd-process-connector">
                <div class="pdc-line"></div>
                <div class="pdc-arrow"><i class="fas fa-chevron-right"></i></div>
            </div>
            <div class="pd-process-card">
                <div class="pd-process-num">04</div>
                <div class="pd-process-icon-wrap pp-orange">
                    <i class="fas fa-shield-check"></i>
                </div>
                <h4>QA & Deployment</h4>
                <p>Automated testing, security audits, CI/CD pipeline, and production deployment</p>
                <span class="pd-process-tag">Release</span>
            </div>
        </div>
    </div>
</section>

<!-- Key Benefits -->
<section class="pd-benefits">
    <div class="container">
        <div class="pd-section-header">
            <span class="pd-chip">Why Choose Us</span>
            <h2>Built for <span class="highlight">Performance & Scale</span></h2>
            <p>Every solution we deliver is engineered with these core principles</p>
        </div>
        
        <div class="pd-benefits-grid">
            <div class="pd-benefit-card">
                <div class="pd-benefit-icon b-blue"><i class="fas fa-bolt"></i></div>
                <h4>High Performance</h4>
                <p>Optimized algorithms and efficient resource utilization for maximum speed and responsiveness.</p>
            </div>
            <div class="pd-benefit-card">
                <div class="pd-benefit-icon b-green"><i class="fas fa-expand-arrows-alt"></i></div>
                <h4>Infinite Scalability</h4>
                <p>Microservices architecture that scales horizontally to handle millions of users and transactions.</p>
            </div>
            <div class="pd-benefit-card">
                <div class="pd-benefit-icon b-purple"><i class="fas fa-shield-halved"></i></div>
                <h4>Enterprise Security</h4>
                <p>Bank-grade encryption, OWASP compliance, regular penetration testing, and security audits.</p>
            </div>
            <div class="pd-benefit-card">
                <div class="pd-benefit-icon b-orange"><i class="fas fa-sync-alt"></i></div>
                <h4>Continuous Updates</h4>
                <p>CI/CD pipelines for seamless updates, zero-downtime deployments, and automated rollbacks.</p>
            </div>
            <div class="pd-benefit-card">
                <div class="pd-benefit-icon b-teal"><i class="fas fa-chart-bar"></i></div>
                <h4>Analytics Built-in</h4>
                <p>Comprehensive monitoring, logging, and analytics dashboards for data-driven decisions.</p>
            </div>
            <div class="pd-benefit-card">
                <div class="pd-benefit-icon b-rose"><i class="fas fa-headset"></i></div>
                <h4>24/7 Support</h4>
                <p>Dedicated support team with SLAs, incident response, and proactive monitoring.</p>
            </div>
        </div>
    </div>
</section>

<!-- CTA -->
<section class="pd-cta" id="quote">
    <div class="container">
        <div class="pd-cta-wrapper">
            <div class="pd-cta-glow"></div>
            <h2>Ready to Build <span class="pd-gradient">Enterprise Software</span>?</h2>
            <p>Let's discuss your requirements and create a powerful software solution for your business</p>
            <div class="pd-cta-buttons">
                <a href="#contact" class="pd-btn-primary">
                    <i class="fas fa-paper-plane"></i> Get Free Consultation
                </a>
                <a href="tel:+919876543210" class="pd-btn-white">
                    <i class="fas fa-phone"></i> +91 7838 02 0709
                </a>
            </div>
        </div>
    </div>
</section>

<?php include 'footer.php'; ?>