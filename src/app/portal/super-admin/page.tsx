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
  PanelLeftClose,
  PanelLeftOpen,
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
import NewsletterCampaignManager from '@/components/portal/NewsletterCampaignManager';
import AdminPartnersManager from '@/components/portal/AdminPartnersManager';
import PortalPageHeader from '@/components/portal/PortalPageHeader';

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
  | 'partners'
  | 'integrations'
  | 'newsletter'
  | 'pricing';

export default function SuperAdminPortalPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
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
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
    { id: 'crm-work', label: 'CRM & Projects', icon: <Briefcase size={16} /> },
    { id: 'clients', label: 'Clients 360°', icon: <Users size={16} /> },
    { id: 'inquiries', label: `Contact Inquiries (${inquiries.length})`, icon: <MessageSquare size={16} /> },
    { id: 'invoices', label: 'Invoices', icon: <FileText size={16} /> },
    { id: 'transactions', label: 'Transactions', icon: <CreditCard size={16} /> },
    { id: 'meetings', label: 'Booked Meetings', icon: <CalendarCheck size={16} /> },
    { id: 'support', label: 'Live Support Chat', icon: <MessageSquare size={16} /> },
    { id: 'partners', label: 'Partners & Affiliates', icon: <Users size={16} /> },
    { id: 'promo-banner', label: 'Promo Banner', icon: <Megaphone size={16} /> },
    { id: 'coupons', label: 'Coupons', icon: <Tag size={16} /> },
    { id: 'newsletter', label: 'Stay Ahead Subscribers', icon: <Megaphone size={16} /> },
    { id: 'team', label: 'Team', icon: <Users size={16} /> },
    { id: 'whatsapp', label: 'WhatsApp Numbers', icon: <MessageCircle size={16} /> },
    { id: 'pricing', label: 'Service Pricing', icon: <Tags size={16} /> },
    { id: 'logos', label: 'Client Logos', icon: <Building2 size={16} /> },
    { id: 'press-logos', label: 'Footer Logos (ON/OFF)', icon: <Building2 size={16} /> },
    { id: 'integrations', label: 'Integrations', icon: <Plug size={16} /> },
  ];

  return (
    <div className="portal-root" style={{ minHeight: '100vh', display: 'flex', alignItems: 'stretch', background: 'var(--portal-bg)' }}>
      {/* Clean Collapsible Sidebar */}
      <aside
        className="portal-sidebar"
        style={{
          width: sidebarCollapsed ? '68px' : '226px',
          minWidth: sidebarCollapsed ? '68px' : '226px',
          padding: sidebarCollapsed ? '16px 8px' : '16px 12px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          transition: 'width 0.2s ease, min-width 0.2s ease',
          flexShrink: 0,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: sidebarCollapsed ? 'center' : 'space-between', gap: '8px', marginBottom: '16px' }}>
            {!sidebarCollapsed && (
              <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}>
                <img src="/assets/sapcod_logo.png" alt="SapCod Innovation Lab" style={{ height: '28px', width: 'auto' }} />
                <span style={{ fontSize: '0.62rem', fontWeight: 800, padding: '2px 7px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B' }}>
                  ADMIN
                </span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar (Icons Only)'}
              style={{
                padding: '6px',
                borderRadius: '8px',
                border: '1px solid var(--portal-border)',
                background: 'var(--portal-bg)',
                color: 'var(--portal-text-main)',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            </button>
          </div>

          <nav style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  onClick={() => setActiveTab(item.id)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                    gap: '9px',
                    padding: sidebarCollapsed ? '9px 0' : '8px 10px',
                    borderRadius: '9px',
                    border: active ? '1.5px solid #45C4D6' : '1px solid transparent',
                    background: active ? '#E6F7FA' : 'transparent',
                    color: active ? '#0B5D6B' : 'var(--portal-text-muted)',
                    fontWeight: active ? 700 : 600,
                    fontSize: '0.78rem',
                    cursor: 'pointer',
                    textAlign: 'left',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                  }}
                >
                  <span style={{ flexShrink: 0, display: 'inline-flex' }}>{item.icon}</span>
                  {!sidebarCollapsed && <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingTop: '12px', borderTop: '1px solid var(--portal-border)' }}>
          <button
            type="button"
            title={theme === 'light' ? 'Dark Mode' : 'Light Mode'}
            onClick={toggleTheme}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
              gap: '8px',
              padding: sidebarCollapsed ? '9px 0' : '8px 10px',
              borderRadius: '9px',
              border: '1px solid var(--portal-border)',
              background: 'transparent',
              color: 'var(--portal-text-main)',
              fontWeight: 600,
              fontSize: '0.78rem',
              cursor: 'pointer',
            }}
          >
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            {!sidebarCollapsed && <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>}
          </button>

          <button
            type="button"
            title="Sign Out"
            onClick={handleLogout}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
              gap: '8px',
              padding: sidebarCollapsed ? '9px 0' : '8px 10px',
              borderRadius: '9px',
              border: '1px solid #FECDD3',
              background: '#FFF1F2',
              color: '#E11D48',
              fontWeight: 700,
              fontSize: '0.78rem',
              cursor: 'pointer',
            }}
          >
            <LogOut size={15} />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content — Full Width & Zero Vertical Jump */}
      <main style={{ flex: 1, minWidth: 0, width: '100%', padding: '24px 28px', alignSelf: 'stretch', minHeight: '100vh', boxSizing: 'border-box' }}>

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
            {activeTab !== 'dashboard' && (() => {
              const paidInvs = invoices.filter((i) => i.status === 'PAID').length;
              const pendingInvs = invoices.length - paidInvs;
              const tabMetaMap: Record<Exclude<AdminTab, 'dashboard'>, { badge: string; title: string; description: string; tips: string[]; stats: Array<{ label: string; value: string | number; subtext?: string; accent?: string }> }> = {
                'crm-work': {
                  badge: 'CRM • LEADS & PROJECTS',
                  title: 'CRM Pipeline, Quotes & Live Project Sync',
                  description: 'Manage incoming quote requests, convert leads into active projects, assign milestones, and sync live progress directly to each client portal.',
                  tips: ['Quotes auto-create Client Portal logins', 'Milestones reflect live for clients', 'Assign team leads per project'],
                  stats: [
                    { label: 'Total Quotes', value: quotes.length, subtext: 'Inbound scoping requests', accent: '#0B5D6B' },
                    { label: 'Active Projects', value: projects.length, subtext: 'Live in client portals', accent: '#059669' },
                    { label: 'Total Clients', value: clients.length, subtext: 'Registered accounts', accent: '#0369A1' },
                    { label: 'Open Chats', value: openTickets, subtext: 'Client support threads', accent: openTickets > 0 ? '#E11D48' : '#059669' },
                  ],
                },
                clients: {
                  badge: 'CLIENTS 360° • ACCOUNT CONTROL',
                  title: 'Client Directory, Accounts & Payment Links',
                  description: 'View complete client profiles, update project/account details, send instant payment links, and manage portal access from one unified view.',
                  tips: ['Send direct checkout payment links', 'Update client info & sync live', 'Track quotes, invoices & chats'],
                  stats: [
                    { label: 'Registered Clients', value: clients.length, subtext: 'Active portal accounts', accent: '#0B5D6B' },
                    { label: 'Active Projects', value: projects.length, subtext: 'In delivery', accent: '#059669' },
                    { label: 'Paid Invoices', value: paidInvs, subtext: `${pendingInvs} pending`, accent: '#0369A1' },
                    { label: 'Quote Requests', value: quotes.length, subtext: 'All-time inquiries', accent: '#6D28D9' },
                  ],
                },
                inquiries: {
                  badge: 'INBOUND LEADS • WEBSITE MESSAGES',
                  title: 'Website Contact Inquiries & Quick Follow-Up',
                  description: 'Review all messages submitted from the website contact form, update follow-up status, and add internal notes for your sales team.',
                  tips: ['Update status (New / Contacted / Closed)', 'Save internal notes', 'Follow up via email or WhatsApp'],
                  stats: [
                    { label: 'Total Inquiries', value: inquiries.length, subtext: 'From website contact form', accent: '#0B5D6B' },
                    { label: 'New / Unread', value: inquiries.filter((q) => (q.status || 'NEW') === 'NEW').length, subtext: 'Needs first response', accent: '#E11D48' },
                    { label: 'In Progress', value: inquiries.filter((q) => q.status === 'IN_PROGRESS' || q.status === 'CONTACTED').length, subtext: 'Active follow-up', accent: '#B45309' },
                    { label: 'Resolved', value: inquiries.filter((q) => q.status === 'RESOLVED' || q.status === 'CLOSED').length, subtext: 'Completed inquiries', accent: '#059669' },
                  ],
                },
                invoices: {
                  badge: 'BILLING • INVOICING & GST',
                  title: 'Invoice Builder, Status Sync & PDF Receipts',
                  description: 'Create manual or milestone invoices with branded templates. Payment gateway webhooks automatically mark invoices as PAID.',
                  tips: ['3 branded invoice templates', 'Auto-syncs with Razorpay & Cashfree', 'Downloadable & printable PDFs'],
                  stats: [
                    { label: 'Total Invoices', value: invoices.length, subtext: 'Generated across all clients', accent: '#0B5D6B' },
                    { label: 'Paid Invoices', value: paidInvs, subtext: 'Verified payments', accent: '#059669' },
                    { label: 'Pending Invoices', value: pendingInvs, subtext: 'Awaiting settlement', accent: '#E11D48' },
                    { label: 'Transactions', value: transactions.length, subtext: 'Gateway records', accent: '#0369A1' },
                  ],
                },
                transactions: {
                  badge: 'PAYMENTS • GATEWAY LEDGER',
                  title: 'Live Payment Transactions & Gateway Logs',
                  description: 'Track every Razorpay and Cashfree checkout attempt, coupon discount applied, and automatic invoice reconciliation status.',
                  tips: ['Sandbox & Production ready', 'Auto-updates invoice status', 'Coupon usage tracked per order'],
                  stats: [
                    { label: 'Total Attempts', value: transactions.length, subtext: 'Checkout transactions', accent: '#0B5D6B' },
                    { label: 'Successful', value: transactions.filter((t) => t.status === 'PAID' || t.status === 'SUCCESS').length, subtext: 'Confirmed payments', accent: '#059669' },
                    { label: 'Pending / Failed', value: transactions.filter((t) => t.status !== 'PAID' && t.status !== 'SUCCESS').length, subtext: 'Incomplete attempts', accent: '#E11D48' },
                    { label: 'Total Invoices', value: invoices.length, subtext: 'Linked records', accent: '#0369A1' },
                  ],
                },
                meetings: {
                  badge: 'SCHEDULER • DISCOVERY CALLS',
                  title: 'Booked Strategy Calls & Appointments',
                  description: 'Manage scheduled 15-minute discovery and architecture calls, update confirmation status, and prepare client scopes before the meeting.',
                  tips: ['Confirm or reschedule slots', 'Review client brief before call', 'Convert calls into quotes'],
                  stats: [
                    { label: 'Total Bookings', value: appointments.length, subtext: 'All scheduled calls', accent: '#0B5D6B' },
                    { label: 'Upcoming / Active', value: activeMeetings, subtext: 'Pending or confirmed', accent: '#059669' },
                    { label: 'Completed', value: appointments.filter((a) => a.status === 'COMPLETED').length, subtext: 'Calls finished', accent: '#0369A1' },
                    { label: 'Quote Pipeline', value: quotes.length, subtext: 'Active proposals', accent: '#6D28D9' },
                  ],
                },
                support: {
                  badge: 'HELP DESK • REAL-TIME CHAT',
                  title: 'Live Client Support & Ticket Resolution',
                  description: 'Respond to client messages in real time, resolve project queries, and keep SLA response times under 2 hours.',
                  tips: ['Instant message sync with Client Portal', 'Filter open vs resolved threads', 'Keep clients updated on milestones'],
                  stats: [
                    { label: 'Total Threads', value: tickets.length, subtext: 'Support conversations', accent: '#0B5D6B' },
                    { label: 'Open / Active', value: openTickets, subtext: 'Requires team reply', accent: openTickets > 0 ? '#E11D48' : '#059669' },
                    { label: 'Resolved', value: tickets.length - openTickets, subtext: 'Closed tickets', accent: '#059669' },
                    { label: 'Active Clients', value: clients.length, subtext: 'Portal users', accent: '#0369A1' },
                  ],
                },
                partners: {
                  badge: 'PARTNERS • AFFILIATE GROWTH ENGINE',
                  title: 'Partner & Affiliate Program Control Center',
                  description: 'Monitor partner signups, customize commission rates, inspect real-time click/impression/IP/device telemetry, manage payouts, and publish banner/iframe materials.',
                  tips: ['Edit full partner profiles & commissions', 'Publish banners, HTML & iframe embeds', 'Approve or mark payouts paid'],
                  stats: [
                    { label: 'Active Quotes', value: quotes.length, subtext: 'Referral-eligible deals', accent: '#0B5D6B' },
                    { label: 'Clients', value: clients.length, subtext: 'Converted accounts', accent: '#059669' },
                    { label: 'Paid Invoices', value: paidInvs, subtext: 'Commission-ready', accent: '#0369A1' },
                    { label: 'Program URL', value: '/partner-with-us', subtext: 'Public signup page', accent: '#6D28D9' },
                  ],
                },
                'promo-banner': {
                  badge: 'MARKETING • POPUP PROMOTIONS',
                  title: '1-Click Ready-Made Promotional Banner Studio',
                  description: 'Activate ready-made offers for all 7 services & 2 coupons in 1 click, or customize headlines, highlights, and 16:9 images with live preview. Shows smoothly 5s after load and loops every 2 minutes.',
                  tips: ['1-Click Go Live for instant publishing', 'Auto 5s show / 5s hide / 2-min loop', 'Live preview updates as you type'],
                  stats: [
                    { label: 'Ready Templates', value: 9, subtext: '7 Services + 2 Coupons', accent: '#0B5D6B' },
                    { label: 'Show Delay', value: '5 sec', subtext: 'After page refresh', accent: '#059669' },
                    { label: 'Auto-Hide', value: '5 sec', subtext: 'Smooth fade-out', accent: '#0369A1' },
                    { label: 'Loop Interval', value: '2 min', subtext: 'Continuous cycle', accent: '#6D28D9' },
                  ],
                },
                coupons: {
                  badge: 'DISCOUNTS • CHECKOUT COUPONS',
                  title: 'Coupon Codes & Promotional Discounts',
                  description: 'Create and manage percentage or flat checkout discount codes with expiry dates and usage tracking.',
                  tips: ['Works across all checkout services', 'Triggers celebration animation on apply', 'Track redemptions live'],
                  stats: [
                    { label: 'Checkout Orders', value: transactions.length, subtext: 'Total payment attempts', accent: '#0B5D6B' },
                    { label: 'Paid Orders', value: paidInvs, subtext: 'Completed checkouts', accent: '#059669' },
                    { label: 'Promo Templates', value: 2, subtext: 'SAPCOD10 & WELCOME20', accent: '#E11D48' },
                    { label: 'Services Covered', value: pricingList.length, subtext: 'All checkout tiers', accent: '#0369A1' },
                  ],
                },
                newsletter: {
                  badge: 'EMAIL MARKETING • STAY AHEAD',
                  title: 'Stay Ahead Subscribers & Bulk Email Campaign Studio',
                  description: 'Send broadcast campaigns to your Stay Ahead newsletter subscribers using 5 ready-made templates in Simple Text, HTML Code, or Visual Image mode with attachments.',
                  tips: ['5 built-in email templates', 'Supports HTML, Text, Image & Attachments', 'Test email before bulk broadcast'],
                  stats: [
                    { label: 'Subscribers', value: subscribers.length, subtext: 'Active Stay Ahead list', accent: '#0B5D6B' },
                    { label: 'Email Templates', value: 5, subtext: 'Ready to customize', accent: '#059669' },
                    { label: 'Compose Modes', value: 3, subtext: 'Text, HTML & Image', accent: '#0369A1' },
                    { label: 'Attachments', value: 'Up to 4MB', subtext: 'PDF, PNG, DOCX', accent: '#6D28D9' },
                  ],
                },
                team: {
                  badge: 'RBAC • STAFF & ROLES',
                  title: 'Team Members, Departments & Role Permissions',
                  description: 'Create staff accounts, assign departments (Developer, AI/Trading, Operations, Marketing, Support), and control CRM access.',
                  tips: ['Role-based portal access', 'Assign leads & tasks to staff', 'Manage active/suspended status'],
                  stats: [
                    { label: 'Active Projects', value: projects.length, subtext: 'Assigned across team', accent: '#0B5D6B' },
                    { label: 'Open Chats', value: openTickets, subtext: 'Support workload', accent: '#E11D48' },
                    { label: 'Meetings', value: activeMeetings, subtext: 'Upcoming calls', accent: '#059669' },
                    { label: 'Inquiries', value: inquiries.length, subtext: 'Sales queue', accent: '#0369A1' },
                  ],
                },
                whatsapp: {
                  badge: 'COMMUNICATION • WHATSAPP ROUTING',
                  title: 'Official WhatsApp Numbers & Department Routing',
                  description: 'Configure your official WhatsApp numbers displayed on the website floating widget and service CTAs.',
                  tips: ['Instant floating button sync', 'Department-specific numbers', 'Mobile & desktop optimized'],
                  stats: [
                    { label: 'Website Inquiries', value: inquiries.length, subtext: 'Form submissions', accent: '#0B5D6B' },
                    { label: 'Booked Calls', value: appointments.length, subtext: 'Scheduled leads', accent: '#059669' },
                    { label: 'Quote Requests', value: quotes.length, subtext: 'Active scope briefs', accent: '#0369A1' },
                    { label: 'Widget Status', value: 'LIVE', subtext: 'Active on all pages', accent: '#059669' },
                  ],
                },
                pricing: {
                  badge: 'CATALOG • SERVICE RATES',
                  title: 'Service Pricing & Checkout Rate Card',
                  description: 'Update starting INR/USD rates and delivery timelines for every SapCod service across the website and checkout.',
                  tips: ['Syncs to service pages & checkout', 'Supports INR (₹) and USD ($)', 'Instant live updates'],
                  stats: [
                    { label: 'Total Services', value: pricingList.length, subtext: 'Configured packages', accent: '#0B5D6B' },
                    { label: 'Currencies', value: 'INR & USD', subtext: 'Multi-rail checkout', accent: '#059669' },
                    { label: 'Active Quotes', value: quotes.length, subtext: 'Using rate card', accent: '#0369A1' },
                    { label: 'Paid Orders', value: paidInvs, subtext: 'Verified billing', accent: '#6D28D9' },
                  ],
                },
                logos: {
                  badge: 'SOCIAL PROOF • DELIVERED PROJECTS',
                  title: 'Client Logos & Delivered Projects Showcase',
                  description: 'Add, edit, or reorder client brands displayed in the Delivered Projects marquee on the homepage.',
                  tips: ['Smooth infinite marquee', 'Instant homepage update', 'Upload SVG/PNG logos'],
                  stats: [
                    { label: 'Delivered Projects', value: projects.length, subtext: 'Active portfolio', accent: '#0B5D6B' },
                    { label: 'Registered Clients', value: clients.length, subtext: 'Verified brands', accent: '#059669' },
                    { label: 'Homepage Section', value: 'LIVE', subtext: 'Our Clients marquee', accent: '#0369A1' },
                  ],
                },
                'press-logos': {
                  badge: 'VISIBILITY • FOOTER PRESS STRIP',
                  title: 'Footer Logos (ON / OFF) & Brand Strip Manager',
                  description: 'Toggle the footer press/partner logo strip ON or OFF and add, edit, or remove individual logos anytime.',
                  tips: ['1-Click ON/OFF visibility toggle', 'Left-to-right marquee animation', 'Full admin CRUD control'],
                  stats: [
                    { label: 'Placement', value: 'Above Footer', subtext: 'Global visibility', accent: '#0B5D6B' },
                    { label: 'Control Mode', value: 'ON / OFF', subtext: 'Instant toggle', accent: '#059669' },
                    { label: 'Animation', value: 'Left → Right', subtext: 'Smooth marquee', accent: '#0369A1' },
                  ],
                },
                integrations: {
                  badge: 'INFRASTRUCTURE • GATEWAYS & APIS',
                  title: 'Payment Gateways, SMTP & API Integrations',
                  description: 'Select which payment gateways (Razorpay, Cashfree, or both) appear on checkout and manage sandbox/production keys.',
                  tips: ['Choose active checkout gateways', 'Sandbox & Production ready', 'Auto-syncs invoice webhooks'],
                  stats: [
                    { label: 'Gateways', value: 'Razorpay + Cashfree', subtext: 'Configurable on checkout', accent: '#0B5D6B' },
                    { label: 'Transactions', value: transactions.length, subtext: 'Processed attempts', accent: '#059669' },
                    { label: 'Email Alerts', value: 'Active', subtext: 'Quote & invoice receipts', accent: '#0369A1' },
                  ],
                },
              };
              const meta = tabMetaMap[activeTab];
              return (
                <PortalPageHeader
                  {...meta}
                  actions={
                    <Link
                      href="/"
                      style={{
                        padding: '8px 14px',
                        borderRadius: '9px',
                        border: '1px solid rgba(255,255,255,0.28)',
                        background: 'transparent',
                        color: '#FFFFFF',
                        fontWeight: 700,
                        fontSize: '0.78rem',
                        textDecoration: 'none',
                      }}
                    >
                      View Live Website ↗
                    </Link>
                  }
                />
              );
            })()}

            {/* 1. DASHBOARD WITH EXECUTIVE BANNER, STATS & CHARTS */}
            {activeTab === 'dashboard' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div
                  style={{
                    padding: '22px 24px',
                    borderRadius: '16px',
                    background: 'linear-gradient(135deg, #0B5D6B 0%, #0F172A 100%)',
                    color: '#FFFFFF',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '14px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#45C4D6', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      SAPCOD COMMAND CENTER • LIVE OPERATIONS
                    </div>
                    <h2 style={{ margin: '4px 0 6px', fontSize: '1.3rem', fontWeight: 900 }}>
                      Executive Business Overview
                    </h2>
                    <p style={{ margin: 0, fontSize: '0.82rem', color: '#CBD5E1' }}>
                      {paidCount} Paid Invoices • {pendingCount} Pending • {subscribers.length} Stay Ahead Subscribers • {inquiries.length} Contact Inquiries
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button type="button" onClick={() => setActiveTab('crm-work')} style={{ padding: '8px 14px', borderRadius: '9px', border: 'none', background: '#45C4D6', color: '#071015', fontWeight: 800, fontSize: '0.78rem', cursor: 'pointer' }}>
                      Open CRM
                    </button>
                    <button type="button" onClick={() => setActiveTab('partners')} style={{ padding: '8px 14px', borderRadius: '9px', border: '1px solid rgba(255,255,255,0.28)', background: 'transparent', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                      Partners &amp; Affiliates
                    </button>
                    <button type="button" onClick={() => setActiveTab('promo-banner')} style={{ padding: '8px 14px', borderRadius: '9px', border: '1px solid rgba(255,255,255,0.28)', background: 'transparent', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                      1-Click Promos
                    </button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px' }}>
                  <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', borderTop: '3px solid #0B5D6B' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--portal-text-muted)' }}>QUOTE INQUIRIES</div>
                    <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0B5D6B', margin: '4px 0' }}>{quotes.length}</div>
                    <div style={{ fontSize: '0.74rem', color: '#059669', fontWeight: 600 }}>Auto-creates client portal</div>
                  </div>
                  <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', borderTop: '3px solid #45C4D6' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--portal-text-muted)' }}>ACTIVE PROJECTS</div>
                    <div style={{ fontSize: '1.85rem', fontWeight: 800, margin: '4px 0' }}>{projects.length}</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>Synced live to clients</div>
                  </div>
                  <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', borderTop: '3px solid #059669' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--portal-text-muted)' }}>INVOICES (PAID / TOTAL)</div>
                    <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#059669', margin: '4px 0' }}>{paidCount}/{invoices.length}</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>{pendingCount} awaiting payment</div>
                  </div>
                  <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', borderTop: '3px solid #0369A1' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--portal-text-muted)' }}>BOOKED MEETINGS</div>
                    <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0369A1', margin: '4px 0' }}>{activeMeetings}</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>{appointments.length} total scheduled</div>
                  </div>
                  <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', borderTop: '3px solid #E11D48' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--portal-text-muted)' }}>OPEN SUPPORT CHATS</div>
                    <div style={{ fontSize: '1.85rem', fontWeight: 800, color: openTickets > 0 ? '#E11D48' : '#059669', margin: '4px 0' }}>{openTickets}</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>{tickets.length} total conversations</div>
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

            {/* 11c. PARTNERS & AFFILIATES */}
            {activeTab === 'partners' && <AdminPartnersManager />}

            {/* 11. INTEGRATIONS */}
            {activeTab === 'integrations' && <IntegrationsManager />}

            {/* 11b. STAY AHEAD NEWSLETTER SUBSCRIBERS + EMAIL CAMPAIGN STUDIO */}
            {activeTab === 'newsletter' && (
              <NewsletterCampaignManager subscribers={subscribers} onRefresh={loadAllData} />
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
