'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Calendar,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  ExternalLink,
  FileCheck2,
  Globe,
  Layers,
  Lock,
  MessageCircle,
  Server,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Zap,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { RelatedSolutionsStrip } from '@/components/ServiceSeoExtras';
import LeadMagnetCard from '@/components/LeadMagnetCard';
import AppointmentModal from '@/components/AppointmentModal';
import { useCurrentTheme } from '@/components/remotion/RemotionPlayerCard';
import SebiHeroMotionGraphic from '@/components/SebiHeroMotionGraphic';

const PAIN_POINTS = [
  {
    title: 'High Platform Commissions',
    desc: 'Paying 5%–15% revenue share to creator/basket platforms eats away ₹2L–₹10L+ of your hard-earned fees every year.',
    icon: AlertTriangle,
  },
  {
    title: 'Manual Onboarding Chaos',
    desc: 'Chasing clients for PAN, KRA verification, MITC eSign, and Risk Profiling wastes hours every week.',
    icon: UserCheck,
  },
  {
    title: 'Audit & Penalty Anxiety',
    desc: 'Missing a single research rationale, call recording, or 5-year message log can put your SEBI license at risk.',
    icon: ShieldCheck,
  },
  {
    title: 'Leaky Telegram Groups',
    desc: 'Expired clients staying in paid groups because you forgot to remove them manually.',
    icon: Lock,
  },
];

const AUTOPILOT_STEPS = [
  {
    num: '01',
    title: 'Client Pays on Your Link',
    desc: 'Instant GST invoice generated with automatic SEBI fee-cap validation and pro-rata refund support.',
  },
  {
    num: '02',
    title: 'Hard-Lock Compliance Gate',
    desc: 'System automatically triggers CVL KRA check, Risk Profiling (for IAs), and Digio Aadhaar eSign (MITC & Annexure B). Zero tips are sent until compliance is 100% complete.',
  },
  {
    num: '03',
    title: 'Auto-Access Granted',
    desc: 'Client receives their branded Portal login, WhatsApp opt-in, and a unique 1-time Telegram invite link.',
  },
  {
    num: '04',
    title: '1-Click Tip & AI Report',
    desc: 'Enter Stock, Entry, SL, and Target. AI generates a SEBI-compliant Research Report PDF, delivers it via WhatsApp/Telegram/Portal, and seals the record for 5 years.',
  },
  {
    num: '05',
    title: 'Auto-Renewal & Auto-Removal',
    desc: 'Automated reminders go out 7, 3, and 1 day before expiry. Non-renewing clients are automatically removed from Telegram/WhatsApp.',
  },
];

const FEATURE_PILLARS = [
  {
    id: 'compliance',
    label: '1. Bulletproof SEBI Compliance & Audit',
    badge: 'REG 25 READY',
    items: [
      {
        title: '5-Year Tamper-Proof Vault',
        desc: 'Every tip, report, WhatsApp, and Telegram log stored with timestamps and SHA-256 hashing on Indian servers.',
        icon: Lock,
      },
      {
        title: '1-Click Annual Audit Pack',
        desc: 'Export entire FY compliance data (PDF + CSV) in one click, plus a dedicated Read-Only Auditor Login for your CA/CS.',
        icon: FileCheck2,
      },
      {
        title: 'Auto-Updated Website Widgets',
        desc: 'Live Complaints Register (21-day SLA timer), monthly Annexure E table, and Investor Charter synced automatically to your site (with SCORES 2.0 & SMART ODR links).',
        icon: Globe,
      },
      {
        title: 'Staff Trade Pre-Clearance & Restricted List',
        desc: 'Built-in compliance desk to approve/block employee trades and track NISM/audit deadlines.',
        icon: ShieldCheck,
      },
    ],
  },
  {
    id: 'ai',
    label: '2. Exclusive AI & Execution Superpowers',
    badge: 'Unique USP',
    items: [
      {
        title: '1-Click AI Research Rationale Generator',
        desc: 'Turn a 2-line note or voice memo into a formatted, SEBI-compliant Research Report PDF with mandatory disclosures in 5 seconds.',
        icon: Bot,
      },
      {
        title: 'AI SEBI Ad-Code Guard',
        desc: 'Scan YouTube scripts, Instagram reels, and landing pages before posting to catch banned words ("Guaranteed", "Sure-shot") and avoid notices.',
        icon: ShieldCheck,
      },
      {
        title: '1-Click Broker Execution Links',
        desc: 'Let clients execute calls directly in Zerodha, Dhan, Angel One, or Upstox with pre-filled orders—at 0% commission.',
        icon: Zap,
      },
      {
        title: 'Live Auto-Tracking Performance Ledger',
        desc: 'Auto-detects Target/SL hits from live market feeds, sends instant client alerts, and updates your internal dashboard.',
        icon: TrendingUp,
      },
      {
        title: 'Cloud Call Recording Vault',
        desc: 'Auto-record client advisory calls (Exotel/Knowlarity/Twilio integration) and attach them directly to the client’s CRM profile for 5-year compliance.',
        icon: Server,
      },
    ],
  },
  {
    id: 'growth',
    label: '3. Growth, CRM & Delivery Engine',
    badge: '0% MARKUP',
    items: [
      {
        title: 'Direct Meta WhatsApp Cloud API',
        desc: 'Send alerts from your own verified business number with zero reseller markup and full delivery/read logs.',
        icon: MessageCircle,
      },
      {
        title: 'Built-in Affiliate & Referral Portal',
        desc: 'Let sub-brokers, influencers, and happy clients promote your plans with automated commission tracking.',
        icon: TrendingUp,
      },
      {
        title: 'Complete Enquiry CRM & Client Portal',
        desc: 'Manage leads, follow-ups, coupons, pro-rata refunds, and give clients a sleek branded dashboard.',
        icon: Layers,
      },
    ],
  },
];

