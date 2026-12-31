'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Calendar,
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  Globe,
  Layers,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { RelatedSolutionsStrip } from '@/components/ServiceSeoExtras';
import AppointmentModal from '@/components/AppointmentModal';
import { useCurrentTheme } from '@/components/remotion/RemotionPlayerCard';
import SeoHeroMotionGraphic from '@/components/SeoHeroMotionGraphic';
import {
  BILLING_CYCLES,
  BillingCycle,
  CurrencyCode,
  SeoPricingPlan,
  calculateTermPricing,
  getCycleMonths,
} from '@/lib/seo-pricing';

const FALLBACK_PLANS: SeoPricingPlan[] = [
  {
    slug: 'starter',
    name: 'Starter',
    base_monthly_inr: 11999,
    base_monthly_usd: 149,
    setup_fee_inr: 4999,
    setup_fee_usd: 59,
    publishing_bundle_inr: 2000,
    articles_per_month: 4,
    tracking_questions: 10,
    checks_per_month: 1,
    discount_3m_pct: 10,
    discount_6m_pct: 20,
    discount_12m_pct: 40,
    renewal_note:
      'Discounted rate applies to your initial 3/6/12-month term. Renewals are billed at the standard rate unless renewed on an active multi-month offer.',
  },
  {
    slug: 'growth',
    name: 'Growth',
    base_monthly_inr: 21999,
    base_monthly_usd: 269,
    setup_fee_inr: 7999,
    setup_fee_usd: 99,
    publishing_bundle_inr: 3500,
    articles_per_month: 8,
    tracking_questions: 20,
    checks_per_month: 2,
    discount_3m_pct: 10,
    discount_6m_pct: 20,
    discount_12m_pct: 40,
    renewal_note:
      'Discounted rate applies to your initial 3/6/12-month term. Renewals are billed at the standard rate unless renewed on an active multi-month offer.',
  },
  {
    slug: 'authority',
    name: 'Authority',
    base_monthly_inr: 34999,
    base_monthly_usd: 429,
    setup_fee_inr: 12999,
    setup_fee_usd: 159,
    publishing_bundle_inr: 5000,
    articles_per_month: 12,
    tracking_questions: 35,
    checks_per_month: 4,
    discount_3m_pct: 10,
    discount_6m_pct: 20,
    discount_12m_pct: 40,
    renewal_note:
      'Discounted rate applies to your initial 3/6/12-month term. Renewals are billed at the standard rate unless renewed on an active multi-month offer.',
  },
];

const PAIN_POINTS = [
  {
    title: 'Missing from Google & AI Answers',
    desc: 'People now ask Google, ChatGPT, and Perplexity before visiting a site. Old-style blog posts rarely show up in those answers.',
    icon: AlertTriangle,
  },
  {
    title: 'Wrong or Fake AI Writing',
    desc: 'Writing with raw AI tools can add wrong prices, made-up facts, or risky promises that hurt customer trust.',
    icon: ShieldCheck,
  },
  {
    title: 'Ads Keep Getting Expensive',
    desc: 'When you stop paying for ads, leads stop too. Helpful articles keep bringing new customers every month.',
    icon: TrendingUp,
  },
  {
    title: 'No Proof of Results',
    desc: 'Most agencies only tell you how many words they wrote—not whether customers actually find your business online.',
    icon: Lock,
  },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Learn Your Business',
    desc: 'We read your main website pages, note your real services and prices, and lock rules on what never to claim.',
  },
  {
    num: '02',
    title: 'Find Real Customer Questions',
    desc: 'We discover the exact "best", "cost", and "compare" questions your buyers type into Google every day.',
  },
  {
    num: '03',
    title: 'Write Clear, Helpful Articles',
    desc: 'Every article starts with a direct answer, simple tables, and FAQs—ready in Word (.docx) and text (.txt) files.',
  },
  {
    num: '04',
    title: 'Review & Publish',
    desc: 'Approve drafts in your dashboard (1 round of edits included). We can also upload them to your website for you.',
  },
  {
    num: '05',
    title: 'Monthly Results Report',
    desc: 'We check how often Google and AI apps mention your business and send a simple PDF & Word report each month.',
  },
];

