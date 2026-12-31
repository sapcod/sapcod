'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DEFAULT_SERVICE_PRICING, ServicePriceItem } from '@/lib/pricing-data';

interface HeaderProps {
  onOpenAppointment?: () => void;
  onOpenQuote?: () => void;
}

interface CoreService {
  slug: string;
  href: string;
  title: string;
  badge?: string;
  badgeType?: 'hot' | 'ai' | 'new' | 'green';
  desc: string;
  icon: string;
  iconClass: 'blue' | 'indigo' | 'purple' | 'green' | 'teal' | 'orange';
  defaultPriceUsd: string;
  defaultPriceInr: string;
  previewBadge: string;
  previewTitle: string;
  previewDesc: string;
  highlights: string[];
  ctaLabel: string;
}

const DEFAULT_PREVIEW_SLUG = 'sebi-ra-ia-automation';

const CORE_SERVICES: CoreService[] = [
  {
    slug: 'sebi-ra-ia-automation',
    href: '/sebi-ra-ia-automation',
    title: 'SEBI RA / IA Automation',
    badge: '0% Comm.',
    badgeType: 'green',
    desc: 'Automated KYC, e-Sign, payments, call alerts & 5-year compliance vault',
    icon: 'fas fa-file-shield',
    iconClass: 'green',
    defaultPriceUsd: '$499',
    defaultPriceInr: '₹39k',
    previewBadge: '0% Commission • Flagship',
    previewTitle: 'SEBI RA / IA Automation Suite',
    previewDesc:
      'Run your entire Research Analyst or Investment Adviser workflow end-to-end with zero revenue-share fees.',
    highlights: [
      'Aadhaar e-KYC, e-Sign & automated payment gates',
      'Instant WhatsApp & Telegram trade call delivery',
      '5-year SHA-256 tamper-proof compliance audit vault',
    ],
    ctaLabel: 'Explore SEBI RA / IA Suite',
  },
  {
    slug: 'seo-ai-content',
    href: '/seo-ai-content',
    title: 'SEO + AI Search (AEO)',
    badge: 'Save 40%',
    badgeType: 'green',
    desc: 'Get cited by Google, ChatGPT & Perplexity with answer-first retainers',
    icon: 'fas fa-magnifying-glass-chart',
    iconClass: 'green',
    defaultPriceUsd: '$149/mo',
    defaultPriceInr: '₹7,199/mo',
    previewBadge: 'Save up to 40% • Retainer',
    previewTitle: 'SEO + AI Search (AEO/GEO) Content',
    previewDesc:
      'Fixed-scope, answer-first content retainers engineered for Google AI Overviews, ChatGPT, and Perplexity citations.',
    highlights: [
      '4–12 researched articles/month + JSON-LD schema',
      'Verified knowledge-base & compliance guardrails',
      'Monthly AI citation tracking (PDF & DOCX reports)',
    ],
    ctaLabel: 'View SEO + AI Plans',
  },
  {
    slug: 'web-saas-development',
    href: '/services/web-saas-development',
    title: 'Web & SaaS MVP',
    badge: 'Next.js 15',
    badgeType: 'hot',
    desc: 'High-conversion platforms & micro-SaaS MVPs engineered for scale',
    icon: 'fas fa-laptop-code',
    iconClass: 'blue',
    defaultPriceUsd: '$1,299',
    defaultPriceInr: '₹99k',
    previewBadge: '4–6 Week MVP Delivery',
    previewTitle: 'Next-Gen Web & SaaS Development',
    previewDesc:
      'Lightning-fast websites, client portals, and multi-tenant micro-SaaS products built with Next.js 15 & TypeScript.',
    highlights: [
      'Full auth, billing & role-based dashboards',
      'Edge-cached PWAs with Core Web Vitals focus',
      'Scalable PostgreSQL & Prisma architecture',
    ],
    ctaLabel: 'Explore Web & SaaS',
  },
  {
    slug: 'custom-core-software',
    href: '/services/custom-core-software',
    title: 'Custom Core Software',
    badge: 'ERP / CRM',
    badgeType: 'new',
    desc: 'Mission-critical architectures, custom ERP & high-concurrency APIs',
    icon: 'fas fa-cubes',
    iconClass: 'indigo',
    defaultPriceUsd: '$2,499',
    defaultPriceInr: '₹1.95L',
    previewBadge: 'Enterprise Grade • 100% IP',
    previewTitle: 'Custom Core Software & Enterprise IT',
    previewDesc:
      'Bespoke ERP, CRM, and high-throughput computation engines tailored exactly to your internal operations.',
    highlights: [
      'Zero bloat — built around your exact workflows',
      'ACID-safe transaction & settlement engines',
      'Tally, SAP, bank & legacy API middleware',
    ],
    ctaLabel: 'Explore Core Software',
  },
  {
    slug: 'ai-integration-agents',
    href: '/services/ai-integration-agents',
    title: 'Applied AI & Agents',
    badge: 'AI / RAG',
    badgeType: 'ai',
    desc: 'Multi-agent workflows, voice bots, private RAG & document intelligence',
    icon: 'fas fa-robot',
    iconClass: 'purple',
    defaultPriceUsd: '$1,999',
    defaultPriceInr: '₹1.6L',
    previewBadge: 'Private VPC • Zero Retention',
    previewTitle: 'Applied AI & Autonomous Agents',
    previewDesc:
      'Production-ready AI systems that research, qualify leads, answer calls, and search your internal docs securely.',
    highlights: [
      'Autonomous multi-agent execution pipelines',
      'Sub-500ms conversational AI voice calling bots',
      'Private enterprise RAG over PDFs & databases',
    ],
    ctaLabel: 'Explore AI & Agents',
  },
  {
    slug: 'auto-trading-strategy',
    href: '/services/auto-trading-strategy',
    title: 'FinTech & Auto Trading',
    badge: 'Sub-80ms',
    badgeType: 'green',
    desc: 'Custom strategy coding, multi-broker bridges & automated risk kill-switch',
    icon: 'fas fa-chart-line',
    iconClass: 'green',
    defaultPriceUsd: '$1,499',
    defaultPriceInr: '₹1.2L',
    previewBadge: 'Low-Latency Execution',
    previewTitle: 'FinTech & Algorithmic Trading Suite',
    previewDesc:
      'Institutional-grade trading bots, broker API bridges, and copy-trading engines with strict risk controls.',
    highlights: [
      'Python, PineScript v5, AFL & MQL4/5 strategies',
      'Multi-broker order routing (Indian, Crypto & Global)',
      'Master-child copy trading & real-time kill-switch',
    ],
    ctaLabel: 'Explore Algo Trading',
  },
  {
    slug: 'workflow-automation',
    href: '/services/workflow-automation',
    title: 'Workflow Automation',
    badge: 'n8n',
    badgeType: 'new',
    desc: 'Self-healing lead funnels, automated invoicing & operations pipelines',
    icon: 'fas fa-sitemap',
    iconClass: 'teal',
    defaultPriceUsd: '$999',
    defaultPriceInr: '₹79k',
    previewBadge: 'Self-Hosted • Zero Lock-in',
    previewTitle: 'Business Process & Workflow Automation',
    previewDesc:
      'Eliminate manual busywork by connecting CRM, WhatsApp, email, billing, and internal tools into unified flows.',
    highlights: [
      'Self-hosted n8n, Make & custom Python pipelines',
      'Instant omnichannel lead routing & follow-ups',
      'Automated invoicing, onboarding & reporting',
    ],
    ctaLabel: 'Explore Automation',
  },
  {
    slug: 'digital-marketing-branding',
    href: '/services/digital-marketing-branding',
    title: 'AI Marketing & GEO',
    badge: 'GEO Search',
    badgeType: 'ai',
    desc: 'Generative Engine Optimization (ChatGPT/Perplexity citations) & Branding',
    icon: 'fas fa-bullhorn',
    iconClass: 'orange',
    defaultPriceUsd: '$799',
    defaultPriceInr: '₹65k',
    previewBadge: 'Growth & Brand Systems',
    previewTitle: 'AI Growth Marketing, GEO & Branding',
    previewDesc:
      'Future-proof brand discovery across Google and LLM search engines paired with conversion-focused creative systems.',
    highlights: [
      'GEO optimization for ChatGPT & Perplexity visibility',
      'High-ROAS Meta, Google & LinkedIn ad funnels',
      'Cohesive brand identity, UI kits & live ROI tracking',
    ],
    ctaLabel: 'Explore Marketing & GEO',
  },
];

