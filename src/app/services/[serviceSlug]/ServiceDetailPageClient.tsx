'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AppointmentModal from '@/components/AppointmentModal';
import RemotionPlayerCard from '@/components/remotion/RemotionPlayerCard';
import { SaaSEdgeComposition } from '@/components/remotion/SaaSEdgeComposition';
import { EnterpriseCoreComposition } from '@/components/remotion/EnterpriseCoreComposition';
import { AiAgentsComposition } from '@/components/remotion/AiAgentsComposition';
import { AlgoTradingComposition } from '@/components/remotion/AlgoTradingComposition';
import { WorkflowAutomationComposition } from '@/components/remotion/WorkflowAutomationComposition';
import { GeoGrowthComposition } from '@/components/remotion/GeoGrowthComposition';
import { ServiceCategoryDef, SUPPORTED_LOCATIONS } from '@/lib/seo-data';
import { DEFAULT_SERVICE_PRICING, ServicePriceItem } from '@/lib/pricing-data';
import {
  TrendUpIcon,
  SecurityShieldIcon,
  RetinaScanIcon,
  DecentralizationIcon,
  WalletIcon,
  GrowthPlantIcon,
} from '@/components/AttachedIcons';

// Map service slug to the respective Remotion composition
const REMOTION_COMPONENTS: Record<string, React.ComponentType<{ frame: number; theme: 'dark' | 'light' }>> = {
  'web-saas-development': SaaSEdgeComposition,
  'custom-core-software': EnterpriseCoreComposition,
  'ai-integration-agents': AiAgentsComposition,
  'auto-trading-strategy': AlgoTradingComposition,
  'workflow-automation': WorkflowAutomationComposition,
  'digital-marketing-branding': GeoGrowthComposition,
};

interface ServiceDetailPageClientProps {
  service: ServiceCategoryDef;
}

