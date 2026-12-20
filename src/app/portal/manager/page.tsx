'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DEFAULT_SERVICE_PRICING, ServicePriceItem } from '@/lib/pricing-data';
import TaskKanbanBoard from '@/components/TaskKanbanBoard';
import TeamChatWidget from '@/components/TeamChatWidget';
import ProjectDeliveryManager from '@/components/portal/ProjectDeliveryManager';
import BillingInvoicesManager from '@/components/portal/BillingInvoicesManager';
import ClientLogosManager from '@/components/portal/ClientLogosManager';
import LiveSupportDesk from '@/components/portal/LiveSupportDesk';
import AdminCrmWorkspace from '@/components/portal/AdminCrmWorkspace';
import { fetchJsonSafe } from '@/lib/fetch-safe';
import PortalNavBadge from '@/components/portal/PortalNavBadge';
import { useSeenTabBadges } from '@/lib/use-seen-badges';
import PortalPoweredByFooter from '@/components/portal/PortalPoweredByFooter';
import InPanelMeetingModal from '@/components/portal/InPanelMeetingModal';

export default function ManagerPortalPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ id: string; fullName: string; email: string; role: string; department?: string } | null>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [quotes, setQuotes] = useState<any[]>([]);
  const [popups, setPopups] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<
    | 'command-center'
    | 'kanban'
    | 'assign-task'
    | 'client-projects'
    | 'client-billing'
    | 'team-chat'
    | 'appointments-desk'
    | 'quotes-leads'
    | 'pricing-manager'
    | 'client-logos'
    | 'crm-hub'
    | 'support-desk'
    | 'popups'
  >('command-center');
  const [loading, setLoading] = useState(true);

  const getManagerBadge = useSeenTabBadges('manager', activeTab, {
    kanban: tasks.filter((t) => t.status !== 'DONE' && t.status !== 'COMPLETED').length,
    'appointments-desk': appointments.filter((a) => a.status === 'BOOKED').length,
    'quotes-leads': quotes.filter((q) => !q.status || q.status === 'NEW' || q.status === 'PENDING').length,
    'client-projects': projects.filter((p) => p.status !== 'COMPLETED').length,
  });

  // Department / Status filters for tasks
  const [taskDeptFilter, setTaskDeptFilter] = useState('ALL');
  const [taskSearch, setTaskSearch] = useState('');

  // Pricing State
  const [pricingList, setPricingList] = useState<ServicePriceItem[]>(Object.values(DEFAULT_SERVICE_PRICING));
  const [selectedPricingSlug, setSelectedPricingSlug] = useState('web-saas-development');
  const [editPricing, setEditPricing] = useState({
    serviceSlug: 'web-saas-development',
    serviceName: 'Next-Gen Web & Micro-SaaS MVP Development',
    startingPriceUsd: 1299,
    startingPriceInr: 99000,
    billingModel: 'MVP Package (Milestone Based)',
    priceNote: 'Complete production-grade web application or SaaS MVP with 100/100 Core Web Vitals',
    includedFeaturesText: 'Next.js 15 & React 19 App Router Architecture\nModern High-Conversion UI/UX Design System\nMulti-Tenant RBAC Authentication & Profile Management\nStripe / Razorpay Payment Gateway & Webhook Integration\nAdmin Command Dashboard & CMS Analytics\nSub-Second Edge Caching & 30-Day Launch Warranty',
    deliveryTimeline: '3-5 Weeks',
    badgeText: 'Top Requested',
  });

  // Task creation form
  const [newTask, setNewTask] = useState({
    projectId: '',
    title: '',
    description: '',
    department: 'DEVELOPER',
    priority: 'HIGH',
    dueDate: '',
  });

  // Popup form with Image Upload
  const [newPopup, setNewPopup] = useState<{
    id?: string;
    title: string;
    subtitle: string;
    badgeText: string;
    bulletList: string;
    ctaText: string;
    ctaLink: string;
    bannerImage: string;
    isActive: boolean;
  }>({
    id: '',
    title: '',
    subtitle: '',
    badgeText: '',
    bulletList:
      'Exclusive 2026 Enterprise Architecture Audit\nPriority 5-Slot Strategy Consultation\nZero-Downtime Migration Support',
    ctaText: 'Schedule Consultation Now',
    ctaLink: '#appointment-modal',
    bannerImage: '',
    isActive: true,
  });

  const handlePopupImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewPopup((prev) => ({ ...prev, bannerImage: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const [notice, setNotice] = useState('');
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const [activeMeeting, setActiveMeeting] = useState<{ title: string; link: string } | null>(null);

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
        if (!data.authenticated || (data.user.role !== 'MANAGER' && data.user.role !== 'SUPER_ADMIN')) {
          router.push('/portal/login');
        } else {
          setUser(data.user);
          loadManagerData();
          loadPricingData();
          loadAppointments();
          loadQuotes();
        }
      })
      .catch(() => router.push('/portal/login'));

    return () => window.removeEventListener('sapcod-theme-change', handleThemeEvent);
  }, [router]);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
    localStorage.setItem('sapcod-theme', nextTheme);
    window.dispatchEvent(new CustomEvent('sapcod-theme-change', { detail: { theme: nextTheme } }));
  };

  const loadManagerData = async () => {
    setLoading(true);
    try {
      const [tRes, pRes, popRes] = await Promise.all([
        fetchJsonSafe<{ success?: boolean; tasks?: any[]; error?: string }>('/api/portal/tasks'),
        fetchJsonSafe<{ success?: boolean; projects?: any[]; error?: string }>('/api/portal/projects'),
        fetchJsonSafe<{ success?: boolean; popup?: any; error?: string }>('/api/popups'),
      ]);

      const errors: string[] = [];
      if (tRes.ok && tRes.data?.success) {
        setTasks(tRes.data.tasks || []);
      } else {
        errors.push(tRes.error || 'Failed to load department tasks');
      }

      if (pRes.ok && pRes.data?.success) {
        const list = pRes.data.projects || [];
        setProjects(list);
        if (list[0] && !newTask.projectId) {
          setNewTask((prev) => ({ ...prev, projectId: list[0].id }));
        }
      } else {
        errors.push(pRes.error || 'Failed to load projects');
      }

      if (popRes.ok && popRes.data?.success && popRes.data.popup) {
        const popup = popRes.data.popup;
        setPopups([popup]);
        let bList = popup.bulletList || '';
        try {
          const parsed = JSON.parse(bList);
          if (Array.isArray(parsed)) bList = parsed.join('\n');
        } catch {}
        setNewPopup({
          id: popup.id,
          title: popup.title || '',
          subtitle: popup.subtitle || '',
          badgeText: popup.badgeText || '',
          bulletList: bList,
          ctaText: popup.ctaText || 'Schedule Consultation Now',
          ctaLink: popup.ctaLink || '#appointment-modal',
          bannerImage: popup.bannerImage || '',
          isActive: Boolean(popup.isActive),
        });
      }

      if (errors.length > 0) {
        setNotice(`❌ ${errors[0]}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadAppointments = () => {
    fetch('/api/appointment')
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.appointments) {
          setAppointments(data.appointments);
        }
      })
      .catch(() => {});
  };

  const loadQuotes = () => {
    fetch('/api/quote')
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.quotations) {
          setQuotes(data.quotations);
        }
      })
      .catch(() => {});
  };

  const loadPricingData = () => {
    fetch('/api/pricing')
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.pricingList) {
          setPricingList(data.pricingList);
          const found = data.pricingList.find((p: any) => p.serviceSlug === selectedPricingSlug);
          if (found) {
            populatePricingForm(found);
          }
        }
      })
      .catch(() => {});
  };

  const populatePricingForm = (item: any) => {
    setSelectedPricingSlug(item.serviceSlug);
    setEditPricing({
      serviceSlug: item.serviceSlug,
      serviceName: item.serviceName,
      startingPriceUsd: item.startingPriceUsd,
      startingPriceInr: item.startingPriceInr,
      billingModel: item.billingModel || 'One-time / Milestone',
      priceNote: item.priceNote || '',
      includedFeaturesText: Array.isArray(item.includedFeatures)
        ? item.includedFeatures.join('\n')
        : typeof item.includedFeatures === 'string'
        ? JSON.parse(item.includedFeatures || '[]').join('\n')
        : '',
      deliveryTimeline: item.deliveryTimeline || '3-5 Weeks',
      badgeText: item.badgeText || 'Enterprise Grade',
    });
  };

  const handleSelectPricingService = (slug: string) => {
    const item = pricingList.find((p) => p.serviceSlug === slug);
    if (item) {
      populatePricingForm(item);
    }
  };

  const handleSavePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice('');

    const featuresArray = editPricing.includedFeaturesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await fetch('/api/pricing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...editPricing,
        includedFeatures: featuresArray,
      }),
    });

    const data = await res.json();
    if (res.ok && data.success) {
      setNotice(`✓ Pricing for "${editPricing.serviceName}" successfully updated!`);
      loadPricingData();
    } else {
      setNotice(`❌ Error updating pricing: ${data.error || 'Server error'}`);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice('');

    const res = await fetch('/api/portal/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newTask),
    });

    const data = await res.json();
    if (res.ok && data.success) {
      setNotice(`✓ Task "${newTask.title}" successfully delegated to ${newTask.department} department!`);
      setNewTask({
        projectId: projects[0]?.id || '',
        title: '',
        description: '',
        department: 'DEVELOPER',
        priority: 'HIGH',
        dueDate: '',
      });
      loadManagerData();
    } else {
      setNotice(`Error creating task: ${data.error || 'Failed'}`);
    }
  };

  const handleApproveTask = async (taskId: string) => {
    const res = await fetch('/api/portal/tasks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        taskId,
        action: 'ESCALATE_OR_COMPLETE',
        comment: `Approved by Operations Manager ${user?.fullName}`,
      }),
    });

    if (res.ok) {
      setNotice(`Task verified and approved!`);
      loadManagerData();
    }
  };

  const handleUpdateProjectStatus = async (projectId: string, status: string, progressPct: number) => {
    const res = await fetch('/api/portal/projects', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId,
        status,
        progressPct,
      }),
    });

    if (res.ok) {
      setNotice(`Project status updated to ${status} (${progressPct}%)`);
      loadManagerData();
    }
  };

  const handleSavePopup = async (e: React.FormEvent) => {
    e.preventDefault();
    const bullets = newPopup.bulletList.split('\n').filter(Boolean);

    const res = await fetch('/api/popups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...newPopup,
        bulletList: bullets,
      }),
    });

    if (res.ok) {
      setNotice('Promotional Popup updated and broadcasted live to website visitors!');
      loadManagerData();
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/portal/login');
  };

  if (!user) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--portal-bg, #040914)', display: 'grid', placeItems: 'center', color: 'var(--portal-text-main, #fff)' }}>
        <i className="fas fa-spinner fa-spin fa-2x" style={{ color: '#0066ff' }}></i>
      </div>
    );
  }

  // Filter tasks
  const filteredTasks = tasks.filter((t) => {
    const matchesDept = taskDeptFilter === 'ALL' || t.department === taskDeptFilter;
    const matchesSearch =
      t.title.toLowerCase().includes(taskSearch.toLowerCase()) ||
      (t.project?.title || '').toLowerCase().includes(taskSearch.toLowerCase());
    return matchesDept && matchesSearch;
  });

  const pendingReviewTasks = tasks.filter(
    (t) => t.status === 'SUBMITTED_FOR_REVIEW' || t.escalationLevel === 'MANAGER_ADMIN'
  );

  return (
    <div className="portal-root">
      {/* Sidebar */}
      <aside className="portal-sidebar">
        <div className="portal-sidebar-brand">
          <Link href="/">
            <img src="/assets/sapcod_logo.png" alt="SapCod Innovation Lab" height="34" style={{ height: '34px', width: 'auto' }} />
          </Link>
          <span style={{ fontSize: '0.72rem', color: '#38bdf8', background: 'rgba(0, 102, 255, 0.15)', padding: '2px 8px', borderRadius: '4px', fontWeight: 800 }}>
            OPERATIONS
          </span>
        </div>

        <nav className="portal-sidebar-nav">
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'command-center' ? 'active' : ''}`}
            onClick={() => setActiveTab('command-center')}
          >
            <i className="fas fa-gauge-high"></i>
            <span>Overview</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'kanban' ? 'active' : ''}`}
            onClick={() => setActiveTab('kanban')}
          >
            <i className="fas fa-table-columns" style={{ color: '#0066ff' }}></i>
            <span>Task Board</span>
            <PortalNavBadge count={getManagerBadge('kanban')} />
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'assign-task' ? 'active' : ''}`}
            onClick={() => setActiveTab('assign-task')}
          >
            <i className="fas fa-list-check"></i>
            <span>Assign Tasks</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'team-chat' ? 'active' : ''}`}
            onClick={() => setActiveTab('team-chat')}
          >
            <i className="fas fa-comments" style={{ color: '#38bdf8' }}></i>
            <span>Team Chat</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'appointments-desk' ? 'active' : ''}`}
            onClick={() => setActiveTab('appointments-desk')}
          >
            <i className="fas fa-calendar-check"></i>
            <span>Booked Meetings</span>
            <PortalNavBadge count={getManagerBadge('appointments-desk')} tone="alert" />
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'quotes-leads' ? 'active' : ''}`}
            onClick={() => setActiveTab('quotes-leads')}
          >
            <i className="fas fa-comments-dollar"></i>
            <span>Leads &amp; Inquiries</span>
            <PortalNavBadge count={getManagerBadge('quotes-leads')} tone="alert" />
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'client-projects' ? 'active' : ''}`}
            onClick={() => setActiveTab('client-projects')}
          >
            <i className="fas fa-diagram-project" style={{ color: '#06b6d4' }}></i>
            <span>Client Projects</span>
            <PortalNavBadge count={getManagerBadge('client-projects')} />
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'client-billing' ? 'active' : ''}`}
            onClick={() => setActiveTab('client-billing')}
          >
            <i className="fas fa-receipt" style={{ color: '#10b981' }}></i>
            <span>Client Billing</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'pricing-manager' ? 'active' : ''}`}
            onClick={() => setActiveTab('pricing-manager')}
          >
            <i className="fas fa-tags"></i>
            <span>Service Pricing</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'client-logos' ? 'active' : ''}`}
            onClick={() => setActiveTab('client-logos')}
          >
            <i className="fas fa-building"></i>
            <span>Client Logos</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'crm-hub' ? 'active' : ''}`}
            onClick={() => setActiveTab('crm-hub')}
          >
            <i className="fas fa-briefcase"></i>
            <span>CRM &amp; Work Sync</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'support-desk' ? 'active' : ''}`}
            onClick={() => setActiveTab('support-desk')}
          >
            <i className="fas fa-headset"></i>
            <span>Live Support Chat</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'popups' ? 'active' : ''}`}
            onClick={() => setActiveTab('popups')}
          >
            <i className="fas fa-bullhorn" style={{ color: '#ec4899' }}></i>
            <span>Promo Banners</span>
          </button>
        </nav>

        <div className="portal-sidebar-footer" style={{ marginTop: 'auto', paddingTop: '18px', borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
          <button
            type="button"
            className="portal-nav-btn"
            style={{ marginBottom: '8px' }}
            onClick={toggleTheme}
            title="Toggle Theme"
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
        {/* Header */}
        <header className="portal-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h1 className="portal-page-title">
                {activeTab === 'command-center' && 'Manager Overview'}
                {activeTab === 'kanban' && 'Task Board'}
                {activeTab === 'assign-task' && 'Assign New Task'}
                {activeTab === 'team-chat' && 'Team Chat'}
                {activeTab === 'appointments-desk' && 'Booked Meetings'}
                {activeTab === 'quotes-leads' && 'Client Leads & Inquiries'}
                {activeTab === 'client-projects' && 'Client Projects & Delivery Updates'}
                {activeTab === 'client-billing' && 'Client Billing & Invoices'}
                {activeTab === 'pricing-manager' && 'Service Pricing'}
                {activeTab === 'client-logos' && 'Client Logos & Brands Manager'}
                {activeTab === 'crm-hub' && 'CRM, Work Distribution & Payment Approvals'}
                {activeTab === 'support-desk' && 'Client Support & Live Chat'}
                {activeTab === 'popups' && 'Promo Banners'}
              </h1>
              <span className="pulse-indicator" style={{ color: '#0066ff' }}>
                <span className="pulse-dot pulse-dot-blue"></span>
                <span>SYSTEM ACTIVE</span>
              </span>
            </div>
            <p className="portal-page-subtitle">
              Manage day-to-day team tasks, review customer inquiries, and coordinate deliverables.
            </p>
          </div>
          <div className="portal-user-badge">
            <div className="portal-avatar" style={{ background: 'linear-gradient(135deg, #0066ff, #38bdf8)' }}>
              MG
            </div>
            <div>
              <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--portal-text-main, #fff)' }}>{user.fullName}</div>
              <div style={{ fontSize: '0.72rem', color: '#38bdf8', textTransform: 'uppercase', fontWeight: 800 }}>OPERATIONS MANAGER</div>
            </div>
          </div>
        </header>

        {notice && (
          <div
            style={{
              background: notice.startsWith('❌') ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
              border: notice.startsWith('❌') ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid rgba(16, 185, 129, 0.4)',
              color: notice.startsWith('❌') ? '#ef4444' : '#10b981',
              padding: '12px 18px',
              borderRadius: '12px',
              marginBottom: '24px',
              fontWeight: 600,
              fontSize: '0.88rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span>{notice}</span>
            <button
              onClick={() => setNotice('')}
              style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: '1rem' }}
            >
              ×
            </button>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 1: OPERATIONS COMMAND CENTER */}
        {/* ========================================================================= */}
        {activeTab === 'command-center' && (
          <div>
            {/* Stat Row */}
            <div className="portal-stats-grid">
              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Active Engagements</div>
                  <div className="portal-stat-icon psi-blue"><i className="fas fa-folder-open"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#38bdf8' }}>{projects.length} Projects</div>
                <div className="stat-trend trend-up"><i className="fas fa-check-double"></i> 100% On-Track SLA</div>
              </div>

              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Pending Review</div>
                  <div className="portal-stat-icon psi-amber"><i className="fas fa-hourglass-half"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#fbbf24' }}>{pendingReviewTasks.length} Tasks</div>
                <div className="stat-trend trend-neutral">Awaiting Manager Sign-off</div>
              </div>

              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Booked Consultations</div>
                  <div className="portal-stat-icon psi-green"><i className="fas fa-video"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#10b981' }}>{appointments.length} Sessions</div>
                <div className="stat-trend trend-up">Daily Cap: 5 Max</div>
              </div>

              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">New RFQ Inquiries</div>
                  <div className="portal-stat-icon psi-purple"><i className="fas fa-handshake"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#c084fc' }}>{quotes.length} Leads</div>
                <div className="stat-trend trend-up">Pipeline Active</div>
              </div>
            </div>

            {/* Pending Approvals Queue Banner */}
            {pendingReviewTasks.length > 0 && (
              <div className="portal-card" style={{ borderLeft: '4px solid #f59e0b', background: 'rgba(245, 158, 11, 0.08)' }}>
                <div className="portal-card-header">
                  <h3 style={{ margin: 0, color: '#fbbf24', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <i className="fas fa-triangle-exclamation"></i>
                    {pendingReviewTasks.length} Tasks Require Manager Approval / Review
                  </h3>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {pendingReviewTasks.map((t) => (
                    <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255, 255, 255, 0.04)', padding: '10px 14px', borderRadius: '10px' }}>
                      <div>
                        <div style={{ color: '#fff', fontWeight: 600, fontSize: '0.88rem' }}>{t.title}</div>
                        <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                          Dept: <strong>{t.department}</strong> • Project: <strong>{t.project?.title || 'Main'}</strong>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleApproveTask(t.id)}
                        className="btn-portal-primary"
                        style={{ padding: '6px 14px', fontSize: '0.78rem' }}
                      >
                        <i className="fas fa-check"></i> Approve &amp; Complete
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Projects & Client Delivery Tracker */}
            <div className="portal-card">
              <div className="portal-card-header">
                <div>
                  <h2 className="portal-card-title">
                    <i className="fas fa-diagram-project" style={{ color: '#0066ff' }}></i>
                    Active Projects &amp; Milestone Roadmap
                  </h2>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                    Real-time completion percentage, client status, and stage transitions.
                  </p>
                </div>
                <button type="button" className="btn-portal-secondary" onClick={loadManagerData}>
                  <i className="fas fa-rotate"></i> Refresh
                </button>
              </div>

              <div className="portal-table-wrap">
                <table className="portal-table">
                  <thead>
                    <tr>
                      <th>Project Code</th>
                      <th>Project Name</th>
                      <th>Client</th>
                      <th>Service Category</th>
                      <th>Progress</th>
                      <th>Current Stage</th>
                      <th>Update Stage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projects.map((p) => (
                      <tr key={p.id}>
                        <td style={{ fontFamily: 'var(--font-code)', fontWeight: 700, color: '#38bdf8' }}>{p.projectCode}</td>
                        <td style={{ color: '#fff', fontWeight: 600 }}>{p.title}</td>
                        <td>{p.clientUser?.fullName || 'Client'}</td>
                        <td>{p.serviceCategory}</td>
                        <td style={{ minWidth: '160px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div className="portal-progress-bar" style={{ flex: 1 }}>
                              <div className="portal-progress-fill" style={{ width: `${p.progressPct}%` }}></div>
                            </div>
                            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#fff' }}>{p.progressPct}%</span>
                          </div>
                        </td>
                        <td>
                          <span
                            className={`pbadge ${
                              p.status === 'DELIVERED'
                                ? 'pb-green'
                                : p.status === 'QA_REVIEW'
                                ? 'pb-purple'
                                : p.status === 'MANAGER_REVIEW'
                                ? 'pb-amber'
                                : 'pb-blue'
                            }`}
                          >
                            {p.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td>
                          <select
                            value={p.status}
                            onChange={(e) => handleUpdateProjectStatus(p.id, e.target.value, e.target.value === 'DELIVERED' ? 100 : p.progressPct)}
                            style={{ padding: '6px 10px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '8px', color: '#fff', fontSize: '0.8rem' }}
                          >
                            <option value="ONBOARDING">ONBOARDING</option>
                            <option value="IN_PROGRESS">IN_PROGRESS</option>
                            <option value="QA_REVIEW">QA_REVIEW</option>
                            <option value="MANAGER_REVIEW">MANAGER_REVIEW</option>
                            <option value="DELIVERED">DELIVERED (100%)</option>
                            <option value="MAINTENANCE">MAINTENANCE</option>
                          </select>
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
        {/* TAB 2: TASK DELEGATION & SLA */}
        {/* ========================================================================= */}
        {activeTab === 'assign-task' && (
          <div>
            {/* Create Task Form */}
            <div className="portal-card" style={{ maxWidth: '880px', marginBottom: '28px' }}>
              <div className="portal-card-header">
                <h2 className="portal-card-title">
                  <i className="fas fa-plus" style={{ color: '#0066ff' }}></i>
                  Delegate New Sprint Task
                </h2>
              </div>

              <form onSubmit={handleCreateTask}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>Target Project</label>
                    <select
                      value={newTask.projectId}
                      onChange={(e) => setNewTask({ ...newTask, projectId: e.target.value })}
                      style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff' }}
                      required
                    >
                      <option value="">
                        {projects.length === 0
                          ? '-- No Client Projects Available (Create in Client Projects tab) --'
                          : '-- Select Target Project --'}
                      </option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>{p.title} ({p.projectCode})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>Target Department</label>
                    <select
                      value={newTask.department}
                      onChange={(e) => setNewTask({ ...newTask, department: e.target.value })}
                      style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff' }}
                    >
                      <option value="DEVELOPER">DEVELOPER (Web &amp; Micro-SaaS)</option>
                      <option value="AI_TRADING">AI &amp; QUANT TRADING</option>
                      <option value="QA">QA &amp; CYBERSECURITY</option>
                      <option value="SALES">SALES &amp; SOLUTIONS</option>
                      <option value="SUPPORT">CLIENT SUCCESS &amp; SUPPORT</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>Task Title</label>
                    <input
                      type="text"
                      placeholder="e.g. Implement Webhook Handlers for Stripe & Razorpay"
                      value={newTask.title}
                      onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                      style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff' }}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>Priority Level</label>
                    <select
                      value={newTask.priority}
                      onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                      style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff' }}
                    >
                      <option value="LOW">LOW</option>
                      <option value="MEDIUM">MEDIUM</option>
                      <option value="HIGH">HIGH</option>
                      <option value="URGENT">URGENT</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>Due Date</label>
                    <input
                      type="date"
                      value={newTask.dueDate}
                      onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                      style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff' }}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '18px' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>Technical Description / Scope</label>
                  <textarea
                    rows={3}
                    placeholder="Provide acceptance criteria and expected deliverables..."
                    value={newTask.description}
                    onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                    style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff' }}
                    required
                  />
                </div>

                <button type="submit" className="btn-portal-primary">
                  <i className="fas fa-paper-plane"></i> Delegate Task to Department
                </button>
              </form>
            </div>

            {/* Task Board */}
            <div className="portal-card">
              <div className="portal-card-header">
                <div>
                  <h2 className="portal-card-title">
                    <i className="fas fa-bars-progress" style={{ color: '#10b981' }}></i>
                    Hierarchical Task Matrix &amp; Escalation Tracker
                  </h2>
                </div>
              </div>

              <div className="portal-filter-bar">
                <div className="portal-filter-chips">
                  {['ALL', 'DEVELOPER', 'AI_TRADING', 'QA', 'SALES', 'SUPPORT'].map((dept) => (
                    <button
                      key={dept}
                      type="button"
                      className={`portal-filter-chip ${taskDeptFilter === dept ? 'active' : ''}`}
                      onClick={() => setTaskDeptFilter(dept)}
                    >
                      {dept.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
                <div className="portal-search-bar">
                  <i className="fas fa-magnifying-glass" style={{ color: '#64748b' }}></i>
                  <input
                    type="text"
                    placeholder="Search tasks..."
                    value={taskSearch}
                    onChange={(e) => setTaskSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="portal-table-wrap">
                <table className="portal-table">
                  <thead>
                    <tr>
                      <th>Task Title</th>
                      <th>Project</th>
                      <th>Department</th>
                      <th>Priority</th>
                      <th>Escalation Level</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTasks.map((t) => (
                      <tr key={t.id}>
                        <td style={{ color: '#fff', fontWeight: 600 }}>{t.title}</td>
                        <td style={{ color: '#38bdf8' }}>{t.project?.projectCode || 'SAP-PRJ'}</td>
                        <td>{t.department}</td>
                        <td>
                          <span className={`pbadge ${t.priority === 'URGENT' || t.priority === 'HIGH' ? 'pb-red' : 'pb-blue'}`}>
                            {t.priority}
                          </span>
                        </td>
                        <td>
                          <span style={{ fontSize: '0.78rem', color: '#c084fc', fontWeight: 600 }}>
                            {t.escalationLevel}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`pbadge ${
                              t.status === 'COMPLETED'
                                ? 'pb-green'
                                : t.status === 'SUBMITTED_FOR_REVIEW'
                                ? 'pb-amber'
                                : 'pb-blue'
                            }`}
                          >
                            {t.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td>
                          {t.status !== 'COMPLETED' && (
                            <button
                              type="button"
                              onClick={() => handleApproveTask(t.id)}
                              className="btn-portal-secondary"
                              style={{ padding: '4px 10px', fontSize: '0.75rem', color: '#10b981' }}
                            >
                              Approve
                            </button>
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
        {/* TAB 3: APPOINTMENTS DESK */}
        {/* ========================================================================= */}
        {activeTab === 'appointments-desk' && (
          <div>
            <div className="portal-card">
              <div className="portal-card-header">
                <div>
                  <h2 className="portal-card-title">
                    <i className="fas fa-calendar-check" style={{ color: '#fbbf24' }}></i>
                    Daily 5-Slot Strategy Consultation Desk
                  </h2>
                </div>
                <button type="button" className="btn-portal-secondary" onClick={loadAppointments}>
                  <i className="fas fa-rotate"></i> Refresh
                </button>
              </div>

              <div className="portal-table-wrap">
                <table className="portal-table">
                  <thead>
                    <tr>
                      <th>Ref Code</th>
                      <th>Client Name</th>
                      <th>Service Interest</th>
                      <th>Date</th>
                      <th>Slot</th>
                      <th>Time</th>
                      <th>Meeting Link</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((apt) => (
                      <tr key={apt.id}>
                        <td style={{ fontFamily: 'var(--font-code)', fontWeight: 700, color: '#38bdf8' }}>{apt.appointmentRef}</td>
                        <td style={{ color: '#fff', fontWeight: 600 }}>{apt.clientName}</td>
                        <td>{apt.serviceInterest}</td>
                        <td style={{ fontWeight: 700 }}>{apt.scheduledDate}</td>
                        <td><span className="pbadge pb-blue">Slot {apt.slotIndex}</span></td>
                        <td style={{ fontSize: '0.8rem' }}>{apt.istTimeSlot}</td>
                        <td>
                          {apt.meetingLink ? (
                            <button
                              type="button"
                              onClick={() => setActiveMeeting({ title: `${apt.clientName} — ${apt.serviceInterest}`, link: apt.meetingLink })}
                              style={{
                                padding: '5px 10px',
                                borderRadius: '7px',
                                border: 'none',
                                background: '#0B5D6B',
                                color: '#FFFFFF',
                                fontSize: '0.76rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              Join Inside Panel
                            </button>
                          ) : '—'}
                        </td>
                        <td>
                          <span className={`pbadge ${apt.status === 'COMPLETED' ? 'pb-green' : 'pb-blue'}`}>{apt.status}</span>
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
        {/* TAB 4: LEADS & RFQS DESK */}
        {/* ========================================================================= */}
        {activeTab === 'quotes-leads' && (
          <div>
            <div className="portal-card">
              <div className="portal-card-header">
                <div>
                  <h2 className="portal-card-title">
                    <i className="fas fa-comments-dollar" style={{ color: '#10b981' }}></i>
                    Inbound Client RFQs &amp; Quotations
                  </h2>
                </div>
                <button type="button" className="btn-portal-secondary" onClick={loadQuotes}>
                  <i className="fas fa-rotate"></i> Refresh
                </button>
              </div>

              <div className="portal-table-wrap">
                <table className="portal-table">
                  <thead>
                    <tr>
                      <th>Quote Ref</th>
                      <th>Client Name</th>
                      <th>Service Category</th>
                      <th>Budget Range</th>
                      <th>Currency</th>
                      <th>Status</th>
                      <th>Submitted Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quotes.map((q) => (
                      <tr key={q.id}>
                        <td style={{ fontFamily: 'var(--font-code)', fontWeight: 700, color: '#38bdf8' }}>{q.quoteRef}</td>
                        <td style={{ color: '#fff', fontWeight: 600 }}>{q.fullName}</td>
                        <td>{q.serviceCategory}</td>
                        <td style={{ fontWeight: 700, color: '#10b981' }}>{q.budgetRange}</td>
                        <td>{q.currency}</td>
                        <td>
                          <span className={`pbadge ${q.status === 'APPROVED' ? 'pb-green' : q.status === 'QUALIFIED' ? 'pb-purple' : 'pb-blue'}`}>{q.status}</span>
                          {q.aiBrief && (
                            <span
                              style={{
                                marginLeft: '6px',
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                padding: '2px 5px',
                                borderRadius: '4px',
                                background: q.aiBrief.includes('HOT') ? 'rgba(239,68,68,0.2)' : 'rgba(245,158,11,0.2)',
                                color: q.aiBrief.includes('HOT') ? '#ef4444' : '#f59e0b',
                              }}
                            >
                              {q.aiBrief.includes('HOT') ? '🔥 HOT' : q.aiBrief.includes('WARM') ? '⚡ WARM' : '❄️ COLD'}
                            </span>
                          )}
                        </td>
                        <td style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{new Date(q.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'client-logos' && <ClientLogosManager />}
        {activeTab === 'crm-hub' && <AdminCrmWorkspace initialSection="crm" />}
        {activeTab === 'support-desk' && <LiveSupportDesk mode="team" />}

        {/* ========================================================================= */}
        {/* TAB 5: PRICING MANAGER */}
        {/* ========================================================================= */}
        {activeTab === 'pricing-manager' && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '24px' }}>
              {pricingList.map((p) => (
                <div
                  key={p.serviceSlug}
                  onClick={() => handleSelectPricingService(p.serviceSlug)}
                  style={{
                    background: selectedPricingSlug === p.serviceSlug ? 'rgba(0, 102, 255, 0.15)' : 'rgba(11, 21, 40, 0.7)',
                    border: selectedPricingSlug === p.serviceSlug ? '2px solid #0066ff' : '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: '16px',
                    padding: '20px',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                    <h4 style={{ color: '#fff', fontSize: '0.95rem', margin: 0, fontWeight: 700 }}>{p.serviceName}</h4>
                    <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: '6px', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', fontWeight: 700 }}>
                      {p.badgeText || 'Active'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', margin: '10px 0' }}>
                    <span style={{ fontSize: '1.4rem', fontWeight: 800, color: '#38bdf8' }}>${p.startingPriceUsd?.toLocaleString()}</span>
                    <span style={{ color: '#64748b' }}>/</span>
                    <span style={{ fontSize: '1.2rem', fontWeight: 700, color: '#10b981' }}>₹{p.startingPriceInr?.toLocaleString()}</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                    <span>Model: {p.billingModel}</span> • <span>Timeline: {p.deliveryTimeline}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="portal-card" style={{ maxWidth: '880px' }}>
              <div className="portal-card-header">
                <h2 className="portal-card-title">
                  <i className="fas fa-coins" style={{ color: '#0066ff' }}></i>
                  Adjust Rates: {editPricing.serviceName}
                </h2>
              </div>

              <form onSubmit={handleSavePricing}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>Starting Price (USD $)</label>
                    <input
                      type="number"
                      value={editPricing.startingPriceUsd}
                      onChange={(e) => setEditPricing({ ...editPricing, startingPriceUsd: Number(e.target.value) })}
                      style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff' }}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>Starting Price (INR ₹)</label>
                    <input
                      type="number"
                      value={editPricing.startingPriceInr}
                      onChange={(e) => setEditPricing({ ...editPricing, startingPriceInr: Number(e.target.value) })}
                      style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff' }}
                      required
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '18px' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>Included Features (One per line)</label>
                  <textarea
                    rows={5}
                    value={editPricing.includedFeaturesText}
                    onChange={(e) => setEditPricing({ ...editPricing, includedFeaturesText: e.target.value })}
                    style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff' }}
                    required
                  />
                </div>

                <button type="submit" className="btn-portal-primary">
                  <i className="fas fa-check"></i> Update Service Rates
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: KANBAN DRAG & DROP DELEGATION */}
        {/* ========================================================================= */}
        {activeTab === 'kanban' && (
          <div className="portal-card">
            <div className="portal-card-header" style={{ marginBottom: '16px' }}>
              <div>
                <h2 className="portal-card-title">
                  <i className="fas fa-table-columns" style={{ color: '#0066ff' }}></i>
                  Enterprise Drag &amp; Drop Task Delegation Board
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                  Drag any task card to assign to Sales, Operations, Accounts, HR, Dev, or Quant Core
                </p>
              </div>
            </div>

            <TaskKanbanBoard
              tasks={tasks}
              canDelegate={true}
              onTaskUpdated={(updated) => {
                setTasks((prev) => prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t)));
              }}
            />
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: LIVE TEAM CHAT */}
        {/* ========================================================================= */}
        {activeTab === 'team-chat' && user && (
          <div style={{ marginBottom: '32px' }}>
            <TeamChatWidget currentUser={user} defaultChannel="general" />
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 6: PROMOTIONAL POPUPS STUDIO WITH IMAGE UPLOAD */}
        {/* ========================================================================= */}
        {activeTab === 'popups' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '24px' }}>
            <div className="portal-card">
              <div className="portal-card-header" style={{ flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h2 className="portal-card-title">
                    <i className="fas fa-bullhorn" style={{ color: '#0066ff' }}></i>
                    Promo Popup Studio &amp; Image Manager
                  </h2>
                  <div style={{ marginTop: '4px' }}>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: '12px',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        background: newPopup.isActive ? 'rgba(16, 185, 129, 0.15)' : 'rgba(148, 163, 184, 0.15)',
                        color: newPopup.isActive ? '#10b981' : '#94a3b8',
                      }}
                    >
                      {newPopup.isActive ? '🟢 Active & Live on Site' : '⚪ Paused (Hidden)'}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={() => setNewPopup({ ...newPopup, isActive: !newPopup.isActive })}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      background: newPopup.isActive ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                      color: newPopup.isActive ? '#ef4444' : '#10b981',
                      border: newPopup.isActive ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(16, 185, 129, 0.3)',
                    }}
                  >
                    {newPopup.isActive ? 'Pause' : 'Activate'}
                  </button>

                  <a
                    href="/?preview_promo=true"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      color: '#38bdf8',
                      background: 'rgba(0, 102, 255, 0.1)',
                      border: '1px solid rgba(0, 102, 255, 0.3)',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    <i className="fas fa-external-link-alt"></i> Preview on Site
                  </a>
                </div>
              </div>

              <form onSubmit={handleSavePopup}>
                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '4px', fontWeight: 600 }}>Headline Title *</label>
                  <input
                    type="text"
                    placeholder="e.g. 2026 Enterprise Architecture Strategy Session"
                    value={newPopup.title}
                    onChange={(e) => setNewPopup({ ...newPopup, title: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '8px', color: '#fff' }}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '4px', fontWeight: 600 }}>Subtitle</label>
                    <input
                      type="text"
                      placeholder="e.g. Guaranteed 30-Min Strategy Call"
                      value={newPopup.subtitle}
                      onChange={(e) => setNewPopup({ ...newPopup, subtitle: e.target.value })}
                      style={{ width: '100%', padding: '10px 12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '8px', color: '#fff' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '4px', fontWeight: 600 }}>Badge Text</label>
                    <input
                      type="text"
                      placeholder="e.g. STRICT 5 SLOTS / DAY"
                      value={newPopup.badgeText}
                      onChange={(e) => setNewPopup({ ...newPopup, badgeText: e.target.value })}
                      style={{ width: '100%', padding: '10px 12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '8px', color: '#fff' }}
                    />
                  </div>
                </div>

                {/* Banner Image Upload & URL */}
                <div style={{ marginBottom: '16px', padding: '14px', background: 'rgba(0,102,255,0.06)', borderRadius: '10px', border: '1px dashed rgba(0,102,255,0.3)' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#38bdf8', marginBottom: '6px', fontWeight: 700 }}>
                    <i className="fas fa-image" style={{ marginRight: '6px' }}></i> Upload Banner Image or Paste URL
                  </label>
                  
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px' }}>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePopupImageUpload}
                      style={{ fontSize: '0.8rem', color: '#cbd5e1' }}
                    />
                  </div>

                  <input
                    type="text"
                    placeholder="Or enter public image URL (e.g. /assets/banner.jpg)"
                    value={newPopup.bannerImage}
                    onChange={(e) => setNewPopup({ ...newPopup, bannerImage: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: '#fff', fontSize: '0.8rem' }}
                  />

                  {newPopup.bannerImage && (
                    <div style={{ marginTop: '10px', position: 'relative', display: 'inline-block' }}>
                      <img src={newPopup.bannerImage} alt="Preview" style={{ height: '70px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.2)' }} />
                      <button
                        type="button"
                        onClick={() => setNewPopup({ ...newPopup, bannerImage: '' })}
                        style={{ position: 'absolute', top: -5, right: -5, background: '#ef4444', color: '#fff', border: 'none', borderRadius: '50%', width: '18px', height: '18px', fontSize: '10px', cursor: 'pointer' }}
                      >
                        ×
                      </button>
                    </div>
                  )}
                </div>

                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '4px', fontWeight: 600 }}>Highlights / Bullet List (One per line)</label>
                  <textarea
                    rows={3}
                    value={newPopup.bulletList}
                    onChange={(e) => setNewPopup({ ...newPopup, bulletList: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '8px', color: '#fff', fontSize: '0.85rem' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '18px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '4px', fontWeight: 600 }}>CTA Button Text</label>
                    <input
                      type="text"
                      value={newPopup.ctaText}
                      onChange={(e) => setNewPopup({ ...newPopup, ctaText: e.target.value })}
                      style={{ width: '100%', padding: '10px 12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '8px', color: '#fff', fontSize: '0.85rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '4px', fontWeight: 600 }}>CTA Link</label>
                    <input
                      type="text"
                      value={newPopup.ctaLink}
                      onChange={(e) => setNewPopup({ ...newPopup, ctaLink: e.target.value })}
                      style={{ width: '100%', padding: '10px 12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '8px', color: '#fff', fontSize: '0.85rem' }}
                    />
                  </div>
                </div>

                <button type="submit" className="btn-portal-primary" style={{ width: '100%', padding: '12px' }}>
                  <i className="fas fa-bullhorn"></i> Broadcast Campaign Banner Live
                </button>
              </form>
            </div>

            {/* Live Interactive Preview Card */}
            <div className="portal-card" style={{ background: 'rgba(11, 16, 26, 0.95)' }}>
              <div className="portal-card-header">
                <h3 className="portal-card-title" style={{ fontSize: '0.9rem', color: '#10b981' }}>
                  <i className="fas fa-eye"></i> Live Visitor Preview
                </h3>
                <span className="live-beacon"></span>
              </div>

              <div style={{ padding: '16px', background: 'linear-gradient(135deg, #07111f, #0c1a30)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)' }}>
                <span style={{ fontSize: '0.65rem', padding: '2px 8px', borderRadius: '20px', background: 'rgba(0,102,255,0.2)', color: '#38bdf8', fontWeight: 800, textTransform: 'uppercase' }}>
                  {newPopup.badgeText || 'ANNOUNCEMENT'}
                </span>

                {newPopup.bannerImage && (
                  <div style={{ marginTop: '10px', borderRadius: '8px', overflow: 'hidden', maxHeight: '110px' }}>
                    <img src={newPopup.bannerImage} alt="Banner" style={{ width: '100%', height: 'auto', maxHeight: '260px', objectFit: 'contain', display: 'block' }} />
                  </div>
                )}

                <h4 style={{ fontSize: '1.15rem', color: '#fff', margin: '10px 0 6px' }}>
                  {newPopup.title || 'Your Headline Here'}
                </h4>
                <p style={{ fontSize: '0.78rem', color: '#94a3b8', margin: '0 0 12px' }}>
                  {newPopup.subtitle || 'Your subtitle message'}
                </p>

                <div style={{ padding: '10px', background: 'rgba(255,255,255,0.04)', borderRadius: '8px', marginBottom: '14px' }}>
                  {newPopup.bulletList.split('\n').filter(Boolean).map((b, i) => (
                    <div key={i} style={{ fontSize: '0.75rem', color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                      <i className="fas fa-check" style={{ color: '#0066ff', fontSize: '0.7rem' }}></i> {b}
                    </div>
                  ))}
                </div>

                <div style={{ textAlign: 'center', background: '#0066ff', color: '#fff', padding: '8px', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 700 }}>
                  {newPopup.ctaText || 'Claim Offer'} →
                </div>
              </div>
            </div>
          </div>
        )}
        {activeTab === 'client-projects' && (
          <div style={{ marginBottom: '32px' }}>
            <ProjectDeliveryManager
              currentUserRole={user?.role}
              currentUserDepartment={user?.department}
              onDataChanged={() => loadQuotes()}
            />
          </div>
        )}

        {activeTab === 'client-billing' && (
          <div style={{ marginBottom: '32px' }}>
            <BillingInvoicesManager
              currentUserRole={user?.role}
              currentUserDepartment={user?.department}
            />
          </div>
        )}
        <PortalPoweredByFooter />
      </main>
      <InPanelMeetingModal
        isOpen={Boolean(activeMeeting)}
        onClose={() => setActiveMeeting(null)}
        title={activeMeeting?.title || 'SapCod Live Meeting'}
        meetingLink={activeMeeting?.link || ''}
        participantName={user?.fullName || 'SapCod Manager'}
      />
    </div>
  );
}
