'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  Check,
  ChevronDown,
  Cpu,
  FlaskConical,
  Gauge,
  Layers,
  Lock,
  MessageCircle,
  Network,
  RefreshCw,
  Rocket,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Webhook,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { RelatedSolutionsStrip } from '@/components/ServiceSeoExtras';
import AppointmentModal from '@/components/AppointmentModal';
import RemotionPlayerCard from '@/components/remotion/RemotionPlayerCard';
import { AlgoTradingComposition } from '@/components/remotion/AlgoTradingComposition';
import type { ServiceCategoryDef } from '@/lib/seo-data';

interface Props {
  service: ServiceCategoryDef;
}

export default function AlgoTradingLandingClient({ service }: Props) {
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const scrollToBrokers = () => {
    const el = document.getElementById('broker-ecosystem');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const problems = [
    {
      icon: Gauge,
      title: 'Costly Slippage on No-Code Platforms',
      desc: 'Shared cloud platforms suffer 1–3 second delays during volatile openings and expiry spikes—destroying your strategy’s real edge.',
    },
    {
      icon: AlertTriangle,
      title: 'Crash-Prone Freelance Scripts',
      desc: 'Cheap scripts freeze on broker API timeouts, miss partial fills, or leave naked option legs open when WebSockets disconnect.',
    },
    {
      icon: ShieldAlert,
      title: 'Zero Capital Protection (No Kill-Switch)',
      desc: 'A single infinite order loop or sudden flash crash can wipe out months of profits without hard-coded MTM loss limits.',
    },
    {
      icon: Lock,
      title: 'Strategy IP Leakage Risk',
      desc: 'Uploading your proprietary logic to third-party marketplaces or shared servers puts your hard-earned edge at risk.',
    },
  ];

  const capabilities = [
    {
      icon: Cpu,
      title: 'Custom Strategy Automation (Options, Futures, Equity & MCX)',
      badge: null,
      exclusive: false,
      desc: 'Code complex multi-leg option selling/hedging, Greeks-based adjustments, scalping, positional, or indicator-based systems in Python/Node/C++.',
    },
    {
      icon: Webhook,
      title: 'TradingView, AmiBroker & Chartink Ultra-Fast Bridges',
      badge: 'Sub-Second',
      exclusive: false,
      desc: 'Sub-second webhook receivers that convert your PineScript or AFL signals into verified multi-broker orders with zero manual intervention.',
    },
    {
      icon: ShieldCheck,
      title: 'Multi-Layer Risk Kill-Switch & RMS Engine',
      badge: 'Capital Protection',
      exclusive: true,
      desc: 'Hard-coded Max Daily MTM Loss, Trailing Profit Lock, Max Order-per-Second guard, and 1-Click Panic Square-Off via Web Dashboard or Telegram/WhatsApp.',
    },
    {
      icon: RefreshCw,
      title: 'Self-Healing Execution & Auto-Login',
      badge: 'Sapcod Exclusive',
      exclusive: true,
      desc: 'Automated 8:45 AM TOTP broker session refresh, WebSocket auto-reconnect, partial-fill handling, and instant Telegram/WhatsApp trade logs.',
    },
    {
      icon: Layers,
      title: 'Multi-Account Copy Trading & Prop-Desk Terminal',
      badge: '5 to 100+ Accounts',
      exclusive: false,
      desc: 'Execute one master signal across 5 to 100+ client/family/prop accounts simultaneously with custom lot multipliers and per-account risk limits.',
    },
    {
      icon: FlaskConical,
      title: 'Realistic Backtesting & Live Paper Trading Sandbox',
      badge: null,
      exclusive: false,
      desc: 'Test strategies on historical NSE/MCX data with real slippage, STT, and brokerage—then validate live in Paper Trading mode before risking real capital.',
    },
  ];

  const brokers = [
    'Zerodha Kite',
    'Dhan',
    'Angel One SmartAPI',
    'Fyers',
    'Upstox',
    'Shoonya (Finvasia)',
    'Flattrade',
    'AliceBlue',
    'Interactive Brokers',
    'Binance / Delta (Crypto)',
  ];

  const infraHighlights = [
    {
      icon: Server,
      title: 'Static IP & AWS Mumbai (ap-south-1)',
      desc: 'Low-latency private cloud deployment with dedicated Static IP aligned with modern Indian broker & exchange algo standards.',
    },
    {
      icon: Lock,
      title: 'Strict NDA & 100% IP Ownership',
      desc: 'Your strategy logic never touches our servers. Full code, database, and keys live exclusively on your private VPS/cloud.',
    },
    {
      icon: Activity,
      title: 'Real-Time Live Monitoring Dashboard',
      desc: 'Track live MTM, open positions, order book status, margin usage, and toggle strategies ON/OFF from mobile or desktop.',
    },
  ];

  const lifecycleSteps = [
    {
      num: '01',
      icon: Lock,
      title: 'NDA & Logic Blueprint',
      desc: 'We sign a strict NDA, document your exact entry, exit, adjustment, and risk rules, and finalize broker API architecture.',
    },
    {
      num: '02',
      icon: Terminal,
      title: 'Core Engine & Kill-Switch Coding',
      desc: 'Build your modular strategy engine, self-healing order manager, auto-login scheduler, and live MTM control dashboard.',
    },
    {
      num: '03',
      icon: FlaskConical,
      title: 'Historical Backtest & Paper Trading Validation',
      desc: 'Run realistic slippage-adjusted backtests and execute live-market Paper Trading to verify 100% rule accuracy.',
    },
    {
      num: '04',
      icon: Rocket,
      title: 'Private Server Deployment & Live Handover',
      desc: 'Deploy on your AWS Mumbai / Static IP VPS, monitor live market runs together, and hand over 100% source code.',
    },
  ];

  const pricingTiers = [
    {
      name: 'Single Strategy / TradingView Bridge',
      price: 'Starts at ₹39,999',
      subPrice: 'One-Time • Delivery: 7–10 Days',
      popular: false,
      ctaLabel: 'Automate Single Strategy',
      href: '/checkout?service=auto-trading-strategy',
      features: [
        '1 Custom Strategy OR TradingView-to-Broker Webhook Bridge',
        'Single Indian Broker API Integration + Auto-Login',
        'Basic MTM Stop-Loss & Telegram/WhatsApp Trade Alerts',
        'Deployed on Your Private VPS + 100% Source Code',
      ],
    },
    {
      name: 'Pro Multi-Leg Algo + Kill-Switch Dashboard',
      price: 'Starts at ₹99,999',
      subPrice: 'One-Time • Delivery: 2–3 Weeks',
      popular: true,
      ctaLabel: 'Build Pro Algo System',
      href: '/checkout?service=auto-trading-strategy',
      features: [
        'Complex Multi-Leg Options / Futures / Adjustment Logic',
        'Web Control Dashboard + 1-Click Panic Kill-Switch',
        'Self-Healing Order Engine + Paper Trading Sandbox',
        'Multi-Broker Support (Up to 2 Brokers) + Historical Backtest Report',
        '30 Days Live-Market Support & Tuning',
      ],
    },
    {
      name: 'Prop-Desk / Multi-Account Execution Engine',
      price: 'Custom Quote',
      subPrice: 'Starts at ₹2,49,999+',
      popular: false,
      ctaLabel: 'Book Prop-Desk Call',
      action: () => setAppointmentModalOpen(true),
      features: [
        'High-Concurrency Multi-Account Copy Trading (10 to 100+ Accounts)',
        'Custom RMS, Per-Account Margin & Lot Multipliers',
        'Sub-80ms AWS Mumbai Static IP Architecture + Audit Logs',
        'Dedicated FinTech Engineer + Priority Market-Hours SLA',
      ],
    },
  ];

  const faqs = [
    {
      q: 'How do you guarantee my trading strategy remains 100% confidential?',
      a: 'We sign a strict Non-Disclosure Agreement (NDA) before you share your logic. The entire codebase is deployed directly on your own private cloud/VPS and GitHub—we retain zero access after handover.',
    },
    {
      q: 'What happens if my broker API disconnects or an order gets partially filled?',
      a: 'Our self-healing execution engine automatically reconnects WebSockets, retries rejected orders based on your rules, reconciles partial fills, and sends instant Telegram/WhatsApp alerts so no naked position goes unnoticed.',
    },
    {
      q: 'Can I test my strategy without risking real money first?',
      a: 'Yes. Every Pro and Enterprise build includes a live-market Paper Trading mode so you can verify exact order triggers, MTM tracking, and kill-switch behavior before switching to live capital.',
    },
    {
      q: 'Do you charge any monthly subscription or profit-sharing percentage?',
      a: 'No. You pay a transparent one-time engineering fee and own 100% of the software. Optional monthly support/AMC is available only if you want ongoing feature additions or market-hours monitoring.',
    },
    {
      q: 'Does Sapcod provide trading tips or ready-made profitable strategies?',
      a: 'No. Sapcod is strictly a technology and software engineering lab. We automate your own trading rules, risk frameworks, and execution infrastructure.',
    },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary, #FFFFFF)', color: 'var(--text-primary, #0F172A)' }}>
      <style>{`
        .algo-card {
          background: var(--bg-secondary, #FFFFFF);
          border: 1px solid var(--border-color, #D5E9EE);
          border-radius: 20px;
          transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
        }
        .algo-card:hover {
          transform: translateY(-4px);
          border-color: #45C4D6;
          box-shadow: 0 22px 44px -24px rgba(11, 93, 107, 0.28);
        }
        .algo-btn-primary {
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
        .algo-btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 18px 34px -12px rgba(11, 93, 107, 0.72);
        }
        .algo-btn-secondary {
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
        .algo-btn-secondary:hover {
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
                <span>Sub-80ms Execution • 100% Private IP • Multi-Broker Indian APIs</span>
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
                Turn Your Trading Edge Into an{' '}
                <span
                  style={{
                    background: 'linear-gradient(135deg, #0B5D6B 0%, #059669 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  Unbreakable, Fully Automated Algo System.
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
                Stop losing money to manual hesitation, slow no-code platforms, and buggy freelance scripts. Sapcod
                engineers custom Python/C++ trading bots, TradingView-to-Broker bridges, and multi-account execution
                engines—with a built-in Risk Kill-Switch and 100% source code ownership on your own private server.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '26px' }}>
                <button type="button" onClick={() => setAppointmentModalOpen(true)} className="algo-btn-primary">
                  <span>Book a Confidential Strategy Architecture Call</span>
                  <ArrowRight size={17} />
                </button>
                <button type="button" onClick={scrollToBrokers} className="algo-btn-secondary">
                  <span>Explore Supported Brokers &amp; Stack</span>
                  <ArrowRight size={17} />
                </button>
              </div>

              {/* Key Engineering Metrics Strip */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
                  gap: '10px',
                }}
              >
                {[
                  { val: '< 80ms', label: 'Order Execution Latency (AWS Mumbai)' },
                  { val: '100%', label: 'Private Server & Source Code Ownership' },
                  { val: 'Zero', label: 'Naked Legs (Self-Healing Engine)' },
                  { val: '24/7', label: 'Automated Risk Kill-Switch & Alerts' },
                ].map((m) => (
                  <div
                    key={m.label}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '12px',
                      background: 'var(--bg-secondary, #F8FAFC)',
                      border: '1px solid var(--border-color, #E2ECEF)',
                    }}
                  >
                    <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#0B5D6B' }}>{m.val}</div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-secondary, #475569)', marginTop: '2px' }}>
                      {m.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Institutional TradingView-Style Execution Motion Graphic */}
            <div style={{ borderRadius: '20px', overflow: 'hidden', border: '1px solid var(--border-color, #D5E9EE)', boxShadow: '0 24px 50px -24px rgba(11, 93, 107, 0.28)' }}>
              <RemotionPlayerCard
                component={AlgoTradingComposition}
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
            <div style={{ textAlign: 'center', maxWidth: '780px', margin: '0 auto 40px' }}>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  color: '#E11D48',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                }}
              >
                Why Retail &amp; Freelance Algos Blow Up Accounts
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                Why 90% of DIY Bots &amp; No-Code Algos Fail in Live Markets
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(255px, 1fr))', gap: '20px' }}>
              {problems.map((p) => {
                const Icon = p.icon;
                return (
                  <div key={p.title} className="algo-card" style={{ padding: '24px' }}>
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

        {/* 3. CORE CAPABILITIES & "SAPCOD INSTITUTIONAL EXCLUSIVES" */}
        <section style={{ padding: '72px 20px' }}>
          <div style={{ maxWidth: '1220px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', maxWidth: '780px', margin: '0 auto 44px' }}>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  color: '#059669',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                }}
              >
                Core Capabilities &amp; Institutional Exclusives
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                Engineered Like a Prop Desk — Accessible for Serious Traders &amp; Firms
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '22px' }}>
              {capabilities.map((cap) => {
                const Icon = cap.icon;
                return (
                  <div
                    key={cap.title}
                    className="algo-card"
                    style={{
                      padding: '26px',
                      border: cap.exclusive ? '2px solid #059669' : undefined,
                      boxShadow: cap.exclusive ? '0 20px 44px -22px rgba(5, 150, 105, 0.25)' : undefined,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                      <div
                        style={{
                          width: '46px',
                          height: '46px',
                          borderRadius: '13px',
                          background: cap.exclusive
                            ? 'linear-gradient(135deg, #059669, #0B5D6B)'
                            : 'linear-gradient(135deg, #0B5D6B, #45C4D6)',
                          color: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Icon size={22} />
                      </div>
                      {cap.badge && (
                        <span
                          style={{
                            padding: '4px 11px',
                            borderRadius: '999px',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            background: cap.exclusive ? '#ECFDF5' : 'rgba(69, 196, 214, 0.16)',
                            color: cap.exclusive ? '#059669' : '#0B5D6B',
                            border: cap.exclusive ? '1px solid #A7F3D0' : 'none',
                          }}
                        >
                          {cap.exclusive ? `★ ${cap.badge}` : cap.badge}
                        </span>
                      )}
                    </div>
                    <h3 style={{ margin: '0 0 10px', fontSize: '1.1rem', fontWeight: 800, lineHeight: 1.35 }}>
                      {cap.title}
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary, #475569)', lineHeight: 1.6 }}>
                      {cap.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. BROKER ECOSYSTEM, INFRASTRUCTURE & COMPLIANCE */}
        <section id="broker-ecosystem" style={{ padding: '72px 20px', background: 'var(--bg-secondary, #F4FAFB)' }}>
          <div style={{ maxWidth: '1220px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', maxWidth: '780px', margin: '0 auto 32px' }}>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  color: '#0B5D6B',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                }}
              >
                Broker Ecosystem, Infrastructure &amp; Compliance
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                Seamless Multi-Broker Connectivity &amp; SEBI-Ready Infrastructure
              </h2>
            </div>

            {/* Supported Broker Badges */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '10px',
                marginBottom: '36px',
              }}
            >
              {brokers.map((b) => (
                <span
                  key={b}
                  style={{
                    padding: '9px 16px',
                    borderRadius: '999px',
                    background: 'var(--bg-primary, #FFFFFF)',
                    border: '1px solid var(--border-color, #CBD5E1)',
                    fontWeight: 800,
                    fontSize: '0.84rem',
                    color: '#0B5D6B',
                    boxShadow: '0 6px 16px -10px rgba(11, 93, 107, 0.2)',
                  }}
                >
                  {b}
                </span>
              ))}
            </div>

            {/* 3 Infrastructure Columns */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '20px' }}>
              {infraHighlights.map((inf) => {
                const Icon = inf.icon;
                return (
                  <div key={inf.title} className="algo-card" style={{ padding: '24px' }}>
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '12px',
                        background: 'rgba(11, 93, 107, 0.1)',
                        color: '#0B5D6B',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: '14px',
                      }}
                    >
                      <Icon size={22} />
                    </div>
                    <h3 style={{ margin: '0 0 8px', fontSize: '1.08rem', fontWeight: 800 }}>{inf.title}</h3>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary, #475569)', lineHeight: 1.6 }}>
                      {inf.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. OUR 4-STEP CONFIDENTIAL ENGINEERING LIFECYCLE */}
        <section style={{ padding: '72px 20px' }}>
          <div style={{ maxWidth: '1220px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', maxWidth: '760px', margin: '0 auto 44px' }}>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  color: '#0B5D6B',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                }}
              >
                Our 4-Step Confidential Engineering Lifecycle
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                From Your Trading Rules to Live Market Execution in 7–21 Days
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(255px, 1fr))', gap: '20px' }}>
              {lifecycleSteps.map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.num} className="algo-card" style={{ padding: '24px' }}>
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

        {/* 6. TRANSPARENT ENGINEERING PACKAGES */}
        <section style={{ padding: '72px 20px', background: 'var(--bg-secondary, #F4FAFB)' }}>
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
                Transparent Engineering Packages
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                One-Time Engineering. Zero Monthly Platform Cuts. 100% Ownership.
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '22px', alignItems: 'stretch' }}>
              {pricingTiers.map((tier) => (
                <div
                  key={tier.name}
                  className="algo-card"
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
                    <div style={{ marginBottom: '20px' }}>
                      <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#0B5D6B' }}>{tier.price}</div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary, #64748B)', fontWeight: 700, marginTop: '3px' }}>
                        {tier.subPrice}
                      </div>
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
                    <Link href={tier.href} className={tier.popular ? 'algo-btn-primary' : 'algo-btn-secondary'} style={{ width: '100%' }}>
                      <span>{tier.ctaLabel}</span>
                      <ArrowRight size={16} />
                    </Link>
                  ) : (
                    <button type="button" onClick={tier.action} className="algo-btn-secondary" style={{ width: '100%' }}>
                      <span>{tier.ctaLabel}</span>
                      <ArrowRight size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <p style={{ textAlign: 'center', marginTop: '24px', fontSize: '0.86rem', color: 'var(--text-secondary, #475569)', fontStyle: 'italic' }}>
              Note: Broker API charges and private VPS/AWS hosting are paid directly by you at actuals. Zero recurring
              strategy royalties or profit-sharing.
            </p>
          </div>
        </section>

        {/* 7. FREQUENTLY ASKED TECHNICAL QUESTIONS */}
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
                Frequently Asked Technical Questions
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', fontWeight: 900 }}>
                Confidentiality, Failover, Paper Trading &amp; Ownership
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="algo-card"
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

        {/* 8. FINAL CALL-TO-ACTION + REGULATORY DISCLAIMER */}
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
              Ready to Automate Your Strategy With Institutional Precision?
            </h2>
            <p style={{ margin: '0 auto 28px', maxWidth: '680px', fontSize: '1.02rem', lineHeight: 1.65, opacity: 0.92 }}>
              Book a confidential 1-on-1 call with our FinTech engineering lead. NDA available upfront before you share a
              single rule.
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
                <span>Book Confidential Strategy Call</span>
              </button>
              <a
                href="https://wa.me/919876543210?text=Hi%20SapCod%2C%20I%20would%20like%20to%20discuss%20automating%20my%20trading%20strategy%20under%20NDA."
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

          <p
            style={{
              maxWidth: '1040px',
              margin: '20px auto 0',
              textAlign: 'center',
              fontSize: '0.78rem',
              color: 'var(--text-secondary, #64748B)',
              lineHeight: 1.55,
            }}
          >
            <strong>Disclaimer:</strong> SapCod Innovation Lab provides custom software development, API integration, and
            automation infrastructure only. We do not provide investment advice, stock tips, or guaranteed returns.
            Algorithmic trading involves market risk.
          </p>
        </section>
      </main>

      <RelatedSolutionsStrip currentSlug="auto-trading-strategy" />
      <Footer />

      <AppointmentModal
        isOpen={appointmentModalOpen}
        onClose={() => setAppointmentModalOpen(false)}
      />
    </div>
  );
}
