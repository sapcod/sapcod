'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { DEFAULT_SERVICE_PRICING, ServicePriceItem } from '@/lib/pricing-data';

interface HeaderProps {
  onOpenAppointment?: () => void;
  onOpenQuote?: () => void;
}

export default function Header({ onOpenAppointment, onOpenQuote }: HeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [activeMegaPanel, setActiveMegaPanel] = useState('web-saas');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [pricingMap, setPricingMap] = useState<Record<string, ServicePriceItem>>(DEFAULT_SERVICE_PRICING);

  const megaCloseTimer = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Theme initialization
    const savedTheme = (localStorage.getItem('sapcod-theme') as 'dark' | 'light') || 'dark';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);

    const handleThemeEvent = (e: any) => {
      const newTheme = e.detail?.theme || (localStorage.getItem('sapcod-theme') as 'dark' | 'light') || 'dark';
      setTheme(newTheme);
      document.documentElement.setAttribute('data-theme', newTheme);
    };

    window.addEventListener('sapcod-theme-change', handleThemeEvent);
    window.addEventListener('storage', handleThemeEvent);

    const handleScroll = () => {
      setIsScrolled(window.scrollY > 40);
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll();

    // Fetch dynamic admin-managed service pricing
    fetch('/api/pricing')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.pricingList) {
          const map: Record<string, ServicePriceItem> = {};
          data.pricingList.forEach((item: any) => {
            map[item.serviceSlug] = item;
          });
          setPricingMap((prev) => ({ ...prev, ...map }));
        }
      })
      .catch(() => {});

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('sapcod-theme-change', handleThemeEvent);
      window.removeEventListener('storage', handleThemeEvent);
      if (megaCloseTimer.current) clearTimeout(megaCloseTimer.current);
    };
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
    localStorage.setItem('sapcod-theme', nextTheme);
    window.dispatchEvent(new CustomEvent('sapcod-theme-change', { detail: { theme: nextTheme } }));
  };

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
    setMegaOpen(false);
  };

  const handleMegaEnter = () => {
    if (megaCloseTimer.current) clearTimeout(megaCloseTimer.current);
    setMegaOpen(true);
  };

  const handleMegaLeave = () => {
    if (megaCloseTimer.current) clearTimeout(megaCloseTimer.current);
    megaCloseTimer.current = setTimeout(() => {
      setMegaOpen(false);
    }, 280);
  };

  return (
    <>
      <header className={`sapcod-header-v2 ${isScrolled ? 'scrolled' : ''}`} id="sapcodHeaderV2">
        <nav className="sapcod-navbar-v2">
          <div className="navbar-inner">
            {/* LOGO */}
            <Link href="/" className="sapcod-logo-v2" title="SapCod Innovation Lab - AI-Powered IT & Algorithmic Trading" onClick={closeMobileMenu}>
              <div className="logo-text-v2">
                <img
                  src="/assets/sapcod_logo.png"
                  alt="SapCod Innovation Lab Logo"
                  height="45"
                  style={{ height: '45px', width: 'auto', display: 'block' }}
                />
              </div>
            </Link>

            {/* Main Navigation */}
            <ul className={`sapcod-nav-v2 ${mobileMenuOpen ? 'active' : ''}`} id="sapcodNavV2">
              <li className="sapcod-nav-item-v2">
                <Link href="/" className="sapcod-nav-link-v2" onClick={closeMobileMenu}>
                  Home
                </Link>
              </li>
              <li className="sapcod-nav-item-v2">
                <Link href="/#about" className="sapcod-nav-link-v2" onClick={closeMobileMenu}>
                  Who We Are
                </Link>
              </li>

              {/* Mega Menu Trigger - Services */}
              <li
                className={`sapcod-nav-item-v2 sapcod-mega-trigger-v2 ${megaOpen ? 'active open' : ''}`}
                onMouseEnter={handleMegaEnter}
                onMouseLeave={handleMegaLeave}
              >
                <div
                  className="sapcod-nav-link-v2"
                  style={{ cursor: 'pointer' }}
                  onClick={(e) => {
                    e.preventDefault();
                    setMegaOpen(!megaOpen);
                  }}
                  role="button"
                  tabIndex={0}
                >
                  What We Do <i className="fas fa-chevron-down" style={{ fontSize: '0.75rem', marginLeft: '4px' }}></i>
                </div>

                {/* ===== MEGA MENU ===== */}
                <div
                  className={`sapcod-mega-v2 ${megaOpen ? 'active visible open' : ''}`}
                  id="sapcodMegaV2"
                  onMouseEnter={handleMegaEnter}
                  onMouseLeave={handleMegaLeave}
                >
                  <div className="mega-inner-v2">
                    {/* Sidebar Tabs */}
                    <div className="mega-sidebar-v2">
                      <div className="mega-sidebar-label">Enterprise Modules</div>
                      <ul className="mega-tabs-v2">
                        <li
                          className={`mega-tab-v2 ${activeMegaPanel === 'web-saas' ? 'active' : ''}`}
                          onMouseEnter={() => setActiveMegaPanel('web-saas')}
                          onClick={() => setActiveMegaPanel('web-saas')}
                        >
                          <i className="fas fa-globe"></i>
                          <span style={{ whiteSpace: 'nowrap' }}>Web &amp; SaaS MVP</span>
                          <span className="tab-badge-v2 hot">Hot</span>
                        </li>
                        <li
                          className={`mega-tab-v2 ${activeMegaPanel === 'core-software' ? 'active' : ''}`}
                          onMouseEnter={() => setActiveMegaPanel('core-software')}
                          onClick={() => setActiveMegaPanel('core-software')}
                        >
                          <i className="fas fa-code"></i>
                          <span style={{ whiteSpace: 'nowrap' }}>Core Software &amp; IT</span>
                        </li>
                        <li
                          className={`mega-tab-v2 ${activeMegaPanel === 'ai-agents' ? 'active' : ''}`}
                          onMouseEnter={() => setActiveMegaPanel('ai-agents')}
                          onClick={() => setActiveMegaPanel('ai-agents')}
                        >
                          <i className="fas fa-robot"></i>
                          <span style={{ whiteSpace: 'nowrap' }}>Applied AI &amp; Agents</span>
                          <span className="tab-badge-v2 ai">AI</span>
                        </li>
                        <li
                          className={`mega-tab-v2 ${activeMegaPanel === 'auto-trading' ? 'active' : ''}`}
                          onMouseEnter={() => setActiveMegaPanel('auto-trading')}
                          onClick={() => setActiveMegaPanel('auto-trading')}
                        >
                          <i className="fas fa-chart-line"></i>
                          <span style={{ whiteSpace: 'nowrap' }}>FinTech &amp; Trading</span>
                          <span className="tab-badge-v2 new">New</span>
                        </li>
                        <li
                          className={`mega-tab-v2 ${activeMegaPanel === 'automation' ? 'active' : ''}`}
                          onMouseEnter={() => setActiveMegaPanel('automation')}
                          onClick={() => setActiveMegaPanel('automation')}
                        >
                          <i className="fas fa-sitemap"></i>
                          <span style={{ whiteSpace: 'nowrap' }}>Workflow Automation</span>
                        </li>
                        <li
                          className={`mega-tab-v2 ${activeMegaPanel === 'marketing-geo' ? 'active' : ''}`}
                          onMouseEnter={() => setActiveMegaPanel('marketing-geo')}
                          onClick={() => setActiveMegaPanel('marketing-geo')}
                        >
                          <i className="fas fa-bullhorn"></i>
                          <span style={{ whiteSpace: 'nowrap' }}>GEO &amp; Marketing</span>
                        </li>
                      </ul>
                      <div className="mega-sidebar-footer-v2">
                        <button
                          type="button"
                          className="mega-footer-link"
                          style={{ background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', width: '100%' }}
                          onClick={() => {
                            closeMobileMenu();
                            if (onOpenQuote) onOpenQuote();
                            else {
                              const el = document.getElementById('quote');
                              if (el) el.scrollIntoView({ behavior: 'smooth' });
                            }
                          }}
                        >
                          <i className="fas fa-paper-plane"></i> Get Custom Quote
                        </button>
                      </div>
                    </div>

                    {/* Content Panels */}
                    <div className="mega-content-v2">
                      {/* Web & SaaS Panel */}
                      {activeMegaPanel === 'web-saas' && (
                        <div className="mega-panel-v2 active">
                          <div className="panel-header-v2">
                            <div className="panel-icon-v2"><i className="fas fa-globe"></i></div>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                                <div className="panel-title-v2">Next-Gen Web &amp; SaaS Development</div>
                                <span style={{ fontSize: '0.74rem', padding: '3px 9px', borderRadius: '8px', background: 'rgba(0,102,255,0.1)', color: '#0066ff', fontWeight: 700 }}>
                                  Basic: ${pricingMap['web-saas-development']?.startingPriceUsd?.toLocaleString() || '1,299'} / ₹{pricingMap['web-saas-development']?.startingPriceInr?.toLocaleString() || '99,000'}
                                </span>
                              </div>
                              <div className="panel-desc-v2">AI-native web platforms, e-commerce &amp; micro-SaaS MVPs engineered for scale</div>
                            </div>
                          </div>
                          <div className="services-grid-v2">
                            <Link href="/services/web-saas-development" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-laptop-code"></i></div>
                              <div className="service-info-v2"><h4>AI-Native Web Apps</h4><p>High-conversion Next.js platforms</p></div>
                            </Link>
                            <Link href="/services/web-saas-development" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-rocket"></i></div>
                              <div className="service-info-v2"><h4>Micro-SaaS MVPs</h4><p>Launch in 4-6 weeks</p></div>
                            </Link>
                            <Link href="/services/web-saas-development" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-cart-shopping"></i></div>
                              <div className="service-info-v2"><h4>Enterprise Portals</h4><p>PWAs &amp; frictionless checkout</p></div>
                            </Link>
                            <Link href="/services/web-saas-development" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-tachometer-alt"></i></div>
                              <div className="service-info-v2"><h4>100 Core Web Vitals</h4><p>Sub-second edge loading</p></div>
                            </Link>
                          </div>
                          <div className="featured-card-v2">
                            <div className="featured-icon-v2"><i className="fas fa-trophy"></i></div>
                            <div className="featured-info-v2">
                              <h4>Next-Gen Web &amp; SaaS Suite</h4>
                              <p>Bespoke digital platforms built with Next.js 15, TypeScript &amp; Edge caching.</p>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '6px' }}>
                                <Link href="/services/web-saas-development" className="featured-link-v2" onClick={closeMobileMenu}>
                                  View Specifications <i className="fas fa-arrow-right"></i>
                                </Link>
                                <span style={{ fontSize: '0.75rem', color: '#339966', fontWeight: 600 }}>
                                  Starts from ${pricingMap['web-saas-development']?.startingPriceUsd?.toLocaleString() || '1,299'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Core Software Panel */}
                      {activeMegaPanel === 'core-software' && (
                        <div className="mega-panel-v2 active">
                          <div className="panel-header-v2">
                            <div className="panel-icon-v2"><i className="fas fa-laptop-code"></i></div>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                                <div className="panel-title-v2">Custom Core Software &amp; Enterprise IT</div>
                                <span style={{ fontSize: '0.74rem', padding: '3px 9px', borderRadius: '8px', background: 'rgba(0,102,255,0.1)', color: '#0066ff', fontWeight: 700 }}>
                                  Basic: ${pricingMap['custom-core-software']?.startingPriceUsd?.toLocaleString() || '2,499'} / ₹{pricingMap['custom-core-software']?.startingPriceInr?.toLocaleString() || '1,95,000'}
                                </span>
                              </div>
                              <div className="panel-desc-v2">Mission-critical ERP/CRM architectures, core business logic &amp; API connectors</div>
                            </div>
                          </div>
                          <div className="services-grid-v2">
                            <Link href="/services/custom-core-software" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-cubes"></i></div>
                              <div className="service-info-v2"><h4>Bespoke ERP &amp; CRM</h4><p>Custom tailored operations</p></div>
                            </Link>
                            <Link href="/services/custom-core-software" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-cogs"></i></div>
                              <div className="service-info-v2"><h4>Business Logic Engines</h4><p>High-concurrency computation</p></div>
                            </Link>
                            <Link href="/services/custom-core-software" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-cloud-upload-alt"></i></div>
                              <div className="service-info-v2"><h4>Legacy Modernization</h4><p>Zero downtime migration</p></div>
                            </Link>
                            <Link href="/services/custom-core-software" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-network-wired"></i></div>
                              <div className="service-info-v2"><h4>API &amp; Middleware</h4><p>Tally, SAP &amp; Banking links</p></div>
                            </Link>
                          </div>
                          <div className="featured-card-v2">
                            <div className="featured-icon-v2"><i className="fas fa-bolt"></i></div>
                            <div className="featured-info-v2">
                              <h4>Enterprise Core Software</h4>
                              <p>Guaranteed 99.9% Uptime SLA and AES-256 encryption for enterprise scale.</p>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '6px' }}>
                                <Link href="/services/custom-core-software" className="featured-link-v2" onClick={closeMobileMenu}>
                                  View Specifications <i className="fas fa-arrow-right"></i>
                                </Link>
                                <span style={{ fontSize: '0.75rem', color: '#339966', fontWeight: 600 }}>
                                  Starts from ${pricingMap['custom-core-software']?.startingPriceUsd?.toLocaleString() || '2,499'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Applied AI Panel */}
                      {activeMegaPanel === 'ai-agents' && (
                        <div className="mega-panel-v2 active">
                          <div className="panel-header-v2">
                            <div className="panel-icon-v2"><i className="fas fa-robot"></i></div>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                                <div className="panel-title-v2">Applied AI &amp; Autonomous Agents</div>
                                <span style={{ fontSize: '0.74rem', padding: '3px 9px', borderRadius: '8px', background: 'rgba(0,102,255,0.1)', color: '#0066ff', fontWeight: 700 }}>
                                  Basic: ${pricingMap['ai-integration-agents']?.startingPriceUsd?.toLocaleString() || '1,999'} / ₹{pricingMap['ai-integration-agents']?.startingPriceInr?.toLocaleString() || '1,60,000'}
                                </span>
                              </div>
                              <div className="panel-desc-v2">Multi-agent workflows, voice bots, private RAG &amp; document intelligence</div>
                            </div>
                          </div>
                          <div className="services-grid-v2">
                            <Link href="/services/ai-integration-agents" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-brain"></i></div>
                              <div className="service-info-v2"><h4>Autonomous Agents</h4><p>LangGraph multi-step workflows</p></div>
                            </Link>
                            <Link href="/services/ai-integration-agents" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-microphone-lines"></i></div>
                              <div className="service-info-v2"><h4>AI Voice Bots</h4><p>Sub-500ms voice qualifying</p></div>
                            </Link>
                            <Link href="/services/ai-integration-agents" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-database"></i></div>
                              <div className="service-info-v2"><h4>Private Enterprise RAG</h4><p>Zero data retention security</p></div>
                            </Link>
                            <Link href="/services/ai-integration-agents" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-eye"></i></div>
                              <div className="service-info-v2"><h4>Computer Vision &amp; IDP</h4><p>Automated OCR &amp; verification</p></div>
                            </Link>
                          </div>
                          <div className="featured-card-v2">
                            <div className="featured-icon-v2"><i className="fas fa-brain"></i></div>
                            <div className="featured-info-v2">
                              <h4>Applied AI &amp; Agents Suite</h4>
                              <p>Production-ready LLM pipelines with strict hallucination guards.</p>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '6px' }}>
                                <Link href="/services/ai-integration-agents" className="featured-link-v2" onClick={closeMobileMenu}>
                                  Explore AI Architecture <i className="fas fa-arrow-right"></i>
                                </Link>
                                <span style={{ fontSize: '0.75rem', color: '#339966', fontWeight: 600 }}>
                                  Starts from ${pricingMap['ai-integration-agents']?.startingPriceUsd?.toLocaleString() || '1,999'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Auto Trading Panel */}
                      {activeMegaPanel === 'auto-trading' && (
                        <div className="mega-panel-v2 active">
                          <div className="panel-header-v2">
                            <div className="panel-icon-v2"><i className="fas fa-chart-line"></i></div>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                                <div className="panel-title-v2">FinTech &amp; Algorithmic Trading Suite</div>
                                <span style={{ fontSize: '0.74rem', padding: '3px 9px', borderRadius: '8px', background: 'rgba(0,102,255,0.1)', color: '#0066ff', fontWeight: 700 }}>
                                  Basic: ${pricingMap['auto-trading-strategy']?.startingPriceUsd?.toLocaleString() || '1,499'} / ₹{pricingMap['auto-trading-strategy']?.startingPriceInr?.toLocaleString() || '1,20,000'}
                                </span>
                              </div>
                              <div className="panel-desc-v2">Custom strategy coding, multi-broker bridges, copy trading &amp; risk guardians</div>
                            </div>
                          </div>
                          <div className="services-grid-v2">
                            <Link href="/services/auto-trading-strategy" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-terminal"></i></div>
                              <div className="service-info-v2"><h4>Strategy Coding</h4><p>Python, PineScript &amp; AFL</p></div>
                            </Link>
                            <Link href="/services/auto-trading-strategy" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-bolt"></i></div>
                              <div className="service-info-v2"><h4>Multi-Broker Bridge</h4><p>Indian &amp; Global broker APIs</p></div>
                            </Link>
                            <Link href="/services/auto-trading-strategy" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-users-gear"></i></div>
                              <div className="service-info-v2"><h4>Copy Trading Infra</h4><p>Master-child low latency</p></div>
                            </Link>
                            <Link href="/services/auto-trading-strategy" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-shield-virus"></i></div>
                              <div className="service-info-v2"><h4>Risk Kill-Switch</h4><p>Automated capital protection</p></div>
                            </Link>
                          </div>
                          <div className="featured-card-v2">
                            <div className="featured-icon-v2"><i className="fas fa-rocket"></i></div>
                            <div className="featured-info-v2">
                              <h4>FinTech Execution Suite</h4>
                              <p>Sub-80ms order execution bridges with zero slippage routing.</p>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '6px' }}>
                                <Link href="/services/auto-trading-strategy" className="featured-link-v2" onClick={closeMobileMenu}>
                                  View Trading Architecture <i className="fas fa-arrow-right"></i>
                                </Link>
                                <span style={{ fontSize: '0.75rem', color: '#339966', fontWeight: 600 }}>
                                  Starts from ${pricingMap['auto-trading-strategy']?.startingPriceUsd?.toLocaleString() || '1,499'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Workflow Automation Panel */}
                      {activeMegaPanel === 'automation' && (
                        <div className="mega-panel-v2 active">
                          <div className="panel-header-v2">
                            <div className="panel-icon-v2"><i className="fas fa-gears"></i></div>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                                <div className="panel-title-v2">Business Process &amp; Workflow Automation</div>
                                <span style={{ fontSize: '0.74rem', padding: '3px 9px', borderRadius: '8px', background: 'rgba(0,102,255,0.1)', color: '#0066ff', fontWeight: 700 }}>
                                  Basic: ${pricingMap['workflow-automation']?.startingPriceUsd?.toLocaleString() || '999'} / ₹{pricingMap['workflow-automation']?.startingPriceInr?.toLocaleString() || '79,000'}
                                </span>
                              </div>
                              <div className="panel-desc-v2">Self-hosted n8n pipelines, omnichannel lead funnels &amp; operations automation</div>
                            </div>
                          </div>
                          <div className="services-grid-v2">
                            <Link href="/services/workflow-automation" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-arrows-split-up-and-left"></i></div>
                              <div className="service-info-v2"><h4>End-to-End Automation</h4><p>n8n, Make &amp; Python pipelines</p></div>
                            </Link>
                            <Link href="/services/workflow-automation" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-envelope-open-text"></i></div>
                              <div className="service-info-v2"><h4>Omnichannel Lead Funnels</h4><p>Instant trigger follow-ups</p></div>
                            </Link>
                            <Link href="/services/workflow-automation" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-file-invoice-dollar"></i></div>
                              <div className="service-info-v2"><h4>HR &amp; Finance Pipelines</h4><p>Automated invoicing &amp; payroll</p></div>
                            </Link>
                            <Link href="/services/workflow-automation" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-lock"></i></div>
                              <div className="service-info-v2"><h4>Self-Hosted VPC Privacy</h4><p>100% data ownership</p></div>
                            </Link>
                          </div>
                          <div className="featured-card-v2">
                            <div className="featured-icon-v2"><i className="fas fa-diagram-project"></i></div>
                            <div className="featured-info-v2">
                              <h4>Workflow Automation Suite</h4>
                              <p>Eliminate manual operational overhead with 24/7 self-healing automated workflows.</p>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '6px' }}>
                                <Link href="/services/workflow-automation" className="featured-link-v2" onClick={closeMobileMenu}>
                                  View Capabilities <i className="fas fa-arrow-right"></i>
                                </Link>
                                <span style={{ fontSize: '0.75rem', color: '#339966', fontWeight: 600 }}>
                                  Starts from ${pricingMap['workflow-automation']?.startingPriceUsd?.toLocaleString() || '999'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* GEO & Branding Panel */}
                      {activeMegaPanel === 'marketing-geo' && (
                        <div className="mega-panel-v2 active">
                          <div className="panel-header-v2">
                            <div className="panel-icon-v2"><i className="fas fa-bullhorn"></i></div>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                                <div className="panel-title-v2">AI Growth Marketing, GEO &amp; Branding</div>
                                <span style={{ fontSize: '0.74rem', padding: '3px 9px', borderRadius: '8px', background: 'rgba(0,102,255,0.1)', color: '#0066ff', fontWeight: 700 }}>
                                  Basic: ${pricingMap['digital-marketing-branding']?.startingPriceUsd?.toLocaleString() || '799'} / ₹{pricingMap['digital-marketing-branding']?.startingPriceInr?.toLocaleString() || '65,000'}
                                </span>
                              </div>
                              <div className="panel-desc-v2">Generative Engine Optimization (GEO for ChatGPT/Perplexity) &amp; Technical SEO</div>
                            </div>
                          </div>
                          <div className="services-grid-v2">
                            <Link href="/services/digital-marketing-branding" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-magnifying-glass-chart"></i></div>
                              <div className="service-info-v2"><h4>GEO for AI Search</h4><p>ChatGPT &amp; Perplexity citations</p></div>
                            </Link>
                            <Link href="/services/digital-marketing-branding" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-code"></i></div>
                              <div className="service-info-v2"><h4>Technical &amp; Programmatic SEO</h4><p>Hyper-local landing hubs</p></div>
                            </Link>
                            <Link href="/services/digital-marketing-branding" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-palette"></i></div>
                              <div className="service-info-v2"><h4>AI-Scalable Branding</h4><p>Identity &amp; visual design systems</p></div>
                            </Link>
                            <Link href="/services/digital-marketing-branding" className="service-card-v2" onClick={closeMobileMenu}>
                              <div className="service-icon-v2"><i className="fas fa-chart-pie"></i></div>
                              <div className="service-info-v2"><h4>High-ROI Ad Funnels</h4><p>Server-side Meta &amp; Google CAPI</p></div>
                            </Link>
                          </div>
                          <div className="featured-card-v2">
                            <div className="featured-icon-v2"><i className="fas fa-gem"></i></div>
                            <div className="featured-info-v2">
                              <h4>Generative Engine Optimization</h4>
                              <p>Future-proof your brand visibility across traditional search engines and AI agents.</p>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '6px' }}>
                                <Link href="/services/digital-marketing-branding" className="featured-link-v2" onClick={closeMobileMenu}>
                                  Discover GEO Strategy <i className="fas fa-arrow-right"></i>
                                </Link>
                                <span style={{ fontSize: '0.75rem', color: '#339966', fontWeight: 600 }}>
                                  Starts from ${pricingMap['digital-marketing-branding']?.startingPriceUsd?.toLocaleString() || '799'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </li>

              <li className="sapcod-nav-item-v2">
                <Link href="/#testimonials" className="sapcod-nav-link-v2" onClick={closeMobileMenu}>
                  Clients Say
                </Link>
              </li>
              <li className="sapcod-nav-item-v2">
                <Link href="/#faq" className="sapcod-nav-link-v2" onClick={closeMobileMenu}>
                  FAQ
                </Link>
              </li>
              <li className="sapcod-nav-item-v2">
                <Link href="/#contact" className="sapcod-nav-link-v2" onClick={closeMobileMenu}>
                  Connect
                </Link>
              </li>

              {/* Mobile Drawer Theme Switcher */}
              <li className="sapcod-nav-item-v2 mobile-theme-row" style={{ padding: '16px 20px', borderTop: '1px solid var(--divider-color, rgba(0, 102, 255, 0.1))' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                  <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--nav-link-color)' }}>
                    Appearance
                  </span>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    style={{
                      background: theme === 'dark' ? '#2a2a45' : '#e8e8f0',
                      border: '1px solid rgba(0, 102, 255, 0.3)',
                      color: theme === 'dark' ? '#ffd700' : '#0066ff',
                      padding: '7px 14px',
                      borderRadius: '20px',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                    }}
                  >
                    <i className={theme === 'dark' ? 'fas fa-moon' : 'fas fa-sun'}></i>
                    {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                  </button>
                </div>
              </li>
            </ul>

            {/* Actions & Triggers */}
            <div className="sapcod-nav-actions-v2">
              {/* Dark/Light Switcher */}
              <div
                className="theme-switch-v2"
                id="themeSwitchV2"
                title="Toggle Dark/Light Mode"
                onClick={toggleTheme}
                role="button"
                tabIndex={0}
              >
                <div className="theme-switch-track">
                  <i className={theme === 'dark' ? 'fas fa-moon' : 'fas fa-sun'}></i>
                </div>
                <div className="theme-switch-icons">
                  <i className="fas fa-sun"></i>
                  <i className="fas fa-moon"></i>
                </div>
              </div>

              {/* Portal Login Button */}
              <Link href="/portal/login" className="nav-client-btn" title="Unified Multi-Portal Access">
                <i className="fas fa-shield-alt"></i> Portal Login
              </Link>

              {/* Schedule Appointment Trigger (Replaces Phone/WhatsApp) */}
              <button
                type="button"
                className="nav-book-btn"
                style={{
                  background: 'rgba(51, 153, 102, 0.15)',
                  border: '1px solid rgba(51, 153, 102, 0.4)',
                  color: '#339966',
                  padding: '9px 16px',
                  borderRadius: '10px',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.2s ease',
                }}
                onClick={onOpenAppointment}
                title="Book 1-on-1 Consultation Call"
              >
                <i className="fas fa-calendar-check"></i> Book Call
              </button>

              {/* Get Quote CTA */}
              <button
                type="button"
                className="nav-cta-btn-v2"
                onClick={() => {
                  if (onOpenQuote) onOpenQuote();
                  else {
                    const el = document.getElementById('quote');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
              >
                Get Quote <i className="fas fa-arrow-right"></i>
              </button>

              {/* Mobile Hamburger */}
              <button
                className={`nav-hamburger-v2 ${mobileMenuOpen ? 'active' : ''}`}
                id="navHamburgerV2"
                aria-label="Toggle Navigation Menu"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                <span></span>
                <span></span>
                <span></span>
              </button>
            </div>
          </div>
        </nav>
      </header>

      {/* Mega Menu Backdrop (Desktop) */}
      <div
        className={`mega-overlay-v2 ${megaOpen ? 'active' : ''}`}
        id="sapcodMegaOverlayV2"
        onClick={() => setMegaOpen(false)}
      ></div>

      {/* Ultra-Premium Touch-Optimized Mobile Drawer & Overlay */}
      <div
        className={`sapcod-mobile-overlay ${mobileMenuOpen ? 'open' : ''}`}
        onClick={closeMobileMenu}
      ></div>

      <div className={`sapcod-mobile-drawer ${mobileMenuOpen ? 'open' : ''}`}>
        {/* Mobile Drawer Header */}
        <div className="mobile-drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img src="/assets/sapcod_logo.png" alt="SapCod" style={{ height: '32px', width: 'auto' }} />
            <span
              style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                color: '#10b981',
                background: 'rgba(16, 185, 129, 0.1)',
                padding: '3px 8px',
                borderRadius: '12px',
                border: '1px solid rgba(16, 185, 129, 0.25)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }}></span>
              5 Slots Active
            </span>
          </div>
          <button
            type="button"
            className="mobile-drawer-close"
            onClick={closeMobileMenu}
            aria-label="Close navigation"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        {/* Mobile Drawer Body */}
        <div className="mobile-drawer-body">
          <div className="mobile-nav-group">
            <Link href="/" className="mobile-nav-link" onClick={closeMobileMenu}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <i className="fas fa-house"></i> Home
              </span>
              <i className="fas fa-chevron-right" style={{ fontSize: '0.72rem', opacity: 0.4 }}></i>
            </Link>

            <Link href="/#about" className="mobile-nav-link" onClick={closeMobileMenu}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <i className="fas fa-compass"></i> Who We Are
              </span>
              <i className="fas fa-chevron-right" style={{ fontSize: '0.72rem', opacity: 0.4 }}></i>
            </Link>

            {/* Services Accordion Box */}
            <div className="mobile-services-box">
              <button
                type="button"
                className={`mobile-services-trigger ${mobileServicesOpen ? 'open' : ''}`}
                onClick={() => setMobileServicesOpen(!mobileServicesOpen)}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <i className="fas fa-layer-group" style={{ color: '#0066ff' }}></i>
                  What We Do (Enterprise Solutions)
                </span>
                <i className="fas fa-chevron-down chevron"></i>
              </button>

              {mobileServicesOpen && (
                <div className="mobile-services-list">
                  <Link href="/services/web-saas-development" className="mobile-service-card" onClick={closeMobileMenu}>
                    <div className="mobile-service-icon"><i className="fas fa-globe"></i></div>
                    <div className="mobile-service-info">
                      <div className="mobile-service-name">Next-Gen Web &amp; SaaS MVP</div>
                      <div className="mobile-service-meta">
                        <span>React 19 / Next.js 15</span>
                        <span className="mobile-service-price">
                          • ${pricingMap['web-saas-development']?.startingPriceUsd?.toLocaleString() || '1,299'} / ₹{pricingMap['web-saas-development']?.startingPriceInr?.toLocaleString() || '99,000'}
                        </span>
                      </div>
                    </div>
                    <i className="fas fa-arrow-right" style={{ fontSize: '0.75rem', color: '#0066ff', opacity: 0.7 }}></i>
                  </Link>

                  <Link href="/services/custom-core-software" className="mobile-service-card" onClick={closeMobileMenu}>
                    <div className="mobile-service-icon"><i className="fas fa-laptop-code"></i></div>
                    <div className="mobile-service-info">
                      <div className="mobile-service-name">Custom Core Software &amp; IT</div>
                      <div className="mobile-service-meta">
                        <span>Bespoke ERP &amp; CRM</span>
                        <span className="mobile-service-price">
                          • ${pricingMap['custom-core-software']?.startingPriceUsd?.toLocaleString() || '2,499'} / ₹{pricingMap['custom-core-software']?.startingPriceInr?.toLocaleString() || '1,95,000'}
                        </span>
                      </div>
                    </div>
                    <i className="fas fa-arrow-right" style={{ fontSize: '0.75rem', color: '#0066ff', opacity: 0.7 }}></i>
                  </Link>

                  <Link href="/services/ai-integration-agents" className="mobile-service-card" onClick={closeMobileMenu}>
                    <div className="mobile-service-icon"><i className="fas fa-robot"></i></div>
                    <div className="mobile-service-info">
                      <div className="mobile-service-name">Applied AI &amp; Autonomous Agents</div>
                      <div className="mobile-service-meta">
                        <span>Private RAG &amp; Voice Bots</span>
                        <span className="mobile-service-price">
                          • ${pricingMap['ai-integration-agents']?.startingPriceUsd?.toLocaleString() || '1,999'} / ₹{pricingMap['ai-integration-agents']?.startingPriceInr?.toLocaleString() || '1,60,000'}
                        </span>
                      </div>
                    </div>
                    <i className="fas fa-arrow-right" style={{ fontSize: '0.75rem', color: '#0066ff', opacity: 0.7 }}></i>
                  </Link>

                  <Link href="/services/auto-trading-strategy" className="mobile-service-card" onClick={closeMobileMenu}>
                    <div className="mobile-service-icon"><i className="fas fa-chart-line"></i></div>
                    <div className="mobile-service-info">
                      <div className="mobile-service-name">FinTech &amp; Algorithmic Trading</div>
                      <div className="mobile-service-meta">
                        <span>Sub-ms Execution Bots</span>
                        <span className="mobile-service-price">
                          • ${pricingMap['auto-trading-strategy']?.startingPriceUsd?.toLocaleString() || '2,499'} / ₹{pricingMap['auto-trading-strategy']?.startingPriceInr?.toLocaleString() || '1,95,000'}
                        </span>
                      </div>
                    </div>
                    <i className="fas fa-arrow-right" style={{ fontSize: '0.75rem', color: '#0066ff', opacity: 0.7 }}></i>
                  </Link>

                  <Link href="/services/workflow-automation" className="mobile-service-card" onClick={closeMobileMenu}>
                    <div className="mobile-service-icon"><i className="fas fa-gears"></i></div>
                    <div className="mobile-service-info">
                      <div className="mobile-service-name">Enterprise Workflow Automation</div>
                      <div className="mobile-service-meta">
                        <span>Self-Healing Pipelines</span>
                        <span className="mobile-service-price">
                          • ${pricingMap['workflow-automation']?.startingPriceUsd?.toLocaleString() || '999'} / ₹{pricingMap['workflow-automation']?.startingPriceInr?.toLocaleString() || '79,000'}
                        </span>
                      </div>
                    </div>
                    <i className="fas fa-arrow-right" style={{ fontSize: '0.75rem', color: '#0066ff', opacity: 0.7 }}></i>
                  </Link>

                  <Link href="/services/digital-marketing-branding" className="mobile-service-card" onClick={closeMobileMenu}>
                    <div className="mobile-service-icon"><i className="fas fa-bullhorn"></i></div>
                    <div className="mobile-service-info">
                      <div className="mobile-service-name">GEO &amp; AI Brand Marketing</div>
                      <div className="mobile-service-meta">
                        <span>Optimization &amp; Ads</span>
                        <span className="mobile-service-price">
                          • ${pricingMap['digital-marketing-branding']?.startingPriceUsd?.toLocaleString() || '799'} / ₹{pricingMap['digital-marketing-branding']?.startingPriceInr?.toLocaleString() || '65,000'}
                        </span>
                      </div>
                    </div>
                    <i className="fas fa-arrow-right" style={{ fontSize: '0.75rem', color: '#0066ff', opacity: 0.7 }}></i>
                  </Link>
                </div>
              )}
            </div>

            <Link href="/#testimonials" className="mobile-nav-link" onClick={closeMobileMenu}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <i className="fas fa-star"></i> Client Stories
              </span>
              <i className="fas fa-chevron-right" style={{ fontSize: '0.72rem', opacity: 0.4 }}></i>
            </Link>

            <Link href="/#faq" className="mobile-nav-link" onClick={closeMobileMenu}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <i className="fas fa-circle-question"></i> FAQ
              </span>
              <i className="fas fa-chevron-right" style={{ fontSize: '0.72rem', opacity: 0.4 }}></i>
            </Link>

            <Link href="/#contact" className="mobile-nav-link" onClick={closeMobileMenu}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <i className="fas fa-paper-plane"></i> Connect
              </span>
              <i className="fas fa-chevron-right" style={{ fontSize: '0.72rem', opacity: 0.4 }}></i>
            </Link>

            <Link
              href="/lp/growth-enterprise"
              className="mobile-nav-link"
              onClick={closeMobileMenu}
              style={{ background: 'rgba(0,102,255,0.06)' }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <i className="fas fa-bolt" style={{ color: '#0066ff' }}></i>
                Growth &amp; Ads Matrix
              </span>
              <span
                style={{
                  fontSize: '0.68rem',
                  background: '#0066ff',
                  color: '#fff',
                  padding: '2px 7px',
                  borderRadius: '10px',
                  fontWeight: 700,
                }}
              >
                PPC Special
              </span>
            </Link>
          </div>

          {/* Theme Control Bar */}
          <div className="mobile-theme-bar">
            <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--nav-link-color)' }}>
              Interface Theme
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              style={{
                background: theme === 'dark' ? '#1e293b' : '#f1f5f9',
                border: '1px solid rgba(0, 102, 255, 0.25)',
                color: theme === 'dark' ? '#fbbf24' : '#0066ff',
                padding: '6px 14px',
                borderRadius: '20px',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <i className={theme === 'dark' ? 'fas fa-moon' : 'fas fa-sun'}></i>
              {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Footer Actions */}
        <div className="mobile-drawer-footer">
          <button
            type="button"
            className="mobile-cta-btn-primary"
            onClick={() => {
              closeMobileMenu();
              if (onOpenAppointment) onOpenAppointment();
            }}
          >
            <i className="fas fa-calendar-check"></i> Book 1-on-1 Consultation Call
          </button>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <button
              type="button"
              className="mobile-cta-btn-secondary"
              onClick={() => {
                closeMobileMenu();
                if (onOpenQuote) onOpenQuote();
                else {
                  const el = document.getElementById('quote');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }
              }}
            >
              <i className="fas fa-paper-plane"></i> Get Quote
            </button>

            <Link
              href="/portal/login"
              className="mobile-cta-btn-secondary"
              onClick={closeMobileMenu}
              style={{
                textDecoration: 'none',
                color: '#0066ff',
                background: 'rgba(0, 102, 255, 0.1)',
                borderColor: 'rgba(0, 102, 255, 0.3)',
              }}
            >
              <i className="fas fa-shield-alt"></i> Portal Login
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