export default function Header({ onOpenAppointment, onOpenQuote }: HeaderProps) {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeServiceSlug, setActiveServiceSlug] = useState<string>(DEFAULT_PREVIEW_SLUG);
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const [pricingMap, setPricingMap] = useState<Record<string, ServicePriceItem>>(DEFAULT_SERVICE_PRICING);

  const dropdownCloseTimer = useRef<NodeJS.Timeout | null>(null);
  const activeService =
    CORE_SERVICES.find((s) => s.slug === activeServiceSlug) || CORE_SERVICES[0];

  useEffect(() => {
    // Theme initialization (Clean Fintech SaaS Light Default)
    const savedTheme = (localStorage.getItem('sapcod-fintech-theme') as 'dark' | 'light') || 'light';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);

    const handleThemeEvent = (e: any) => {
      const newTheme = e.detail?.theme || (localStorage.getItem('sapcod-fintech-theme') as 'dark' | 'light') || 'light';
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
      if (dropdownCloseTimer.current) clearTimeout(dropdownCloseTimer.current);
    };
  }, []);

  // Sync mobile drawer state to body attribute so floating AI assistant hides cleanly
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.setAttribute('data-mobile-menu-open', 'true');
      document.body.style.overflow = 'hidden';
    } else {
      document.body.removeAttribute('data-mobile-menu-open');
      document.body.style.overflow = '';
    }
    return () => {
      document.body.removeAttribute('data-mobile-menu-open');
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
    localStorage.setItem('sapcod-fintech-theme', nextTheme);
    localStorage.setItem('sapcod-theme', nextTheme);
    window.dispatchEvent(new CustomEvent('sapcod-theme-change', { detail: { theme: nextTheme } }));
  };

  const closeMenus = () => {
    setMobileMenuOpen(false);
    setDropdownOpen(false);
  };

  // Instant anchor navigation with fixed header offset compensation
  const handleAnchorNav = (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string | null) => {
    closeMenus();
    if (pathname === '/') {
      e.preventDefault();
      if (!sectionId) {
        window.scrollTo({ top: 0, behavior: 'auto' });
        window.history.replaceState(null, '', '/');
        return;
      }
      const el = document.getElementById(sectionId);
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY - 82;
        window.scrollTo({ top: Math.max(0, y), behavior: 'auto' });
        window.history.replaceState(null, '', `/#${sectionId}`);
      }
    }
  };

  const handleDropdownEnter = () => {
    if (dropdownCloseTimer.current) clearTimeout(dropdownCloseTimer.current);
    setDropdownOpen(true);
  };

  const handleDropdownLeave = () => {
    if (dropdownCloseTimer.current) clearTimeout(dropdownCloseTimer.current);
    dropdownCloseTimer.current = setTimeout(() => {
      setDropdownOpen(false);
      setActiveServiceSlug(DEFAULT_PREVIEW_SLUG);
    }, 320);
  };

  const getPriceDisplay = (service: CoreService) => {
    const item = pricingMap[service.slug];
    if (item?.startingPriceUsd && item?.startingPriceInr) {
      const inrStr =
        item.startingPriceInr >= 100000
          ? `₹${(item.startingPriceInr / 100000).toFixed(2).replace(/\.00$/, '')}L`
          : `₹${Math.round(item.startingPriceInr / 1000)}k`;
      return {
        usd: `$${item.startingPriceUsd.toLocaleString()}`,
        inr: inrStr,
      };
    }
    return {
      usd: service.defaultPriceUsd,
      inr: service.defaultPriceInr,
    };
  };

  return (
    <>
      <header className={`sapcod-header-v2 ${isScrolled ? 'scrolled' : ''}`} id="sapcodHeaderV2">
        <nav className="sapcod-navbar-v2">
          <div className="navbar-inner">
            {/* LOGO */}
            <Link
              href="/"
              className="sapcod-logo-v2"
              title="SapCod Innovation Lab - AI-Powered IT & Algorithmic Trading"
              onClick={closeMenus}
            >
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
                <Link href="/" className="sapcod-nav-link-v2" onClick={(e) => handleAnchorNav(e, null)}>
                  Home
                </Link>
              </li>
              <li className="sapcod-nav-item-v2">
                <Link href="/#about" className="sapcod-nav-link-v2" onClick={(e) => handleAnchorNav(e, 'about')}>
                  Who We Are
                </Link>
              </li>

              {/* Sleek Modern 2-Column Services Dropdown (Option 1) */}
              <li
                className={`sapcod-nav-item-v2 sapcod-dropdown-trigger ${dropdownOpen ? 'active open' : ''}`}
                onMouseEnter={handleDropdownEnter}
                onMouseLeave={handleDropdownLeave}
              >
                <div
                  className="sapcod-nav-link-v2"
                  style={{ cursor: 'pointer' }}
                  onClick={(e) => {
                    e.preventDefault();
                    setDropdownOpen(!dropdownOpen);
                  }}
                  role="button"
                  tabIndex={0}
                >
                  Services{' '}
                  <i
                    className="fas fa-chevron-down"
                    style={{ fontSize: '0.72rem', marginLeft: '5px', transition: 'transform 0.25s ease' }}
                  ></i>
                </div>

                {/* ===== MODERN 2-COLUMN DROPDOWN ===== */}
                <div
                  className={`sapcod-services-dropdown ${dropdownOpen ? 'visible active open' : ''}`}
                  onMouseEnter={handleDropdownEnter}
                  onMouseLeave={handleDropdownLeave}
                >
                  <div className="services-dropdown-inner">
                    {/* LEFT COLUMN: 6 Core Services 2-Column Grid */}
                    <div className="services-dropdown-main">
                      <div className="dropdown-section-header">
                        <span className="dropdown-section-title">What We Build</span>
                        <Link href="/#services" className="dropdown-view-all" onClick={(e) => handleAnchorNav(e, 'services')}>
                          All Services <i className="fas fa-arrow-right"></i>
                        </Link>
                      </div>

                      <div className="services-2col-grid">
                        {CORE_SERVICES.map((service) => (
                          <Link
                            key={service.slug}
                            href={service.href}
                            className={`service-card-item${activeServiceSlug === service.slug ? ' is-preview-active' : ''}`}
                            onMouseEnter={() => setActiveServiceSlug(service.slug)}
                            onFocus={() => setActiveServiceSlug(service.slug)}
                            onClick={closeMenus}
                          >
                            <div className={`service-card-icon ${service.iconClass}`}>
                              <i className={service.icon}></i>
                            </div>
                            <div className="service-card-text">
                              <div className="service-card-head">
                                <span className="service-card-name">{service.title}</span>
                                {service.badge && (
                                  <span className={`service-card-badge ${service.badgeType || 'new'}`}>
                                    {service.badge}
                                  </span>
                                )}
                              </div>
                              <p className="service-card-desc">{service.desc}</p>
                            </div>
                            <i className="fas fa-chevron-right service-card-arrow"></i>
                          </Link>
                        ))}
                      </div>
                    </div>

                    {/* RIGHT COLUMN: Dynamic Service Highlight Preview */}
                    <div className="services-dropdown-side">
                      <div key={activeService.slug} className="side-preview-body">
                        <div className="side-card-badge">
                          <span className="pulsing-dot"></span> {activeService.previewBadge}
                        </div>
                        <h4 className="side-card-title">{activeService.previewTitle}</h4>
                        <p className="side-card-desc">{activeService.previewDesc}</p>

                        <ul className="side-card-perks">
                          {activeService.highlights.map((item) => (
                            <li key={item}>
                              <i className="fas fa-check-circle"></i> {item}
                            </li>
                          ))}
                        </ul>

                        <Link
                          href={activeService.href}
                          onClick={closeMenus}
                          className="side-preview-link"
                        >
                          <span>
                            <i className={activeService.icon} style={{ marginRight: '6px' }}></i>
                            {activeService.ctaLabel}
                          </span>
                          <i className="fas fa-arrow-right"></i>
                        </Link>
                      </div>

                      <div className="side-card-actions">
                        <button
                          type="button"
                          className="side-action-primary"
                          onClick={() => {
                            closeMenus();
                            if (onOpenAppointment) onOpenAppointment();
                          }}
                        >
                          <i className="fas fa-calendar-check"></i> Book 15-Min Call
                        </button>

                        <button
                          type="button"
                          className="side-action-secondary"
                          onClick={() => {
                            closeMenus();
                            if (onOpenQuote) onOpenQuote();
                            else {
                              const el = document.getElementById('quote');
                              if (el) el.scrollIntoView({ behavior: 'auto' });
                            }
                          }}
                        >
                          <i className="fas fa-file-invoice-dollar"></i> Get Quick Quote
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* BOTTOM FOOTER BAR */}
                  <div className="services-dropdown-footer">
                    <div className="dropdown-trust-item">
                      <i className="fas fa-shield-halved"></i> 99.9% Production SLA
                    </div>
                    <div className="dropdown-trust-item" title="Flexible timelines tailored to project scope, with fast-track urgent delivery on priority">
                      <i className="fas fa-bolt"></i> Flexible Delivery &bull; Fast-Track Available
                    </div>
                    <div className="dropdown-trust-item">
                      <i className="fas fa-lock"></i> Zero Data Retention Private VPC
                    </div>
                    <Link href="/portal/login" className="dropdown-portal-link" onClick={closeMenus}>
                      Login <i className="fas fa-arrow-right"></i>
                    </Link>
                  </div>
                </div>
              </li>

              <li className="sapcod-nav-item-v2">
                <Link
                  href="/blog"
                  className="sapcod-nav-link-v2"
                  onClick={closeMenus}
                  style={{
                    color: pathname?.startsWith('/blog') ? '#0B5D6B' : undefined,
                    background: pathname?.startsWith('/blog') ? '#E6F7FA' : undefined,
                  }}
                >
                  Blog
                </Link>
              </li>

              <li className="sapcod-nav-item-v2">
                <Link href="/#contact" className="sapcod-nav-link-v2" onClick={(e) => handleAnchorNav(e, 'contact')}>
                  Connect
                </Link>
              </li>

              {/* Mobile Drawer Theme Switcher */}
              <li
                className="sapcod-nav-item-v2 mobile-theme-row"
                style={{
                  padding: '16px 20px',
                  borderTop: '1px solid var(--divider-color, rgba(0, 102, 255, 0.1))',
                }}
              >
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

              {/* Login Button */}
              <Link href="/portal/login" className="nav-client-btn" title="Login">
                Login
              </Link>

              {/* Schedule Appointment Trigger */}
              <button
                type="button"
                className="nav-book-btn"
                style={{
                  background: '#ECFDF5',
                  border: '1px solid #A7F3D0',
                  color: '#059669',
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
                Book Call
              </button>

              {/* Get Quote CTA */}
              <button
                type="button"
                className="nav-cta-btn-v2"
                onClick={() => {
                  if (onOpenQuote) onOpenQuote();
                  else {
                    const el = document.getElementById('quote-form') || document.getElementById('quote');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
              >
                Get Quote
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

      {/* Backdrop for Desktop Dropdown */}
      <div
        className={`mega-overlay-v2 ${dropdownOpen ? 'active' : ''}`}
        id="sapcodDropdownOverlay"
        onClick={() => setDropdownOpen(false)}
      ></div>

      {/* Ultra-Premium Touch-Optimized Mobile Drawer */}
      <div
        className={`sapcod-mobile-overlay ${mobileMenuOpen ? 'open' : ''}`}
        onClick={closeMenus}
      ></div>

      <div className={`sapcod-mobile-drawer ${mobileMenuOpen ? 'open' : ''}`}>
        {/* Mobile Drawer Header */}
        <div className="mobile-drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img src="/assets/sapcod_logo.png" alt="SapCod" style={{ height: '26px', width: 'auto' }} />
          </div>
          <button
            type="button"
            className="mobile-drawer-close"
            onClick={closeMenus}
            aria-label="Close navigation"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        {/* Mobile Drawer Body */}
        <div className="mobile-drawer-body">
          <div className="mobile-nav-group">
            <Link href="/" className="mobile-nav-link" onClick={(e) => handleAnchorNav(e, null)}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <i className="fas fa-house"></i> Home
              </span>
              <i className="fas fa-chevron-right" style={{ fontSize: '0.72rem', opacity: 0.4 }}></i>
            </Link>

            <Link href="/#about" className="mobile-nav-link" onClick={(e) => handleAnchorNav(e, 'about')}>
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
                  <i className="fas fa-layer-group" style={{ color: '#0B5D6B' }}></i>
                  Services &amp; Capabilities
                </span>
                <i className="fas fa-chevron-down chevron"></i>
              </button>

              {mobileServicesOpen && (
                <div className="mobile-services-list">
                  {/* View All Header Link */}
                  <Link
                    href="/#services"
                    className="mobile-service-card"
                    style={{
                      background: '#E6F7FA',
                      borderColor: '#45C4D6',
                      padding: '10px 12px',
                    }}
                    onClick={(e) => handleAnchorNav(e, 'services')}
                  >
                    <div className="mobile-service-icon blue" style={{ width: '32px', height: '32px' }}>
                      <i className="fas fa-arrow-right"></i>
                    </div>
                    <div className="mobile-service-info">
                      <div className="mobile-service-name" style={{ color: '#0B5D6B' }}>
                        All Enterprise Capabilities &rarr;
                      </div>
                      <div className="mobile-service-meta">
                        <span>Browse complete enterprise capabilities</span>
                      </div>
                    </div>
                  </Link>

                  {CORE_SERVICES.map((service) => (
                    <Link
                      key={service.slug}
                      href={service.href}
                      className="mobile-service-card"
                      onClick={closeMenus}
                    >
                      <div className={`mobile-service-icon ${service.iconClass}`}>
                        <i className={service.icon}></i>
                      </div>
                      <div className="mobile-service-info">
                        <div className="mobile-service-name">
                          {service.title}
                          {service.badge && (
                            <span
                              style={{
                                marginLeft: '8px',
                                fontSize: '0.66rem',
                                padding: '2px 6px',
                                borderRadius: '4px',
                                background: '#E6F7FA',
                                color: '#0B5D6B',
                                fontWeight: 700,
                              }}
                            >
                              {service.badge}
                            </span>
                          )}
                        </div>
                        <div className="mobile-service-meta">
                          <span>{service.desc}</span>
                        </div>
                      </div>
                      <i
                        className="fas fa-chevron-right"
                        style={{ fontSize: '0.72rem', color: '#64748b', opacity: 0.6 }}
                      ></i>
                    </Link>
                  ))}

                  {/* Mobile Advisory Quick Card */}
                  <div
                    style={{
                      margin: '10px 4px 6px',
                      padding: '12px 14px',
                      borderRadius: '10px',
                      background: '#F4FAFB',
                      border: '1px solid #E2ECEF',
                    }}
                  >
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#059669', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#059669' }}></span>
                      Talk to Principal Engineer
                    </div>
                    <p style={{ fontSize: '0.74rem', color: 'var(--text-muted, #475569)', margin: '0 0 10px 0', lineHeight: 1.4 }}>
                      1-on-1 technical review, flexible scope &amp; fast-track delivery.
                    </p>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => {
                          closeMenus();
                          if (onOpenAppointment) onOpenAppointment();
                        }}
                        style={{
                          flex: 1,
                          padding: '6px 10px',
                          borderRadius: '6px',
                          background: '#0B5D6B',
                          color: '#fff',
                          border: 'none',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Book Call
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          closeMenus();
                          if (onOpenQuote) onOpenQuote();
                          else {
                            const el = document.getElementById('quote');
                            if (el) el.scrollIntoView({ behavior: 'auto' });
                          }
                        }}
                        style={{
                          flex: 1,
                          padding: '6px 10px',
                          borderRadius: '6px',
                          background: 'rgba(255, 255, 255, 0.08)',
                          color: 'var(--text-main, #0f172a)',
                          border: '1px solid rgba(0, 0, 0, 0.1)',
                          fontSize: '0.74rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        Quick Quote
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Link href="/blog" className="mobile-nav-link" onClick={closeMenus}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <i className="fas fa-newspaper" style={{ color: '#0B5D6B' }}></i> Blog
              </span>
              <i className="fas fa-chevron-right" style={{ fontSize: '0.72rem', opacity: 0.4 }}></i>
            </Link>

            <Link href="/#contact" className="mobile-nav-link" onClick={(e) => handleAnchorNav(e, 'contact')}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <i className="fas fa-envelope"></i> Connect
              </span>
              <i className="fas fa-chevron-right" style={{ fontSize: '0.72rem', opacity: 0.4 }}></i>
            </Link>

            {/* Mobile Drawer Theme Switcher Row */}
            <div
              style={{
                marginTop: '12px',
                padding: '14px 16px',
                borderRadius: '12px',
                background: '#F4FAFB',
                border: '1px solid #E2ECEF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.86rem', fontWeight: 600 }}>
                <i className={theme === 'dark' ? 'fas fa-moon' : 'fas fa-sun'} style={{ color: theme === 'dark' ? '#45C4D6' : '#0B5D6B' }}></i>
                <span>Appearance</span>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                style={{
                  background: theme === 'dark' ? 'rgba(69, 196, 214, 0.14)' : '#E6F7FA',
                  border: '1px solid #45C4D6',
                  color: theme === 'dark' ? '#45C4D6' : '#0B5D6B',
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
                {theme === 'dark' ? '🌙 Dark' : '☀️ Light'}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Drawer Footer Actions */}
        <div className="mobile-drawer-footer">
          <button
            type="button"
            className="mobile-cta-btn-primary"
            onClick={() => {
              closeMenus();
              if (onOpenAppointment) onOpenAppointment();
            }}
          >
            Book Call
          </button>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <button
              type="button"
              className="mobile-cta-btn-secondary"
              onClick={() => {
                closeMenus();
                if (onOpenQuote) onOpenQuote();
                else {
                  const el = document.getElementById('quote-form') || document.getElementById('quote');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }
              }}
            >
              Get Quote
            </button>

            <Link
              href="/portal/login"
              className="mobile-cta-btn-secondary"
              onClick={closeMenus}
              style={{
                textDecoration: 'none',
                color: '#0B5D6B',
                background: '#E6F7FA',
                borderColor: '#45C4D6',
              }}
            >
              Login
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
