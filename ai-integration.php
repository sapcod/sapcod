<?php
$page_title = "AI Integration Services";
require_once 'config.php';
include 'header.php';
?>

<!-- ============================================ -->
<!-- AI INTEGRATION - ULTRA PREMIUM PAGE -->
<!-- ============================================ -->

<!-- Hero Banner -->
<section class="ai-hero">
    <div class="ai-hero-bg">
        <canvas id="aiCanvas"></canvas>
        <div class="ai-hero-orb ai-orb-1"></div>
        <div class="ai-hero-orb ai-orb-2"></div>
        <div class="ai-hero-grid"></div>
        <div class="ai-neural-bg"></div>
    </div>
    <div class="container">
        <div class="ai-hero-content">
            <div class="ai-hero-badge">
                <span class="badge-pulse"></span> Intelligent Automation
            </div>
            <h1>Integrate <span class="ai-gradient">Artificial Intelligence</span> Into Your Business</h1>
            <p>Transform your operations with cutting-edge AI solutions — from intelligent chatbots to predictive analytics, computer vision, and smart automation systems.</p>
            <div class="ai-hero-actions">
                <a href="#quote" class="ai-btn-primary">
                    <span>Start Your Project</span>
                    <i class="fas fa-arrow-right"></i>
                </a>
                <a href="#services-detail" class="ai-btn-outline">
                    <i class="fas fa-cubes"></i> Explore Services
                </a>
            </div>
            <div class="ai-hero-stats">
                <div class="ai-stat">
                    <div class="ai-stat-icon"><i class="fas fa-robot"></i></div>
                    <div class="ai-stat-val"><span class="count-up" data-target="120">120</span>+</div>
                    <div class="ai-stat-lbl">AI Models Deployed</div>
                </div>
                <div class="ai-stat">
                    <div class="ai-stat-icon"><i class="fas fa-bolt"></i></div>
                    <div class="ai-stat-val"><span class="count-up" data-target="85">85</span>%</div>
                    <div class="ai-stat-lbl">Process Automation</div>
                </div>
                <div class="ai-stat">
                    <div class="ai-stat-icon"><i class="fas fa-brain"></i></div>
                    <div class="ai-stat-val"><span class="count-up" data-target="50">50</span>+</div>
                    <div class="ai-stat-lbl">Enterprise Clients</div>
                </div>
            </div>
        </div>
    </div>
</section>