const FEATURE_PILLARS = [
  {
    id: 'benefits',
    label: '1. Main Benefits',
    items: [
      {
        title: 'Easy-to-Read Answers',
        desc: 'Every article answers the customer’s question right at the top—so Google and AI apps pick your website first.',
        icon: Sparkles,
      },
      {
        title: 'Ready for Google Rich Results',
        desc: 'We add clean FAQ formatting so your site looks more helpful and trustworthy in search results.',
        icon: FileCheck2,
      },
      {
        title: 'Topics That Bring Buyers',
        desc: 'We focus on pricing, comparison, and "best option" questions that turn readers into paying customers.',
        icon: Search,
      },
      {
        title: 'Simple File Downloads',
        desc: 'Download every finished article as a ready-to-use Word or text file from your private dashboard.',
        icon: Layers,
      },
    ],
  },
  {
    id: 'guardrails',
    label: '2. Safe & Honest Content',
    items: [
      {
        title: 'Only Verified Facts',
        desc: 'Every article is checked against your real website info so no fake prices or false promises ever go live.',
        icon: ShieldCheck,
      },
      {
        title: 'Your Own Private Dashboard',
        desc: 'Only your team can see your articles, customer questions, visibility checks, and monthly reports.',
        icon: Lock,
      },
      {
        title: '1 Clear Edit Round',
        desc: 'Simple review rules keep delivery fast, quality consistent, and monthly pricing predictable.',
        icon: CheckCircle2,
      },
      {
        title: 'Honest Progress Tracking',
        desc: 'We show real monthly mentions clearly—never making fake promises of guaranteed #1 rankings.',
        icon: Globe,
      },
    ],
  },
  {
    id: 'growth',
    label: '3. How It Grows Your Business',
    items: [
      {
        title: 'Lower Ad Spend Over Time',
        desc: 'Good articles keep bringing free visitors and leads month after month—even without running extra ads.',
        icon: TrendingUp,
      },
      {
        title: 'Instant Customer Trust',
        desc: 'When people see your name recommended in Google and ChatGPT, they already trust you before calling.',
        icon: Bot,
      },
      {
        title: 'Save Time & Hiring Costs',
        desc: 'Get 4 to 12 researched articles every month without hiring full-time writers or chasing freelancers.',
        icon: Zap,
      },
    ],
  },
];

const FAQS = [
  {
    q: 'Why not just write articles myself using ChatGPT?',
    a: 'Free AI tools don’t check your real website facts, research what buyers are searching for, format FAQs for Google, or track whether your business actually appears in answers each month. We handle all of that for you.',
  },
  {
    q: 'How do the 10%, 20%, and 40% discounts work?',
    a: 'Pick a 3-month plan for 10% off, 6 months for 20% off, or 12 months for 40% off your first billing period. Standard monthly rates apply on renewal unless you renew on an active offer.',
  },
  {
    q: 'How does the promo code SAPCOD10 work?',
    a: 'SAPCOD10 gives you 10% off the one-time setup fee only. It cannot be combined on top of the 10%, 20%, or 40% plan discounts.',
  },
  {
    q: 'Do you guarantee #1 ranking on Google or ChatGPT?',
    a: 'No honest company can guarantee a fixed #1 spot because search and AI answers change often. We guarantee high-quality articles, clear formatting, 1 edit round, and honest monthly reports.',
  },
  {
    q: 'Is GST included in the shown price?',
    a: 'Shown prices are before GST. For Indian orders, 18% GST is added clearly on the Checkout page before you pay.',
  },
];

