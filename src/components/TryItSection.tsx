'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bot,
  ChevronRight,
  Globe,
  Layers,
  Server,
  ShieldCheck,
  TrendingUp,
  Workflow,
} from 'lucide-react';
import TopicMotionGraphic, { CoreServiceId } from './TryItMotionGraphics';

interface ServiceDeliverable {
  id: string;
  code: string;
  title: string;
  detail: string;
  metric: string;
  pillType: 'active' | 'guard';
  pillText: string;
}

interface CoreServiceTab {
  id: CoreServiceId;
  title: string;
  shortDesc: string;
  badge: string;
  summary: string;
  startingInr: string;
  timeline: string;
  href: string;
  motionLabel: string;
  deliverables: ServiceDeliverable[];
}

const CORE_SERVICES: CoreServiceTab[] = [
  {
    id: 'web-saas-development',
    title: 'Web & Micro-SaaS MVP',
    shortDesc: 'Next.js 15 • Stripe & Razorpay',
    badge: 'TOP REQUESTED',
    summary:
      'Production-grade web apps and multi-tenant SaaS MVPs engineered with fast edge rendering, auth, and automated billing.',
    startingInr: '₹99,000',
    timeline: '3–5 Weeks Delivery',
    href: '/services/web-saas-development',
    motionLabel: 'SaaS Launch & Billing Pipeline',
    deliverables: [
      {
        id: 'ws-1',
        code: 'NX',
        title: 'Next.js 15 & React 19 Edge UI',
        detail: 'Server-rendered pages, responsive UI & sub-second route transitions',
        metric: 'TTFB 38ms',
        pillType: 'active',
        pillText: 'Production',
      },
      {
        id: 'ws-2',
        code: 'PG',
        title: 'Stripe & Razorpay Subscriptions',
        detail: 'Automated invoicing, UPI/cards, webhooks & role-based access control',
        metric: 'PCI-DSS Flow',
        pillType: 'active',
        pillText: 'Live Sync',
      },
      {
        id: 'ws-3',
        code: 'AD',
        title: 'Admin Console & SEO Foundation',
        detail: 'User management, analytics dashboard & 30-day launch warranty',
        metric: '99.98% SLA',
        pillType: 'active',
        pillText: 'Verified',
      },
    ],
  },
  {
    id: 'custom-core-software',
    title: 'Custom Core Software & ERP',
    shortDesc: 'Bespoke ERP/CRM • Tally & SAP',
    badge: 'ENTERPRISE GRADE',
    summary:
      'Tailor-made enterprise platforms, bespoke ERP/CRM systems, and zero-downtime data bridges built for high-volume operations.',
    startingInr: '₹1,95,000',
    timeline: '4–8 Weeks Delivery',
    href: '/services/custom-core-software',
    motionLabel: 'Enterprise ERP & Legacy Sync Hub',
    deliverables: [
      {
        id: 'cs-1',
        code: 'ER',
        title: 'Bespoke ERP & CRM Operations',
        detail: 'Custom modules mapped directly to your finance, inventory & team workflows',
        metric: 'Zero Lag',
        pillType: 'active',
        pillText: 'Active Core',
      },
      {
        id: 'cs-2',
        code: 'AP',
        title: 'Tally, SAP & Bank Portal Bridges',
        detail: 'Bidirectional API sync and safe legacy migration with zero downtime',
        metric: '0ms Downtime',
        pillType: 'active',
        pillText: 'Synced',
      },
      {
        id: 'cs-3',
        code: 'SC',
        title: 'AES-256 Encryption & Full Handover',
        detail: 'Strict RBAC permissions, audit logs & complete source code ownership',
        metric: 'AES-256 + RBAC',
        pillType: 'guard',
        pillText: 'Locked',
      },
    ],
  },
  {
    id: 'ai-integration-agents',
    title: 'Applied AI & Multi-Agents',
    shortDesc: 'Autonomous Agents • Voice & RAG',
    badge: 'HIGH ROI',
    summary:
      'Autonomous multi-agent workflows, natural AI voice calling bots, and private RAG search over internal documents with strict guardrails.',
    startingInr: '₹1,60,000',
    timeline: '3–5 Weeks Delivery',
    href: '/services/ai-integration-agents',
    motionLabel: 'Multi-Agent Orchestration & RAG',
    deliverables: [
      {
        id: 'ai-1',
        code: 'RG',
        title: 'Private Document RAG Search',
        detail: 'Instant semantic retrieval across internal PDFs, SOPs & databases',
        metric: 'Vector Indexed',
        pillType: 'active',
        pillText: 'Active',
      },
      {
        id: 'ai-2',
        code: 'VB',
        title: 'Autonomous Research & Voice Bots',
        detail: 'Lead qualification calls, appointment booking & CRM webhook updates',
        metric: '24/7 Agents',
        pillType: 'active',
        pillText: 'Running',
      },
      {
        id: 'ai-3',
        code: 'GR',
        title: 'Strict Factual Guardrails',
        detail: 'Citation grounding & policy filters blocking unverified AI outputs',
        metric: '0% Hallucination',
        pillType: 'guard',
        pillText: 'Guardrail On',
      },
    ],
  },
  {
    id: 'auto-trading-strategy',
    title: 'Algo Trading & FinTech Suite',
    shortDesc: 'Python/PineScript • Zerodha/IBKR',
    badge: 'FINTECH READY',
    summary:
      'Sub-second algorithmic execution engines, multi-broker API bridges, and automated drawdown kill-switches built for precision trading.',
    startingInr: '₹1,20,000',
    timeline: '2–4 Weeks Delivery',
    href: '/services/auto-trading-strategy',
    motionLabel: 'Sub-Second Execution & Risk Guard',
    deliverables: [
      {
        id: 'at-1',
        code: 'PY',
        title: 'Python, PineScript & AFL Engines',
        detail: 'Historical backtesting, paper simulation & live strategy execution',
        metric: '< 42ms Fills',
        pillType: 'active',
        pillText: 'Live Engine',
      },
      {
        id: 'at-2',
        code: 'BR',
        title: 'Zerodha, AngelOne, IBKR & Binance',
        detail: 'Multi-account copy trading with 24/7 VPS watchdog & auto-reconnect',
        metric: 'Multi-Broker',
        pillType: 'active',
        pillText: 'Connected',
      },
      {
        id: 'at-3',
        code: 'KS',
        title: 'Automated Drawdown Kill-Switch',
        detail: 'Instant position freeze & alert dispatch if daily risk limit triggers',
        metric: 'Max Loss Cap',
        pillType: 'guard',
        pillText: 'Armed',
      },
    ],
  },
  {
    id: 'sebi-ra-ia-automation',
    title: 'SEBI RA & IA Automation',
    shortDesc: 'Call Broadcast • KYC & Reg 25(3)',
    badge: 'SEBI COMPLIANT',
    summary:
      'End-to-end subscriber management, Aadhaar eSign KYC gating, instant multi-channel call delivery, and immutable Reg 25(3) audit trails.',
    startingInr: 'Custom SaaS',
    timeline: '1–2 Weeks Onboarding',
    href: '/sebi-ra-ia-automation',
    motionLabel: 'Research Call & Compliance Vault',
    deliverables: [
      {
        id: 'sb-1',
        code: 'RC',
        title: 'Simultaneous Multi-Channel Dispatch',
        detail: 'One-click trade call broadcast to Mobile App, Telegram & WhatsApp',
        metric: '100% Delivery',
        pillType: 'active',
        pillText: 'Active',
      },
      {
        id: 'sb-2',
        code: 'KY',
        title: 'PAN, Aadhaar eSign & MITC Gate',
        detail: 'Automated KYC verification & ₹1.51L fee cap enforcement per client',
        metric: 'Auto-Gated',
        pillType: 'active',
        pillText: 'Compliant',
      },
      {
        id: 'sb-3',
        code: 'AU',
        title: 'Immutable Reg 25(3) Audit Archive',
        detail: 'Tamper-proof timestamped call rationale & delivery logs for inspections',
        metric: 'Hash Sealed',
        pillType: 'guard',
        pillText: 'Audit Ready',
      },
    ],
  },
  {
    id: 'workflow-automation',
    title: 'Workflow & Process Automation',
    shortDesc: 'Self-Hosted • Zero SaaS Fee',
    badge: 'FAST TURNAROUND',
    summary:
      'Private self-hosted automation pipelines connecting leads, WhatsApp, CRM, and accounting with zero recurring per-task SaaS fees.',
    startingInr: '₹79,000',
    timeline: '1–3 Weeks Delivery',
    href: '/services/workflow-automation',
    motionLabel: 'Self-Hosted Trigger-to-Action Loop',
    deliverables: [
      {
        id: 'wf-1',
        code: 'SH',
        title: 'Private Self-Hosted Workflow Engine',
        detail: 'Deployed on your own cloud with unlimited executions & full data privacy',
        metric: '₹0 Task Fees',
        pillType: 'active',
        pillText: 'Self-Hosted',
      },
      {
        id: 'wf-2',
        code: 'CR',
        title: 'Lead Capture, WhatsApp & CRM Sync',
        detail: 'Instant prospect replies, Slack/Teams alerts & automated follow-ups',
        metric: '< 2s Trigger',
        pillType: 'active',
        pillText: 'Active Flow',
      },
      {
        id: 'wf-3',
        code: 'RT',
        title: 'Auto-Retry & Failure Recovery',
        detail: 'Self-healing queue logic handles external API downtime gracefully',
        metric: 'Auto-Retry',
        pillType: 'guard',
        pillText: 'Protected',
      },
    ],
  },
  {
    id: 'digital-marketing-branding',
    title: 'AI Growth, GEO & Branding',
    shortDesc: 'ChatGPT/Perplexity GEO • SEO',
    badge: 'GEO POWERED',
    summary:
      'Generative Engine Optimization (GEO) so AI assistants cite your brand, paired with technical SEO, server-side CAPI, and brand design.',
    startingInr: '₹65,000',
    timeline: '2–3 Weeks Setup',
    href: '/services/digital-marketing-branding',
    motionLabel: 'AI Citation & Search Visibility Radar',
    deliverables: [
      {
        id: 'dm-1',
        code: 'GE',
        title: 'Generative Engine Optimization (GEO)',
        detail: 'Structured schema & authority signals for ChatGPT, Claude & Perplexity',
        metric: '+184% Citations',
        pillType: 'active',
        pillText: 'Indexed',
      },
      {
        id: 'dm-2',
        code: 'SE',
        title: 'Technical SEO & Programmatic Pages',
        detail: 'High-intent landing pages, Core Web Vitals & conversion copywriting',
        metric: '98/100 CWV',
        pillType: 'active',
        pillText: 'Ranking',
      },
      {
        id: 'dm-3',
        code: 'CA',
        title: 'Server-Side CAPI & Brand System',
        detail: 'Accurate Meta/Google attribution bypassing browser ad-block loss',
        metric: 'First-Party',
        pillType: 'guard',
        pillText: 'Tracked',
      },
    ],
  },
];

