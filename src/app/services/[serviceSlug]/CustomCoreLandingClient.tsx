'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Code2,
  Cpu,
  CreditCard,
  Database,
  FileSpreadsheet,
  Layers,
  Lock,
  MessageCircle,
  RefreshCw,
  Rocket,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { RelatedSolutionsStrip } from '@/components/ServiceSeoExtras';
import AppointmentModal from '@/components/AppointmentModal';
import RemotionPlayerCard from '@/components/remotion/RemotionPlayerCard';
import { EnterpriseCoreComposition } from '@/components/remotion/EnterpriseCoreComposition';
import type { ServiceCategoryDef } from '@/lib/seo-data';

interface Props {
  service: ServiceCategoryDef;
}

export default function CustomCoreLandingClient({ service }: Props) {
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [activePillar, setActivePillar] = useState<'all' | 'p1' | 'p2' | 'p3'>('all');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const scrollToEngagement = () => {
    const el = document.getElementById('engagement-models');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const problems = [
    {
      icon: CreditCard,
      title: 'The Per-Seat SaaS Trap',
      desc: 'Paying ₹2,000–₹6,000 per employee every month drains lakhs every year—and you still don’t own the system.',
    },
    {
      icon: FileSpreadsheet,
      title: 'Excel & WhatsApp Leakage',
      desc: 'Running operations on disconnected spreadsheets causes billing errors, missed follow-ups, and zero real-time visibility for founders.',
    },
    {
      icon: Layers,
      title: 'Rigid Off-the-Shelf Tools',
      desc: 'Generic ERPs force your team to change how they work, leading to low staff adoption and messy workarounds.',
    },
    {
      icon: ShieldAlert,
      title: 'Data Theft & Security Risks',
      desc: 'Without strict role-based access and audit logs, sensitive client lists, pricing, and financial records stay vulnerable.',
    },
  ];

  const migrationSteps = [
    {
      num: '01',
      icon: Workflow,
      title: 'Workflow & Bottleneck Blueprint',
      desc: 'We shadow your exact operations, map every approval/billing rule, and design a clean, staff-friendly UI prototype.',
    },
    {
      num: '02',
      icon: Cpu,
      title: 'Modular Core Engineering',
      desc: 'Rapid development of your custom ERP, CRM, inventory, or billing engine with role-based security and audit trails.',
    },
    {
      num: '03',
      icon: RefreshCw,
      title: 'India-Stack & AI Integration',
      desc: 'Seamless two-way wiring with Tally Prime, GST E-Invoicing, WhatsApp Cloud API, payment gateways, and your built-in AI Ops Copilot.',
    },
    {
      num: '04',
      icon: Database,
      title: 'Zero-Downtime Migration & Team Training',
      desc: 'Clean migration of historical Excel/legacy data, parallel testing, staff onboarding, and 100% source code handover.',
    },
  ];

  const pillars = [
    {
      id: 'p1' as const,
      title: 'Pillar 1: Mission-Critical Core Systems',
      badge: 'Core Operations',
      exclusive: false,
      items: [
        {
          name: 'Custom ERP & Operations Suites',
          desc: 'End-to-end inventory, multi-branch operations, procurement, dispatch, and vendor management tailored to your industry.',
        },
        {
          name: 'Bespoke CRMs & Sales Pipelines',
          desc: 'Custom lead routing, commission/payout calculators, dealer/distributor portals, and field-sales mobile web apps.',
        },
        {
          name: 'Automated Billing & FinTech Engines',
          desc: 'Complex recurring billing, multi-GSTIN invoicing, credit-limit locks, and automated payment reconciliation.',
        },
      ],
    },
    {
      id: 'p2' as const,
      title: 'Pillar 2: Exclusive Sapcod Tech Superpowers',
      badge: 'Sapcod Exclusive',
      exclusive: true,
      items: [
        {
          name: 'Built-In AI Ops Copilot',
          desc: 'Ask your software plain-English questions (“Show branch-wise overdue collections this week”) and trigger instant reports or WhatsApp reminders.',
        },
        {
          name: 'Deep India-Stack Integrations',
          desc: 'Native connectors for Tally Prime, GSTN E-Invoicing / E-Way Bills, UPI/Razorpay, Digio eSign, and Meta WhatsApp Cloud API.',
        },
        {
          name: 'Anti-Theft Role Security & Audit Trails',
          desc: 'Granular permissions (block CSV exports, mask phone numbers, log every edit/delete) to protect your business data.',
        },
        {
          name: 'Zero Per-Seat Licensing Forever',
          desc: 'Add 50 or 5,000 employees, dealers, or clients on your own cloud without ever paying per-user subscription fees.',
        },
      ],
    },
    {
      id: 'p3' as const,
      title: 'Pillar 3: Legacy Modernization & Enterprise Scale',
      badge: 'Enterprise Scale',
      exclusive: false,
      items: [
        {
          name: 'Legacy Software Modernization',
          desc: 'Upgrade slow desktop/Windows tools or outdated PHP/.NET systems into fast, mobile-ready cloud applications.',
        },
        {
          name: 'Private Cloud & On-Premise Ready',
          desc: 'Deploy on your own AWS, Azure, DigitalOcean, or Indian on-premise servers for 100% data sovereignty.',
        },
        {
          name: 'Automated Backups & 99.9% Uptime SLA',
          desc: 'Enterprise-grade database architecture, automated daily backups, and optional dedicated support retainers.',
        },
      ],
    },
  ];

  const engagementTiers = [
    {
      name: 'Core Workflow & CRM System',
      price: 'Starts at ₹2,49,999',
      period: 'One-Time',
      popular: false,
      ctaLabel: 'Start Core CRM Build',
      href: '/checkout?service=custom-core-software',
      features: [
        'Custom CRM, Billing, or Ops Portal (Unlimited Users)',
        'Role-Based Access Control & Activity Logs',
        'WhatsApp Cloud API & Payment Gateway Integration',
        'Excel Data Migration & Staff Training',
        '100% Source Code Handover',
      ],
    },
    {
      name: 'Complete Custom ERP + AI Copilot',
      price: 'Starts at ₹4,99,999',
      period: 'One-Time',
      popular: true,
      ctaLabel: 'Build Custom ERP + AI',
      href: '/checkout?service=custom-core-software',
      features: [
        'Multi-Module Custom ERP (Ops, Inventory, Billing, HR/CRM)',
        'Tally Prime Sync & GST E-Invoicing Integration',
        'Built-In AI Ops Copilot & Live Executive Dashboards',
        'Multi-Branch / Dealer / Client Portals',
        'Zero-Downtime Legacy Migration + 60 Days Free Support',
      ],
    },
    {
      name: 'Enterprise Core & Legacy Modernization',
      price: 'Custom Quote',
      period: 'Starts at ₹8,99,999+',
      popular: false,
      ctaLabel: 'Book Systems Audit',
      action: () => setAppointmentModalOpen(true),
      features: [
        'High-Scale Multi-Tenant or Regulated FinTech/NBFC Systems',
        'Legacy Desktop/Server-to-Cloud Re-Architecture',
        'Private Cloud / On-Premise Deployment & Security Audits',
        'Dedicated Engineering Pod & Long-Term SLA Retainer',
      ],
    },
  ];

  const faqs = [
    {
      q: 'Will our staff actually be able to use the new software easily?',
      a: 'Yes. Unlike bloated ERPs with 100 confusing menus, we design clean, intuitive screens tailored strictly to each employee’s daily tasks—making onboarding fast even for non-technical teams.',
    },
    {
      q: 'Can you integrate with our existing Tally, GST, and WhatsApp workflows?',
      a: 'Absolutely. We specialize in India-stack integrations including Tally Prime, GSTN E-Invoicing, Razorpay/UPI reconciliation, and official Meta WhatsApp Cloud API.',
    },
    {
      q: 'What happens to our years of historical Excel or old software data?',
      a: 'Our team cleans, maps, and migrates your historical data with a parallel-run testing phase so your daily operations face zero downtime.',
    },
    {
      q: 'Do we get full ownership of the source code?',
      a: 'Yes. 100% of the source code, IP, and cloud infrastructure belong to your company with zero recurring per-user fees.',
    },
  ];

  const visiblePillars = activePillar === 'all' ? pillars : pillars.filter((p) => p.id === activePillar);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary, #FFFFFF)', color: 'var(--text-primary, #0F172A)' }}>
      <style>{`
        .ccs-card {
          background: var(--bg-secondary, #FFFFFF);
          border: 1px solid var(--border-color, #D5E9EE);
          border-radius: 20px;
          transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
        }
        .ccs-card:hover {
          transform: translateY(-4px);
          border-color: #45C4D6;
          box-shadow: 0 22px 44px -24px rgba(11, 93, 107, 0.28);
        }
        .ccs-btn-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 14px 24px;
          border-radius: 12px;
          border: none;
          background: linear-gradient(135deg, #0B5D6B 0%, #0E7485 100%);
          color: #FFFFFF;
          font-weight: 800;
          font-size: 0.96rem;
          cursor: pointer;
          text-decoration: none;
          box-shadow: 0 14px 28px -12px rgba(11, 93, 107, 0.6);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .ccs-btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 18px 34px -12px rgba(11, 93, 107, 0.72);
        }
        .ccs-btn-secondary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 14px 22px;
          border-radius: 12px;
          border: 1.5px solid #45C4D6;
          background: rgba(69, 196, 214, 0.1);
          color: var(--text-primary, #0B5D6B);
          font-weight: 800;
          font-size: 0.95rem;
          cursor: pointer;
          text-decoration: none;
          transition: background 0.2s ease, transform 0.2s ease;
        }
        .ccs-btn-secondary:hover {
          background: rgba(69, 196, 214, 0.2);
          transform: translateY(-2px);
        }
      `}</style>

      <Header onOpenAppointment={() => setAppointmentModalOpen(true)} />

      <main style={{ paddingTop: '92px' }}>
        {/* 1. HERO SECTION */}
        <section
          style={{
            padding: '48px 20px 64px',
            background:
              'radial-gradient(circle at 12% 15%, rgba(69, 196, 214, 0.15) 0%, transparent 45%), radial-gradient(circle at 88% 20%, rgba(5, 150, 105, 0.1) 0%, transparent 40%)',
          }}
        >
          <div
            style={{
              maxWidth: '1220px',
              margin: '0 auto',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '36px',
              alignItems: 'center',
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '6px 14px',
                  borderRadius: '999px',
                  background: 'rgba(69, 196, 214, 0.14)',
                  border: '1px solid rgba(69, 196, 214, 0.45)',
                  color: '#0B5D6B',
                  fontSize: '0.76rem',
                  fontWeight: 800,
                  letterSpacing: '0.04em',
                  marginBottom: '18px',
                }}
              >
                <Sparkles size={14} color="#059669" />
                <span>Custom ERPs, CRMs &amp; Mission-Critical Business Systems</span>
              </div>

              <h1
                style={{
                  margin: '0 0 18px',
                  fontSize: 'clamp(2rem, 4.1vw, 3.2rem)',
                  fontWeight: 900,
                  lineHeight: 1.12,
                  letterSpacing: '-0.02em',
                }}
              >
                Stop Paying Forever Per-User SaaS Fees.{' '}
                <span
                  style={{
                    background: 'linear-gradient(135deg, #0B5D6B 0%, #059669 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  Own Your Core Business Software.
                </span>
              </h1>

              <p
                style={{
                  margin: '0 0 26px',
                  fontSize: '1.05rem',
                  lineHeight: 1.68,
                  color: 'var(--text-secondary, #475569)',
                  maxWidth: '610px',
                }}
              >
                Outgrow messy spreadsheets and rigid, overpriced SaaS tools. Sapcod engineers custom core software
                tailored 100% to your exact workflows—with built-in Tally/GST sync, WhatsApp automation, AI Ops Copilot,
                and unlimited users with zero per-seat tax.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '26px' }}>
                <button type="button" onClick={() => setAppointmentModalOpen(true)} className="ccs-btn-primary">
                  <span>Book a Free Systems Audit Call</span>
                  <ArrowRight size={17} />
                </button>
                <button type="button" onClick={scrollToEngagement} className="ccs-btn-secondary">
                  <span>View Engagement Models</span>
                  <ArrowRight size={17} />
                </button>
              </div>

              {/* Trust Bar */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                  gap: '10px',
                }}
              >
                {[
                  { icon: Users, label: 'Unlimited Users (₹0 Per-Seat Fee)' },
                  { icon: Code2, label: '100% Source Code & IP Ownership' },
                  { icon: RefreshCw, label: 'Tally, GST & WhatsApp Native Sync' },
                  { icon: ShieldCheck, label: 'Zero-Downtime Data Migration' },
                ].map((t) => {
                  const Icon = t.icon;
                  return (
                    <div
                      key={t.label}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '9px 12px',
                        borderRadius: '11px',
                        background: 'var(--bg-secondary, #F8FAFC)',
                        border: '1px solid var(--border-color, #E2ECEF)',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                      }}
                    >
                      <Icon size={16} color="#059669" style={{ flexShrink: 0 }} />
                      <span>{t.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Live Advanced Custom ERP & India-Stack Motion Graphics */}
            <div style={{ borderRadius: '20px', overflow: 'hidden', border: '1px solid var(--border-color, #D5E9EE)', boxShadow: '0 24px 50px -24px rgba(11, 93, 107, 0.28)' }}>
              <RemotionPlayerCard
                component={EnterpriseCoreComposition}
                durationInFrames={480}
                compositionWidth={560}
                compositionHeight={440}
                fps={60}
                style={{ borderRadius: '20px' }}
              />
            </div>
          </div>
        </section>

        {/* 2. PROBLEM SECTION */}
        <section style={{ padding: '64px 20px', background: 'var(--bg-secondary, #F4FAFB)' }}>
          <div style={{ maxWidth: '1220px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', maxWidth: '760px', margin: '0 auto 40px' }}>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  color: '#E11D48',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                }}
              >
                Why Growing Businesses Break
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                Is Your Business Held Back by Excel Chaos or Rising SaaS Bills?
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(255px, 1fr))', gap: '20px' }}>
              {problems.map((p) => {
                const Icon = p.icon;
                return (
                  <div key={p.title} className="ccs-card" style={{ padding: '24px' }}>
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '12px',
                        background: 'rgba(225, 29, 72, 0.1)',
                        color: '#E11D48',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: '14px',
                      }}
                    >
                      <Icon size={22} />
                    </div>
                    <h3 style={{ margin: '0 0 8px', fontSize: '1.08rem', fontWeight: 800 }}>{p.title}</h3>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary, #475569)', lineHeight: 1.6 }}>
                      {p.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. OUR 4-STEP ENGINEERING & MIGRATION PROCESS */}
        <section style={{ padding: '72px 20px' }}>
          <div style={{ maxWidth: '1220px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', maxWidth: '780px', margin: '0 auto 44px' }}>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  color: '#0B5D6B',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                }}
              >
                Our 4-Step Engineering &amp; Migration Process
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                From Disconnected Spreadsheets to One Unified Core System — With Zero Downtime
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(255px, 1fr))', gap: '20px' }}>
              {migrationSteps.map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.num} className="ccs-card" style={{ padding: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                      <div
                        style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '12px',
                          background: 'linear-gradient(135deg, #0B5D6B, #45C4D6)',
                          color: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Icon size={21} />
                      </div>
                      <span style={{ fontSize: '1.35rem', fontWeight: 900, color: 'rgba(11, 93, 107, 0.22)' }}>
                        {s.num}
                      </span>
                    </div>
                    <h3 style={{ margin: '0 0 8px', fontSize: '1.06rem', fontWeight: 800 }}>{s.title}</h3>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary, #475569)', lineHeight: 1.6 }}>
                      {s.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. CORE & "UNFAIR ADVANTAGE" CAPABILITIES */}
        <section style={{ padding: '72px 20px', background: 'var(--bg-secondary, #F4FAFB)' }}>
          <div style={{ maxWidth: '1220px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', maxWidth: '800px', margin: '0 auto 28px' }}>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  color: '#059669',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                }}
              >
                Core &amp; Unfair Advantage Capabilities
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                Software Built Around Your Business — Not the Other Way Around
              </h2>
            </div>

            {/* Interactive Pillar Filter Tabs */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '32px' }}>
              {[
                { id: 'all' as const, label: 'All 3 Pillars' },
                { id: 'p1' as const, label: 'Mission-Critical Core' },
                { id: 'p2' as const, label: 'Sapcod Exclusive AI & India-Stack' },
                { id: 'p3' as const, label: 'Modernization & Scale' },
              ].map((tab) => {
                const active = activePillar === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActivePillar(tab.id)}
                    style={{
                      padding: '9px 16px',
                      borderRadius: '999px',
                      border: active ? '1.5px solid #0B5D6B' : '1px solid var(--border-color, #CBD5E1)',
                      background: active ? '#0B5D6B' : 'var(--bg-primary, #FFFFFF)',
                      color: active ? '#FFFFFF' : 'var(--text-primary, #0F172A)',
                      fontWeight: 700,
                      fontSize: '0.84rem',
                      cursor: 'pointer',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  activePillar === 'all' ? 'repeat(auto-fit, minmax(320px, 1fr))' : 'minmax(320px, 780px)',
                justifyContent: 'center',
                gap: '22px',
              }}
            >
              {visiblePillars.map((pillar) => (
                <div
                  key={pillar.id}
                  className="ccs-card"
                  style={{
                    padding: '26px',
                    border: pillar.exclusive ? '2px solid #059669' : undefined,
                    boxShadow: pillar.exclusive ? '0 22px 46px -22px rgba(5, 150, 105, 0.3)' : undefined,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        padding: '4px 11px',
                        borderRadius: '999px',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        background: pillar.exclusive ? '#ECFDF5' : 'rgba(69, 196, 214, 0.16)',
                        color: pillar.exclusive ? '#059669' : '#0B5D6B',
                        border: pillar.exclusive ? '1px solid #A7F3D0' : 'none',
                      }}
                    >
                      {pillar.exclusive ? '★ Sapcod Exclusive' : pillar.badge}
                    </span>
                  </div>
                  <h3 style={{ margin: '0 0 16px', fontSize: '1.16rem', fontWeight: 800, lineHeight: 1.35 }}>
                    {pillar.title}
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {pillar.items.map((item) => (
                      <div
                        key={item.name}
                        style={{
                          padding: '12px 14px',
                          borderRadius: '12px',
                          background: 'var(--bg-primary, #F8FAFC)',
                          border: '1px solid var(--border-color, #E2ECEF)',
                        }}
                      >
                        <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#0B5D6B', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <CheckCircle2 size={15} color="#059669" style={{ flexShrink: 0 }} />
                          <span>{item.name}</span>
                        </div>
                        <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary, #475569)', lineHeight: 1.55 }}>
                          {item.desc}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. TRANSPARENT ENGAGEMENT MODELS */}
        <section id="engagement-models" style={{ padding: '72px 20px' }}>
          <div style={{ maxWidth: '1220px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', maxWidth: '760px', margin: '0 auto 42px' }}>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  color: '#0B5D6B',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                }}
              >
                Transparent Engagement Models
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                Fixed-Scope Milestones. 100% Ownership. Zero Hidden Lock-In.
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '22px', alignItems: 'stretch' }}>
              {engagementTiers.map((tier) => (
                <div
                  key={tier.name}
                  className="ccs-card"
                  style={{
                    padding: '28px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    border: tier.popular ? '2px solid #0B5D6B' : undefined,
                    position: 'relative',
                    boxShadow: tier.popular ? '0 26px 52px -24px rgba(11, 93, 107, 0.35)' : undefined,
                  }}
                >
                  <div>
                    {tier.popular && (
                      <span
                        style={{
                          position: 'absolute',
                          top: '-12px',
                          right: '20px',
                          padding: '4px 12px',
                          borderRadius: '999px',
                          background: 'linear-gradient(135deg, #0B5D6B, #059669)',
                          color: '#FFFFFF',
                          fontSize: '0.72rem',
                          fontWeight: 800,
                        }}
                      >
                        Most Popular
                      </span>
                    )}

                    <h3 style={{ margin: '0 0 10px', fontSize: '1.18rem', fontWeight: 800 }}>{tier.name}</h3>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '1.85rem', fontWeight: 900, color: '#0B5D6B' }}>{tier.price}</span>
                      <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary, #64748B)', fontWeight: 700 }}>
                        ({tier.period})
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '24px' }}>
                      {tier.features.map((feat) => (
                        <div key={feat} style={{ display: 'flex', alignItems: 'start', gap: '8px', fontSize: '0.88rem', lineHeight: 1.45 }}>
                          <Check size={16} color="#059669" style={{ marginTop: '2px', flexShrink: 0 }} />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {tier.href ? (
                    <Link href={tier.href} className={tier.popular ? 'ccs-btn-primary' : 'ccs-btn-secondary'} style={{ width: '100%' }}>
                      <span>{tier.ctaLabel}</span>
                      <ArrowRight size={16} />
                    </Link>
                  ) : (
                    <button type="button" onClick={tier.action} className="ccs-btn-secondary" style={{ width: '100%' }}>
                      <span>{tier.ctaLabel}</span>
                      <ArrowRight size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <p style={{ textAlign: 'center', marginTop: '24px', fontSize: '0.86rem', color: 'var(--text-secondary, #475569)', fontStyle: 'italic' }}>
              Note: Milestone-based payments. You own 100% of the GitHub repository, database, and cloud infrastructure from Day 1.
            </p>
          </div>
        </section>

        {/* 6. FREQUENTLY ASKED QUESTIONS */}
        <section style={{ padding: '72px 20px', background: 'var(--bg-secondary, #F4FAFB)' }}>
          <div style={{ maxWidth: '880px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: '36px' }}>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  color: '#0B5D6B',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                }}
              >
                Frequently Asked Questions
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', fontWeight: 900 }}>
                Everything You Need to Know Before Owning Your Software
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="ccs-card"
                    style={{ padding: '18px 22px', cursor: 'pointer' }}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                      <strong style={{ fontSize: '1rem' }}>{item.q}</strong>
                      <ChevronDown
                        size={18}
                        style={{
                          transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 0.2s ease',
                          flexShrink: 0,
                          color: '#0B5D6B',
                        }}
                      />
                    </div>
                    {isOpen && (
                      <p style={{ margin: '12px 0 0', fontSize: '0.92rem', color: 'var(--text-secondary, #475569)', lineHeight: 1.65 }}>
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. FINAL CALL-TO-ACTION */}
        <section style={{ padding: '40px 20px 84px' }}>
          <div
            style={{
              maxWidth: '1160px',
              margin: '0 auto',
              borderRadius: '26px',
              padding: '44px 28px',
              background: 'linear-gradient(135deg, #073B46 0%, #0B5D6B 55%, #059669 100%)',
              color: '#FFFFFF',
              textAlign: 'center',
              boxShadow: '0 28px 60px -24px rgba(11, 93, 107, 0.55)',
            }}
          >
            <h2 style={{ margin: '0 0 12px', fontSize: 'clamp(1.65rem, 3.2vw, 2.45rem)', fontWeight: 900 }}>
              Ready to Replace Messy Spreadsheets &amp; Expensive SaaS Subscriptions?
            </h2>
            <p style={{ margin: '0 auto 28px', maxWidth: '680px', fontSize: '1.02rem', lineHeight: 1.65, opacity: 0.92 }}>
              Book a free 20-minute systems audit. Share your current workflows and we will show you how to automate,
              unify, and own your core business software.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '14px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setAppointmentModalOpen(true)}
                style={{
                  padding: '14px 26px',
                  borderRadius: '12px',
                  border: 'none',
                  background: '#FFFFFF',
                  color: '#0B5D6B',
                  fontWeight: 900,
                  fontSize: '0.96rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <Rocket size={17} />
                <span>Book Your Free Systems Audit</span>
              </button>
              <a
                href="https://wa.me/919876543210?text=Hi%20SapCod%2C%20I%20would%20like%20a%20Free%20Systems%20Audit%20for%20Custom%20Core%20Software."
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  padding: '14px 24px',
                  borderRadius: '12px',
                  border: '1.5px solid rgba(255,255,255,0.65)',
                  background: 'rgba(255,255,255,0.12)',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '0.96rem',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <MessageCircle size={17} />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <RelatedSolutionsStrip currentSlug="custom-core-software" />
      <Footer />

      <AppointmentModal
        isOpen={appointmentModalOpen}
        onClose={() => setAppointmentModalOpen(false)}
      />
    </div>
  );
}
