<?php
$page_title = "Auto Trading Strategy Services";
require_once 'config.php';
include 'header.php';
?>

<!-- ============================================ -->
<!-- AUTO TRADING STRATEGY - ULTRA PREMIUM PAGE -->
<!-- ============================================ -->

<!-- Hero Banner -->
<section class="at-hero">
    <div class="at-hero-bg">
        <canvas id="atCanvas"></canvas>
        <div class="at-hero-orb at-orb-1"></div>
        <div class="at-hero-orb at-orb-2"></div>
        <div class="at-hero-grid"></div>
        <div class="at-candlestick-bg"></div>
    </div>
    <div class="container">
        <div class="at-hero-content">
            <div class="at-hero-badge">
                <span class="badge-pulse"></span> AI-Powered Trading Solutions
            </div>
            <h1>Automated Trading <span class="at-gradient">Strategies That Win</span> 24/7</h1>
            <p>Leverage the power of artificial intelligence to execute precision trades around the clock. Our algorithms analyze markets, identify patterns, and maximize returns while managing risk.</p>
            <div class="at-hero-actions">
                <a href="#quote" class="at-btn-primary">
                    <span>Start Your Project</span>
                    <i class="fas fa-arrow-right"></i>
                </a>
                <a href="#services-detail" class="at-btn-outline">
                    <i class="fas fa-cubes"></i> Explore Services
                </a>
            </div>
            <div class="at-hero-stats">
                <div class="at-stat">
                    <div class="at-stat-icon"><i class="fas fa-chart-line"></i></div>
                    <div class="at-stat-val"><span class="count-up" data-target="42">42</span>.8%</div>
                    <div class="at-stat-lbl">Average Annual ROI</div>
                </div>
                <div class="at-stat">
                    <div class="at-stat-icon"><i class="fas fa-shield-halved"></i></div>
                    <div class="at-stat-val"><span class="count-up" data-target="99">99</span>.9%</div>
                    <div class="at-stat-lbl">Uptime SLA</div>
                </div>
                <div class="at-stat">
                    <div class="at-stat-icon"><i class="fas fa-microchip"></i></div>
                    <div class="at-stat-val">24/7</div>
                    <div class="at-stat-lbl">Automated Execution</div>
                </div>
            </div>
        </div>
    </div>
</section>

