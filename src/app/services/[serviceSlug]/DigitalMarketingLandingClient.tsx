'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bot,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Layers,
  Lock,
  MessageCircle,
  Palette,
  Rocket,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { RelatedSolutionsStrip } from '@/components/ServiceSeoExtras';
import AppointmentModal from '@/components/AppointmentModal';
import RemotionPlayerCard from '@/components/remotion/RemotionPlayerCard';
import { GeoGrowthComposition } from '@/components/remotion/GeoGrowthComposition';
import type { ServiceCategoryDef } from '@/lib/seo-data';

interface Props {
  service: ServiceCategoryDef;
}

export default function DigitalMarketingLandingClient({ service }: Props) {
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [activePillar, setActivePillar] = useState<'all' | 'p1' | 'p2' | 'p3'>('all');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const scrollToPricing = () => {
    const el = document.getElementById('pricing-plans');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const problems = [
    {
      icon: BarChart3,
      title: 'Vanity Metrics Over Revenue',
      desc: 'Impressions, reach, and likes don’t pay bills—yet most agencies never track actual Cost Per Acquisition (CPA) or ROAS.',
    },
    {
      icon: Clock,
      title: 'Massive Lead Leakage',
      desc: 'Agencies deliver leads in a sheet, but slow manual follow-ups kill 60%+ of hot prospects before your sales team even calls.',
    },
    {
      icon: Layers,
      title: 'Disconnected Branding & Ads',
      desc: 'Hiring one studio for branding and another for ads creates weak landing pages and high ad costs.',
    },
    {
      icon: Search,
      title: 'Invisible on AI Search',
      desc: 'Traditional SEO alone isn’t enough anymore—your competitors are getting recommended on ChatGPT, Gemini, and Google AI Overviews.',
    },
  ];

  const steps = [
    {
      num: '01',
      icon: Palette,
      title: 'Brand Positioning & Conversion Assets',
      desc: 'We craft your visual identity, messaging, and high-converting landing pages engineered to turn traffic into leads.',
    },
    {
      num: '02',
      icon: Target,
      title: 'Omnichannel Demand Generation',
      desc: 'Launch precision-targeted Meta, Google, LinkedIn, and YouTube campaigns alongside SEO + AI Search (GEO) optimization.',
    },
    {
      num: '03',
      icon: Bot,
      title: '30-Second AI WhatsApp & CRM Qualification',
      desc: 'Every incoming lead gets an instant automated WhatsApp response, qualification questions, and direct calendar booking—zero lead leakage.',
    },
    {
      num: '04',
      icon: TrendingUp,
      title: 'Live 24/7 ROI Optimization',
      desc: 'Track every rupee spent and earned on your real-time dashboard while we continuously A/B test creatives and scale winning funnels.',
    },
  ];

  const pillars = [
    {
      id: 'p1' as const,
      title: 'Pillar 1: Brand Identity & High-Converting Creative Studio',
      badge: 'Conversion Creative',
      exclusive: false,
      items: [
        {
          name: 'Complete Brand Kit & Positioning',
          desc: 'Logo systems, typography, brand guidelines, pitch decks, and market positioning that commands premium pricing.',
        },
        {
          name: 'Conversion-Focused Web & Landing Pages',
          desc: 'Fast, persuasive funnels built specifically to maximize ad conversion rates (CRO).',
        },
        {
          name: 'Scroll-Stopping Video & Ad Creatives',
          desc: 'High-retention Reels, UGC-style ad scripts, motion graphics, and performance carousels designed to beat ad fatigue.',
        },
      ],
    },
    {
      id: 'p2' as const,
      title: 'Pillar 2: Exclusive Tech & AI Growth Superpowers',
      badge: 'Sapcod Exclusive',
      exclusive: true,
      items: [
        {
          name: 'Live 24/7 Client ROI Dashboard',
          desc: 'Real-time visibility into Ad Spend, CPL, Qualified Leads, Pipeline Value, and ROAS—no waiting for month-end PDFs.',
        },
        {
          name: 'Automated WhatsApp & CRM Lead Engine',
          desc: 'Instant lead capture, AI-powered WhatsApp follow-ups, drip nurturing, and automated appointment booking.',
        },
        {
          name: 'SEO + GEO (Generative Engine Optimization)',
          desc: 'Rank on Google’s Page 1 and get cited inside ChatGPT, Gemini, and Perplexity AI answers.',
        },
        {
          name: 'Compliance-Safe Marketing (FinTech & Regulated Niches)',
          desc: 'Specialized ad copy and funnel workflows built for Finance, SEBI RAs/IAs, Tech, and B2B brands.',
        },
      ],
    },
    {
      id: 'p3' as const,
      title: 'Pillar 3: Performance Marketing & Scaling Engine',
      badge: 'Paid Acquisition',
      exclusive: false,
      items: [
        {
          name: 'Meta & Instagram Growth Ads',
          desc: 'Full-funnel awareness, retargeting, and lead/purchase campaigns with weekly creative testing.',
        },
        {
          name: 'Google Search, Shopping & YouTube Ads',
          desc: 'Capture high-intent buyers actively searching for your products or services.',
        },
        {
          name: 'LinkedIn B2B & Authority Funnels',
          desc: 'Executive personal branding and targeted ABM campaigns for high-ticket B2B deals.',
        },
      ],
    },
  ];

  const pricingTiers = [
    {
      name: 'Brand Launchpad',
      price: '₹29,999',
      period: '/ month',
      popular: false,
      ctaLabel: 'Start Brand Launchpad',
      href: '/checkout?service=digital-marketing-branding',
      features: [
        'Brand Identity Refresh & Messaging Guide',
        '12 High-Converting Posts / Reels per month',
        'Meta Ads Campaign Setup & Management',
        'Local SEO & Google Business Profile Optimization',
        'Bi-Weekly Strategy Call',
      ],
    },
    {
      name: 'Growth & Performance Autopilot',
      price: '₹59,999',
      period: '/ month',
      popular: true,
      ctaLabel: 'Launch Growth Autopilot',
      href: '/checkout?service=digital-marketing-branding',
      features: [
        'Everything in Brand Launchpad +',
        'Omnichannel Ads (Meta + Google Search/YouTube)',
        '1 High-Converting Landing Page + CRO Testing',
        'Automated WhatsApp & CRM Lead Qualification Funnel',
        'Live 24/7 ROI & Revenue Dashboard',
        'SEO + AI Search (GEO) Optimization',
      ],
    },
    {
      name: 'Scale & Dominance Enterprise',
      price: '₹1,19,999',
      period: '/ month',
      popular: false,
      ctaLabel: 'Book Enterprise Audit',
      action: () => setAppointmentModalOpen(true),
      features: [
        'Everything in Growth Autopilot +',
        'Complete Brand Identity, Pitch Decks & Custom Video/UGC Production',
        'Full-Funnel Ads (Meta, Google, LinkedIn, YouTube)',
        'Custom AI Sales Agent & Deep CRM Integrations',
        'Dedicated Growth Strategist & Weekly Executive Reviews',
      ],
    },
  ];

  const faqs = [
    {
      q: 'Do I retain 100% ownership of my ad accounts, creatives, and data?',
      a: 'Yes. All ad accounts, pixels, domains, and creative assets stay in your name. You never lose your data.',
    },
    {
      q: 'How is Sapcod different from regular digital marketing agencies?',
      a: 'Regular agencies stop at running ads and sending monthly PDFs. We build the complete revenue engine—brand positioning, landing pages, ads, instant WhatsApp/CRM lead qualification, and a live 24/7 ROI dashboard.',
    },
    {
      q: 'Do you have long-term lock-in contracts?',
      a: 'No. We work on transparent monthly retainers because our results and live dashboard speak for themselves.',
    },
    {
      q: 'How soon can we launch our first campaign?',
      a: 'Brand audit, funnel setup, WhatsApp automation, and your first set of high-converting ad creatives go live within 7–10 working days.',
    },
  ];

  const visiblePillars = activePillar === 'all' ? pillars : pillars.filter((p) => p.id === activePillar);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary, #FFFFFF)', color: 'var(--text-primary, #0F172A)' }}>
      <style>{`
        .dmb-card {
          background: var(--bg-secondary, #FFFFFF);
          border: 1px solid var(--border-color, #D5E9EE);
          border-radius: 20px;
          transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
        }
        .dmb-card:hover {
          transform: translateY(-4px);
          border-color: #45C4D6;
          box-shadow: 0 22px 44px -24px rgba(11, 93, 107, 0.28);
        }
        .dmb-slider {
          -webkit-appearance: none;
          appearance: none;
          width: 100%;
          height: 8px;
          border-radius: 999px;
          background: linear-gradient(90deg, #0B5D6B, #45C4D6);
          outline: none;
          cursor: pointer;
        }
        .dmb-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: #FFFFFF;
          border: 3px solid #0B5D6B;
          box-shadow: 0 4px 12px rgba(11, 93, 107, 0.35);
          cursor: pointer;
        }
        .dmb-btn-primary {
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
        .dmb-btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 18px 34px -12px rgba(11, 93, 107, 0.72);
        }
        .dmb-btn-secondary {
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
        .dmb-btn-secondary:hover {
          background: rgba(69, 196, 214, 0.2);
          transform: translateY(-2px);
        }
        @keyframes pulseRing {
          0%, 100% { box-shadow: 0 0 0 0 rgba(5, 150, 105, 0.35); }
          50% { box-shadow: 0 0 0 8px rgba(5, 150, 105, 0); }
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
                <span>Performance Branding + AI-Powered Growth Engine</span>
              </div>

              <h1
                style={{
                  margin: '0 0 18px',
                  fontSize: 'clamp(2rem, 4.1vw, 3.25rem)',
                  fontWeight: 900,
                  lineHeight: 1.12,
                  letterSpacing: '-0.02em',
                }}
              >
                Stop Paying for Likes. Build a Brand That Generates{' '}
                <span
                  style={{
                    background: 'linear-gradient(135deg, #0B5D6B 0%, #059669 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  Predictable Revenue
                </span>
                .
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
                Most agencies sell vanity metrics and dump raw leads in a spreadsheet. Sapcod combines premium brand
                identity, high-ROAS Meta &amp; Google Ads, AI Search (GEO), and automated WhatsApp/CRM
                funnels—tracked on a live 24/7 ROI dashboard.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '26px' }}>
                <button type="button" onClick={() => setAppointmentModalOpen(true)} className="dmb-btn-primary">
                  <span>Book a Free Growth Audit Call</span>
                  <ArrowRight size={17} />
                </button>
                <button type="button" onClick={scrollToPricing} className="dmb-btn-secondary">
                  <span>View Growth Plans</span>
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
                  { icon: ShieldCheck, label: '100% Ad Account Ownership' },
                  { icon: Activity, label: 'Live 24/7 ROI Dashboard' },
                  { icon: Lock, label: 'Zero Lock-In Contracts' },
                  { icon: Bot, label: 'WhatsApp & CRM Automation Included' },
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

            {/* Live Advanced Motion Graphics */}
            <div style={{ borderRadius: '20px', overflow: 'hidden', border: '1px solid var(--border-color, #D5E9EE)', boxShadow: '0 24px 50px -24px rgba(11, 93, 107, 0.28)' }}>
              <RemotionPlayerCard
                component={GeoGrowthComposition}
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
                Why Most Agencies Fail
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                Tired of Burning Ad Budgets With Agencies That Hide Behind PDF Reports?
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(255px, 1fr))', gap: '20px' }}>
              {problems.map((p) => {
                const Icon = p.icon;
                return (
                  <div key={p.title} className="dmb-card" style={{ padding: '24px' }}>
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

        {/* 3. OUR 4-STEP GROWTH SYSTEM */}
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
                Our 4-Step Growth System
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                How Sapcod Turns Strangers Into High-Ticket Customers on Autopilot
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(255px, 1fr))', gap: '20px' }}>
              {steps.map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.num} className="dmb-card" style={{ padding: '24px', position: 'relative' }}>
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

        {/* 4. CORE & "UNFAIR ADVANTAGE" SERVICES */}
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
                Core &amp; Unfair Advantage Services
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                Full-Stack Branding &amp; Performance — Plus Tech No Regular Agency Offers
              </h2>
            </div>

            {/* Interactive Pillar Filter Tabs */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '32px' }}>
              {[
                { id: 'all' as const, label: 'All 3 Pillars' },
                { id: 'p1' as const, label: 'Brand & Creative Studio' },
                { id: 'p2' as const, label: 'Sapcod Exclusive AI Tech' },
                { id: 'p3' as const, label: 'Performance & Scaling' },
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
                  className="dmb-card"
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

        {/* 5. TRANSPARENT RETAINER PRICING */}
        <section id="pricing-plans" style={{ padding: '72px 20px', background: 'var(--bg-primary, #FFFFFF)' }}>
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
                Transparent Retainer Pricing
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                Transparent Growth Plans. Zero Hidden Ad Markups.
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '22px', alignItems: 'stretch' }}>
              {pricingTiers.map((tier) => (
                <div
                  key={tier.name}
                  className="dmb-card"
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
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginBottom: '20px' }}>
                      <span style={{ fontSize: '2.1rem', fontWeight: 900, color: '#0B5D6B' }}>{tier.price}</span>
                      <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary, #64748B)', fontWeight: 700 }}>
                        {tier.period}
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
                    <Link href={tier.href} className={tier.popular ? 'dmb-btn-primary' : 'dmb-btn-secondary'} style={{ width: '100%' }}>
                      <span>{tier.ctaLabel}</span>
                      <ArrowRight size={16} />
                    </Link>
                  ) : (
                    <button type="button" onClick={tier.action} className="dmb-btn-secondary" style={{ width: '100%' }}>
                      <span>{tier.ctaLabel}</span>
                      <ArrowRight size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <p style={{ textAlign: 'center', marginTop: '24px', fontSize: '0.86rem', color: 'var(--text-secondary, #475569)', fontStyle: 'italic' }}>
              Note: Ad spend is paid directly by you to Meta/Google—100% transparency with zero hidden markups.
            </p>
          </div>
        </section>

        {/* 7. FREQUENTLY ASKED QUESTIONS */}
        <section style={{ padding: '72px 20px' }}>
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
                Everything You Need to Know Before Scaling
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="dmb-card"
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

        {/* 8. FINAL CALL-TO-ACTION */}
        <section style={{ padding: '20px 20px 84px' }}>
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
              Ready to Turn Your Marketing Into a Predictable Growth Engine?
            </h2>
            <p style={{ margin: '0 auto 28px', maxWidth: '680px', fontSize: '1.02rem', lineHeight: 1.65, opacity: 0.92 }}>
              Book a free 20-minute strategy audit. We will review your current brand, ads, and funnel—and show you
              exact leaks you can fix immediately.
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
                <span>Book Your Free Growth Audit</span>
              </button>
              <a
                href="https://wa.me/919876543210?text=Hi%20SapCod%2C%20I%20would%20like%20a%20Free%20Growth%20Audit%20for%20Digital%20Marketing%20%26%20Branding."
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

      <RelatedSolutionsStrip currentSlug="digital-marketing-branding" />
      <Footer />

      <AppointmentModal
        isOpen={appointmentModalOpen}
        onClose={() => setAppointmentModalOpen(false)}
      />
    </div>
  );
}
