'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import RemotionPlayerCard from '@/components/remotion/RemotionPlayerCard';
import { ClientLifecycleComposition } from '@/components/remotion/ClientLifecycleComposition';
import { fetchJsonSafe } from '@/lib/fetch-safe';

interface ProjectMilestoneData {
  id: string;
  title: string;
  description?: string | null;
  orderIndex: number;
  isCompleted: boolean;
  dueDate?: string | null;
}

interface ProjectData {
  id: string;
  projectCode: string;
  title: string;
  description?: string;
  serviceCategory: string;
  department?: string;
  status: string;
  progressPct: number;
  sprintLabel?: string | null;
  buildStatus?: string | null;
  stagingUrl?: string | null;
  productionUrl?: string | null;
  docsUrl?: string | null;
  clientUpdateNote?: string | null;
  warrantyStatus?: string | null;
  ndaRequired?: boolean;
  ndaSigned?: boolean;
  ndaSignerName?: string | null;
  ndaSignerTitle?: string | null;
  ndaSignerCompany?: string | null;
  ndaSignedAt?: string | null;
  ndaHash?: string | null;
  startDate?: string | null;
  targetDeliveryDate?: string | null;
  budget?: number | null;
  currency?: string;
  quotation?: { id?: string; quoteRef?: string; currency?: string } | null;
  milestones: ProjectMilestoneData[];
}

interface InvoiceData {
  id: string;
  invoiceRef: string;
  projectId?: string | null;
  project?: { id: string; projectCode: string; title: string } | null;
  description: string;
  amount: number;
  currency: string;
  status: string;
  dueDate?: string | null;
  paidAt?: string | null;
  paymentRail?: string | null;
  transactionRef?: string | null;
  notes?: string | null;
  createdAt: string;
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

function formatMoney(amount: number | string | null | undefined, currency: string = 'INR'): string {
  const val = Number(amount || 0);
  const cur = String(currency || 'INR').trim().toUpperCase();
  const symbol = cur === 'INR' ? '₹' : cur === 'USD' ? '$' : cur === 'EUR' ? '€' : cur === 'GBP' ? '£' : `${cur} `;
  const locale = cur === 'INR' ? 'en-IN' : 'en-US';
  return `${symbol}${val.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function ClientPortalPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'projects' | 'tickets' | 'proposals' | 'appointments' | 'billing'>('projects');
  const [user, setUser] = useState<{
    fullName: string;
    email: string;
    role: string;
    companyName?: string | null;
    designation?: string | null;
  } | null>(null);
  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [tickets, setTickets] = useState<TicketData[]>([]);
  const [proposals, setProposals] = useState<any[]>([]);
  const [selectedScopeQuote, setSelectedScopeQuote] = useState<any>(null);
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

  // Digital NDA State (strictly per-project DB persisted)
  const [ndaModalOpen, setNdaModalOpen] = useState(false);
  const [ndaSignerName, setNdaSignerName] = useState('');
  const [ndaSignerTitle, setNdaSignerTitle] = useState('');
  const [ndaSignerCompany, setNdaSignerCompany] = useState('');
  const [ndaAgreed, setNdaAgreed] = useState(false);
  const [ndaSubmitting, setNdaSubmitting] = useState(false);

  // Real DB Invoices & Payment Submission State
  const [invoices, setInvoices] = useState<InvoiceData[]>([]);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceData | null>(null);
  const [paymentRail, setPaymentRail] = useState<'CARD' | 'UPI' | 'WIRE' | 'CRYPTO'>('UPI');
  const [paymentTxnInput, setPaymentTxnInput] = useState('');
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentSuccessRef, setPaymentSuccessRef] = useState<string | null>(null);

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
          setNdaSignerName(data.user.fullName || '');
          setNdaSignerTitle(data.user.designation || '');
          setNdaSignerCompany(data.user.companyName || '');
          loadData();
        }
      })
      .catch(() => router.push('/portal/login'));

    return () => window.removeEventListener('sapcod-theme-change', handleThemeEvent);
  }, [router]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [projRes, tickRes, quoteRes, aptRes, invRes] = await Promise.all([
        fetchJsonSafe<{ success?: boolean; projects?: ProjectData[]; error?: string }>('/api/portal/projects'),
        fetchJsonSafe<{ success?: boolean; tickets?: TicketData[]; error?: string }>('/api/portal/tickets'),
        fetchJsonSafe<{ success?: boolean; quotations?: any[]; error?: string }>('/api/quote'),
        fetchJsonSafe<{ success?: boolean; appointments?: any[]; error?: string }>('/api/appointment'),
        fetchJsonSafe<{ success?: boolean; invoices?: InvoiceData[]; error?: string }>('/api/portal/invoices'),
      ]);

      const errors: string[] = [];
      if (projRes.ok && projRes.data?.success) {
        const list: ProjectData[] = projRes.data.projects || [];
        setProjects(list);
        if (list.length > 0) {
          setSelectedProjectId((prev) => (prev && list.some((p) => p.id === prev) ? prev : list[0].id));
        } else {
          setSelectedProjectId('');
        }
      } else {
        errors.push(projRes.error || 'Failed to load projects');
      }

      if (tickRes.ok && tickRes.data?.success) {
        setTickets(tickRes.data.tickets || []);
      } else {
        errors.push(tickRes.error || 'Failed to load support tickets');
      }

      if (quoteRes.ok && quoteRes.data?.success) {
        setProposals(quoteRes.data.quotations || []);
      } else {
        errors.push(quoteRes.error || 'Failed to load proposals');
      }

      if (aptRes.ok && aptRes.data?.success) {
        setAppointments(aptRes.data.appointments || []);
      } else {
        errors.push(aptRes.error || 'Failed to load consultations');
      }

      if (invRes.ok && invRes.data?.success) {
        setInvoices(invRes.data.invoices || []);
      } else {
        errors.push(invRes.error || 'Failed to load invoices');
      }

      if (errors.length > 0) {
        setNotice(`❌ ${errors[0]}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignNda = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetProject = projects.find((p) => p.id === selectedProjectId) || projects[0];
    if (!targetProject || !ndaSignerName.trim() || !ndaAgreed) return;

    setNdaSubmitting(true);
    try {
      const res = await fetch('/api/portal/projects', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: targetProject.id,
          action: 'SIGN_NDA',
          signerName: ndaSignerName.trim(),
          signerTitle: ndaSignerTitle.trim() || 'Authorized Signatory',
          signerCompany: ndaSignerCompany.trim() || user?.companyName || 'Client Organization',
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNdaModalOpen(false);
        setNotice(`Mutual Non-Disclosure Agreement executed for ${targetProject.projectCode} (${data.project?.ndaHash}).`);
        loadData();
      } else {
        setNotice(data.error || 'Could not execute NDA. Please retry.');
      }
    } finally {
      setNdaSubmitting(false);
    }
  };