<!-- Services Showcase -->
<section class="at-services" id="services-detail">
    <div class="container">
        <div class="at-section-header">
            <span class="at-chip">What We Offer</span>
            <h2>Complete <span class="highlight">Trading Solutions</span></h2>
            <p>End-to-end automated trading systems engineered for performance and reliability</p>
        </div>
        
        <div class="at-services-showcase">
            
            <!-- AI Strategy Builder -->
            <div class="at-service-block">
                <div class="at-service-visual">
                    <div class="at-chart-mockup">
                        <div class="chart-header">
                            <span>📊 Live Market Analysis</span>
                            <span class="chart-live">● LIVE</span>
                        </div>
                        <div class="chart-body">
                            <div class="chart-price-header">
                                <span class="price-symbol">BTC/USD</span>
                                <span class="price-value up">$67,245.80</span>
                                <span class="price-change up">+2.34%</span>
                            </div>
                            <div class="chart-canvas">
                                <svg viewBox="0 0 400 150" class="chart-svg">
                                    <defs>
                                        <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stop-color="#8b5cf6" stop-opacity="0.2"/>
                                            <stop offset="100%" stop-color="#8b5cf6" stop-opacity="0"/>
                                        </linearGradient>
                                    </defs>
                                    <path d="M0,120 L30,100 L60,110 L90,70 L120,80 L150,50 L180,60 L210,30 L240,45 L270,25 L300,35 L330,15 L360,20 L400,10" 
                                          fill="none" stroke="#8b5cf6" stroke-width="2.5" class="chart-line"/>
                                    <path d="M0,120 L30,100 L60,110 L90,70 L120,80 L150,50 L180,60 L210,30 L240,45 L270,25 L300,35 L330,15 L360,20 L400,10 L400,150 L0,150 Z" 
                                          fill="url(#chartGrad)" opacity="0.5"/>
                                    <circle cx="360" cy="20" r="4" fill="#8b5cf6" class="chart-dot">
                                        <animate attributeName="r" values="4;6;4" dur="2s" repeatCount="indefinite"/>
                                    </circle>
                                </svg>
                            </div>
                            <div class="chart-indicators">
                                <div class="indicator">
                                    <span class="ind-label">RSI</span>
                                    <span class="ind-value">62.4</span>
                                    <div class="ind-bar"><div class="ind-fill" style="width:62%"></div></div>
                                </div>
                                <div class="indicator">
                                    <span class="ind-label">MACD</span>
                                    <span class="ind-value up">Bullish</span>
                                </div>
                                <div class="indicator">
                                    <span class="ind-label">Volume</span>
                                    <span class="ind-value">2.4M</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="at-float-tag tag-top">AI-Powered</div>
                    <div class="at-float-tag tag-bottom">Real-Time Analysis</div>
                </div>
                <div class="at-service-info">
                    <div class="at-service-icon icon-purple"><i class="fas fa-brain"></i></div>
                    <h3>AI Strategy Builder</h3>
                    <p>Advanced machine learning algorithms that analyze market patterns, identify profitable opportunities, and execute trades with precision timing.</p>
                    <ul class="at-feature-list">
                        <li><i class="fas fa-check-circle"></i> Deep learning models for pattern recognition</li>
                        <li><i class="fas fa-check-circle"></i> Multi-timeframe analysis (1m to 1D)</li>
                        <li><i class="fas fa-check-circle"></i> Sentiment analysis from news and social media</li>
                        <li><i class="fas fa-check-circle"></i> Adaptive algorithms that learn from market changes</li>
                        <li><i class="fas fa-check-circle"></i> Custom strategy parameters for risk tolerance</li>
                    </ul>
                </div>
            </div>
            
            <!-- Backtesting Engine -->
            <div class="at-service-block reverse">
                <div class="at-service-visual">
                    <div class="at-backtest-mockup">
                        <div class="bt-header">
                            <span>⚡ Backtesting Results</span>
                        </div>
                        <div class="bt-stats-row">
                            <div class="bt-stat">
                                <div class="bt-stat-label">Total Trades</div>
                                <div class="bt-stat-value">12,847</div>
                            </div>
                            <div class="bt-stat">
                                <div class="bt-stat-label">Win Rate</div>
                                <div class="bt-stat-value up">68.5%</div>
                            </div>
                            <div class="bt-stat">
                                <div class="bt-stat-label">Profit Factor</div>
                                <div class="bt-stat-value">2.4</div>
                            </div>
                        </div>
                        <div class="bt-equity-curve">
                            <div class="bt-curve-label">Equity Curve (12 Months)</div>
                            <svg viewBox="0 0 380 100" class="bt-svg">
                                <path d="M0,80 L20,75 L40,70 L60,72 L80,60 L100,55 L120,58 L140,45 L160,48 L180,35 L200,40 L220,28 L240,30 L260,22 L280,25 L300,18 L320,20 L340,12 L360,15 L380,10" 
                                      fill="none" stroke="#22c55e" stroke-width="2" class="bt-line"/>
                                <path d="M0,80 L20,75 L40,70 L60,72 L80,60 L100,55 L120,58 L140,45 L160,48 L180,35 L200,40 L220,28 L240,30 L260,22 L280,25 L300,18 L320,20 L340,12 L360,15 L380,10 L380,100 L0,100 Z" 
                                      fill="rgba(34,197,94,0.08)"/>
                            </svg>
                        </div>
                        <div class="bt-metrics">
                            <div class="bt-metric"><span>Max Drawdown:</span> <strong>12.3%</strong></div>
                            <div class="bt-metric"><span>Sharpe Ratio:</span> <strong>1.85</strong></div>
                            <div class="bt-metric"><span>Avg Hold Time:</span> <strong>4.2h</strong></div>
                        </div>
                    </div>
                    <div class="at-float-tag tag-top green-tag">10+ Years Data</div>
                </div>
                <div class="at-service-info">
                    <div class="at-service-icon icon-green"><i class="fas fa-history"></i></div>
                    <h3>Advanced Backtesting Engine</h3>
                    <p>Test your strategies against years of historical market data. Our backtesting engine simulates real market conditions with slippage, commissions, and liquidity constraints.</p>
                    <ul class="at-feature-list">
                        <li><i class="fas fa-check-circle"></i> 10+ years of historical market data</li>
                        <li><i class="fas fa-check-circle"></i> Realistic simulation with slippage & fees</li>
                        <li><i class="fas fa-check-circle"></i> Monte Carlo analysis for robustness</li>
                        <li><i class="fas fa-check-circle"></i> Detailed performance metrics & reports</li>
                        <li><i class="fas fa-check-circle"></i> Walk-forward optimization testing</li>
                    </ul>
                </div>
            </div>
            
            <!-- Risk Management -->
            <div class="at-service-block">
                <div class="at-service-visual">
                    <div class="at-risk-mockup">
                        <div class="risk-header">
                            <span>🛡️ Risk Management Dashboard</span>
                        </div>
                        <div class="risk-gauges">
                            <div class="risk-gauge">
                                <div class="gauge-circle">
                                    <svg viewBox="0 0 100 100" class="gauge-svg">
                                        <circle cx="50" cy="50" r="42" fill="none" stroke="#e2e8f0" stroke-width="8"/>
                                        <circle cx="50" cy="50" r="42" fill="none" stroke="#22c55e" stroke-width="8" 
                                                stroke-dasharray="264" stroke-dashoffset="95" stroke-linecap="round"
                                                transform="rotate(-90 50 50)" class="gauge-fill"/>
                                    </svg>
                                    <span class="gauge-value">64%</span>
                                </div>
                                <span class="gauge-label">Risk Score</span>
                            </div>
                            <div class="risk-stats">
                                <div class="risk-stat">
                                    <span class="rs-label">Daily Loss Limit</span>
                                    <span class="rs-value">$5,000</span>
                                </div>
                                <div class="risk-stat">
                                    <span class="rs-label">Position Size</span>
                                    <span class="rs-value">2.5% / trade</span>
                                </div>
                                <div class="risk-stat">
                                    <span class="rs-label">Stop Loss</span>
                                    <span class="rs-value">1.5% ATR</span>
                                </div>
                                <div class="risk-stat">
                                    <span class="rs-label">Correlation Check</span>
                                    <span class="rs-value up">Active</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="at-float-tag tag-top">Safety First</div>
                </div>
                <div class="at-service-info">
                    <div class="at-service-icon icon-orange"><i class="fas fa-shield-halved"></i></div>
                    <h3>Risk Management Systems</h3>
                    <p>Sophisticated risk controls that protect your capital. Automated stop-losses, position sizing algorithms, and portfolio-level risk monitoring work together seamlessly.</p>
                    <ul class="at-feature-list">
                        <li><i class="fas fa-check-circle"></i> Dynamic position sizing based on volatility</li>
                        <li><i class="fas fa-check-circle"></i> Automated stop-loss and take-profit levels</li>
                        <li><i class="fas fa-check-circle"></i> Portfolio-level risk exposure monitoring</li>
                        <li><i class="fas fa-check-circle"></i> Correlation analysis across assets</li>
                        <li><i class="fas fa-check-circle"></i> Real-time drawdown alerts and circuit breakers</li>
                    </ul>
                </div>
            </div>
            
            <!-- Live Trading Bot -->
            <div class="at-service-block reverse">
                <div class="at-service-visual">
                    <div class="at-live-mockup">
                        <div class="live-header">
                            <span>🤖 Live Trading Bot</span>
                            <span class="live-status running">● Running</span>
                        </div>
                        <div class="live-trades">
                            <div class="live-trade buy">
                                <span class="trade-type">BUY</span>
                                <span class="trade-symbol">ETH/USD</span>
                                <span class="trade-price">$3,245.60</span>
                                <span class="trade-time">2s ago</span>
                            </div>
                            <div class="live-trade sell">
                                <span class="trade-type">SELL</span>
                                <span class="trade-symbol">BTC/USD</span>
                                <span class="trade-price">$67,120.30</span>
                                <span class="trade-time">15s ago</span>
                            </div>
                            <div class="live-trade buy">
                                <span class="trade-type">BUY</span>
                                <span class="trade-symbol">SOL/USD</span>
                                <span class="trade-price">$142.80</span>
                                <span class="trade-time">45s ago</span>
                            </div>
                            <div class="live-trade sell">
                                <span class="trade-type">SELL</span>
                                <span class="trade-symbol">ADA/USD</span>
                                <span class="trade-price">$0.58</span>
                                <span class="trade-time">1m ago</span>
                            </div>
                        </div>
                        <div class="live-pnl">
                            <span>Today's P&L:</span>
                            <span class="pnl-value up">+$2,847.30</span>
                        </div>
                    </div>
                    <div class="at-float-tag tag-bottom purple-tag">24/7 Execution</div>
                </div>
                <div class="at-service-info">
                    <div class="at-service-icon icon-teal"><i class="fas fa-robot"></i></div>
                    <h3>Live Trading Bot Deployment</h3>
                    <p>Fully automated trading bots that execute your strategies 24/7 across multiple exchanges. Monitor performance in real-time with our intuitive dashboard.</p>
                    <ul class="at-feature-list">
                        <li><i class="fas fa-check-circle"></i> Multi-exchange support (Binance, Coinbase, etc.)</li>
                        <li><i class="fas fa-check-circle"></i> Ultra-low latency execution (< 10ms)</li>
                        <li><i class="fas fa-check-circle"></i> Real-time P&L tracking dashboard</li>
                        <li><i class="fas fa-check-circle"></i> Automated failover and redundancy</li>
                        <li><i class="fas fa-check-circle"></i> Telegram/Discord alerts and notifications</li>
                    </ul>
                </div>
            </div>
        </div>
    </div>