<!-- Services Showcase -->
<section class="ai-services" id="services-detail">
    <div class="container">
        <div class="ai-section-header">
            <span class="ai-chip">What We Offer</span>
            <h2>Comprehensive <span class="highlight">AI Solutions</span></h2>
            <p>End-to-end artificial intelligence integration services for modern enterprises</p>
        </div>
        
        <div class="ai-services-showcase">
            
            <!-- AI Chatbots -->
            <div class="ai-service-block">
                <div class="ai-service-visual">
                    <div class="ai-chatbot-mockup">
                        <div class="chatbot-window">
                            <div class="cb-header">
                                <div class="cb-avatar">🤖</div>
                                <div class="cb-header-info">
                                    <span class="cb-name">SapCod AI Assistant</span>
                                    <span class="cb-status">● Online</span>
                                </div>
                            </div>
                            <div class="cb-messages">
                                <div class="cb-msg bot">
                                    <div class="cb-bubble">Hello! How can I help you today? 👋</div>
                                </div>
                                <div class="cb-msg user">
                                    <div class="cb-bubble">I need help with my order</div>
                                </div>
                                <div class="cb-msg bot">
                                    <div class="cb-bubble">Sure! Let me look that up for you. Your order #12345 is currently in transit and will arrive by Friday. 📦</div>
                                </div>
                                <div class="cb-msg bot typing">
                                    <div class="cb-typing"><span></span><span></span><span></span></div>
                                </div>
                            </div>
                            <div class="cb-input">
                                <input type="text" placeholder="Type your message..." disabled>
                                <button>➤</button>
                            </div>
                        </div>
                    </div>
                    <div class="ai-float-tag tag-top">24/7 Support</div>
                    <div class="ai-float-tag tag-bottom">Multi-language</div>
                </div>
                <div class="ai-service-info">
                    <div class="ai-service-icon icon-teal"><i class="fas fa-comments"></i></div>
                    <h3>AI Chatbots & Virtual Assistants</h3>
                    <p>Intelligent conversational agents that handle customer inquiries, provide support, and automate conversations across your website, apps, and messaging platforms.</p>
                    <ul class="ai-feature-list">
                        <li><i class="fas fa-check-circle"></i> Natural Language Processing (NLP) powered</li>
                        <li><i class="fas fa-check-circle"></i> Multi-platform deployment (Web, WhatsApp, FB)</li>
                        <li><i class="fas fa-check-circle"></i> Context-aware conversations with memory</li>
                        <li><i class="fas fa-check-circle"></i> Sentiment analysis and emotion detection</li>
                        <li><i class="fas fa-check-circle"></i> Seamless human handoff when needed</li>
                    </ul>
                </div>
            </div>
            
            <!-- Predictive Analytics -->
            <div class="ai-service-block reverse">
                <div class="ai-service-visual">
                    <div class="ai-analytics-mockup">
                        <div class="analytics-header">
                            <span>📊 Predictive Analytics Dashboard</span>
                        </div>
                        <div class="analytics-grid">
                            <div class="analytics-card">
                                <div class="ac-label">Revenue Forecast</div>
                                <div class="ac-value up">$2.4M</div>
                                <div class="ac-confidence">92% confidence</div>
                                <div class="ac-mini-chart">
                                    <svg viewBox="0 0 200 40" class="ac-svg">
                                        <path d="M0,35 L30,28 L60,20 L90,25 L120,15 L150,18 L180,8 L200,5" fill="none" stroke="#22c55e" stroke-width="2"/>
                                        <path d="M0,35 L30,28 L60,20 L90,25 L120,15 L150,18 L180,8 L200,5 L200,40 L0,40 Z" fill="rgba(34,197,94,0.08)"/>
                                    </svg>
                                </div>
                            </div>
                            <div class="analytics-card">
                                <div class="ac-label">Churn Prediction</div>
                                <div class="ac-value down">4.2%</div>
                                <div class="ac-confidence">88% confidence</div>
                                <div class="ac-risk-indicator low">Low Risk</div>
                            </div>
                            <div class="analytics-card wide">
                                <div class="ac-label">Customer Segmentation</div>
                                <div class="ac-segments">
                                    <div class="ac-segment" style="width:45%"><span>Enterprise 45%</span></div>
                                    <div class="ac-segment" style="width:30%"><span>SMB 30%</span></div>
                                    <div class="ac-segment" style="width:25%"><span>Startup 25%</span></div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="ai-float-tag tag-top green-tag">Data-Driven</div>
                </div>
                <div class="ai-service-info">
                    <div class="ai-service-icon icon-green"><i class="fas fa-chart-line"></i></div>
                    <h3>Predictive Analytics & Forecasting</h3>
                    <p>Leverage machine learning to predict trends, customer behavior, and business outcomes. Make data-driven decisions with confidence using advanced analytics models.</p>
                    <ul class="ai-feature-list">
                        <li><i class="fas fa-check-circle"></i> Sales and revenue forecasting models</li>
                        <li><i class="fas fa-check-circle"></i> Customer churn prediction and prevention</li>
                        <li><i class="fas fa-check-circle"></i> Demand forecasting for inventory optimization</li>
                        <li><i class="fas fa-check-circle"></i> Risk assessment and fraud detection</li>
                        <li><i class="fas fa-check-circle"></i> Real-time dashboards with actionable insights</li>
                    </ul>
                </div>
            </div>
            
            <!-- Process Automation -->
            <div class="ai-service-block">
                <div class="ai-service-visual">
                    <div class="ai-automation-mockup">
                        <div class="automation-flow">
                            <div class="auto-header">
                                <span>⚡ Workflow Automation</span>
                                <span class="auto-status">Active</span>
                            </div>
                            <div class="auto-steps">
                                <div class="auto-step">
                                    <div class="auto-step-icon">📥</div>
                                    <div class="auto-step-info">
                                        <strong>Data Ingestion</strong>
                                        <span>Auto-extract from emails</span>
                                    </div>
                                    <span class="auto-check">✓</span>
                                </div>
                                <div class="auto-connector"><i class="fas fa-arrow-down"></i></div>
                                <div class="auto-step">
                                    <div class="auto-step-icon">🧠</div>
                                    <div class="auto-step-info">
                                        <strong>AI Processing</strong>
                                        <span>Classify & extract entities</span>
                                    </div>
                                    <span class="auto-check">✓</span>
                                </div>
                                <div class="auto-connector"><i class="fas fa-arrow-down"></i></div>
                                <div class="auto-step">
                                    <div class="auto-step-icon">📤</div>
                                    <div class="auto-step-info">
                                        <strong>Auto Response</strong>
                                        <span>Generate & send reply</span>
                                    </div>
                                    <span class="auto-check running">●</span>
                                </div>
                            </div>
                            <div class="auto-stats">
                                <span>📊 Tasks Automated Today: <strong>1,247</strong></span>
                                <span>⏱ Time Saved: <strong>84 hours</strong></span>
                            </div>
                        </div>
                    </div>
                    <div class="ai-float-tag tag-top">Smart Workflow</div>
                </div>
                <div class="ai-service-info">
                    <div class="ai-service-icon icon-purple"><i class="fas fa-cogs"></i></div>
                    <h3>Intelligent Process Automation</h3>
                    <p>Automate repetitive tasks and complex workflows with AI. From document processing to email handling — let intelligent systems handle the routine while your team focuses on strategy.</p>
                    <ul class="ai-feature-list">
                        <li><i class="fas fa-check-circle"></i> Document parsing and data extraction</li>
                        <li><i class="fas fa-check-circle"></i> Email classification and auto-routing</li>
                        <li><i class="fas fa-check-circle"></i> Invoice and receipt processing</li>
                        <li><i class="fas fa-check-circle"></i> Approval workflow automation</li>
                        <li><i class="fas fa-check-circle"></i> Integration with existing enterprise systems</li>
                    </ul>
                </div>
            </div>
            
            <!-- Computer Vision -->
            <div class="ai-service-block reverse">
                <div class="ai-service-visual">
                    <div class="ai-vision-mockup">
                        <div class="vision-header">
                            <span>👁️ Computer Vision Analysis</span>
                        </div>
                        <div class="vision-demo">
                            <div class="vision-image">
                                <div class="vi-placeholder">
                                    <i class="fas fa-image"></i>
                                    <div class="vi-bounding-box" style="top:15%;left:20%;width:30%;height:25%"></div>
                                    <div class="vi-bounding-box" style="top:40%;left:50%;width:35%;height:30%"></div>
                                    <div class="vi-label" style="top:10%;left:18%">Person 98%</div>
                                    <div class="vi-label" style="top:35%;left:48%">Vehicle 95%</div>
                                </div>
                            </div>
                            <div class="vision-results">
                                <div class="vr-item">
                                    <span>Objects Detected</span>
                                    <strong>12</strong>
                                </div>
                                <div class="vr-item">
                                    <span>Processing Time</span>
                                    <strong>0.3s</strong>
                                </div>
                                <div class="vr-item">
                                    <span>Confidence</span>
                                    <strong>96.5%</strong>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="ai-float-tag tag-bottom purple-tag">Real-Time Detection</div>
                </div>
                <div class="ai-service-info">
                    <div class="ai-service-icon icon-blue"><i class="fas fa-eye"></i></div>
                    <h3>Computer Vision Solutions</h3>
                    <p>Advanced image and video analysis systems that can detect, classify, and track objects in real-time. From quality inspection to security surveillance — AI-powered vision transforms industries.</p>
                    <ul class="ai-feature-list">
                        <li><i class="fas fa-check-circle"></i> Object detection and classification</li>
                        <li><i class="fas fa-check-circle"></i> Facial recognition and verification</li>
                        <li><i class="fas fa-check-circle"></i> OCR and document digitization</li>
                        <li><i class="fas fa-check-circle"></i> Quality inspection automation</li>
                        <li><i class="fas fa-check-circle"></i> Video analytics and surveillance</li>
                    </ul>
                </div>
            </div>
        </div>
    </div>
