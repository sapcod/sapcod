'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AppointmentModal from '@/components/AppointmentModal';
import RemotionPlayerCard, { useCurrentTheme } from '@/components/remotion/RemotionPlayerCard';
import { SebiRaIaComposition } from '@/components/remotion/SebiRaIaComposition';

const CORE_MODULES = [
  {
    num: '01',
    title: 'Automated KYC & eSign Onboarding',
    icon: 'fas fa-fingerprint',
    accent: '#0284c7',
    bgGlow: 'rgba(2, 132, 199, 0.12)',
    summary:
      'PAN OCR & Live Verification, CVL KRA Status Check, Digio DigiLocker KYC, 12-Page MITC Agreement & Aadhaar eSign with ₹1.51L Fee Cap Enforcement.',
    highlights: [
      'Instant PAN OCR + Live Verification',
      'CVL KRA & Digio DigiLocker KYC',
      '12-Page MITC + Aadhaar eSign',
      'Automated ₹1.51L IA Fee Cap Guard',
    ],
  },
  {
    num: '02',
    title: 'SEBI Reg 25(3) Audit Center',
    icon: 'fas fa-file-shield',
    accent: '#059669',
    bgGlow: 'rgba(5, 150, 105, 0.12)',
    summary:
      '1-Click 8-Folder Excel Audit Export, Research Archive (5-Yr Retention), Staff NISM Tracker, Personal Trade Checks & Monthly Complaint Board.',
    highlights: [
      '1-Click 8-Folder Audit Export',
      '5-Year Immutable Research Archive',
      'Staff NISM & Personal Trade Checks',
      'Monthly SEBI Complaint Board',
    ],
  },
  {
    num: '03',
    title: 'Real-Time Signal Desk & Client Portal',
    icon: 'fas fa-tower-broadcast',
    accent: '#0ea5e9',
    bgGlow: 'rgba(14, 165, 233, 0.12)',
    summary:
      'Instant Market Tip Broadcaster, Telegram Sync, Partial Profit/Loss Booking, Live Verified P&L Ledger, Client Trade Journal & Plan Pause Controls.',
    highlights: [
      'Instant Multi-Channel Tip Broadcast',
      'Live Telegram & Client Portal Sync',
      'Partial Profit/Loss & Verified P&L',
      'Client Trade Journal & Plan Pause',
    ],
  },
  {
    num: '04',
    title: 'Multi-Gateway Payments & GST Invoicing',
    icon: 'fas fa-file-invoice-dollar',
    accent: '#6366f1',
    bgGlow: 'rgba(99, 102, 241, 0.12)',
    summary:
      'Auto Payment Links (Cashfree, PineLabs & Bank Wire), Full Success/Failure Logs, and 18% GST Tax Invoice PDFs with 3 Templates.',
    highlights: [
      'Cashfree, PineLabs & Bank Wire',
      'Automated Payment Link Dispatch',
      'Full Webhook Success/Failure Logs',
      '18% GST Tax Invoice PDFs (3 Styles)',
    ],
  },
  {
    num: '05',
    title: 'Lead Growth, AI Voice & Ads Tracking',
    icon: 'fas fa-filter-circle-dollar',
    accent: '#0d9488',
    bgGlow: 'rgba(13, 148, 136, 0.12)',
    summary:
      'Lead CRM, Level-Wise Round-Robin Distribution, 5-Day Trial Automation, Meta/Google Ads CAPI.',
    highlights: [
      'High-Conversion SEBI Lead CRM',
      'Level-Wise Round-Robin Routing',
      '5-Day Compliant Trial Automation',
      'Meta & Google Ads Server CAPI',
    ],
  },
  {
    num: '06',
    title: 'Team Hierarchy, Chat & AI Analyst',
    icon: 'fas fa-sitemap',
    accent: '#10b981',
    bgGlow: 'rgba(16, 185, 129, 0.12)',
    summary:
      '4-Tier Staff Access (L1–L4), HR Payroll & Commissions, Internal Staff Chat + Support Desk (5MB File Sharing), Email Studio & AI Data Analyst.',
    highlights: [
      '4-Tier RBAC Hierarchy (L1–L4)',
      'HR Payroll & Sales Commissions',
      'Staff Chat + 5MB Support Desk',
      'Email Studio & AI Data Analyst',
    ],
  },
];

