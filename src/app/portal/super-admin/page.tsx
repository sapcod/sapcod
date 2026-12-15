'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Briefcase,
  Building2,
  CalendarCheck,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Moon,
  Plug,
  Sun,
  Tag,
  Tags,
  Users,
} from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';
import { DEFAULT_SERVICE_PRICING, ServicePriceItem } from '@/lib/pricing-data';
import { PortalBarChart, PortalPieChart } from '@/components/portal/PortalCharts';
import AdminCrmWorkspace from '@/components/portal/AdminCrmWorkspace';
import ManualInvoiceBuilder from '@/components/portal/ManualInvoiceBuilder';
import LiveSupportDesk from '@/components/portal/LiveSupportDesk';
import WhatsAppManager from '@/components/portal/WhatsAppManager';
import ClientLogosManager from '@/components/portal/ClientLogosManager';
import PromoBannerManager from '@/components/portal/PromoBannerManager';
import TeamBuilderManager from '@/components/portal/TeamBuilderManager';
import CouponsManager from '@/components/portal/CouponsManager';
import IntegrationsManager from '@/components/portal/IntegrationsManager';
import AdminClientsManager from '@/components/portal/AdminClientsManager';
import PressLogosManager from '@/components/portal/PressLogosManager';

type AdminTab =
  | 'dashboard'
  | 'clients'
  | 'inquiries'
  | 'crm-work'
  | 'invoices'
  | 'transactions'
  | 'meetings'
  | 'support'
  | 'whatsapp'
  | 'promo-banner'
  | 'coupons'
  | 'logos'
  | 'press-logos'
  | 'team'
  | 'integrations'
  | 'newsletter'
  | 'pricing';