</section>

<!-- AI Technology Stack -->
<section class="ai-tech">
    <div class="container">
        <div class="ai-section-header">
            <span class="ai-chip">Our AI Stack</span>
            <h2>Powered by <span class="highlight">Advanced AI Tech</span></h2>
            <p>We leverage the most powerful AI frameworks and platforms</p>
        </div>
        
        <div class="ai-tech-showcase">
            <div class="ai-tech-category">
                <div class="ai-tech-icon-wrap">
                    <i class="fas fa-brain"></i>
                </div>
                <h4>Large Language Models</h4>
                <div class="ai-tech-orbit">
                    <span class="tech-bubble" style="--i:1">OpenAI GPT-4</span>
                    <span class="tech-bubble" style="--i:2">Claude</span>
                    <span class="tech-bubble" style="--i:3">Gemini</span>
                    <span class="tech-bubble" style="--i:4">LLaMA</span>
                    <span class="tech-bubble" style="--i:5">Mistral</span>
                    <span class="tech-bubble" style="--i:6">HuggingFace</span>
                </div>
            </div>
            <div class="ai-tech-category">
                <div class="ai-tech-icon-wrap">
                    <i class="fas fa-microchip"></i>
                </div>
                <h4>ML & Deep Learning</h4>
                <div class="ai-tech-orbit">
                    <span class="tech-bubble" style="--i:1">TensorFlow</span>
                    <span class="tech-bubble" style="--i:2">PyTorch</span>
                    <span class="tech-bubble" style="--i:3">Scikit-learn</span>
                    <span class="tech-bubble" style="--i:4">Keras</span>
                    <span class="tech-bubble" style="--i:5">XGBoost</span>
                    <span class="tech-bubble" style="--i:6">LangChain</span>
                </div>
            </div>
            <div class="ai-tech-category">
                <div class="ai-tech-icon-wrap">
                    <i class="fas fa-cloud-upload-alt"></i>
                </div>
                <h4>Cloud AI Services</h4>
                <div class="ai-tech-orbit">
                    <span class="tech-bubble" style="--i:1">AWS SageMaker</span>
                    <span class="tech-bubble" style="--i:2">Google Vertex AI</span>
                    <span class="tech-bubble" style="--i:3">Azure AI</span>
                    <span class="tech-bubble" style="--i:4">OpenAI API</span>
                    <span class="tech-bubble" style="--i:5">Replicate</span>
                    <span class="tech-bubble" style="--i:6">RunPod</span>
                </div>
            </div>
        </div>
    </div>
