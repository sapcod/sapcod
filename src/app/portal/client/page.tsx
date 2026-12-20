'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Calendar,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageSquare,
  Moon,
  Printer,
  Sun,
  User,
} from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';
import PortalNavBadge from '@/components/portal/PortalNavBadge';
import { useSeenTabBadges } from '@/lib/use-seen-badges';
import PortalPoweredByFooter from '@/components/portal/PortalPoweredByFooter';
import InPanelMeetingModal from '@/components/portal/InPanelMeetingModal';
import LiveSupportDesk from '@/components/portal/LiveSupportDesk';
import { openPrintableInvoice } from '@/components/portal/AdminCrmWorkspace';
import { PortalBarChart, PortalPieChart } from '@/components/portal/PortalCharts';
import PortalPageHeader from '@/components/portal/PortalPageHeader';
import ClientProjectsPhasesAndAmc from '@/components/portal/ClientProjectsPhasesAndAmc';
import ClientBillingProfilePanel from '@/components/portal/ClientBillingProfilePanel';
import { DEFAULT_SERVICE_PRICING, getServiceCapabilities } from '@/lib/pricing-data';

interface MilestoneItem {
  id: string;
  title: string;
  isCompleted: boolean;
  dueDate?: string | null;
}

interface ProjectItem {
  id: string;
  projectCode: string;
  title: string;
  description?: string;
  serviceCategory: string;
  status: string;
  progressPct: number;
  clientUpdateNote?: string | null;
  stagingUrl?: string | null;
  productionUrl?: string | null;
  milestones: MilestoneItem[];
}

interface InvoiceItem {
  id: string;
  invoiceRef: string;
  description: string;
  amount: number;
  currency: string;
  status: string;
  dueDate?: string | null;
  paidAt?: string | null;
  paymentRail?: string | null;
  transactionRef?: string | null;
  createdAt: string;
  clientUser?: { id: string; fullName: string; email: string };
  project?: { title: string; projectCode: string } | null;
}

interface QuoteItem {
  id: string;
  quoteRef: string;
  serviceCategory: string;
  budgetRange: string;
  currency: string;
  status: string;
  createdAt: string;
}

interface AppointmentItem {
  id: string;
  appointmentRef: string;
  serviceInterest: string;
  scheduledDate: string;
  clientTimeSlot: string;
  status: string;
  meetingLink?: string | null;
}

type ClientTab = 'dashboard' | 'projects' | 'invoices' | 'support' | 'quotes' | 'profile';