  const handleProcessPayment = async () => {
    if (!selectedInvoice) return;
    setPaymentProcessing(true);
    try {
      const res = await fetch('/api/portal/invoices', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceId: selectedInvoice.id,
          action: 'SUBMIT_PAYMENT',
          paymentRail,
          transactionRef: paymentTxnInput.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const ref = data.invoice?.transactionRef || 'SUBMITTED';
        setPaymentSuccessRef(ref);
        setNotice(`Payment reference ${ref} submitted for ${selectedInvoice.invoiceRef}. Accounts/Admin will verify & issue receipt.`);
        loadData();
      } else {
        setNotice(data.error || 'Could not submit payment confirmation.');
      }
    } finally {
      setPaymentProcessing(false);
    }
  };

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
    localStorage.setItem('sapcod-theme', nextTheme);
    window.dispatchEvent(new CustomEvent('sapcod-theme-change', { detail: { theme: nextTheme } }));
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

  const activeProject = projects.find((p) => p.id === selectedProjectId) || projects[0] || null;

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
                {activeTab === 'proposals' && 'Proposals & Estimates'}
                {activeTab === 'appointments' && 'Scheduled Meetings'}
                {activeTab === 'billing' && 'Billing & Invoices'}
              </h1>
              <span className="pulse-indicator" style={{ color: '#10b981' }}>
                <span className="pulse-dot pulse-dot-green"></span>
                <span>ACTIVE SUPPORT</span>
              </span>
            </div>
            <p className="portal-page-subtitle">
              Welcome to your client portal. Track project progress, milestones, support tickets, and invoices in one place.
            </p>
          </div>
          <div className="portal-user-badge">
            <div className="portal-avatar" style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
              {user.fullName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--portal-text-main, #fff)' }}>{user.fullName}</div>
              <div style={{ fontSize: '0.72rem', color: '#10b981', textTransform: 'uppercase', fontWeight: 800 }}>CLIENT ACCOUNT</div>
            </div>
          </div>
        </header>

        {notice && (
          <div
            style={{
              background: notice.startsWith('❌') ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
              border: notice.startsWith('❌') ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid rgba(16, 185, 129, 0.4)',
              color: notice.startsWith('❌') ? '#f87171' : '#10b981',
              padding: '12px 18px',
              borderRadius: '12px',
              marginBottom: '20px',
              fontWeight: 600,
              fontSize: '0.88rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice('')}
              style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: '1rem' }}
            >
              ×
            </button>
          </div>
        )}

        {/* Quick Action Navigation Bar */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '12px',
            marginBottom: '24px',
          }}
        >
          <button
            type="button"
            onClick={() => { setActiveTab('projects'); setSelectedTicket(null); }}
            style={{
              padding: '14px 16px',
              borderRadius: '12px',
              border: activeTab === 'projects' ? '2px solid #0066ff' : '1px solid var(--portal-border)',
              background: activeTab === 'projects' ? (theme === 'dark' ? 'rgba(0,102,255,0.15)' : 'rgba(0,102,255,0.08)') : 'var(--portal-surface)',
              cursor: 'pointer',
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              transition: 'all 0.15s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--portal-text-main)' }}>
                1. Project Status
              </span>
              <i className="fas fa-layer-group" style={{ color: '#0066ff', fontSize: '0.9rem' }}></i>
            </div>
            <span style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>
              {projects.length > 0 ? `${projects[0].progressPct}% Delivered` : 'Under Review'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('proposals'); setSelectedTicket(null); }}
            style={{
              padding: '14px 16px',
              borderRadius: '12px',
              border: activeTab === 'proposals' ? '2px solid #0066ff' : '1px solid var(--portal-border)',
              background: activeTab === 'proposals' ? (theme === 'dark' ? 'rgba(0,102,255,0.15)' : 'rgba(0,102,255,0.08)') : 'var(--portal-surface)',
              cursor: 'pointer',
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              transition: 'all 0.15s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--portal-text-main)' }}>
                2. Proposals &amp; Quotes
              </span>
              <i className="fas fa-file-contract" style={{ color: '#8b5cf6', fontSize: '0.9rem' }}></i>
            </div>
            <span style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>
              {proposals.length > 0 ? `${proposals.length} Submitted` : 'None'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('billing'); setSelectedTicket(null); }}
            style={{
              padding: '14px 16px',
              borderRadius: '12px',
              border: activeTab === 'billing' ? '2px solid #0066ff' : '1px solid var(--portal-border)',
              background: activeTab === 'billing' ? (theme === 'dark' ? 'rgba(0,102,255,0.15)' : 'rgba(0,102,255,0.08)') : 'var(--portal-surface)',
              cursor: 'pointer',
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              transition: 'all 0.15s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--portal-text-main)' }}>
                3. Invoices &amp; Receipts
              </span>
              <i className="fas fa-receipt" style={{ color: '#10b981', fontSize: '0.9rem' }}></i>
            </div>
            <span style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>
              {invoices.length > 0 ? `${invoices.length} Invoices` : 'Nil Due'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('tickets'); setSelectedTicket(null); }}
            style={{
              padding: '14px 16px',
              borderRadius: '12px',
              border: activeTab === 'tickets' ? '2px solid #0066ff' : '1px solid var(--portal-border)',
              background: activeTab === 'tickets' ? (theme === 'dark' ? 'rgba(0,102,255,0.15)' : 'rgba(0,102,255,0.08)') : 'var(--portal-surface)',
              cursor: 'pointer',
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              transition: 'all 0.15s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--portal-text-main)' }}>
                4. Help &amp; Tickets
              </span>
              <i className="fas fa-headset" style={{ color: '#fbbf24', fontSize: '0.9rem' }}></i>
            </div>
            <span style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>
              {tickets.length > 0 ? `${tickets.filter(t => t.status === 'OPEN').length} Open` : '24/7 Desk'}
            </span>
          </button>
        </div>

        {/* ========================================================================= */}
        {/* TAB 1: LIVE PROJECT ROADMAP */}
        {/* ========================================================================= */}
        {activeTab === 'projects' && (
          <div>
            {/* KPI Metric Cards */}
            <div className="portal-stats-grid">
              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Active Project</div>
                  <div className="portal-stat-icon psi-blue"><i className="fas fa-layer-group"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: activeProject ? '#38bdf8' : 'var(--portal-text-muted)', fontSize: activeProject ? undefined : '1.15rem' }}>
                  {activeProject ? activeProject.projectCode : 'Pending Review'}
                </div>
                <div className={`stat-trend ${activeProject ? 'trend-up' : 'trend-neutral'}`}>
                  <i className={activeProject ? 'fas fa-circle-check' : 'fas fa-clock'}></i>{' '}
                  {activeProject
                    ? `Status: ${activeProject.status.replace(/_/g, ' ')}`
                    : proposals.length > 0
                      ? `${proposals.length} Quote${proposals.length > 1 ? 's' : ''} Submitted`
                      : 'No Active Assignment'}
                </div>
              </div>

              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Overall Progress</div>
                  <div className="portal-stat-icon psi-green"><i className="fas fa-chart-pie"></i></div>
                </div>
                <div className="portal-stat-val text-gradient">
                  {activeProject ? `${activeProject.progressPct}%` : '0%'}
                </div>
                <div className={`stat-trend ${activeProject && activeProject.progressPct > 0 ? 'trend-up' : 'trend-neutral'}`}>
                  {activeProject
                    ? activeProject.sprintLabel || activeProject.status.replace(/_/g, ' ')
                    : 'Awaiting Department Kickoff'}
                </div>
              </div>

              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Support Warranty</div>
                  <div className="portal-stat-icon psi-purple"><i className="fas fa-shield-heart"></i></div>
                </div>
                <div
                  className="portal-stat-val"
                  style={{ color: activeProject?.warrantyStatus ? '#c084fc' : 'var(--portal-text-muted)', fontSize: activeProject?.warrantyStatus ? '1.15rem' : '1.05rem' }}
                >
                  {activeProject?.warrantyStatus || 'Not Active Yet'}
                </div>
                <div className="stat-trend trend-neutral">
                  {activeProject?.warrantyStatus ? 'Published by Engineering' : 'Activates upon project delivery'}
                </div>
              </div>

              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Open Support Requests</div>
                  <div className="portal-stat-icon psi-amber"><i className="fas fa-ticket"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#fbbf24' }}>
                  {tickets.filter((t) => t.status === 'OPEN').length} Open
                </div>
                <div className="stat-trend trend-neutral">Raise tickets anytime for support</div>
              </div>
            </div>

            {projects.length > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.82rem', color: 'var(--portal-text-muted)', fontWeight: 700 }}>Select Project:</span>
                <select
                  value={activeProject?.id || ''}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '10px',
                    background: 'var(--portal-surface)',
                    border: '1px solid var(--portal-border)',
                    color: 'var(--portal-text-main)',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                  }}
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.projectCode} — {p.title} ({p.progressPct}%)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Live Continuous Delivery Telemetry & NDA (shown ONLY when a real project exists) */}
            {activeProject && (
              <div style={{ marginBottom: '28px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div className="icon-glow-badge" style={{ width: '32px', height: '32px', fontSize: '0.9rem' }}>
                      <i className="fas fa-play-circle" style={{ color: '#06b6d4' }}></i>
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'var(--portal-text-main)' }}>
                        Live Project Progress &amp; Updates
                      </h3>
                      <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--portal-text-muted)' }}>
                        Real-time view synced directly from updates published by your assigned department.
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.72rem', color: '#10b981', background: 'rgba(16, 185, 129, 0.12)', padding: '5px 12px', borderRadius: '20px', border: '1px solid rgba(16, 185, 129, 0.3)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <i className="fas fa-circle-dot" style={{ fontSize: '0.65rem' }}></i>
                      {activeProject.progressPct > 0 ? 'DEPARTMENT UPDATES ACTIVE' : 'PROJECT INITIALIZED'}
                    </span>
                    {(activeProject.ndaRequired || activeProject.ndaSigned) && (
                      <button
                        type="button"
                        onClick={() => setNdaModalOpen(true)}
                        className="btn-portal-secondary"
                        style={{ fontSize: '0.78rem', padding: '6px 14px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                      >
                        <i className={activeProject.ndaSigned ? 'fas fa-shield-check' : 'fas fa-file-signature'} style={{ color: activeProject.ndaSigned ? '#10b981' : '#38bdf8' }}></i>
                        <span>{activeProject.ndaSigned ? 'Project Agreement Signed' : 'View & Sign Agreement (NDA)'}</span>
                      </button>
                    )}
                  </div>
                </div>

                <div style={{ borderRadius: '16px', overflow: 'hidden', border: '1px solid var(--portal-border)', width: '100%' }}>
                  <RemotionPlayerCard
                    component={ClientLifecycleComposition as any}
                    durationInFrames={480}
                    compositionWidth={1040}
                    compositionHeight={320}
                    fps={60}
                    inputProps={{
                      projectCode: activeProject.projectCode,
                      status: activeProject.status,
                      progressPct: activeProject.progressPct,
                      sprintLabel: activeProject.sprintLabel,
                      buildStatus: activeProject.buildStatus,
                      stagingUrl: activeProject.stagingUrl,
                      productionUrl: activeProject.productionUrl,
                      targetDeliveryDate: activeProject.targetDeliveryDate,
                    }}
                    style={{ width: '100%', maxWidth: '100%', height: '320px', border: 'none', boxShadow: 'none' }}
                  />
                </div>
              </div>
            )}

            {/* Active Project Card */}
            {activeProject ? (
              <div className="portal-card">
                <div className="portal-card-header">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
                      <span className="pbadge pb-blue">{activeProject.projectCode}</span>
                      <span className="pbadge pb-green">{activeProject.status}</span>
                      <span className="pbadge pb-purple">{activeProject.serviceCategory}</span>
                      {activeProject.department && (
                        <span className="pbadge pb-amber">Dept: {activeProject.department}</span>
                      )}
                    </div>
                    <h2 style={{ fontSize: '1.4rem', color: 'var(--portal-text-main)', margin: '4px 0', fontWeight: 800 }}>
                      {activeProject.title}
                    </h2>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0066ff' }}>
                      {activeProject.progressPct}% Complete
                    </div>
                    <span style={{ fontSize: '0.78rem', color: 'var(--portal-text-muted)' }}>
                      {activeProject.sprintLabel || 'Published Project Progress'}
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="portal-progress-bar" style={{ height: '10px', marginBottom: '24px' }}>
                  <div className="portal-progress-fill" style={{ width: `${activeProject.progressPct}%` }}></div>
                </div>

                {activeProject.clientUpdateNote && (
                  <div
                    style={{
                      background: 'rgba(0, 102, 255, 0.08)',
                      border: '1px solid rgba(0, 102, 255, 0.25)',
                      borderRadius: '12px',
                      padding: '14px 16px',
                      marginBottom: '24px',
                      color: 'var(--portal-text-main)',
                      fontSize: '0.86rem',
                      lineHeight: 1.5,
                    }}
                  >
                    <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase', marginBottom: '4px' }}>
                      <i className="fas fa-bullhorn" style={{ marginRight: '6px' }}></i> Latest Update From Your Delivery Team
                    </div>
                    {activeProject.clientUpdateNote}
                  </div>
                )}

                {/* Real DB Milestone Stepper */}
                <h4 style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--portal-text-muted)', margin: '0 0 16px', fontWeight: 700 }}>
                  Project Milestones &amp; Deliverables:
                </h4>
                {activeProject.milestones && activeProject.milestones.length > 0 ? (
                  <div className="milestone-stepper">
                    {(() => {
                      const firstOpenIdx = activeProject.milestones.findIndex((m) => !m.isCompleted);
                      return activeProject.milestones.map((m, idx) => {
                        const isActive = !m.isCompleted && activeProject.progressPct > 0 && idx === firstOpenIdx;
                        return (
                          <div key={m.id} className={`milestone-step ${m.isCompleted ? 'done' : isActive ? 'active' : ''}`}>
                            <div className="milestone-circle">
                              {m.isCompleted ? <i className="fas fa-check"></i> : m.orderIndex || idx + 1}
                            </div>
                            <div className="milestone-title">{m.title}</div>
                            {m.dueDate && (
                              <div style={{ fontSize: '0.7rem', color: 'var(--portal-text-muted)', marginTop: '4px' }}>
                                Target: {new Date(m.dueDate).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                        );
                      });
                    })()}
                  </div>
                ) : (
                  <div
                    style={{
                      background: 'var(--portal-surface-hover)',
                      border: '1px dashed var(--portal-border)',
                      borderRadius: '12px',
                      padding: '18px',
                      fontSize: '0.85rem',
                      color: 'var(--portal-text-muted)',
                    }}
                  >
                    No milestones have been published yet. Your project lead will add approved milestones once engineering planning is complete.
                  </div>
                )}

                {/* Real Published Links & Environments */}
                <div style={{ background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', borderRadius: '14px', padding: '18px', marginTop: '24px' }}>
                  <h4 style={{ margin: '0 0 12px', fontSize: '0.9rem', color: 'var(--portal-text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <i className="fas fa-link" style={{ color: '#0066ff' }}></i>
                    Active Project Links &amp; Previews
                  </h4>
                  {activeProject.stagingUrl || activeProject.productionUrl || activeProject.docsUrl ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                      {activeProject.stagingUrl && (
                        <a
                          href={activeProject.stagingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ background: 'rgba(0, 102, 255, 0.08)', border: '1px solid rgba(0, 102, 255, 0.25)', padding: '12px', borderRadius: '10px', textDecoration: 'none' }}
                        >
                          <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)' }}>Testing Preview Link</div>
                          <div style={{ color: '#0066ff', fontWeight: 600, fontSize: '0.85rem', wordBreak: 'break-all' }}>{activeProject.stagingUrl}</div>
                        </a>
                      )}
                      {activeProject.productionUrl && (
                        <a
                          href={activeProject.productionUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)', padding: '12px', borderRadius: '10px', textDecoration: 'none' }}
                        >
                          <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)' }}>Live Production Domain</div>
                          <div style={{ color: '#10b981', fontWeight: 600, fontSize: '0.85rem', wordBreak: 'break-all' }}>{activeProject.productionUrl}</div>
                        </a>
                      )}
                      {activeProject.docsUrl && (
                        <a
                          href={activeProject.docsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ background: 'rgba(139, 92, 246, 0.08)', border: '1px solid rgba(139, 92, 246, 0.25)', padding: '12px', borderRadius: '10px', textDecoration: 'none' }}
                        >
                          <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)' }}>API &amp; Developer Guides</div>
                          <div style={{ color: '#8b5cf6', fontWeight: 600, fontSize: '0.85rem', wordBreak: 'break-all' }}>{activeProject.docsUrl}</div>
                        </a>
                      )}
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.84rem', color: 'var(--portal-text-muted)' }}>
                      No preview, production, or documentation links have been published yet by your engineering team.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="portal-card" style={{ textAlign: 'center', padding: '44px 28px' }}>
                <div style={{ width: '56px', height: '56px', borderRadius: '14px', background: 'rgba(0, 102, 255, 0.1)', border: '1px solid rgba(0, 102, 255, 0.25)', display: 'grid', placeItems: 'center', margin: '0 auto 14px', color: '#38bdf8', fontSize: '1.4rem' }}>
                  <i className="fas fa-hourglass-half"></i>
                </div>
                <h3 style={{ margin: '0 0 8px', color: 'var(--portal-text-main)', fontSize: '1.2rem', fontWeight: 800 }}>
                  {proposals.length > 0 ? 'Quotation Received — Pending Team Review' : 'No Active Project Assigned Yet'}
                </h3>
                <p style={{ color: 'var(--portal-text-muted)', maxWidth: '580px', margin: '0 auto 18px', fontSize: '0.88rem', lineHeight: 1.6 }}>
                  {proposals.length > 0
                    ? `Your quotation (${proposals[0].quoteRef}) is currently marked "${proposals[0].status}". Project milestones, staging telemetry links, and invoices remain blank until Admin or your concerned engineering department publishes official updates.`
                    : 'Submit a quotation request or consult with our engineering team to provision your custom project workspace.'}
                </p>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  {proposals.length > 0 && (
                    <button
                      type="button"
                      className="btn-portal-secondary"
                      onClick={() => setActiveTab('proposals')}
                    >
                      <i className="fas fa-file-signature"></i> Check Submitted Quotes
                    </button>
                  )}
                  <Link href="/#quote" className="btn-portal-primary" style={{ display: 'inline-flex' }}>
                    Request New Technical Quotation
                  </Link>
                </div>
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
                  Customer Support &amp; Maintenance Requests
                </h2>
                <p style={{ color: 'var(--portal-text-muted)', margin: 0, fontSize: '0.85rem' }}>
                  Ask questions, report issues, or request project updates directly to our engineering team.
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
                              onClick={() => setSelectedScopeQuote(prop)}
                            >
                              <i className="fas fa-eye"></i> View Details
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
        {/* TAB 4: SCHEDULED MEETINGS */}
        {/* ========================================================================= */}
        {activeTab === 'appointments' && (
          <div>
            <div className="portal-card">
              <div className="portal-card-header">
                <div>
                  <h2 className="portal-card-title">
                    <i className="fas fa-calendar-check" style={{ color: '#fbbf24' }}></i>
                    Scheduled 1-on-1 Project Meetings
                  </h2>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                    Join video calls and project reviews with your project lead.
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {appointments.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '36px', color: '#94a3b8' }}>
                    <p>No meetings currently booked.</p>
                    <Link href="/#quote" className="btn-portal-primary" style={{ display: 'inline-flex', marginTop: '10px' }}>
                      Schedule a Call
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
                          {apt.serviceInterest || 'Technical Consultation Call'}
                        </h4>
                        <div style={{ fontSize: '0.82rem', color: 'var(--portal-text-muted)' }}>
                          <span>Date: <strong style={{ color: 'var(--portal-text-main)' }}>{apt.scheduledDate}</strong></span> • 
                          <span> Time: <strong style={{ color: '#0066ff' }}>{apt.istTimeSlot}</strong></span>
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
                            <i className="fas fa-video"></i> Join Meeting (Google Meet)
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
        {/* TAB 5: MILESTONE BILLING & INVOICING */}
        {/* ========================================================================= */}
        {activeTab === 'billing' && (() => {
          const clientPreferredCurrency =
            invoices[0]?.currency ||
            projects.find((p) => p.currency)?.currency ||
            projects[0]?.quotation?.currency ||
            proposals[0]?.currency ||
            'INR';

          const primaryCurrency = invoices[0]?.currency || clientPreferredCurrency;

          const totalAmount = invoices
            .filter((inv) => inv.status !== 'CANCELLED' && (inv.currency || 'INR').toUpperCase() === primaryCurrency.toUpperCase())
            .reduce((acc, inv) => acc + Number(inv.amount || 0), 0);

          const paidAmount = invoices
            .filter((inv) => inv.status === 'PAID' && (inv.currency || 'INR').toUpperCase() === primaryCurrency.toUpperCase())
            .reduce((acc, inv) => acc + Number(inv.amount || 0), 0);

          const unpaidAmount = invoices
            .filter(
              (inv) =>
                (inv.status === 'UNPAID' || inv.status === 'PAYMENT_SUBMITTED') &&
                (inv.currency || 'INR').toUpperCase() === primaryCurrency.toUpperCase()
            )
            .reduce((acc, inv) => acc + Number(inv.amount || 0), 0);

          const paidCount = invoices.filter((i) => i.status === 'PAID').length;
          const unpaidCount = invoices.filter((i) => i.status === 'UNPAID').length;
          const submittedCount = invoices.filter((i) => i.status === 'PAYMENT_SUBMITTED').length;

          return (
          <div>
            {/* Real DB Billing Summary Cards */}
            <div className="portal-stats-grid">
              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Total Invoiced</div>
                  <div className="portal-stat-icon psi-blue"><i className="fas fa-file-invoice-dollar"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#38bdf8' }}>
                  {invoices.length > 0 ? formatMoney(totalAmount, primaryCurrency) : formatMoney(0, clientPreferredCurrency)}
                </div>
                <div className="stat-trend trend-neutral">
                  {invoices.length} {invoices.length === 1 ? 'Invoice Issued' : 'Invoices Issued'}
                </div>
              </div>

              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Paid Amount</div>
                  <div className="portal-stat-icon psi-green"><i className="fas fa-circle-check"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#10b981' }}>
                  {formatMoney(paidAmount, primaryCurrency)}
                </div>
                <div className="stat-trend trend-neutral">
                  {paidCount} {paidCount === 1 ? 'Invoice Settled' : 'Invoices Settled'}
                </div>
              </div>

              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Pending Payment</div>
                  <div className="portal-stat-icon psi-amber"><i className="fas fa-hourglass-half"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#fbbf24' }}>
                  {formatMoney(unpaidAmount, primaryCurrency)}
                </div>
                <div className="stat-trend trend-neutral">
                  {unpaidCount} Due{submittedCount > 0 ? ` • ${submittedCount} Awaiting Verification` : ''}
                </div>
              </div>

              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Accepted Payment Options</div>
                  <div className="portal-stat-icon psi-purple"><i className="fas fa-wallet"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#c084fc', fontSize: '1.15rem' }}>Multiple Methods</div>
                <div className="stat-trend trend-up">UPI • Cards • Net Banking • Wire</div>
              </div>
            </div>

            <div className="portal-card">
              <div className="portal-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h2 className="portal-card-title">
                    <i className="fas fa-receipt" style={{ color: '#10b981' }}></i>
                    Invoices &amp; Receipts
                  </h2>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--portal-text-muted)' }}>
                    Official milestone invoices published by Accounts / Administration.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <span style={{ fontSize: '0.72rem', color: '#38bdf8', background: 'rgba(56, 189, 248, 0.1)', padding: '5px 10px', borderRadius: '6px', border: '1px solid rgba(56, 189, 248, 0.25)', fontWeight: 700 }}>
                    <i className="fas fa-lock" style={{ marginRight: '5px' }}></i> Accounts-Verified Billing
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
                    {invoices.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: '28px', color: 'var(--portal-text-muted)' }}>
                          No invoices issued yet. Milestone invoices will appear here once generated by Admin / Accounts department.
                        </td>
                      </tr>
                    ) : (
                      invoices.map((inv) => (
                        <tr key={inv.id}>
                          <td style={{ fontFamily: 'var(--font-code)', color: '#0066ff', fontWeight: 700 }}>{inv.invoiceRef}</td>
                          <td style={{ color: 'var(--portal-text-main)', fontWeight: 600 }}>
                            {inv.description}
                            {inv.project && (
                              <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)', fontWeight: 500 }}>
                                Project: {inv.project.projectCode}
                              </div>
                            )}
                          </td>
                          <td style={{ color: inv.status === 'PAID' ? '#10b981' : inv.status === 'UNPAID' ? '#fbbf24' : 'var(--portal-text-muted)', fontWeight: 700 }}>
                            {formatMoney(inv.amount, inv.currency)}
                          </td>
                          <td>
                            <span
                              className={`pbadge ${
                                inv.status === 'PAID'
                                  ? 'pb-green'
                                  : inv.status === 'UNPAID'
                                    ? 'pb-amber'
                                    : inv.status === 'PAYMENT_SUBMITTED'
                                      ? 'pb-purple'
                                      : 'pb-blue'
                              }`}
                            >
                              {inv.status.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td style={{ fontSize: '0.8rem', color: 'var(--portal-text-muted)' }}>
                            {inv.dueDate ? new Date(inv.dueDate).toLocaleDateString() : new Date(inv.createdAt).toLocaleDateString()}
                          </td>
                          <td>
                            {inv.status === 'PAID' ? (
                              <button
                                type="button"
                                className="btn-portal-secondary"
                                style={{ padding: '5px 12px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                                onClick={() => setNotice(`Receipt Verified for ${inv.invoiceRef} (${formatMoney(inv.amount, inv.currency)}) — Txn: ${inv.transactionRef || 'SETTLED'}`)}
                              >
                                <i className="fas fa-circle-check" style={{ color: '#10b981' }}></i> Verified Receipt
                              </button>
                            ) : inv.status === 'UNPAID' ? (
                              <button
                                type="button"
                                className="btn-portal-primary"
                                style={{ padding: '5px 14px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                                onClick={() => {
                                  setSelectedInvoice(inv);
                                  setPaymentSuccessRef(null);
                                  setPaymentTxnInput('');
                                  setPaymentModalOpen(true);
                                }}
                              >
                                <i className="fas fa-credit-card"></i> Pay Invoice
                              </button>
                            ) : inv.status === 'PAYMENT_SUBMITTED' ? (
                              <span style={{ fontSize: '0.76rem', color: '#c084fc', fontWeight: 600 }}>
                                Pending Verification
                              </span>
                            ) : (
                              <span style={{ fontSize: '0.78rem', color: 'var(--portal-text-muted)' }}>
                                {inv.status === 'CANCELLED' ? 'Cancelled' : 'Scheduled'}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          );
        })()}

        {/* ========================================================================= */}
        {/* MODAL 1: PROJECT MUTUAL NDA EXECUTION */}
        {/* ========================================================================= */}
        {ndaModalOpen && activeProject && (
          <div className="portal-modal-backdrop" onClick={() => setNdaModalOpen(false)}>
            <div className="portal-modal-card" style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
              <div className="portal-modal-header">
                <div>
                  <span className="pbadge pb-blue">LEGAL FRAMEWORK • {activeProject.projectCode}</span>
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

              {activeProject.ndaSigned ? (
                <div style={{ textAlign: 'center', padding: '24px 0' }}>
                  <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.15)', border: '2px solid #10b981', display: 'grid', placeItems: 'center', margin: '0 auto 16px', color: '#10b981', fontSize: '1.8rem' }}>
                    <i className="fas fa-shield-check"></i>
                  </div>
                  <h4 style={{ color: 'var(--portal-text-main)', fontSize: '1.2rem', margin: '0 0 6px' }}>
                    Agreement Executed &amp; Recorded
                  </h4>
                  <p style={{ color: 'var(--portal-text-muted)', fontSize: '0.85rem', margin: '0 0 16px' }}>
                    Signed by <strong>{activeProject.ndaSignerName || user?.fullName}</strong> ({activeProject.ndaSignerTitle || 'Authorized Signatory'}) for <strong>{activeProject.ndaSignerCompany || user?.companyName || 'Client Organization'}</strong>.
                  </p>
                  <div style={{ background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', borderRadius: '10px', padding: '12px', fontFamily: 'var(--font-code)', fontSize: '0.78rem', color: '#38bdf8', marginBottom: '20px', wordBreak: 'break-all' }}>
                    NDA Verification Ref: {activeProject.ndaHash || activeProject.projectCode}
                  </div>
                  <button
                    type="button"
                    className="btn-portal-secondary"
                    onClick={() => setNdaModalOpen(false)}
                  >
                    Close
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSignNda}>
                  <div style={{ maxHeight: '200px', overflowY: 'auto', background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', borderRadius: '10px', padding: '14px', fontSize: '0.8rem', color: 'var(--portal-text-main)', lineHeight: 1.6, marginBottom: '16px' }}>
                    <p style={{ margin: '0 0 8px' }}>
                      <strong>1. Confidentiality:</strong> SapCod Innovation Lab Pvt. Ltd. (&quot;Discloser/Recipient&quot;) and the undersigned entity agree to treat all algorithmic logic, proprietary models, codebase, API schemas, and architecture blueprints as strictly confidential.
                    </p>
                    <p style={{ margin: '0 0 8px' }}>
                      <strong>2. Intellectual Property:</strong> All bespoke software engineering deliverables, microservices, and AI integrations created under funded milestones transfer 100% to the Client upon milestone settlement.
                    </p>
                    <p style={{ margin: '0' }}>
                      <strong>3. Jurisdiction &amp; Validity:</strong> This digital instrument is executed under applicable electronic signature legal standards with timestamped verification on {activeProject.projectCode}.
                    </p>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Legal Full Name *</label>
                      <input
                        type="text"
                        placeholder="Enter full legal name"
                        value={ndaSignerName}
                        onChange={(e) => setNdaSignerName(e.target.value)}
                        style={{ width: '100%', padding: '10px', background: 'var(--portal-surface)', border: '1px solid var(--portal-border)', borderRadius: '8px', color: 'var(--portal-text-main)', fontSize: '0.85rem' }}
                        required
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '4px' }}>Signatory Designation *</label>
                      <input
                        type="text"
                        placeholder="e.g. Founder / Director / CTO"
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
                      placeholder="Enter your company or entity name"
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
                    <label htmlFor="ndaCheck" style={{ fontSize: '0.78rem', color: 'var(--portal-text-main)', cursor: 'pointer', lineHeight: 1.4 }}>
                      I legally attest that I have authority to bind my entity to this Mutual Non-Disclosure Agreement and affix my verified digital signature.
                    </label>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                    <button type="button" className="btn-portal-secondary" onClick={() => setNdaModalOpen(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn-portal-primary" disabled={!ndaAgreed || ndaSubmitting}>
                      <i className="fas fa-signature"></i> {ndaSubmitting ? 'Signing...' : 'Affix Signature & Seal Agreement'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL 2: INSTITUTIONAL MULTI-RAIL BILLING & PAYMENT CONFIRMATION */}
        {/* ========================================================================= */}
        {paymentModalOpen && selectedInvoice && (
          <div className="portal-modal-backdrop" onClick={() => setPaymentModalOpen(false)}>
            <div className="portal-modal-card" style={{ maxWidth: '680px' }} onClick={(e) => e.stopPropagation()}>
              <div className="portal-modal-header">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span className="pbadge pb-blue">{selectedInvoice.invoiceRef}</span>
                    <span className="pbadge pb-green">ACCOUNTS VERIFIED</span>
                  </div>
                  <h3 style={{ margin: '6px 0 0', fontSize: '1.25rem', color: 'var(--portal-text-main)' }}>
                    Submit Invoice Settlement Details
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
                    Payment Confirmation Submitted!
                  </h4>
                  <p style={{ color: 'var(--portal-text-muted)', fontSize: '0.85rem', margin: '0 0 16px' }}>
                    Amount: <strong style={{ color: '#10b981' }}>{formatMoney(selectedInvoice.amount, selectedInvoice.currency)}</strong> • {selectedInvoice.description}
                  </p>
                  <div style={{ background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', borderRadius: '10px', padding: '12px', fontFamily: 'var(--font-code)', fontSize: '0.85rem', color: '#0066ff', marginBottom: '20px' }}>
                    Submitted Reference: {paymentSuccessRef}
                  </div>
                  <p style={{ color: 'var(--portal-text-muted)', fontSize: '0.8rem', margin: '0 0 18px' }}>
                    Status is now &quot;Pending Verification&quot;. Once verified by Accounts/Admin, the invoice will update to PAID.
                  </p>
                  <button
                    type="button"
                    className="btn-portal-primary"
                    onClick={() => setPaymentModalOpen(false)}
                  >
                    Done
                  </button>
                </div>
              ) : (
                <div>
                  <div style={{ background: 'rgba(0, 102, 255, 0.08)', border: '1px solid rgba(0, 102, 255, 0.25)', borderRadius: '12px', padding: '16px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--portal-text-muted)' }}>Invoice Description</div>
                      <div style={{ fontWeight: 700, color: 'var(--portal-text-main)', fontSize: '0.95rem' }}>{selectedInvoice.description}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#38bdf8' }}>{formatMoney(selectedInvoice.amount, selectedInvoice.currency)}</div>
                    </div>
                  </div>

                  {/* Payment Rail Selectors */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '20px' }}>
                    {([
                      { id: 'UPI', label: 'Instant UPI', icon: 'fas fa-qrcode', color: '#10b981' },
                      { id: 'WIRE', label: 'Bank Wire', icon: 'fas fa-building-columns', color: '#a78bfa' },
                      { id: 'CARD', label: 'Card / Link', icon: 'fab fa-cc-visa', color: '#38bdf8' },
                      { id: 'CRYPTO', label: 'Web3 / Crypto', icon: 'fab fa-bitcoin', color: '#fbbf24' },
                    ] as const).map((rail) => (
                      <button
                        key={rail.id}
                        type="button"
                        onClick={() => setPaymentRail(rail.id)}
                        style={{
                          padding: '12px 8px',
                          borderRadius: '10px',
                          border: paymentRail === rail.id ? `2px solid ${rail.color}` : '1px solid var(--portal-border)',
                          background: paymentRail === rail.id ? 'rgba(0, 102, 255, 0.12)' : 'var(--portal-surface-hover)',
                          color: paymentRail === rail.id ? 'var(--portal-text-main)' : 'var(--portal-text-muted)',
                          cursor: 'pointer',
                          textAlign: 'center',
                        }}
                      >
                        <i className={rail.icon} style={{ fontSize: '1.2rem', marginBottom: '6px', display: 'block', color: rail.color }}></i>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, display: 'block' }}>{rail.label}</span>
                      </button>
                    ))}
                  </div>

                  {paymentRail === 'CARD' && (
                    <div style={{ background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', borderRadius: '12px', padding: '16px', marginBottom: '16px', fontSize: '0.84rem', color: 'var(--portal-text-main)' }}>
                      Contact Accounts team or use your official Stripe/Razorpay link provided on the invoice, then enter the payment confirmation ID below.
                    </div>
                  )}

                  {paymentRail === 'UPI' && (
                    <div style={{ background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', borderRadius: '12px', padding: '16px', marginBottom: '16px', textAlign: 'center' }}>
                      <div style={{ fontSize: '0.78rem', color: 'var(--portal-text-muted)', marginBottom: '8px' }}>Pay via GPay, PhonePe, Paytm or BHIM UPI to:</div>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(16, 185, 129, 0.12)', padding: '6px 14px', borderRadius: '8px', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                        <span style={{ fontFamily: 'var(--font-code)', color: '#10b981', fontWeight: 700, fontSize: '0.85rem' }}>sapcod.labs@icici</span>
                        <button
                          type="button"
                          onClick={() => { navigator.clipboard?.writeText('sapcod.labs@icici'); setNotice('UPI VPA copied to clipboard.'); }}
                          style={{ background: 'none', border: 'none', color: '#0066ff', cursor: 'pointer', fontSize: '0.85rem' }}
                          title="Copy VPA"
                        >
                          <i className="fas fa-copy"></i>
                        </button>
                      </div>
                    </div>
                  )}

                  {paymentRail === 'WIRE' && (
                    <div style={{ background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', borderRadius: '12px', padding: '16px', marginBottom: '16px', fontSize: '0.82rem' }}>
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
                          <div style={{ color: 'var(--portal-text-muted)', fontSize: '0.72rem' }}>Account Number</div>
                          <div style={{ color: '#0066ff', fontWeight: 700, fontFamily: 'var(--font-code)' }}>IN82 0002 0182 9940 12</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {paymentRail === 'CRYPTO' && (
                    <div style={{ background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', borderRadius: '12px', padding: '16px', marginBottom: '16px', textAlign: 'center' }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--portal-text-muted)', marginBottom: '8px' }}>
                        Supported Assets: <strong>USDT (ERC-20 / TRC-20)</strong> • <strong>BTC</strong>
                      </div>
                      <div style={{ background: 'var(--portal-surface)', padding: '10px', borderRadius: '8px', border: '1px solid var(--portal-border)', fontFamily: 'var(--font-code)', fontSize: '0.78rem', color: '#fbbf24', wordBreak: 'break-all' }}>
                        0x71C8366420A85E1A02ed308643879280e59938A9
                      </div>
                    </div>
                  )}

                  <div style={{ marginBottom: '18px' }}>
                    <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--portal-text-muted)', marginBottom: '6px' }}>
                      UTR / Wire Reference / Transaction ID
                    </label>
                    <input
                      type="text"
                      placeholder="Enter your bank/UPI/card transaction ID for verification"
                      value={paymentTxnInput}
                      onChange={(e) => setPaymentTxnInput(e.target.value)}
                      style={{ width: '100%', padding: '10px 12px', background: 'var(--portal-surface)', border: '1px solid var(--portal-border)', borderRadius: '8px', color: 'var(--portal-text-main)', fontFamily: 'var(--font-code)', fontSize: '0.85rem' }}
                    />
                  </div>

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
                          <i className="fas fa-spinner fa-spin"></i> Recording...
                        </>
                      ) : (
                        <>
                          <i className="fas fa-shield-halved"></i> Submit Payment Confirmation
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL 3: CLIENT-SAFE QUOTATION & PROPOSAL INSPECTOR */}
        {/* ========================================================================= */}
        {selectedScopeQuote && (
          <div className="portal-modal-backdrop" onClick={() => setSelectedScopeQuote(null)}>
            <div className="portal-modal-card" style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
              <div className="portal-modal-header">
                <div>
                  <span className="pbadge pb-blue">{selectedScopeQuote.quoteRef}</span>
                  <h3 style={{ margin: '6px 0 0', fontSize: '1.2rem', color: 'var(--portal-text-main)' }}>
                    {selectedScopeQuote.serviceCategory}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedScopeQuote(null)}
                  style={{ background: 'none', border: 'none', color: 'var(--portal-text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <span className="pbadge pb-green">Status: {selectedScopeQuote.status}</span>
                  <span className="pbadge pb-purple">Budget: {selectedScopeQuote.budgetRange} ({selectedScopeQuote.currency})</span>
                  {selectedScopeQuote.timeline && <span className="pbadge pb-amber">Timeline: {selectedScopeQuote.timeline}</span>}
                </div>

                <div>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--portal-text-muted)', textTransform: 'uppercase', marginBottom: '6px' }}>
                    Submitted Requirements
                  </div>
                  <div style={{ background: 'var(--portal-surface-hover)', border: '1px solid var(--portal-border)', borderRadius: '10px', padding: '12px', fontSize: '0.85rem', color: 'var(--portal-text-main)', whiteSpace: 'pre-wrap' }}>
                    {selectedScopeQuote.projectDetails}
                  </div>
                </div>

                {(selectedScopeQuote.clientProposalSummary || selectedScopeQuote.proposalUrl) ? (
                  <div>
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#10b981', textTransform: 'uppercase', marginBottom: '6px' }}>
                      Official Proposal From SapCod Team
                    </div>
                    <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: '10px', padding: '12px', fontSize: '0.85rem', color: 'var(--portal-text-main)', whiteSpace: 'pre-wrap' }}>
                      {selectedScopeQuote.clientProposalSummary || 'Official proposal document attached below.'}
                      {selectedScopeQuote.proposalUrl && (
                        <div style={{ marginTop: '10px' }}>
                          <a
                            href={selectedScopeQuote.proposalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-portal-primary"
                            style={{ display: 'inline-flex', padding: '6px 14px', fontSize: '0.8rem', textDecoration: 'none' }}
                          >
                            <i className="fas fa-arrow-up-right-from-square"></i> Open Official Proposal Document
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div style={{ background: 'var(--portal-surface-hover)', border: '1px dashed var(--portal-border)', borderRadius: '10px', padding: '12px', fontSize: '0.83rem', color: 'var(--portal-text-muted)' }}>
                    Official proposal &amp; roadmap will appear here once reviewed and published by Admin or Sales department.
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn-portal-secondary" onClick={() => setSelectedScopeQuote(null)}>
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
