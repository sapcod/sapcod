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
import PortalNavBadge from '@/components/portal/PortalNavBadge';
import { useSeenTabBadges } from '@/lib/use-seen-badges';
import PortalPoweredByFooter from '@/components/portal/PortalPoweredByFooter';
import { DEFAULT_SERVICE_PRICING, ServicePriceItem } from '@/lib/pricing-data';
import { PortalBarChart, PortalPieChart } from '@/components/portal/PortalCharts';
import AdminCrmWorkspace from '@/components/portal/AdminCrmWorkspace';
import AdminBlogsManager from '@/components/portal/AdminBlogsManager';
import BookedMeetingsManager, { TeamMemberLite } from '@/components/portal/BookedMeetingsManager';
import ContactInquiriesManager from '@/components/portal/ContactInquiriesManager';
import ManualInvoiceBuilder from '@/components/portal/ManualInvoiceBuilder';
import LiveSupportDesk from '@/components/portal/LiveSupportDesk';
import ClientLogosManager from '@/components/portal/ClientLogosManager';
import PromoBannerManager from '@/components/portal/PromoBannerManager';
import TeamBuilderManager from '@/components/portal/TeamBuilderManager';
import CouponsManager from '@/components/portal/CouponsManager';
import IntegrationsManager from '@/components/portal/IntegrationsManager';
import AdminClientsManager from '@/components/portal/AdminClientsManager';
import PressLogosManager from '@/components/portal/PressLogosManager';
import NewsletterCampaignManager from '@/components/portal/NewsletterCampaignManager';
import AdminPartnersManager from '@/components/portal/AdminPartnersManager';
import AdminProjectPhasesAmcManager from '@/components/portal/AdminProjectPhasesAmcManager';
import AdminInvoiceVerificationWorkspace from '@/components/portal/AdminInvoiceVerificationWorkspace';
import WebsiteCmsManager from '@/components/portal/WebsiteCmsManager';
import PortalPageHeader from '@/components/portal/PortalPageHeader';

type AdminTab =
  | 'dashboard'
  | 'website-seo'
  | 'projects-amc'
  | 'clients'
  | 'inquiries'
  | 'crm-work'
  | 'invoices'
  | 'transactions'
  | 'meetings'
  | 'support'
  | 'promo-banner'
  | 'coupons'
  | 'logos'
  | 'press-logos'
  | 'team'
  | 'partners'
  | 'integrations'
  | 'newsletter'
  | 'blogs'
  | 'pricing';

