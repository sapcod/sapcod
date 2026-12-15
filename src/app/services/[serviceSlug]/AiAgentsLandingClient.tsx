'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Bot,
  BrainCircuit,
  Building2,
  Check,
  ChevronDown,
  Cpu,
  FileScan,
  Landmark,
  Layers,
  Lock,
  MessageCircle,
  Mic,
  PhoneCall,
  Rocket,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Webhook,
  Zap,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { RelatedSolutionsStrip } from '@/components/ServiceSeoExtras';
import AppointmentModal from '@/components/AppointmentModal';
import RemotionPlayerCard from '@/components/remotion/RemotionPlayerCard';
import { AiAgentsComposition } from '@/components/remotion/AiAgentsComposition';
import type { ServiceCategoryDef } from '@/lib/seo-data';

interface Props {
  service: ServiceCategoryDef;
}

export default function AiAgentsLandingClient({ service }: Props) {
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);
  const [activeIndustry, setActiveIndustry] = useState<string>('all');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const scrollToUseCases = () => {
    const el = document.getElementById('industry-use-cases');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const problems = [
    {
      icon: ShieldAlert,
      title: 'Hallucinations & Wrong Promises',
      desc: 'Generic bots make up prices or policies. We enforce strict RAG guardrails with source citations and instant Human-in-the-Loop (HITL) escalation.',
    },
    {
      icon: Mic,
      title: 'Robotic Voice & Poor Indian Accents',
      desc: 'Most voice bots sound unnatural and fail on Hindi/Hinglish queries. Our sub-500ms voice agents handle natural interruptions and multilingual conversations.',
    },
    {
      icon: Bot,
      title: 'Chat-Only Bots That Do Zero Work',
      desc: 'Answering FAQs isn’t enough. Our agents take real actions—updating CRMs, booking calendars, verifying KYC docs, and triggering WhatsApp workflows.',
    },
    {
      icon: Lock,
      title: 'Skyrocketing API Bills & Data Leaks',
      desc: 'Unoptimized prompts burn lakhs in token fees and expose company data. We deploy smart model routing on private VPCs with zero data retention.',
    },
  ];

  const capabilities = [
    {
      icon: BrainCircuit,
      title: 'Autonomous Multi-Agent Systems',
      badge: null,
      exclusive: false,
      desc: 'Collaborative AI agents that conduct research, analyze market/business data, and execute multi-step workflows independently.',
    },
    {
      icon: PhoneCall,
      title: 'Multilingual AI Voice Calling Bots (English, Hindi & Hinglish)',
      badge: '< 500ms Latency',
      exclusive: false,
      desc: 'Natural, < 500ms voice agents for outbound lead qualification, appointment booking, payment reminders, and 24/7 inbound support.',
    },
    {
      icon: MessageCircle,
      title: 'WhatsApp & Omnichannel AI Sales Agents',
      badge: 'High Demand',
      exclusive: true,
      desc: 'Instant 24/7 WhatsApp Cloud API agents that qualify prospects, send brochures/payment links, and sync directly with your CRM.',
    },
    {
      icon: Search,
      title: 'Private Enterprise Knowledge Search (Zero-Hallucination RAG)',
      badge: null,
      exclusive: false,
      desc: 'Secure AI search over internal PDFs, SOPs, and contracts with exact page-level citations and complete data privacy.',
    },
    {
      icon: FileScan,
      title: 'Intelligent Document, KYC & Invoice Scanner',
      badge: '99%+ Accuracy',
      exclusive: false,
      desc: 'Instant, 99%+ accurate data extraction from GST invoices, PAN/Aadhaar KYC docs, bank statements, and forms—pushed directly to Tally/ERP.',
    },
    {
      icon: Cpu,
      title: 'Smart LLM Cost-Routing & Human-in-the-Loop Guardrails',
      badge: 'Sapcod Exclusive',
      exclusive: true,
      desc: 'Automatically routes tasks to the most cost-effective model (cutting API bills by up to 60%) and hands off complex edge cases to human staff with a live summary.',
    },
  ];

  const industries = [
    {
      id: 'fintech',
      icon: Landmark,
      title: 'FinTech, SEBI RAs & Advisory',
      desc: 'Automated client onboarding & KYC doc verification, AI research rationale drafting, and 24/7 WhatsApp support with strict compliance guardrails.',
    },
    {
      id: 'realestate',
      icon: Building2,
      title: 'Real Estate & High-Ticket Sales',
      desc: 'Instant outbound Hinglish voice calls within 30 seconds of ad submission to qualify budget/location and book site visits automatically.',
    },
    {
      id: 'b2b',
      icon: Layers,
      title: 'B2B, Agencies & SaaS',
      desc: 'Autonomous research & proposal drafting agents, private SOP knowledge search for staff, and automated CRM/invoice pipelines.',
    },
    {
      id: 'ops',
      icon: Activity,
      title: 'Operations, Logistics & Accounting',
      desc: 'Zero-error GST invoice & receipt extraction synced to ERP/Tally, plus automated vendor follow-ups and overdue payment reminders.',
    },
  ];

  const lifecycleSteps = [
    {
      num: '01',
      icon: Search,
      title: '48-Hour Technical Roadmap & Use-Case Audit',
      desc: 'We map your bottleneck, select the optimal LLM/voice stack, and lock down security & ROI targets.',
    },
    {
      num: '02',
      icon: BrainCircuit,
      title: 'Core Agent & RAG Engineering',
      desc: 'Build custom prompts, private vector databases, voice/WhatsApp pipelines, and strict anti-hallucination guardrails.',
    },
    {
      num: '03',
      icon: Webhook,
      title: 'Deep CRM, ERP & Webhook Wiring',
      desc: 'Connect agents directly to your existing tools (HubSpot, Zoho, Tally, Razorpay, WhatsApp Cloud API, or custom databases).',
    },
    {
      num: '04',
      icon: Rocket,
      title: 'Live Testing, Tuning & 100% IP Handover',
      desc: 'Stress-test edge cases, deploy on your private cloud/VPC, hand over 100% code/prompts, and provide 60 days of hands-on tuning.',
    },
  ];

  const pricingTiers = [
    {
      name: 'Rapid AI Pilot / Single Agent',
      price: '₹69,999',
      subPrice: 'or $899 USD • Delivery: 10–14 Days',
      popular: false,
      ctaLabel: 'Launch Single AI Agent',
      href: '/checkout?service=ai-integration-agents',
      features: [
        '1 Production AI Agent (WhatsApp Sales Bot OR Private RAG Search OR Document Scanner)',
        'Strict Anti-Hallucination Guardrails',
        'CRM / Webhook Integration',
        '30 Days Post-Launch Tuning',
      ],
    },
    {
      name: 'Applied AI Growth Suite',
      price: '₹1,60,000',
      subPrice: 'or $1,999 USD • Delivery: 3–5 Weeks',
      popular: true,
      ctaLabel: 'Deploy Full AI Suite',
      href: '/checkout?service=ai-integration-agents',
      features: [
        'Everything in Rapid Pilot +',
        'Multilingual AI Voice Calling Bot (< 500ms latency)',
        'Autonomous Multi-Agent Workflow + Document/Invoice Scanner',
        'Smart LLM Cost-Routing (Save up to 60% on API bills)',
        '60 Days Hands-on Tuning & Optimization',
      ],
    },
    {
      name: 'Enterprise Private VPC & Custom AI',
      price: 'Custom Quote',
      subPrice: 'Fast-Track Sprints Available',
      popular: false,
      ctaLabel: 'Book Private VPC Audit',
      action: () => setAppointmentModalOpen(true),
      features: [
        'Dedicated Private VPC / On-Premise Deployment (Zero Data Retention)',
        'Custom Multi-Agent Orchestration across ERP, Tally & Internal Systems',
        'Role-Based Access Control, Audit Logs & SLA Uptime Guarantee',
        '100% Source Code, Prompts & Vector DB Ownership',
      ],
    },
  ];

  const faqs = [
    {
      q: 'What can your applied AI agents and multi-agent workflows do for our business?',
      a: 'Our AI agents go far beyond answering basic FAQs—they autonomously call and qualify leads in English/Hindi/Hinglish, scan GST invoices and KYC documents, search private company SOPs with citations, update your CRM/Tally, and book appointments 24/7.',
    },
    {
      q: 'How natural and fast are your conversational AI voice calling bots (and do they support Hindi/Hinglish)?',
      a: 'They operate at under 500ms response latency with natural turn-taking and barge-in interruption handling. They fluently converse in English, Hindi, and Hinglish tailored to Indian callers.',
    },
    {
      q: 'How do you ensure our private company data is never leaked or used for AI training?',
      a: 'We deploy on Zero Data Retention enterprise LLM endpoints or inside your own Private VPC/On-Premise infrastructure. Your documents, customer PII, and prompts are never used to train public models.',
    },
    {
      q: 'What happens if an AI agent generates inaccurate information (hallucination)?',
      a: 'We enforce strict RAG grounding, deterministic schema validation, and confidence thresholds. If a query falls outside verified knowledge or policy rules, the agent seamlessly escalates to your human team with a concise live summary.',
    },
    {
      q: 'Who owns the custom prompts, knowledge vectors, and system code?',
      a: 'You retain 100% ownership of all custom source code, system prompts, vector databases, and cloud infrastructure from Day 1—with zero vendor lock-in.',
    },
    {
      q: 'Is AI implementation pricing and turnaround time flexible?',
      a: 'Yes. The tiers shown are baseline packages. We adapt scope, model selection, and milestone schedules to match your exact workflows and budget.',
    },
    {
      q: 'Can you deploy an urgent AI bot or agent for a pressing business bottleneck?',
      a: 'Yes—our Rapid AI Pilot sprint can take a focused WhatsApp sales agent, RAG assistant, or document scanner from audit to live production in 10–14 days.',
    },
  ];

  const visibleIndustries =
    activeIndustry === 'all' ? industries : industries.filter((ind) => ind.id === activeIndustry);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary, #FFFFFF)', color: 'var(--text-primary, #0F172A)' }}>
      <style>{`
        .ai-card {
          background: var(--bg-secondary, #FFFFFF);
          border: 1px solid var(--border-color, #D5E9EE);
          border-radius: 20px;
          transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
        }
        .ai-card:hover {
          transform: translateY(-4px);
          border-color: #45C4D6;
          box-shadow: 0 22px 44px -24px rgba(11, 93, 107, 0.28);
        }
        .ai-btn-primary {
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
        .ai-btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 18px 34px -12px rgba(11, 93, 107, 0.72);
        }
        .ai-btn-secondary {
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
        .ai-btn-secondary:hover {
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
              'radial-gradient(circle at 12% 15%, rgba(69, 196, 214, 0.15) 0%, transparent 45%), radial-gradient(circle at 88% 20%, rgba(124, 58, 237, 0.1) 0%, transparent 40%)',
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
                <span>Production-Grade AI Agents • Zero Data Retention • Private VPC</span>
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
                Deploy{' '}
                <span
                  style={{
                    background: 'linear-gradient(135deg, #0B5D6B 0%, #059669 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  24/7 Autonomous AI Agents
                </span>{' '}
                That Call Leads, Read Documents, and Run Operations.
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
                Move beyond basic chatbots that hallucinate. Sapcod engineers action-taking AI voice bots (English,
                Hindi &amp; Hinglish), WhatsApp sales agents, private RAG knowledge engines, and automated invoice
                scanners—wired directly into your CRM, ERP, and workflows.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '26px' }}>
                <button type="button" onClick={() => setAppointmentModalOpen(true)} className="ai-btn-primary">
                  <span>Book a Free 15-Min AI Architecture Call</span>
                  <ArrowRight size={17} />
                </button>
                <button type="button" onClick={scrollToUseCases} className="ai-btn-secondary">
                  <span>Explore Live Use-Cases</span>
                  <ArrowRight size={17} />
                </button>
              </div>

              {/* Key Performance Metrics Strip */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
                  gap: '10px',
                }}
              >
                {[
                  { val: '10x', label: 'Operational Speed' },
                  { val: '< 500ms', label: 'Human-Like Voice Latency' },
                  { val: '99%+', label: 'Document & Invoice Accuracy' },
                  { val: 'Up to 60%', label: 'Lower LLM Token Costs' },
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
                    <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-secondary, #475569)', marginTop: '2px' }}>
                      {m.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Advanced AI Orchestrator Motion Graphics */}
            <div style={{ borderRadius: '20px', overflow: 'hidden', border: '1px solid var(--border-color, #D5E9EE)', boxShadow: '0 24px 50px -24px rgba(11, 93, 107, 0.28)' }}>
              <RemotionPlayerCard
                component={AiAgentsComposition}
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
                Why Most AI Projects Fail in Production
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                Why 80% of DIY AI Bots Fail — And How Sapcod Engineers Them for Production
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(255px, 1fr))', gap: '20px' }}>
              {problems.map((p) => {
                const Icon = p.icon;
                return (
                  <div key={p.title} className="ai-card" style={{ padding: '24px' }}>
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

        {/* 3. CORE AI CAPABILITIES & "SAPCOD EXCLUSIVES" (6-CARD GRID) */}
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
                Core AI Capabilities &amp; Sapcod Exclusives
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                Production-Verified AI Systems Built for Real Business Workflows
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '22px' }}>
              {capabilities.map((cap) => {
                const Icon = cap.icon;
                return (
                  <div
                    key={cap.title}
                    className="ai-card"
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

        {/* 4. INDUSTRY USE-CASES SHOWCASE */}
        <section id="industry-use-cases" style={{ padding: '72px 20px', background: 'var(--bg-secondary, #F4FAFB)' }}>
          <div style={{ maxWidth: '1220px', margin: '0 auto' }}>
            <div style={{ textAlign: 'center', maxWidth: '780px', margin: '0 auto 28px' }}>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  color: '#0B5D6B',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                }}
              >
                Industry Use-Cases Showcase
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                See How Businesses Deploy Sapcod AI Agents Across Industries
              </h2>
            </div>

            {/* Interactive Industry Filter Tabs */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '30px' }}>
              {[
                { id: 'all', label: 'All Industries' },
                { id: 'fintech', label: 'FinTech & SEBI RAs' },
                { id: 'realestate', label: 'Real Estate & Sales' },
                { id: 'b2b', label: 'B2B & SaaS' },
                { id: 'ops', label: 'Ops & Accounting' },
              ].map((t) => {
                const active = activeIndustry === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveIndustry(t.id)}
                    style={{
                      padding: '8px 15px',
                      borderRadius: '999px',
                      border: active ? '1.5px solid #0B5D6B' : '1px solid var(--border-color, #CBD5E1)',
                      background: active ? '#0B5D6B' : 'var(--bg-primary, #FFFFFF)',
                      color: active ? '#FFFFFF' : 'var(--text-primary, #0F172A)',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                    }}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  activeIndustry === 'all' ? 'repeat(auto-fit, minmax(260px, 1fr))' : 'minmax(280px, 640px)',
                justifyContent: 'center',
                gap: '20px',
              }}
            >
              {visibleIndustries.map((ind) => {
                const Icon = ind.icon;
                return (
                  <div key={ind.id} className="ai-card" style={{ padding: '24px' }}>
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
                    <h3 style={{ margin: '0 0 8px', fontSize: '1.08rem', fontWeight: 800 }}>{ind.title}</h3>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary, #475569)', lineHeight: 1.6 }}>
                      {ind.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. OUR 4-STEP DELIVERY LIFECYCLE */}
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
                Our 4-Step Delivery Lifecycle
              </span>
              <h2 style={{ margin: '8px 0 0', fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2 }}>
                From Architecture Blueprint to Live Production in 2–5 Weeks
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(255px, 1fr))', gap: '20px' }}>
              {lifecycleSteps.map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.num} className="ai-card" style={{ padding: '24px' }}>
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
                Transparent Pricing. 100% Scope Flexibility. Zero Lock-In.
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '22px', alignItems: 'stretch' }}>
              {pricingTiers.map((tier) => (
                <div
                  key={tier.name}
                  className="ai-card"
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
                    <Link href={tier.href} className={tier.popular ? 'ai-btn-primary' : 'ai-btn-secondary'} style={{ width: '100%' }}>
                      <span>{tier.ctaLabel}</span>
                      <ArrowRight size={16} />
                    </Link>
                  ) : (
                    <button type="button" onClick={tier.action} className="ai-btn-secondary" style={{ width: '100%' }}>
                      <span>{tier.ctaLabel}</span>
                      <ArrowRight size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <p style={{ textAlign: 'center', marginTop: '24px', fontSize: '0.86rem', color: 'var(--text-secondary, #475569)', fontStyle: 'italic' }}>
              Note: All rates and timelines are flexible baselines tailored to your exact scope. Priority urgent delivery
              sprints are available for launches and investor demos.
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
                Security, Latency, Ownership &amp; Production Guardrails
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="ai-card"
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
              Ready to Deploy Your First Production AI Agent?
            </h2>
            <p style={{ margin: '0 auto 28px', maxWidth: '680px', fontSize: '1.02rem', lineHeight: 1.65, opacity: 0.92 }}>
              Book a free 15-minute architecture review with our engineering lead. Get a clear 48-hour technical roadmap
              and exact delivery plan.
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

      <RelatedSolutionsStrip currentSlug="ai-integration-agents" />
      <Footer />

      <AppointmentModal
        isOpen={appointmentModalOpen}
        onClose={() => setAppointmentModalOpen(false)}
      />
    </div>
  );
}
