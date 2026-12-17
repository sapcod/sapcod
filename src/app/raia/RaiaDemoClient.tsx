'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  CheckCircle2,
  FileCheck2,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Moon,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  TrendingUp,
  User,
  Users,
  X,
} from 'lucide-react';

type DemoTab = 'storefront' | 'client' | 'analyst' | 'admin';

interface StoredVisitor {
  id: string;
  fullName?: string | null;
  email: string;
  mobile: string;
}

interface ResearchCall {
  id: string;
  symbol: string;
  action: 'BUY' | 'SELL';
  entry: string;
  target: string;
  stopLoss: string;
  horizon: string;
  rationale: string;
  sha256: string;
  time: string;
}

const STORAGE_VERIFIED_KEY = 'sapcod_raia_demo_verified_v1';
const STORAGE_FEEDBACK_KEY = 'sapcod_raia_demo_feedback_v1';

const INITIAL_CALLS: ResearchCall[] = [
  {
    id: 'RC-2026-8841',
    symbol: 'NIFTY 24800 CE',
    action: 'BUY',
    entry: '₹142.00',
    target: '₹195.00',
    stopLoss: '₹118.00',
    horizon: 'Intraday • Index Options',
    rationale: 'VWAP reclaim with strong institutional OI addition at 24700 PE.',
    sha256: '8f9a4c21e0b7...d491a7',
    time: '10:15 AM IST',
  },
  {
    id: 'RC-2026-8840',
    symbol: 'RELIANCE (NSE)',
    action: 'BUY',
    entry: '₹2,940.00',
    target: '₹3,120.00',
    stopLoss: '₹2,860.00',
    horizon: 'Positional • 10–15 Days',
    rationale: 'Multi-week consolidation breakout above 50-DMA with rising delivery volume.',
    sha256: '3c7e19b0a4d2...90bc12',
    time: 'Yesterday • 02:40 PM IST',
  },
];

const RED_FLAG_RULES = [
  { pattern: /\b(guaranteed|assured|fixed)\s*(returns?|profit)?\b/gi, label: 'Guaranteed / Assured Returns' },
  { pattern: /\b(sure[- ]?shot|100%\s*accuracy|zero\s*loss|risk[- ]?free)\b/gi, label: 'Sure-Shot / Risk-Free Claim' },
  { pattern: /\b(jackpot|multibagger|double\s*your\s*money)\b/gi, label: 'Sensationalist / Inducement Term' },
  { pattern: /\b(best|no\.?\s*1)\s*(ra|ia|analyst|adviser)\b/gi, label: 'Unsubstantiated Superlative' },
];