export default function ClientPortalPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ClientTab>('dashboard');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<{
    id: string;
    fullName: string;
    email: string;
    phone?: string;
    companyName?: string;
  } | null>(null);

  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [quotes, setQuotes] = useState<QuoteItem[]>([]);
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [activeMeeting, setActiveMeeting] = useState<{ title: string; link: string } | null>(null);

  // Payment proof submission
  const [payingInvoice, setPayingInvoice] = useState<InvoiceItem | null>(null);
  const [payRail, setPayRail] = useState('UPI / Bank Transfer');
  const [payTxnRef, setPayTxnRef] = useState('');
  const [payLoading, setPayLoading] = useState(false);

  // Profile & Password change state
  const [profileForm, setProfileForm] = useState({ fullName: '', phone: '', companyName: '' });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Service request state
  const [requestServiceSlug, setRequestServiceSlug] = useState('web-saas-development');
  const [requestNotes, setRequestNotes] = useState('');
  const [requestSubmitting, setRequestSubmitting] = useState(false);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4500);
  };

  const loadClientData = async () => {
    const [pRes, iRes, qRes, aRes, txRes] = await Promise.all([
      fetchJsonSafe<{ projects?: ProjectItem[] }>('/api/portal/projects'),
      fetchJsonSafe<{ invoices?: InvoiceItem[] }>('/api/portal/invoices'),
      fetchJsonSafe<{ quotations?: QuoteItem[] }>('/api/quote'),
      fetchJsonSafe<{ appointments?: AppointmentItem[] }>('/api/appointment'),
      fetchJsonSafe<{ transactions?: any[] }>('/api/transactions'),
    ]);
    if (pRes.ok && pRes.data?.projects) setProjects(pRes.data.projects);
    if (iRes.ok && iRes.data?.invoices) setInvoices(iRes.data.invoices);
    if (qRes.ok && qRes.data?.quotations) setQuotes(qRes.data.quotations);
    if (aRes.ok && aRes.data?.appointments) setAppointments(aRes.data.appointments);
    if (txRes.ok && txRes.data?.transactions) setTransactions(txRes.data.transactions);
    setLoading(false);
  };

  useEffect(() => {
    const savedTheme =
      (localStorage.getItem('sapcod-fintech-theme') as 'light' | 'dark') ||
      (localStorage.getItem('sapcod-theme') as 'light' | 'dark') ||
      'light';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);

    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (!data.authenticated) {
          router.push('/portal/login');
        } else {
          setUser(data.user);
          setProfileForm({
            fullName: data.user.fullName || '',
            phone: data.user.phone || '',
            companyName: data.user.companyName || '',
          });
          loadClientData();
        }
      })
      .catch(() => router.push('/portal/login'));
  }, [router]);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('sapcod-fintech-theme', next);
    localStorage.setItem('sapcod-theme', next);
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/portal/login');
  };

  const handleSubmitPaymentProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingInvoice) return;
    setPayLoading(true);
    const res = await fetchJsonSafe<{ success?: boolean; error?: string }>('/api/portal/invoices', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        invoiceId: payingInvoice.id,
        action: 'SUBMIT_PAYMENT_PROOF',
        paymentRail: payRail,
        transactionRef: payTxnRef.trim() || undefined,
      }),
    });
    setPayLoading(false);
    if (res.ok && res.data?.success) {
      setPayingInvoice(null);
      setPayTxnRef('');
      showNotice('ok', 'Payment details submitted! Accounts team will verify & email your receipt.');
      loadClientData();
    } else {
      showNotice('err', res.data?.error || 'Could not submit payment proof.');
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetchJsonSafe<{ success?: boolean; error?: string; message?: string }>(
      '/api/auth/change-password',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update-profile', ...profileForm }),
      }
    );
    if (res.ok && res.data?.success) {
      setUser((u) => (u ? { ...u, ...profileForm } : u));
      showNotice('ok', 'Profile details saved.');
    } else {
      showNotice('err', res.data?.error || 'Failed to save profile.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwForm.newPassword.length < 6) {
      showNotice('err', 'New password must be at least 6 characters.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      showNotice('err', 'New passwords do not match.');
      return;
    }
    const res = await fetchJsonSafe<{ success?: boolean; error?: string; message?: string }>(
      '/api/auth/change-password',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'change-password',
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword,
        }),
      }
    );
    if (res.ok && res.data?.success) {
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showNotice('ok', 'Password updated successfully!');
    } else {
      showNotice('err', res.data?.error || 'Could not change password.');
    }
  };

  const handleRequestService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const svc = DEFAULT_SERVICE_PRICING[requestServiceSlug] || DEFAULT_SERVICE_PRICING['web-saas-development'];
    setRequestSubmitting(true);
    const res = await fetchJsonSafe<{ success?: boolean; error?: string }>('/api/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: user.fullName,
        email: user.email,
        phone: user.phone || '+91 9999999999',
        companyName: user.companyName || '',
        serviceCategory: svc.serviceName,
        projectDetails: requestNotes.trim() || `Requested ${svc.serviceName} from Client Portal. Deliverables: ${svc.includedFeatures.join('; ')}`,
        budgetRange: `₹${svc.startingPriceInr.toLocaleString('en-IN')} / $${svc.startingPriceUsd}`,
        currency: 'INR',
        timeline: svc.deliveryTimeline,
      }),
    });
    setRequestSubmitting(false);
    if (res.ok && res.data?.success) {
      setRequestNotes('');
      showNotice('ok', `Service request for "${svc.serviceName}" submitted! Full details added to your Requests.`);
      loadClientData();
    } else {
      showNotice('err', res.data?.error || 'Could not submit service request.');
    }
  };

  const pendingInvoices = invoices.filter((i) => i.status !== 'PAID');
  const paidInvoices = invoices.filter((i) => i.status === 'PAID');

  const getBadge = useSeenTabBadges('client', activeTab, {
    projects: projects.length,
    invoices: pendingInvoices.length,
    quotes: appointments.filter((a) => a.status === 'BOOKED').length + quotes.length,
  });

  const navItems: Array<{ id: ClientTab; label: string; icon: React.ReactNode; badge?: number; badgeTone?: 'default' | 'alert' | 'success' }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={17} /> },
    { id: 'projects', label: 'My Projects', icon: <FolderKanban size={17} />, badge: getBadge('projects') },
    { id: 'invoices', label: 'Invoices & Payments', icon: <CreditCard size={17} />, badge: getBadge('invoices'), badgeTone: 'alert' },
    { id: 'support', label: 'Live Support Chat', icon: <MessageSquare size={17} /> },
    { id: 'quotes', label: 'Quotes & Meetings', icon: <Calendar size={17} />, badge: getBadge('quotes') },
    { id: 'profile', label: 'My Profile & Password', icon: <User size={17} /> },
  ];

  return (
    <div className="portal-root" style={{ minHeight: '100vh', display: 'flex', background: 'var(--portal-bg)' }}>
      {/* Clean Left Sidebar */}
      <aside className="portal-sidebar" style={{ padding: '22px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '26px', textDecoration: 'none' }}>
            <img src="/assets/sapcod_logo.png" alt="SapCod" style={{ height: '34px', width: 'auto' }} />
            <span style={{ fontSize: '0.68rem', fontWeight: 800, padding: '3px 8px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B' }}>
              CLIENT
            </span>
          </Link>

          <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: active ? '1.5px solid #45C4D6' : '1px solid transparent',
                    background: active ? '#E6F7FA' : 'transparent',
                    color: active ? '#0B5D6B' : 'var(--portal-text-muted)',
                    fontWeight: active ? 700 : 600,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  <PortalNavBadge count={item.badge} tone={item.badgeTone} />
                </button>
              );
            })}
          </nav>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '16px', borderTop: '1px solid var(--portal-border)' }}>
          <button
            type="button"
            onClick={toggleTheme}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '9px 12px',
              borderRadius: '9px',
              border: '1px solid var(--portal-border)',
              background: 'transparent',
              color: 'var(--portal-text-main)',
              fontWeight: 600,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '9px 12px',
              borderRadius: '9px',
              border: '1px solid #FECDD3',
              background: '#FFF1F2',
              color: '#E11D48',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, minWidth: 0, width: '100%', padding: '24px 28px', alignSelf: 'stretch', minHeight: '100vh', boxSizing: 'border-box' }}>

        {notice && (
          <div
            style={{
              padding: '11px 16px',
              borderRadius: '10px',
              marginBottom: '16px',
              background: notice.type === 'ok' ? '#ECFDF5' : '#FFF1F2',
              color: notice.type === 'ok' ? '#059669' : '#E11D48',
              fontWeight: 700,
              fontSize: '0.86rem',
            }}
          >
            {notice.text}
          </div>
        )}

        {loading ? (
          <div className="portal-card" style={{ padding: '40px', textAlign: 'center', borderRadius: '14px' }}>
            Loading your workspace...
          </div>
        ) : (
          <>
            {activeTab !== 'dashboard' && (() => {
              const avgProgress = projects.length
                ? Math.round(projects.reduce((acc, p) => acc + (p.progressPct || 0), 0) / projects.length)
                : 0;
              const clientMetaMap: Record<Exclude<ClientTab, 'dashboard'>, { badge: string; title: string; description: string; tips: string[]; stats: Array<{ label: string; value: string | number; subtext?: string; accent?: string }> }> = {
                projects: {
                  badge: 'DELIVERY • LIVE MILESTONES',
                  title: 'Your Active Projects & Engineering Progress',
                  description: 'Track real-time sprint progress, staging/production links, milestone completions, and architect updates for every active engagement.',
                  tips: ['Live milestone checklist', 'Direct staging & production links', 'Synced with engineering team'],
                  stats: [
                    { label: 'Active Projects', value: projects.length, subtext: 'In your workspace', accent: '#0B5D6B' },
                    { label: 'Avg Progress', value: `${avgProgress}%`, subtext: 'Across all projects', accent: '#059669' },
                    { label: 'Booked Calls', value: appointments.length, subtext: 'Discovery & reviews', accent: '#0369A1' },
                    { label: 'Pending Invoices', value: pendingInvoices.length, subtext: `${paidInvoices.length} paid`, accent: pendingInvoices.length > 0 ? '#E11D48' : '#059669' },
                  ],
                },
                invoices: {
                  badge: 'BILLING • INVOICES & RECEIPTS',
                  title: 'Invoices, Online Payments & Downloadable Receipts',
                  description: 'Pay pending invoices securely via Razorpay or Cashfree and download official GST-ready receipts anytime.',
                  tips: ['Instant PAID status sync', 'Supports UPI, Cards & Netbanking', 'Print or save PDF invoices'],
                  stats: [
                    { label: 'Total Invoices', value: invoices.length, subtext: 'All billing records', accent: '#0B5D6B' },
                    { label: 'Paid Invoices', value: paidInvoices.length, subtext: 'Verified & settled', accent: '#059669' },
                    { label: 'Pending Invoices', value: pendingInvoices.length, subtext: 'Ready to pay online', accent: pendingInvoices.length > 0 ? '#E11D48' : '#059669' },
                    { label: 'Active Projects', value: projects.length, subtext: 'Linked scopes', accent: '#0369A1' },
                  ],
                },
                support: {
                  badge: 'DIRECT HELP DESK • LIVE CHAT',
                  title: 'Direct Engineering & Account Support Chat',
                  description: 'Message your dedicated SapCod Solutions Architect and support desk directly for quick updates, revisions, or technical help.',
                  tips: ['Fast response SLA', 'Full message history saved', 'Instant team notifications'],
                  stats: [
                    { label: 'Support Status', value: 'ONLINE', subtext: 'Direct desk ready', accent: '#059669' },
                    { label: 'Active Projects', value: projects.length, subtext: 'Covered by support', accent: '#0B5D6B' },
                    { label: 'Submitted Quotes', value: quotes.length, subtext: 'Scoped requests', accent: '#0369A1' },
                    { label: 'Booked Meetings', value: appointments.length, subtext: 'Scheduled calls', accent: '#6D28D9' },
                  ],
                },
                quotes: {
                  badge: 'PROPOSALS • REQUESTED SERVICES',
                  title: 'Your Service Requests, Deliverables & Proposals',
                  description: 'Review every service you requested along with complete deliverables, capabilities included, and architect proposal status.',
                  tips: ['See full "What You Get" & "What You Can Do"', 'Track Architect review status', 'Approve or discuss on a call'],
                  stats: [
                    { label: 'Submitted Quotes', value: quotes.length, subtext: 'Total requests', accent: '#0B5D6B' },
                    { label: 'Approved / Active', value: quotes.filter((q) => q.status === 'APPROVED').length, subtext: 'Converted to projects', accent: '#059669' },
                    { label: 'Under Review', value: quotes.filter((q) => q.status !== 'APPROVED').length, subtext: 'Architect scoping', accent: '#0369A1' },
                    { label: 'Active Projects', value: projects.length, subtext: 'Live workspaces', accent: '#6D28D9' },
                  ],
                },
                profile: {
                  badge: 'ACCOUNT • PROFILE & SECURITY',
                  title: 'Your Profile, Company Info & Password Settings',
                  description: 'Keep your contact details, company information, and portal login password up to date.',
                  tips: ['Update name, phone & company', 'Change portal password anytime', 'Changes sync across invoices'],
                  stats: [
                    { label: 'Account Role', value: 'CLIENT', subtext: user?.email || '', accent: '#0B5D6B' },
                    { label: 'Projects', value: projects.length, subtext: 'Active workspaces', accent: '#059669' },
                    { label: 'Invoices', value: invoices.length, subtext: `${paidInvoices.length} paid`, accent: '#0369A1' },
                    { label: 'Quotes', value: quotes.length, subtext: 'Submitted briefs', accent: '#6D28D9' },
                  ],
                },
              };
              const meta = clientMetaMap[activeTab];
              return (
                <PortalPageHeader
                  {...meta}
                  actions={
                    <button
                      type="button"
                      onClick={() => setActiveTab('quotes')}
                      style={{
                        padding: '8px 14px',
                        borderRadius: '9px',
                        border: 'none',
                        background: '#45C4D6',
                        color: '#071015',
                        fontWeight: 800,
                        fontSize: '0.78rem',
                        cursor: 'pointer',
                      }}
                    >
                      + Request New Service
                    </button>
                  }
                />
              );
            })()}

            {/* 1. DASHBOARD */}
            {activeTab === 'dashboard' && (() => {
              const totalPaidAmt = paidInvoices.reduce((s, i) => s + (Number(i.amount) || 0), 0);
              const totalPendingAmt = pendingInvoices.reduce((s, i) => s + (Number(i.amount) || 0), 0);
              const avgProgress =
                projects.length > 0
                  ? Math.round(projects.reduce((s, p) => s + (Number(p.progressPct) || 0), 0) / projects.length)
                  : 0;
              const upcomingCalls = appointments.filter((a) => a.status === 'BOOKED').slice(0, 3);

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  {/* Premium Client Hero */}
                  <div
                    style={{
                      padding: '22px 26px',
                      borderRadius: '18px',
                      background: 'linear-gradient(135deg, #063842 0%, #0B5D6B 52%, #0F172A 100%)',
                      color: '#FFFFFF',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '16px',
                      boxShadow: '0 14px 32px rgba(11, 93, 107, 0.16)',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#67E8F9', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                        CLIENT WORKSPACE • LIVE SYNC
                      </div>
                      <h2 style={{ margin: '5px 0 6px', fontSize: '1.38rem', fontWeight: 900 }}>
                        Welcome back, {user?.fullName || 'Client'}!
                      </h2>
                      <p style={{ margin: 0, fontSize: '0.83rem', color: '#E2E8F0' }}>
                        {projects.length} Active Projects ({avgProgress}% Avg Progress) • ₹{totalPaidAmt.toLocaleString('en-IN')} Paid • ₹{totalPendingAmt.toLocaleString('en-IN')} Pending • {upcomingCalls.length} Upcoming Calls
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button type="button" onClick={() => setActiveTab('projects')} style={{ padding: '9px 15px', borderRadius: '10px', border: 'none', background: '#45C4D6', color: '#071015', fontWeight: 800, fontSize: '0.78rem', cursor: 'pointer' }}>
                        Track Phases &amp; AMC
                      </button>
                      <button type="button" onClick={() => setActiveTab('invoices')} style={{ padding: '9px 15px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.28)', background: 'rgba(255,255,255,0.08)', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                        Invoices &amp; Receipts
                      </button>
                      <button type="button" onClick={() => setActiveTab('support')} style={{ padding: '9px 15px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.28)', background: 'rgba(255,255,255,0.08)', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                        Live Support
                      </button>
                    </div>
                  </div>

                  {/* 4 Informational KPI Cards */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
                    <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', borderTop: '3px solid #0B5D6B' }}>
                      <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--portal-text-muted)', letterSpacing: '0.04em' }}>ACTIVE PROJECTS</div>
                      <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#0B5D6B', margin: '4px 0' }}>{projects.length}</div>
                      <button type="button" onClick={() => setActiveTab('projects')} style={{ background: 'none', border: 'none', padding: 0, color: '#0B5D6B', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}>
                        {avgProgress}% Avg Completion →
                      </button>
                    </div>

                    <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', borderTop: `3px solid ${pendingInvoices.length > 0 ? '#E11D48' : '#059669'}` }}>
                      <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--portal-text-muted)', letterSpacing: '0.04em' }}>BILLING &amp; DUES</div>
                      <div style={{ fontSize: '1.8rem', fontWeight: 900, color: pendingInvoices.length > 0 ? '#E11D48' : '#059669', margin: '4px 0' }}>
                        ₹{totalPendingAmt.toLocaleString('en-IN')}
                      </div>
                      <button type="button" onClick={() => setActiveTab('invoices')} style={{ background: 'none', border: 'none', padding: 0, color: '#0B5D6B', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}>
                        {pendingInvoices.length} unpaid • {paidInvoices.length} paid →
                      </button>
                    </div>

                    <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', borderTop: '3px solid #45C4D6' }}>
                      <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--portal-text-muted)', letterSpacing: '0.04em' }}>QUOTES &amp; CALLS</div>
                      <div style={{ fontSize: '1.8rem', fontWeight: 900, margin: '4px 0' }}>{quotes.length} / {upcomingCalls.length}</div>
                      <button type="button" onClick={() => setActiveTab('quotes')} style={{ background: 'none', border: 'none', padding: 0, color: '#0B5D6B', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}>
                        Proposals &amp; Meetings →
                      </button>
                    </div>

                    <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', borderTop: '3px solid #059669' }}>
                      <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--portal-text-muted)', letterSpacing: '0.04em' }}>DIRECT SUPPORT</div>
                      <div style={{ fontSize: '1.08rem', fontWeight: 800, color: '#059669', margin: '10px 0 6px' }}>● Live Help Desk Online</div>
                      <button type="button" onClick={() => setActiveTab('support')} style={{ background: 'none', border: 'none', padding: 0, color: '#0B5D6B', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}>
                        Start Conversation →
                      </button>
                    </div>
                  </div>

                  {/* Pie Chart & Activity Graph */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '16px' }}>
                    <PortalPieChart
                      title="Invoices & Payments"
                      subtitle="Your paid vs pending invoices"
                      centerValue={invoices.length}
                      centerLabel="Invoices"
                      slices={[
                        { label: 'Paid', value: paidInvoices.length, color: '#059669' },
                        { label: 'Pending', value: pendingInvoices.length, color: '#45C4D6' },
                      ]}
                    />
                    <PortalBarChart
                      title="Your Workspace Summary"
                      subtitle="Live overview of your activity"
                      data={[
                        { label: 'Projects', value: projects.length, color: '#0B5D6B' },
                        { label: 'Quotes', value: quotes.length, color: '#45C4D6' },
                        { label: 'Meetings', value: appointments.length, color: '#059669' },
                        { label: 'Invoices', value: invoices.length, color: '#0F172A' },
                      ]}
                    />
                  </div>

                  {/* 2-Column Live Project Updates + Billing & Meetings */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '16px' }}>
                    {/* Live Project Summary */}
                    <div className="portal-card" style={{ padding: '20px', borderRadius: '16px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                        <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800 }}>Latest Project Updates</h3>
                        <button type="button" onClick={() => setActiveTab('projects')} style={{ background: 'none', border: 'none', color: '#0B5D6B', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer' }}>
                          All Phases →
                        </button>
                      </div>
                      {projects.length === 0 ? (
                        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--portal-text-muted)' }}>
                          No active projects started yet. Once our team approves your quote, live milestones and progress will appear right here.
                        </p>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          {projects.map((p) => (
                            <div key={p.id} style={{ padding: '14px', borderRadius: '12px', border: '1px solid var(--portal-border, #E2ECEF)' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', gap: '8px' }}>
                                <strong style={{ fontSize: '0.9rem' }}>{p.title}</strong>
                                <span style={{ padding: '3px 10px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.72rem', fontWeight: 800, flexShrink: 0 }}>
                                  {p.progressPct}% Done
                                </span>
                              </div>
                              <div style={{ height: '7px', borderRadius: '999px', background: '#E2ECEF', overflow: 'hidden', marginBottom: '8px' }}>
                                <div style={{ width: `${p.progressPct}%`, height: '100%', background: 'linear-gradient(90deg, #0B5D6B, #45C4D6)' }} />
                              </div>
                              {p.clientUpdateNote && (
                                <div style={{ fontSize: '0.78rem', color: '#059669', fontWeight: 600 }}>
                                  Latest Team Note: {p.clientUpdateNote}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Pending Invoices & Upcoming Meetings */}
                    <div className="portal-card" style={{ padding: '20px', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800 }}>Action Items &amp; Calls</h3>
                        <button type="button" onClick={() => setActiveTab('invoices')} style={{ background: 'none', border: 'none', color: '#0B5D6B', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer' }}>
                          Billing →
                        </button>
                      </div>
                      {pendingInvoices.length === 0 && upcomingCalls.length === 0 ? (
                        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--portal-text-muted)' }}>
                          All caught up! No pending invoices or scheduled calls right now.
                        </p>
                      ) : (
                        <div style={{ display: 'grid', gap: '8px' }}>
                          {pendingInvoices.slice(0, 3).map((inv) => (
                            <div key={inv.id} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #FECDD3', background: '#FFF1F2', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                              <div>
                                <div style={{ fontWeight: 800, fontSize: '0.84rem', color: '#9F1239' }}>#{inv.invoiceRef} • ₹{Number(inv.amount || 0).toLocaleString('en-IN')}</div>
                                <div style={{ fontSize: '0.72rem', color: '#BE123C' }}>{inv.description}</div>
                              </div>
                              <Link href={`/checkout?invoiceRef=${encodeURIComponent(inv.invoiceRef)}`} style={{ padding: '6px 11px', borderRadius: '8px', background: '#E11D48', color: '#FFFFFF', fontWeight: 800, fontSize: '0.72rem', textDecoration: 'none', flexShrink: 0 }}>
                                Pay Now
                              </Link>
                            </div>
                          ))}
                          {upcomingCalls.map((m) => (
                            <div key={m.id} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--portal-border, #E2E8F0)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                              <div>
                                <div style={{ fontWeight: 800, fontSize: '0.84rem' }}>{m.serviceInterest || 'Strategy Call'}</div>
                                <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)' }}>{m.scheduledDate} • {m.clientTimeSlot}</div>
                              </div>
                              <span style={{ padding: '3px 8px', borderRadius: '999px', background: '#ECFDF5', color: '#059669', fontSize: '0.68rem', fontWeight: 800 }}>
                                BOOKED
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* 2. MY PROJECTS (8-PHASE LIFECYCLE + AMC) */}
            {activeTab === 'projects' && (
              <ClientProjectsPhasesAndAmc projects={projects as any} />
            )}

            {/* 3. INVOICES & PAYMENTS */}
            {activeTab === 'invoices' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '12px' }}>
                  <div className="portal-card" style={{ padding: '14px 16px', borderRadius: '12px' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--portal-text-muted)', textTransform: 'uppercase' }}>Total Invoices</div>
                    <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0B5D6B', marginTop: '4px' }}>{invoices.length}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)' }}>All issued bills</div>
                  </div>
                  <div className="portal-card" style={{ padding: '14px 16px', borderRadius: '12px' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--portal-text-muted)', textTransform: 'uppercase' }}>Paid Amount</div>
                    <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#059669', marginTop: '4px' }}>
                      ₹{invoices.filter((i) => i.status === 'PAID').reduce((s, i) => s + Number(i.amount || 0), 0).toLocaleString('en-IN')}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)' }}>{invoices.filter((i) => i.status === 'PAID').length} settled</div>
                  </div>
                  <div className="portal-card" style={{ padding: '14px 16px', borderRadius: '12px' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--portal-text-muted)', textTransform: 'uppercase' }}>Pending / Due</div>
                    <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#D97706', marginTop: '4px' }}>
                      ₹{invoices.filter((i) => i.status !== 'PAID').reduce((s, i) => s + Number(i.amount || 0), 0).toLocaleString('en-IN')}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--portal-text-muted)' }}>{invoices.filter((i) => i.status !== 'PAID').length} awaiting payment</div>
                  </div>
                </div>

                <div className="portal-card" style={{ padding: '22px', borderRadius: '14px' }}>
                <h3 style={{ margin: '0 0 14px', fontSize: '1.1rem', fontWeight: 800 }}>
                  Your Invoices &amp; Payment History
                </h3>
                {invoices.length === 0 ? (
                  <p style={{ color: 'var(--portal-text-muted)', fontSize: '0.9rem' }}>No invoices issued yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {invoices.map((inv) => {
                      const isPaid = inv.status === 'PAID';
                      return (
                        <div key={inv.id} style={{ padding: '14px 16px', borderRadius: '12px', border: '1px solid #E2ECEF', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <strong style={{ color: '#0B5D6B' }}>#{inv.invoiceRef}</strong>
                              <strong>{inv.description}</strong>
                              <span style={{ padding: '2px 9px', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 700, background: isPaid ? '#ECFDF5' : '#FFF1F2', color: isPaid ? '#059669' : '#E11D48' }}>
                                {inv.status}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--portal-text-muted)', marginTop: '4px' }}>
                              Amount: <strong>{inv.currency} {Number(inv.amount).toLocaleString('en-IN')}</strong>
                              {inv.transactionRef ? ` • Ref: ${inv.transactionRef}` : ''}
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                            {!isPaid && inv.status !== 'PAYMENT_SUBMITTED' && (
                              <>
                                <Link
                                  href={`/checkout?invoiceRef=${encodeURIComponent(inv.invoiceRef)}`}
                                  style={{ padding: '8px 13px', borderRadius: '8px', background: inv.status === 'FAILED' ? '#E11D48' : '#059669', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', textDecoration: 'none' }}
                                >
                                  {inv.status === 'FAILED' ? 'Retry Payment' : 'Pay Online'}
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => setPayingInvoice(inv)}
                                  style={{ padding: '8px 13px', borderRadius: '8px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}
                                >
                                  Submit Payment Ref
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => openPrintableInvoice(inv)}
                              style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #E2ECEF', background: '#F4FAFB', color: '#0B5D6B', fontWeight: 700, fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}
                            >
                              <Printer size={14} /> Download Invoice
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {payingInvoice && (
                  <form onSubmit={handleSubmitPaymentProof} style={{ marginTop: '18px', padding: '16px', borderRadius: '12px', background: '#F4FAFB', border: '1px solid #45C4D6', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', alignItems: 'end' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px' }}>Payment Method</label>
                      <input type="text" value={payRail} onChange={(e) => setPayRail(e.target.value)} style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px' }}>UTR / Transaction ID</label>
                      <input type="text" value={payTxnRef} onChange={(e) => setPayTxnRef(e.target.value)} placeholder="Enter UTR or Ref No." required style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                    </div>
                    <button type="submit" disabled={payLoading} style={{ padding: '10px', borderRadius: '8px', border: 'none', background: '#059669', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>
                      {payLoading ? 'Submitting...' : 'Confirm Payment'}
                    </button>
                  </form>
                )}

                {transactions.length > 0 && (
                  <div style={{ marginTop: '24px', paddingTop: '18px', borderTop: '1px solid #E2ECEF' }}>
                    <h4 style={{ margin: '0 0 12px', fontSize: '1rem', fontWeight: 800 }}>Online Checkout Transactions</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {transactions.map((tx: any) => (
                        <div key={tx.id} style={{ padding: '12px 14px', borderRadius: '10px', border: '1px solid #E2ECEF', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                          <div>
                            <strong style={{ color: '#0B5D6B' }}>{tx.txnRef}</strong> • <strong>{tx.serviceName}</strong>
                            <div style={{ fontSize: '0.76rem', color: 'var(--portal-text-muted)' }}>
                              Gateway: {tx.gateway} • Invoice #{tx.invoiceRef} {tx.couponCode ? `• Coupon: ${tx.couponCode}` : ''}
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ padding: '2px 8px', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 800, background: tx.status === 'SUCCESS' ? '#ECFDF5' : tx.status === 'FAILED' ? '#FFF1F2' : '#FEF3C7', color: tx.status === 'SUCCESS' ? '#059669' : tx.status === 'FAILED' ? '#E11D48' : '#D97706' }}>
                              {tx.status}
                            </span>
                            <span style={{ fontWeight: 800, color: tx.status === 'FAILED' ? '#E11D48' : '#059669' }}>
                              {tx.currency} {Number(tx.finalAmount).toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              </div>
            )}

            {/* 4. LIVE SUPPORT CHAT */}
            {activeTab === 'support' && <LiveSupportDesk mode="client" />}

            {/* 5. SERVICE REQUESTS, QUOTES & MEETINGS */}
            {activeTab === 'quotes' && (() => {
              const selectedSvc = DEFAULT_SERVICE_PRICING[requestServiceSlug] || DEFAULT_SERVICE_PRICING['web-saas-development'];
              const svcCaps = getServiceCapabilities(selectedSvc);
              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  {/* Request New Service with Complete Details */}
                  <div className="portal-card" style={{ padding: '22px', borderRadius: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800 }}>Request a New Service — Complete Scope &amp; Deliverables</h3>
                        <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--portal-text-muted)' }}>
                          Select any service below to see everything you will get and everything you can do with it before requesting or ordering.
                        </p>
                      </div>
                      <span style={{ padding: '4px 10px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.74rem', fontWeight: 800 }}>
                        {selectedSvc.deliveryTimeline}
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '6px' }}>Choose Service</label>
                        <select
                          value={requestServiceSlug}
                          onChange={(e) => setRequestServiceSlug(e.target.value)}
                          style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontWeight: 700, marginBottom: '12px' }}
                        >
                          {Object.values(DEFAULT_SERVICE_PRICING).map((s) => (
                            <option key={s.serviceSlug} value={s.serviceSlug}>
                              {s.serviceName} (₹{s.startingPriceInr.toLocaleString('en-IN')} / ${s.startingPriceUsd})
                            </option>
                          ))}
                        </select>
                        <div style={{ padding: '14px', borderRadius: '12px', background: '#F4FAFB', border: '1px solid #D5E9EE', fontSize: '0.84rem', color: '#334155', lineHeight: 1.55 }}>
                          <strong style={{ color: '#0B5D6B', display: 'block', marginBottom: '4px' }}>{selectedSvc.serviceName}</strong>
                          {selectedSvc.priceNote}
                          <div style={{ marginTop: '8px', fontWeight: 800, color: '#0F172A' }}>
                            Starting Price: ₹{selectedSvc.startingPriceInr.toLocaleString('en-IN')} INR (${selectedSvc.startingPriceUsd} USD) • {selectedSvc.billingModel}
                          </div>
                        </div>
                      </div>

                      <div style={{ padding: '14px', borderRadius: '12px', border: '1px solid #E2ECEF', background: '#FFFFFF' }}>
                        <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#0B5D6B', textTransform: 'uppercase', marginBottom: '8px' }}>
                          What You Will Get (Deliverables)
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '12px' }}>
                          {svcCaps.whatYouGet.map((g) => (
                            <div key={g} style={{ fontSize: '0.8rem', color: '#0F172A', display: 'flex', alignItems: 'start', gap: '6px' }}>
                              <CheckCircle2 size={14} color="#059669" style={{ marginTop: '2px', flexShrink: 0 }} />
                              <span>{g}</span>
                            </div>
                          ))}
                        </div>
                        <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase', marginBottom: '8px' }}>
                          What You Can Do (Capabilities)
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          {svcCaps.whatYouCanDo.map((c) => (
                            <div key={c} style={{ fontSize: '0.8rem', color: '#334155', display: 'flex', alignItems: 'start', gap: '6px' }}>
                              <CheckCircle2 size={14} color="#0B5D6B" style={{ marginTop: '2px', flexShrink: 0 }} />
                              <span>{c}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <form onSubmit={handleRequestService} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                      <input
                        type="text"
                        value={requestNotes}
                        onChange={(e) => setRequestNotes(e.target.value)}
                        placeholder="Optional: Describe your custom requirements or timeline..."
                        style={{ flex: 1, minWidth: '240px', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1' }}
                      />
                      <button
                        type="submit"
                        disabled={requestSubmitting}
                        style={{ padding: '10px 18px', borderRadius: '10px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}
                      >
                        {requestSubmitting ? 'Submitting...' : 'Submit Service Request'}
                      </button>
                      <Link
                        href={`/checkout?service=${encodeURIComponent(requestServiceSlug)}`}
                        style={{ padding: '10px 18px', borderRadius: '10px', background: '#059669', color: '#FFFFFF', fontWeight: 700, textDecoration: 'none' }}
                      >
                        Order &amp; Pay Now →
                      </Link>
                    </form>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
                    <div className="portal-card" style={{ padding: '20px', borderRadius: '14px' }}>
                      <h3 style={{ margin: '0 0 12px', fontSize: '1.05rem', fontWeight: 800 }}>My Service &amp; Quote Requests</h3>
                      {quotes.length === 0 ? (
                        <p style={{ fontSize: '0.88rem', color: 'var(--portal-text-muted)' }}>No quote requests found.</p>
                      ) : (
                        quotes.map((q) => {
                          const matchedSvc = Object.values(DEFAULT_SERVICE_PRICING).find(
                            (s) => s.serviceName.toLowerCase() === String(q.serviceCategory || '').toLowerCase() || s.serviceSlug === q.serviceCategory
                          );
                          const qCaps = matchedSvc ? getServiceCapabilities(matchedSvc) : null;
                          return (
                            <div key={q.id} style={{ padding: '12px 0', borderBottom: '1px solid #E2ECEF' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <strong style={{ color: '#0B5D6B' }}>#{q.quoteRef}</strong>
                                <span style={{ fontSize: '0.72rem', fontWeight: 700 }}>{q.status}</span>
                              </div>
                              <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{q.serviceCategory}</div>
                              <div style={{ fontSize: '0.76rem', color: 'var(--portal-text-muted)' }}>{q.budgetRange} ({q.currency})</div>
                              {qCaps && (
                                <div style={{ marginTop: '6px', fontSize: '0.75rem', color: '#475569' }}>
                                  <div><strong>Includes:</strong> {qCaps.whatYouGet.slice(0, 2).join(' • ')}</div>
                                  <div><strong>Capabilities:</strong> {qCaps.whatYouCanDo[0]}</div>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>

                <div className="portal-card" style={{ padding: '20px', borderRadius: '14px' }}>
                  <h3 style={{ margin: '0 0 12px', fontSize: '1.05rem', fontWeight: 800 }}>Scheduled Meetings</h3>
                  {appointments.length === 0 ? (
                    <p style={{ fontSize: '0.88rem', color: 'var(--portal-text-muted)' }}>No scheduled meetings yet.</p>
                  ) : (
                    appointments.map((a) => (
                      <div key={a.id} style={{ padding: '12px 0', borderBottom: '1px solid #E2ECEF' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <strong>{a.serviceInterest}</strong>
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#059669' }}>{a.status}</span>
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--portal-text-muted)', marginTop: '3px' }}>
                          {a.scheduledDate} • {a.clientTimeSlot}
                        </div>
                        {a.meetingLink && (
                          <button
                            type="button"
                            onClick={() => setActiveMeeting({ title: a.serviceInterest, link: a.meetingLink! })}
                            style={{
                              marginTop: '6px',
                              padding: '6px 12px',
                              borderRadius: '8px',
                              border: 'none',
                              background: '#0B5D6B',
                              color: '#FFFFFF',
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                            }}
                          >
                            Join Meeting Inside Panel →
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
                </div>
              );
            })()}

            {/* 6. MY PROFILE & CHANGE PASSWORD */}
            {activeTab === 'profile' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '18px' }}>
                <ClientBillingProfilePanel onSaved={(msg) => showNotice('ok', msg)} />

                <form onSubmit={handleChangePassword} className="portal-card" style={{ padding: '22px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Lock size={18} style={{ color: '#0B5D6B' }} />
                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Change Password</h3>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '5px' }}>Current Password</label>
                    <input type="password" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} required style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '5px' }}>New Password</label>
                    <input type="password" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} required placeholder="Minimum 6 characters" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '5px' }}>Confirm New Password</label>
                    <input type="password" value={pwForm.confirmPassword} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} required style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                  </div>
                  <button type="submit" style={{ padding: '11px', borderRadius: '10px', border: 'none', background: '#059669', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>
                    Update Password
                  </button>
                </form>

                <div className="portal-card" style={{ padding: '22px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <CheckCircle2 size={18} style={{ color: '#059669' }} />
                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Instant Alerts &amp; Confirmations</h3>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--portal-text-muted)', lineHeight: 1.55 }}>
                    Every quote, strategy call booking, milestone update, and invoice receipt is automatically sent to your email from <strong>sapcod.com@gmail.com</strong> and synced live in your Client Portal.
                  </p>
                  <div style={{ display: 'grid', gap: '8px', fontSize: '0.8rem' }}>
                    <div style={{ padding: '10px 12px', borderRadius: '10px', background: 'var(--portal-bg, #F8FAFC)', border: '1px solid var(--portal-border, #E2ECEF)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>Official Sender Email</span>
                      <strong style={{ color: '#0B5D6B' }}>sapcod.com@gmail.com</strong>
                    </div>
                    <div style={{ padding: '10px 12px', borderRadius: '10px', background: 'var(--portal-bg, #F8FAFC)', border: '1px solid var(--portal-border, #E2ECEF)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>Client Email Alerts</span>
                      <span style={{ padding: '2px 8px', borderRadius: '999px', background: '#ECFDF5', color: '#059669', fontWeight: 800, fontSize: '0.72rem' }}>Active</span>
                    </div>
                    <div style={{ padding: '10px 12px', borderRadius: '10px', background: 'var(--portal-bg, #F8FAFC)', border: '1px solid var(--portal-border, #E2ECEF)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>Admin Telegram &amp; Email Sync</span>
                      <span style={{ padding: '2px 8px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B', fontWeight: 800, fontSize: '0.72rem' }}>Instant</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
        <PortalPoweredByFooter />
      </main>
      <InPanelMeetingModal
        isOpen={Boolean(activeMeeting)}
        onClose={() => setActiveMeeting(null)}
        title={activeMeeting?.title || 'SapCod Live Meeting'}
        meetingLink={activeMeeting?.link || ''}
        participantName={user?.fullName || 'SapCod Client'}
      />
    </div>
  );
}