export default function SuperAdminPortalPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [user, setUser] = useState<{ id: string; fullName: string; email: string; role: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const [quotes, setQuotes] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [inquiryEdits, setInquiryEdits] = useState<Record<string, { status: string; adminNotes: string }>>({});

  // Service Pricing editor
  const [pricingList, setPricingList] = useState<ServicePriceItem[]>(Object.values(DEFAULT_SERVICE_PRICING));
  const [selectedSlug, setSelectedSlug] = useState('web-saas-development');
  const [editPricing, setEditPricing] = useState({
    serviceName: '',
    startingPriceInr: 0,
    startingPriceUsd: 0,
    deliveryTimeline: '',
  });
  const [notice, setNotice] = useState('');

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  const loadAllData = async () => {
    const [qRes, pRes, iRes, aRes, tRes, uRes, prRes, txRes, nlRes, inqRes] = await Promise.all([
      fetchJsonSafe<{ quotations?: any[] }>('/api/quote'),
      fetchJsonSafe<{ projects?: any[] }>('/api/portal/projects'),
      fetchJsonSafe<{ invoices?: any[] }>('/api/portal/invoices'),
      fetchJsonSafe<{ appointments?: any[] }>('/api/appointment'),
      fetchJsonSafe<{ tickets?: any[] }>('/api/portal/tickets'),
      fetchJsonSafe<{ users?: any[] }>('/api/portal/users'),
      fetchJsonSafe<{ pricingList?: ServicePriceItem[] }>('/api/pricing'),
      fetchJsonSafe<{ transactions?: any[] }>('/api/transactions'),
      fetchJsonSafe<{ subscribers?: any[] }>('/api/newsletter'),
      fetchJsonSafe<{ inquiries?: any[] }>('/api/contact'),
    ]);

    if (qRes.ok && qRes.data?.quotations) setQuotes(qRes.data.quotations);
    if (pRes.ok && pRes.data?.projects) setProjects(pRes.data.projects);
    if (iRes.ok && iRes.data?.invoices) setInvoices(iRes.data.invoices);
    if (aRes.ok && aRes.data?.appointments) setAppointments(aRes.data.appointments);
    if (tRes.ok && tRes.data?.tickets) setTickets(tRes.data.tickets);
    if (txRes.ok && txRes.data?.transactions) setTransactions(txRes.data.transactions);
    if (nlRes.ok && nlRes.data?.subscribers) setSubscribers(nlRes.data.subscribers);
    if (inqRes.ok && inqRes.data?.inquiries) setInquiries(inqRes.data.inquiries);
    if (uRes.ok && uRes.data?.users) {
      setClients(uRes.data.users.filter((u: any) => u.role === 'CLIENT'));
    }
    if (prRes.ok && prRes.data?.pricingList) {
      setPricingList(prRes.data.pricingList);
      const first = prRes.data.pricingList[0];
      if (first) {
        setSelectedSlug(first.serviceSlug);
        setEditPricing({
          serviceName: first.serviceName,
          startingPriceInr: first.startingPriceInr,
          startingPriceUsd: first.startingPriceUsd,
          deliveryTimeline: first.deliveryTimeline,
        });
      }
    }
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
        if (!data.authenticated || (data.user.role !== 'SUPER_ADMIN' && data.user.role !== 'MANAGER')) {
          router.push('/portal/login');
        } else {
          setUser(data.user);
          loadAllData();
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

  const updateAppointmentStatus = async (id: string, status: string) => {
    const res = await fetchJsonSafe('/api/appointment', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      flash(`Meeting updated to ${status}.`);
      loadAllData();
    }
  };

  const saveServicePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetchJsonSafe<{ success?: boolean }>('/api/pricing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        serviceSlug: selectedSlug,
        ...editPricing,
      }),
    });
    if (res.ok && res.data?.success) {
      flash('Service pricing updated on website!');
      loadAllData();
    }
  };

  const paidCount = invoices.filter((i) => i.status === 'PAID').length;
  const pendingCount = invoices.filter((i) => i.status !== 'PAID').length;
  const openTickets = tickets.filter((t) => t.status !== 'RESOLVED' && t.status !== 'CLOSED').length;
  const activeMeetings = appointments.filter((a) => a.status === 'BOOKED').length;

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={17} /> },
    { id: 'clients', label: 'Clients 360°', icon: <Users size={17} /> },
    { id: 'inquiries', label: `Contact Inquiries (${inquiries.length})`, icon: <MessageSquare size={17} /> },
    { id: 'crm-work', label: 'CRM & Projects', icon: <Briefcase size={17} /> },
    { id: 'invoices', label: 'Invoices', icon: <FileText size={17} /> },
    { id: 'transactions', label: 'Transactions', icon: <CreditCard size={17} /> },
    { id: 'meetings', label: 'Booked Meetings', icon: <CalendarCheck size={17} /> },
    { id: 'support', label: 'Live Support Chat', icon: <MessageSquare size={17} /> },
    { id: 'whatsapp', label: 'WhatsApp Numbers', icon: <MessageCircle size={17} /> },
    { id: 'promo-banner', label: 'Promo Banner', icon: <Megaphone size={17} /> },
    { id: 'coupons', label: 'Coupons', icon: <Tag size={17} /> },
    { id: 'logos', label: 'Client Logos', icon: <Building2 size={17} /> },
    { id: 'press-logos', label: 'Footer Logos (ON/OFF)', icon: <Building2 size={17} /> },
    { id: 'team', label: 'Team', icon: <Users size={17} /> },
    { id: 'integrations', label: 'Integrations', icon: <Plug size={17} /> },
    { id: 'newsletter', label: 'Stay Ahead Subscribers', icon: <Megaphone size={17} /> },
    { id: 'pricing', label: 'Service Pricing', icon: <Tags size={17} /> },
  ];

  return (
    <div className="portal-root" style={{ minHeight: '100vh', display: 'flex', background: 'var(--portal-bg)' }}>
      {/* Clean Sidebar */}
      <aside
        className="portal-sidebar"
        style={{ padding: '22px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
      >
        <div>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '26px', textDecoration: 'none' }}>
            <img src="/assets/sapcod_logo.png" alt="SapCod Innovation Lab" style={{ height: '34px', width: 'auto' }} />
            <span style={{ fontSize: '0.68rem', fontWeight: 800, padding: '3px 8px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B' }}>
              ADMIN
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
      <main style={{ flex: 1, padding: '26px 28px', maxWidth: '1260px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '22px' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800 }}>
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--portal-text-muted)' }}>
              Welcome, <strong>{user?.fullName || 'Sanjeev Kumar'}</strong> • Manage SapCod Innovation Lab from one place.
            </p>
          </div>
          <Link
            href="/"
            style={{
              padding: '9px 16px',
              borderRadius: '10px',
              border: '1px solid #E2ECEF',
              background: '#FFFFFF',
              color: '#0B5D6B',
              fontWeight: 700,
              fontSize: '0.84rem',
              textDecoration: 'none',
            }}
          >
            View Live Website ↗
          </Link>
        </div>

        {notice && (
          <div style={{ padding: '10px 14px', borderRadius: '10px', background: '#ECFDF5', color: '#059669', fontWeight: 700, fontSize: '0.85rem', marginBottom: '16px' }}>
            {notice}
          </div>
        )}

        {loading ? (
          <div className="portal-card" style={{ padding: '40px', textAlign: 'center', borderRadius: '14px' }}>
            Loading Admin Workspace...
          </div>
        ) : (
          <>
            {/* 1. DASHBOARD WITH PIE CHART & BAR GRAPH */}
            {activeTab === 'dashboard' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
                  <div className="portal-card" style={{ padding: '18px', borderRadius: '14px' }}>
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--portal-text-muted)' }}>QUOTE INQUIRIES</div>
                    <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0B5D6B', margin: '4px 0' }}>{quotes.length}</div>
                    <div style={{ fontSize: '0.76rem', color: '#059669', fontWeight: 600 }}>Auto-creates client portal</div>
                  </div>
                  <div className="portal-card" style={{ padding: '18px', borderRadius: '14px' }}>
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--portal-text-muted)' }}>ACTIVE PROJECTS</div>
                    <div style={{ fontSize: '1.85rem', fontWeight: 800, margin: '4px 0' }}>{projects.length}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--portal-text-muted)' }}>Synced live to clients</div>
                  </div>
                  <div className="portal-card" style={{ padding: '18px', borderRadius: '14px' }}>
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--portal-text-muted)' }}>BOOKED MEETINGS</div>
                    <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0B5D6B', margin: '4px 0' }}>{activeMeetings}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--portal-text-muted)' }}>{appointments.length} total scheduled</div>
                  </div>
                  <div className="portal-card" style={{ padding: '18px', borderRadius: '14px' }}>
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--portal-text-muted)' }}>OPEN SUPPORT CHATS</div>
                    <div style={{ fontSize: '1.85rem', fontWeight: 800, color: openTickets > 0 ? '#E11D48' : '#059669', margin: '4px 0' }}>{openTickets}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--portal-text-muted)' }}>{tickets.length} total conversations</div>
                  </div>
                </div>

                {/* Pie Chart & Bar Chart Row */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
                  <PortalPieChart
                    title="Invoices & Payment Status"
                    subtitle="Breakdown of Paid vs Pending invoices"
                    centerValue={invoices.length}
                    centerLabel="Invoices"
                    slices={[
                      { label: 'Paid / Approved', value: paidCount, color: '#059669' },
                      { label: 'Pending / Unpaid', value: pendingCount, color: '#45C4D6' },
                    ]}
                  />

                  <PortalBarChart
                    title="Platform Activity Overview"
                    subtitle="Live volume across core business workflows"
                    data={[
                      { label: 'Quotes', value: quotes.length, color: '#0B5D6B' },
                      { label: 'Projects', value: projects.length, color: '#45C4D6' },
                      { label: 'Meetings', value: appointments.length, color: '#059669' },
                      { label: 'Support', value: tickets.length, color: '#0F172A' },
                      { label: 'Invoices', value: invoices.length, color: '#0B5D6B' },
                    ]}
                  />
                </div>
              </div>
            )}

            {/* 2. CRM & WORK SYNC */}
            {activeTab === 'crm-work' && <AdminCrmWorkspace initialSection="crm" />}

            {/* 3. INVOICES WITH 3 TEMPLATES + PAYMENT HISTORY */}
            {activeTab === 'invoices' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <ManualInvoiceBuilder clients={clients} />
                <AdminCrmWorkspace initialSection="payments" />
              </div>
            )}

            {/* 4. BOOKED MEETINGS */}
            {activeTab === 'meetings' && (
              <div className="portal-card" style={{ padding: '20px', borderRadius: '14px' }}>
                <h3 style={{ margin: '0 0 14px', fontSize: '1.1rem', fontWeight: 800 }}>Booked Strategy Meetings</h3>
                {appointments.length === 0 ? (
                  <p style={{ color: 'var(--portal-text-muted)', fontSize: '0.9rem' }}>No meetings booked yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {appointments.map((a) => (
                      <div key={a.id} style={{ padding: '14px 16px', borderRadius: '12px', border: '1px solid #E2ECEF', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <strong style={{ color: '#0B5D6B' }}>#{a.appointmentRef}</strong>
                            <strong>{a.clientName}</strong>
                            <span style={{ padding: '2px 8px', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 700, background: a.status === 'COMPLETED' ? '#ECFDF5' : a.status === 'CANCELLED' ? '#FFF1F2' : '#E6F7FA', color: a.status === 'COMPLETED' ? '#059669' : a.status === 'CANCELLED' ? '#E11D48' : '#0B5D6B' }}>
                              {a.status}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--portal-text-muted)', marginTop: '3px' }}>
                            {a.serviceInterest} • {a.scheduledDate} ({a.istTimeSlot}) • {a.email}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button type="button" onClick={() => updateAppointmentStatus(a.id, 'COMPLETED')} style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', background: '#059669', color: '#FFFFFF', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}>
                            Mark Completed
                          </button>
                          <button type="button" onClick={() => updateAppointmentStatus(a.id, 'CANCELLED')} style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #FECDD3', background: '#FFF1F2', color: '#E11D48', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}>
                            Cancel
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 5. LIVE SUPPORT CHAT */}
            {activeTab === 'support' && <LiveSupportDesk mode="team" />}

            {/* 6. MULTI-WHATSAPP MANAGER */}
            {activeTab === 'whatsapp' && <WhatsAppManager />}

            {/* 7. TRANSACTIONS HISTORY */}
            {activeTab === 'transactions' && (
              <div className="portal-card" style={{ padding: '22px', borderRadius: '14px' }}>
                <h3 style={{ margin: '0 0 14px', fontSize: '1.1rem', fontWeight: 800 }}>
                  Online Checkout &amp; Transaction History
                </h3>
                {transactions.length === 0 ? (
                  <p style={{ color: 'var(--portal-text-muted)', fontSize: '0.9rem' }}>No online checkout transactions yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {transactions.map((tx: any) => (
                      <div key={tx.id} style={{ padding: '14px 16px', borderRadius: '12px', border: '1px solid #E2ECEF', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <strong style={{ color: '#0B5D6B' }}>{tx.txnRef}</strong>
                            <strong>{tx.clientName}</strong>
                            <span style={{ padding: '2px 8px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 700, background: '#ECFDF5', color: '#059669' }}>
                              {tx.status} ({tx.gateway})
                            </span>
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--portal-text-muted)', marginTop: '3px' }}>
                            {tx.serviceName} • {tx.clientEmail} • Invoice #{tx.invoiceRef}
                            {tx.couponCode ? ` • Coupon: ${tx.couponCode}` : ''}
                          </div>
                        </div>
                        <div style={{ fontWeight: 800, color: '#059669', fontSize: '1rem' }}>
                          {tx.currency} {Number(tx.finalAmount).toLocaleString('en-IN')}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 8. PROMOTIONAL BANNER */}
            {activeTab === 'promo-banner' && <PromoBannerManager />}

            {/* 9. COUPONS */}
            {activeTab === 'coupons' && <CouponsManager />}

            {/* 10. TEAM BUILDER */}
            {activeTab === 'clients' && <AdminClientsManager onRefreshParent={loadAllData} />}

            {activeTab === 'inquiries' && (
              <div className="portal-card" style={{ padding: '22px', borderRadius: '14px' }}>
                <h3 style={{ margin: '0 0 14px', fontSize: '1.1rem', fontWeight: 800 }}>
                  Website Contact &amp; &ldquo;Send Us a Message&rdquo; Inquiries ({inquiries.length})
                </h3>
                {inquiries.length === 0 ? (
                  <p style={{ color: 'var(--portal-text-muted)', fontSize: '0.9rem' }}>No contact inquiries yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {inquiries.map((inq: any) => {
                      const draft = inquiryEdits[inq.id] || {
                        status: inq.status || 'NEW',
                        adminNotes: inq.adminNotes || '',
                      };
                      return (
                        <div key={inq.id} style={{ padding: '14px 16px', borderRadius: '12px', border: '1px solid #E2ECEF', background: '#F8FAFC' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', flexWrap: 'wrap', gap: '10px', marginBottom: '8px' }}>
                            <div>
                              <strong style={{ fontSize: '0.96rem', color: '#0F172A' }}>{inq.name}</strong>{' '}
                              <span style={{ fontSize: '0.76rem', color: '#0B5D6B', fontWeight: 700 }}>• {inq.subject || inq.serviceType || 'General Inquiry'}</span>
                              <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '2px' }}>
                                {inq.email} {inq.phone ? `• ${inq.phone}` : ''} • {new Date(inq.createdAt).toLocaleString()}
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <a href={`mailto:${inq.email}`} style={{ padding: '5px 10px', borderRadius: '7px', background: '#FFFFFF', border: '1px solid #CBD5E1', color: '#0B5D6B', fontWeight: 700, fontSize: '0.75rem', textDecoration: 'none' }}>
                                Email
                              </a>
                              {inq.phone && (
                                <a href={`https://wa.me/${String(inq.phone).replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" style={{ padding: '5px 10px', borderRadius: '7px', background: '#ECFDF5', color: '#059669', fontWeight: 700, fontSize: '0.75rem', textDecoration: 'none' }}>
                                  WhatsApp
                                </a>
                              )}
                            </div>
                          </div>

                          <p style={{ margin: '0 0 10px', fontSize: '0.85rem', color: '#334155', background: '#FFFFFF', padding: '10px 12px', borderRadius: '8px', border: '1px solid #E2ECEF', lineHeight: 1.5 }}>
                            {inq.message}
                          </p>

                          <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr auto', gap: '8px', alignItems: 'center' }}>
                            <select
                              value={draft.status}
                              onChange={(e) => setInquiryEdits({ ...inquiryEdits, [inq.id]: { ...draft, status: e.target.value } })}
                              style={{ padding: '7px 9px', borderRadius: '8px', border: '1px solid #CBD5E1', fontWeight: 700, fontSize: '0.78rem' }}
                            >
                              {['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL_SENT', 'CONVERTED', 'REJECTED'].map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                            <input
                              type="text"
                              value={draft.adminNotes}
                              onChange={(e) => setInquiryEdits({ ...inquiryEdits, [inq.id]: { ...draft, adminNotes: e.target.value } })}
                              placeholder="Add admin follow-up notes..."
                              style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await fetchJsonSafe<{ success?: boolean }>('/api/contact', {
                                  method: 'PATCH',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({
                                    inquiryId: inq.id,
                                    status: draft.status,
                                    adminNotes: draft.adminNotes,
                                  }),
                                });
                                if (res.ok && res.data?.success) {
                                  flash(`Updated inquiry from ${inq.name}!`);
                                  loadAllData();
                                }
                              }}
                              style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'team' && <TeamBuilderManager />}

            {/* 11. INTEGRATIONS */}
            {activeTab === 'integrations' && <IntegrationsManager />}

            {/* 11b. STAY AHEAD NEWSLETTER SUBSCRIBERS */}
            {activeTab === 'newsletter' && (
              <div className="portal-card" style={{ padding: '22px', borderRadius: '14px' }}>
                <h3 style={{ margin: '0 0 14px', fontSize: '1.1rem', fontWeight: 800 }}>
                  Stay Ahead with SapCod — Newsletter Subscribers ({subscribers.length})
                </h3>
                {subscribers.length === 0 ? (
                  <p style={{ color: 'var(--portal-text-muted)', fontSize: '0.9rem' }}>No newsletter subscribers yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {subscribers.map((s: any) => (
                      <div key={s.id} style={{ padding: '12px 14px', borderRadius: '10px', border: '1px solid #E2ECEF', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                        <div>
                          <strong style={{ color: '#0F172A' }}>{s.email}</strong>
                          <div style={{ fontSize: '0.74rem', color: '#475569' }}>
                            Source: {s.source || 'footer'} • Joined: {new Date(s.createdAt).toLocaleString()}
                          </div>
                        </div>
                        <span style={{ padding: '2px 9px', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 700, background: '#ECFDF5', color: '#059669' }}>
                          Active
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 12. CLIENT LOGOS */}
            {activeTab === 'logos' && <ClientLogosManager />}

            {/* 12b. FOOTER PRESS LOGOS (ON/OFF & MANAGE) */}
            {activeTab === 'press-logos' && <PressLogosManager />}

            {/* 8. SERVICE PRICING */}
            {activeTab === 'pricing' && (
              <div className="portal-card" style={{ padding: '22px', borderRadius: '14px' }}>
                <h3 style={{ margin: '0 0 14px', fontSize: '1.1rem', fontWeight: 800 }}>Update Service Rates</h3>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
                  {pricingList.map((p) => (
                    <button
                      key={p.serviceSlug}
                      type="button"
                      onClick={() => {
                        setSelectedSlug(p.serviceSlug);
                        setEditPricing({
                          serviceName: p.serviceName,
                          startingPriceInr: p.startingPriceInr,
                          startingPriceUsd: p.startingPriceUsd,
                          deliveryTimeline: p.deliveryTimeline,
                        });
                      }}
                      style={{
                        padding: '8px 12px',
                        borderRadius: '9px',
                        border: selectedSlug === p.serviceSlug ? '1.5px solid #45C4D6' : '1px solid #E2ECEF',
                        background: selectedSlug === p.serviceSlug ? '#E6F7FA' : '#FFFFFF',
                        color: selectedSlug === p.serviceSlug ? '#0B5D6B' : '#475569',
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                      }}
                    >
                      {p.serviceName}
                    </button>
                  ))}
                </div>

                <form onSubmit={saveServicePricing} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', alignItems: 'end' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px' }}>Service Name</label>
                    <input type="text" value={editPricing.serviceName} onChange={(e) => setEditPricing({ ...editPricing, serviceName: e.target.value })} style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px' }}>Starting Price (INR)</label>
                    <input type="number" value={editPricing.startingPriceInr} onChange={(e) => setEditPricing({ ...editPricing, startingPriceInr: Number(e.target.value) })} style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px' }}>Starting Price (USD)</label>
                    <input type="number" value={editPricing.startingPriceUsd} onChange={(e) => setEditPricing({ ...editPricing, startingPriceUsd: Number(e.target.value) })} style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px' }}>Delivery Timeline</label>
                    <input type="text" value={editPricing.deliveryTimeline} onChange={(e) => setEditPricing({ ...editPricing, deliveryTimeline: e.target.value })} style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
                  </div>
                  <button type="submit" style={{ padding: '10px 16px', borderRadius: '8px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>
                    Save Pricing
                  </button>
                </form>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
