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
  Clock,
  Cpu,
  CreditCard,
  Layers,
  MessageCircle,
  RefreshCw,
  Rocket,
  Server,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Webhook,
  Workflow,
  Zap,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { RelatedSolutionsStrip } from '@/components/ServiceSeoExtras';
import LeadMagnetCard from '@/components/LeadMagnetCard';
import AppointmentModal from '@/components/AppointmentModal';
import RemotionPlayerCard from '@/components/remotion/RemotionPlayerCard';
import { WorkflowAutomationComposition } from '@/components/remotion/WorkflowAutomationComposition';
import type { ServiceCategoryDef } from '@/lib/seo-data';

interface Props {
  service: ServiceCategoryDef;
}

export default function WorkflowAutomationLandingClient({ service }: Props) {
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const scrollToBlueprints = () => {
    const el = document.getElementById('workflow-blueprints');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const problems = [
    {
      icon: CreditCard,
      title: 'The Expensive “Zapier Tax”',
      desc: 'Paying per-task fees on Zapier or Make.com drains ₹1L–₹5L+ every year as your leads and orders scale.',
    },
    {
      icon: AlertTriangle,
      title: 'Silent Workflow Failures',
      desc: 'Cheap freelance automations break silently when an API hiccups—causing lost leads, missed invoices, and angry customers.',
    },
    {
      icon: Clock,
      title: 'Slow Manual Handoffs',
      desc: 'Leads from Meta, Google, or IndiaMART sit untouched for hours while your team manually updates Excel sheets and sends WhatsApp messages.',
    },
    {
      icon: Layers,
      title: 'Disconnected India-Stack Tools',
      desc: 'Getting Tally, GST invoicing, Razorpay, WhatsApp Cloud API, and your CRM to talk to each other feels impossible without custom engineering.',
    },
  ];

  const capabilities = [
    {
      icon: Server,
      title: 'Private Self-Hosted n8n & Python Engines',
      badge: 'Zero SaaS Tax',
      exclusive: true,
      desc: 'Unlimited workflow executions hosted on your own private cloud/VPS with 100% data privacy and zero per-task billing.',
    },
    {
      icon: MessageCircle,
      title: 'Instant Lead Capture & WhatsApp Qualification',
      badge: '< 10s Response',
      exclusive: false,
      desc: 'Capture leads from Meta Ads, Google, Website, or IndiaMART—trigger instant personalized WhatsApp replies, CRM updates, and sales rep alerts in under 10 seconds.',
    },
    {
      icon: CreditCard,
      title: 'Automated Billing, Payment & Tally/Accounting Sync',
      badge: null,
      exclusive: false,
      desc: 'Auto-generate GST invoices on Razorpay/UPI payments, reconcile ledgers, sync with Tally/Zoho Books, and send automated overdue payment reminders.',
    },
    {
      icon: Bot,
      title: 'AI-in-the-Loop Smart Workflows',
      badge: 'Sapcod Exclusive',
      exclusive: true,
      desc: 'Embed LLMs directly inside your pipelines to score leads, extract data from PDF invoices/KYC docs, summarize calls, and draft smart replies.',
    },
    {
      icon: RefreshCw,
      title: 'Self-Healing Logic & Error Alerting',
      badge: 'Zero Data Loss',
      exclusive: false,
      desc: 'Built-in auto-retry queues, dead-letter error handling, and instant Slack/WhatsApp alerts if any third-party API goes down—ensuring zero data loss.',
    },
    {
      icon: UserCheck,
      title: 'Client Onboarding & Internal Ops Pipelines',
      badge: null,
      exclusive: false,
      desc: 'Automate contract/eSign triggers (Digio/DocuSign), welcome emails, Slack/Teams channel creation, and daily founder KPI reports.',
    },
  ];

  const blueprints = [
    {
      title: 'Zero-Leakage Sales Funnel',
      badge: 'Lead Ops',
      steps: [
        'Meta / Google / IndiaMART Lead',
        'AI Lead Scoring',
        'Instant WhatsApp Welcome',
        'CRM Auto-Assign',
        'Follow-up Reminders',
      ],
    },
    {
      title: 'Hands-Free Finance & Billing',
      badge: 'FinOps',
      steps: [
        'Razorpay / Stripe Payment',
        'Auto GST Invoice PDF',
        'WhatsApp & Email Receipt',
        'Tally / Zoho Books Sync',
      ],
    },
    {
      title: 'Instant Client Onboarding',
      badge: 'Delivery',
      steps: [
        'Deal Won in CRM',
        'Auto Agreement / Digio eSign',
        'Client Portal Access',
        'Welcome Kit on WhatsApp',
        'Team Task Created',
      ],
    },
    {
      title: 'Founder Daily Ops Digest',
      badge: 'Executive AI',
      steps: [
        'CRM + Ad Accounts + Accounting',
        'AI Summary Engine',
        'Daily 9 PM WhatsApp / Slack Executive Report',
      ],
    },
  ];

  const ecosystemTools = [
    'n8n (Self-Hosted)',
    'Python / FastAPI',
    'Meta WhatsApp Cloud API',
    'Razorpay / Cashfree',
    'Tally Prime / Zoho Books',
    'HubSpot / Zoho CRM',
    'Google Workspace',
    'Slack / MS Teams',
    'OpenAI / Gemini',
    'IndiaMART / Meta Leads',
    'Digio eSign',
    'Custom Webhooks & APIs',
  ];

  const pricingTiers = [
    {
      name: 'Quick-Win Automation Sprint',
      price: '₹29,999',
      subPrice: 'or $399 USD • Delivery: 5–7 Days',
      popular: false,
      ctaLabel: 'Start Quick-Win Sprint',
      href: '/checkout?service=workflow-automation',
      features: [
        'Up to 2 High-Impact Workflows (e.g., Lead-to-WhatsApp + CRM Sync)',
        'Self-Hosted n8n Setup on Your Cloud',
        'Error Handling & Instant Failure Alerts',
        'Video Walkthrough & 15 Days Support',
      ],
    },
    {
      name: 'Turnkey Business Automation Suite',
      price: '₹79,000',
      subPrice: 'or $999 USD • Delivery: 1–3 Weeks',
      popular: true,
      ctaLabel: 'Deploy Turnkey Suite',
      href: '/checkout?service=workflow-automation',
      features: [
        'Up to 6 End-to-End Workflows (Sales, WhatsApp, Billing, Onboarding)',
        'Self-Hosted Private Cloud Engine (Zero Monthly Zapier Fees)',
        'AI-in-the-Loop Processing + Self-Healing Auto-Retry Logic',
        'Automated Invoicing, Payment Matching & CRM/Accounting Sync',
        'Complete Documentation, Team Training & 30 Days Tuning',
      ],
    },
    {
      name: 'Enterprise Ops & Custom API Pipelines',
      price: 'Custom Quote',
      subPrice: 'Fast-Track Sprints Available',
      popular: false,
      ctaLabel: 'Book Architecture Call',
      action: () => setAppointmentModalOpen(true),
      features: [
        'Unlimited Complex Multi-Department Pipelines & Custom Python Microservices',
        'Deep Tally/ERP, Legacy Database & Regulated FinTech Integrations',
        'Private VPC Deployment, Audit Logs & 99.9% SLA Monitoring',
        'Dedicated Automation Engineer',
      ],
    },
  ];

  const faqs = [
    {
      q: 'How does business workflow automation help our company save time and money?',
      a: 'It removes repetitive manual data entry, lead follow-ups, invoicing, and reporting—saving up to 80% of manual ops hours while eliminating human errors and lead leakage.',
    },
    {
      q: 'Do we have to pay expensive monthly software subscriptions like Zapier or Make.com?',
      a: 'No. We deploy self-hosted n8n and custom Python workers on your own private cloud/VPS, giving you unlimited workflow runs with ₹0 per-task SaaS fees.',
    },
    {
      q: 'What happens if a tool goes offline or an API connection fails?',
      a: 'Every pipeline includes self-healing retry queues, dead-letter logging, and instant WhatsApp/Slack alerts so no lead, payment, or invoice is ever dropped.',
    },
    {
      q: 'Which applications and Indian business tools (Tally, WhatsApp, Razorpay, CRMs) can you connect together?',
      a: 'We connect Tally Prime, Zoho Books, Meta WhatsApp Cloud API, Razorpay, Cashfree, Digio eSign, IndiaMART, Meta/Google Lead Forms, HubSpot, Zoho CRM, Google Sheets, Slack, and custom REST/GraphQL APIs.',
    },
    {
      q: 'Can you solve an urgent workflow bottleneck on short notice?',
      a: 'Yes. Our Quick-Win Automation Sprint goes live in 5–7 days, and priority urgent rollouts are available within days for pressing operational bottlenecks.',
    },
    {
      q: 'Is the automation pricing and timeline flexible?',
      a: 'Yes. All rates and timelines shown are baseline estimates—we customize the workflow count, integrations, and milestone plan to fit your exact operational stack.',
    },
    {
      q: 'What training and documentation do you provide for our staff?',
      a: 'We deliver complete workflow architecture diagrams, step-by-step video walkthroughs, error-handling SOPs, and a live handover training session for your team.',
    },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary, #FFFFFF)', color: 'var(--text-primary, #0F172A)' }}>
      <style>{`
        .wf-card {
          background: var(--bg-secondary, #FFFFFF);
          border: 1px solid var(--border-color, #D5E9EE);
          border-radius: 20px;
          transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
        }
        .wf-card:hover {
          transform: translateY(-4px);
          border-color: #45C4D6;
          box-shadow: 0 22px 44px -24px rgba(11, 93, 107, 0.28);
        }
        .wf-btn-primary {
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
        .wf-btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 18px 34px -12px rgba(11, 93, 107, 0.72);
        }
        .wf-btn-secondary {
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
        .wf-btn-secondary:hover {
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
                <span>Self-Hosted n8n &amp; Python • Zero Zapier Monthly Fees • 24/7 Self-Healing</span>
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
                Put Your Repetitive Business Operations on{' '}
                <span
                  style={{
                    background: 'linear-gradient(135deg, #0B5D6B 0%, #059669 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  100% Autopilot
                </span>{' '}
                — With Zero Monthly Task Fees.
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
                Stop paying staff to copy-paste data between leads, WhatsApp, CRMs, and accounting—and stop burning
                lakhs on Zapier/Make task limits. Sapcod engineers private, self-healing n8n &amp; AI automation
                pipelines that run 24/7 on your own cloud.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '26px' }}>
                <button type="button" onClick={() => setAppointmentModalOpen(true)} className="wf-btn-primary">
                  <span>Book a Free 15-Min Workflow Audit</span>
                  <ArrowRight size={17} />
                </button>
                <button type="button" onClick={scrollToBlueprints} className="wf-btn-secondary">
                  <span>See Ready-to-Deploy Workflows</span>
                  <ArrowRight size={17} />
                </button>
              </div>

              {/* Key Metrics Strip */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
                  gap: '10px',
                }}
              >
                {[
                  { val: '80%', label: 'Manual Work Eliminated' },
                  { val: '₹0', label: 'Per-Task SaaS Fees (Self-Hosted)' },
                  { val: 'Zero', label: 'Data Loss (Retry Queue)' },
                  { val: '24/7', label: 'Real-Time Operations Sync' },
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

            {/* Live Self-Healing Workflow Engine Motion Graphic */}
            <div style={{ borderRadius: '20px', overflow: 'hidden', border: '1px solid var(--border-color, #D5E9EE)', boxShadow: '0 24px 50px -24px rgba(11, 93, 107, 0.28)' }}>
              <RemotionPlayerCard
                component={WorkflowAutomationComposition}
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
                Why Manual Ops &amp; Cheap Zaps Break
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                Still Losing Leads, Time, and Money to Manual Copy-Paste &amp; Broken Zaps?
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(255px, 1fr))', gap: '20px' }}>
              {problems.map((p) => {
                const Icon = p.icon;
                return (
                  <div key={p.title} className="wf-card" style={{ padding: '24px' }}>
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

        {/* 3. CORE CAPABILITIES & "SAPCOD EXCLUSIVES" */}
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
                Core Capabilities &amp; Sapcod Exclusives
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                Production-Grade Automation — Engineered to Never Drop a Single Lead or Invoice
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '22px' }}>
              {capabilities.map((cap) => {
                const Icon = cap.icon;
                return (
                  <div
                    key={cap.title}
                    className="wf-card"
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

        {/* 4. READY-TO-DEPLOY WORKFLOW BLUEPRINTS */}
        <section id="workflow-blueprints" style={{ padding: '72px 20px', background: 'var(--bg-secondary, #F4FAFB)' }}>
          <div style={{ maxWidth: '1220px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', maxWidth: '760px', margin: '0 auto 40px' }}>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  color: '#0B5D6B',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                }}
              >
                Ready-to-Deploy Workflow Blueprints
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                Real Workflows We Build &amp; Deploy in Days
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
              {blueprints.map((bp) => (
                <div key={bp.title} className="wf-card" style={{ padding: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>{bp.title}</h3>
                    <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '3px 9px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B' }}>
                      {bp.badge}
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
                    {bp.steps.map((st, idx) => (
                      <React.Fragment key={st}>
                        <span
                          style={{
                            padding: '6px 10px',
                            borderRadius: '8px',
                            background: 'var(--bg-primary, #F8FAFC)',
                            border: '1px solid var(--border-color, #CBD5E1)',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                          }}
                        >
                          {st}
                        </span>
                        {idx < bp.steps.length - 1 && (
                          <ArrowRight size={14} color="#059669" style={{ flexShrink: 0 }} />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. CONNECTED ECOSYSTEM & TECH STACK */}
        <section style={{ padding: '64px 20px' }}>
          <div style={{ maxWidth: '1140px', margin: '0 auto', textAlign: 'center' }}>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 800,
                color: '#0B5D6B',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
              }}
            >
              Connected Ecosystem &amp; Tech Stack
            </span>
            <h2 style={{ margin: '8px 0 28px', fontSize: 'clamp(1.6rem, 3vw, 2.25rem)', fontWeight: 900 }}>
              We Connect Your Entire Business Stack Seamlessly
            </h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '10px' }}>
              {ecosystemTools.map((tool) => (
                <span
                  key={tool}
                  style={{
                    padding: '9px 16px',
                    borderRadius: '999px',
                    background: 'var(--bg-secondary, #F4FAFB)',
                    border: '1px solid var(--border-color, #CBD5E1)',
                    fontWeight: 800,
                    fontSize: '0.84rem',
                    color: '#0B5D6B',
                  }}
                >
                  {tool}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* 6. TRANSPARENT FLEXIBLE PRICING TIERS */}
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
                Transparent Flexible Pricing
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                One-Time Engineering. Unlimited Runs. Zero Monthly Task Tax.
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '22px', alignItems: 'stretch' }}>
              {pricingTiers.map((tier) => (
                <div
                  key={tier.name}
                  className="wf-card"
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
                      <div style={{ fontSize: '1.95rem', fontWeight: 900, color: '#0B5D6B' }}>{tier.price}</div>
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
                    <Link href={tier.href} className={tier.popular ? 'wf-btn-primary' : 'wf-btn-secondary'} style={{ width: '100%' }}>
                      <span>{tier.ctaLabel}</span>
                      <ArrowRight size={16} />
                    </Link>
                  ) : (
                    <button type="button" onClick={tier.action} className="wf-btn-secondary" style={{ width: '100%' }}>
                      <span>{tier.ctaLabel}</span>
                      <ArrowRight size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <p style={{ textAlign: 'center', marginTop: '24px', fontSize: '0.86rem', color: 'var(--text-secondary, #475569)', fontStyle: 'italic' }}>
              Note: All rates and timelines are flexible baselines tailored to your exact stack. Priority urgent rollout
              available within days for pressing operational bottlenecks.
            </p>
          </div>
        </section>

        {/* LEAD MAGNET: TOP 10 N8N WORKFLOWS FOR INDIAN BUSINESSES */}
        <LeadMagnetCard />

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
                Self-Hosting, Failover, Integrations &amp; Team Training
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="wf-card"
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
              Ready to Eliminate 80% of Your Team&apos;s Manual Busywork?
            </h2>
            <p style={{ margin: '0 auto 28px', maxWidth: '680px', fontSize: '1.02rem', lineHeight: 1.65, opacity: 0.92 }}>
              Book a free 15-minute workflow audit. Show us your most repetitive daily task, and we will map out a
              self-healing automation blueprint within 48 hours.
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
                <span>Book Technical Strategy Call</span>
              </button>
              <Link
                href="/#quote"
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
                <span>Get Quick Quote</span>
                <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <RelatedSolutionsStrip currentSlug="workflow-automation" />
      <Footer />

      <AppointmentModal
        isOpen={appointmentModalOpen}
        onClose={() => setAppointmentModalOpen(false)}
      />
    </div>
  );
}
