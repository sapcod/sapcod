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

  // Custom technical FAQs per service
  const serviceFaqs: Record<string, Array<{ q: string; a: string }>> = {
    'web-saas-development': [
      {
        q: 'What frontend and backend architecture do you deploy for SaaS MVPs?',
        a: 'We engineer using Next.js 15 App Router, TypeScript, React 19, Prisma ORM, and PostgreSQL. Edge caching via Cloudflare/Vercel ensures sub-second global responses with automated Stripe/Paddle billing and Supabase/Auth.js multi-tenancy.',
      },
      {
        q: 'How fast can a full-featured micro-SaaS MVP go live?',
        a: 'Our rapid sprint system ships production-ready MVPs within 4 to 6 weeks, complete with user authentication, role-based access control, subscription tiers, transactional emails, and admin analytics.',
      },
      {
        q: 'Do you guarantee 100/100 Google Lighthouse Core Web Vitals?',
        a: 'Yes. Every public page is strictly audited for perfect 100 Lighthouse scores across Performance, Accessibility, Best Practices, and SEO through server components, image optimizations, and zero layout shift.',
      },
    ],
    'custom-core-software': [
      {
        q: 'How do you handle legacy migration without data loss or downtime?',
        a: 'We implement dual-write event streaming (Kafka/RabbitMQ) and canary verification pipelines. Legacy databases (e.g. Oracle, MSSQL, PHP monoliths) sync continuously with new microservices until parity is 100% verified before final switchover.',
      },
      {
        q: 'Can you integrate custom ERP/CRM with Tally, SAP, and bank gateways?',
        a: 'Absolutely. We specialize in custom middleware and headless API connectors interfacing with Tally XML/ODBC, SAP RFC/BAPI, Salesforce, Zoho, and direct banking payout APIs (ICICI, HDFC, Stripe Treasury).',
      },
      {
        q: 'What SLAs and concurrency levels do your custom computation engines support?',
        a: 'We architect for 99.99% uptime SLA with sub-50ms transaction latency, capable of processing tens of thousands of concurrent calculation requests with strict ACID guarantees.',
      },
    ],
    'ai-integration-agents': [
      {
        q: 'What multi-agent frameworks do you use for enterprise autonomous loops?',
        a: 'We build with LangGraph, CrewAI, and custom Python state machines. This enables multi-step research, tool calling, code execution, and autonomous human-in-the-loop approval workflows with zero infinite loops.',
      },
      {
        q: 'How do you ensure enterprise data privacy with Private RAG?',
        a: 'Your proprietary company data is embedded into dedicated private vector instances (pgvector, Qdrant, Pinecone Enterprise) within your private VPC. We guarantee zero data retention and strict isolation from public model training.',
      },
      {
        q: 'What is the response latency of your conversational AI voice bots?',
        a: 'Our voice pipelines achieve sub-500ms conversational turn-around times using ultra-low latency Whisper/Deepgram STT, streaming LLM reasoning, and Cartesia/ElevenLabs streaming neural TTS.',
      },
    ],
    'auto-trading-strategy': [
      {
        q: 'Which broker APIs and trading platforms are supported?',
        a: 'We connect directly to Zerodha Kite Connect, Angel One SmartAPI, Fyers, Dhan, Interactive Brokers, Binance, and Bybit via low-latency WebSockets and REST bridges.',
      },
      {
        q: 'How does the Risk Guardian Kill-Switch protect capital?',
        a: 'The Risk Guardian monitors account equity in real-time. If drawdown exceeds predefined risk thresholds (e.g., 2.5% daily loss), it instantly cancels pending orders, squares off open legs, and locks the trading account against revenge trades.',
      },
      {
        q: 'Can you convert custom TradingView PineScript or Amibroker AFL into automated execution?',
        a: 'Yes. We convert PineScript v5 alerts and AFL formulas into asynchronous Python execution servers that execute orders with sub-80ms broker round-trip latency.',
      },
    ],
    'workflow-automation': [
      {
        q: 'Do you deploy on self-hosted infrastructure for data compliance?',
        a: 'Yes. We deploy self-hosted enterprise n8n and Python worker clusters on your private AWS/DigitalOcean VPC or on-premise Kubernetes to guarantee 100% data sovereignty and GDPR/HIPAA compliance.',
      },
      {
        q: 'What happens if a third-party webhook fails or API rate-limits?',
        a: 'All automated workflows are built with automatic exponential backoff, dead-letter queues (DLQs), and automated alerts in Slack/Discord, ensuring zero lost customer leads or orphaned transactions.',
      },
      {
        q: 'How much manual workload can typically be eliminated?',
        a: 'Our clients routinely automate 75% to 85% of repetitive administrative tasks across lead routing, contract generation, invoice reconciliations, and customer onboarding.',
      },
    ],
    'digital-marketing-branding': [
      {
        q: 'What is Generative Engine Optimization (GEO) and why is it essential?',
        a: 'GEO optimizes your brand authority for AI answer engines (ChatGPT, Perplexity, Gemini, Claude). Rather than just Google blue links, GEO ensures AI models actively cite and recommend your business as the definitive authority.',
      },
      {
        q: 'How do you measure ROI on AI Growth Marketing?',
        a: 'We track end-to-end attribution: AI engine citation share, organic search conversions, pipeline velocity, and return on ad spend (ROAS) across targeted performance campaigns.',
      },
      {
        q: 'Do you create comprehensive brand style guides and design tokens?',
        a: 'Yes. Deliverables include design token architectures (CSS/Figma tokens), typography pairings, vector identity assets, corporate identity programs, and full pitch deck systems.',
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
              <Link href="/" style={{ color: '#0066ff', textDecoration: 'none', fontWeight: 600 }}>
                Home
              </Link>{' '}
              <span style={{ margin: '0 8px', opacity: 0.5 }}>/</span>{' '}
              <Link href="/#services" style={{ color: '#0066ff', textDecoration: 'none', fontWeight: 600 }}>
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
                      background: 'rgba(0, 102, 255, 0.12)',
                      border: '1px solid rgba(0, 102, 255, 0.3)',
                      color: '#0066ff',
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
                      background: 'rgba(16, 185, 129, 0.14)',
                      border: '1px solid rgba(16, 185, 129, 0.35)',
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
                      background: 'linear-gradient(135deg, #0066ff, #0052cc)',
                      color: '#fff',
                      border: 'none',
                      padding: '14px 28px',
                      borderRadius: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '10px',
                      boxShadow: '0 8px 24px rgba(0, 102, 255, 0.28)',
                      fontSize: '0.94rem',
                    }}
                  >
                    <i className="fas fa-calendar-check"></i> Book Technical Strategy Call
                  </button>

                  <a
                    href="#pricing-tier-section"
                    className="btn-tech-outline"
                    style={{
                      border: '1.5px solid rgba(0, 102, 255, 0.35)',
                      color: '#0066ff',
                      background: 'rgba(0, 102, 255, 0.06)',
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
                    borderTop: '1px solid rgba(0, 102, 255, 0.12)',
                  }}
                >
                  {service.metrics.map((m, idx) => (
                    <div
                      key={idx}
                      className="sp-metric-card"
                      style={{ textAlign: 'center', padding: '14px 10px' }}
                    >
                      <div style={{ fontSize: '1.7rem', fontWeight: 900, color: '#0066ff', lineHeight: 1.1 }}>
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
                      background: 'rgba(0, 102, 255, 0.08)',
                      borderRadius: '14px 14px 0 0',
                      border: '1px solid rgba(0, 102, 255, 0.2)',
                      borderBottom: 'none',
                      fontSize: '0.74rem',
                      fontFamily: 'monospace',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#0066ff', fontWeight: 800 }}>
                      <span className="live-beacon blue" style={{ width: '8px', height: '8px' }}></span>
                      <span>// LIVE ARCHITECTURE ENGINE</span>
                    </div>
                    <span style={{ color: '#10b981', fontWeight: 700 }}>60 FPS • Real-Time</span>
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
                  background: 'rgba(0, 102, 255, 0.08)',
                  padding: '5px',
                  borderRadius: '30px',
                  border: '1px solid rgba(0, 102, 255, 0.2)',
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
                    border: 'none',
                    background: activeTab === 'capabilities' ? '#0066ff' : 'transparent',
                    color: activeTab === 'capabilities' ? '#ffffff' : 'var(--text-primary)',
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
                    border: 'none',
                    background: activeTab === 'blueprint' ? '#0066ff' : 'transparent',
                    color: activeTab === 'blueprint' ? '#ffffff' : 'var(--text-primary)',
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
                    border: 'none',
                    background: activeTab === 'roadmap' ? '#0066ff' : 'transparent',
                    color: activeTab === 'roadmap' ? '#ffffff' : 'var(--text-primary)',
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
                          background: 'rgba(0, 102, 255, 0.12)',
                          color: '#0066ff',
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

                    <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid rgba(0, 102, 255, 0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.74rem', color: '#10b981', fontWeight: 700 }}>
                        ✓ Production Verified
                      </span>
                      <button
                        type="button"
                        onClick={() => setAppointmentModalOpen(true)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#0066ff',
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
                    <i className="fas fa-layer-group" style={{ color: '#0066ff', fontSize: '1.3rem' }}></i>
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
                          background: 'rgba(0, 102, 255, 0.08)',
                          border: '1px solid rgba(0, 102, 255, 0.2)',
                          color: '#0066ff',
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
                    <div style={{ fontSize: '2.4rem', fontWeight: 900, color: 'rgba(0, 102, 255, 0.15)', lineHeight: 1, marginBottom: '8px' }}>
                      {phase.step}
                    </div>
                    <span style={{ fontSize: '0.72rem', color: '#0066ff', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.8px' }}>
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
                  background: 'rgba(0, 102, 255, 0.1)',
                  border: '1px solid rgba(0, 102, 255, 0.3)',
                  color: '#0066ff',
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
                    background: 'linear-gradient(135deg, #0066ff, #0044cc)',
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

                <div className="sp-text-muted" style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '24px', fontSize: '0.88rem' }}>
                  <span>
                    <i className="fas fa-file-invoice" style={{ color: '#0066ff', marginRight: '6px' }}></i>
                    Model: <strong className="sp-heading">{pricing.billingModel}</strong>
                  </span>
                  <span>
                    <i className="fas fa-clock" style={{ color: '#059669', marginRight: '6px' }}></i>
                    Delivery Timeline: <strong className="sp-heading">{pricing.deliveryTimeline}</strong>
                  </span>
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
                      background: 'linear-gradient(135deg, #0066ff, #0052cc)',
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
                      boxShadow: '0 8px 25px rgba(0, 102, 255, 0.25)',
                    }}
                  >
                    <i className="fas fa-calendar-check"></i> Book Technical Call for this Tier
                  </button>

                  <Link
                    href="/portal/login"
                    style={{
                      flex: '1 1 200px',
                      background: 'rgba(0, 102, 255, 0.08)',
                      border: '1.5px solid rgba(0, 102, 255, 0.3)',
                      color: '#0066ff',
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
              <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0066ff', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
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
                      border: isOpen ? '1.5px solid #0066ff' : '1px solid rgba(0, 102, 255, 0.15)',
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
                        style={{ color: '#0066ff', fontSize: '0.9rem' }}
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
                  <i className="fas fa-location-dot" style={{ color: '#0066ff', fontSize: '0.75rem' }}></i>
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