</section>

<!-- Technology Stack -->
<section class="at-tech">
    <div class="container">
        <div class="at-section-header">
            <span class="at-chip">Our Trading Tech</span>
            <h2>Powered by <span class="highlight">Advanced Technology</span></h2>
            <p>Cutting-edge tools and frameworks for institutional-grade trading systems</p>
        </div>
        
        <div class="at-tech-showcase">
            <div class="at-tech-category">
                <div class="at-tech-icon-wrap">
                    <i class="fas fa-brain"></i>
                </div>
                <h4>AI & Machine Learning</h4>
                <div class="at-tech-orbit">
                    <span class="tech-bubble" style="--i:1">TensorFlow</span>
                    <span class="tech-bubble" style="--i:2">PyTorch</span>
                    <span class="tech-bubble" style="--i:3">Scikit-learn</span>
                    <span class="tech-bubble" style="--i:4">XGBoost</span>
                    <span class="tech-bubble" style="--i:5">LSTM</span>
                    <span class="tech-bubble" style="--i:6">Transformers</span>
                </div>
            </div>
            <div class="at-tech-category">
                <div class="at-tech-icon-wrap">
                    <i class="fas fa-chart-line"></i>
                </div>
                <h4>Quantitative Analysis</h4>
                <div class="at-tech-orbit">
                    <span class="tech-bubble" style="--i:1">NumPy</span>
                    <span class="tech-bubble" style="--i:2">Pandas</span>
                    <span class="tech-bubble" style="--i:3">TA-Lib</span>
                    <span class="tech-bubble" style="--i:4">Zipline</span>
                    <span class="tech-bubble" style="--i:5">QuantLib</span>
                    <span class="tech-bubble" style="--i:6">Backtrader</span>
                </div>
            </div>
            <div class="at-tech-category">
                <div class="at-tech-icon-wrap">
                    <i class="fas fa-server"></i>
                </div>
                <h4>Infrastructure</h4>
                <div class="at-tech-orbit">
                    <span class="tech-bubble" style="--i:1">Python</span>
                    <span class="tech-bubble" style="--i:2">C++</span>
                    <span class="tech-bubble" style="--i:3">WebSocket</span>
                    <span class="tech-bubble" style="--i:4">Redis</span>
                    <span class="tech-bubble" style="--i:5">Docker</span>
                    <span class="tech-bubble" style="--i:6">AWS</span>
                </div>
            </div>
        </div>
    </div>