</section>

<!-- AI Features -->
<section class="ai-features">
    <div class="container">
        <div class="ai-section-header">
            <span class="ai-chip">Why AI With Us</span>
            <h2>Intelligent <span class="highlight">Advantages</span></h2>
            <p>What sets our AI integration services apart from the rest</p>
        </div>
        
        <div class="ai-features-grid">
            <div class="ai-feature-card">
                <div class="ai-feature-icon af-teal"><i class="fas fa-plug"></i></div>
                <h4>Seamless Integration</h4>
                <p>AI that works with your existing systems — CRM, ERP, databases, and APIs without disruption.</p>
            </div>
            <div class="ai-feature-card">
                <div class="ai-feature-icon af-purple"><i class="fas fa-expand-arrows-alt"></i></div>
                <h4>Scalable Architecture</h4>
                <p>Cloud-native AI systems that scale from hundreds to millions of requests automatically.</p>
            </div>
            <div class="ai-feature-card">
                <div class="ai-feature-icon af-green"><i class="fas fa-shield-halved"></i></div>
                <h4>Data Privacy First</h4>
                <p>On-premise deployment options, data encryption, and compliance with GDPR and industry standards.</p>
            </div>
            <div class="ai-feature-card">
                <div class="ai-feature-icon af-blue"><i class="fas fa-chart-bar"></i></div>
                <h4>Measurable ROI</h4>
                <p>Clear metrics and KPIs to track the impact of AI on your business — cost savings, efficiency gains, revenue growth.</p>
            </div>
            <div class="ai-feature-card">
                <div class="ai-feature-icon af-orange"><i class="fas fa-sync-alt"></i></div>
                <h4>Continuous Learning</h4>
                <p>Models that improve over time with new data, ensuring your AI stays accurate and relevant.</p>
            </div>
            <div class="ai-feature-card">
                <div class="ai-feature-icon af-rose"><i class="fas fa-headset"></i></div>
                <h4>Dedicated AI Support</h4>
                <p>Ongoing monitoring, model retraining, and 24/7 support from our AI engineering team.</p>
            </div>
        </div>
    </div>