export default function RaiaDemoClient() {
  const [activeTab, setActiveTab] = useState<DemoTab>('storefront');
  const [dark, setDark] = useState(false);

  // OTP Gate & Exit Feedback state
  const [hydrated, setHydrated] = useState(false);
  const [gateEnabled, setGateEnabled] = useState(true);
  const [exitFeedbackEnabled, setExitFeedbackEnabled] = useState(true);
  const [verifiedLead, setVerifiedLead] = useState<StoredVisitor | null>(null);
  const [feedbackDone, setFeedbackDone] = useState(false);

  const [step, setStep] = useState<'details' | 'otp'>('details');
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [gateBusy, setGateBusy] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);

  const [showExitModal, setShowExitModal] = useState(false);
  const [rating, setRating] = useState(5);
  const [nextStepChoice, setNextStepChoice] = useState('Book White-Label Setup');
  const [comment, setComment] = useState('');
  const [feedbackBusy, setFeedbackBusy] = useState(false);

  // Interactive Demo State
  const [calls, setCalls] = useState<ResearchCall[]>(INITIAL_CALLS);
  const [newSymbol, setNewSymbol] = useState('BANKNIFTY 52400 PE');
  const [newAction, setNewAction] = useState<'BUY' | 'SELL'>('BUY');
  const [newEntry, setNewEntry] = useState('₹240.00');
  const [newTarget, setNewTarget] = useState('₹330.00');
  const [newSl, setNewSl] = useState('₹195.00');
  const [newRationale, setNewRationale] = useState('Rejection at upper Bollinger band + bearish RSI divergence on 15m.');
  const [dispatchToast, setDispatchToast] = useState('');

  // Ad-Code Scanner State
  const [adText, setAdText] = useState(
    'Join our SEBI RA desk for guaranteed returns and sure-shot jackpot BankNifty calls with 100% accuracy!'
  );

  useEffect(() => {
    try {
      const rawLead = localStorage.getItem(STORAGE_VERIFIED_KEY);
      if (rawLead) {
        const parsed = JSON.parse(rawLead) as StoredVisitor;
        if (parsed?.email) setVerifiedLead(parsed);
      }
      if (localStorage.getItem(STORAGE_FEEDBACK_KEY) === 'true') {
        setFeedbackDone(true);
      }
    } catch {
      // ignore
    }
    fetch('/api/raia-demo/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.gateEnabled === 'boolean') setGateEnabled(data.gateEnabled);
        if (data && typeof data.exitFeedbackEnabled === 'boolean') setExitFeedbackEnabled(data.exitFeedbackEnabled);
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (!hydrated || !exitFeedbackEnabled || !verifiedLead || feedbackDone) return;
    const onMouseLeave = (e: MouseEvent) => {
      if (e.clientY <= 8) setShowExitModal(true);
    };
    document.addEventListener('mouseleave', onMouseLeave);
    return () => document.removeEventListener('mouseleave', onMouseLeave);
  }, [hydrated, exitFeedbackEnabled, verifiedLead, feedbackDone]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError(null);
    setGateBusy(true);
    try {
      const res = await fetch('/api/raia-demo/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim() || undefined,
          mobile: mobile.trim(),
          email: email.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setGateError(data.error || 'Unable to send 4-digit OTP.');
        return;
      }
      setStep('otp');
    } catch {
      setGateError('Network error while sending OTP. Please retry.');
    } finally {
      setGateBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError(null);
    setGateBusy(true);
    try {
      const res = await fetch('/api/raia-demo/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otp: otpInput.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setGateError(data.error || 'Invalid 4-digit OTP.');
        return;
      }
      localStorage.setItem(STORAGE_VERIFIED_KEY, JSON.stringify(data.lead));
      setVerifiedLead(data.lead);
    } catch {
      setGateError('Verification failed. Please retry.');
    } finally {
      setGateBusy(false);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackBusy(true);
    try {
      await fetch('/api/raia-demo/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: verifiedLead?.fullName || 'Demo Visitor',
          email: verifiedLead?.email || 'demo@sapcod.com',
          mobile: verifiedLead?.mobile || '',
          rating,
          nextStepChoice,
          comment,
        }),
      });
      localStorage.setItem(STORAGE_FEEDBACK_KEY, 'true');
      setFeedbackDone(true);
      setShowExitModal(false);
    } finally {
      setFeedbackBusy(false);
    }
  };

  const handlePublishCall = (e: React.FormEvent) => {
    e.preventDefault();
    const created: ResearchCall = {
      id: `RC-2026-${Math.floor(8842 + Math.random() * 900)}`,
      symbol: newSymbol.trim() || 'NIFTY FUT',
      action: newAction,
      entry: newEntry.trim(),
      target: newTarget.trim(),
      stopLoss: newSl.trim(),
      horizon: 'Live Broadcast • Intraday',
      rationale: newRationale.trim(),
      sha256: `${Math.random().toString(16).slice(2, 10)}...${Math.random().toString(16).slice(2, 8)}`,
      time: 'Just now (IST)',
    };
    setCalls((prev) => [created, ...prev]);
    setDispatchToast(
      `Dispatched ${created.symbol} to WhatsApp Cloud API, Telegram Paid Channel & Client Terminal (SHA-256 archived)!`
    );
    setTimeout(() => setDispatchToast(''), 5000);
  };

  const detectedFlags = RED_FLAG_RULES.filter((r) => {
    r.pattern.lastIndex = 0;
    return r.pattern.test(adText);
  });

  const bg = dark ? '#071015' : '#F4FAFB';
  const cardBg = dark ? '#0E1F28' : '#FFFFFF';
  const borderCol = dark ? 'rgba(69, 196, 214, 0.22)' : '#DCE8EC';
  const textMain = dark ? '#F8FAFC' : '#0F172A';
  const textMuted = dark ? '#94A3B8' : '#475569';

  return (
    <div style={{ minHeight: '100dvh', background: bg, color: textMain, fontFamily: 'var(--font-sans, Inter, sans-serif)' }}>
      {/* Top Demo Control Bar */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          background: dark ? 'rgba(7, 16, 21, 0.94)' : 'rgba(255, 255, 255, 0.94)',
          backdropFilter: 'blur(12px)',
          borderBottom: `1px solid ${borderCol}`,
          padding: '10px 18px',
        }}
      >
        <div
          style={{
            maxWidth: '1260px',
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Link
              href="/sebi-ra-ia-automation"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 11px',
                borderRadius: '8px',
                border: `1px solid ${borderCol}`,
                color: textMain,
                textDecoration: 'none',
                fontSize: '0.76rem',
                fontWeight: 700,
              }}
            >
              <ArrowLeft size={14} /> Back to SapCod
            </Link>
            <div>
              <div style={{ fontSize: '0.94rem', fontWeight: 900, letterSpacing: '-0.02em' }}>
                SEBI RA / IA Autopilot <span style={{ color: '#0B5D6B' }}>Live Demo</span>
              </div>
              <div style={{ fontSize: '0.7rem', color: textMuted }}>
                0% Commission White-Label Terminal • CVL KRA + Digio eSign + SHA-256 Vault
              </div>
            </div>
          </div>

          {/* 4-Portal Switcher */}
          <nav style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {[
              { id: 'storefront' as const, label: '1. Public Storefront' },
              { id: 'client' as const, label: '2. Client Terminal' },
              { id: 'analyst' as const, label: '3. RA Dispatch' },
              { id: 'admin' as const, label: '4. Admin & Vault' },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    padding: '7px 12px',
                    borderRadius: '9px',
                    border: active ? 'none' : `1px solid ${borderCol}`,
                    background: active ? '#0B5D6B' : cardBg,
                    color: active ? '#FFFFFF' : textMain,
                    fontSize: '0.76rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setDark((v) => !v)}
              aria-label="Toggle theme"
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '8px',
                border: `1px solid ${borderCol}`,
                background: cardBg,
                color: textMain,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              {dark ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <Link
              href="/sebi-ra-ia-automation#pricing"
              style={{
                padding: '8px 14px',
                borderRadius: '9px',
                background: '#059669',
                color: '#FFFFFF',
                fontSize: '0.76rem',
                fontWeight: 800,
                textDecoration: 'none',
              }}
            >
              Get White-Label License →
            </Link>
          </div>
        </div>
      </header>

      {/* Main Demo Stage */}
      <main style={{ maxWidth: '1260px', margin: '0 auto', padding: '24px 18px 64px' }}>
        {dispatchToast && (
          <div
            style={{
              marginBottom: '16px',
              padding: '12px 16px',
              borderRadius: '12px',
              background: '#ECFDF5',
              border: '1px solid #A7F3D0',
              color: '#059669',
              fontWeight: 700,
              fontSize: '0.84rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <CheckCircle2 size={16} /> {dispatchToast}
          </div>
        )}

        {/* TAB 1: PUBLIC ADVISORY STOREFRONT */}
        {activeTab === 'storefront' && (
          <div style={{ display: 'grid', gap: '22px' }}>
            <section
              style={{
                padding: '28px',
                borderRadius: '20px',
                background: 'linear-gradient(135deg, #0B5D6B 0%, #072830 100%)',
                color: '#FFFFFF',
                display: 'grid',
                gap: '14px',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  width: 'fit-content',
                  padding: '4px 12px',
                  borderRadius: '999px',
                  background: 'rgba(69, 196, 214, 0.2)',
                  color: '#45C4D6',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                }}
              >
                <ShieldCheck size={14} /> SEBI REG NO: INH00000XXXX (DEMO) • 0% REVENUE SHARE
              </span>
              <h1 style={{ margin: 0, fontSize: 'clamp(1.6rem, 3vw, 2.3rem)', fontWeight: 900 }}>
                Your White-Label SEBI Research &amp; Advisory Storefront
              </h1>
              <p style={{ margin: 0, maxWidth: '720px', color: 'rgba(226, 236, 239, 0.9)', fontSize: '0.94rem', lineHeight: 1.6 }}>
                Clients subscribe via Razorpay/Cashfree, pass mandatory CVL KRA &amp; Digio Aadhaar eSign hard-locks in
                90 seconds, and automatically unlock your Telegram, WhatsApp &amp; Client Terminal.
              </p>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setActiveTab('client')}
                  style={{
                    padding: '10px 16px',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#FFFFFF',
                    color: '#0B5D6B',
                    fontWeight: 800,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                  }}
                >
                  Open Client Terminal →
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('analyst')}
                  style={{
                    padding: '10px 16px',
                    borderRadius: '10px',
                    border: '1px solid rgba(69, 196, 214, 0.6)',
                    background: 'rgba(69, 196, 214, 0.14)',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                  }}
                >
                  Test RA Broadcast Console
                </button>
              </div>
            </section>

            {/* Subscription Plans */}
            <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
              {[
                {
                  name: 'Index Options Momentum',
                  price: '₹4,999 / month',
                  features: ['2–3 Intraday Nifty/BankNifty Calls', 'CVL KRA + Digio MITC Gate', 'Instant Telegram & WhatsApp'],
                },
                {
                  name: 'Equity Swing & Positional',
                  price: '₹11,999 / quarter',
                  features: ['Fundamental + Technical Rationale PDFs', '5-Year SHA-256 Audit Dossier', 'Portfolio Rebalance Alerts'],
                },
                {
                  name: 'HNI Wealth Advisory (IA)',
                  price: '₹24,999 / year',
                  features: ['Documented Risk Profiling', '1-on-1 Quarterly Portfolio Review', 'SEBI Fee Cap Compliance'],
                },
              ].map((plan) => (
                <div
                  key={plan.name}
                  style={{
                    padding: '20px',
                    borderRadius: '16px',
                    background: cardBg,
                    border: `1px solid ${borderCol}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div style={{ fontSize: '1.05rem', fontWeight: 800 }}>{plan.name}</div>
                  <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#0B5D6B' }}>{plan.price}</div>
                  <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.82rem', color: textMuted, display: 'grid', gap: '6px' }}>
                    {plan.features.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => setActiveTab('client')}
                    style={{
                      marginTop: 'auto',
                      padding: '10px',
                      borderRadius: '10px',
                      border: 'none',
                      background: '#0B5D6B',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                    }}
                  >
                    Simulate Subscribe &amp; KYC Flow
                  </button>
                </div>
              ))}
            </section>

            {/* Live Annexure E Widget */}
            <section
              style={{
                padding: '20px',
                borderRadius: '16px',
                background: cardBg,
                border: `1px solid ${borderCol}`,
              }}
            >
              <h2 style={{ margin: '0 0 12px', fontSize: '1.05rem', fontWeight: 800 }}>
                Mandatory SEBI Annexure E — Live Investor Complaint Table (Auto-Updated)
              </h2>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                  <thead>
                    <tr style={{ background: dark ? '#0B232C' : '#E6F7FA', color: '#0B5D6B', textAlign: 'left' }}>
                      <th style={{ padding: '10px' }}>Received From</th>
                      <th style={{ padding: '10px' }}>Pending Last Month</th>
                      <th style={{ padding: '10px' }}>Received</th>
                      <th style={{ padding: '10px' }}>Resolved</th>
                      <th style={{ padding: '10px' }}>Pending</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ['Directly from Investors', '0', '2', '2', '0'],
                      ['SEBI (SCORES 2.0)', '0', '1', '1', '0'],
                      ['Other Sources (SMART ODR)', '0', '0', '0', '0'],
                    ].map((row) => (
                      <tr key={row[0]} style={{ borderTop: `1px solid ${borderCol}` }}>
                        {row.map((cell, idx) => (
                          <td key={idx} style={{ padding: '10px', fontWeight: idx === 0 ? 700 : 500 }}>
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: CLIENT TERMINAL */}
        {activeTab === 'client' && (
          <div style={{ display: 'grid', gap: '18px' }}>
            <div
              style={{
                padding: '18px 20px',
                borderRadius: '16px',
                background: cardBg,
                border: `1px solid ${borderCol}`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#059669' }}>
                  ● ONBOARDING HARD-LOCKS PASSED
                </div>
                <h2 style={{ margin: '2px 0 0', fontSize: '1.15rem', fontWeight: 800 }}>
                  Client Terminal — {verifiedLead?.fullName || 'Demo Subscriber'}
                </h2>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {['CVL KRA: Validated', 'Digio Aadhaar eSign: Signed', 'MITC Consent: Archived'].map((badge) => (
                  <span
                    key={badge}
                    style={{
                      padding: '5px 10px',
                      borderRadius: '999px',
                      background: '#ECFDF5',
                      color: '#059669',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                    }}
                  >
                    ✓ {badge}
                  </span>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gap: '12px' }}>
              {calls.map((c) => (
                <div
                  key={c.id}
                  style={{
                    padding: '18px 20px',
                    borderRadius: '16px',
                    background: cardBg,
                    border: `1px solid ${borderCol}`,
                    display: 'grid',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span
                        style={{
                          padding: '4px 10px',
                          borderRadius: '8px',
                          background: c.action === 'BUY' ? '#ECFDF5' : '#FFF1F2',
                          color: c.action === 'BUY' ? '#059669' : '#E11D48',
                          fontWeight: 800,
                          fontSize: '0.76rem',
                        }}
                      >
                        {c.action}
                      </span>
                      <strong style={{ fontSize: '1.05rem' }}>{c.symbol}</strong>
                      <span style={{ fontSize: '0.75rem', color: textMuted }}>{c.horizon}</span>
                    </div>
                    <span style={{ fontSize: '0.74rem', color: textMuted }}>{c.time}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', fontSize: '0.86rem' }}>
                    <span>Entry: <strong>{c.entry}</strong></span>
                    <span style={{ color: '#059669' }}>Target: <strong>{c.target}</strong></span>
                    <span style={{ color: '#E11D48' }}>Stop Loss: <strong>{c.stopLoss}</strong></span>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: textMuted }}>
                    <strong>Rationale:</strong> {c.rationale}
                  </div>
                  <div style={{ fontSize: '0.72rem', fontFamily: 'monospace', color: '#0B5D6B' }}>
                    SHA-256 Audit Hash: {c.sha256}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: RA / ANALYST DISPATCH CONSOLE */}
        {activeTab === 'analyst' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
            <form
              onSubmit={handlePublishCall}
              style={{
                padding: '22px',
                borderRadius: '18px',
                background: cardBg,
                border: `1px solid ${borderCol}`,
                display: 'grid',
                gap: '12px',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
                Publish Research Call (1-Click Omnichannel Dispatch)
              </h2>
              <p style={{ margin: 0, fontSize: '0.8rem', color: textMuted }}>
                Publishes simultaneously to Paid Telegram, WhatsApp Cloud API &amp; Client Terminal with automatic SHA-256 rationale archiving.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '10px' }}>
                <input
                  value={newSymbol}
                  onChange={(e) => setNewSymbol(e.target.value)}
                  placeholder="Symbol / Contract"
                  style={{ padding: '10px', borderRadius: '10px', border: `1px solid ${borderCol}`, background: bg, color: textMain }}
                  required
                />
                <select
                  value={newAction}
                  onChange={(e) => setNewAction(e.target.value as 'BUY' | 'SELL')}
                  style={{ padding: '10px', borderRadius: '10px', border: `1px solid ${borderCol}`, background: bg, color: textMain }}
                >
                  <option value="BUY">BUY</option>
                  <option value="SELL">SELL</option>
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                <input value={newEntry} onChange={(e) => setNewEntry(e.target.value)} placeholder="Entry" style={{ padding: '10px', borderRadius: '10px', border: `1px solid ${borderCol}`, background: bg, color: textMain }} required />
                <input value={newTarget} onChange={(e) => setNewTarget(e.target.value)} placeholder="Target" style={{ padding: '10px', borderRadius: '10px', border: `1px solid ${borderCol}`, background: bg, color: textMain }} required />
                <input value={newSl} onChange={(e) => setNewSl(e.target.value)} placeholder="Stop Loss" style={{ padding: '10px', borderRadius: '10px', border: `1px solid ${borderCol}`, background: bg, color: textMain }} required />
              </div>
              <textarea
                rows={3}
                value={newRationale}
                onChange={(e) => setNewRationale(e.target.value)}
                placeholder="SEBI Reg 19 Research Rationale..."
                style={{ padding: '10px', borderRadius: '10px', border: `1px solid ${borderCol}`, background: bg, color: textMain }}
                required
              />
              <button
                type="submit"
                style={{
                  padding: '12px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#0B5D6B',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                }}
              >
                <Send size={15} /> Publish &amp; Broadcast Now
              </button>
            </form>

            <div
              style={{
                padding: '22px',
                borderRadius: '18px',
                background: cardBg,
                border: `1px solid ${borderCol}`,
                display: 'grid',
                gap: '12px',
                alignContent: 'start',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>Live Broadcast Preview</h3>
              <div
                style={{
                  padding: '14px',
                  borderRadius: '12px',
                  background: dark ? '#091820' : '#F4FAFB',
                  border: `1px solid ${borderCol}`,
                  fontSize: '0.84rem',
                  lineHeight: 1.6,
                }}
              >
                <div><strong>🔔 {newAction} {newSymbol}</strong></div>
                <div>Entry: {newEntry} | Target: {newTarget} | SL: {newSl}</div>
                <div style={{ marginTop: '6px', color: textMuted }}>Rationale: {newRationale}</div>
                <div style={{ marginTop: '8px', fontSize: '0.72rem', color: '#0B5D6B' }}>
                  Mandatory Disclosure: Investments in securities market are subject to market risks.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('client')}
                style={{
                  padding: '10px',
                  borderRadius: '10px',
                  border: `1px solid ${borderCol}`,
                  background: 'transparent',
                  color: textMain,
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                View Published Calls in Client Terminal →
              </button>
            </div>
          </div>
        )}

        {/* TAB 4: ADMIN, SHA-256 VAULT & AD-CODE SCANNER */}
        {activeTab === 'admin' && (
          <div style={{ display: 'grid', gap: '18px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px' }}>
              {[
                { label: 'Monthly Revenue (0% Cut)', val: '₹14,85,000', icon: TrendingUp },
                { label: 'KYC + eSign Verified', val: '312 Clients', icon: FileCheck2 },
                { label: 'SHA-256 Archived Logs', val: '4,920 Records', icon: Lock },
                { label: 'Active Channels', val: 'WhatsApp + TG', icon: Bell },
              ].map((stat) => (
                <div
                  key={stat.label}
                  style={{
                    padding: '16px',
                    borderRadius: '14px',
                    background: cardBg,
                    border: `1px solid ${borderCol}`,
                  }}
                >
                  <div style={{ fontSize: '0.74rem', color: textMuted, fontWeight: 700 }}>{stat.label}</div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#0B5D6B', marginTop: '4px' }}>{stat.val}</div>
                </div>
              ))}
            </div>

            {/* Interactive SEBI Ad-Code Red-Flag Scanner */}
            <div
              style={{
                padding: '22px',
                borderRadius: '18px',
                background: cardBg,
                border: `1px solid ${borderCol}`,
                display: 'grid',
                gap: '12px',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
                SEBI Ad-Code Red-Flag Word Scanner (Live Demo)
              </h2>
              <textarea
                rows={3}
                value={adText}
                onChange={(e) => setAdText(e.target.value)}
                style={{ padding: '12px', borderRadius: '10px', border: `1px solid ${borderCol}`, background: bg, color: textMain, fontSize: '0.88rem' }}
              />
              {detectedFlags.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {detectedFlags.map((flag) => (
                    <span
                      key={flag.label}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '5px 10px',
                        borderRadius: '999px',
                        background: '#FFF1F2',
                        color: '#E11D48',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                      }}
                    >
                      <AlertTriangle size={13} /> Blocked: {flag.label}
                    </span>
                  ))}
                </div>
              ) : (
                <div style={{ color: '#059669', fontSize: '0.84rem', fontWeight: 700 }}>
                  ✓ Zero SEBI Ad-Code red-flag words detected!
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* 1. REQUIRED 4-DIGIT EMAIL OTP DEMO ACCESS GATE (Controlled by SapCod Admin) */}
      {hydrated && gateEnabled && !verifiedLead && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            background: 'rgba(7, 16, 21, 0.82)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '660px',
              borderRadius: '22px',
              overflow: 'hidden',
              background: '#FFFFFF',
              color: '#0F172A',
              border: '1px solid rgba(69, 196, 214, 0.5)',
              boxShadow: '0 26px 60px rgba(0, 0, 0, 0.45)',
            }}
          >
            <div style={{ height: '5px', background: '#0B5D6B' }} />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
              <div style={{ background: '#071015', color: '#F8FAFC', padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '16px' }}>
                <div>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '999px', background: '#0E1F28', border: '1px solid rgba(69, 196, 214, 0.35)', color: '#45C4D6', fontSize: '0.68rem', fontWeight: 800 }}>
                    ● SAPCOD DEMO GATEWAY
                  </span>
                  <h2 style={{ margin: '12px 0 6px', fontSize: '1.25rem', fontWeight: 900, color: '#FFFFFF' }}>
                    Instant 4-Digit Email Verification
                  </h2>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: '#94A3B8', lineHeight: 1.55 }}>
                    Verify your Mobile &amp; Email once to unlock all Client, RA Analyst &amp; Admin demo panels.
                  </p>
                </div>
                <div style={{ padding: '12px', borderRadius: '12px', background: '#0E1F28', border: '1px solid rgba(69, 196, 214, 0.2)', fontSize: '0.76rem', color: '#CBD5E1' }}>
                  <div>Step 1: Mobile &amp; Email</div>
                  <div style={{ marginTop: '4px', color: '#45C4D6', fontWeight: 700 }}>Step 2: 4-Digit Email OTP</div>
                </div>
              </div>

              <div style={{ padding: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                  <KeyRound size={18} color="#0B5D6B" />
                  <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Unlock Live Demo Access</h3>
                </div>
                <p style={{ margin: '0 0 14px', fontSize: '0.78rem', color: '#64748B' }}>
                  {step === 'details'
                    ? 'Enter your details to receive a 4-digit verification code.'
                    : `Enter the 4-digit OTP sent to ${email}`}
                </p>

                {gateError && (
                  <div style={{ marginBottom: '12px', padding: '10px', borderRadius: '10px', background: '#FFF1F2', color: '#E11D48', fontSize: '0.78rem', fontWeight: 700 }}>
                    {gateError}
                  </div>
                )}

                {step === 'details' ? (
                  <form onSubmit={handleSendOtp} style={{ display: 'grid', gap: '10px' }}>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your Full Name"
                      style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
                    />
                    <input
                      type="tel"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="10-Digit Mobile Number *"
                      required
                      style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
                    />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email Address (for 4-digit OTP) *"
                      required
                      style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '0.86rem' }}
                    />
                    <button
                      type="submit"
                      disabled={gateBusy}
                      style={{
                        padding: '11px',
                        borderRadius: '10px',
                        border: 'none',
                        background: '#0B5D6B',
                        color: '#FFFFFF',
                        fontWeight: 800,
                        fontSize: '0.86rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      {gateBusy ? <Loader2 size={15} /> : null}
                      {gateBusy ? 'Sending Code...' : 'Send 4-Digit Verification Code →'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtp} style={{ display: 'grid', gap: '10px' }}>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="Enter 4-Digit OTP"
                      required
                      style={{ padding: '12px', borderRadius: '10px', border: '1.5px solid #0B5D6B', fontSize: '1.1rem', fontWeight: 800, textAlign: 'center', letterSpacing: '6px' }}
                    />
                    <button
                      type="submit"
                      disabled={gateBusy}
                      style={{
                        padding: '11px',
                        borderRadius: '10px',
                        border: 'none',
                        background: '#059669',
                        color: '#FFFFFF',
                        fontWeight: 800,
                        fontSize: '0.86rem',
                        cursor: 'pointer',
                      }}
                    >
                      {gateBusy ? 'Verifying...' : 'Verify & Unlock Live Demo'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStep('details');
                        setGateError(null);
                      }}
                      style={{ border: 'none', background: 'transparent', color: '#0B5D6B', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      ← Change Email / Resend OTP
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. EXIT FEEDBACK MODAL */}
      {showExitModal && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 70,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            background: 'rgba(7, 16, 21, 0.75)',
            backdropFilter: 'blur(6px)',
          }}
        >
          <form
            onSubmit={handleSubmitFeedback}
            style={{
              width: '100%',
              maxWidth: '440px',
              padding: '22px',
              borderRadius: '18px',
              background: '#FFFFFF',
              color: '#0F172A',
              display: 'grid',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: '1.05rem' }}>Quick Demo Feedback</strong>
              <button type="button" onClick={() => setShowExitModal(false)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  style={{
                    padding: '6px 10px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    background: rating >= n ? '#FEF3C7' : '#FFFFFF',
                    color: rating >= n ? '#D97706' : '#64748B',
                    cursor: 'pointer',
                  }}
                >
                  <Star size={16} fill={rating >= n ? '#D97706' : 'none'} />
                </button>
              ))}
            </div>
            <select
              value={nextStepChoice}
              onChange={(e) => setNextStepChoice(e.target.value)}
              style={{ padding: '10px', borderRadius: '10px', border: '1px solid #CBD5E1' }}
            >
              <option>Book White-Label Setup</option>
              <option>Request Custom Quote</option>
              <option>Just Exploring Demo</option>
            </select>
            <textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Any specific feature you want customized?"
              style={{ padding: '10px', borderRadius: '10px', border: '1px solid #CBD5E1' }}
            />
            <button
              type="submit"
              disabled={feedbackBusy}
              style={{ padding: '10px', borderRadius: '10px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer' }}
            >
              {feedbackBusy ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