</section>

<!-- Key Features -->
<section class="at-features">
    <div class="container">
        <div class="at-section-header">
            <span class="at-chip">Why Our Trading Systems</span>
            <h2>Engineered for <span class="highlight">Maximum Returns</span></h2>
            <p>Every component is designed with performance, reliability, and profitability in mind</p>
        </div>
        
        <div class="at-features-grid">
            <div class="at-feature-card">
                <div class="at-feature-icon af-purple"><i class="fas fa-microchip"></i></div>
                <h4>Ultra-Low Latency</h4>
                <p>Sub-10ms order execution with co-located servers near major exchanges for minimal slippage.</p>
            </div>
            <div class="at-feature-card">
                <div class="at-feature-icon af-green"><i class="fas fa-chart-pie"></i></div>
                <h4>Diversified Strategies</h4>
                <p>Multiple uncorrelated strategies across asset classes to smooth returns and reduce risk.</p>
            </div>
            <div class="at-feature-card">
                <div class="at-feature-icon af-blue"><i class="fas fa-lock"></i></div>
                <h4>Bank-Grade Security</h4>
                <p>API keys encrypted at rest, multi-signature wallets, and hardware security modules.</p>
            </div>
            <div class="at-feature-card">
                <div class="at-feature-icon af-orange"><i class="fas fa-chart-bar"></i></div>
                <h4>Real-Time Analytics</h4>
                <p>Live dashboards with P&L, drawdown, Sharpe ratio, win rate, and 50+ other metrics.</p>
            </div>
            <div class="at-feature-card">
                <div class="at-feature-icon af-teal"><i class="fas fa-sync-alt"></i></div>
                <h4>Continuous Optimization</h4>
                <p>Models automatically retrain and adapt to changing market conditions every 24 hours.</p>
            </div>
            <div class="at-feature-card">
                <div class="at-feature-icon af-rose"><i class="fas fa-globe"></i></div>
                <h4>Multi-Market Support</h4>
                <p>Trade across crypto, forex, stocks, commodities, and indices from a single platform.</p>
            </div>
        </div>
    </div>