</section>

<!-- AI Process -->
<section class="ai-process">
    <div class="container">
        <div class="ai-section-header">
            <span class="ai-chip">Our AI Process</span>
            <h2>From <span class="highlight">Concept to Deployment</span></h2>
            <p>A systematic approach to building and deploying AI solutions</p>
        </div>
        
        <div class="ai-process-flow">
            <div class="ai-process-card">
                <div class="ai-process-num">01</div>
                <div class="ai-process-icon-wrap ap-teal">
                    <i class="fas fa-search"></i>
                </div>
                <h4>AI Discovery</h4>
                <p>Identify opportunities where AI can add maximum value to your business processes</p>
                <span class="ai-process-tag">Assess</span>
            </div>
            <div class="ai-process-connector">
                <div class="aipc-line"></div>
                <div class="aipc-arrow"><i class="fas fa-chevron-right"></i></div>
            </div>
            <div class="ai-process-card">
                <div class="ai-process-num">02</div>
                <div class="ai-process-icon-wrap ap-purple">
                    <i class="fas fa-database"></i>
                </div>
                <h4>Data Preparation</h4>
                <p>Collect, clean, and prepare training data for optimal model performance</p>
                <span class="ai-process-tag">Prepare</span>
            </div>
            <div class="ai-process-connector">
                <div class="aipc-line"></div>
                <div class="aipc-arrow"><i class="fas fa-chevron-right"></i></div>
            </div>
            <div class="ai-process-card">
                <div class="ai-process-num">03</div>
                <div class="ai-process-icon-wrap ap-blue">
                    <i class="fas fa-flask"></i>
                </div>
                <h4>Model Development</h4>
                <p>Train, test, and fine-tune AI models with iterative improvement cycles</p>
                <span class="ai-process-tag">Build</span>
            </div>
            <div class="ai-process-connector">
                <div class="aipc-line"></div>
                <div class="aipc-arrow"><i class="fas fa-chevron-right"></i></div>
            </div>
            <div class="ai-process-card">
                <div class="ai-process-num">04</div>
                <div class="ai-process-icon-wrap ap-green">
                    <i class="fas fa-rocket"></i>
                </div>
                <h4>Deploy & Monitor</h4>
                <p>Production deployment with continuous monitoring and performance optimization</p>
                <span class="ai-process-tag">Launch</span>
            </div>
        </div>
    </div>
</section>

<!-- CTA -->
<section class="ai-cta" id="quote">
    <div class="container">
        <div class="ai-cta-wrapper">
            <div class="ai-cta-glow"></div>
            <h2>Ready to <span class="ai-gradient">Intelligently Automate</span> Your Business?</h2>
            <p>Let's discuss how AI can transform your operations and drive unprecedented growth</p>
            <div class="ai-cta-buttons">
                <a href="#contact" class="ai-btn-primary">
                    <i class="fas fa-paper-plane"></i> Get Free Consultation
                </a>
                <a href="tel:+919876543210" class="ai-btn-white">
                    <i class="fas fa-phone"></i> +91 7838 02 0709
                </a>
            </div>
        </div>
    </div>
</section>

<?php include 'footer.php'; ?>