const PRICING_TIERS = [
  {
    slug: 'sebi-starter',
    name: 'Starter (Solo RA/IA)',
    monthlyPrice: 2499,
    popular: false,
    features: [
      'Up to 50 Active Clients | 0% Revenue Share',
      '15-Day Full-Featured Free Trial Included',
      'Onboarding (CVL KRA + Digio eSign)',
      'Direct WhatsApp API + Auto Telegram',
      '5-Year Audit Vault & GST Invoicing',
    ],
  },
  {
    slug: 'sebi-growth',
    name: 'Growth Autopilot',
    monthlyPrice: 5999,
    popular: true,
    features: [
      'Up to 200 Active Clients | 0% Revenue Share',
      '15-Day Full-Featured Free Trial Included',
      'Everything in Starter +',
      '1-Click Annual Audit Pack + Auditor Read-Only Seat',
      'AI Research Report Generator & AI Ad-Code Guard',
      'Affiliate Portal & 1-Click Broker Execution Links',
    ],
  },
  {
    slug: 'sebi-enterprise',
    name: 'White-Label Enterprise',
    monthlyPrice: 12999,
    popular: false,
    features: [
      'Unlimited Clients | 0% Revenue Share',
      '15-Day Full-Featured Free Trial Included',
      'Everything in Growth +',
      'Custom Domain, Full White-Label Branding & Team Roles',
    ],
  },
];

const FAQS = [
  {
    q: 'Do you take any percentage cut from my subscription fees?',
    a: 'No. Payments go directly to your own Razorpay, Cashfree, or bank account. We charge a flat subscription fee with 0% revenue share.',
  },
  {
    q: 'How does the 15-Day Full-Featured Free Trial work?',
    a: 'You get full access to onboarding, tip delivery, AI research reports, and audit vault features for 15 days so you can test the complete workflow before committing.',
  },
  {
    q: 'What are the advance billing terms for Monthly, 6-Month, and Annual plans?',
    a: 'For Monthly billing, a minimum 3-month advance payment is required. For half-yearly billing, a minimum 6-month advance applies. If you choose Annual billing (12 months), you get an extra 15% discount on top.',
  },
  {
    q: 'Is my client data safe and SEBI Regulation 25 compliant?',
    a: 'Yes. All data is encrypted, stored strictly on Indian servers, and maintained with 5-year immutable SHA-256 audit logs as per SEBI Regulation 25.',
  },
  {
    q: 'What happens when a client’s subscription expires on Telegram or WhatsApp?',
    a: 'Automated renewal reminders are sent 7, 3, and 1 day before expiry. If the client does not renew, they are automatically removed from your paid Telegram group and WhatsApp broadcast.',
  },
  {
    q: 'Can I migrate my existing clients from Excel or another platform?',
    a: 'Yes. Our onboarding team helps import your active client list via CSV/Excel and sends them their portal & KYC sync links within 48 hours.',
  },
  {
    q: 'Can my CA or CS inspect compliance logs during an audit?',
    a: 'Yes. Growth and Enterprise plans include a dedicated Read-Only Auditor Seat plus a 1-Click Annual Audit Pack export (PDF + CSV).',
  },
  {
    q: 'Can I use my own domain and WhatsApp number?',
    a: 'Yes. You connect your own Meta WhatsApp Cloud API number, and on our Enterprise plan, the entire Client Portal runs on your own custom domain.',
  },
];

function formatINR(num: number): string {
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
}