export default function SuperAdminPortalPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [user, setUser] = useState<{ id: string; fullName: string; email: string; role: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const [quotes, setQuotes] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberLite[]>([]);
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
  const [optimizingImages, setOptimizingImages] = useState(false);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  const handleCompressExistingImages = async () => {
    setOptimizingImages(true);
    try {
      const res = await fetchJsonSafe<{ success?: boolean; convertedCount?: number; skippedCount?: number; savedKb?: number; error?: string }>(
        '/api/admin/optimize-images',
        { method: 'POST' }
      );
      if (res.ok && res.data?.success) {
        const c = res.data.convertedCount || 0;
        const s = res.data.skippedCount || 0;
        const kb = res.data.savedKb || 0;
        flash(
          c > 0
            ? `Converted ${c} image(s) to lightweight WebP (saved ${kb} KB). ${s} already-optimized skipped.`
            : `All ${s} images are already compressed — 0 re-conversions needed.`
        );
      } else {
        flash(res.data?.error || 'Image optimization failed.');
      }
    } finally {
      setOptimizingImages(false);
    }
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
      setTeamMembers(
        uRes.data.users
          .filter((u: any) => ['STAFF', 'MANAGER', 'SUPER_ADMIN'].includes(u.role))
          .map((u: any) => ({
            id: u.id,
            fullName: u.fullName || u.email,
            email: u.email,
            role: u.role,
          }))
      );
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
      body: JSON.stringify({ appointmentId: id, status }),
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
  const newQuotesCount = quotes.filter((q) => !q.status || q.status === 'NEW' || q.status === 'PENDING').length;
  const activeProjectsCount = projects.filter((p) => p.status !== 'COMPLETED').length;

  type NavItem = {
    id: AdminTab;
    label: string;
    group: 'Overview & Delivery' | 'Leads, Sales & Billing' | 'Website & Marketing' | 'System & Access';
    icon: React.ReactNode;
    badge?: number;
    badgeTone?: 'default' | 'alert' | 'success';
  };

  const navGroups: Array<NavItem['group']> = [
    'Overview & Delivery',
    'Leads, Sales & Billing',
    'Website & Marketing',
    'System & Access',
  ];

  const rawBadgeCounts: Record<string, number> = {
    'projects-amc': activeProjectsCount,
    'crm-work': newQuotesCount,
    clients: clients.length,
    support: openTickets,
    inquiries: inquiries.length,
    meetings: activeMeetings,
    invoices: pendingCount,
    transactions: transactions.length,
    newsletter: subscribers.length,
  };
  const getBadge = useSeenTabBadges('super_admin', activeTab, rawBadgeCounts);

  const navItems: NavItem[] = [
    // Overview & Delivery
    { id: 'dashboard', label: 'Dashboard', group: 'Overview & Delivery', icon: <LayoutDashboard size={16} /> },
    { id: 'projects-amc', label: 'Phases & AMC', group: 'Overview & Delivery', icon: <Briefcase size={16} />, badge: getBadge('projects-amc') },
    { id: 'crm-work', label: 'CRM & Quotes', group: 'Overview & Delivery', icon: <Briefcase size={16} />, badge: getBadge('crm-work'), badgeTone: 'alert' },
    { id: 'clients', label: 'Clients 360°', group: 'Overview & Delivery', icon: <Users size={16} />, badge: getBadge('clients') },
    { id: 'support', label: 'Live Support Chat', group: 'Overview & Delivery', icon: <MessageSquare size={16} />, badge: getBadge('support'), badgeTone: 'alert' },

    // Leads, Sales & Billing
    { id: 'inquiries', label: 'Contact Inquiries', group: 'Leads, Sales & Billing', icon: <MessageSquare size={16} />, badge: getBadge('inquiries'), badgeTone: 'alert' },
    { id: 'meetings', label: 'Booked Meetings', group: 'Leads, Sales & Billing', icon: <CalendarCheck size={16} />, badge: getBadge('meetings'), badgeTone: 'alert' },
    { id: 'invoices', label: 'Invoices & Verification', group: 'Leads, Sales & Billing', icon: <FileText size={16} />, badge: getBadge('invoices'), badgeTone: 'alert' },
    { id: 'transactions', label: 'Transactions', group: 'Leads, Sales & Billing', icon: <CreditCard size={16} />, badge: getBadge('transactions') },
    { id: 'coupons', label: 'Coupons', group: 'Leads, Sales & Billing', icon: <Tag size={16} /> },

    // Website & Marketing
    { id: 'website-seo', label: 'Website & SEO Control', group: 'Website & Marketing', icon: <Building2 size={16} /> },
    { id: 'pricing', label: 'Service Pricing', group: 'Website & Marketing', icon: <Tags size={16} /> },
    { id: 'blogs', label: 'Blog Manager', group: 'Website & Marketing', icon: <FileText size={16} /> },
    { id: 'newsletter', label: 'Stay Ahead Subscribers', group: 'Website & Marketing', icon: <Megaphone size={16} />, badge: getBadge('newsletter'), badgeTone: 'success' },
    { id: 'partners', label: 'Partners & Affiliates', group: 'Website & Marketing', icon: <Users size={16} /> },
    { id: 'promo-banner', label: 'Promo Banner', group: 'Website & Marketing', icon: <Megaphone size={16} /> },
    { id: 'logos', label: 'Client Logos', group: 'Website & Marketing', icon: <Building2 size={16} /> },
    { id: 'press-logos', label: 'Footer Logos (ON/OFF)', group: 'Website & Marketing', icon: <Building2 size={16} /> },

    // System & Access
    { id: 'team', label: 'Team & Roles', group: 'System & Access', icon: <Users size={16} /> },
    { id: 'integrations', label: 'Integrations', group: 'System & Access', icon: <Plug size={16} /> },
  ];

  const filteredNavItems = navItems.filter((item) =>
    !sidebarQuery.trim() || item.label.toLowerCase().includes(sidebarQuery.trim().toLowerCase())
  );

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
        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: sidebarCollapsed ? 'center' : 'space-between', gap: '8px', marginBottom: '16px', flexShrink: 0 }}>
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

          {!sidebarCollapsed && (
            <input
              type="search"
              value={sidebarQuery}
              onChange={(e) => setSidebarQuery(e.target.value)}
              placeholder="Quick find module..."
              style={{
                width: '100%',
                padding: '7px 10px',
                borderRadius: '8px',
                border: '1px solid var(--portal-border)',
                background: 'var(--portal-bg)',
                color: 'var(--portal-text-main)',
                fontSize: '0.74rem',
                marginBottom: '10px',
                boxSizing: 'border-box',
              }}
            />
          )}

          <nav style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, minHeight: 0, overflowY: 'auto', paddingRight: '2px' }}>
            {navGroups.map((groupName) => {
              const groupItems = filteredNavItems.filter((item) => item.group === groupName);
              if (groupItems.length === 0) return null;
              return (
                <div key={groupName} style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  {!sidebarCollapsed && (
                    <div
                      style={{
                        fontSize: '0.62rem',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        letterSpacing: '0.07em',
                        color: 'var(--portal-text-muted)',
                        padding: '4px 10px 2px',
                        opacity: 0.8,
                      }}
                    >
                      {groupName}
                    </div>
                  )}
                  {groupItems.map((item) => {
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        title={item.badge && item.badge > 0 ? `${item.label} (${item.badge})` : item.label}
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
                          position: 'relative',
                        }}
                      >
                        <span style={{ flexShrink: 0, display: 'inline-flex', position: 'relative' }}>
                          {item.icon}
                          {sidebarCollapsed && item.badge && item.badge > 0 ? (
                            <span
                              style={{
                                position: 'absolute',
                                top: '-4px',
                                right: '-5px',
                                width: '7px',
                                height: '7px',
                                borderRadius: '999px',
                                background: item.badgeTone === 'alert' ? '#E11D48' : '#0B5D6B',
                              }}
                            />
                          ) : null}
                        </span>
                        {!sidebarCollapsed && (
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>
                        )}
                        {!sidebarCollapsed && <PortalNavBadge count={item.badge} tone={item.badgeTone} />}
                      </button>
                    );
                  })}
                </div>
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
                blogs: {
                  badge: 'EDITORIAL • BLOG & SEO ENGINE',
                  title: 'Blog Manager & Category Studio',
                  description: 'Manage all blog posts, view full banners, add custom categories, and publish SEO-optimized articles.',
                  tips: ['Add custom categories anytime', 'Full uncropped banner previews', 'Auto WebP image compression'],
                  stats: [
                    { label: 'Public Hub', value: '/blog', subtext: 'Live editorial index', accent: '#0B5D6B' },
                    { label: 'SEO Schema', value: 'BlogPosting', subtext: 'Auto JSON-LD & Sitemap', accent: '#059669' },
                    { label: 'Editor', value: 'Rich + SERP', subtext: 'Live Google preview', accent: '#0369A1' },
                  ],
                },
                'projects-amc': {
                  badge: 'DELIVERY • SUPPORT',
                  title: 'Phases & AMC',
                  description: 'Track project delivery phases step-by-step and manage client warranty & annual maintenance (AMC) plans.',
                  tips: ['1-click phase updates', 'Auto timestamps', 'Client Portal sync'],
                  stats: [
                    { label: 'Projects', value: String(projects.length), subtext: 'Tracked in portal', accent: '#0B5D6B' },
                    { label: 'Paid Invoices', value: String(paidCount), subtext: 'Verified billing', accent: '#059669' },
                    { label: 'AMC Plans', value: '3 Models', subtext: 'Tiered • % • Hourly', accent: '#0369A1' },
                  ],
                },
                'website-seo': {
                  badge: 'WEBSITE CMS • SEO COMMAND CENTER',
                  title: 'Website Content, Visibility & Per-Page SEO',
                  description: 'Control global brand details, announcement bar, section visibility toggles, and live Google SERP meta tags.',
                  tips: ['Per-page SEO & SERP preview', 'Section visibility toggles', 'Announcement bar & branding'],
                  stats: [
                    { label: 'SEO Pages', value: '9+ Pages', subtext: 'Meta & Schema ready', accent: '#0B5D6B' },
                    { label: 'Live Demo', value: 'raiademo.sapcod.com', subtext: 'External SEBI demo', accent: '#059669' },
                    { label: 'Indexing', value: 'Sitemap + GEO', subtext: 'Google & AI Search', accent: '#0369A1' },
                  ],
                },
              };
              const meta = tabMetaMap[activeTab];
              return (
                <PortalPageHeader
                  {...meta}
                  actions={
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        disabled={optimizingImages}
                        onClick={handleCompressExistingImages}
                        style={{
                          padding: '8px 14px',
                          borderRadius: '9px',
                          border: '1px solid rgba(69, 196, 214, 0.45)',
                          background: 'rgba(69, 196, 214, 0.16)',
                          color: '#FFFFFF',
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                        }}
                      >
                        {optimizingImages ? 'Compressing Images...' : 'Compress Existing Images (WebP)'}
                      </button>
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
                    </div>
                  }
                />
              );
            })()}

            {/* 1. DASHBOARD WITH EXECUTIVE BANNER, STATS & CHARTS */}
            {activeTab === 'dashboard' && (() => {
              const paidRevenue = invoices
                .filter((i: any) => i.status === 'PAID')
                .reduce((sum: number, i: any) => sum + (Number(i.amount) || 0), 0);
              const pendingRevenue = invoices
                .filter((i: any) => i.status !== 'PAID')
                .reduce((sum: number, i: any) => sum + (Number(i.amount) || 0), 0);
              const upcomingCalls = appointments
                .filter((a: any) => a.status === 'BOOKED')
                .slice(0, 4);
              const latestQuotes = quotes.slice(0, 4);
              const latestTxns = transactions.slice(0, 4);

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  {/* Executive Command Center Hero */}
                  <div
                    style={{
                      padding: '24px 26px',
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
                        SAPCOD EXECUTIVE COMMAND CENTER • LIVE OPERATIONS
                      </div>
                      <h2 style={{ margin: '5px 0 6px', fontSize: '1.42rem', fontWeight: 900, letterSpacing: '-0.01em' }}>
                        Business Intelligence &amp; Delivery Pulse
                      </h2>
                      <p style={{ margin: 0, fontSize: '0.83rem', color: '#E2E8F0' }}>
                        ₹{paidRevenue.toLocaleString('en-IN')} Collected • ₹{pendingRevenue.toLocaleString('en-IN')} Pending • {activeProjectsCount} Active Projects • {inquiries.length} Inquiries • {subscribers.length} Subscribers
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button type="button" onClick={() => setActiveTab('crm-work')} style={{ padding: '9px 15px', borderRadius: '10px', border: 'none', background: '#45C4D6', color: '#071015', fontWeight: 800, fontSize: '0.78rem', cursor: 'pointer' }}>
                        CRM Pipeline
                      </button>
                      <button type="button" onClick={() => setActiveTab('projects-amc')} style={{ padding: '9px 15px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.28)', background: 'rgba(255,255,255,0.08)', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                        Phases &amp; AMC
                      </button>
                      <button type="button" onClick={() => setActiveTab('invoices')} style={{ padding: '9px 15px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.28)', background: 'rgba(255,255,255,0.08)', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                        Invoices &amp; Billing
                      </button>
                      <button type="button" onClick={() => setActiveTab('integrations')} style={{ padding: '9px 15px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.28)', background: 'rgba(255,255,255,0.08)', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                        Gateways
                      </button>
                    </div>
                  </div>

                  {/* 6 Informational KPI Cards */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: '14px' }}>
                    <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', borderTop: '3px solid #059669' }}>
                      <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--portal-text-muted)', letterSpacing: '0.04em' }}>COLLECTED REVENUE</div>
                      <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#059669', margin: '4px 0' }}>₹{paidRevenue.toLocaleString('en-IN')}</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>₹{pendingRevenue.toLocaleString('en-IN')} pending</div>
                    </div>
                    <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', borderTop: '3px solid #0B5D6B' }}>
                      <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--portal-text-muted)', letterSpacing: '0.04em' }}>QUOTE INQUIRIES</div>
                      <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#0B5D6B', margin: '4px 0' }}>{quotes.length}</div>
                      <div style={{ fontSize: '0.74rem', color: '#059669', fontWeight: 600 }}>{newQuotesCount} new awaiting review</div>
                    </div>
                    <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', borderTop: '3px solid #45C4D6' }}>
                      <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--portal-text-muted)', letterSpacing: '0.04em' }}>ACTIVE PROJECTS</div>
                      <div style={{ fontSize: '1.75rem', fontWeight: 900, margin: '4px 0' }}>{activeProjectsCount} <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--portal-text-muted)' }}>/ {projects.length}</span></div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>{clients.length} client accounts</div>
                    </div>
                    <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', borderTop: '3px solid #0369A1' }}>
                      <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--portal-text-muted)', letterSpacing: '0.04em' }}>INVOICES (PAID)</div>
                      <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#0369A1', margin: '4px 0' }}>{paidCount}/{invoices.length}</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>{pendingCount} awaiting payment</div>
                    </div>
                    <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', borderTop: '3px solid #7C3AED' }}>
                      <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--portal-text-muted)', letterSpacing: '0.04em' }}>BOOKED MEETINGS</div>
                      <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#7C3AED', margin: '4px 0' }}>{activeMeetings}</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>{appointments.length} total scheduled</div>
                    </div>
                    <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', borderTop: '3px solid #E11D48' }}>
                      <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--portal-text-muted)', letterSpacing: '0.04em' }}>SUPPORT &amp; INQUIRIES</div>
                      <div style={{ fontSize: '1.75rem', fontWeight: 900, color: openTickets > 0 ? '#E11D48' : '#059669', margin: '4px 0' }}>{openTickets} / {inquiries.length}</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>Open chats / contact msgs</div>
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

                  {/* Live Activity & Intelligence Feed */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
                    {/* Recent Quotes */}
                    <div className="portal-card" style={{ padding: '18px 20px', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800 }}>Recent Quote Pipeline</h3>
                          <span style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>Latest inbound client scoping requests</span>
                        </div>
                        <button type="button" onClick={() => setActiveTab('crm-work')} style={{ padding: '5px 10px', borderRadius: '8px', border: '1px solid #0B5D6B', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}>
                          Open CRM →
                        </button>
                      </div>
                      {latestQuotes.length === 0 ? (
                        <div style={{ padding: '14px', borderRadius: '10px', background: 'var(--portal-bg)', fontSize: '0.82rem', color: 'var(--portal-text-muted)' }}>
                          No quote requests yet. New client quotes will appear here automatically.
                        </div>
                      ) : (
                        <div style={{ display: 'grid', gap: '8px' }}>
                          {latestQuotes.map((q: any) => (
                            <div key={q.id} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--portal-border, #E2E8F0)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontWeight: 800, fontSize: '0.84rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  #{q.quoteRef} • {q.fullName}
                                </div>
                                <div style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {q.serviceCategory} • {q.budgetRange}
                                </div>
                              </div>
                              <span style={{ padding: '3px 8px', borderRadius: '999px', fontSize: '0.66rem', fontWeight: 800, background: '#E6F7FA', color: '#0B5D6B', flexShrink: 0 }}>
                                {q.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Upcoming Meetings & Recent Transactions */}
                    <div className="portal-card" style={{ padding: '18px 20px', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800 }}>Upcoming Calls &amp; Payments</h3>
                          <span style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>Scheduled discovery calls &amp; gateway activity</span>
                        </div>
                        <button type="button" onClick={() => setActiveTab('meetings')} style={{ padding: '5px 10px', borderRadius: '8px', border: '1px solid #0B5D6B', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}>
                          Meetings →
                        </button>
                      </div>
                      {upcomingCalls.length === 0 && latestTxns.length === 0 ? (
                        <div style={{ padding: '14px', borderRadius: '10px', background: 'var(--portal-bg)', fontSize: '0.82rem', color: 'var(--portal-text-muted)' }}>
                          No upcoming meetings or recent gateway transactions yet.
                        </div>
                      ) : (
                        <div style={{ display: 'grid', gap: '8px' }}>
                          {upcomingCalls.map((m: any) => (
                            <div key={m.id} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--portal-border, #E2E8F0)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                              <div>
                                <div style={{ fontWeight: 800, fontSize: '0.84rem' }}>{m.clientName || m.name}</div>
                                <div style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>
                                  {m.date} • {m.timeSlot} ({m.serviceType || 'Strategy Call'})
                                </div>
                              </div>
                              <span style={{ padding: '3px 8px', borderRadius: '999px', fontSize: '0.66rem', fontWeight: 800, background: '#ECFDF5', color: '#059669' }}>
                                BOOKED
                              </span>
                            </div>
                          ))}
                          {latestTxns.map((tx: any) => (
                            <div key={tx.id || tx.txnRef} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--portal-border, #E2E8F0)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                              <div>
                                <div style={{ fontWeight: 800, fontSize: '0.84rem' }}>{tx.txnRef} • {tx.clientName}</div>
                                <div style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>
                                  {tx.gateway} • ₹{Number(tx.finalAmount || 0).toLocaleString('en-IN')}
                                </div>
                              </div>
                              <span style={{ padding: '3px 8px', borderRadius: '999px', fontSize: '0.66rem', fontWeight: 800, background: tx.status === 'SUCCESS' ? '#ECFDF5' : '#FFF1F2', color: tx.status === 'SUCCESS' ? '#059669' : '#E11D48' }}>
                                {tx.status}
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

            {/* 2. 8-PHASE PROJECTS & AMC */}
            {activeTab === 'projects-amc' && <AdminProjectPhasesAmcManager onRefreshParent={loadAllData} />}

            {/* 2B. CRM & WORK SYNC */}
            {activeTab === 'crm-work' && <AdminCrmWorkspace initialSection="crm" onRefreshParent={loadAllData} />}

            {/* 3. INVOICES WITH AUTO-FILL + VERIFICATION GATE + 3 TEMPLATES */}
            {activeTab === 'invoices' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <AdminInvoiceVerificationWorkspace onRefreshParent={loadAllData} />
                <ManualInvoiceBuilder clients={clients} />
                <AdminCrmWorkspace initialSection="payments" />
              </div>
            )}

            {/* 4. BOOKED MEETINGS */}
            {activeTab === 'meetings' && (
              <BookedMeetingsManager
                appointments={appointments}
                teamMembers={teamMembers}
                onRefresh={loadAllData}
                onFlash={flash}
              />
            )}

            {/* 5. LIVE SUPPORT CHAT */}
            {activeTab === 'support' && <LiveSupportDesk mode="team" />}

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

            {activeTab === 'blogs' && <AdminBlogsManager />}

            {/* 9. COUPONS */}
            {activeTab === 'coupons' && <CouponsManager />}

            {/* 10. TEAM BUILDER */}
            {activeTab === 'clients' && <AdminClientsManager onRefreshParent={loadAllData} />}

            {activeTab === 'inquiries' && (
              <ContactInquiriesManager
                inquiries={inquiries}
                teamMembers={teamMembers}
                onRefresh={loadAllData}
                onFlash={flash}
              />
            )}

            {activeTab === 'team' && <TeamBuilderManager />}

            {/* 11c. PARTNERS & AFFILIATES */}
            {activeTab === 'partners' && <AdminPartnersManager />}

            {/* 11. INTEGRATIONS */}
            {activeTab === 'integrations' && <IntegrationsManager />}

            {/* 11A. WEBSITE & SEO CMS */}
            {activeTab === 'website-seo' && <WebsiteCmsManager />}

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
        <PortalPoweredByFooter />
      </main>
    </div>
  );
}