export default function ServiceDetailPageClient({ service }: ServiceDetailPageClientProps) {
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'capabilities' | 'blueprint' | 'roadmap'>('capabilities');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [pricing, setPricing] = useState<ServicePriceItem>(
    DEFAULT_SERVICE_PRICING[service.slug] || DEFAULT_SERVICE_PRICING['web-saas-development']
  );

  useEffect(() => {
    fetch(`/api/pricing?serviceSlug=${service.slug}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.pricing) {
          setPricing(data.pricing);
        }
      })
      .catch(() => {});
  }, [service.slug]);

  const ActiveRemotionComp = REMOTION_COMPONENTS[service.slug] || SaaSEdgeComposition;

  // Custom comprehensive technical FAQs per service (7 clear, user-friendly FAQs each)
  const serviceFaqs: Record<string, Array<{ q: string; a: string }>> = {
    'web-saas-development': [
      {
        q: 'What frontend and backend architecture do you deploy for SaaS MVPs?',
        a: 'We build using Next.js 15 App Router, TypeScript, React 19, Prisma ORM, and PostgreSQL. Everything is designed with clean, modular architecture, fast global CDN caching, secure authentication (Auth.js / Supabase), and instant payment processing via Stripe or Razorpay.',
      },
      {
        q: 'Is the pricing and delivery timeline flexible or fixed?',
        a: 'Our pricing and timelines are 100% flexible. The figures shown on this page are baseline estimates for a standard MVP. Because every startup and business has unique feature needs, user volumes, and third-party tools, we customize the scope and budget to match your exact goals. You only pay for what your business actually needs.',
      },
      {
        q: 'Can you deliver on an urgent basis if we have an immediate launch deadline?',
        a: 'Yes! Urgent fast-track delivery is available upon request. If you have an upcoming investor presentation, demo day, or pressing market opportunity, we can assign a dedicated rapid-development sprint team to deliver a production-ready MVP in as little as 10 to 14 business days, without cutting corners on code quality or security.',
      },
      {
        q: 'How fast does a standard full-featured micro-SaaS MVP go live?',
        a: 'A standard comprehensive MVP typically launches in 3 to 5 weeks. This includes user onboarding, subscription billing tiers, customer account management, administrative dashboards, automated transactional emails, and production deployment on your chosen cloud.',
      },
      {
        q: 'Who owns the source code and intellectual property after completion?',
        a: 'You own 100% of everything. Upon milestone sign-off, all source code, database architectures, UI design files, and deployment scripts are transferred directly to your organization. We sign a strict mutual Non-Disclosure Agreement (NDA) before starting any work.',
      },
      {
        q: 'Do you guarantee fast load speeds and top Google Core Web Vitals?',
        a: 'Yes. Every public page is strictly engineered for near-perfect 95-100 Google Lighthouse scores across Performance, Accessibility, Best Practices, and SEO through server components, image optimization, and zero layout shift.',
      },
      {
        q: 'What post-launch support and warranty do you provide?',
        a: 'Every web and SaaS project includes a 30 to 60-day complimentary post-launch warranty. During this period, our engineering team monitors production stability, fixes any unforeseen bugs immediately, and assists your team with smooth technical handover.',
      },
    ],
    'custom-core-software': [
      {
        q: 'What kind of custom core software and enterprise systems do you build?',
        a: 'We engineer tailor-made enterprise ERP and CRM systems, high-speed calculation and transaction engines, inventory trackers, and central operational software built specifically around your company’s unique business logic.',
      },
      {
        q: 'Are the enterprise software pricing and delivery timelines flexible?',
        a: 'Yes, completely flexible. Enterprise systems vary significantly based on data volume, regulatory compliance, and departmental workflows. We work on milestone-based architecture so you can launch core operational modules first and scale features gradually to optimize your capital.',
      },
      {
        q: 'Can you deliver critical software modules on an urgent priority timeline?',
        a: 'Yes, expedited fast-track sprints are available. If you are facing an urgent system replacement deadline, contract renewal cut-off, or regulatory compliance timeline, we deploy dedicated senior engineering pods to fast-track your core modules first.',
      },
      {
        q: 'How do you handle legacy migration without data loss or downtime?',
        a: 'We implement real-time dual-sync data pipelines. Your legacy database (Oracle, SQL Server, MySQL, or PHP monoliths) stays fully live while the new modern microservices sync in parallel. Once 100% data parity and stability are verified, we execute a seamless zero-downtime cutover.',
      },
      {
        q: 'Can you integrate our custom software with Tally, SAP, and banking gateways?',
        a: 'Absolutely. We specialize in custom middleware and secure API connectors interfacing with Tally XML/ODBC, SAP RFC/BAPI, Salesforce, Zoho, and direct banking payout APIs (ICICI, HDFC, Stripe Treasury, RazorpayX).',
      },
      {
        q: 'Who owns the custom software code and system architecture?',
        a: 'You own 100% of the proprietary source code, database schemas, and architectural blueprints with complete IP protection and zero recurring proprietary software licensing fees.',
      },
      {
        q: 'What uptime SLAs and post-launch maintenance guarantees do you offer?',
        a: 'We architect systems for 99.9% uptime with automated server health monitoring. All projects include complimentary post-launch bug warranty followed by optional ongoing maintenance contracts with guaranteed emergency response times.',
      },
    ],
    'ai-integration-agents': [
      {
        q: 'What can your applied AI agents and multi-agent workflows do for our business?',
        a: 'Our AI agents automate end-to-end tasks: 24/7 intelligent customer support, automated lead qualification over natural voice calls, intelligent document reading (invoices, receipts, contracts), and autonomous research workflows that save hundreds of manual hours every week.',
      },
      {
        q: 'Is AI implementation pricing and turnaround time flexible?',
        a: 'Yes, 100% flexible. Whether you need a focused AI customer support assistant or an advanced autonomous agent network, we design the solution around your specific workflow and budget. You can start small and expand as you observe tangible ROI.',
      },
      {
        q: 'Can you deploy an urgent AI bot or agent for a pressing business bottleneck?',
        a: 'Yes, urgent fast-track implementation is available. If you are experiencing a sudden spike in customer inquiries, call volumes, or manual document backlogs, we can deploy a prioritized, production-ready AI solution within days to immediately relieve your team.',
      },
      {
        q: 'How do you ensure our private company data is never leaked or used for AI training?',
        a: 'We enforce strict zero-data-retention private connections and self-hosted vector databases inside your private cloud. Your confidential documents, client chats, and proprietary data are never stored externally or used for third-party AI model training.',
      },
      {
        q: 'How natural and fast are your conversational AI voice calling bots?',
        a: 'Our conversational voice agents respond in less than 500 milliseconds—just like a natural human conversation. They handle pauses, interruptions, accent variations, and polite scheduling seamlessly.',
      },
      {
        q: 'What happens if an AI agent generates inaccurate information (hallucination)?',
        a: 'We implement strict deterministic guardrails. If the AI is unsure or information is not present in your verified company knowledge base, it politely asks clarifying questions or seamlessly escalates the inquiry to a human teammate.',
      },
      {
        q: 'Who owns the custom prompts, knowledge vectors, and system code?',
        a: 'You maintain 100% ownership. All custom agent logic, vector embeddings, fine-tuned configurations, and application source code are handed over directly to your team with complete documentation.',
      },
    ],
    'auto-trading-strategy': [
      {
        q: 'Which broker APIs and trading platforms are supported?',
        a: 'We connect directly to Indian brokers (Zerodha Kite Connect, Angel One SmartAPI, Fyers, Dhan, Upstox) as well as global and crypto platforms (Interactive Brokers, Binance, Bybit, MT5) via low-latency WebSockets and REST bridges.',
      },
      {
        q: 'Is algorithmic trading development pricing and timeline flexible?',
        a: 'Yes, 100% flexible. The investment depends directly on your strategy complexity, number of entry/exit conditions, indicators, and broker bridges required. Simple single-condition strategies cost less and ship faster, while multi-leg option strategies are planned modularly.',
      },
      {
        q: 'Can you code and deploy our strategy on an urgent priority timeline?',
        a: 'Yes, urgent fast-track delivery is available. For time-sensitive market strategies or upcoming market events, we can prioritize your algorithm and deliver a tested broker execution bridge in as little as 3 to 5 business days.',
      },
      {
        q: 'How does the Risk Guardian Kill-Switch protect trading capital?',
        a: 'The Risk Guardian monitors your real-time account equity continuously. If maximum daily loss, slippage limits, or consecutive loss thresholds are breached, it instantly cancels pending orders, closes open positions, and locks the system against further trading to protect capital.',
      },
      {
        q: 'Can you automate alerts from TradingView PineScript or Amibroker AFL?',
        a: 'Yes! We convert TradingView webhooks and AFL formulas into asynchronous execution servers that execute orders with sub-80ms broker round-trip latency, handling position sizing, token generation, and multi-broker routing.',
      },
      {
        q: 'Can I copy-trade across multiple investor accounts simultaneously?',
        a: 'Yes. Our master-child copy trading engine mirrors orders from one master account across dozens or hundreds of child accounts in parallel with proportional lot sizing and sub-second execution.',
      },
      {
        q: 'Who owns the trading logic and algorithmic IP?',
        a: '100% Confidential & 100% Yours. We sign a legally binding Non-Disclosure Agreement (NDA) before you share any trading rules. We never share, reuse, or trade with your proprietary intellectual property.',
      },
    ],
    'workflow-automation': [
      {
        q: 'How does business workflow automation help our company save time and money?',
        a: 'By eliminating repetitive manual work. We automate lead capture, instant auto-responses, invoice generation, customer onboarding, and data entry between your tools so your team can focus on high-value growth without hiring additional administrative headcount.',
      },
      {
        q: 'Is the automation pricing and timeline flexible?',
        a: 'Yes, completely flexible. You can start by automating one painful bottleneck (like lead routing or invoicing) and gradually expand. Pricing adapts directly to the number of tools and workflows connected, ensuring high return on investment.',
      },
      {
        q: 'Can you solve an urgent workflow problem on short notice?',
        a: 'Yes, urgent priority delivery is available. If you have a pressing operational challenge—such as launching an urgent marketing campaign or fixing broken spreadsheet handoffs—we can build and activate the automated pipeline within 48 to 72 hours.',
      },
      {
        q: 'Do we have to pay expensive monthly software subscriptions like Zapier?',
        a: 'No! We deploy self-hosted enterprise automation engines (such as n8n) on your own private cloud or server. This eliminates recurring per-task subscription fees, saving you thousands of dollars annually as your transaction volume grows.',
      },
      {
        q: 'What happens if a tool goes offline or an API connection fails?',
        a: 'All automated workflows are built with automatic retry mechanisms and error alerts. If a connection drops, the system pauses, retries automatically, and alerts your team via Slack, WhatsApp, or email with zero lost customer leads or orphaned transactions.',
      },
      {
        q: 'Which applications and software can you connect together?',
        a: 'Virtually any tool with an API or webhook: CRMs (HubSpot, Salesforce, Zoho), accounting (Tally, QuickBooks, Stripe), messaging (WhatsApp, Slack, Gmail), project management (Trello, Notion, ClickUp), and custom databases.',
      },
      {
        q: 'What training and documentation do you provide for our staff?',
        a: 'Every automation project includes easy-to-follow video tutorials, operational step-by-step guides, and live handover training so your internal team can confidently manage and monitor workflows.',
      },
    ],
    'digital-marketing-branding': [
      {
        q: 'What is Generative Engine Optimization (GEO) and why is it essential?',
        a: 'GEO optimizes your brand authority for AI answer engines (ChatGPT, Perplexity, Gemini, Claude). Rather than just Google blue links, GEO ensures AI models actively cite and recommend your business as the definitive authority in your industry.',
      },
      {
        q: 'Are marketing packages and timelines flexible based on our budget?',
        a: 'Yes, 100% flexible. We customize our growth and branding sprints to match your current company stage, whether you need a high-impact brand launch, an SEO sprint, or an ongoing monthly growth campaign.',
      },
      {
        q: 'Can you prepare urgent branding or a marketing launch for an upcoming event?',
        a: 'Yes, urgent fast-track sprints are available. If you have an upcoming product launch, investor presentation, or exhibition, our creative team can produce your brand assets, presentation decks, and landing pages on an expedited schedule.',
      },
      {
        q: 'How do you measure marketing results and return on investment (ROI)?',
        a: 'We provide transparent monthly dashboards showing real metrics: verified AI search citations, organic ranking gains, website visitors, qualified inquiries, and return on ad spend (ROAS) across targeted performance campaigns.',
      },
      {
        q: 'What deliverables are included in your brand identity packages?',
        a: 'You receive complete vector logos (SVG/PNG/PDF), responsive color palettes, typography guidelines, social media kit, business stationery templates, and digital design tokens ready for development.',
      },
      {
        q: 'How does technical SEO improve our Google rankings?',
        a: 'We eliminate technical bottlenecks by optimizing page load speeds, implementing structured schema markup (JSON-LD), fixing broken links, and creating search-friendly location pages that Google loves to index.',
      },
      {
        q: 'Who owns the marketing assets, content, and ad account setups?',
        a: 'You own 100% of all creative assets, domains, accounts, and designs. Everything is set up directly under your company’s accounts with full administrative ownership handed over to you.',
      },
    ],
  };

  const faqs = serviceFaqs[service.slug] || serviceFaqs['web-saas-development'];

  return (
    <>
      <Header
        onOpenAppointment={() => setAppointmentModalOpen(true)}
        onOpenQuote={() => {
          const el = document.getElementById('pricing-tier-section');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      <main style={{ minHeight: '80vh', paddingTop: '90px' }}>
        {/* ================================================================= */}
        {/* HERO SECTION: High-Impact Split Layout with Live Remotion Graphic */}
        {/* ================================================================= */}
        <section className="sp-hero-section">
          {/* Subtle Ambient Glows */}
          <div
            style={{
              position: 'absolute',
              top: '-100px',
              left: '10%',
              width: '500px',
              height: '500px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(0, 102, 255, 0.14), transparent 70%)',
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: '-50px',
              right: '10%',
              width: '500px',
              height: '500px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(16, 185, 129, 0.12), transparent 70%)',
              pointerEvents: 'none',
            }}
          />

          <div className="container" style={{ position: 'relative', zIndex: 2 }}>
            {/* Breadcrumb Navigation */}
            <div className="sp-text-muted" style={{ marginBottom: '22px', fontSize: '0.85rem' }}>
              <Link href="/" style={{ color: '#0B5D6B', textDecoration: 'none', fontWeight: 600 }}>
                Home
              </Link>{' '}
              <span style={{ margin: '0 8px', opacity: 0.5 }}>/</span>{' '}
              <Link href="/#services" style={{ color: '#0B5D6B', textDecoration: 'none', fontWeight: 600 }}>
                Services
              </Link>{' '}
              <span style={{ margin: '0 8px', opacity: 0.5 }}>/</span>{' '}
              <span className="sp-heading" style={{ fontWeight: 700 }}>{service.title}</span>
            </div>

            {/* Two-Column Split Layout */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
                gap: '40px',
                alignItems: 'center',
              }}
            >
              {/* Left Column: Technical Overview & CTAs */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '18px' }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      background: '#E6F7FA',
                      border: '1px solid #45C4D6',
                      color: '#0B5D6B',
                      padding: '6px 16px',
                      borderRadius: '20px',
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '0.8px',
                    }}
                  >
                    <span>{service.badge}</span>
                  </span>

                  {/* Live Admin Basic Pricing Tag */}
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: '#ECFDF5',
                      border: '1px solid #A7F3D0',
                      color: '#059669',
                      padding: '6px 14px',
                      borderRadius: '20px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                    }}
                  >
                    <i className="fas fa-tag"></i> Basic Tier: ${pricing.startingPriceUsd?.toLocaleString()} / ₹{pricing.startingPriceInr?.toLocaleString()}
                  </span>
                </div>

                <h1 className="sp-h1">
                  {service.title}
                </h1>

                <p className="sp-p-lead">
                  {service.overview}
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', marginBottom: '32px' }}>
                  <button
                    type="button"
                    className="btn-tech-primary"
                    onClick={() => setAppointmentModalOpen(true)}
                    style={{
                      background: '#0B5D6B',
                      color: '#fff',
                      border: 'none',
                      padding: '14px 28px',
                      borderRadius: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '10px',
                      boxShadow: '0 8px 24px rgba(11, 93, 107, 0.25)',
                      fontSize: '0.94rem',
                    }}
                  >
                    <i className="fas fa-calendar-check"></i> Book Technical Strategy Call
                  </button>

                  <a
                    href="#pricing-tier-section"
                    className="btn-tech-outline"
                    style={{
                      border: '1.5px solid #E2ECEF',
                      color: '#0B5D6B',
                      background: '#FFFFFF',
                      padding: '14px 24px',
                      borderRadius: '12px',
                      fontWeight: 700,
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '0.94rem',
                    }}
                  >
                    <i className="fas fa-layer-group"></i> Architecture Scope &amp; Pricing
                  </a>
                </div>

                {/* Key Metrics Bento Row */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: '12px',
                    paddingTop: '20px',
                    borderTop: '1px solid #E2ECEF',
                  }}
                >
                  {service.metrics.map((m, idx) => (
                    <div
                      key={idx}
                      className="sp-metric-card"
                      style={{ textAlign: 'center', padding: '14px 10px' }}
                    >
                      <div style={{ fontSize: '1.7rem', fontWeight: 900, color: '#0B5D6B', lineHeight: 1.1 }}>
                        {m.value}
                      </div>
                      <div className="sp-text-muted" style={{ fontSize: '0.72rem', textTransform: 'uppercase', fontWeight: 700, marginTop: '4px' }}>
                        {m.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: Live Remotion Visual Simulation */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div
                  style={{
                    width: '100%',
                    maxWidth: '540px',
                    position: 'relative',
                  }}
                >
                  {/* Top Workstation Indicator Badge */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 16px',
                      background: '#F4FAFB',
                      borderRadius: '14px 14px 0 0',
                      border: '1px solid #E2ECEF',
                      borderBottom: 'none',
                      fontSize: '0.74rem',
                      fontFamily: 'monospace',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#0B5D6B', fontWeight: 800 }}>
                      <span className="live-beacon blue" style={{ width: '8px', height: '8px' }}></span>
                      <span>// LIVE ARCHITECTURE ENGINE</span>
                    </div>
                    <span style={{ color: '#059669', fontWeight: 700 }}>60 FPS • Real-Time</span>
                  </div>

                  {/* Remotion Player Card */}
                  <RemotionPlayerCard
                    component={ActiveRemotionComp}
                    durationInFrames={480}
                    compositionWidth={560}
                    compositionHeight={440}
                    fps={60}
                    style={{
                      borderRadius: '0 0 18px 18px',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* INTERACTIVE ARCHITECTURE & CAPABILITIES SECTION (Tabbed Deep-Dive) */}
        {/* ================================================================= */}
        <section id="service-subservices" className="sp-subservices-section">
          <div className="container">
            <div style={{ textAlign: 'center', maxWidth: '780px', margin: '0 auto 40px' }}>
              <span
                style={{
                  display: 'inline-block',
                  color: '#059669',
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  marginBottom: '8px',
                }}
              >
                Comprehensive Technical Specifications
              </span>
              <h2 className="sp-heading" style={{ fontSize: '2.4rem', margin: '0 0 12px' }}>
                Engineering Blueprint for <span className="text-gradient">{service.title}</span>
              </h2>
              <p className="sp-text-muted" style={{ fontSize: '1.02rem', margin: 0 }}>
                Explore specialized sub-capabilities, production architectural stacks, and enterprise delivery milestones.
              </p>

              {/* Segmented Tab Controls */}
              <div
                style={{
                  display: 'inline-flex',
                  background: '#FFFFFF',
                  padding: '5px',
                  borderRadius: '30px',
                  border: '1px solid #E2ECEF',
                  marginTop: '28px',
                  gap: '6px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setActiveTab('capabilities')}
                  style={{
                    padding: '8px 20px',
                    borderRadius: '24px',
                    border: activeTab === 'capabilities' ? '1px solid #45C4D6' : '1px solid transparent',
                    background: activeTab === 'capabilities' ? '#E6F7FA' : 'transparent',
                    color: activeTab === 'capabilities' ? '#0B5D6B' : 'var(--text-primary)',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <i className="fas fa-cubes" style={{ marginRight: '6px' }}></i> Sub-Services ({service.subServices.length})
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('blueprint')}
                  style={{
                    padding: '8px 20px',
                    borderRadius: '24px',
                    border: activeTab === 'blueprint' ? '1px solid #45C4D6' : '1px solid transparent',
                    background: activeTab === 'blueprint' ? '#E6F7FA' : 'transparent',
                    color: activeTab === 'blueprint' ? '#0B5D6B' : 'var(--text-primary)',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <i className="fas fa-microchip" style={{ marginRight: '6px' }}></i> Architecture Blueprint
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('roadmap')}
                  style={{
                    padding: '8px 20px',
                    borderRadius: '24px',
                    border: activeTab === 'roadmap' ? '1px solid #45C4D6' : '1px solid transparent',
                    background: activeTab === 'roadmap' ? '#E6F7FA' : 'transparent',
                    color: activeTab === 'roadmap' ? '#0B5D6B' : 'var(--text-primary)',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <i className="fas fa-timeline" style={{ marginRight: '6px' }}></i> Delivery Lifecycle
                </button>
              </div>
            </div>

            {/* Tab 1: Sub-Services Cards */}
            {activeTab === 'capabilities' && (
              <div className="sp-balanced-grid-4">
                {service.subServices.map((sub, idx) => (
                  <div key={idx} className="sp-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <div
                        style={{
                          width: '52px',
                          height: '52px',
                          borderRadius: '14px',
                          background: '#E6F7FA',
                          color: '#0B5D6B',
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: '1.4rem',
                          marginBottom: '20px',
                        }}
                      >
                        <i className={sub.icon}></i>
                      </div>
                      <h3 className="sp-heading" style={{ fontSize: '1.25rem', margin: '0 0 10px', fontWeight: 800 }}>
                        {sub.title}
                      </h3>
                      <p className="sp-text-muted" style={{ fontSize: '0.92rem', lineHeight: 1.6, margin: 0 }}>
                        {sub.desc}
                      </p>
                    </div>

                    <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid #E2ECEF', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.74rem', color: '#059669', fontWeight: 700 }}>
                        ✓ Production Verified
                      </span>
                      <button
                        type="button"
                        onClick={() => setAppointmentModalOpen(true)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#0B5D6B',
                          fontWeight: 700,
                          fontSize: '0.8rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: 0,
                        }}
                      >
                        Inquire <i className="fas fa-arrow-right" style={{ fontSize: '0.72rem' }}></i>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Tab 2: Architecture Blueprint */}
            {activeTab === 'blueprint' && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: '24px',
                }}
              >
                {/* Tech Stack Matrix */}
                <div className="sp-card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
                    <i className="fas fa-layer-group" style={{ color: '#0B5D6B', fontSize: '1.3rem' }}></i>
                    <h3 className="sp-heading" style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
                      Core Technology Stack
                    </h3>
                  </div>
                  <p className="sp-text-muted" style={{ fontSize: '0.88rem', marginBottom: '20px', lineHeight: 1.5 }}>
                    Production-grade frameworks and infrastructure components deployed for zero downtime and effortless horizontal scaling.
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {service.techStack.map((tech) => (
                      <span
                        key={tech}
                        style={{
                          padding: '6px 14px',
                          borderRadius: '8px',
                          background: '#E6F7FA',
                          border: '1px solid #45C4D6',
                          color: '#0B5D6B',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                        }}
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Key Architectural Pillars */}
                <div className="sp-card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
                    <i className="fas fa-shield-halved" style={{ color: '#059669', fontSize: '1.3rem' }}></i>
                    <h3 className="sp-heading" style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
                      Security &amp; Concurrency Guarantees
                    </h3>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {service.features.map((feat, idx) => (
                      <div key={idx} style={{ display: 'flex', gap: '10px' }}>
                        <i className="fas fa-check-circle" style={{ color: '#059669', marginTop: '4px', fontSize: '0.9rem' }}></i>
                        <div>
                          <strong className="sp-heading" style={{ fontSize: '0.92rem', display: 'block' }}>{feat.title}</strong>
                          <span className="sp-text-muted" style={{ fontSize: '0.84rem', lineHeight: 1.4 }}>{feat.desc}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: Delivery Roadmap */}
            {activeTab === 'roadmap' && (
              <div className="sp-balanced-grid-4">
                {[
                  { step: '01', title: 'Architecture Scoping', duration: 'Days 1 - 3', desc: 'Requirements analysis, schema definition, API contract mapping, and security threat modeling.' },
                  { step: '02', title: 'Sprint 1: Core Build', duration: 'Days 4 - 14', desc: 'Engine logic implementation, database indexing, worker queues, and frontend scaffolding.' },
                  { step: '03', title: 'Sprint 2: Hardening', duration: 'Days 15 - 24', desc: 'Stress testing, load simulation, failover verification, pen-testing, and compliance checks.' },
                  { step: '04', title: 'Production Go-Live', duration: 'Day 25+', desc: 'Zero-downtime deployment, DNS migration, telemetry dashboard handover, and 24/7 SLA monitoring.' },
                ].map((phase, idx) => (
                  <div key={idx} className="sp-card" style={{ position: 'relative' }}>
                    <div style={{ fontSize: '2.4rem', fontWeight: 900, color: '#E2ECEF', lineHeight: 1, marginBottom: '8px' }}>
                      {phase.step}
                    </div>
                    <span style={{ fontSize: '0.72rem', color: '#0B5D6B', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                      {phase.duration}
                    </span>
                    <h4 className="sp-heading" style={{ fontSize: '1.1rem', margin: '8px 0', fontWeight: 800 }}>
                      {phase.title}
                    </h4>
                    <p className="sp-text-muted" style={{ fontSize: '0.86rem', lineHeight: 1.5, margin: 0 }}>
                      {phase.desc}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ================================================================= */}
        {/* DEDICATED ADMIN-MANAGED PRICING TIER SECTION                      */}
        {/* ================================================================= */}
        <section id="pricing-tier-section" className="sp-pricing-section">
          <div className="container">
            <div style={{ textAlign: 'center', maxWidth: '780px', margin: '0 auto 45px' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: '#E6F7FA',
                  border: '1px solid #45C4D6',
                  color: '#0B5D6B',
                  padding: '5px 14px',
                  borderRadius: '20px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  marginBottom: '10px',
                }}
              >
                <i className="fas fa-lock"></i> Completely Admin-Managed Pricing
              </span>
              <h2 className="sp-heading" style={{ fontSize: '2.4rem', margin: '0 0 14px' }}>
                Transparent <span className="text-gradient">Basic Architecture Tier</span>
              </h2>
              <p className="sp-text-muted" style={{ fontSize: '1.02rem', margin: 0 }}>
                Straightforward, predictable baseline pricing managed directly by SapCod Administration with zero hidden costs.
              </p>
            </div>

            <div style={{ maxWidth: '840px', margin: '0 auto' }}>
              <div className="sp-pricing-box-outer">
                <div
                  style={{
                    position: 'absolute',
                    top: '20px',
                    right: '25px',
                    background: '#0B5D6B',
                    color: '#fff',
                    padding: '5px 14px',
                    borderRadius: '20px',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                  }}
                >
                  {pricing.badgeText || 'Enterprise Basic'}
                </div>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px', flexWrap: 'wrap', marginBottom: '8px' }}>
                  <span className="sp-heading" style={{ fontSize: '2.8rem', fontWeight: 900 }}>
                    ${pricing.startingPriceUsd?.toLocaleString()}
                  </span>
                  <span className="sp-text-muted" style={{ fontSize: '1.2rem', fontWeight: 600 }}>USD</span>
                  <span style={{ fontSize: '1.4rem', color: '#64748b' }}>/</span>
                  <span style={{ fontSize: '2.2rem', fontWeight: 900, color: '#059669' }}>
                    ₹{pricing.startingPriceInr?.toLocaleString()}
                  </span>
                  <span className="sp-text-muted" style={{ fontSize: '1.1rem', fontWeight: 600 }}>INR</span>
                </div>

                <div className="sp-text-muted" style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '20px', fontSize: '0.88rem' }}>
                  <span>
                    <i className="fas fa-file-invoice" style={{ color: '#0B5D6B', marginRight: '6px' }}></i>
                    Model: <strong className="sp-heading">{pricing.billingModel}</strong>
                  </span>
                  <span>
                    <i className="fas fa-clock" style={{ color: '#059669', marginRight: '6px' }}></i>
                    Delivery Timeline: <strong className="sp-heading">{pricing.deliveryTimeline}</strong>
                  </span>
                </div>

                {/* Important Customer Reassurance: 100% Flexible Pricing & Urgent Delivery */}
                <div
                  style={{
                    margin: '0 0 24px',
                    padding: '16px 20px',
                    borderRadius: '12px',
                    background: '#F4FAFB',
                    border: '1px dashed #45C4D6',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '12px',
                  }}
                >
                  <div
                    style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '8px',
                      background: '#E6F7FA',
                      color: '#0B5D6B',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: '1.05rem',
                      flexShrink: 0,
                    }}
                  >
                    <i className="fas fa-bolt"></i>
                  </div>
                  <div style={{ fontSize: '0.88rem', lineHeight: 1.55 }}>
                    <strong style={{ color: '#0B5D6B', display: 'block', marginBottom: '4px', fontSize: '0.94rem' }}>
                      100% Scope Flexibility &amp; Priority Urgent Delivery Available
                    </strong>
                    <span className="sp-text-muted">
                      Please note that all rates and turnaround times shown are baseline estimates. Every project has unique requirements, scope, and technical complexity. We are completely flexible and tailor our milestones and pricing to match your exact business budget. <strong>Have an immediate deadline? For priority launches or investor demos, expedited fast-track sprints are available upon request.</strong>
                    </span>
                  </div>
                </div>

                <p className="sp-text-body" style={{ fontSize: '0.98rem', lineHeight: 1.6, marginBottom: '30px' }}>
                  {pricing.priceNote}
                </p>

                <div style={{ borderTop: '1px solid rgba(0, 102, 255, 0.12)', paddingTop: '28px', marginBottom: '32px' }}>
                  <h4 className="sp-heading" style={{ fontSize: '1.05rem', marginBottom: '16px', fontWeight: 800 }}>
                    Included in this Basic Tier:
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px' }}>
                    {(Array.isArray(pricing.includedFeatures) ? pricing.includedFeatures : []).map((feat, idx) => (
                      <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <i className="fas fa-check-circle" style={{ color: '#059669', fontSize: '1rem', flexShrink: 0 }}></i>
                        <span className="sp-text-body" style={{ fontSize: '0.9rem', fontWeight: 600 }}>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setAppointmentModalOpen(true)}
                    style={{
                      flex: '1 1 240px',
                      background: '#0B5D6B',
                      color: '#fff',
                      border: 'none',
                      padding: '14px 24px',
                      borderRadius: '12px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      fontSize: '0.95rem',
                      boxShadow: '0 8px 25px rgba(11, 93, 107, 0.22)',
                    }}
                  >
                    <i className="fas fa-calendar-check"></i> Book Technical Call for this Tier
                  </button>

                  <Link
                    href={`/checkout?service=${encodeURIComponent(service.slug)}`}
                    style={{
                      flex: '1 1 200px',
                      background: 'linear-gradient(135deg, #059669, #0B5D6B)',
                      color: '#FFFFFF',
                      padding: '14px 20px',
                      borderRadius: '12px',
                      fontWeight: 700,
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      fontSize: '0.92rem',
                      boxShadow: '0 8px 25px rgba(5, 150, 105, 0.22)',
                    }}
                  >
                    <i className="fas fa-bolt"></i> Buy Now / Instant Checkout
                  </Link>

                  <Link
                    href="/portal/login"
                    style={{
                      flex: '1 1 200px',
                      background: '#E6F7FA',
                      border: '1.5px solid #45C4D6',
                      color: '#0B5D6B',
                      padding: '14px 20px',
                      borderRadius: '12px',
                      fontWeight: 700,
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      fontSize: '0.92rem',
                    }}
                  >
                    <i className="fas fa-file-lines"></i> Client Portal Custom Quote
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* TECHNICAL FAQ ACCORDION SECTION (SEO & User Authority)            */}
        {/* ================================================================= */}
        <section className="sp-features-section">
          <div className="container" style={{ maxWidth: '840px' }}>
            <div style={{ textAlign: 'center', marginBottom: '40px' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0B5D6B', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                Architecture Answers
              </span>
              <h2 className="sp-heading" style={{ fontSize: '2.2rem', margin: '8px 0 0' }}>
                Frequently Asked <span className="text-gradient">Technical Questions</span>
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={idx}
                    className="sp-card"
                    style={{
                      padding: '18px 22px',
                      cursor: 'pointer',
                      border: isOpen ? '1.5px solid #45C4D6' : '1px solid #E2ECEF',
                      transition: 'all 0.2s ease',
                    }}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h4 className="sp-heading" style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, paddingRight: '16px' }}>
                        {faq.q}
                      </h4>
                      <i
                        className={`fas fa-chevron-${isOpen ? 'up' : 'down'}`}
                        style={{ color: '#0B5D6B', fontSize: '0.9rem' }}
                      />
                    </div>
                    {isOpen && (
                      <p className="sp-text-muted" style={{ marginTop: '14px', marginBottom: 0, fontSize: '0.92rem', lineHeight: 1.6 }}>
                        {faq.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* REGIONAL HUBS & SEO PROGRAMMATIC COVERAGE                         */}
        {/* ================================================================= */}
        <section className="sp-locations-section">
          <div className="container">
            <div style={{ textAlign: 'center', maxWidth: '750px', margin: '0 auto 30px' }}>
              <h3 className="sp-heading" style={{ fontSize: '1.4rem', margin: '0 0 10px', fontWeight: 800 }}>
                Enterprise Technical Deployment Across Global &amp; Indian Hubs
              </h3>
              <p className="sp-text-muted" style={{ fontSize: '0.88rem', margin: 0 }}>
                We engineer scalable solutions for high-growth enterprises in top technology capitals worldwide.
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center' }}>
              {SUPPORTED_LOCATIONS.map((loc) => (
                <Link
                  key={loc.slug}
                  href={`/services/${service.slug}/in/${loc.slug}`}
                  className="sp-location-pill"
                >
                  <i className="fas fa-location-dot" style={{ color: '#0B5D6B', fontSize: '0.75rem' }}></i>
                  <span>{loc.name}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />

      <AppointmentModal
        isOpen={appointmentModalOpen}
        onClose={() => setAppointmentModalOpen(false)}
      />
    </>
  );
}
