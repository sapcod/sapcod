'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Code2,
  Cpu,
  CreditCard,
  Gauge,
  LayoutDashboard,
  Lock,
  MessageCircle,
  Rocket,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Webhook,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { RelatedSolutionsStrip } from '@/components/ServiceSeoExtras';
import AppointmentModal from '@/components/AppointmentModal';
import RemotionPlayerCard from '@/components/remotion/RemotionPlayerCard';
import { SaaSEdgeComposition } from '@/components/remotion/SaaSEdgeComposition';
import type { ServiceCategoryDef } from '@/lib/seo-data';

interface Props {
  service: ServiceCategoryDef;
}

export default function WebSaaSLandingClient({ service }: Props) {
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [activePillar, setActivePillar] = useState<'all' | 'p1' | 'p2' | 'p3'>('all');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const scrollToPricing = () => {
    const el = document.getElementById('pricing-packages');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const problems = [
    {
      icon: Clock,
      title: 'Endless 6-Month Timelines',
      desc: 'Traditional agencies drag simple MVPs for months, causing you to miss market windows and burn runway.',
    },
    {
      icon: Lock,
      title: 'No-Code Vendor Lock-In',
      desc: 'Cheap no-code tools trap your business with rising monthly fees, poor performance, and zero code ownership.',
    },
    {
      icon: TrendingUp,
      title: 'Pretty Sites That Don’t Convert',
      desc: 'Developers build pages without sales psychology, SEO, or CRM integration—leaving you with traffic that never buys.',
    },
    {
      icon: CreditCard,
      title: 'Missing Monetization Basics',
      desc: 'Most agencies deliver a half-baked UI without real subscription billing, GST invoicing, WhatsApp alerts, or role-based security.',
    },
  ];

  const sprintSteps = [
    {
      num: 'Week 1',
      icon: LayoutDashboard,
      title: 'Architecture & Interactive Prototype',
      desc: 'We map user flows, database schema, monetization logic, and lock down a clickable UI/UX design.',
    },
    {
      num: 'Week 2',
      icon: Cpu,
      title: 'Core Engineering & AI Modules',
      desc: 'Rapid full-stack build using Next.js, Node/Python, and cloud databases—plus custom AI features or workflows.',
    },
    {
      num: 'Week 3',
      icon: Webhook,
      title: 'Payments, GST & Automation Wiring',
      desc: 'Seamless integration of Razorpay/Cashfree subscriptions, auto GST invoices, WhatsApp Cloud API, and CRM webhooks.',
    },
    {
      num: 'Week 4',
      icon: Rocket,
      title: 'QA, Speed Optimization & Handover',
      desc: 'Rigorous security testing, 90+ PageSpeed tuning, live deployment on your cloud, and 100% GitHub code handover.',
    },
  ];

  const pillars = [
    {
      id: 'p1' as const,
      title: 'Pillar 1: High-Converting Web & Brand Platforms',
      badge: 'Web Platforms',
      exclusive: false,
      items: [
        {
          name: 'Conversion-Engineered Business Websites',
          desc: 'Ultra-fast Next.js/React sites designed to rank on Google & AI Search and convert visitors into booked calls.',
        },
        {
          name: 'Custom Client Portals & Dashboards',
          desc: 'Branded portals for agencies, consultants, FinTechs, and B2B firms with role-based access and live reporting.',
        },
        {
          name: 'Interactive Tools & Calculators',
          desc: 'Custom ROI calculators, quote builders, and lead magnets that double your website’s conversion rate.',
        },
      ],
    },
    {
      id: 'p2' as const,
      title: 'Pillar 2: Exclusive SaaS & AI Superpowers',
      badge: 'Sapcod Exclusive',
      exclusive: true,
      items: [
        {
          name: '30-Day Investor-Ready SaaS MVP',
          desc: 'Go from concept to paying beta users in 4 weeks with multi-tenant architecture, auth, and admin controls.',
        },
        {
          name: 'AI-Native Features Baked In',
          desc: 'Integrate custom LLM agents, RAG knowledge bots, automated PDF/report generators, and smart workflow automation.',
        },
        {
          name: 'Day-1 India Monetization Stack',
          desc: 'Pre-engineered Razorpay/Cashfree/Stripe billing, automated GST invoicing, pro-rata upgrades, and affiliate tracking.',
        },
        {
          name: 'Zero Lock-In & Clean Codebase',
          desc: '100% IP ownership on your own GitHub & cloud (AWS/Vercel/DigitalOcean) with full documentation.',
        },
      ],
    },
    {
      id: 'p3' as const,
      title: 'Pillar 3: Integrations, Automation & Scale',
      badge: 'Enterprise Scale',
      exclusive: false,
      items: [
        {
          name: 'Deep API & Third-Party Integrations',
          desc: 'Seamless wiring with Meta WhatsApp Cloud API, Telegram bots, Digio eSign, CVL KRA, broker APIs, and CRMs.',
        },
        {
          name: 'Performance & Security Hardening',
          desc: 'SSL, RBAC security, automated backups, and sub-second page loads built to handle high traffic.',
        },
        {
          name: 'Dedicated Post-Launch Growth Support',
          desc: 'Optional transparent SLA retainers for feature iterations, scaling, and 24/7 uptime monitoring.',
        },
      ],
    },
  ];

  const pricingTiers = [
    {
      name: 'High-Converting Business Web',
      price: 'Starts at ₹49,999',
      period: 'One-Time',
      popular: false,
      ctaLabel: 'Start Business Web',
      href: '/checkout?service=web-saas-development',
      features: [
        'Custom Next.js / React Design (Up to 8 Pages)',
        'Mobile-First UI + 90+ Speed Optimization',
        'Technical SEO & AI Search (GEO) Ready',
        'WhatsApp & CRM Lead Capture Integration',
        'Delivery in 10–14 Days',
      ],
    },
    {
      name: 'Rapid SaaS MVP Launch',
      price: 'Starts at ₹1,99,999',
      period: 'One-Time',
      popular: true,
      ctaLabel: 'Launch SaaS MVP in 30 Days',
      href: '/checkout?service=web-saas-development',
      features: [
        'Complete Multi-Tenant SaaS Architecture',
        'User Auth, Client Portal & Super Admin Panel',
        'Razorpay/Stripe Subscriptions + Auto GST Invoicing',
        '1 Core AI Feature or Automation Workflow',
        '100% Source Code & Cloud Handover in 30 Days',
      ],
    },
    {
      name: 'Custom Enterprise & FinTech Platform',
      price: 'Custom Quote',
      period: 'Starts at ₹3,99,999+',
      popular: false,
      ctaLabel: 'Book Architecture Call',
      action: () => setAppointmentModalOpen(true),
      features: [
        'Complex Custom Web Apps, Portals & Marketplaces',
        'Deep API Integrations (Digio, KRA, Broker APIs, Cloud Telephony)',
        'Custom AI Agents, Audit Trails & Enterprise Security',
        'Dedicated Tech Lead + Post-Launch Scaling Retainer',
      ],
    },
  ];

  const faqs = [
    {
      q: 'Will I own 100% of the source code and intellectual property?',
      a: 'Yes. Everything is pushed directly to your GitHub repository and deployed on your own cloud account. You have 100% ownership with zero vendor lock-in.',
    },
    {
      q: 'What tech stack do you use?',
      a: 'We build on modern, battle-tested stacks—Next.js, React, TypeScript, Tailwind CSS, Node.js, Python/FastAPI, and PostgreSQL—ensuring high speed, security, and easy hiring as you scale.',
    },
    {
      q: 'How do you deliver a full SaaS MVP in 30 days?',
      a: 'We combine AI-accelerated engineering with our pre-tested, production-grade modules for authentication, Indian GST billing, WhatsApp APIs, and admin dashboards—so we spend time on your unique product logic instead of reinventing the wheel.',
    },
    {
      q: 'Do you provide maintenance and feature updates after launch?',
      a: 'Yes. Every project includes 30 days of free post-launch bug support, after which you can opt for a flexible monthly growth retainer or manage it with your in-house team.',
    },
  ];

  const visiblePillars = activePillar === 'all' ? pillars : pillars.filter((p) => p.id === activePillar);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary, #FFFFFF)', color: 'var(--text-primary, #0F172A)' }}>
      <style>{`
        .wsd-card {
          background: var(--bg-secondary, #FFFFFF);
          border: 1px solid var(--border-color, #D5E9EE);
          border-radius: 20px;
          transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
        }
        .wsd-card:hover {
          transform: translateY(-4px);
          border-color: #45C4D6;
          box-shadow: 0 22px 44px -24px rgba(11, 93, 107, 0.28);
        }
        .wsd-btn-primary {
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
        .wsd-btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 18px 34px -12px rgba(11, 93, 107, 0.72);
        }
        .wsd-btn-secondary {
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
        .wsd-btn-secondary:hover {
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
                <span>AI-Accelerated Web &amp; SaaS Engineering</span>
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
                Launch Your High-Converting Website or Revenue-Ready SaaS in{' '}
                <span
                  style={{
                    background: 'linear-gradient(135deg, #0B5D6B 0%, #059669 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  30 Days
                </span>{' '}
                — Not 6 Months.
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
                Stop burning months and lakhs on bloated agencies or rigid no-code tools. Sapcod engineers fast,
                scalable web apps and AI-native SaaS products with built-in Indian payments, GST invoicing, WhatsApp
                automation, and 100% source code ownership.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '26px' }}>
                <button type="button" onClick={() => setAppointmentModalOpen(true)} className="wsd-btn-primary">
                  <span>Book a Free Tech &amp; Architecture Call</span>
                  <ArrowRight size={17} />
                </button>
                <button type="button" onClick={scrollToPricing} className="wsd-btn-secondary">
                  <span>View Pricing Packages</span>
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
                  { icon: Code2, label: '100% Source Code & IP Ownership' },
                  { icon: Rocket, label: '30-Day Rapid MVP Delivery' },
                  { icon: CreditCard, label: 'India-Ready Billing & GST Stack' },
                  { icon: Gauge, label: '90+ Core Web Vitals Speed' },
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

            {/* Live Advanced Production SaaS Motion Graphics */}
            <div style={{ borderRadius: '20px', overflow: 'hidden', border: '1px solid var(--border-color, #D5E9EE)', boxShadow: '0 24px 50px -24px rgba(11, 93, 107, 0.28)' }}>
              <RemotionPlayerCard
                component={SaaSEdgeComposition}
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
                Why Most Dev Projects Fail
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                Tired of Delayed Launches, Broken Code, and Agencies That Don&apos;t Understand Business?
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(255px, 1fr))', gap: '20px' }}>
              {problems.map((p) => {
                const Icon = p.icon;
                return (
                  <div key={p.title} className="wsd-card" style={{ padding: '24px' }}>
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

        {/* 3. OUR 4-STEP RAPID LAUNCH PROCESS */}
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
                Our 4-Step Rapid Launch Process
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                From Idea to Live, Revenue-Generating Product in 4 Focused Sprints
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(255px, 1fr))', gap: '20px' }}>
              {sprintSteps.map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.num} className="wsd-card" style={{ padding: '24px' }}>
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
                      <span style={{ fontSize: '0.82rem', fontWeight: 900, padding: '4px 10px', borderRadius: '999px', background: 'rgba(11, 93, 107, 0.1)', color: '#0B5D6B' }}>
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
                Full-Stack Engineering — With Built-In Business &amp; AI Superpowers
              </h2>
            </div>

            {/* Interactive Pillar Filter Tabs */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '32px' }}>
              {[
                { id: 'all' as const, label: 'All 3 Pillars' },
                { id: 'p1' as const, label: 'Web & Brand Platforms' },
                { id: 'p2' as const, label: 'Sapcod Exclusive SaaS & AI' },
                { id: 'p3' as const, label: 'Integrations & Scale' },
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
                  className="wsd-card"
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

        {/* 5. TRANSPARENT PRICING PACKAGES */}
        <section id="pricing-packages" style={{ padding: '72px 20px' }}>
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
                Transparent Pricing Packages
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                Clear Scope. Fixed Milestones. Zero Hidden Surprises.
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '22px', alignItems: 'stretch' }}>
              {pricingTiers.map((tier) => (
                <div
                  key={tier.name}
                  className="wsd-card"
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
                    <Link href={tier.href} className={tier.popular ? 'wsd-btn-primary' : 'wsd-btn-secondary'} style={{ width: '100%' }}>
                      <span>{tier.ctaLabel}</span>
                      <ArrowRight size={16} />
                    </Link>
                  ) : (
                    <button type="button" onClick={tier.action} className="wsd-btn-secondary" style={{ width: '100%' }}>
                      <span>{tier.ctaLabel}</span>
                      <ArrowRight size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <p style={{ textAlign: 'center', marginTop: '24px', fontSize: '0.86rem', color: 'var(--text-secondary, #475569)', fontStyle: 'italic' }}>
              Note: 100% source code, domain, and cloud infrastructure stay in your name from Day 1. Milestone-based payments available.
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
                Everything You Need to Know Before Building
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="wsd-card"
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
              Ready to Build a Product That Scales and Sells From Day One?
            </h2>
            <p style={{ margin: '0 auto 28px', maxWidth: '680px', fontSize: '1.02rem', lineHeight: 1.65, opacity: 0.92 }}>
              Book a free 20-minute architecture &amp; scope call. We will map out your tech stack, exact timeline, and
              fastest path to launch.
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
                <span>Book Your Free Tech Call</span>
              </button>
              <a
                href="https://wa.me/919876543210?text=Hi%20SapCod%2C%20I%20would%20like%20to%20discuss%20a%20Web%20%2F%20SaaS%20Development%20project."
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

      <RelatedSolutionsStrip currentSlug="web-saas-development" />
      <Footer />

      <AppointmentModal
        isOpen={appointmentModalOpen}
        onClose={() => setAppointmentModalOpen(false)}
      />
    </div>
  );
}
