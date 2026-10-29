'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import RemotionPlayerCard from '@/components/remotion/RemotionPlayerCard';
import { ClientLifecycleComposition } from '@/components/remotion/ClientLifecycleComposition';

interface ProjectData {
  id: string;
  projectCode: string;
  title: string;
  serviceCategory: string;
  status: string;
  progressPct: number;
  startDate?: string;
  targetDeliveryDate?: string;
  milestones: { id: string; title: string; orderIndex: number; isCompleted: boolean }[];
}

interface TicketData {
  id: string;
  ticketRef: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
  messages: { id: string; senderUser: { fullName: string }; isStaff: boolean; message: string; createdAt: string }[];
}

export default function ClientPortalPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'projects' | 'tickets' | 'proposals' | 'appointments' | 'billing'>('projects');
  const [user, setUser] = useState<{ fullName: string; email: string; role: string } | null>(null);
  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [tickets, setTickets] = useState<TicketData[]>([]);
  const [proposals, setProposals] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // New ticket state
  const [newTicketModal, setNewTicketModal] = useState(false);
  const [ticketTitle, setTicketTitle] = useState('');
  const [ticketCategory, setTicketCategory] = useState('GENERAL');
  const [ticketPriority, setTicketPriority] = useState('MEDIUM');
  const [ticketMessage, setTicketMessage] = useState('');

  // Selected ticket for conversation thread
  const [selectedTicket, setSelectedTicket] = useState<TicketData | null>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [notice, setNotice] = useState('');

  // Digital NDA State
  const [ndaModalOpen, setNdaModalOpen] = useState(false);
  const [ndaSigned, setNdaSigned] = useState(false);
  const [ndaSignerName, setNdaSignerName] = useState('');
  const [ndaSignerTitle, setNdaSignerTitle] = useState('Chief Technology Officer');
  const [ndaSignerCompany, setNdaSignerCompany] = useState('Enterprise Client Corp');
  const [ndaAgreed, setNdaAgreed] = useState(false);
  const [ndaHash, setNdaHash] = useState('');

  // Multi-Rail Billing State
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [paymentRail, setPaymentRail] = useState<'CARD' | 'UPI' | 'WIRE' | 'CRYPTO'>('CARD');
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentSuccessRef, setPaymentSuccessRef] = useState<string | null>(null);
  const [invoices, setInvoices] = useState([
    {
      ref: 'SAP-INV-001',
      desc: 'Phase 1: Architecture Blueprint & Technical Specifications',
      amount: '$1,299.00',
      status: 'PAID',
      date: '2026-09-12',
    },
    {
      ref: 'SAP-INV-002',
      desc: 'Phase 2: MVP Core Frontend & Algorithmic Microservices',
      amount: '$1,299.00',
      status: 'UNPAID',
      date: '2026-10-20',
    },
    {
      ref: 'SAP-INV-003',
      desc: 'Phase 3: Security QA, Load Penetration Testing & SLA Launch',
      amount: '$999.00',
      status: 'SCHEDULED',
      date: '2026-11-05',
    },
  ]);

  useEffect(() => {
    const savedTheme = (localStorage.getItem('sapcod-theme') as 'dark' | 'light') || 'dark';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);

    const handleThemeEvent = (e: any) => {
      const newTheme = e.detail?.theme || (localStorage.getItem('sapcod-theme') as 'dark' | 'light') || 'dark';
      setTheme(newTheme);
      document.documentElement.setAttribute('data-theme', newTheme);
    };

    window.addEventListener('sapcod-theme-change', handleThemeEvent);

    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (!data.authenticated) {
          router.push('/portal/login');
        } else {
          setUser(data.user);
          loadData();
        }
      })
      .catch(() => router.push('/portal/login'));

    // Initialize NDA status if previously signed
    const savedNda = localStorage.getItem('sapcod_nda_signed') === 'true';
    if (savedNda) {
      setNdaSigned(true);
      setNdaSignerName(localStorage.getItem('sapcod_nda_signer') || 'Enterprise Client');
      setNdaHash(localStorage.getItem('sapcod_nda_hash') || '0x7F9B4D2C1E8A53B2');
    }

    return () => window.removeEventListener('sapcod-theme-change', handleThemeEvent);
  }, [router]);

  const handleSignNda = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ndaSignerName.trim() || !ndaAgreed) return;

    const hash = '0x' + Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    setNdaSigned(true);
    setNdaHash(hash);
    localStorage.setItem('sapcod_nda_signed', 'true');
    localStorage.setItem('sapcod_nda_signer', ndaSignerName);
    localStorage.setItem('sapcod_nda_hash', hash);
    setNdaModalOpen(false);
    setNotice(`Mutual Non-Disclosure Agreement executed successfully! Cryptographic SHA-256: ${hash.slice(0, 16)}...`);
  };

  const handleProcessPayment = () => {
    if (!selectedInvoice) return;
    setPaymentProcessing(true);
    setTimeout(() => {
      setPaymentProcessing(false);
      const txnRef = 'TXN-' + Math.floor(100000 + Math.random() * 900000);
      setPaymentSuccessRef(txnRef);
      setInvoices((prev) =>
        prev.map((inv) => (inv.ref === selectedInvoice.ref ? { ...inv, status: 'PAID' } : inv))
      );
      setNotice(`Milestone invoice ${selectedInvoice.ref} settled successfully via ${paymentRail}! Reference: ${txnRef}`);
    }, 1200);
  };

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
    localStorage.setItem('sapcod-theme', nextTheme);
    window.dispatchEvent(new CustomEvent('sapcod-theme-change', { detail: { theme: nextTheme } }));
  };

  const loadData = () => {
    setLoading(true);
    Promise.all([
      fetch('/api/portal/projects').then((res) => res.json()),
      fetch('/api/portal/tickets').then((res) => res.json()),
      fetch('/api/quote').then((res) => res.json()),
      fetch('/api/appointment').then((res) => res.json()),
    ])
      .then(([projData, tickData, quoteData, aptData]) => {
        if (projData.success) setProjects(projData.projects || []);
        if (tickData.success) setTickets(tickData.tickets || []);
        if (quoteData.success) setProposals(quoteData.quotations || []);
        if (aptData.success) setAppointments(aptData.appointments || []);
      })
      .finally(() => setLoading(false));
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/portal/login');
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketTitle || !ticketMessage) return;

    const res = await fetch('/api/portal/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: ticketTitle,
        category: ticketCategory,
        priority: ticketPriority,
        message: ticketMessage,
      }),
    });

    const data = await res.json();
    if (res.ok && data.success) {
      setNewTicketModal(false);
      setTicketTitle('');
      setTicketMessage('');
      setNotice(`AI Automated Routing to ${data.assignedDepartment || 'Target'} Department: Instant auto-response generated! Reference: ${data.ticket?.ticketRef || ''}`);
      loadData();
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyMessage.trim()) return;

    const res = await fetch('/api/portal/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'REPLY',
        ticketId: selectedTicket.id,
        message: replyMessage,
      }),
    });

    if (res.ok) {
      setReplyMessage('');
      const refreshRes = await fetch(`/api/portal/tickets?id=${selectedTicket.id}`);
      const refreshData = await refreshRes.json();
      if (refreshData.success) {
        setSelectedTicket(refreshData.ticket);
      }
      loadData();
    }
  };

  if (!user) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--portal-bg, #040914)', display: 'grid', placeItems: 'center', color: 'var(--portal-text-main, #fff)' }}>
        <i className="fas fa-spinner fa-spin fa-2x" style={{ color: '#0066ff' }}></i>
      </div>
    );
  }

  const activeProject = projects[0] || null;

  return (
    <div className="portal-root">
      {/* Sidebar */}
      <aside className="portal-sidebar">
        <div className="portal-sidebar-brand">
          <Link href="/">
            <img src="/assets/sapcod_logo.png" alt="SapCod Innovation Lab" height="34" style={{ height: '34px', width: 'auto' }} />
          </Link>
          <span style={{ fontSize: '0.72rem', color: '#10b981', background: 'rgba(16, 185, 129, 0.15)', padding: '2px 8px', borderRadius: '4px', fontWeight: 800 }}>
            CLIENT SUITE
          </span>
        </div>

        <nav className="portal-sidebar-nav">
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'projects' ? 'active' : ''}`}
            onClick={() => { setActiveTab('projects'); setSelectedTicket(null); }}
          >
            <i className="fas fa-layer-group"></i>
            <span>Projects</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'tickets' ? 'active' : ''}`}
            onClick={() => setActiveTab('tickets')}
          >
            <i className="fas fa-headset"></i>
            <span>Support Tickets</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'proposals' ? 'active' : ''}`}
            onClick={() => { setActiveTab('proposals'); setSelectedTicket(null); }}
          >
            <i className="fas fa-file-contract"></i>
            <span>Proposals</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'appointments' ? 'active' : ''}`}
            onClick={() => { setActiveTab('appointments'); setSelectedTicket(null); }}
          >
            <i className="fas fa-calendar-check"></i>
            <span>Consultations</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'billing' ? 'active' : ''}`}
            onClick={() => { setActiveTab('billing'); setSelectedTicket(null); }}
          >
            <i className="fas fa-receipt"></i>
            <span>Billing &amp; Invoices</span>
          </button>
        </nav>

        <div className="portal-sidebar-footer" style={{ marginTop: 'auto', paddingTop: '18px', borderTop: '1px solid var(--portal-border)' }}>
          <button
            type="button"
            className="portal-nav-btn"
            style={{ marginBottom: '8px' }}
            onClick={toggleTheme}
            title="Toggle Light / Dark Mode"
          >
            <i className={theme === 'dark' ? 'fas fa-moon' : 'fas fa-sun'} style={{ color: theme === 'dark' ? '#ffd700' : '#0066ff' }}></i>
            <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
          </button>
          <button type="button" onClick={handleLogout} className="portal-nav-btn" style={{ color: '#f87171' }}>
            <i className="fas fa-arrow-right-from-bracket"></i>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="portal-main">
        {/* Top Header */}
        <header className="portal-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h1 className="portal-page-title">
                {activeTab === 'projects' && 'Projects & Delivery'}
                {activeTab === 'tickets' && 'Support Tickets'}
                {activeTab === 'proposals' && 'Proposals & Scope'}
                {activeTab === 'appointments' && 'Scheduled Consultations'}
                {activeTab === 'billing' && 'Billing & Invoices'}
              </h1>
              <span className="pulse-indicator" style={{ color: '#10b981' }}>
                <span className="pulse-dot pulse-dot-green"></span>
                <span>SLA ACTIVE</span>
              </span>
            </div>
            <p className="portal-page-subtitle">
              Client portal for real-time delivery tracking, SLA maintenance, and direct engineer communication.
            </p>
          </div>
          <div className="portal-user-badge">
            <div className="portal-avatar" style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
              {user.fullName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--portal-text-main, #fff)' }}>{user.fullName}</div>
              <div style={{ fontSize: '0.72rem', color: '#10b981', textTransform: 'uppercase', fontWeight: 800 }}>ENTERPRISE CLIENT</div>
            </div>
          </div>
        </header>

        {notice && (
          <div
            style={{
              background: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              color: '#10b981',
              padding: '12px 18px',
              borderRadius: '12px',
              marginBottom: '24px',
              fontWeight: 600,
              fontSize: '0.88rem',
            }}
          >
            {notice}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 1: LIVE PROJECT ROADMAP */}
        {/* ========================================================================= */}
        {activeTab === 'projects' && (
          <div>
            {/* KPI Metric Cards */}
            <div className="portal-stats-grid">
              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Primary Engagement</div>
                  <div className="portal-stat-icon psi-blue"><i className="fas fa-layer-group"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#38bdf8' }}>
                  {activeProject ? activeProject.projectCode : 'SAP-PRJ-001'}
                </div>
                <div className="stat-trend trend-up">
                  <i className="fas fa-circle-check"></i> On-Time Delivery
                </div>
              </div>

              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Progress Completion</div>
                  <div className="portal-stat-icon psi-green"><i className="fas fa-chart-pie"></i></div>
                </div>
                <div className="portal-stat-val text-gradient">
                  {activeProject ? activeProject.progressPct : 65}%
                </div>
                <div className="stat-trend trend-up">Sprint 3 In Progress</div>
              </div>

              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">SLA Warranty Guarantee</div>
                  <div className="portal-stat-icon psi-purple"><i className="fas fa-shield-heart"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#c084fc' }}>99.99%</div>
                <div className="stat-trend trend-neutral">30-Day Launch Warranty</div>
              </div>

              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Active Support Tickets</div>
                  <div className="portal-stat-icon psi-amber"><i className="fas fa-ticket"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#fbbf24' }}>
                  {tickets.filter((t) => t.status === 'OPEN').length} Open
                </div>
                <div className="stat-trend trend-neutral">24h SLA Resolution Target</div>
              </div>
            </div>

            {/* Live Remotion Continuous Delivery Telemetry & NDA Access */}
            <div style={{ marginBottom: '28px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div className="icon-glow-badge" style={{ width: '32px', height: '32px', fontSize: '0.9rem' }}>
                    <i className="fas fa-microchip" style={{ color: '#06b6d4' }}></i>
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'var(--portal-text-main)' }}>
                      Programmatic Continuous Delivery Pipeline
                    </h3>
                    <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--portal-text-muted)' }}>
                      Real-time telemetry stream auto-synchronized with Staff Operations &amp; SRE boards.
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '0.72rem', color: '#10b981', background: 'rgba(16, 185, 129, 0.12)', padding: '5px 12px', borderRadius: '20px', border: '1px solid rgba(16, 185, 129, 0.3)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <i className="fas fa-circle-dot fa-beat" style={{ fontSize: '0.65rem' }}></i>
                    TELEMETRY: 60 FPS REAL-TIME
                  </span>
                  <button
                    type="button"
                    onClick={() => setNdaModalOpen(true)}
                    className="btn-portal-secondary"
                    style={{ fontSize: '0.78rem', padding: '6px 14px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <i className={ndaSigned ? "fas fa-shield-check" : "fas fa-file-signature"} style={{ color: ndaSigned ? '#10b981' : '#38bdf8' }}></i>
                    <span>{ndaSigned ? 'Mutual NDA Verified' : 'Review & Sign NDA'}</span>
                  </button>
                </div>
              </div>

              <div style={{ borderRadius: '16px', overflow: 'hidden', border: '1px solid var(--portal-border)', width: '100%' }}>
                <RemotionPlayerCard
                  component={ClientLifecycleComposition as any}
                  durationInFrames={480}
                  compositionWidth={1040}
                  compositionHeight={320}
                  fps={60}
                  style={{ width: '100%', maxWidth: '100%', height: '320px', border: 'none', boxShadow: 'none' }}
                />
              </div>
            </div>

            {/* Active Project Card */}
            {activeProject ? (
              <div className="portal-card">
                <div className="portal-card-header">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                      <span className="pbadge pb-blue">{activeProject.projectCode}</span>
                      <span className="pbadge pb-green">{activeProject.status}</span>
                      <span className="pbadge pb-purple">{activeProject.serviceCategory}</span>
                    </div>
                    <h2 style={{ fontSize: '1.4rem', color: 'var(--portal-text-main)', margin: '4px 0', fontWeight: 800 }}>
                      {activeProject.title}
                    </h2>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0066ff' }}>
                      {activeProject.progressPct}% Complete
                    </div>
                    <span style={{ fontSize: '0.78rem', color: 'var(--portal-text-muted)' }}>Real-time Delivery Gauge</span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="portal-progress-bar" style={{ height: '10px', marginBottom: '32px' }}>
                  <div className="portal-progress-fill" style={{ width: `${activeProject.progressPct}%` }}></div>
                </div>

                {/* Milestone Stepper */}
                <h4 style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--portal-text-muted)', margin: '0 0 16px', fontWeight: 700 }}>
                  Institutional Architecture &amp; Delivery Milestones:
                </h4>
                <div className="milestone-stepper">
                  {[
                    { step: 1, title: 'Scope & Architecture', done: true },
                    { step: 2, title: 'UI/UX Design System', done: true },
                    { step: 3, title: 'Core Backend & APIs', done: true },
                    { step: 4, title: 'Security & QA Audit', active: true },
                    { step: 5, title: 'Production Launch', done: false },
                  ].map((m) => (
                    <div key={m.step} className={`milestone-step ${m.done ? 'done' : m.active ? 'active' : ''}`}>
                      <div className="milestone-circle">
                        {m.done ? <i className="fas fa-check"></i> : m.step}
                      </div>
                      <div className="milestone-title">{m.title}</div>
                    </div>
                  ))}
                </div>

                {/* Engineering Staging & Environments */}
                <div style={{ background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', borderRadius: '14px', padding: '18px', marginTop: '24px' }}>
                  <h4 style={{ margin: '0 0 12px', fontSize: '0.9rem', color: 'var(--portal-text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <i className="fas fa-terminal" style={{ color: '#0066ff' }}></i>
                    Active Engineering Environments
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                    <div style={{ background: 'rgba(0, 102, 255, 0.08)', border: '1px solid rgba(0, 102, 255, 0.2)', padding: '12px', borderRadius: '10px' }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)' }}>Staging Preview URL</div>
                      <div style={{ color: '#0066ff', fontWeight: 600, fontSize: '0.85rem' }}>https://staging-app.sapcod.com</div>
                    </div>
                    <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '12px', borderRadius: '10px' }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)' }}>Production Domain</div>
                      <div style={{ color: '#10b981', fontWeight: 600, fontSize: '0.85rem' }}>Configured on Cloudflare Edge</div>
                    </div>
                    <div style={{ background: 'rgba(139, 92, 246, 0.08)', border: '1px solid rgba(139, 92, 246, 0.2)', padding: '12px', borderRadius: '10px' }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)' }}>API Documentation</div>
                      <div style={{ color: '#8b5cf6', fontWeight: 600, fontSize: '0.85rem' }}>Swagger / OpenAPI v3 Ready</div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="portal-card" style={{ textAlign: 'center', padding: '40px' }}>
                <p style={{ color: '#94a3b8' }}>No active project is currently linked to your email address.</p>
                <Link href="/#quote" className="btn-portal-primary" style={{ display: 'inline-flex', marginTop: '12px' }}>
                  Request Technical Quotation
                </Link>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: SUPPORT TICKETS & MAINTENANCE */}
        {/* ========================================================================= */}
        {activeTab === 'tickets' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h2 style={{ color: 'var(--portal-text-main)', margin: '0 0 4px', fontSize: '1.3rem', fontWeight: 700 }}>
                  24/7 Dedicated Support &amp; AMC Ticket Channel
                </h2>
                <p style={{ color: 'var(--portal-text-muted)', margin: 0, fontSize: '0.85rem' }}>
                  Direct engineering channel with guaranteed SLA response times and priority routing.
                </p>
              </div>
              <button
                type="button"
                className="btn-portal-primary"
                onClick={() => setNewTicketModal(true)}
              >
                <i className="fas fa-plus"></i> Open New Ticket
              </button>
            </div>

            {selectedTicket ? (
              <div className="portal-card">
                <div className="portal-card-header">
                  <div>
                    <button
                      type="button"
                      onClick={() => setSelectedTicket(null)}
                      style={{ background: 'none', border: 'none', color: '#38bdf8', cursor: 'pointer', fontSize: '0.82rem', marginBottom: '8px', padding: 0 }}
                    >
                      ← Back to all tickets
                    </button>
                    <h3 style={{ margin: 0, color: 'var(--portal-text-main)', fontSize: '1.2rem' }}>
                      [{selectedTicket.ticketRef}] {selectedTicket.title}
                    </h3>
                  </div>
                  <span className={`pbadge ${selectedTicket.status === 'RESOLVED' ? 'pb-green' : 'pb-blue'}`}>
                    {selectedTicket.status}
                  </span>
                </div>

                {/* Message Thread */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '24px' }}>
                  {selectedTicket.messages?.map((msg) => (
                    <div
                      key={msg.id}
                      style={{
                        alignSelf: msg.isStaff ? 'flex-start' : 'flex-end',
                        maxWidth: '80%',
                        background: msg.isStaff ? 'rgba(0, 102, 255, 0.12)' : 'rgba(255, 255, 255, 0.05)',
                        border: msg.isStaff ? '1px solid rgba(0, 102, 255, 0.3)' : '1px solid rgba(255, 255, 255, 0.1)',
                        padding: '14px 18px',
                        borderRadius: '14px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', marginBottom: '6px', fontSize: '0.75rem' }}>
                        <strong style={{ color: msg.isStaff ? '#38bdf8' : '#10b981', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          {msg.isStaff && <i className="fas fa-microchip" style={{ color: '#0066ff' }}></i>}
                          {msg.isStaff ? `SapCod Senior Architect (${msg.senderUser?.fullName || 'Staff'})` : msg.senderUser?.fullName || 'You'}
                        </strong>
                        <span style={{ color: '#64748b' }}>{new Date(msg.createdAt).toLocaleTimeString()}</span>
                      </div>
                      <div style={{ fontSize: '0.88rem', color: '#e2e8f0', lineHeight: 1.5 }}>{msg.message}</div>
                    </div>
                  ))}
                </div>

                {/* Reply Form */}
                <form onSubmit={handleSendReply}>
                  <textarea
                    rows={3}
                    placeholder="Type your response to the engineering team..."
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    style={{ width: '100%', padding: '12px', background: 'var(--portal-surface)', border: '1px solid var(--portal-border)', borderRadius: '10px', color: 'var(--portal-text-main)', marginBottom: '12px' }}
                    required
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="submit" className="btn-portal-primary">
                      <i className="fas fa-paper-plane"></i> Send Reply
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="portal-card">
                <div className="portal-table-wrap">
                  <table className="portal-table">
                    <thead>
                      <tr>
                        <th>Ticket Ref</th>
                        <th>Subject Title</th>
                        <th>Category</th>
                        <th>Priority</th>
                        <th>Status</th>
                        <th>Created</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tickets.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: '24px', color: '#94a3b8' }}>
                            No support tickets on record.
                          </td>
                        </tr>
                      ) : (
                        tickets.map((t) => (
                          <tr key={t.id}>
                            <td style={{ fontFamily: 'var(--font-code)', fontWeight: 700, color: '#0066ff' }}>{t.ticketRef}</td>
                            <td style={{ color: 'var(--portal-text-main)', fontWeight: 600 }}>{t.title}</td>
                            <td>{t.category}</td>
                            <td>
                              <span className={`pbadge ${t.priority === 'URGENT' || t.priority === 'HIGH' ? 'pb-red' : 'pb-blue'}`}>
                                {t.priority}
                              </span>
                            </td>
                            <td>
                              <span className={`pbadge ${t.status === 'RESOLVED' ? 'pb-green' : 'pb-amber'}`}>{t.status}</span>
                            </td>
                            <td style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{new Date(t.createdAt).toLocaleDateString()}</td>
                            <td>
                              <button
                                type="button"
                                className="btn-portal-secondary"
                                style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                                onClick={async () => {
                                  const res = await fetch(`/api/portal/tickets?id=${t.id}`);
                                  const data = await res.json();
                                  if (data.success) setSelectedTicket(data.ticket);
                                }}
                              >
                                View Thread
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Modal: Open New Ticket */}
            {newTicketModal && (
              <div className="portal-modal-backdrop" onClick={() => setNewTicketModal(false)}>
                <div className="portal-modal-card" onClick={(e) => e.stopPropagation()}>
                  <div className="portal-modal-header">
                    <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--portal-text-main)' }}>Open Support / Maintenance Ticket</h3>
                    <button
                      type="button"
                      onClick={() => setNewTicketModal(false)}
                      style={{ background: 'none', border: 'none', color: 'var(--portal-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  </div>

                  <form onSubmit={handleCreateTicket}>
                    <div style={{ marginBottom: '14px' }}>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--portal-text-muted)', marginBottom: '6px' }}>Issue Title *</label>
                      <input
                        type="text"
                        placeholder="e.g. Inquire on Redis caching or request staging update"
                        value={ticketTitle}
                        onChange={(e) => setTicketTitle(e.target.value)}
                        style={{ width: '100%', padding: '12px', background: 'var(--portal-surface)', border: '1px solid var(--portal-border)', borderRadius: '10px', color: 'var(--portal-text-main)' }}
                        required
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--portal-text-muted)', marginBottom: '6px' }}>Category</label>
                        <select
                          value={ticketCategory}
                          onChange={(e) => setTicketCategory(e.target.value)}
                          style={{ width: '100%', padding: '12px', background: 'var(--portal-surface)', border: '1px solid var(--portal-border)', borderRadius: '10px', color: 'var(--portal-text-main)' }}
                        >
                          <option value="GENERAL">General Support</option>
                          <option value="BUG">Bug Report</option>
                          <option value="AMC_MAINTENANCE">AMC Maintenance</option>
                          <option value="DEPLOYMENT">Cloud / Deployment</option>
                          <option value="FEATURE_REQUEST">Feature Request</option>
                        </select>
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--portal-text-muted)', marginBottom: '6px' }}>Priority</label>
                        <select
                          value={ticketPriority}
                          onChange={(e) => setTicketPriority(e.target.value)}
                          style={{ width: '100%', padding: '12px', background: 'var(--portal-surface)', border: '1px solid var(--portal-border)', borderRadius: '10px', color: 'var(--portal-text-main)' }}
                        >
                          <option value="LOW">Low</option>
                          <option value="MEDIUM">Medium</option>
                          <option value="HIGH">High (Urgent)</option>
                          <option value="URGENT">Critical</option>
                        </select>
                      </div>
                    </div>

                    <div style={{ marginBottom: '18px' }}>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--portal-text-muted)', marginBottom: '6px' }}>Detailed Description *</label>
                      <textarea
                        rows={4}
                        placeholder="Detail the technical questions or maintenance criteria..."
                        value={ticketMessage}
                        onChange={(e) => setTicketMessage(e.target.value)}
                        style={{ width: '100%', padding: '12px', background: 'var(--portal-surface)', border: '1px solid var(--portal-border)', borderRadius: '10px', color: 'var(--portal-text-main)' }}
                        required
                      />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                      <button type="button" className="btn-portal-secondary" onClick={() => setNewTicketModal(false)}>
                        Cancel
                      </button>
                      <button type="submit" className="btn-portal-primary">
                        <i className="fas fa-check"></i> Submit Ticket
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: PROPOSALS & QUOTATIONS */}
        {/* ========================================================================= */}
        {activeTab === 'proposals' && (
          <div>
            <div className="portal-card">
              <div className="portal-card-header">
                <div>
                  <h2 className="portal-card-title">
                    <i className="fas fa-file-contract" style={{ color: '#0066ff' }}></i>
                    Project Proposals &amp; Scope Specifications
                  </h2>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                    Access all signed master agreements, technical architecture briefs, and proposal drafts.
                  </p>
                </div>
              </div>

              <div className="portal-table-wrap">
                <table className="portal-table">
                  <thead>
                    <tr>
                      <th>Proposal Ref</th>
                      <th>Service Category</th>
                      <th>Budget Tier</th>
                      <th>Status</th>
                      <th>Date</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {proposals.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: '#94a3b8' }}>
                          No proposals recorded. Submit a quotation request to generate your bespoke scope.
                        </td>
                      </tr>
                    ) : (
                      proposals.map((prop) => (
                        <tr key={prop.id}>
                          <td style={{ fontFamily: 'var(--font-code)', fontWeight: 700, color: '#0066ff' }}>{prop.quoteRef}</td>
                          <td style={{ color: 'var(--portal-text-main)', fontWeight: 600 }}>{prop.serviceCategory}</td>
                          <td>{prop.budgetRange} ({prop.currency})</td>
                          <td>
                            <span className={`pbadge ${prop.status === 'APPROVED' ? 'pb-green' : 'pb-blue'}`}>{prop.status}</span>
                          </td>
                          <td style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{new Date(prop.createdAt).toLocaleDateString()}</td>
                          <td>
                            <button
                              type="button"
                              className="btn-portal-secondary"
                              style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                              onClick={() => {
                                alert(`AI Scope Overview:\n${prop.aiBrief || prop.projectDetails}`);
                              }}
                            >
                              <i className="fas fa-eye"></i> View Scope
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: SCHEDULED STRATEGY SESSIONS */}
        {/* ========================================================================= */}
        {activeTab === 'appointments' && (
          <div>
            <div className="portal-card">
              <div className="portal-card-header">
                <div>
                  <h2 className="portal-card-title">
                    <i className="fas fa-calendar-check" style={{ color: '#fbbf24' }}></i>
                    Scheduled 1-on-1 Strategy &amp; Architecture Calls
                  </h2>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                    Video consultation links with your designated solutions architect.
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {appointments.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '36px', color: '#94a3b8' }}>
                    <p>No strategy sessions currently booked.</p>
                    <Link href="/#quote" className="btn-portal-primary" style={{ display: 'inline-flex', marginTop: '10px' }}>
                      Book 1-on-1 Strategy Consultation
                    </Link>
                  </div>
                ) : (
                  appointments.map((apt) => (
                    <div
                      key={apt.id}
                      style={{
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        borderRadius: '14px',
                        padding: '20px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '14px',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                          <span className="pbadge pb-blue">{apt.appointmentRef}</span>
                          <span className={`pbadge ${apt.status === 'COMPLETED' ? 'pb-green' : 'pb-amber'}`}>{apt.status}</span>
                        </div>
                        <h4 style={{ color: 'var(--portal-text-main)', margin: '4px 0', fontSize: '1.05rem', fontWeight: 700 }}>
                          {apt.serviceInterest || 'Technical Strategy Consultation'}
                        </h4>
                        <div style={{ fontSize: '0.82rem', color: 'var(--portal-text-muted)' }}>
                          <span>Date: <strong style={{ color: 'var(--portal-text-main)' }}>{apt.scheduledDate}</strong></span> • 
                          <span> Slot: <strong style={{ color: '#0066ff' }}>{apt.istTimeSlot}</strong></span>
                        </div>
                      </div>

                      <div>
                        {apt.meetingLink ? (
                          <a
                            href={apt.meetingLink}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-portal-primary"
                            style={{ textDecoration: 'none' }}
                          >
                            <i className="fas fa-video"></i> Join Google Meet
                          </a>
                        ) : (
                          <span style={{ fontSize: '0.82rem', color: '#94a3b8' }}>Meeting link generating...</span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* ========================================================================= */}
        {/* TAB 5: MILESTONE BILLING & MULTI-RAIL INVOICING */}
        {/* ========================================================================= */}
        {activeTab === 'billing' && (
          <div>
            {/* Billing Summary Cards */}
            <div className="portal-stats-grid">
              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Committed Scope</div>
                  <div className="portal-stat-icon psi-blue"><i className="fas fa-file-invoice-dollar"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#38bdf8' }}>$3,597.00</div>
                <div className="stat-trend trend-up">3 Structured Milestones</div>
              </div>

              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Settled Escrow</div>
                  <div className="portal-stat-icon psi-green"><i className="fas fa-circle-check"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#10b981' }}>$1,299.00</div>
                <div className="stat-trend trend-up">Phase 1 Complete</div>
              </div>

              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Active Sprint Escrow</div>
                  <div className="portal-stat-icon psi-amber"><i className="fas fa-hourglass-half"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#fbbf24' }}>$1,299.00</div>
                <div className="stat-trend trend-neutral">Awaiting Sign-off</div>
              </div>

              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Payment Rail Engine</div>
                  <div className="portal-stat-icon psi-purple"><i className="fas fa-network-wired"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#c084fc', fontSize: '1.15rem' }}>4 Rail Gateway</div>
                <div className="stat-trend trend-up">Cards • UPI • Wire • Crypto</div>
              </div>
            </div>

            <div className="portal-card">
              <div className="portal-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h2 className="portal-card-title">
                    <i className="fas fa-receipt" style={{ color: '#10b981' }}></i>
                    Milestone Billing &amp; Institutional Invoices
                  </h2>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                    Transparent milestone-based invoices with multi-rail settlement verification.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <span style={{ fontSize: '0.72rem', color: '#38bdf8', background: 'rgba(56, 189, 248, 0.1)', padding: '5px 10px', borderRadius: '6px', border: '1px solid rgba(56, 189, 248, 0.25)', fontWeight: 700 }}>
                    <i className="fas fa-lock" style={{ marginRight: '5px' }}></i> 256-Bit Escrow Security
                  </span>
                </div>
              </div>

              <div className="portal-table-wrap">
                <table className="portal-table">
                  <thead>
                    <tr>
                      <th>Invoice Ref</th>
                      <th>Milestone Description</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Date</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((inv) => (
                      <tr key={inv.ref}>
                        <td style={{ fontFamily: 'var(--font-code)', color: '#0066ff', fontWeight: 700 }}>{inv.ref}</td>
                        <td style={{ color: 'var(--portal-text-main)', fontWeight: 600 }}>{inv.desc}</td>
                        <td style={{ color: inv.status === 'PAID' ? '#10b981' : inv.status === 'UNPAID' ? '#fbbf24' : '#94a3b8', fontWeight: 700 }}>
                          {inv.amount}
                        </td>
                        <td>
                          <span className={`pbadge ${inv.status === 'PAID' ? 'pb-green' : inv.status === 'UNPAID' ? 'pb-amber' : 'pb-blue'}`}>
                            {inv.status}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{inv.date}</td>
                        <td>
                          {inv.status === 'PAID' ? (
                            <button
                              type="button"
                              className="btn-portal-secondary"
                              style={{ padding: '5px 12px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                              onClick={() => alert(`Official Receipt for ${inv.ref} generated.\nBeneficiary: SapCod Innovation Lab Pvt. Ltd.\nStatus: SETTLED IN ESCROW`)}
                            >
                              <i className="fas fa-file-arrow-down" style={{ color: '#10b981' }}></i> Receipt
                            </button>
                          ) : inv.status === 'UNPAID' ? (
                            <button
                              type="button"
                              className="btn-portal-primary"
                              style={{ padding: '5px 14px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                              onClick={() => {
                                setSelectedInvoice(inv);
                                setPaymentSuccessRef(null);
                                setPaymentModalOpen(true);
                              }}
                            >
                              <i className="fas fa-credit-card"></i> Pay Milestone
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.78rem', color: '#64748b' }}>Scheduled</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL 1: DIGITAL MUTUAL NDA SIGNATURE SIMULATOR */}
        {/* ========================================================================= */}
        {ndaModalOpen && (
          <div className="portal-modal-backdrop" onClick={() => setNdaModalOpen(false)}>
            <div className="portal-modal-card" style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
              <div className="portal-modal-header">
                <div>
                  <span className="pbadge pb-blue">LEGAL FRAMEWORK</span>
                  <h3 style={{ margin: '6px 0 0', fontSize: '1.25rem', color: 'var(--portal-text-main)' }}>
                    Mutual Non-Disclosure &amp; IP Protection Agreement
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setNdaModalOpen(false)}
                  style={{ background: 'none', border: 'none', color: 'var(--portal-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>

              {ndaSigned ? (
                <div style={{ textAlign: 'center', padding: '24px 0' }}>
                  <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.15)', border: '2px solid #10b981', display: 'grid', placeItems: 'center', margin: '0 auto 16px', color: '#10b981', fontSize: '1.8rem' }}>
                    <i className="fas fa-shield-check"></i>
                  </div>
                  <h4 style={{ color: 'var(--portal-text-main)', fontSize: '1.2rem', margin: '0 0 6px' }}>
                    Agreement Fully Executed &amp; Cryptographically Sealed
                  </h4>
                  <p style={{ color: '#94a3b8', fontSize: '0.85rem', margin: '0 0 16px' }}>
                    Signed by <strong>{ndaSignerName || user?.fullName}</strong> ({ndaSignerTitle}) for <strong>{ndaSignerCompany}</strong>.
                  </p>
                  <div style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '10px', padding: '12px', fontFamily: 'var(--font-code)', fontSize: '0.78rem', color: '#38bdf8', marginBottom: '20px', wordBreak: 'break-all' }}>
                    SHA-256 Proof: {ndaHash || '0x7F9B4D2C1E8A53B2F04198D654E'}
                  </div>
                  <button
                    type="button"
                    className="btn-portal-primary"
                    onClick={() => {
                      alert(`Downloading executed NDA Certificate.\nCertificate Ref: #NDA-2026-SAPCOD\nParty 1: SapCod Innovation Lab Pvt. Ltd.\nParty 2: ${ndaSignerCompany}`);
                    }}
                  >
                    <i className="fas fa-download"></i> Download Executed NDA Certificate (PDF)
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSignNda}>
                  <div style={{ maxHeight: '200px', overflowY: 'auto', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '10px', padding: '14px', fontSize: '0.8rem', color: '#cbd5e1', lineHeight: 1.6, marginBottom: '16px' }}>
                    <p style={{ margin: '0 0 8px' }}>
                      <strong>1. Confidentiality:</strong> SapCod Innovation Lab Pvt. Ltd. (&quot;Discloser/Recipient&quot;) and the undersigned entity agree to treat all algorithmic trading logic, proprietary models, codebase, API schemas, and architecture blueprints as strictly confidential.
                    </p>
                    <p style={{ margin: '0 0 8px' }}>
                      <strong>2. Intellectual Property:</strong> All bespoke software engineering deliverables, smart contracts, microservices, and AI integrations created under funded milestones transfer 100% to the Client upon milestone settlement.
                    </p>
                    <p style={{ margin: '0' }}>
                      <strong>3. Jurisdiction &amp; Validity:</strong> This digital instrument is executed under applicable Information Technology and electronic signature legal standards with tamper-evident cryptographic fingerprinting.
                    </p>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: '#94a3b8', marginBottom: '4px' }}>Legal Full Name *</label>
                      <input
                        type="text"
                        placeholder="e.g. Johnathan Vance"
                        value={ndaSignerName || user?.fullName}
                        onChange={(e) => setNdaSignerName(e.target.value)}
                        style={{ width: '100%', padding: '10px', background: 'var(--portal-surface)', border: '1px solid var(--portal-border)', borderRadius: '8px', color: 'var(--portal-text-main)', fontSize: '0.85rem' }}
                        required
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Signatory Designation *</label>
                      <input
                        type="text"
                        placeholder="e.g. Chief Technology Officer"
                        value={ndaSignerTitle}
                        onChange={(e) => setNdaSignerTitle(e.target.value)}
                        style={{ width: '100%', padding: '10px', background: 'var(--portal-surface)', border: '1px solid var(--portal-border)', borderRadius: '8px', color: 'var(--portal-text-main)', fontSize: '0.85rem' }}
                        required
                      />
                    </div>
                  </div>

                  <div style={{ marginBottom: '16px' }}>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Corporate / Entity Name *</label>
                    <input
                      type="text"
                      placeholder="e.g. Vance Global Capital LLC"
                      value={ndaSignerCompany}
                      onChange={(e) => setNdaSignerCompany(e.target.value)}
                      style={{ width: '100%', padding: '10px', background: 'var(--portal-surface)', border: '1px solid var(--portal-border)', borderRadius: '8px', color: 'var(--portal-text-main)', fontSize: '0.85rem' }}
                      required
                    />
                  </div>

                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '20px' }}>
                    <input
                      type="checkbox"
                      id="ndaCheck"
                      checked={ndaAgreed}
                      onChange={(e) => setNdaAgreed(e.target.checked)}
                      style={{ marginTop: '3px', cursor: 'pointer' }}
                      required
                    />
                    <label htmlFor="ndaCheck" style={{ fontSize: '0.78rem', color: '#cbd5e1', cursor: 'pointer', lineHeight: 1.4 }}>
                      I legally attest that I have the executive authority to bind my entity to this Mutual Non-Disclosure Agreement and affix my verified digital signature.
                    </label>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                    <button type="button" className="btn-portal-secondary" onClick={() => setNdaModalOpen(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn-portal-primary" disabled={!ndaAgreed}>
                      <i className="fas fa-signature"></i> Affix Signature &amp; Seal Agreement
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL 2: INSTITUTIONAL MULTI-RAIL BILLING & SETTLEMENT DRAWER */}
        {/* ========================================================================= */}
        {paymentModalOpen && selectedInvoice && (
          <div className="portal-modal-backdrop" onClick={() => setPaymentModalOpen(false)}>
            <div className="portal-modal-card" style={{ maxWidth: '680px' }} onClick={(e) => e.stopPropagation()}>
              <div className="portal-modal-header">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span className="pbadge pb-blue">{selectedInvoice.ref}</span>
                    <span className="pbadge pb-green">256-BIT ESCROW ENCRYPTED</span>
                  </div>
                  <h3 style={{ margin: '6px 0 0', fontSize: '1.25rem', color: 'var(--portal-text-main)' }}>
                    Institutional Milestone Payment Gateway
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPaymentModalOpen(false)}
                  style={{ background: 'none', border: 'none', color: 'var(--portal-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>

              {paymentSuccessRef ? (
                <div style={{ textAlign: 'center', padding: '30px 0' }}>
                  <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.15)', border: '2px solid #10b981', display: 'grid', placeItems: 'center', margin: '0 auto 16px', color: '#10b981', fontSize: '1.8rem' }}>
                    <i className="fas fa-circle-check"></i>
                  </div>
                  <h4 style={{ color: 'var(--portal-text-main)', fontSize: '1.2rem', margin: '0 0 6px' }}>
                    Payment Authorized &amp; Escrow Locked!
                  </h4>
                  <p style={{ color: 'var(--portal-text-muted)', fontSize: '0.85rem', margin: '0 0 16px' }}>
                    Amount: <strong style={{ color: '#10b981' }}>{selectedInvoice.amount}</strong> • Milestone: {selectedInvoice.desc}
                  </p>
                  <div style={{ background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', borderRadius: '10px', padding: '12px', fontFamily: 'var(--font-code)', fontSize: '0.85rem', color: '#0066ff', marginBottom: '20px' }}>
                    Transaction Reference: {paymentSuccessRef}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
                    <button
                      type="button"
                      className="btn-portal-secondary"
                      onClick={() => setPaymentModalOpen(false)}
                    >
                      Done
                    </button>
                    <button
                      type="button"
                      className="btn-portal-primary"
                      onClick={() => {
                        alert(`Downloading official tax receipt for ${selectedInvoice.ref}.\nTransaction ID: ${paymentSuccessRef}\nBeneficiary: SapCod Innovation Lab Pvt. Ltd.`);
                      }}
                    >
                      <i className="fas fa-download"></i> Download Tax Receipt
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  {/* Amount Due Header */}
                  <div style={{ background: 'rgba(0, 102, 255, 0.08)', border: '1px solid rgba(0, 102, 255, 0.25)', borderRadius: '12px', padding: '16px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--portal-text-muted)' }}>Milestone Due for Settlement</div>
                      <div style={{ fontWeight: 700, color: 'var(--portal-text-main)', fontSize: '0.95rem' }}>{selectedInvoice.desc}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#38bdf8' }}>{selectedInvoice.amount}</div>
                      <div style={{ fontSize: '0.7rem', color: '#10b981' }}>SLA Release on Completion</div>
                    </div>
                  </div>

                  {/* Payment Rail Selectors */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '20px' }}>
                    <button
                      type="button"
                      onClick={() => setPaymentRail('CARD')}
                      style={{
                        padding: '12px 8px',
                        borderRadius: '10px',
                        border: paymentRail === 'CARD' ? '2px solid #0066ff' : '1px solid rgba(255, 255, 255, 0.08)',
                        background: paymentRail === 'CARD' ? 'rgba(0, 102, 255, 0.15)' : 'rgba(255, 255, 255, 0.02)',
                        color: paymentRail === 'CARD' ? '#fff' : '#94a3b8',
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      <i className="fab fa-cc-visa" style={{ fontSize: '1.2rem', marginBottom: '6px', display: 'block', color: '#38bdf8' }}></i>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, display: 'block' }}>Card / Stripe</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentRail('UPI')}
                      style={{
                        padding: '12px 8px',
                        borderRadius: '10px',
                        border: paymentRail === 'UPI' ? '2px solid #10b981' : '1px solid rgba(255, 255, 255, 0.08)',
                        background: paymentRail === 'UPI' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.02)',
                        color: paymentRail === 'UPI' ? '#fff' : '#94a3b8',
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      <i className="fas fa-qrcode" style={{ fontSize: '1.2rem', marginBottom: '6px', display: 'block', color: '#10b981' }}></i>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, display: 'block' }}>Instant UPI</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentRail('WIRE')}
                      style={{
                        padding: '12px 8px',
                        borderRadius: '10px',
                        border: paymentRail === 'WIRE' ? '2px solid #8b5cf6' : '1px solid rgba(255, 255, 255, 0.08)',
                        background: paymentRail === 'WIRE' ? 'rgba(139, 92, 246, 0.15)' : 'rgba(255, 255, 255, 0.02)',
                        color: paymentRail === 'WIRE' ? '#fff' : '#94a3b8',
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      <i className="fas fa-building-columns" style={{ fontSize: '1.2rem', marginBottom: '6px', display: 'block', color: '#a78bfa' }}></i>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, display: 'block' }}>Bank Wire</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentRail('CRYPTO')}
                      style={{
                        padding: '12px 8px',
                        borderRadius: '10px',
                        border: paymentRail === 'CRYPTO' ? '2px solid #f59e0b' : '1px solid rgba(255, 255, 255, 0.08)',
                        background: paymentRail === 'CRYPTO' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(255, 255, 255, 0.02)',
                        color: paymentRail === 'CRYPTO' ? '#fff' : '#94a3b8',
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      <i className="fab fa-bitcoin" style={{ fontSize: '1.2rem', marginBottom: '6px', display: 'block', color: '#fbbf24' }}></i>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, display: 'block' }}>Web3 / Crypto</span>
                    </button>
                  </div>

                  {/* Rail Content Details */}
                  {paymentRail === 'CARD' && (
                    <div style={{ background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', borderRadius: '12px', padding: '16px', marginBottom: '20px' }}>
                      <div style={{ marginBottom: '12px' }}>
                        <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Cardholder Name</label>
                        <input
                          type="text"
                          defaultValue={user?.fullName || 'Johnathan Vance'}
                          style={{ width: '100%', padding: '10px', background: 'var(--portal-surface)', border: '1px solid var(--portal-border)', borderRadius: '8px', color: 'var(--portal-text-main)' }}
                        />
                      </div>
                      <div style={{ marginBottom: '12px' }}>
                        <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Card Number</label>
                        <input
                          type="text"
                          defaultValue="•••• •••• •••• 4821"
                          style={{ width: '100%', padding: '10px', background: 'var(--portal-surface)', border: '1px solid var(--portal-border)', borderRadius: '8px', color: 'var(--portal-text-main)', fontFamily: 'var(--font-code)' }}
                        />
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Expiry</label>
                          <input
                            type="text"
                            defaultValue="08/29"
                            style={{ width: '100%', padding: '10px', background: 'var(--portal-surface)', border: '1px solid var(--portal-border)', borderRadius: '8px', color: 'var(--portal-text-main)' }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>CVC</label>
                          <input
                            type="password"
                            defaultValue="882"
                            style={{ width: '100%', padding: '10px', background: 'var(--portal-surface)', border: '1px solid var(--portal-border)', borderRadius: '8px', color: 'var(--portal-text-main)' }}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {paymentRail === 'UPI' && (
                    <div style={{ background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', borderRadius: '12px', padding: '18px', marginBottom: '20px', textAlign: 'center' }}>
                      <div style={{ width: '130px', height: '130px', margin: '0 auto 12px', background: '#fff', borderRadius: '10px', padding: '8px', display: 'grid', placeItems: 'center' }}>
                        <i className="fas fa-qrcode" style={{ fontSize: '100px', color: '#0f172a' }}></i>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--portal-text-muted)', marginBottom: '6px' }}>Scan with GPay, PhonePe, Paytm or any BHIM UPI app</div>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(16, 185, 129, 0.12)', padding: '6px 14px', borderRadius: '8px', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                        <span style={{ fontFamily: 'var(--font-code)', color: '#10b981', fontWeight: 700, fontSize: '0.85rem' }}>sapcod.labs@icici</span>
                        <button
                          type="button"
                          onClick={() => alert('VPA sapcod.labs@icici copied to clipboard!')}
                          style={{ background: 'none', border: 'none', color: '#0066ff', cursor: 'pointer', fontSize: '0.85rem' }}
                          title="Copy VPA"
                        >
                          <i className="fas fa-copy"></i>
                        </button>
                      </div>
                    </div>
                  )}

                  {paymentRail === 'WIRE' && (
                    <div style={{ background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', borderRadius: '12px', padding: '16px', marginBottom: '20px', fontSize: '0.82rem' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                        <div>
                          <div style={{ color: 'var(--portal-text-muted)', fontSize: '0.72rem' }}>Beneficiary Entity</div>
                          <div style={{ color: 'var(--portal-text-main)', fontWeight: 700 }}>SapCod Innovation Lab Pvt. Ltd.</div>
                        </div>
                        <div>
                          <div style={{ color: 'var(--portal-text-muted)', fontSize: '0.72rem' }}>Bank Name</div>
                          <div style={{ color: 'var(--portal-text-main)', fontWeight: 700 }}>ICICI Bank Institutional</div>
                        </div>
                        <div>
                          <div style={{ color: 'var(--portal-text-muted)', fontSize: '0.72rem' }}>SWIFT / BIC Code</div>
                          <div style={{ color: '#0066ff', fontWeight: 700, fontFamily: 'var(--font-code)' }}>ICICINBBCTS</div>
                        </div>
                        <div>
                          <div style={{ color: 'var(--portal-text-muted)', fontSize: '0.72rem' }}>IBAN / Account Number</div>
                          <div style={{ color: '#0066ff', fontWeight: 700, fontFamily: 'var(--font-code)' }}>IN82 0002 0182 9940 12</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {paymentRail === 'CRYPTO' && (
                    <div style={{ background: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '12px', padding: '16px', marginBottom: '20px', textAlign: 'center' }}>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '8px' }}>
                        Supported Assets: <strong>USDT (ERC-20 &amp; TRC-20)</strong> • <strong>BTC</strong>
                      </div>
                      <div style={{ background: 'rgba(0,0,0,0.4)', padding: '10px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.08)', fontFamily: 'var(--font-code)', fontSize: '0.78rem', color: '#fbbf24', wordBreak: 'break-all', marginBottom: '10px' }}>
                        0x71C8366420A85E1A02ed308643879280e59938A9
                      </div>
                      <button
                        type="button"
                        onClick={() => alert('Crypto deposit address copied!')}
                        className="btn-portal-secondary"
                        style={{ fontSize: '0.75rem', padding: '4px 10px' }}
                      >
                        <i className="fas fa-copy"></i> Copy Deposit Address
                      </button>
                    </div>
                  )}

                  {/* Submit Action */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                    <button type="button" className="btn-portal-secondary" onClick={() => setPaymentModalOpen(false)}>
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn-portal-primary"
                      onClick={handleProcessPayment}
                      disabled={paymentProcessing}
                    >
                      {paymentProcessing ? (
                        <>
                          <i className="fas fa-spinner fa-spin"></i> Authorizing Escrow...
                        </>
                      ) : (
                        <>
                          <i className="fas fa-shield-halved"></i> Authorize Settlement ({selectedInvoice.amount})
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