export default function SeoAiContentClient() {
  const [appointmentOpen, setAppointmentOpen] = useState(false);
  const [activePillar, setActivePillar] = useState('benefits');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [plans, setPlans] = useState<SeoPricingPlan[]>(FALLBACK_PLANS);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('12_months');
  const [currency, setCurrency] = useState<CurrencyCode>('INR');

  const theme = useCurrentTheme();
  const isDark = theme === 'dark';

  // Exact same theme palette & button tokens as /sebi-ra-ia-automation
  const surfaceBg = isDark ? '#071015' : '#FFFFFF';
  const mutedBg = isDark ? '#0C1A22' : '#F4FAFB';
  const cardBg = isDark ? '#0E1F28' : '#FFFFFF';
  const borderCol = isDark ? 'rgba(69, 196, 214, 0.2)' : '#E2ECEF';
  const headingCol = isDark ? '#F8FAFC' : '#0F172A';
  const bodyCol = isDark ? '#94A3B8' : '#475569';
  const tealCol = isDark ? '#45C4D6' : '#0B5D6B';
  const primaryBtnBg = '#0B5D6B';
  const primaryBtnText = '#FFFFFF';

  const selectedPillar =
    FEATURE_PILLARS.find((p) => p.id === activePillar) || FEATURE_PILLARS[0];

  useEffect(() => {
    fetch('/api/seo-agent/pricing')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.plans?.length) setPlans(d.plans);
      })
      .catch(() => {});
  }, []);

  const sym = currency === 'USD' ? '$' : '₹';
  const formatNum = (n: number) =>
    currency === 'USD'
      ? n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
      : n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

  const months = getCycleMonths(billingCycle);

  const scrollToPricing = () => {
    const el = document.getElementById('pricing');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div
      style={{
        background: surfaceBg,
        color: headingCol,
        minHeight: '100vh',
        position: 'relative',
        zIndex: 2,
        fontFamily: 'var(--font-primary)',
      }}
    >
      <Header
        onOpenAppointment={() => setAppointmentOpen(true)}
        onOpenQuote={() => {
          window.location.href = '/#quote-form';
        }}
      />

      <main>
        {/* 1. HERO SECTION */}
        <section style={{ padding: '120px 24px 68px', borderBottom: `1px solid ${borderCol}` }}>
          <div
            style={{
              maxWidth: '1240px',
              margin: '0 auto',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
              gap: '48px',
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
                  background: isDark ? 'rgba(69,196,214,0.14)' : '#E6F7FA',
                  border: `1px solid ${isDark ? 'rgba(69,196,214,0.3)' : '#C5ECF2'}`,
                  color: tealCol,
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  marginBottom: '18px',
                }}
              >
                <Sparkles size={15} />
                <span>Google &amp; AI Search Content Plan</span>
              </div>

              <h1
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: 'clamp(2.05rem, 3.4vw, 2.85rem)',
                  fontWeight: 700,
                  lineHeight: 1.14,
                  letterSpacing: '-0.02em',
                  color: headingCol,
                  margin: '0 0 18px',
                }}
              >
                Show Up on Google &amp; AI Answers — Automatically
              </h1>

              <p
                style={{
                  fontSize: '1.02rem',
                  lineHeight: 1.65,
                  color: bodyCol,
                  margin: '0 0 26px',
                  maxWidth: '540px',
                }}
              >
                We write clear, honest articles every month so customers find your business on
                Google, ChatGPT, and Perplexity—plus save up to{' '}
                <strong style={{ color: tealCol }}>40% off</strong> on 12-month plans.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '22px' }}>
                <button
                  type="button"
                  onClick={scrollToPricing}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '13px 22px',
                    borderRadius: '10px',
                    background: primaryBtnBg,
                    color: primaryBtnText,
                    fontWeight: 700,
                    fontSize: '0.92rem',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <span>View Plans &amp; Pricing</span>
                  <ArrowRight size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setAppointmentOpen(true)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '13px 20px',
                    borderRadius: '10px',
                    background: cardBg,
                    color: headingCol,
                    fontWeight: 700,
                    fontSize: '0.92rem',
                    border: `1px solid ${borderCol}`,
                    cursor: 'pointer',
                  }}
                >
                  <Calendar size={16} color={tealCol} />
                  <span>Book Strategy Call</span>
                </button>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', fontSize: '0.8rem', color: bodyCol, fontWeight: 600 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={15} color="#059669" /> Clear Answers &amp; FAQs
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={15} color="#059669" /> Only Real Facts
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={15} color="#059669" /> Simple Monthly Reports
                </span>
              </div>
            </div>

            <div>
              <SeoHeroMotionGraphic isDark={isDark} />
            </div>
          </div>
        </section>

        {/* 2. PAIN POINTS */}
        <section style={{ padding: '72px 24px', background: mutedBg, borderBottom: `1px solid ${borderCol}` }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 40px' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: tealCol, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '8px' }}>
                Why Traditional SEO &amp; DIY AI Fail
              </div>
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(1.6rem, 2.5vw, 2.1rem)', fontWeight: 700, margin: '0 0 10px', color: headingCol }}>
                Stop Losing High-Intent Buyers to Competitors in AI Answers
              </h2>
              <p style={{ fontSize: '0.96rem', color: bodyCol, margin: 0 }}>
                Generic blog posts and unverified AI prompts don’t earn citations from Google, ChatGPT, or Perplexity.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
              {PAIN_POINTS.map((p) => {
                const Icon = p.icon;
                return (
                  <div
                    key={p.title}
                    style={{
                      background: cardBg,
                      border: `1px solid ${borderCol}`,
                      borderRadius: '14px',
                      padding: '22px',
                    }}
                  >
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '10px',
                        background: isDark ? 'rgba(69,196,214,0.14)' : '#E6F7FA',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: '14px',
                      }}
                    >
                      <Icon size={18} color={tealCol} />
                    </div>
                    <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.02rem', fontWeight: 700, margin: '0 0 8px', color: headingCol }}>
                      {p.title}
                    </h3>
                    <p style={{ fontSize: '0.88rem', lineHeight: 1.55, color: bodyCol, margin: 0 }}>
                      {p.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. HOW IT WORKS */}
        <section style={{ padding: '72px 24px', borderBottom: `1px solid ${borderCol}` }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 40px' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: tealCol, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '8px' }}>
                How It Works
              </div>
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(1.6rem, 2.5vw, 2.1rem)', fontWeight: 700, margin: 0, color: headingCol }}>
                End-to-End SEO + AEO Content Workflow
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px' }}>
              {WORKFLOW_STEPS.map((st) => (
                <div
                  key={st.num}
                  style={{
                    background: cardBg,
                    border: `1px solid ${borderCol}`,
                    borderRadius: '14px',
                    padding: '20px',
                  }}
                >
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: tealCol, marginBottom: '8px' }}>
                    STEP {st.num}
                  </div>
                  <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '0.98rem', fontWeight: 700, margin: '0 0 8px', color: headingCol }}>
                    {st.title}
                  </h3>
                  <p style={{ fontSize: '0.84rem', lineHeight: 1.55, color: bodyCol, margin: 0 }}>
                    {st.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. INTERACTIVE FEATURE PILLARS */}
        <section style={{ padding: '72px 24px', background: mutedBg, borderBottom: `1px solid ${borderCol}` }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 30px' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: tealCol, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '8px' }}>
                Benefits &amp; Organizational Impact
              </div>
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(1.6rem, 2.5vw, 2.1rem)', fontWeight: 700, margin: 0, color: headingCol }}>
                Built to Compound Organic Pipeline &amp; Brand Authority
              </h2>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '28px' }}>
              {FEATURE_PILLARS.map((p) => {
                const active = p.id === activePillar;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActivePillar(p.id)}
                    style={{
                      padding: '11px 18px',
                      borderRadius: '12px',
                      border: active ? '1.5px solid #45C4D6' : `1px solid ${borderCol}`,
                      background: active ? (isDark ? 'rgba(69,196,214,0.16)' : '#E6F7FA') : cardBg,
                      color: active ? tealCol : bodyCol,
                      fontWeight: 700,
                      fontSize: '0.88rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      cursor: 'pointer',
                    }}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '18px' }}>
              {selectedPillar.items.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    style={{
                      background: cardBg,
                      border: `1px solid ${borderCol}`,
                      borderRadius: '14px',
                      padding: '22px',
                    }}
                  >
                    <Icon size={20} color={tealCol} style={{ marginBottom: '12px' }} />
                    <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1rem', fontWeight: 700, margin: '0 0 8px', color: headingCol }}>
                      {item.title}
                    </h3>
                    <p style={{ fontSize: '0.86rem', lineHeight: 1.55, color: bodyCol, margin: 0 }}>
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. TRANSPARENT TERM-BASED PRICING (Identical Style to /sebi-ra-ia-automation) */}
        <section id="pricing" style={{ padding: '72px 20px', borderBottom: `1px solid ${borderCol}` }}>
          <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', maxWidth: '760px', margin: '0 auto 24px' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 800, color: tealCol, letterSpacing: '0.08em' }}>
                TRANSPARENT TERM-BASED PRICING • UP TO 40% OFF
              </span>
              <h2 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.3rem)', fontWeight: 800, margin: '8px 0 10px', color: headingCol }}>
                Simple Flat Pricing. Save up to 40% with Multi-Month Terms.
              </h2>
              <p style={{ margin: 0, fontSize: '0.92rem', color: bodyCol }}>
                Choose a <strong>3-Month Plan</strong> for 10% off, <strong>6-Month Plan</strong> for 20% off, or <strong>12-Month Plan</strong> for an <strong>extra 40% discount</strong> on your initial billing term.
              </p>
            </div>

            {/* Billing Mode Selector */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '34px' }}>
              {BILLING_CYCLES.map((c) => {
                const active = billingCycle === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setBillingCycle(c.id)}
                    style={{
                      padding: '10px 18px',
                      borderRadius: '10px',
                      border: active ? '1.5px solid #45C4D6' : `1px solid ${borderCol}`,
                      background: active ? (isDark ? 'rgba(69,196,214,0.18)' : '#E6F7FA') : cardBg,
                      color: active ? tealCol : bodyCol,
                      fontWeight: 700,
                      fontSize: '0.84rem',
                      cursor: 'pointer',
                    }}
                  >
                    {c.label}{c.badge ? ` (${c.badge})` : ''}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setCurrency(currency === 'INR' ? 'USD' : 'INR')}
                style={{
                  padding: '10px 16px',
                  borderRadius: '10px',
                  border: `1px solid ${borderCol}`,
                  background: cardBg,
                  color: headingCol,
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                }}
              >
                {currency === 'INR' ? 'INR (₹)' : 'USD ($)'}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '20px', alignItems: 'stretch' }}>
              {plans.map((plan) => {
                const calc = calculateTermPricing(plan, billingCycle, false, null, currency);
                const isPopular = plan.slug === 'growth';
                const checkoutHref = `/checkout?service=seo-${plan.slug}&months=${months}`;
                return (
                  <div
                    key={plan.slug}
                    style={{
                      background: cardBg,
                      border: isPopular ? '2px solid #45C4D6' : `1px solid ${borderCol}`,
                      borderRadius: '18px',
                      padding: '28px 24px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      boxShadow: isPopular ? '0 20px 44px -16px rgba(11, 93, 107, 0.22)' : 'none',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                        <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: headingCol }}>
                          {plan.name}
                        </h3>
                        {isPopular && (
                          <span style={{ padding: '4px 10px', borderRadius: '999px', background: isDark ? 'rgba(69,196,214,0.16)' : '#E6F7FA', color: isDark ? '#45C4D6' : '#0B5D6B', fontSize: '0.68rem', fontWeight: 800 }}>
                            Most Popular
                          </span>
                        )}
                      </div>

                      <div style={{ marginBottom: '8px' }}>
                        {calc.discountPct > 0 && (
                          <div style={{ fontSize: '0.84rem', color: bodyCol, textDecoration: 'line-through', marginBottom: '2px' }}>
                            {sym}{formatNum(calc.baseMonthlyRate)} / month
                          </div>
                        )}
                        <span style={{ fontSize: '2.1rem', fontWeight: 800, color: tealCol }}>
                          {sym}{formatNum(calc.effectiveMonthlyRate)}
                        </span>{' '}
                        <span style={{ fontSize: '0.84rem', color: bodyCol }}>/ month</span>
                      </div>

                      <div style={{ padding: '8px 11px', borderRadius: '9px', background: mutedBg, border: `1px solid ${borderCol}`, fontSize: '0.78rem', fontWeight: 700, color: headingCol, marginBottom: '18px' }}>
                        Payable Now ({months}M Term):{' '}
                        <span style={{ color: '#059669' }}>{sym}{formatNum(calc.termSubscriptionSubtotal)}</span>
                        {calc.discountPct > 0 && ` (${calc.discountPct}% OFF Applied)`}
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '24px' }}>
                        {[
                          `${plan.articles_per_month} ready-to-publish articles every month`,
                          `${plan.tracking_questions} customer questions tracked`,
                          `${plan.checks_per_month} visibility check(s) every month`,
                          '1 round of edits per article',
                          'Monthly PDF + Word report',
                          `One-time setup fee: ${sym}${formatNum(calc.setupFeeOriginal)} (excl. GST)`,
                        ].map((f) => (
                          <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '0.86rem', color: headingCol }}>
                            <CheckCircle2 size={16} style={{ color: '#059669', flexShrink: 0, marginTop: '2px' }} />
                            <span>{f}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <Link
                        href={checkoutHref}
                        style={{
                          width: '100%',
                          padding: '12px',
                          borderRadius: '10px',
                          background: '#0B5D6B',
                          color: '#FFFFFF',
                          fontWeight: 700,
                          fontSize: '0.9rem',
                          textDecoration: 'none',
                          textAlign: 'center',
                        }}
                      >
                        Buy Now ({sym}{formatNum(calc.termSubscriptionSubtotal)}) &rarr;
                      </Link>
                      <button
                        type="button"
                        onClick={() => setAppointmentOpen(true)}
                        style={{
                          width: '100%',
                          padding: '10px',
                          borderRadius: '10px',
                          border: `1px solid ${borderCol}`,
                          background: 'transparent',
                          color: tealCol,
                          fontWeight: 700,
                          fontSize: '0.84rem',
                          cursor: 'pointer',
                        }}
                      >
                        Book Strategy Call / Free Consultation
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <p style={{ textAlign: 'center', fontSize: '0.8rem', color: bodyCol, marginTop: '22px' }}>
              Discounted rates apply to your initial 3/6/12-month billing term. Standard monthly rate applies on renewal unless renewed on an active multi-month offer. GST (18%) extra for Indian billing. Promo code <strong>SAPCOD10</strong> applies only to the one-time setup fee.
            </p>
          </div>
        </section>

        {/* 6. FAQ ACCORDION */}
        <section style={{ padding: '72px 24px', background: mutedBg, borderBottom: `1px solid ${borderCol}` }}>
          <div style={{ maxWidth: '860px', margin: '0 auto' }}>
            <h2 style={{ fontFamily: 'var(--font-heading)', textAlign: 'center', fontSize: 'clamp(1.6rem, 2.5vw, 2.1rem)', fontWeight: 700, margin: '0 0 28px', color: headingCol }}>
              Frequently Asked Questions
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {FAQS.map((f, idx) => {
                const open = openFaq === idx;
                return (
                  <div
                    key={f.q}
                    style={{
                      background: cardBg,
                      border: `1px solid ${borderCol}`,
                      borderRadius: '12px',
                      overflow: 'hidden',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? null : idx)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '16px 20px',
                        background: 'transparent',
                        border: 'none',
                        color: headingCol,
                        fontWeight: 700,
                        fontSize: '0.94rem',
                        textAlign: 'left',
                        cursor: 'pointer',
                        fontFamily: 'var(--font-primary)',
                      }}
                    >
                      <span>{f.q}</span>
                      <ChevronDown
                        size={18}
                        color={tealCol}
                        style={{
                          transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 0.2s ease',
                          flexShrink: 0,
                        }}
                      />
                    </button>
                    {open && (
                      <div style={{ padding: '0 20px 16px', fontSize: '0.88rem', lineHeight: 1.6, color: bodyCol }}>
                        {f.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <RelatedSolutionsStrip currentSlug="seo-ai-content" />
      </main>

      <Footer />
      <AppointmentModal isOpen={appointmentOpen} onClose={() => setAppointmentOpen(false)} />
    </div>
  );
}