const STACK_INTEGRATIONS = [
  { name: 'Google Docs', icon: 'fas fa-file-lines', color: '#2563eb' },
  { name: 'Google Meet', icon: 'fas fa-video', color: '#059669' },
  { name: 'Google Keep', icon: 'fas fa-lightbulb', color: '#d97706' },
  { name: 'Mailchimp', icon: 'fas fa-envelope-open-text', color: '#ca8a04' },
  { name: 'WATI WhatsApp', icon: 'fab fa-whatsapp', color: '#16a34a' },
  { name: 'Telegram', icon: 'fab fa-telegram', color: '#0284c7' },
  { name: 'Digio KYC/eSign', icon: 'fas fa-signature', color: '#4f46e5' },
  { name: 'Cashfree & More', icon: 'fas fa-credit-card', color: '#0f766e' },
];

const SHOWCASE_GALLERY = [
  {
    src: '/assets/sebi-audit-center.jpg',
    title: 'SEBI Reg 25(3) Audit & KYC Center',
    caption: 'PAN OCR, DigiLocker KYC, 12-Page MITC eSign & 1-Click 8-Folder Excel Audit Export.',
  },
  {
    src: '/assets/sebi-signal-desk.jpg',
    title: 'Real-Time Signal Desk & P&L Ledger',
    caption: 'Instant market tip broadcaster with Telegram sync, partial booking & 18% GST billing.',
  },
  {
    src: '/assets/sebi-platform-overview.jpg',
    title: 'Unified Compliance & Growth Architecture',
    caption: 'Complete 6-stage automation blueprint built exclusively for SEBI RAs & IAs.',
  },
];