function renderServiceIcon(id: CoreServiceId) {
  switch (id) {
    case 'web-saas-development':
      return <Globe size={18} />;
    case 'custom-core-software':
      return <Server size={18} />;
    case 'ai-integration-agents':
      return <Bot size={18} />;
    case 'auto-trading-strategy':
      return <TrendingUp size={18} />;
    case 'sebi-ra-ia-automation':
      return <ShieldCheck size={18} />;
    case 'workflow-automation':
      return <Workflow size={18} />;
    case 'digital-marketing-branding':
      return <TrendingUp size={18} />;
  }
}

export default function TryItSection() {
  const [selectedId, setSelectedId] = useState<CoreServiceId | null>('web-saas-development');
  const activeService = CORE_SERVICES.find((s) => s.id === selectedId) || CORE_SERVICES[0];

  const renderPanelContent = (svc: CoreServiceTab) => (
    <>
      <div key={svc.id} className="tryit-panel-animated">
        {/* Top Header */}
        <div className="tryit-panel-top">
          <div style={{ maxWidth: 520 }}>
            <span className="tryit-panel-tag">{svc.badge}</span>
            <h3 className="tryit-panel-title">{svc.title}</h3>
            <p className="tryit-panel-desc">{svc.summary}</p>
          </div>

          <div className="tryit-service-meta-pill">
            <Layers size={14} />
            <span>{svc.timeline}</span>
          </div>
        </div>

        {/* Topic-Specific Practical Motion Graphic Canvas */}
        <div className="tryit-mg-stage">
          <div className="tryit-mg-header">
            <span className="tryit-mg-live-dot" />
            <span>LIVE MOTION ARCHITECTURE • {svc.motionLabel}</span>
          </div>
          <TopicMotionGraphic serviceId={svc.id} />
        </div>

        {/* Deliverables & Capability Status Rows */}
        <div className="tryit-users-list">
          {svc.deliverables.map((item) => (
            <div key={item.id} className="tryit-user-row">
              <div className="tryit-user-left">
                <div className="tryit-avatar">{item.code}</div>
                <div style={{ minWidth: 0 }}>
                  <div className="tryit-user-name">{item.title}</div>
                  <div className="tryit-user-sub">{item.detail}</div>
                </div>
              </div>

              <div className="tryit-user-right">
                <span className="tryit-user-metric">{item.metric}</span>
                <span
                  className={
                    item.pillType === 'active'
                      ? 'status-pill-active'
                      : 'status-pill-inactive'
                  }
                >
                  {item.pillText}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Summary & Dual CTAs */}
      <div className="tryit-panel-footer">
        <span className="tryit-panel-footer-meta">
          Starting Tier: <strong style={{ color: '#0F172A' }}>{svc.startingInr}</strong> •{' '}
          {svc.timeline}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <Link href="/#quote-form" className="tryit-panel-cta" style={{ color: '#475569' }}>
            <span>Get Quote</span>
          </Link>
          <Link href={svc.href} className="tryit-panel-cta">
            <span>Explore Service Details</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </>
  );

  return (
    <section className="fintech-tryit-section" id="try-it">
      <div className="fintech-section-container">
        <div className="fintech-tryit-header">
          <span className="fintech-section-eyebrow">TRY IT • CORE SERVICES EXPLORER</span>
          <h2 className="fintech-section-title">
            All Core Services &amp; Live Architecture Matrix
          </h2>
          <p className="fintech-section-sub">
            Select any core service on the left to inspect its live workflow motion graphic,
            production deliverables, and engineering SLAs on the right.
          </p>
        </div>

        {/* 2-Column #F4FAFB Container */}
        <div className="fintech-tryit-shell">
          {/* Left Sidebar: All 7 Core Services (with inline accordion on mobile) */}
          <div className="tryit-sidebar" role="tablist" aria-label="Core Services">
            <div className="tryit-sidebar-label">Select Core Service</div>
            {CORE_SERVICES.map((svc) => {
              const isSelected = svc.id === selectedId;
              return (
                <React.Fragment key={svc.id}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`tryit-tab-btn ${isSelected ? 'active' : ''}`}
                    onClick={() => setSelectedId((prev) => (prev === svc.id ? null : svc.id))}
                  >
                    <div className="tryit-tab-left">
                      <div className="tryit-tab-icon">{renderServiceIcon(svc.id)}</div>
                      <div style={{ minWidth: 0 }}>
                        <div className="tryit-tab-title">{svc.title}</div>
                        <div className="tryit-tab-sub">{svc.shortDesc}</div>
                      </div>
                    </div>
                    <ChevronRight
                      size={16}
                      style={{
                        color: isSelected ? '#0B5D6B' : '#94A3B8',
                        flexShrink: 0,
                        transition: 'transform 0.2s ease',
                        transform: isSelected ? 'rotate(90deg)' : 'none',
                      }}
                    />
                  </button>

                  {/* Mobile Inline Accordion Panel directly below clicked service */}
                  {isSelected && (
                    <div className="tryit-mobile-inline-panel">
                      <div className="tryit-panel-card">{renderPanelContent(svc)}</div>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* Right Panel (Desktop): White Card Updating Dynamically */}
          <div className="tryit-panel-card tryit-desktop-only">
            {renderPanelContent(activeService)}
          </div>
        </div>
      </div>
    </section>
  );
}