</section>

<!-- Process -->
<section class="at-process">
    <div class="container">
        <div class="at-section-header">
            <span class="at-chip">Our Process</span>
            <h2>From <span class="highlight">Strategy to Execution</span></h2>
            <p>A systematic approach to building profitable automated trading systems</p>
        </div>
        
        <div class="at-process-flow">
            <div class="at-process-card">
                <div class="at-process-num">01</div>
                <div class="at-process-icon-wrap ap-purple">
                    <i class="fas fa-magnifying-glass-chart"></i>
                </div>
                <h4>Research</h4>
                <p>Market analysis, alpha discovery, and strategy conceptualization</p>
                <span class="at-process-tag">Discover</span>
            </div>
            <div class="at-process-connector">
                <div class="apc-line"></div>
                <div class="apc-arrow"><i class="fas fa-chevron-right"></i></div>
            </div>
            <div class="at-process-card">
                <div class="at-process-num">02</div>
                <div class="at-process-icon-wrap ap-green">
                    <i class="fas fa-code"></i>
                </div>
                <h4>Development</h4>
                <p>Algorithm coding, initial testing, and strategy refinement</p>
                <span class="at-process-tag">Build</span>
            </div>
            <div class="at-process-connector">
                <div class="apc-line"></div>
                <div class="apc-arrow"><i class="fas fa-chevron-right"></i></div>
            </div>
            <div class="at-process-card">
                <div class="at-process-num">03</div>
                <div class="at-process-icon-wrap ap-blue">
                    <i class="fas fa-flask"></i>
                </div>
                <h4>Backtesting</h4>
                <p>Rigorous historical testing across multiple market conditions</p>
                <span class="at-process-tag">Validate</span>
            </div>
            <div class="at-process-connector">
                <div class="apc-line"></div>
                <div class="apc-arrow"><i class="fas fa-chevron-right"></i></div>
            </div>
            <div class="at-process-card">
                <div class="at-process-num">04</div>
                <div class="at-process-icon-wrap ap-orange">
                    <i class="fas fa-rocket"></i>
                </div>
                <h4>Live Deployment</h4>
                <p>Paper trading, gradual scaling, and full autonomous execution</p>
                <span class="at-process-tag">Deploy</span>
            </div>
        </div>
    </div>
</section>

<!-- CTA -->
<section class="at-cta" id="quote">
    <div class="container">
        <div class="at-cta-wrapper">
            <div class="at-cta-glow"></div>
            <h2>Ready to <span class="at-gradient">Automate Your Trading</span>?</h2>
            <p>Let's build a profitable, fully automated trading system tailored to your goals</p>
            <div class="at-cta-buttons">
                <a href="#contact" class="at-btn-primary">
                    <i class="fas fa-paper-plane"></i> Get Free Consultation
                </a>
                <a href="tel:+919876543210" class="at-btn-white">
                    <i class="fas fa-phone"></i> +91 7838 02 0709
                </a>
            </div>
        </div>
    </div>
</section>

<?php include 'footer.php'; ?>