export default function SebiRaIaPageClient() {
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const theme = useCurrentTheme();
  const isLight = theme === 'light';

  const cardBg = isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.78)';
  const subSurfaceBg = isLight ? '#f1f5f9' : 'rgba(255, 255, 255, 0.04)';
  const cardBorder = isLight ? '1px solid rgba(15, 23, 42, 0.09)' : '1px solid rgba(56, 189, 248, 0.2)';
  const cardShadow = isLight
    ? '0 14px 36px rgba(15, 23, 42, 0.07)'
    : '0 20px 50px rgba(0, 0, 0, 0.35)';
  const titleColor = isLight ? '#0f172a' : '#f8fafc';
  const mutedColor = isLight ? '#475569' : '#94a3b8';

  return (
    <>
      <Header
        onOpenAppointment={() => setAppointmentModalOpen(true)}
        onOpenQuote={() => {
          window.location.href = '/#quote';
        }}
      />

      <main className="svc-detail-main">
        {/* ============================================================
            HERO SECTION (MATCHING OTHER SERVICE PAGES)
            ============================================================ */}
        <section
          className="sp-hero-section"
          style={{
            paddingTop: '124px',
            paddingBottom: '72px',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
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
            {/* Breadcrumb */}
            <div className="sp-text-muted" style={{ marginBottom: '22px', fontSize: '0.85rem' }}>
              <Link href="/" style={{ color: '#0066ff', textDecoration: 'none', fontWeight: 600 }}>
                Home
              </Link>{' '}
              <span style={{ margin: '0 8px', opacity: 0.5 }}>/</span>{' '}
              <span className="sp-heading" style={{ fontWeight: 700 }}>
                SEBI RA / IA Automation Software
              </span>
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
              {/* Left Column */}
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
                    BUILT FOR SEBI RAs &amp; IAs
                  </span>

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
                    <i className="fas fa-shield-halved"></i> 100% Audit Ready &bull; Enterprise Customizable
                  </span>
                </div>

                <h1 className="sp-h1">
                  Run Your Entire SEBI RA / IA Business on Autopilot
                </h1>

                <p className="sp-p-lead">
                  From Lead Capture, PAN OCR, DigiLocker KYC &amp; Aadhaar eSign to Live Signals,
                  18% GST Billing &amp; Reg 25(3) Audit Exports — 100% customizable at enterprise scale.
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
                    <i className="fas fa-calendar-check"></i> Book Free Live Demo
                  </button>

                  <Link
                    href="/#quote"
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
                    <i className="fas fa-layer-group"></i> Request Custom Enterprise Build
                  </Link>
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
                  {[
                    { value: '100%', label: 'AUDIT READINESS' },
                    { value: '6-Stage', label: 'KYC TO SIGNALS' },
                    { value: '5-Year', label: 'REG 25(3) VAULT' },
                  ].map((m, idx) => (
                    <div
                      key={idx}
                      className="sp-metric-card"
                      style={{ textAlign: 'center', padding: '14px 10px' }}
                    >
                      <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#0066ff', lineHeight: 1.1 }}>
                        {m.value}
                      </div>
                      <div className="sp-text-muted" style={{ fontSize: '0.7rem', textTransform: 'uppercase', fontWeight: 700, marginTop: '4px' }}>
                        {m.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: Live SEBI Remotion Motion Graphic */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ width: '100%', maxWidth: '540px', position: 'relative' }}>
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
                      <span>// LIVE SEBI COMPLIANCE ENGINE</span>
                    </div>
                    <span style={{ color: '#10b981', fontWeight: 700 }}>60 FPS • Real-Time</span>
                  </div>

                  <RemotionPlayerCard
                    component={SebiRaIaComposition}
                    durationInFrames={480}
                    compositionWidth={560}
                    compositionHeight={440}
                    fps={60}
                    style={{ borderRadius: '0 0 18px 18px' }}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            CORE FEATURES PRESENTATION (BELOW HERO BANNER: 01 TO 06)
            ============================================================ */}
        <section className="sp-subservices-section" style={{ padding: '56px 0' }}>
          <div className="container">
            <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 38px' }}>
              <span
                style={{
                  display: 'inline-block',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: '#059669',
                  marginBottom: '10px',
                }}
              >
                // 06 CORE COMPLIANCE &amp; REVENUE MODULES
              </span>
              <h2
                style={{
                  fontSize: 'clamp(1.6rem, 3vw, 2.25rem)',
                  fontWeight: 800,
                  color: titleColor,
                  marginBottom: '10px',
                }}
              >
                Everything a SEBI RA / IA Firm Needs in One System
              </h2>
              <p style={{ color: mutedColor, fontSize: '0.98rem' }}>
                Eliminate manual spreadsheets, disconnected tools, and audit anxiety with automated
                end-to-end compliance and client execution.
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))',
                gap: '24px',
              }}
            >
              {CORE_MODULES.map((mod) => (
                <div
                  key={mod.num}
                  style={{
                    background: cardBg,
                    border: cardBorder,
                    borderRadius: '18px',
                    padding: '26px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '18px',
                    boxShadow: cardShadow,
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: '12px',
                        marginBottom: '14px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div
                          style={{
                            width: '42px',
                            height: '42px',
                            borderRadius: '12px',
                            background: mod.bgGlow,
                            color: mod.accent,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '1.1rem',
                            flexShrink: 0,
                          }}
                        >
                          <i className={mod.icon}></i>
                        </div>
                        <h3 style={{ fontSize: '1.08rem', fontWeight: 800, color: titleColor, margin: 0, lineHeight: 1.3 }}>
                          {mod.title}
                        </h3>
                      </div>

                      <span
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          fontFamily: 'monospace',
                          padding: '4px 10px',
                          borderRadius: '8px',
                          background: mod.bgGlow,
                          color: mod.accent,
                          flexShrink: 0,
                        }}
                      >
                        {mod.num}
                      </span>
                    </div>

                    <p style={{ fontSize: '0.9rem', lineHeight: 1.6, color: mutedColor, margin: 0 }}>
                      {mod.summary}
                    </p>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      borderTop: isLight
                        ? '1px solid rgba(15, 23, 42, 0.08)'
                        : '1px solid rgba(148, 163, 184, 0.14)',
                      paddingTop: '14px',
                    }}
                  >
                    {mod.highlights.map((item) => (
                      <div
                        key={item}
                        style={{
                          fontSize: '0.82rem',
                          fontWeight: 600,
                          color: titleColor,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '9px',
                        }}
                      >
                        <i className="fas fa-check-circle" style={{ color: mod.accent, fontSize: '0.8rem', flexShrink: 0 }}></i>
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* ============================================================
                PLATFORM VISUAL SHOWCASE GALLERY
                ============================================================ */}
            <div style={{ marginTop: '54px' }}>
              <div style={{ textAlign: 'center', maxWidth: '680px', margin: '0 auto 28px' }}>
                <span
                  style={{
                    display: 'inline-block',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    color: '#0284c7',
                    marginBottom: '8px',
                  }}
                >
                  // PRODUCT VISUAL TOUR
                </span>
                <h2 style={{ fontSize: 'clamp(1.45rem, 2.8vw, 2rem)', fontWeight: 800, color: titleColor }}>
                  Inside the SEBI RA / IA Command Interface
                </h2>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                  gap: '20px',
                }}
              >
                {SHOWCASE_GALLERY.map((item) => (
                  <div
                    key={item.src}
                    style={{
                      background: cardBg,
                      border: cardBorder,
                      borderRadius: '18px',
                      overflow: 'hidden',
                      boxShadow: cardShadow,
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <div
                      style={{
                        background: subSurfaceBg,
                        padding: '12px',
                        borderBottom: isLight
                          ? '1px solid rgba(15, 23, 42, 0.07)'
                          : '1px solid rgba(255, 255, 255, 0.06)',
                      }}
                    >
                      <img
                        src={item.src}
                        alt={item.title}
                        style={{
                          width: '100%',
                          height: '220px',
                          objectFit: 'cover',
                          borderRadius: '10px',
                          display: 'block',
                        }}
                      />
                    </div>
                    <div style={{ padding: '16px 20px' }}>
                      <h3 style={{ fontSize: '1.02rem', fontWeight: 800, color: titleColor, marginBottom: '4px' }}>
                        {item.title}
                      </h3>
                      <p style={{ fontSize: '0.84rem', color: mutedColor, margin: 0, lineHeight: 1.5 }}>
                        {item.caption}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ============================================================
                ENTERPRISE-LEVEL CUSTOMIZATION SECTION
                ============================================================ */}
            <div
              style={{
                marginTop: '44px',
                background: cardBg,
                border: cardBorder,
                borderRadius: '22px',
                padding: '32px 28px',
                boxShadow: cardShadow,
              }}
            >
              <div style={{ textAlign: 'center', maxWidth: '740px', margin: '0 auto 28px' }}>
                <span
                  style={{
                    display: 'inline-block',
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    color: '#10b981',
                    marginBottom: '8px',
                  }}
                >
                  // 100% TAILORED TO YOUR FIRM
                </span>
                <h2 style={{ fontSize: 'clamp(1.45rem, 2.8vw, 2rem)', fontWeight: 800, color: titleColor, marginBottom: '8px' }}>
                  Enterprise-Level Customization — Built Around Your Exact Workflow
                </h2>
                <p style={{ fontSize: '0.94rem', color: mutedColor, margin: 0, lineHeight: 1.6 }}>
                  Every SEBI RA / IA practice operates differently. We customize every module, integration,
                  compliance rule, and brand touchpoint to match your exact enterprise requirements.
                </p>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '16px',
                }}
              >
                {[
                  {
                    icon: 'fas fa-palette',
                    color: '#0284c7',
                    title: '100% White-Label Brand',
                    desc: 'Your own domain, custom client portal UI, branded 18% GST tax invoice templates, and custom email/WhatsApp sender.',
                  },
                  {
                    icon: 'fas fa-plug',
                    color: '#10b981',
                    title: 'Custom API & Gateway Hooks',
                    desc: 'Integrate your preferred broker bridge, Cashfree/PineLabs/Razorpay, Digio/Protean eSign, or internal CRM/ERP.',
                  },
                  {
                    icon: 'fas fa-sliders',
                    color: '#6366f1',
                    title: 'Bespoke Compliance Rules',
                    desc: 'Customize MITC agreements, ₹1.51L fee cap logic, multi-tier L1–L4 approval flows, and custom Reg 25(3) audit folders.',
                  },
                  {
                    icon: 'fas fa-server',
                    color: '#0d9488',
                    title: 'Dedicated VPC / On-Premise',
                    desc: 'Deploy on your own private cloud or dedicated server with isolated database, strict NDA, and full IP ownership.',
                  },
                ].map((feat) => (
                  <div
                    key={feat.title}
                    style={{
                      background: subSurfaceBg,
                      border: isLight ? '1px solid rgba(15, 23, 42, 0.08)' : '1px solid rgba(255, 255, 255, 0.07)',
                      borderRadius: '14px',
                      padding: '20px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                      <i className={feat.icon} style={{ color: feat.color, fontSize: '1.1rem' }}></i>
                      <h3 style={{ fontSize: '0.98rem', fontWeight: 800, color: titleColor, margin: 0 }}>{feat.title}</h3>
                    </div>
                    <p style={{ fontSize: '0.84rem', color: mutedColor, margin: 0, lineHeight: 1.55 }}>{feat.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* ============================================================
                CONNECTS WITH YOUR STACK BAR
                ============================================================ */}
            <div
              style={{
                marginTop: '34px',
                background: cardBg,
                border: cardBorder,
                borderRadius: '16px',
                padding: '18px 22px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '14px',
                boxShadow: cardShadow,
              }}
            >
              <span
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  letterSpacing: '0.07em',
                  color: mutedColor,
                  textTransform: 'uppercase',
                }}
              >
                Connects With Your Stack:
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                {STACK_INTEGRATIONS.map((tool) => (
                  <span
                    key={tool.name}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                      padding: '6px 12px',
                      borderRadius: '999px',
                      background: subSurfaceBg,
                      border: isLight
                        ? '1px solid rgba(15, 23, 42, 0.08)'
                        : '1px solid rgba(148, 163, 184, 0.18)',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: titleColor,
                    }}
                  >
                    <i className={tool.icon} style={{ color: tool.color }}></i>
                    {tool.name}
                  </span>
                ))}
              </div>
            </div>

            {/* ============================================================
                BOTTOM DEMO CTA BANNER
                ============================================================ */}
            <div
              style={{
                marginTop: '36px',
                borderRadius: '22px',
                padding: '34px 30px',
                background: isLight
                  ? 'linear-gradient(135deg, rgba(2, 132, 199, 0.08) 0%, rgba(16, 185, 129, 0.09) 100%)'
                  : 'linear-gradient(135deg, rgba(2, 132, 199, 0.14) 0%, rgba(16, 185, 129, 0.14) 100%)',
                border: '1px solid rgba(2, 132, 199, 0.25)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '20px',
              }}
            >
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#059669', letterSpacing: '0.08em' }}>
                  WHITE-LABEL &amp; DEDICATED CLOUD DEPLOYMENT
                </div>
                <h3 style={{ fontSize: '1.55rem', fontWeight: 800, color: titleColor, marginTop: '4px' }}>
                  Ready to Automate Your SEBI RA / IA Practice?
                </h3>
                <p style={{ color: mutedColor, fontSize: '0.94rem', marginTop: '4px', marginBottom: 0 }}>
                  Schedule a live walkthrough of the KYC pipeline, Reg 25(3) 8-folder export, and custom enterprise setup.
                </p>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => setAppointmentModalOpen(true)}
                  style={{
                    background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '12px',
                    padding: '14px 26px',
                    fontSize: '0.95rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 10px 26px rgba(16, 185, 129, 0.28)',
                  }}
                >
                  <i className="fas fa-calendar-check"></i> Book Free Live Demo &rarr;
                </button>
                <Link
                  href="/#quote"
                  style={{
                    background: cardBg,
                    color: titleColor,
                    border: cardBorder,
                    borderRadius: '12px',
                    padding: '14px 22px',
                    fontSize: '0.95rem',
                    fontWeight: 700,
                    textDecoration: 'none',
                  }}
                >
                  Request Custom Quote
                </Link>
              </div>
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