export default function SebiRaIaPageClient() {
  const [isAppointmentOpen, setIsAppointmentOpen] = useState(false);
  const [activePillar, setActivePillar] = useState('compliance');
  const [billingMonths, setBillingMonths] = useState<3 | 6 | 12>(3);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const theme = useCurrentTheme();
  const isDark = theme === 'dark';

  const selectedPillar =
    FEATURE_PILLARS.find((p) => p.id === activePillar) || FEATURE_PILLARS[0];

  const surfaceBg = isDark ? '#071015' : '#FFFFFF';
  const mutedBg = isDark ? '#0C1A22' : '#F4FAFB';
  const cardBg = isDark ? '#0E1F28' : '#FFFFFF';
  const borderCol = isDark ? 'rgba(69, 196, 214, 0.2)' : '#E2ECEF';
  const headingCol = isDark ? '#F8FAFC' : '#0F172A';
  const bodyCol = isDark ? '#94A3B8' : '#475569';
  const tealCol = isDark ? '#45C4D6' : '#0B5D6B';

  const scrollToPricing = () => {
    const el = document.getElementById('pricing');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div style={{ background: surfaceBg, color: headingCol, minHeight: '100vh' }}>
      <Header
        onOpenAppointment={() => setIsAppointmentOpen(true)}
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
                <ShieldCheck size={15} />
                <span>Built Exclusively for SEBI Registered RAs &amp; IAs</span>
              </div>

              <h1
                style={{
                  fontSize: 'clamp(2.05rem, 3.4vw, 2.85rem)',
                  fontWeight: 800,
                  lineHeight: 1.14,
                  margin: '0 0 18px',
                  letterSpacing: '-0.028em',
                }}
              >
                Run Your Entire <span style={{ color: tealCol }}>SEBI RA / IA</span> Business on
                Autopilot — With <span style={{ color: '#059669' }}>0% Revenue Share</span>.
              </h1>

              <p style={{ fontSize: '1rem', color: bodyCol, lineHeight: 1.68, margin: '0 0 26px', maxWidth: '560px' }}>
                Automate client onboarding (CVL KRA + Digio eSign), GST invoicing, WhatsApp &amp;
                Telegram tip delivery, AI research reports, and 5-year SEBI audit trails—all from
                one white-label platform. Keep 100% of your subscription fees.
              </p>

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '26px' }}>
                <button
                  type="button"
                  onClick={() => setIsAppointmentOpen(true)}
                  style={{
                    padding: '13px 22px',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#0B5D6B',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: '0.92rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    boxShadow: '0 8px 20px -6px rgba(11, 93, 107, 0.35)',
                  }}
                >
                  <Calendar size={16} />
                  <span>Book a Free 15-Min Live Demo</span>
                </button>

                <a
                  href="https://raiademo.sapcod.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    padding: '13px 20px',
                    borderRadius: '10px',
                    border: '1.5px solid #45C4D6',
                    background: isDark ? 'rgba(69, 196, 214, 0.14)' : '#E6F7FA',
                    color: isDark ? '#45C4D6' : '#0B5D6B',
                    fontWeight: 800,
                    fontSize: '0.9rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    textDecoration: 'none',
                    whiteSpace: 'nowrap',
                    boxShadow: '0 8px 18px -8px rgba(69, 196, 214, 0.4)',
                  }}
                >
                  <ExternalLink size={16} />
                  <span>Try Live Demo</span>
                </a>

                <button
                  type="button"
                  onClick={scrollToPricing}
                  style={{
                    padding: '13px 20px',
                    borderRadius: '10px',
                    border: `1.5px solid ${borderCol}`,
                    background: cardBg,
                    color: headingCol,
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <CreditCard size={16} style={{ color: tealCol }} />
                  <span>View Plans &amp; 15-Day Free Trial</span>
                </button>
              </div>

              {/* Balanced 2x2 Trust Bar */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '10px', maxWidth: '540px' }}>
                {[
                  { icon: MessageCircle, label: 'Direct Meta WhatsApp API' },
                  { icon: FileCheck2, label: 'CVL KRA & Digio Integrated' },
                  { icon: Server, label: '100% Indian Servers' },
                  { icon: ShieldCheck, label: 'SEBI Reg. 25 Audit-Ready' },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        background: mutedBg,
                        border: `1px solid ${borderCol}`,
                        fontSize: '0.79rem',
                        fontWeight: 700,
                      }}
                    >
                      <Icon size={15} style={{ color: '#059669', flexShrink: 0 }} />
                      <span>{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <SebiHeroMotionGraphic isDark={isDark} />
            </div>
          </div>
        </section>

        {/* 2. PROBLEM SECTION (4 Pain Point Cards) */}
        <section style={{ padding: '72px 20px', background: mutedBg, borderBottom: `1px solid ${borderCol}` }}>
          <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', maxWidth: '760px', margin: '0 auto 42px' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 800, color: tealCol, letterSpacing: '0.08em' }}>
                THE HIDDEN COST OF FRAGMENTED TOOLS
              </span>
              <h2 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.3rem)', fontWeight: 800, margin: '8px 0 0' }}>
                Still Juggling 7 Different Tools and Losing 15% of Your Revenue?
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '18px' }}>
              {PAIN_POINTS.map((p) => {
                const Icon = p.icon;
                return (
                  <div
                    key={p.title}
                    style={{
                      background: cardBg,
                      border: `1px solid ${borderCol}`,
                      borderRadius: '16px',
                      padding: '24px',
                    }}
                  >
                    <div
                      style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: '10px',
                        background: '#FFF1F2',
                        color: '#E11D48',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: '14px',
                      }}
                    >
                      <Icon size={20} />
                    </div>
                    <h3 style={{ margin: '0 0 8px', fontSize: '1.08rem', fontWeight: 800 }}>{p.title}</h3>
                    <p style={{ margin: 0, fontSize: '0.88rem', color: bodyCol, lineHeight: 1.6 }}>{p.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. HOW IT WORKS (5-Step Visual Autopilot Flow) */}
        <section style={{ padding: '72px 20px', borderBottom: `1px solid ${borderCol}` }}>
          <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 44px' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 800, color: tealCol, letterSpacing: '0.08em' }}>
                HOW IT WORKS
              </span>
              <h2 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.3rem)', fontWeight: 800, margin: '8px 0 0' }}>
                From Payment to 5-Year Audit — Completely Hands-Free
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
              {AUTOPILOT_STEPS.map((st) => (
                <div
                  key={st.num}
                  style={{
                    background: mutedBg,
                    border: `1px solid ${borderCol}`,
                    borderRadius: '16px',
                    padding: '22px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '36px',
                      height: '36px',
                      borderRadius: '10px',
                      background: '#0B5D6B',
                      color: '#FFFFFF',
                      fontWeight: 800,
                      fontSize: '0.85rem',
                    }}
                  >
                    {st.num}
                  </span>
                  <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800 }}>{st.title}</h3>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: bodyCol, lineHeight: 1.6 }}>{st.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. CORE & "GAME-CHANGER" FEATURES (3-Pillar Clean Grid — No Sparkles Icon) */}
        <section style={{ padding: '72px 20px', background: mutedBg, borderBottom: `1px solid ${borderCol}` }}>
          <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', maxWidth: '760px', margin: '0 auto 32px' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 800, color: tealCol, letterSpacing: '0.08em' }}>
                CORE &amp; GAME-CHANGER FEATURES
              </span>
              <h2 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.3rem)', fontWeight: 800, margin: '8px 0 0' }}>
                Everything You Need to Scale — Plus Features No One Else Offers
              </h2>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '28px' }}>
              {FEATURE_PILLARS.map((pillar) => {
                const active = pillar.id === activePillar;
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    onClick={() => setActivePillar(pillar.id)}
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
                    <span>{pillar.label}</span>
                    {pillar.badge === 'Unique USP' && (
                      <span style={{ padding: '2px 8px', borderRadius: '999px', background: '#ECFDF5', color: '#059669', fontSize: '0.68rem', fontWeight: 800 }}>
                        Unique USP
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '18px' }}>
              {selectedPillar.items.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    style={{
                      background: cardBg,
                      border: `1px solid ${borderCol}`,
                      borderRadius: '16px',
                      padding: '24px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '10px',
                          background: isDark ? 'rgba(69,196,214,0.14)' : '#E6F7FA',
                          color: tealCol,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Icon size={18} />
                      </div>
                      <span style={{ padding: '3px 10px', borderRadius: '999px', background: '#ECFDF5', color: '#059669', fontSize: '0.68rem', fontWeight: 700 }}>
                        {selectedPillar.badge}
                      </span>
                    </div>
                    <h3 style={{ margin: 0, fontSize: '1.06rem', fontWeight: 800 }}>{item.title}</h3>
                    <p style={{ margin: 0, fontSize: '0.87rem', color: bodyCol, lineHeight: 1.6 }}>{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. TRANSPARENT PRICING SECTION */}
        <section id="pricing" style={{ padding: '72px 20px', borderBottom: `1px solid ${borderCol}` }}>
          <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', maxWidth: '760px', margin: '0 auto 24px' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 800, color: tealCol, letterSpacing: '0.08em' }}>
                TRANSPARENT PRICING • 15-DAY FULL-FEATURED FREE TRIAL
              </span>
              <h2 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.3rem)', fontWeight: 800, margin: '8px 0 10px' }}>
                Simple Flat Pricing. Keep 100% of Your Hard-Earned Fees.
              </h2>
              <p style={{ margin: 0, fontSize: '0.92rem', color: bodyCol }}>
                Start with a <strong>15-Day Full-Featured Free Trial</strong>. Monthly billing requires a 3-month advance, Half-Yearly requires 6 months advance, and Annual billing gives an <strong>extra 15% discount</strong>.
              </p>
            </div>

            {/* Billing Mode Selector */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '34px' }}>
              {(
                [
                  { months: 3 as const, label: 'Monthly (Min. 3 Months Advance)' },
                  { months: 6 as const, label: 'Half-Yearly (Min. 6 Months Advance)' },
                  { months: 12 as const, label: 'Annual Billing (Save 15% Extra)' },
                ] as const
              ).map((b) => {
                const active = billingMonths === b.months;
                return (
                  <button
                    key={b.months}
                    type="button"
                    onClick={() => setBillingMonths(b.months)}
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
                    {b.label}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '20px', alignItems: 'stretch' }}>
              {PRICING_TIERS.map((tier) => {
                const effectiveMonthly =
                  billingMonths === 12 ? Math.round(tier.monthlyPrice * 0.85) : tier.monthlyPrice;
                const totalAdvance =
                  billingMonths === 12
                    ? Math.round(tier.monthlyPrice * 12 * 0.85)
                    : tier.monthlyPrice * billingMonths;

                return (
                  <div
                    key={tier.slug}
                    style={{
                      background: cardBg,
                      border: tier.popular ? '2px solid #45C4D6' : `1px solid ${borderCol}`,
                      borderRadius: '18px',
                      padding: '28px 24px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      boxShadow: tier.popular ? '0 20px 44px -16px rgba(11, 93, 107, 0.22)' : 'none',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                        <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>{tier.name}</h3>
                        {tier.popular && (
                          <span style={{ padding: '4px 10px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.68rem', fontWeight: 800 }}>
                            Most Popular
                          </span>
                        )}
                      </div>

                      <div style={{ marginBottom: '8px' }}>
                        <span style={{ fontSize: '2.1rem', fontWeight: 800, color: tealCol }}>{formatINR(effectiveMonthly)}</span>{' '}
                        <span style={{ fontSize: '0.84rem', color: bodyCol }}>/ month</span>
                      </div>

                      <div style={{ padding: '8px 11px', borderRadius: '9px', background: mutedBg, border: `1px solid ${borderCol}`, fontSize: '0.78rem', fontWeight: 700, color: headingCol, marginBottom: '18px' }}>
                        Payable Now ({billingMonths}M Advance):{' '}
                        <span style={{ color: '#059669' }}>{formatINR(totalAdvance)}</span>
                        {billingMonths === 12 && ' (15% OFF Applied)'}
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '24px' }}>
                        {tier.features.map((f) => (
                          <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '0.86rem' }}>
                            <CheckCircle2 size={16} style={{ color: '#059669', flexShrink: 0, marginTop: '2px' }} />
                            <span>{f}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <Link
                        href={`/checkout?service=${encodeURIComponent(tier.slug)}&months=${billingMonths}`}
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
                        Buy Now ({formatINR(totalAdvance)}) &rarr;
                      </Link>
                      <button
                        type="button"
                        onClick={() => setIsAppointmentOpen(true)}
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
                        Book Demo / 15-Day Free Trial
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Customise Service & Dedicated Enterprise Showcase */}
            <div
              style={{
                marginTop: '34px',
                borderRadius: '20px',
                border: `1px solid ${isDark ? 'rgba(69, 196, 214, 0.35)' : 'rgba(11, 93, 107, 0.18)'}`,
                background: isDark
                  ? 'linear-gradient(135deg, rgba(11, 93, 107, 0.24) 0%, rgba(15, 23, 42, 0.96) 55%, rgba(69, 196, 214, 0.1) 100%)'
                  : 'linear-gradient(135deg, #F4FAFB 0%, #FFFFFF 52%, #E6F7FA 100%)',
                boxShadow: isDark
                  ? '0 20px 50px -24px rgba(0, 0, 0, 0.6)'
                  : '0 20px 50px -24px rgba(11, 93, 107, 0.18)',
                overflow: 'hidden',
                position: 'relative',
              }}
            >
              {/* Top Accent Bar */}
              <div
                style={{
                  height: '4px',
                  width: '100%',
                  background: 'linear-gradient(90deg, #0B5D6B 0%, #45C4D6 50%, #059669 100%)',
                }}
              />

              <div
                style={{
                  padding: '30px 28px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                  gap: '26px',
                  alignItems: 'center',
                }}
              >
                {/* Left: Value Proposition & Custom Capabilities */}
                <div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '5px 12px',
                      borderRadius: '999px',
                      background: isDark ? 'rgba(69, 196, 214, 0.14)' : '#E6F7FA',
                      border: `1px solid ${isDark ? 'rgba(69, 196, 214, 0.3)' : 'rgba(69, 196, 214, 0.5)'}`,
                      color: tealCol,
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      letterSpacing: '0.06em',
                      marginBottom: '12px',
                    }}
                  >
                    <span
                      style={{
                        width: '7px',
                        height: '7px',
                        borderRadius: '50%',
                        background: '#059669',
                        boxShadow: '0 0 0 3px rgba(5, 150, 105, 0.2)',
                      }}
                    />
                    DEDICATED ENTERPRISE &amp; BESPOKE BUILD
                  </div>

                  <h3
                    style={{
                      margin: '0 0 10px',
                      fontSize: 'clamp(1.28rem, 2.2vw, 1.62rem)',
                      fontWeight: 800,
                      lineHeight: 1.22,
                      color: headingCol,
                    }}
                  >
                    Need Custom Features or a{' '}
                    <span style={{ color: tealCol }}>Dedicated Enterprise Setup?</span>
                  </h3>

                  <p
                    style={{
                      margin: '0 0 18px',
                      fontSize: '0.92rem',
                      lineHeight: 1.6,
                      color: bodyCol,
                    }}
                  >
                    Partner directly with <strong>SapCod Innovation Lab</strong> to tailor modules,
                    broker APIs, or white-label workflows around your exact SEBI RA/IA business model.
                  </p>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                      gap: '10px',
                    }}
                  >
                    {[
                      { icon: Zap, title: 'Custom Broker & Algo Bridges', sub: 'Zerodha, Dhan, Upstox, Angel' },
                      { icon: Server, title: 'Dedicated Indian Cloud DB', sub: 'Isolated Mumbai servers' },
                      { icon: Globe, title: 'Full White-Label Domain', sub: '100% your brand identity' },
                      { icon: ShieldCheck, title: '48-Hr Guided Migration', sub: 'Excel, Telegram & Gateways' },
                    ].map((item) => {
                      const ItemIcon = item.icon;
                      return (
                        <div
                          key={item.title}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '10px',
                            padding: '10px 12px',
                            borderRadius: '11px',
                            background: isDark ? 'rgba(15, 23, 42, 0.65)' : 'rgba(255, 255, 255, 0.85)',
                            border: `1px solid ${borderCol}`,
                          }}
                        >
                          <div
                            style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '8px',
                              background: isDark ? 'rgba(69, 196, 214, 0.14)' : '#E6F7FA',
                              color: tealCol,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              marginTop: '1px',
                            }}
                          >
                            <ItemIcon size={15} />
                          </div>
                          <div>
                            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: headingCol, lineHeight: 1.25 }}>
                              {item.title}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: bodyCol, marginTop: '2px' }}>
                              {item.sub}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Right: High-Converting Direct Architect Action Panel */}
                <div
                  style={{
                    padding: '22px',
                    borderRadius: '16px',
                    background: isDark ? 'rgba(15, 23, 42, 0.9)' : '#FFFFFF',
                    border: `1px solid ${isDark ? 'rgba(69, 196, 214, 0.3)' : '#D5E9EE'}`,
                    boxShadow: isDark
                      ? '0 12px 30px -16px rgba(0,0,0,0.5)'
                      : '0 12px 30px -16px rgba(11, 93, 107, 0.15)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: tealCol, letterSpacing: '0.06em' }}>
                      DIRECT ARCHITECT ACCESS
                    </span>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        padding: '3px 9px',
                        borderRadius: '999px',
                        background: isDark ? 'rgba(5, 150, 105, 0.18)' : '#ECFDF5',
                        color: '#059669',
                      }}
                    >
                      Avg. Reply &lt; 15 mins
                    </span>
                  </div>

                  {/* Mini KPI Strip */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: '8px',
                      padding: '10px',
                      borderRadius: '10px',
                      background: isDark ? 'rgba(11, 93, 107, 0.16)' : '#F4FAFB',
                      border: `1px solid ${borderCol}`,
                      textAlign: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.92rem', fontWeight: 800, color: headingCol }}>48 Hrs</div>
                      <div style={{ fontSize: '0.68rem', color: bodyCol }}>Go-Live SLA</div>
                    </div>
                    <div style={{ borderLeft: `1px solid ${borderCol}`, borderRight: `1px solid ${borderCol}` }}>
                      <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#059669' }}>0% Cut</div>
                      <div style={{ fontSize: '0.68rem', color: bodyCol }}>Rev Share</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.92rem', fontWeight: 800, color: tealCol }}>15 Days</div>
                      <div style={{ fontSize: '0.68rem', color: bodyCol }}>Free Trial</div>
                    </div>
                  </div>

                  {/* Primary & Secondary CTAs */}
                  <button
                    type="button"
                    onClick={() => setIsAppointmentOpen(true)}
                    style={{
                      width: '100%',
                      padding: '13px 18px',
                      borderRadius: '11px',
                      border: 'none',
                      background: 'linear-gradient(135deg, #0B5D6B 0%, #0E7485 100%)',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: '0.92rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      boxShadow: '0 10px 22px -10px rgba(11, 93, 107, 0.65)',
                    }}
                  >
                    <Calendar size={16} />
                    Contact SapCod Directly
                    <ArrowRight size={15} />
                  </button>

                  <a
                    href="https://wa.me/917838020709?text=Hi%20SapCod%20Innovation%20Lab%2C%20I%20need%20a%20customized%20SEBI%20RA%2FIA%20plan."
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      width: '100%',
                      padding: '11px 16px',
                      borderRadius: '11px',
                      border: `1px solid ${isDark ? 'rgba(5, 150, 105, 0.4)' : '#A7F3D0'}`,
                      background: isDark ? 'rgba(5, 150, 105, 0.14)' : '#ECFDF5',
                      color: isDark ? '#34D399' : '#059669',
                      fontWeight: 700,
                      fontSize: '0.88rem',
                      textDecoration: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                    }}
                  >
                    <MessageCircle size={16} />
                    Chat on WhatsApp Now
                  </a>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      fontSize: '0.73rem',
                      color: bodyCol,
                      textAlign: 'center',
                    }}
                  >
                    <CheckCircle2 size={13} color="#059669" />
                    No obligation • Free SEBI architecture &amp; compliance walkthrough
                  </div>
                </div>
              </div>
            </div>

            <p style={{ textAlign: 'center', fontSize: '0.84rem', color: bodyCol, marginTop: '20px', fontStyle: 'italic' }}>
              Note: Digio eSign, CVL KRA, and Meta WhatsApp API actuals are billed directly at cost—zero markup from Sapcod.
            </p>
          </div>
        </section>

        {/* LEAD MAGNET: FREE 2026 SEBI RA/IA COMPLIANCE CHECKLIST */}
        <LeadMagnetCard />

        {/* 6. PRACTICAL FAQ ACCORDION */}
        <section style={{ padding: '72px 20px', background: mutedBg, borderBottom: `1px solid ${borderCol}` }}>
          <div style={{ maxWidth: '880px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: '36px' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 800, color: tealCol, letterSpacing: '0.08em' }}>
                FREQUENTLY ASKED QUESTIONS
              </span>
              <h2 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', fontWeight: 800, margin: '8px 0 0' }}>
                Practical Questions Every RA &amp; IA Asks Before Starting
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    style={{
                      background: cardBg,
                      border: isOpen ? '1.5px solid #45C4D6' : `1px solid ${borderCol}`,
                      borderRadius: '14px',
                      overflow: 'hidden',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      style={{
                        width: '100%',
                        padding: '18px 20px',
                        background: 'none',
                        border: 'none',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                        textAlign: 'left',
                        fontWeight: 700,
                        fontSize: '0.96rem',
                        color: headingCol,
                        cursor: 'pointer',
                      }}
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        size={18}
                        style={{
                          flexShrink: 0,
                          color: tealCol,
                          transform: isOpen ? 'rotate(180deg)' : 'none',
                          transition: 'transform 0.2s ease',
                        }}
                      />
                    </button>
                    {isOpen && (
                      <div style={{ padding: '0 20px 18px', fontSize: '0.9rem', color: bodyCol, lineHeight: 1.6 }}>
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. FINAL CALL-TO-ACTION */}
        <section style={{ padding: '72px 20px' }}>
          <div
            style={{
              maxWidth: '1080px',
              margin: '0 auto',
              background: 'linear-gradient(135deg, #0B5D6B 0%, #084853 100%)',
              color: '#FFFFFF',
              borderRadius: '24px',
              padding: '48px 28px',
              textAlign: 'center',
            }}
          >
            <h2 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.3rem)', fontWeight: 800, margin: '0 0 12px', color: '#FFFFFF' }}>
              Ready to Put Your SEBI RA/IA Business on Autopilot?
            </h2>
            <p style={{ maxWidth: '640px', margin: '0 auto 28px', fontSize: '1rem', color: '#E6F7FA', lineHeight: 1.6 }}>
              Stop losing money to commissions and stop worrying about SEBI audits. Let Sapcod handle the tech while you focus on research.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setIsAppointmentOpen(true)}
                style={{
                  padding: '13px 24px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#FFFFFF',
                  color: '#0B5D6B',
                  fontWeight: 800,
                  fontSize: '0.95rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                }}
              >
                <Zap size={17} />
                <span>Schedule Your Free Demo Now</span>
              </button>

              <a
                href="https://raiademo.sapcod.com/"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  padding: '13px 22px',
                  borderRadius: '10px',
                  border: '1.5px solid rgba(255, 255, 255, 0.85)',
                  background: 'rgba(255, 255, 255, 0.12)',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '0.95rem',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <ExternalLink size={17} />
                <span>Try Live Demo</span>
              </a>

              <a
                href="https://wa.me/917838020709?text=Hi%20SapCod%20Innovation%20Lab%2C%20I%20want%20to%20learn%20more%20about%20the%20SEBI%20RA%2FIA%20Autopilot%20platform."
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  padding: '13px 22px',
                  borderRadius: '10px',
                  border: '1.5px solid #45C4D6',
                  background: 'rgba(69, 196, 214, 0.14)',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <MessageCircle size={17} />
                <span>Chat on WhatsApp</span>
                <ArrowRight size={15} />
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Visible SEO FAQ Section (Matches FAQPage JSON-LD for Google Rich Results) */}
      <section
        id="sebi-faq"
        aria-label="Frequently Asked Questions about SEBI RA and IA Automation Software"
        style={{ padding: '56px 20px 24px', maxWidth: '1080px', margin: '0 auto' }}
      >
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <span
            style={{
              fontSize: '0.74rem',
              fontWeight: 800,
              color: '#0B5D6B',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
            }}
          >
            SEBI RA &amp; IA Compliance FAQ
          </span>
          <h2 style={{ fontSize: 'clamp(1.5rem, 2.8vw, 2.15rem)', fontWeight: 800, margin: '8px 0 8px' }}>
            Frequently Asked Questions — SEBI RA &amp; IA Automation Software
          </h2>
          <p style={{ maxWidth: '680px', margin: '0 auto', fontSize: '0.94rem', color: '#475569' }}>
            Everything Indian Research Analysts and Investment Advisers need to know about 0%-commission onboarding, CVL KRA KYC, Digio Aadhaar eSign, and SEBI Reg 25(3) audit readiness.
          </p>
        </div>

        <div style={{ display: 'grid', gap: '12px' }}>
          {[
            {
              q: 'Does SapCod charge any revenue share or commission on my SEBI RA/IA advisory fees?',
              a: 'No. SapCod charges 0% revenue share. You keep 100% of your subscriber fees via your own Razorpay or Cashfree merchant account.',
            },
            {
              q: 'How does automated CVL KRA and Digio Aadhaar eSign onboarding work?',
              a: 'New subscribers complete PAN/KRA verification, risk profiling, and Digio Aadhaar eSign on the 12-page MITC agreement automatically in under 2 minutes.',
            },
            {
              q: 'How long are trade calls, research rationales, and audit logs stored?',
              a: 'All timestamps, KYC records, signed MITC agreements, GST invoices, and broadcast logs are preserved in a tamper-proof 5-year SEBI Reg 25(3) audit vault.',
            },
            {
              q: 'Can I broadcast research alerts automatically to WhatsApp and Telegram?',
              a: 'Yes. Verified active subscribers automatically receive compliant WhatsApp and Telegram trade calls with expiry-based auto-removal.',
            },
            {
              q: 'Is white-label custom domain deployment available for SEBI RA/IA firms?',
              a: 'Yes. Our White-Label Enterprise plan deploys the complete platform on your own domain, branding, email SMTP, and payment gateway keys.',
            },
          ].map((item) => (
            <details
              key={item.q}
              style={{
                padding: '16px 20px',
                borderRadius: '14px',
                border: '1px solid #E2ECEF',
                background: '#FFFFFF',
                boxShadow: '0 4px 14px rgba(11, 93, 107, 0.04)',
              }}
            >
              <summary
                style={{
                  fontSize: '0.96rem',
                  fontWeight: 800,
                  color: '#0F172A',
                  cursor: 'pointer',
                  listStyle: 'none',
                }}
              >
                {item.q}
              </summary>
              <p style={{ margin: '10px 0 0', fontSize: '0.9rem', color: '#475569', lineHeight: 1.65 }}>
                {item.a}
              </p>
            </details>
          ))}
        </div>

        <div
          style={{
            marginTop: '20px',
            padding: '16px 20px',
            borderRadius: '14px',
            background: '#F4FAFB',
            border: '1px solid #C5ECF2',
            fontSize: '0.88rem',
            color: '#334155',
            lineHeight: 1.6,
            textAlign: 'center',
          }}
        >
          Looking for custom trading automation too? Explore our{' '}
          <a href="/services/auto-trading-strategy" style={{ color: '#0B5D6B', fontWeight: 700 }}>
            Algorithmic Trading Software Development
          </a>{' '}
          and{' '}
          <a href="/blog" style={{ color: '#0B5D6B', fontWeight: 700 }}>
            SEBI Compliance Engineering Guides
          </a>
          , or call/WhatsApp our desk directly at{' '}
          <a href="tel:+917838020709" style={{ color: '#0B5D6B', fontWeight: 800 }}>
            +91 7838020709
          </a>
          .
        </div>
      </section>

      <RelatedSolutionsStrip currentSlug="auto-trading-strategy" />
      <Footer />

      <AppointmentModal
        isOpen={isAppointmentOpen}
        onClose={() => setIsAppointmentOpen(false)}
      />
    </div>
  );
}
