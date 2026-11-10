'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  TrendUpIcon,
  LiquidityIcon,
  SecurityShieldIcon,
  BigDataCloudIcon,
  RetinaScanIcon,
  DecentralizationIcon,
  BitcoinIcon,
  EthereumIcon,
  StockExchangeIcon,
  WalletIcon,
  GrowthPlantIcon,
  StatisticsIcon,
} from '@/components/AttachedIcons';
import AppointmentModal from '@/components/AppointmentModal';

export default function LandingPageClient() {
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [utmSource, setUtmSource] = useState('direct');
  const [headlineTopic, setHeadlineTopic] = useState('Enterprise AI & Custom Software Architecture');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // ROI / Cost Estimator State
  const [serviceType, setServiceType] = useState<'saas' | 'algo' | 'ai' | 'automation'>('algo');
  const [companyScale, setCompanyScale] = useState<number>(2); // 1: Startup, 2: Growth SME, 3: Enterprise
  const [timelineWeeks, setTimelineWeeks] = useState<number>(4);

  // Form State
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    companyName: '',
    serviceCategory: 'auto-trading-strategy',
    budgetRange: '$2,500 - $5,000',
    projectDetails: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    // Theme sync
    const savedTheme = (localStorage.getItem('sapcod-theme') as 'dark' | 'light') || 'dark';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);

    // Read UTM parameters & search intent
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const source = params.get('utm_source') || 'ad_campaign';
      const kw = params.get('kw') || params.get('keyword') || params.get('utm_term') || '';

      setUtmSource(source.toLowerCase());

      if (kw.includes('algo') || kw.includes('trading') || kw.includes('broker')) {
        setHeadlineTopic('Institutional Algorithmic Trading Software & Execution Bridges');
        setServiceType('algo');
        setFormData((prev) => ({ ...prev, serviceCategory: 'auto-trading-strategy' }));
      } else if (kw.includes('ai') || kw.includes('agent') || kw.includes('rag')) {
        setHeadlineTopic('Autonomous AI Multi-Agent Systems & Private Knowledge RAG');
        setServiceType('ai');
        setFormData((prev) => ({ ...prev, serviceCategory: 'ai-integration-agents' }));
      } else if (kw.includes('automation') || kw.includes('workflow') || kw.includes('n8n')) {
        setHeadlineTopic('Self-Healing Business Process & Operations Automation');
        setServiceType('automation');
        setFormData((prev) => ({ ...prev, serviceCategory: 'workflow-automation' }));
      } else if (kw.includes('saas') || kw.includes('web') || kw.includes('software')) {
        setHeadlineTopic('Next-Gen Micro-SaaS MVP & High-Concurrency Web Architectures');
        setServiceType('saas');
        setFormData((prev) => ({ ...prev, serviceCategory: 'web-saas-development' }));
      }
    }
  }, []);

  // Compute live estimates
  const getCostEstimate = () => {
    let baseUsd = 1499;
    let baseInr = 125000;
    let roiMultiplier = '3.8x';

    if (serviceType === 'algo') {
      baseUsd = 1899 + companyScale * 600;
      baseInr = 155000 + companyScale * 45000;
      roiMultiplier = `${(3.5 + companyScale * 0.7).toFixed(1)}x`;
    } else if (serviceType === 'ai') {
      baseUsd = 2199 + companyScale * 750;
      baseInr = 185000 + companyScale * 55000;
      roiMultiplier = `${(4.2 + companyScale * 0.8).toFixed(1)}x`;
    } else if (serviceType === 'saas') {
      baseUsd = 1299 + companyScale * 500;
      baseInr = 99000 + companyScale * 40000;
      roiMultiplier = `${(3.2 + companyScale * 0.6).toFixed(1)}x`;
    } else {
      baseUsd = 999 + companyScale * 400;
      baseInr = 79000 + companyScale * 35000;
      roiMultiplier = `${(4.5 + companyScale * 0.9).toFixed(1)}x`;
    }

    return {
      usd: baseUsd,
      inr: baseInr,
      roi: roiMultiplier,
      timeline: `${timelineWeeks} - ${timelineWeeks + 2} Weeks`,
    };
  };

  const estimates = getCostEstimate();

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage('');

    try {
      const payload = {
        ...formData,
        projectDetails:
          formData.projectDetails.trim() ||
          `Priority PPC Campaign Inquiry for ${formData.serviceCategory} (Estimated Budget: ${formData.budgetRange}, Target Timeline: ${estimates.timeline}).`,
        referralSource: `PPC_Ad_Campaign_${utmSource}`,
        timeline: estimates.timeline,
      };

      const res = await fetch('/api/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      const quoteRef = data.quoteRef || data.quotation?.quoteRef;
      if (res.ok && data.success && quoteRef) {
        setSubmittedRef(quoteRef);
      } else {
        setErrorMessage(data.error || 'Failed to submit inquiry. Please try again.');
      }
    } catch {
      setErrorMessage('Network error. Please call or message us directly.');
    } finally {
      setSubmitting(false);
    }
  };

  const scrollToQuote = () => {
    const el = document.getElementById('ad-lead-form');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div style={{ background: 'var(--bg-body, #070b13)', color: 'var(--text-primary, #f8fafc)', minHeight: '100vh', overflowX: 'hidden' }}>
      {/* 1. Header (Distraction-Free PPC Header) */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 999,
          background: 'rgba(9, 14, 23, 0.92)',
          backdropFilter: 'blur(16px)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          padding: '14px 24px',
        }}
      >
        <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '1.45rem', fontWeight: 900, letterSpacing: '-0.5px', color: '#ffffff' }}>
                Sap<span style={{ color: '#0066ff' }}>Cod</span>
              </span>
              <span style={{ fontSize: '0.65rem', padding: '2px 8px', borderRadius: '4px', background: 'rgba(0,102,255,0.2)', color: '#38bdf8', fontWeight: 700, textTransform: 'uppercase' }}>
                Enterprise
              </span>
            </Link>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ alignItems: 'center', gap: '8px' }} className="d-none d-md-flex">
              <span className="live-beacon"></span>
              <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                Google &amp; Meta Verified Delivery Partner
              </span>
            </div>

            <button
              type="button"
              onClick={() => setAppointmentModalOpen(true)}
              style={{
                background: 'rgba(16, 185, 129, 0.12)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                color: '#10b981',
                padding: '8px 16px',
                borderRadius: '8px',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <i className="fas fa-calendar-check" style={{ marginRight: '6px' }}></i> Book Strategy Call
            </button>

            <button
              type="button"
              onClick={scrollToQuote}
              style={{
                background: 'linear-gradient(135deg, #0066ff, #0052cc)',
                border: 'none',
                color: '#ffffff',
                padding: '9px 20px',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 4px 16px rgba(0, 102, 255, 0.35)',
              }}
            >
              Instant Architecture Audit <i className="fas fa-arrow-right" style={{ marginLeft: '6px' }}></i>
            </button>
          </div>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section style={{ position: 'relative', padding: '70px 24px 60px', overflow: 'hidden' }}>
        {/* Ambient SVG Flowline Background */}
        <div className="cyber-motion-backdrop" aria-hidden="true">
          <svg width="100%" height="100%" viewBox="0 0 1000 600" fill="none" style={{ position: 'absolute', inset: 0, opacity: 0.7 }}>
            <path d="M0 100 H 400 V 300 H 800" stroke="rgba(0,102,255,0.18)" strokeWidth="1.5" />
            <path d="M0 100 H 400 V 300 H 800" stroke="rgba(0,102,255,0.7)" strokeWidth="2" className="stroke-flow-line" />
            <path d="M1000 450 H 600 V 250 H 200" stroke="rgba(16,185,129,0.18)" strokeWidth="1.5" />
            <path d="M1000 450 H 600 V 250 H 200" stroke="rgba(16,185,129,0.7)" strokeWidth="2" className="stroke-flow-line-fast" />
            <circle cx="400" cy="300" r="5" fill="#0066ff" className="motion-pulse" />
            <circle cx="600" cy="250" r="5" fill="#10b981" className="motion-pulse" />
          </svg>
        </div>

        <div style={{ maxWidth: '1240px', margin: '0 auto', position: 'relative', zIndex: 2 }}>
          {/* Tag Pill */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '6px 14px',
                borderRadius: '999px',
                background: 'rgba(0, 102, 255, 0.1)',
                border: '1px solid rgba(0, 102, 255, 0.25)',
                color: '#38bdf8',
                fontSize: '0.78rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.8px',
              }}
            >
              <SecurityShieldIcon size={18} badge={false} /> High-Growth Campaign 2026 // Tier-1 Engineering
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '48px', alignItems: 'center' }}>
            {/* Left Copy */}
            <div>
              <h1
                style={{
                  fontSize: 'clamp(2.1rem, 3.8vw, 3.4rem)',
                  fontWeight: 900,
                  lineHeight: 1.15,
                  letterSpacing: '-0.03em',
                  marginBottom: '20px',
                  color: '#ffffff',
                }}
              >
                Transforming Enterprises with{' '}
                <span style={{ background: 'linear-gradient(135deg, #0066ff, #38bdf8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                  {headlineTopic}
                </span>
              </h1>

              <p style={{ fontSize: '1.05rem', color: '#94a3b8', lineHeight: 1.6, marginBottom: '28px', maxWidth: '580px' }}>
                We construct institutional-grade digital ecosystems — from zero-latency algorithmic trading engines to autonomous AI agents and enterprise micro-SaaS platforms. Designed for scale, delivered in 4–6 weeks.
              </p>

              {/* High-Impact Proof Metric Strip */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '32px' }}>
                <div style={{ padding: '14px', background: 'rgba(255,255,255,0.03)', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#10b981', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    175+ <TrendUpIcon size={20} badge={false} />
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Deployed Systems</div>
                </div>

                <div style={{ padding: '14px', background: 'rgba(255,255,255,0.03)', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#0066ff' }}>&lt; 50ms</div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Algo Latency SLA</div>
                </div>

                <div style={{ padding: '14px', background: 'rgba(255,255,255,0.03)', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#f59e0b' }}>100%</div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>IP Code Handover</div>
                </div>
              </div>

              {/* Guarantees */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '18px', fontSize: '0.82rem', color: '#cbd5e1' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <i className="fas fa-check-circle" style={{ color: '#10b981' }}></i> Mutual NDA on Day 1
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <i className="fas fa-check-circle" style={{ color: '#10b981' }}></i> ISO 27001 Certified Security
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <i className="fas fa-check-circle" style={{ color: '#10b981' }}></i> 14-Day Milestone Warranty
                </span>
              </div>
            </div>

            {/* Right: High-Converting Lead Capture Card */}
            <div
              id="ad-lead-form"
              style={{
                background: 'rgba(15, 23, 42, 0.85)',
                backdropFilter: 'blur(20px)',
                borderRadius: '18px',
                border: '1px solid rgba(0, 102, 255, 0.25)',
                boxShadow: '0 20px 50px -10px rgba(0,0,0,0.6), 0 0 30px rgba(0, 102, 255, 0.1)',
                padding: '32px 28px',
                position: 'relative',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                <div>
                  <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '1px', color: '#0066ff', fontWeight: 800 }}>
                    PRIORITY PPC FAST-TRACK
                  </span>
                  <h3 style={{ fontSize: '1.3rem', fontWeight: 800, margin: '4px 0 0', color: '#ffffff' }}>
                    Request Custom Scope &amp; Architecture Audit
                  </h3>
                </div>
                <StatisticsIcon size={38} badgeVariant="cyan" animated={true} />
              </div>

              {submittedRef ? (
                <div style={{ textAlign: 'center', padding: '36px 12px' }}>
                  <div style={{ fontSize: '3rem', marginBottom: '12px' }}>🚀</div>
                  <h4 style={{ fontSize: '1.25rem', color: '#10b981', marginBottom: '8px', fontWeight: 800 }}>
                    Inquiry Received &amp; AI Scoped!
                  </h4>
                  <p style={{ fontSize: '0.88rem', color: '#94a3b8', lineHeight: 1.5, marginBottom: '20px' }}>
                    Your priority reference is <strong>{submittedRef}</strong>. Our Lead Solutions Architect is reviewing your requirements. Expected preliminary scope in <strong>&lt; 30 minutes</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setAppointmentModalOpen(true)}
                    style={{
                      background: 'linear-gradient(135deg, #10b981, #059669)',
                      color: '#ffffff',
                      border: 'none',
                      padding: '12px 24px',
                      borderRadius: '8px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Lock Strategy Call on Calendar
                  </button>
                </div>
              ) : (
                <form onSubmit={handleFormSubmit} style={{ display: 'grid', gap: '14px' }}>
                  {errorMessage && (
                    <div style={{ padding: '10px', borderRadius: '8px', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', fontSize: '0.82rem' }}>
                      {errorMessage}
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                        Your Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="John Doe"
                        value={formData.fullName}
                        onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                        style={{
                          width: '100%',
                          background: 'rgba(255,255,255,0.05)',
                          border: '1px solid rgba(255,255,255,0.12)',
                          borderRadius: '8px',
                          padding: '10px 14px',
                          color: '#ffffff',
                          fontSize: '0.88rem',
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                        Work Email *
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="john@company.com"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        style={{
                          width: '100%',
                          background: 'rgba(255,255,255,0.05)',
                          border: '1px solid rgba(255,255,255,0.12)',
                          borderRadius: '8px',
                          padding: '10px 14px',
                          color: '#ffffff',
                          fontSize: '0.88rem',
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                        Phone / WhatsApp *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="+91 98765 43210"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        style={{
                          width: '100%',
                          background: 'rgba(255,255,255,0.05)',
                          border: '1px solid rgba(255,255,255,0.12)',
                          borderRadius: '8px',
                          padding: '10px 14px',
                          color: '#ffffff',
                          fontSize: '0.88rem',
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                        Company / Brand
                      </label>
                      <input
                        type="text"
                        placeholder="Company Ltd."
                        value={formData.companyName}
                        onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                        style={{
                          width: '100%',
                          background: 'rgba(255,255,255,0.05)',
                          border: '1px solid rgba(255,255,255,0.12)',
                          borderRadius: '8px',
                          padding: '10px 14px',
                          color: '#ffffff',
                          fontSize: '0.88rem',
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                        Core Domain
                      </label>
                      <select
                        value={formData.serviceCategory}
                        onChange={(e) => {
                          setFormData({ ...formData, serviceCategory: e.target.value });
                          if (e.target.value === 'auto-trading-strategy') setServiceType('algo');
                          else if (e.target.value === 'ai-integration-agents') setServiceType('ai');
                          else if (e.target.value === 'workflow-automation') setServiceType('automation');
                          else setServiceType('saas');
                        }}
                        style={{
                          width: '100%',
                          background: '#0e1726',
                          border: '1px solid rgba(255,255,255,0.12)',
                          borderRadius: '8px',
                          padding: '10px 14px',
                          color: '#ffffff',
                          fontSize: '0.85rem',
                        }}
                      >
                        <option value="auto-trading-strategy">Algo Trading &amp; Broker API</option>
                        <option value="ai-integration-agents">AI Agents &amp; Enterprise RAG</option>
                        <option value="web-saas-development">Web Application / Micro-SaaS</option>
                        <option value="custom-core-software">Enterprise ERP / Core IT</option>
                        <option value="workflow-automation">n8n / Pipeline Automation</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                        Estimated Budget
                      </label>
                      <select
                        value={formData.budgetRange}
                        onChange={(e) => setFormData({ ...formData, budgetRange: e.target.value })}
                        style={{
                          width: '100%',
                          background: '#0e1726',
                          border: '1px solid rgba(255,255,255,0.12)',
                          borderRadius: '8px',
                          padding: '10px 14px',
                          color: '#ffffff',
                          fontSize: '0.85rem',
                        }}
                      >
                        <option value="$1,000 - $2,500">$1,000 - $2,500 (₹80K - ₹2L)</option>
                        <option value="$2,500 - $5,000">$2,500 - $5,000 (₹2L - ₹4L)</option>
                        <option value="$5,000 - $15,000">$5,000 - $15,000 (₹4L - ₹12L)</option>
                        <option value="$15,000+">$15,000+ (Enterprise Custom)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                      Key Objectives &amp; Technical Requirements
                    </label>
                    <textarea
                      rows={2}
                      placeholder="e.g. Zerodha + Angel API bridge with sub-second execution and master-child copy trading."
                      value={formData.projectDetails}
                      onChange={(e) => setFormData({ ...formData, projectDetails: e.target.value })}
                      style={{
                        width: '100%',
                        background: 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(255,255,255,0.12)',
                        borderRadius: '8px',
                        padding: '10px 14px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                        resize: 'none',
                      }}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    style={{
                      width: '100%',
                      background: 'linear-gradient(135deg, #0066ff, #0052cc)',
                      color: '#ffffff',
                      border: 'none',
                      padding: '13px',
                      borderRadius: '8px',
                      fontWeight: 800,
                      fontSize: '0.95rem',
                      cursor: submitting ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      boxShadow: '0 6px 20px rgba(0, 102, 255, 0.4)',
                    }}
                  >
                    {submitting ? 'Generating AI Scope...' : 'Submit & Receive Instant AI Scope'}
                    <i className="fas fa-bolt"></i>
                  </button>

                  <div style={{ textAlign: 'center', fontSize: '0.72rem', color: '#64748b' }}>
                    🔒 100% Privacy Protected. Zero spam. NDA protection guaranteed.
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Interactive Instant Cost & ROI Estimator Widget */}
      <section style={{ padding: '80px 24px', background: 'rgba(255, 255, 255, 0.015)', borderTop: '1px solid rgba(255,255,255,0.06)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '40px' }}>
            <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '1px', color: '#10b981', fontWeight: 800 }}>
              TRANSPARENT ARCHITECTURAL PRICING
            </span>
            <h2 style={{ fontSize: 'clamp(1.7rem, 2.8vw, 2.3rem)', fontWeight: 800, color: '#ffffff', marginTop: '6px' }}>
              Instant Project Scope &amp; ROI Calculator
            </h2>
            <p style={{ color: '#94a3b8', fontSize: '0.92rem' }}>
              Select your domain and parameters to view real-time production investment estimates.
            </p>
          </div>

          <div
            style={{
              background: '#0d1424',
              borderRadius: '16px',
              border: '1px solid rgba(0, 102, 255, 0.2)',
              padding: '36px 32px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '36px',
            }}
          >
            {/* Left Controls */}
            <div>
              <div style={{ marginBottom: '24px' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#cbd5e1', display: 'block', marginBottom: '10px' }}>
                  1. Choose System Architecture:
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setServiceType('algo')}
                    style={{
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: serviceType === 'algo' ? '2px solid #0066ff' : '1px solid rgba(255,255,255,0.08)',
                      background: serviceType === 'algo' ? 'rgba(0,102,255,0.18)' : 'rgba(255,255,255,0.03)',
                      color: serviceType === 'algo' ? '#38bdf8' : '#94a3b8',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <TrendUpIcon size={22} badge={false} /> Algo Trading
                  </button>

                  <button
                    type="button"
                    onClick={() => setServiceType('ai')}
                    style={{
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: serviceType === 'ai' ? '2px solid #8b5cf6' : '1px solid rgba(255,255,255,0.08)',
                      background: serviceType === 'ai' ? 'rgba(139,92,246,0.18)' : 'rgba(255,255,255,0.03)',
                      color: serviceType === 'ai' ? '#c084fc' : '#94a3b8',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <RetinaScanIcon size={22} badge={false} /> AI Agents
                  </button>

                  <button
                    type="button"
                    onClick={() => setServiceType('saas')}
                    style={{
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: serviceType === 'saas' ? '2px solid #0066ff' : '1px solid rgba(255,255,255,0.08)',
                      background: serviceType === 'saas' ? 'rgba(0,102,255,0.18)' : 'rgba(255,255,255,0.03)',
                      color: serviceType === 'saas' ? '#38bdf8' : '#94a3b8',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <WalletIcon size={22} badge={false} /> SaaS MVP
                  </button>

                  <button
                    type="button"
                    onClick={() => setServiceType('automation')}
                    style={{
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: serviceType === 'automation' ? '2px solid #10b981' : '1px solid rgba(255,255,255,0.08)',
                      background: serviceType === 'automation' ? 'rgba(16,185,129,0.18)' : 'rgba(255,255,255,0.03)',
                      color: serviceType === 'automation' ? '#6ee7b7' : '#94a3b8',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <DecentralizationIcon size={22} badge={false} /> Automation
                  </button>
                </div>
              </div>

              {/* Company Scale Slider */}
              <div style={{ marginBottom: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 700, color: '#cbd5e1', marginBottom: '8px' }}>
                  <span>2. Business Scale Tier:</span>
                  <span style={{ color: '#0066ff' }}>
                    {companyScale === 1 ? 'Early Startup (< 10 Users)' : companyScale === 2 ? 'Growth SME (10-100 Users)' : 'Enterprise (> 100 Users)'}
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="3"
                  step="1"
                  value={companyScale}
                  onChange={(e) => setCompanyScale(parseInt(e.target.value, 10))}
                  style={{ width: '100%', accentColor: '#0066ff' }}
                />
              </div>

              {/* Timeline Slider */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 700, color: '#cbd5e1', marginBottom: '8px' }}>
                  <span>3. Desired Delivery Timeline:</span>
                  <span style={{ color: '#10b981' }}>{timelineWeeks} Weeks</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="8"
                  step="1"
                  value={timelineWeeks}
                  onChange={(e) => setTimelineWeeks(parseInt(e.target.value, 10))}
                  style={{ width: '100%', accentColor: '#10b981' }}
                />
              </div>
            </div>

            {/* Right Result Card */}
            <div
              style={{
                background: 'linear-gradient(135deg, rgba(0,102,255,0.08), rgba(16,185,129,0.08))',
                borderRadius: '12px',
                border: '1px solid rgba(0, 102, 255, 0.25)',
                padding: '28px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '1px', color: '#64748b', fontWeight: 700 }}>
                  ESTIMATED INVESTMENT TIER
                </span>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginTop: '6px' }}>
                  <span style={{ fontSize: '2.2rem', fontWeight: 900, color: '#ffffff' }}>
                    ${estimates.usd.toLocaleString()}
                  </span>
                  <span style={{ fontSize: '1.2rem', color: '#10b981', fontWeight: 700 }}>
                    / ₹{estimates.inr.toLocaleString()}
                  </span>
                </div>

                <div style={{ marginTop: '20px', display: 'grid', gap: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                    <span style={{ color: '#94a3b8' }}>Target Delivery:</span>
                    <strong style={{ color: '#ffffff' }}>{estimates.timeline}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                    <span style={{ color: '#94a3b8' }}>Historical Client ROI:</span>
                    <strong style={{ color: '#10b981' }}>{estimates.roi} Compound Lift</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                    <span style={{ color: '#94a3b8' }}>Code &amp; IP Ownership:</span>
                    <strong style={{ color: '#38bdf8' }}>100% Clean Handover</strong>
                  </div>
                </div>

                {/* 100% Flexible Pricing & Urgent Delivery Disclaimer */}
                <div
                  style={{
                    marginTop: '16px',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    background: 'rgba(0, 102, 255, 0.08)',
                    border: '1px dashed rgba(0, 102, 255, 0.3)',
                    fontSize: '0.76rem',
                    color: '#94a3b8',
                    lineHeight: 1.4,
                  }}
                >
                  <strong style={{ color: '#38bdf8' }}>
                    <i className="fas fa-bolt" style={{ marginRight: '4px' }}></i>
                    100% Scope Flexibility:
                  </strong>{' '}
                  All rates and timelines are baseline estimates. We adapt to your exact project scope and budget. <strong>Urgent fast-track delivery is available for priority launches.</strong>
                </div>
              </div>

              <div style={{ marginTop: '24px' }}>
                <button
                  type="button"
                  onClick={scrollToQuote}
                  style={{
                    width: '100%',
                    background: 'linear-gradient(135deg, #0066ff, #0052cc)',
                    color: '#ffffff',
                    border: 'none',
                    padding: '12px',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                  }}
                >
                  Apply Estimate to Scope <i className="fas fa-arrow-right" style={{ marginLeft: '6px' }}></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Direct Comparison: SapCod vs Traditional Agencies vs Freelancers */}
      <section style={{ padding: '80px 24px' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '40px' }}>
            <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '1px', color: '#0066ff', fontWeight: 800 }}>
              OBJECTIVE COMPARISON
            </span>
            <h2 style={{ fontSize: 'clamp(1.7rem, 2.8vw, 2.3rem)', fontWeight: 800, color: '#ffffff', marginTop: '6px' }}>
              Why Ambitious Leaders Choose SapCod
            </h2>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '600px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                  <th style={{ padding: '14px', fontSize: '0.85rem', color: '#94a3b8' }}>Feature / Standard</th>
                  <th style={{ padding: '14px', fontSize: '0.9rem', color: '#38bdf8', fontWeight: 800, background: 'rgba(0,102,255,0.1)', borderRadius: '8px 8px 0 0' }}>
                    SapCod Architecture
                  </th>
                  <th style={{ padding: '14px', fontSize: '0.85rem', color: '#94a3b8' }}>Legacy IT Agencies</th>
                  <th style={{ padding: '14px', fontSize: '0.85rem', color: '#94a3b8' }}>Freelancers</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '14px', fontSize: '0.85rem', color: '#cbd5e1' }}>Delivery Velocity</td>
                  <td style={{ padding: '14px', fontSize: '0.85rem', color: '#10b981', fontWeight: 700, background: 'rgba(0,102,255,0.05)' }}>
                    4–6 Weeks Production
                  </td>
                  <td style={{ padding: '14px', fontSize: '0.85rem', color: '#94a3b8' }}>4–9 Months</td>
                  <td style={{ padding: '14px', fontSize: '0.85rem', color: '#94a3b8' }}>Unpredictable</td>
                </tr>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '14px', fontSize: '0.85rem', color: '#cbd5e1' }}>SLA &amp; Production Latency</td>
                  <td style={{ padding: '14px', fontSize: '0.85rem', color: '#10b981', fontWeight: 700, background: 'rgba(0,102,255,0.05)' }}>
                    99.9% Uptime &amp; &lt;50ms
                  </td>
                  <td style={{ padding: '14px', fontSize: '0.85rem', color: '#94a3b8' }}>Basic Best-Effort</td>
                  <td style={{ padding: '14px', fontSize: '0.85rem', color: '#94a3b8' }}>No SLA</td>
                </tr>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '14px', fontSize: '0.85rem', color: '#cbd5e1' }}>Code &amp; IP Ownership</td>
                  <td style={{ padding: '14px', fontSize: '0.85rem', color: '#10b981', fontWeight: 700, background: 'rgba(0,102,255,0.05)' }}>
                    100% Upfront Clean Handover
                  </td>
                  <td style={{ padding: '14px', fontSize: '0.85rem', color: '#94a3b8' }}>Proprietary Lock-in</td>
                  <td style={{ padding: '14px', fontSize: '0.85rem', color: '#94a3b8' }}>Fragmented</td>
                </tr>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '14px', fontSize: '0.85rem', color: '#cbd5e1' }}>AI &amp; Algo Trading Native</td>
                  <td style={{ padding: '14px', fontSize: '0.85rem', color: '#10b981', fontWeight: 700, background: 'rgba(0,102,255,0.05)' }}>
                    Yes (LangGraph, PineScript, CAPI)
                  </td>
                  <td style={{ padding: '14px', fontSize: '0.85rem', color: '#94a3b8' }}>Outsourced / Legacy</td>
                  <td style={{ padding: '14px', fontSize: '0.85rem', color: '#94a3b8' }}>Experimental</td>
                </tr>
                <tr>
                  <td style={{ padding: '14px', fontSize: '0.85rem', color: '#cbd5e1' }}>Security &amp; Compliance</td>
                  <td style={{ padding: '14px', fontSize: '0.85rem', color: '#10b981', fontWeight: 700, background: 'rgba(0,102,255,0.05)' }}>
                    ISO 27001 &amp; AES-256
                  </td>
                  <td style={{ padding: '14px', fontSize: '0.85rem', color: '#94a3b8' }}>Additional Cost</td>
                  <td style={{ padding: '14px', fontSize: '0.85rem', color: '#94a3b8' }}>Rarely Implemented</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 6. Sticky Bottom Conversion Bar */}
      <div
        style={{
          position: 'sticky',
          bottom: 0,
          zIndex: 998,
          background: 'rgba(9, 14, 23, 0.95)',
          backdropFilter: 'blur(16px)',
          borderTop: '1px solid rgba(0, 102, 255, 0.3)',
          padding: '12px 24px',
          boxShadow: '0 -4px 20px rgba(0,0,0,0.5)',
        }}
      >
        <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="live-beacon"></span>
            <span style={{ fontSize: '0.85rem', color: '#cbd5e1', fontWeight: 600 }}>
              Special PPC Fast-Track: Only 2 Client Slots Available for This Sprint
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              onClick={() => setAppointmentModalOpen(true)}
              style={{
                background: 'transparent',
                border: '1px solid rgba(255,255,255,0.2)',
                color: '#ffffff',
                padding: '8px 16px',
                borderRadius: '8px',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <i className="fas fa-phone-alt" style={{ marginRight: '6px' }}></i> Request Callback
            </button>

            <button
              type="button"
              onClick={scrollToQuote}
              style={{
                background: 'linear-gradient(135deg, #0066ff, #0052cc)',
                border: 'none',
                color: '#ffffff',
                padding: '8px 20px',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(0,102,255,0.4)',
              }}
            >
              Get Instant Quote Now <i className="fas fa-arrow-right" style={{ marginLeft: '6px' }}></i>
            </button>
          </div>
        </div>
      </div>

      {/* Appointment Modal Trigger */}
      <AppointmentModal isOpen={appointmentModalOpen} onClose={() => setAppointmentModalOpen(false)} />
    </div>
  );
}
