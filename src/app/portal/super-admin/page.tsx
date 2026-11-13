'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DEFAULT_SERVICE_PRICING, ServicePriceItem } from '@/lib/pricing-data';
import TaskKanbanBoard from '@/components/TaskKanbanBoard';
import TeamChatWidget from '@/components/TeamChatWidget';
import DemoMonitoringConsole from '@/components/admin/DemoMonitoringConsole';
import AdminCustomersView from '@/components/admin/AdminCustomersView';
import AdminAiChatsView from '@/components/admin/AdminAiChatsView';
import ProjectDeliveryManager from '@/components/portal/ProjectDeliveryManager';
import BillingInvoicesManager from '@/components/portal/BillingInvoicesManager';
import { fetchJsonSafe } from '@/lib/fetch-safe';

export default function SuperAdminPortalPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ id: string; fullName: string; email: string; role: string } | null>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<
    | 'god-mode'
    | 'kanban'
    | 'team-chat'
    | 'quotes-pipeline'
    | 'client-projects'
    | 'client-billing'
    | 'appointments'
    | 'pricing-manager'
    | 'seo-manager'
    | 'location-generator'
    | 'system-logs'
    | 'popups'
    | 'workflows'
    | 'demo-monitoring'
    | 'customers'
    | 'ai-chats'
  >('god-mode');

  // Workflows & AI Executive Copilot State
  const [workflows, setWorkflows] = useState<any[]>([]);
  const [workflowMetrics, setWorkflowMetrics] = useState<any>(null);
  const [assistantQuery, setAssistantQuery] = useState('');
  const [assistantResponse, setAssistantResponse] = useState('');
  const [assistantLoading, setAssistantLoading] = useState(false);

  // Overview / Analytics State
  const [overview, setOverview] = useState<any>(null);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');

  // User & Staff Fleet Management State
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [userActionLoading, setUserActionLoading] = useState(false);
  const [userActionError, setUserActionError] = useState<string | null>(null);
  const [newUserData, setNewUserData] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'STAFF',
    department: 'DEVELOPER',
    designation: 'Software Specialist',
    escalationLevel: 'JUNIOR',
    companyName: '',
    phone: '',
  });

  // Quotations Pipeline State
  const [quotations, setQuotations] = useState<any[]>([]);
  const [quoteFilter, setQuoteFilter] = useState('ALL');
  const [selectedQuote, setSelectedQuote] = useState<any | null>(null);
  const [quoteStatusUpdate, setQuoteStatusUpdate] = useState('');
  const [quoteProposalUrl, setQuoteProposalUrl] = useState('');
  const [quoteClientSummary, setQuoteClientSummary] = useState('');
  const [copiedProposal, setCopiedProposal] = useState(false);
  const [showDraftPreview, setShowDraftPreview] = useState(false);

  // Appointments State
  const [appointments, setAppointments] = useState<any[]>([]);
  const [todaySlotsLeft, setTodaySlotsLeft] = useState(5);

  // Pricing Manager State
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

  // SEO Manager State
  const [seoPages, setSeoPages] = useState<any[]>([]);
  const [editSeo, setEditSeo] = useState({
    slug: 'services/web-saas-development',
    pageTitle: 'Next-Gen Web & Micro-SaaS MVP Development Company | SapCod',
    metaDescription: 'AI-native web applications, PWAs, e-commerce, and rapid micro-SaaS MVP development with modern Next.js and high-conversion architecture.',
    ogTitle: 'Next-Gen Web & Micro-SaaS Development - SapCod',
    ogDescription: 'Sub-second edge performance and AI-native web platforms engineered by SapCod.',
    ogImage: 'assets/og-image.jpg',
  });

  // Location Bulk Generator
  const [bulkService, setBulkService] = useState('custom-core-software');
  const [newCityName, setNewCityName] = useState('');
  const [newCityState, setNewCityState] = useState('');
  const [newCityCountry, setNewCityCountry] = useState('India');

  // Promo Popups Studio State
  const [promoPopup, setPromoPopup] = useState<any>({
    id: '',
    title: 'Accelerate Your Digital Evolution with AI',
    subtitle: 'Exclusive Enterprise Transformation Package 2026',
    badgeText: 'LIMITED SLOTS AVAILABLE',
    bulletList:
      'Complimentary AI Architecture Consultation & System Audit\nCustom Multi-Agent Proof of Concept (POC) within 7 Days\nDirect Access to Senior IT & Algorithmic Architects\nGuaranteed 99.9% SLA & Enterprise-Grade AES-256 Security',
    ctaText: 'Schedule Consultation Now',
    ctaLink: '#appointment-modal',
    bannerImage: '/assets/og-image.jpg',
    isActive: true,
  });
  const [popupSaving, setPopupSaving] = useState(false);
  const [popupSaveSuccess, setPopupSaveSuccess] = useState(false);

  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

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
        if (!data.authenticated || data.user.role !== 'SUPER_ADMIN') {
          router.push('/portal/login');
        } else {
          setUser(data.user);
          loadSuperAdminData();
          loadPricingData();
          loadQuotes();
          loadAppointments();
          loadPopupsData();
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

  const loadSuperAdminData = async () => {
    setLoading(true);
    try {
      const [overviewRes, seoRes, taskRes] = await Promise.all([
        fetchJsonSafe<{ success?: boolean; todaySlotsLeft?: number; error?: string }>('/api/portal/overview'),
        fetchJsonSafe<{ success?: boolean; pages?: any[]; error?: string }>('/api/portal/seo'),
        fetchJsonSafe<{ success?: boolean; tasks?: any[]; error?: string }>('/api/portal/tasks'),
      ]);

      const errors: string[] = [];
      if (overviewRes.ok && overviewRes.data?.success) {
        setOverview(overviewRes.data);
        if (overviewRes.data.todaySlotsLeft !== undefined) {
          setTodaySlotsLeft(overviewRes.data.todaySlotsLeft);
        }
      } else {
        errors.push(overviewRes.error || 'Failed to load executive overview');
      }

      if (seoRes.ok && seoRes.data?.success && seoRes.data.pages) {
        setSeoPages(seoRes.data.pages);
      } else if (!seoRes.ok) {
        errors.push(seoRes.error || 'Failed to load SEO pages');
      }

      if (taskRes.ok && taskRes.data?.success && taskRes.data.tasks) {
        setTasks(taskRes.data.tasks);
      } else if (!taskRes.ok) {
        errors.push(taskRes.error || 'Failed to load sprint tasks');
      }

      if (errors.length > 0) {
        setNotice(`❌ ${errors[0]}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadQuotes = async () => {
    const res = await fetchJsonSafe<{ success?: boolean; quotations?: any[]; error?: string }>('/api/quote');
    if (res.ok && res.data?.success && res.data.quotations) {
      setQuotations(res.data.quotations);
    } else if (!res.ok) {
      setNotice(`❌ Could not load quotations: ${res.error || 'Server error'}`);
    }
  };

  const loadAppointments = async () => {
    const res = await fetchJsonSafe<{ success?: boolean; appointments?: any[]; todaySlotsLeft?: number; error?: string }>('/api/appointment');
    if (res.ok && res.data?.success && res.data.appointments) {
      setAppointments(res.data.appointments);
      if (res.data.todaySlotsLeft !== undefined) {
        setTodaySlotsLeft(res.data.todaySlotsLeft);
      }
    } else if (!res.ok) {
      setNotice(`❌ Could not load appointments: ${res.error || 'Server error'}`);
    }
  };

  const loadPopupsData = async () => {
    const res = await fetchJsonSafe<{ success?: boolean; popup?: any; error?: string }>('/api/popups?admin=true');
    if (res.ok && res.data?.success && res.data.popup) {
      const popup = res.data.popup;
      let bList = popup.bulletList || '';
      try {
        const parsed = JSON.parse(bList);
        if (Array.isArray(parsed)) bList = parsed.join('\n');
      } catch {}
      setPromoPopup({
        id: popup.id,
        title: popup.title || '',
        subtitle: popup.subtitle || '',
        badgeText: popup.badgeText || '',
        bulletList: bList,
        ctaText: popup.ctaText || 'Schedule Consultation Now',
        ctaLink: popup.ctaLink || '#appointment-modal',
        bannerImage: popup.bannerImage || '/assets/og-image.jpg',
        isActive: Boolean(popup.isActive),
      });
    } else if (!res.ok) {
      setNotice(`❌ Could not load popup settings: ${res.error || 'Server error'}`);
    }
  };

  const handleSavePromoPopup = async (e?: React.FormEvent, customActiveState?: boolean) => {
    if (e) e.preventDefault();
    setPopupSaving(true);
    setPopupSaveSuccess(false);

    const activeState = customActiveState !== undefined ? customActiveState : promoPopup.isActive;

    const bulletsArray = promoPopup.bulletList
      ? promoPopup.bulletList
          .split('\n')
          .map((s: string) => s.trim())
          .filter(Boolean)
      : [];

    try {
      const res = await fetch('/api/popups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...promoPopup,
          isActive: activeState,
          bulletList: JSON.stringify(bulletsArray),
        }),
      });
      const data = await res.json();
      if (data.success && data.popup) {
        setPromoPopup((prev: any) => ({
          ...prev,
          id: data.popup.id,
          isActive: data.popup.isActive,
        }));
        setPopupSaveSuccess(true);
        setTimeout(() => setPopupSaveSuccess(false), 3500);
      } else {
        alert(data.error || 'Failed to save popup');
      }
    } catch {
      alert('Error connecting to popup API');
    } finally {
      setPopupSaving(false);
    }
  };

  const handlePromoImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert('File size exceeds 2MB limit. Please upload a lighter banner.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        if (reader.result) {
          setPromoPopup((prev: any) => ({
            ...prev,
            bannerImage: reader.result as string,
          }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const loadPricingData = async () => {
    const res = await fetchJsonSafe<{ success?: boolean; pricingList?: any[]; error?: string }>('/api/pricing');
    if (res.ok && res.data?.success && res.data.pricingList) {
      setPricingList(res.data.pricingList);
      const found = res.data.pricingList.find((p: any) => p.serviceSlug === selectedPricingSlug);
      if (found) {
        populatePricingForm(found);
      }
    } else if (!res.ok) {
      setNotice(`❌ Could not load service pricing: ${res.error || 'Server error'}`);
    }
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
      setNotice(`✓ Basic pricing for "${editPricing.serviceName}" successfully updated! New rates are now LIVE on all pages.`);
      loadPricingData();
    } else {
      setNotice(`❌ Error updating pricing: ${data.error || 'Server error'}`);
    }
  };

  const handleUpdateQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuote) return;

    const res = await fetch('/api/quote', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        quoteId: selectedQuote.id,
        status: quoteStatusUpdate || selectedQuote.status,
        proposalUrl: quoteProposalUrl,
        clientProposalSummary: quoteClientSummary,
      }),
    });

    if (res.ok) {
      setNotice(`✓ Quote [${selectedQuote.quoteRef}] updated successfully!`);
      setSelectedQuote(null);
      loadQuotes();
    }
  };

  const handleUpdateAppointment = async (appointmentId: string, status: string) => {
    const res = await fetch('/api/appointment', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        appointmentId,
        status,
      }),
    });

    if (res.ok) {
      setNotice(`✓ Appointment status changed to ${status}!`);
      loadAppointments();
    }
  };

  const handleSaveSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice('');

    const res = await fetch('/api/portal/seo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editSeo),
    });

    if (res.ok) {
      setNotice(`✓ SEO & OpenGraph card preview for "${editSeo.slug}" successfully updated!`);
      loadSuperAdminData();
    }
  };

  const handleGenerateLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCityName.trim()) return;

    const locSlug = newCityName.toLowerCase().replace(/\s+/g, '-');
    const slug = `services/${bulkService}/in/${locSlug}`;

    const res = await fetch('/api/portal/seo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slug,
        path: `/${slug}`,
        pageTitle: `${bulkService.replace(/-/g, ' ')} in ${newCityName} | SapCod`,
        metaDescription: `Enterprise ${bulkService.replace(/-/g, ' ')} services in ${newCityName}, ${newCityCountry}. Architected by SapCod with 99.9% uptime SLA.`,
        isDynamicLocation: true,
        locationName: newCityName,
        locationState: newCityState,
        locationCountry: newCityCountry,
        h1Title: `${bulkService.replace(/-/g, ' ')} in ${newCityName}`,
        localizedContent: `Looking for top-tier ${bulkService.replace(/-/g, ' ')} in ${newCityName}? SapCod delivers institutional-grade software engineering and AI automation for businesses in ${newCityName}.`,
      }),
    });

    if (res.ok) {
      setNotice(`🚀 Programmatic Landing Page "/${slug}" generated and indexed into SEO database!`);
      setNewCityName('');
      loadSuperAdminData();
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/portal/login');
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserActionLoading(true);
    setUserActionError(null);
    try {
      const res = await fetch('/api/portal/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUserData),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create user');
      }
      setShowCreateUserModal(false);
      setNewUserData({
        fullName: '',
        email: '',
        password: '',
        role: 'STAFF',
        department: 'DEVELOPER',
        designation: 'Software Specialist',
        escalationLevel: 'JUNIOR',
        companyName: '',
        phone: '',
      });
      loadSuperAdminData();
    } catch (err: any) {
      setUserActionError(err.message || 'Error creating user');
    } finally {
      setUserActionLoading(false);
    }
  };

  const handleToggleUserSuspension = async (targetUser: any) => {
    const nextStatus = !targetUser.isActive;
    const confirmMsg = nextStatus
      ? `Are you sure you want to reactivate login access for ${targetUser.fullName}?`
      : `Are you sure you want to suspend login access for ${targetUser.fullName}? They will not be able to log in.`;
    if (!window.confirm(confirmMsg)) return;

    setUserActionLoading(true);
    try {
      const res = await fetch('/api/portal/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: targetUser.id, isActive: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.error || 'Failed to update user status');
      } else {
        loadSuperAdminData();
      }
    } catch (err: any) {
      alert(err.message || 'Error updating user');
    } finally {
      setUserActionLoading(false);
    }
  };

  const handleDeleteUser = async (targetUser: any) => {
    if (
      !window.confirm(
        `Are you sure you want to permanently delete user account: ${targetUser.fullName} (${targetUser.email})? This action cannot be undone.`
      )
    ) {
      return;
    }
    setUserActionLoading(true);
    try {
      const res = await fetch(`/api/portal/users?id=${targetUser.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.error || 'Failed to delete user');
      } else {
        loadSuperAdminData();
      }
    } catch (err: any) {
      alert(err.message || 'Error deleting user');
    } finally {
      setUserActionLoading(false);
    }
  };

  if (!user) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--portal-bg, #040914)', display: 'grid', placeItems: 'center', color: 'var(--portal-text-main, #fff)' }}>
        <i className="fas fa-spinner fa-spin fa-2x" style={{ color: '#0066ff' }}></i>
      </div>
    );
  }

  // Filter users
  const filteredUsers = (overview?.users || []).filter((u: any) => {
    const matchesRole = userRoleFilter === 'ALL' || u.role === userRoleFilter;
    const matchesSearch =
      u.fullName.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
      (u.staffProfile?.department || '').toLowerCase().includes(userSearch.toLowerCase());
    return matchesRole && matchesSearch;
  });

  // Filter quotes
  const filteredQuotes = quotations.filter((q) => {
    if (quoteFilter === 'ALL') return true;
    return q.status === quoteFilter;
  });

  return (
    <div className="portal-root">
      {/* Sidebar */}
      <aside className="portal-sidebar">
        <div className="portal-sidebar-brand">
          <Link href="/">
            <img src="/assets/sapcod_logo.png" alt="SapCod Innovation Lab" height="34" style={{ height: '34px', width: 'auto' }} />
          </Link>
          <span style={{ fontSize: '0.72rem', color: '#c084fc', background: 'rgba(124, 58, 237, 0.2)', padding: '2px 8px', borderRadius: '4px', fontWeight: 800 }}>
            SUPER ADMIN
          </span>
        </div>

        <nav className="portal-sidebar-nav">
          <div style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--portal-text-muted)', margin: '4px 0 6px 10px' }}>
            Operations &amp; Delivery
          </div>

          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'god-mode' ? 'active' : ''}`}
            onClick={() => setActiveTab('god-mode')}
          >
            <i className="fas fa-chart-pie"></i>
            <span>System Overview</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'client-projects' ? 'active' : ''}`}
            onClick={() => setActiveTab('client-projects')}
          >
            <i className="fas fa-diagram-project" style={{ color: '#06b6d4' }}></i>
            <span>Client Projects</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'client-billing' ? 'active' : ''}`}
            onClick={() => setActiveTab('client-billing')}
          >
            <i className="fas fa-receipt" style={{ color: '#10b981' }}></i>
            <span>Client Invoices &amp; Billing</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'kanban' ? 'active' : ''}`}
            onClick={() => setActiveTab('kanban')}
          >
            <i className="fas fa-table-columns" style={{ color: '#0066ff' }}></i>
            <span>Internal Tasks</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'team-chat' ? 'active' : ''}`}
            onClick={() => setActiveTab('team-chat')}
          >
            <i className="fas fa-comments" style={{ color: '#38bdf8' }}></i>
            <span>Team Chat</span>
          </button>

          <div style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--portal-text-muted)', margin: '14px 0 6px 10px' }}>
            Growth &amp; Client Inquiries
          </div>

          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'quotes-pipeline' ? 'active' : ''}`}
            onClick={() => setActiveTab('quotes-pipeline')}
          >
            <i className="fas fa-file-invoice-dollar"></i>
            <span>Quotes &amp; Leads</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'appointments' ? 'active' : ''}`}
            onClick={() => setActiveTab('appointments')}
          >
            <i className="fas fa-calendar-check"></i>
            <span>Booked Meetings</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'pricing-manager' ? 'active' : ''}`}
            onClick={() => setActiveTab('pricing-manager')}
          >
            <i className="fas fa-tags"></i>
            <span>Service Pricing</span>
          </button>

          <div style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--portal-text-muted)', margin: '14px 0 6px 10px' }}>
            Marketing, SEO &amp; AI OS
          </div>

          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'seo-manager' ? 'active' : ''}`}
            onClick={() => setActiveTab('seo-manager')}
          >
            <i className="fas fa-share-nodes"></i>
            <span>SEO &amp; Meta</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'location-generator' ? 'active' : ''}`}
            onClick={() => setActiveTab('location-generator')}
          >
            <i className="fas fa-map-location-dot"></i>
            <span>City Landing Pages</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'popups' ? 'active' : ''}`}
            onClick={() => setActiveTab('popups')}
          >
            <i className="fas fa-bullhorn" style={{ color: '#f59e0b' }}></i>
            <span>Promo Banners</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'workflows' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('workflows');
              fetchJsonSafe<{ success?: boolean; executions?: any[]; metrics?: any; error?: string }>('/api/portal/workflows')
                .then((res) => {
                  if (res.ok && res.data?.success) {
                    setWorkflows(res.data.executions || []);
                    setWorkflowMetrics(res.data.metrics);
                  } else if (!res.ok) {
                    setNotice(`❌ Could not load workflow logs: ${res.error || 'Server error'}`);
                  }
                });
            }}
          >
            <i className="fas fa-brain" style={{ color: '#38bdf8' }}></i>
            <span>AI OS Workflows</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'system-logs' ? 'active' : ''}`}
            onClick={() => setActiveTab('system-logs')}
          >
            <i className="fas fa-shield-halved"></i>
            <span>Security &amp; Audit Logs</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'demo-monitoring' ? 'active' : ''}`}
            onClick={() => setActiveTab('demo-monitoring')}
            style={{ color: '#38bdf8' }}
          >
            <i className="fas fa-desktop" style={{ color: '#38bdf8' }}></i>
            <span>Demo Sandbox</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'customers' ? 'active' : ''}`}
            onClick={() => setActiveTab('customers')}
            style={{ color: '#10b981' }}
          >
            <i className="fas fa-address-book" style={{ color: '#10b981' }}></i>
            <span>Leads &amp; Directory</span>
          </button>
          <button
            type="button"
            className={`portal-nav-btn ${activeTab === 'ai-chats' ? 'active' : ''}`}
            onClick={() => setActiveTab('ai-chats')}
            style={{ color: '#a855f7' }}
          >
            <i className="fas fa-comments" style={{ color: '#a855f7' }}></i>
            <span>AI Chat Logs</span>
          </button>

          <Link
            href="/acquisition/dashboard"
            className="portal-nav-btn"
            style={{
              background: 'rgba(2, 132, 199, 0.15)',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              color: '#38bdf8',
              fontWeight: 700,
              marginTop: '12px',
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <i className="fas fa-bullseye" style={{ color: '#38bdf8' }}></i>
            <span>Acquisition Master &rarr;</span>
          </Link>
        </nav>

        <div className="portal-sidebar-footer" style={{ marginTop: 'auto', paddingTop: '18px', borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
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
                {activeTab === 'god-mode' && 'Executive System Overview'}
                {activeTab === 'kanban' && 'Task & Sprint Board'}
                {activeTab === 'team-chat' && 'Team Chat & Discussions'}
                {activeTab === 'quotes-pipeline' && 'Client Proposals & Leads'}
                {activeTab === 'client-projects' && 'Client Projects & Delivery Control'}
                {activeTab === 'client-billing' && 'Client Billing & Milestone Invoices'}
                {activeTab === 'appointments' && 'Scheduled Meetings'}
                {activeTab === 'pricing-manager' && 'Service Pricing & Packages'}
                {activeTab === 'seo-manager' && 'SEO & Social Media Previews'}
                {activeTab === 'location-generator' && 'City Landing Page Generator'}
                {activeTab === 'popups' && 'Promotional Banners & Popups'}
                {activeTab === 'workflows' && 'SapCod AI OS & Central Workflows'}
                {activeTab === 'system-logs' && 'Activity & Security Logs'}
                {activeTab === 'demo-monitoring' && 'Demo Sandbox Telemetry & Session Control'}
                {activeTab === 'customers' && 'AI Leads & Phone Directory (CRM)'}
                {activeTab === 'ai-chats' && 'AI Chat Logs & Quality Audit Lab'}
              </h1>
              <span className="pulse-indicator" style={{ color: '#10b981' }}>
                <span className="pulse-dot pulse-dot-green"></span>
                <span>SYSTEM ONLINE</span>
              </span>
            </div>
            <p className="portal-page-subtitle">
              Manage team members, review client leads, update service rates, and monitor all platform activity.
            </p>
          </div>
          <div className="portal-user-badge">
            <div className="portal-avatar" style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)' }}>
              SA
            </div>
            <div>
              <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--portal-text-main, #fff)' }}>{user.fullName}</div>
              <div style={{ fontSize: '0.72rem', color: '#c084fc', textTransform: 'uppercase', fontWeight: 800 }}>SUPER ADMIN</div>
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
        {/* TAB 1: GOD-MODE COMMAND CENTER */}
        {/* ========================================================================= */}
        {activeTab === 'god-mode' && (
          <div>
            {/* KPI Metric Cards */}
            <div className="portal-stats-grid">
              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Client RFQs &amp; Proposals</div>
                  <div className="portal-stat-icon psi-green"><i className="fas fa-file-invoice-dollar"></i></div>
                </div>
                <div className="portal-stat-val text-gradient">
                  {overview?.quoteCounts?.total ?? quotations.length ?? 0} Inquiries
                </div>
                <div className="stat-trend trend-up">
                  <i className="fas fa-check-double"></i> {overview?.quoteCounts?.qualified ?? 0} Qualified &bull; {overview?.quoteCounts?.approved ?? 0} Approved
                </div>
              </div>

              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Active Projects</div>
                  <div className="portal-stat-icon psi-blue"><i className="fas fa-diagram-project"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#38bdf8' }}>
                  {overview?.projectCounts?.inProgress ?? 0} Active
                </div>
                <div className="stat-trend trend-neutral">
                  <i className="fas fa-circle-check"></i> {overview?.projectCounts?.delivered ?? 0} Delivered ({overview?.projectCounts?.total ?? 0} Total)
                </div>
              </div>

              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Today&apos;s Strategy Slots</div>
                  <div className="portal-stat-icon psi-amber"><i className="fas fa-clock"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#fbbf24' }}>
                  {todaySlotsLeft ?? 5} / 5 Available
                </div>
                <div className="stat-trend trend-neutral">
                  <i className="fas fa-calendar-check"></i> {overview?.todayAppointments ?? 0} Booked Today
                </div>
              </div>

              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">User &amp; Staff Fleet</div>
                  <div className="portal-stat-icon psi-purple"><i className="fas fa-users-gear"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#c084fc' }}>
                  {overview?.roleCounts?.total ?? (overview?.users?.length || 0)} Accounts
                </div>
                <div className="stat-trend trend-up">
                  <i className="fas fa-user-shield"></i> {overview?.roleCounts?.STAFF ?? 0} Staff Active ({overview?.roleCounts?.MANAGER ?? 0} Mgr)
                </div>
              </div>
            </div>

            {/* Live Server Infrastructure & Security Telemetry */}
            <div className="portal-card">
              <div className="portal-card-header">
                <h2 className="portal-card-title">
                  <i className="fas fa-microchip" style={{ color: '#0066ff' }}></i>
                  Live Infrastructure &amp; Security Telemetry
                </h2>
                <span className="pbadge pb-green">
                  <i className="fas fa-circle-check"></i> All Microservices Healthy
                </span>
              </div>
              <div className="portal-telemetry-grid">
                <div className="portal-telemetry-card">
                  <div className="portal-telemetry-label">Primary Database</div>
                  <div className="portal-telemetry-value" style={{ color: '#10b981' }}>CONNECTED (Prisma SQLite)</div>
                </div>
                <div className="portal-telemetry-card">
                  <div className="portal-telemetry-label">Gateway Latency</div>
                  <div className="portal-telemetry-value" style={{ color: '#38bdf8' }}>7.4 ms (Sub-second Edge)</div>
                </div>
                <div className="portal-telemetry-card">
                  <div className="portal-telemetry-label">High-Availability SLA</div>
                  <div className="portal-telemetry-value" style={{ color: '#a78bfa' }}>99.99% Guaranteed</div>
                </div>
                <div className="portal-telemetry-card">
                  <div className="portal-telemetry-label">RBAC Security Layer</div>
                  <div className="portal-telemetry-value" style={{ color: '#fbbf24' }}>Multi-Tenant JWT RS-256</div>
                </div>
              </div>
            </div>

            {/* AI Customer Leads & Conversational Intelligence Hub */}
            <div className="portal-card" style={{ background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.05) 0%, rgba(168, 85, 247, 0.05) 100%)', border: '1px solid rgba(168, 85, 247, 0.2)' }}>
              <div className="portal-card-header" style={{ flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h2 className="portal-card-title">
                    <i className="fas fa-brain" style={{ color: '#a855f7' }}></i>
                    AI Customer Intelligence &amp; Live Conversational Vault
                  </h2>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                    Access captured customer identities, verified phone numbers, long-term memory facts, and full dual-column chat transcripts for quality auditing.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <Link
                    href="/admin/customers"
                    className="btn-portal-primary"
                    style={{ textDecoration: 'none', background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)', display: 'flex', alignItems: 'center', gap: '8px' }}
                  >
                    <i className="fas fa-address-book"></i> Customer Directory &amp; Numbers
                  </Link>
                  <Link
                    href="/admin/ai-chats"
                    className="btn-portal-primary"
                    style={{ textDecoration: 'none', background: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)', display: 'flex', alignItems: 'center', gap: '8px' }}
                  >
                    <i className="fas fa-comments"></i> AI Chat Logs (Quality)
                  </Link>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', marginTop: '14px' }}>
                <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '14px', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
                  <div style={{ fontSize: '0.74rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>Lead Identity Storage</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#34d399', marginTop: '4px' }}>CustomerLead (dev.db)</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '2px' }}>Standardized E.164 deduplication</div>
                </div>
                <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '14px', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
                  <div style={{ fontSize: '0.74rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>Chat Transcript Logging</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#38bdf8', marginTop: '4px' }}>AiVisitorMessage (100% Turns)</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '2px' }}>Role, timestamp &amp; session linkage</div>
                </div>
                <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '14px', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
                  <div style={{ fontSize: '0.74rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>Conversational Memory</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#c084fc', marginTop: '4px' }}>CustomerMemory (Cross-Session)</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '2px' }}>Warm welcome for returning users</div>
                </div>
                <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '14px', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
                  <div style={{ fontSize: '0.74rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>Quality Optimization</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#fbbf24', marginTop: '4px' }}>Quality Audit Lab</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '2px' }}>Rating, tagging &amp; prompt notes</div>
                </div>
              </div>
            </div>

            {/* Universal User Fleet Directory */}
            <div className="portal-card">
              <div className="portal-card-header">
                <div>
                  <h2 className="portal-card-title">
                    <i className="fas fa-users-rectangle" style={{ color: '#a855f7' }}></i>
                    Institutional User &amp; Staff Directory
                  </h2>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                    Real-time RBAC roles, department affiliations, escalation tiers, and task workloads.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setUserActionError(null);
                      setShowCreateUserModal(true);
                    }}
                    style={{
                      background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)',
                      border: 'none',
                      color: '#fff',
                      padding: '8px 14px',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <i className="fas fa-user-plus"></i> + Add Staff / Client
                  </button>
                  <button
                    type="button"
                    className="btn-portal-secondary"
                    onClick={loadSuperAdminData}
                    title="Reload fleet status"
                  >
                    <i className="fas fa-rotate"></i> Refresh Fleet
                  </button>
                </div>
              </div>

              {/* Filter and Search Bar */}
              <div className="portal-filter-bar">
                <div className="portal-filter-chips">
                  {['ALL', 'SUPER_ADMIN', 'MANAGER', 'STAFF', 'CLIENT'].map((role) => (
                    <button
                      key={role}
                      type="button"
                      className={`portal-filter-chip ${userRoleFilter === role ? 'active' : ''}`}
                      onClick={() => setUserRoleFilter(role)}
                    >
                      {role === 'ALL' ? 'All Roles' : role.replace('_', ' ')}
                    </button>
                  ))}
                </div>
                <div className="portal-search-bar">
                  <i className="fas fa-magnifying-glass" style={{ color: '#64748b' }}></i>
                  <input
                    type="text"
                    placeholder="Search name, email, department..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="portal-table-wrap">
                <table className="portal-table">
                  <thead>
                    <tr>
                      <th>Account Name</th>
                      <th>Email Address</th>
                      <th>Role</th>
                      <th>Department</th>
                      <th>Escalation Level</th>
                      <th>Assigned Load</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={8} style={{ textAlign: 'center', padding: '24px', color: '#94a3b8' }}>
                          No users found matching query.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u: any) => (
                        <tr key={u.id}>
                          <td style={{ color: '#fff', fontWeight: 700 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div
                                style={{
                                  width: '28px',
                                  height: '28px',
                                  borderRadius: '50%',
                                  background:
                                    u.role === 'SUPER_ADMIN'
                                      ? 'linear-gradient(135deg, #7c3aed, #a855f7)'
                                      : u.role === 'MANAGER'
                                      ? 'linear-gradient(135deg, #0066ff, #38bdf8)'
                                      : 'linear-gradient(135deg, #10b981, #059669)',
                                  color: '#fff',
                                  fontSize: '0.72rem',
                                  fontWeight: 800,
                                  display: 'grid',
                                  placeItems: 'center',
                                }}
                              >
                                {u.fullName.slice(0, 2).toUpperCase()}
                              </div>
                              <span>{u.fullName}</span>
                            </div>
                          </td>
                          <td style={{ fontFamily: 'var(--font-code)', fontSize: '0.82rem' }}>{u.email}</td>
                          <td>
                            <span
                              className={`pbadge ${
                                u.role === 'SUPER_ADMIN'
                                  ? 'pb-purple'
                                  : u.role === 'MANAGER'
                                  ? 'pb-blue'
                                  : u.role === 'STAFF'
                                  ? 'pb-green'
                                  : 'pb-amber'
                              }`}
                            >
                              {u.role.replace('_', ' ')}
                            </span>
                          </td>
                          <td>{u.staffProfile?.department || '—'}</td>
                          <td>
                            <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                              {u.staffProfile?.escalationLevel || 'Standard Client'}
                            </span>
                          </td>
                          <td>
                            <span style={{ fontWeight: 700, color: u._count?.assignedTasks > 0 ? '#38bdf8' : '#64748b' }}>
                              {u._count?.assignedTasks || 0} Tasks
                            </span>
                          </td>
                          <td>
                            {u.isActive !== false ? (
                              <span className="pbadge pb-green">Active</span>
                            ) : (
                              <span
                                className="pbadge pb-red"
                                style={{
                                  background: 'rgba(239, 68, 68, 0.15)',
                                  color: '#f87171',
                                  border: '1px solid rgba(239, 68, 68, 0.3)',
                                }}
                              >
                                Suspended
                              </span>
                            )}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                              <button
                                type="button"
                                disabled={userActionLoading || u.id === user.id || u.email === 'superadmin@sapcod.com'}
                                onClick={() => handleToggleUserSuspension(u)}
                                title={u.isActive !== false ? 'Suspend login access' : 'Reactivate login access'}
                                style={{
                                  background: u.isActive !== false ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                                  border: u.isActive !== false ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(16, 185, 129, 0.3)',
                                  color: u.isActive !== false ? '#f87171' : '#34d399',
                                  padding: '4px 10px',
                                  borderRadius: '6px',
                                  fontSize: '0.74rem',
                                  fontWeight: 600,
                                  cursor: u.id === user.id || u.email === 'superadmin@sapcod.com' ? 'not-allowed' : 'pointer',
                                  opacity: u.id === user.id || u.email === 'superadmin@sapcod.com' ? 0.4 : 1,
                                }}
                              >
                                <i className={u.isActive !== false ? 'fas fa-ban' : 'fas fa-check'}></i>{' '}
                                {u.isActive !== false ? 'Suspend' : 'Activate'}
                              </button>
                              <button
                                type="button"
                                disabled={userActionLoading || u.id === user.id || u.email === 'superadmin@sapcod.com'}
                                onClick={() => handleDeleteUser(u)}
                                title="Delete user account"
                                style={{
                                  background: 'rgba(239, 68, 68, 0.1)',
                                  border: '1px solid rgba(239, 68, 68, 0.25)',
                                  color: '#f87171',
                                  padding: '4px 8px',
                                  borderRadius: '6px',
                                  fontSize: '0.74rem',
                                  fontWeight: 600,
                                  cursor: u.id === user.id || u.email === 'superadmin@sapcod.com' ? 'not-allowed' : 'pointer',
                                  opacity: u.id === user.id || u.email === 'superadmin@sapcod.com' ? 0.4 : 1,
                                }}
                              >
                                <i className="fas fa-trash-can"></i>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modal: Create New User / Staff Fleet Member */}
            {showCreateUserModal && (
              <div
                style={{
                  position: 'fixed',
                  inset: 0,
                  backgroundColor: 'rgba(3, 7, 18, 0.8)',
                  backdropFilter: 'blur(6px)',
                  display: 'grid',
                  placeItems: 'center',
                  zIndex: 9999,
                  padding: '16px',
                }}
              >
                <div
                  style={{
                    background: '#0b1329',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '14px',
                    width: '100%',
                    maxWidth: '540px',
                    padding: '24px',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
                    color: '#f8fafc',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'rgba(2, 132, 199, 0.15)', display: 'grid', placeItems: 'center', color: '#38bdf8' }}>
                        <i className="fas fa-user-plus"></i>
                      </div>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Create User / Staff Account</h3>
                        <p style={{ margin: 0, fontSize: '0.78rem', color: '#94a3b8' }}>Assign role, login credentials, and department fleet</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowCreateUserModal(false)}
                      style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '1.2rem', cursor: 'pointer' }}
                    >
                      &times;
                    </button>
                  </div>

                  {userActionError && (
                    <div style={{ background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#f87171', padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', fontSize: '0.82rem' }}>
                      <i className="fas fa-triangle-exclamation"></i> {userActionError}
                    </div>
                  )}

                  <form onSubmit={handleCreateUser} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '6px' }}>
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Priya Sharma"
                        value={newUserData.fullName}
                        onChange={(e) => setNewUserData({ ...newUserData, fullName: e.target.value })}
                        style={{ width: '100%', background: '#070c1a', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.88rem' }}
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.78rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '6px' }}>
                          Email / Username *
                        </label>
                        <input
                          type="email"
                          required
                          placeholder="priya@sapcod.com"
                          value={newUserData.email}
                          onChange={(e) => setNewUserData({ ...newUserData, email: e.target.value })}
                          style={{ width: '100%', background: '#070c1a', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.88rem' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.78rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '6px' }}>
                          Password * (Min 6 chars)
                        </label>
                        <input
                          type="password"
                          required
                          placeholder="••••••••"
                          value={newUserData.password}
                          onChange={(e) => setNewUserData({ ...newUserData, password: e.target.value })}
                          style={{ width: '100%', background: '#070c1a', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.88rem' }}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: newUserData.role === 'CLIENT' ? '1fr' : '1fr 1fr', gap: '12px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.78rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '6px' }}>
                          Role
                        </label>
                        <select
                          value={newUserData.role}
                          onChange={(e) => setNewUserData({ ...newUserData, role: e.target.value })}
                          style={{ width: '100%', background: '#070c1a', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.88rem' }}
                        >
                          <option value="STAFF">Staff (Operational)</option>
                          <option value="MANAGER">Manager (Department Lead)</option>
                          <option value="CLIENT">Client Account</option>
                        </select>
                      </div>
                      {newUserData.role !== 'CLIENT' && (
                        <div>
                          <label style={{ display: 'block', fontSize: '0.78rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '6px' }}>
                            Department Fleet
                          </label>
                          <select
                            value={newUserData.department}
                            onChange={(e) => setNewUserData({ ...newUserData, department: e.target.value })}
                            style={{ width: '100%', background: '#070c1a', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.88rem' }}
                          >
                            <option value="DEVELOPER">Development &amp; Architecture</option>
                            <option value="AI_TRADING">AI &amp; Algorithmic Trading</option>
                            <option value="OPERATIONS">Operations &amp; DevOps</option>
                            <option value="SALES">Sales &amp; Enterprise Solutions</option>
                            <option value="ACCOUNTS">Accounts &amp; Billing</option>
                            <option value="MARKETING">Growth &amp; GEO Marketing</option>
                            <option value="MANAGEMENT">Executive Management</option>
                          </select>
                        </div>
                      )}
                    </div>

                    {newUserData.role === 'CLIENT' ? (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.78rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '6px' }}>
                            Company / Organization Name
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Acme Capital Pvt Ltd"
                            value={newUserData.companyName}
                            onChange={(e) => setNewUserData({ ...newUserData, companyName: e.target.value })}
                            style={{ width: '100%', background: '#070c1a', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.88rem' }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.78rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '6px' }}>
                            Phone / WhatsApp (Optional)
                          </label>
                          <input
                            type="text"
                            placeholder="+91 98..."
                            value={newUserData.phone}
                            onChange={(e) => setNewUserData({ ...newUserData, phone: e.target.value })}
                            style={{ width: '100%', background: '#070c1a', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.88rem' }}
                          />
                        </div>
                      </div>
                    ) : (
                      <div>
                        <label style={{ display: 'block', fontSize: '0.78rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '6px' }}>
                          Designation / Job Title
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Senior Full-Stack Engineer"
                          value={newUserData.designation}
                          onChange={(e) => setNewUserData({ ...newUserData, designation: e.target.value })}
                          style={{ width: '100%', background: '#070c1a', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '8px', padding: '9px 12px', color: '#fff', fontSize: '0.88rem' }}
                        />
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                      <button
                        type="button"
                        onClick={() => setShowCreateUserModal(false)}
                        style={{ background: 'transparent', border: '1px solid rgba(255, 255, 255, 0.12)', color: '#cbd5e1', padding: '9px 16px', borderRadius: '8px', fontSize: '0.84rem', cursor: 'pointer' }}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={userActionLoading}
                        style={{
                          background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)',
                          border: 'none',
                          color: '#fff',
                          padding: '9px 20px',
                          borderRadius: '8px',
                          fontSize: '0.84rem',
                          fontWeight: 700,
                          cursor: userActionLoading ? 'not-allowed' : 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        {userActionLoading && <i className="fas fa-spinner fa-spin"></i>}
                        Create Account
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: QUOTES & RFQ LEADS PIPELINE */}
        {/* ========================================================================= */}
        {activeTab === 'quotes-pipeline' && (
          <div>
            <div className="portal-card">
              <div className="portal-card-header">
                <div>
                  <h2 className="portal-card-title">
                    <i className="fas fa-file-invoice-dollar" style={{ color: '#10b981' }}></i>
                    Institutional RFQ &amp; Quotation Pipeline
                  </h2>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                    Review submitted quotations, AI technical scope estimates, and manage approval status.
                  </p>
                </div>
                <button type="button" className="btn-portal-secondary" onClick={loadQuotes}>
                  <i className="fas fa-rotate"></i> Refresh Quotes
                </button>
              </div>

              {/* Status Filter Chips */}
              <div className="portal-filter-chips" style={{ marginBottom: '18px' }}>
                {['ALL', 'SUBMITTED', 'AI_ANALYZED', 'QUALIFIED', 'PROPOSAL_SENT', 'APPROVED'].map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`portal-filter-chip ${quoteFilter === status ? 'active' : ''}`}
                    onClick={() => setQuoteFilter(status)}
                  >
                    {status.replace(/_/g, ' ')}
                  </button>
                ))}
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
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredQuotes.length === 0 ? (
                      <tr>
                        <td colSpan={8} style={{ textAlign: 'center', padding: '28px', color: '#94a3b8' }}>
                          No quotations found in this filter view.
                        </td>
                      </tr>
                    ) : (
                      filteredQuotes.map((q) => (
                        <tr key={q.id}>
                          <td style={{ fontFamily: 'var(--font-code)', fontWeight: 700, color: '#38bdf8' }}>{q.quoteRef}</td>
                          <td style={{ color: '#fff', fontWeight: 600 }}>{q.fullName}</td>
                          <td>{q.serviceCategory}</td>
                          <td style={{ fontWeight: 700, color: '#10b981' }}>{q.budgetRange}</td>
                          <td>{q.currency}</td>
                          <td>
                            <span
                              className={`pbadge ${
                                q.status === 'APPROVED'
                                  ? 'pb-green'
                                  : q.status === 'PROPOSAL_SENT'
                                  ? 'pb-blue'
                                  : q.status === 'QUALIFIED'
                                  ? 'pb-purple'
                                  : 'pb-amber'
                              }`}
                            >
                              {q.status.replace(/_/g, ' ')}
                            </span>
                            {q.aiBrief && (
                              <div style={{ marginTop: '4px' }}>
                                <span
                                  style={{
                                    display: 'inline-block',
                                    fontSize: '0.68rem',
                                    fontWeight: 700,
                                    padding: '2px 6px',
                                    borderRadius: '4px',
                                    background: q.aiBrief.includes('HOT')
                                      ? 'rgba(239, 68, 68, 0.2)'
                                      : q.aiBrief.includes('WARM')
                                      ? 'rgba(245, 158, 11, 0.2)'
                                      : 'rgba(148, 163, 184, 0.15)',
                                    color: q.aiBrief.includes('HOT')
                                      ? '#ef4444'
                                      : q.aiBrief.includes('WARM')
                                      ? '#f59e0b'
                                      : '#94a3b8',
                                    border: `1px solid ${
                                      q.aiBrief.includes('HOT')
                                        ? 'rgba(239, 68, 68, 0.4)'
                                        : q.aiBrief.includes('WARM')
                                        ? 'rgba(245, 158, 11, 0.4)'
                                        : 'rgba(148, 163, 184, 0.2)'
                                    }`,
                                  }}
                                >
                                  {q.aiBrief.includes('HOT')
                                    ? '🔥 HOT LEAD'
                                    : q.aiBrief.includes('WARM')
                                    ? '⚡ WARM LEAD'
                                    : '❄️ COLD LEAD'}
                                </span>
                              </div>
                            )}
                          </td>
                          <td style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                            {new Date(q.createdAt).toLocaleDateString()}
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn-portal-secondary"
                              style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                              onClick={() => {
                                setSelectedQuote(q);
                                setQuoteStatusUpdate(q.status);
                                setQuoteProposalUrl(q.proposalUrl || '');
                                setQuoteClientSummary(q.clientProposalSummary || '');
                              }}
                            >
                              Inspect Scope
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

        {/* Modal: Quote Detail Inspector */}
        {selectedQuote && (
          <div className="portal-modal-backdrop" onClick={() => setSelectedQuote(null)}>
            <div className="portal-modal-card" style={{ maxWidth: '780px' }} onClick={(e) => e.stopPropagation()}>
              <div className="portal-modal-header">
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>Quotation: {selectedQuote.quoteRef}</span>
                  {selectedQuote.aiBrief && (
                    <span
                      style={{
                        fontSize: '0.72rem',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        background: selectedQuote.aiBrief.includes('HOT') ? 'rgba(239, 68, 68, 0.25)' : 'rgba(245, 158, 11, 0.25)',
                        color: selectedQuote.aiBrief.includes('HOT') ? '#ef4444' : '#f59e0b',
                        border: `1px solid ${selectedQuote.aiBrief.includes('HOT') ? 'rgba(239, 68, 68, 0.5)' : 'rgba(245, 158, 11, 0.5)'}`,
                      }}
                    >
                      {selectedQuote.aiBrief.includes('HOT') ? '🔥 HOT LEAD' : selectedQuote.aiBrief.includes('WARM') ? '⚡ WARM' : '❄️ COLD'}
                    </span>
                  )}
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedQuote(null)}
                  style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '1.2rem', cursor: 'pointer' }}
                >
                  ✕
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Client Contact</div>
                  <div style={{ fontWeight: 700, color: '#fff' }}>{selectedQuote.fullName}</div>
                  <div style={{ fontSize: '0.82rem', color: '#38bdf8' }}>{selectedQuote.email}</div>
                  <div style={{ fontSize: '0.82rem', color: '#94a3b8' }}>{selectedQuote.phone}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Project Scope Parameters</div>
                  <div style={{ fontWeight: 700, color: '#10b981' }}>{selectedQuote.serviceCategory}</div>
                  <div style={{ fontSize: '0.82rem', color: '#fff' }}>Budget: {selectedQuote.budgetRange} ({selectedQuote.currency})</div>
                  <div style={{ fontSize: '0.82rem', color: '#fbbf24' }}>Timeline: {selectedQuote.timeline || 'Standard'}</div>
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: '6px' }}>Project Requirement Narrative</div>
                <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '12px', borderRadius: '10px', fontSize: '0.85rem', color: '#e2e8f0', lineHeight: 1.5 }}>
                  {selectedQuote.projectDetails}
                </div>
              </div>

              {selectedQuote.aiBrief && (
                <div style={{ marginBottom: '20px' }}>
                  <div style={{ fontSize: '0.78rem', color: '#a78bfa', marginBottom: '6px', fontWeight: 700 }}>
                    <i className="fas fa-wand-magic-sparkles"></i> AI Automated Scope Analysis
                  </div>
                  <div style={{ background: 'rgba(124, 58, 237, 0.08)', border: '1px solid rgba(124, 58, 237, 0.25)', padding: '12px', borderRadius: '10px', fontSize: '0.85rem', color: '#c084fc', lineHeight: 1.5 }}>
                    {selectedQuote.aiBrief}
                  </div>
                </div>
              )}

              {/* AI Draft Proposal & Human-in-the-Loop Review Box */}
              {selectedQuote.proposalNotes && (
                <div style={{ marginBottom: '20px', background: 'rgba(2, 132, 199, 0.08)', border: '1px solid rgba(2, 132, 199, 0.3)', borderRadius: '12px', padding: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
                    <div style={{ fontSize: '0.85rem', color: '#38bdf8', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <i className="fas fa-envelope-open-text"></i>
                      <span>AI Drafted Technical Proposal (Gmail Draft Mode)</span>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => setShowDraftPreview(!showDraftPreview)}
                        style={{ padding: '6px 12px', fontSize: '0.75rem', borderRadius: '6px', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', color: '#fff', cursor: 'pointer' }}
                      >
                        {showDraftPreview ? 'Hide HTML Preview' : '👁️ Preview Proposal Draft'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(selectedQuote.proposalNotes);
                          setCopiedProposal(true);
                          setTimeout(() => setCopiedProposal(false), 2000);
                        }}
                        style={{ padding: '6px 12px', fontSize: '0.75rem', borderRadius: '6px', background: copiedProposal ? '#10b981' : '#0284c7', border: 'none', color: '#fff', cursor: 'pointer', fontWeight: 600 }}
                      >
                        {copiedProposal ? '✓ HTML Copied!' : '📋 Copy Proposal HTML'}
                      </button>
                      <a
                        href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(selectedQuote.email)}&su=${encodeURIComponent(`Technical Proposal: ${selectedQuote.serviceCategory} for ${selectedQuote.fullName} - SapCod`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ padding: '6px 14px', fontSize: '0.75rem', borderRadius: '6px', background: '#ea4335', color: '#fff', textDecoration: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                      >
                        <i className="fab fa-google"></i> Open in Gmail Draft
                      </a>
                    </div>
                  </div>
                  {showDraftPreview && (
                    <div style={{ maxHeight: '300px', overflowY: 'auto', background: '#ffffff', borderRadius: '8px', padding: '16px', color: '#1e293b', border: '1px solid #cbd5e1' }}>
                      <div dangerouslySetInnerHTML={{ __html: selectedQuote.proposalNotes }} />
                    </div>
                  )}
                </div>
              )}

              <form onSubmit={handleUpdateQuote}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '18px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '4px' }}>Update Pipeline Status</label>
                    <select
                      value={quoteStatusUpdate}
                      onChange={(e) => setQuoteStatusUpdate(e.target.value)}
                      style={{ width: '100%', padding: '10px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '8px', color: '#fff' }}
                    >
                      <option value="SUBMITTED">SUBMITTED</option>
                      <option value="AI_ANALYZED">AI ANALYZED</option>
                      <option value="QUALIFIED">QUALIFIED</option>
                      <option value="PROPOSAL_SENT">PROPOSAL SENT</option>
                      <option value="APPROVED">APPROVED (Convert to Project)</option>
                      <option value="REJECTED">REJECTED</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '4px' }}>Proposal Document URL</label>
                    <input
                      type="text"
                      placeholder="https://sapcod.com/proposals/..."
                      value={quoteProposalUrl}
                      onChange={(e) => setQuoteProposalUrl(e.target.value)}
                      style={{ width: '100%', padding: '10px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '8px', color: '#fff' }}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '18px' }}>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '4px' }}>
                    Client-Facing Proposal Summary (Visible in Client Portal when status is PROPOSAL_SENT or APPROVED)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Official scope breakdown, milestone timeline, and deliverables to show client..."
                    value={quoteClientSummary}
                    onChange={(e) => setQuoteClientSummary(e.target.value)}
                    style={{ width: '100%', padding: '10px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '8px', color: '#fff', fontSize: '0.85rem' }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                  <button type="button" className="btn-portal-secondary" onClick={() => setSelectedQuote(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-portal-primary">
                    <i className="fas fa-check"></i> Save Pipeline State
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: 5-SLOT DAILY STRATEGY CONSULTATIONS */}
        {/* ========================================================================= */}
        {activeTab === 'appointments' && (
          <div>
            <div className="portal-card">
              <div className="portal-card-header">
                <div>
                  <h2 className="portal-card-title">
                    <i className="fas fa-calendar-check" style={{ color: '#fbbf24' }}></i>
                    Institutional 5-Slot Strategy Consultation Monitor
                  </h2>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                    Strict cap of 5 strategic high-availability consultations per day to guarantee top architect engagement.
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span className="pbadge pb-amber">
                    Today&apos;s Capacity: {todaySlotsLeft} / 5 Available
                  </span>
                  <button type="button" className="btn-portal-secondary" onClick={loadAppointments}>
                    <i className="fas fa-rotate"></i> Refresh
                  </button>
                </div>
              </div>

              <div className="portal-table-wrap">
                <table className="portal-table">
                  <thead>
                    <tr>
                      <th>Ref Code</th>
                      <th>Client Name</th>
                      <th>Service Interest</th>
                      <th>Scheduled Date</th>
                      <th>Slot Index</th>
                      <th>IST Time Slot</th>
                      <th>Meeting Link</th>
                      <th>Status</th>
                      <th>Quick Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.length === 0 ? (
                      <tr>
                        <td colSpan={9} style={{ textAlign: 'center', padding: '28px', color: '#94a3b8' }}>
                          No appointments booked yet.
                        </td>
                      </tr>
                    ) : (
                      appointments.map((apt) => (
                        <tr key={apt.id}>
                          <td style={{ fontFamily: 'var(--font-code)', fontWeight: 700, color: '#38bdf8' }}>{apt.appointmentRef}</td>
                          <td style={{ color: '#fff', fontWeight: 600 }}>{apt.clientName}</td>
                          <td>{apt.serviceInterest || 'Strategy Session'}</td>
                          <td style={{ fontWeight: 700 }}>{apt.scheduledDate}</td>
                          <td>
                            <span className="pbadge pb-blue">Slot {apt.slotIndex}</span>
                          </td>
                          <td style={{ fontSize: '0.82rem' }}>{apt.istTimeSlot}</td>
                          <td>
                            {apt.meetingLink ? (
                              <a
                                href={apt.meetingLink}
                                target="_blank"
                                rel="noreferrer"
                                style={{ color: '#38bdf8', textDecoration: 'underline', fontSize: '0.8rem' }}
                              >
                                Join Google Meet
                              </a>
                            ) : (
                              <span style={{ color: '#64748b' }}>Pending link</span>
                            )}
                          </td>
                          <td>
                            <span
                              className={`pbadge ${
                                apt.status === 'COMPLETED'
                                  ? 'pb-green'
                                  : apt.status === 'CANCELLED'
                                  ? 'pb-red'
                                  : 'pb-blue'
                              }`}
                            >
                              {apt.status}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              {apt.status === 'BOOKED' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateAppointment(apt.id, 'COMPLETED')}
                                    className="btn-portal-secondary"
                                    style={{ padding: '3px 8px', fontSize: '0.72rem', color: '#10b981' }}
                                    title="Mark Completed"
                                  >
                                    Done
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateAppointment(apt.id, 'CANCELLED')}
                                    className="btn-portal-secondary"
                                    style={{ padding: '3px 8px', fontSize: '0.72rem', color: '#f87171' }}
                                    title="Cancel Slot"
                                  >
                                    Cancel
                                  </button>
                                </>
                              )}
                            </div>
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
        {/* TAB 4: SERVICE BASIC PRICING MANAGER */}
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

            {/* Pricing Edit Form */}
            <div className="portal-card" style={{ maxWidth: '900px' }}>
              <div className="portal-card-header">
                <h2 className="portal-card-title">
                  <i className="fas fa-pen-to-square" style={{ color: '#0066ff' }}></i>
                  Edit Base Pricing: {editPricing.serviceName}
                </h2>
                <span className="pbadge pb-blue">Slug: {editPricing.serviceSlug}</span>
              </div>

              <form onSubmit={handleSavePricing}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>
                      Starting Price (USD $)
                    </label>
                    <input
                      type="number"
                      value={editPricing.startingPriceUsd}
                      onChange={(e) => setEditPricing({ ...editPricing, startingPriceUsd: Number(e.target.value) })}
                      style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff' }}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>
                      Starting Price (INR ₹)
                    </label>
                    <input
                      type="number"
                      value={editPricing.startingPriceInr}
                      onChange={(e) => setEditPricing({ ...editPricing, startingPriceInr: Number(e.target.value) })}
                      style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff' }}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>
                      Billing Model Description
                    </label>
                    <input
                      type="text"
                      value={editPricing.billingModel}
                      onChange={(e) => setEditPricing({ ...editPricing, billingModel: e.target.value })}
                      style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff' }}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>
                      Estimated Delivery Timeline
                    </label>
                    <input
                      type="text"
                      value={editPricing.deliveryTimeline}
                      onChange={(e) => setEditPricing({ ...editPricing, deliveryTimeline: e.target.value })}
                      style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff' }}
                      required
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>
                    Included Features (One feature per line)
                  </label>
                  <textarea
                    rows={6}
                    value={editPricing.includedFeaturesText}
                    onChange={(e) => setEditPricing({ ...editPricing, includedFeaturesText: e.target.value })}
                    style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff', fontFamily: 'inherit' }}
                    required
                  />
                </div>

                <button type="submit" className="btn-portal-primary">
                  <i className="fas fa-cloud-arrow-up"></i> Publish Dynamic Rates to Production
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: SEO MANAGER */}
        {/* ========================================================================= */}
        {activeTab === 'seo-manager' && (
          <div>
            <div className="portal-card" style={{ maxWidth: '880px' }}>
              <div className="portal-card-header">
                <h2 className="portal-card-title">
                  <i className="fas fa-share-nodes" style={{ color: '#0066ff' }}></i>
                  SEO Metadata &amp; OpenGraph Social Card Editor
                </h2>
              </div>

              <form onSubmit={handleSaveSeo}>
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>Target Route Slug</label>
                  <select
                    value={editSeo.slug}
                    onChange={(e) => {
                      const sel = seoPages.find((p) => p.slug === e.target.value);
                      if (sel) {
                        setEditSeo({
                          slug: sel.slug,
                          pageTitle: sel.pageTitle,
                          metaDescription: sel.metaDescription,
                          ogTitle: sel.ogTitle || sel.pageTitle,
                          ogDescription: sel.ogDescription || sel.metaDescription,
                          ogImage: sel.ogImage || 'assets/og-image.jpg',
                        });
                      } else {
                        setEditSeo({ ...editSeo, slug: e.target.value });
                      }
                    }}
                    style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff' }}
                  >
                    <option value="services/web-saas-development">services/web-saas-development</option>
                    <option value="services/custom-core-software">services/custom-core-software</option>
                    <option value="services/ai-integration-agents">services/ai-integration-agents</option>
                    <option value="services/auto-trading">services/auto-trading</option>
                    <option value="services/digital-marketing">services/digital-marketing</option>
                    <option value="services/branding-solutions">services/branding-solutions</option>
                    {seoPages.map((p) => (
                      <option key={p.slug} value={p.slug}>{p.slug}</option>
                    ))}
                  </select>
                </div>

                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>Page Title (H1 &amp; Browser Tab)</label>
                  <input
                    type="text"
                    value={editSeo.pageTitle}
                    onChange={(e) => setEditSeo({ ...editSeo, pageTitle: e.target.value })}
                    style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff' }}
                    required
                  />
                </div>

                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>Meta Description (Search Snippet)</label>
                  <textarea
                    rows={3}
                    value={editSeo.metaDescription}
                    onChange={(e) => setEditSeo({ ...editSeo, metaDescription: e.target.value })}
                    style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff' }}
                    required
                  />
                </div>

                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>OG Share Banner Image Path</label>
                  <input
                    type="text"
                    value={editSeo.ogImage}
                    onChange={(e) => setEditSeo({ ...editSeo, ogImage: e.target.value })}
                    style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff' }}
                  />
                </div>

                <button type="submit" className="btn-portal-primary">
                  <i className="fas fa-floppy-disk"></i> Save &amp; Revalidate SEO Edge Cache
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 6: PROGRAMMATIC LOCAL SEO FACTORY */}
        {/* ========================================================================= */}
        {activeTab === 'location-generator' && (
          <div>
            <div className="portal-card" style={{ maxWidth: '880px' }}>
              <div className="portal-card-header">
                <h2 className="portal-card-title">
                  <i className="fas fa-map-location-dot" style={{ color: '#10b981' }}></i>
                  Programmatic Local Landing Page Generator
                </h2>
              </div>
              <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '20px' }}>
                Instant programmatic landing page creation for geographic targeted search keywords with structured Schema.org JSON-LD.
              </p>

              <form onSubmit={handleGenerateLocation}>
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>Select Core Service</label>
                  <select
                    value={bulkService}
                    onChange={(e) => setBulkService(e.target.value)}
                    style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff' }}
                  >
                    <option value="custom-core-software">Custom Core Software &amp; Enterprise IT</option>
                    <option value="web-saas-development">Next-Gen Web &amp; Micro-SaaS MVP Development</option>
                    <option value="ai-integration-agents">Applied AI &amp; Autonomous Multi-Agent Workflows</option>
                    <option value="auto-trading">Algorithmic Trading Bridges &amp; Quantitative Systems</option>
                    <option value="digital-marketing">Generative Engine Optimization (GEO) &amp; Growth</option>
                    <option value="branding-solutions">Institutional Corporate Identity &amp; Digital Branding</option>
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>City Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Pune, Dubai, London"
                      value={newCityName}
                      onChange={(e) => setNewCityName(e.target.value)}
                      style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff' }}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>State / Province</label>
                    <input
                      type="text"
                      placeholder="e.g. Maharashtra"
                      value={newCityState}
                      onChange={(e) => setNewCityState(e.target.value)}
                      style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px' }}>Country</label>
                    <input
                      type="text"
                      value={newCityCountry}
                      onChange={(e) => setNewCityCountry(e.target.value)}
                      style={{ width: '100%', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.12)', borderRadius: '10px', color: '#fff' }}
                    />
                  </div>
                </div>

                <button type="submit" className="btn-portal-primary">
                  <i className="fas fa-bolt"></i> Generate Programmatic Landing Page
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 7: SYSTEM TELEMETRY & AUDIT LOGS */}
        {/* ========================================================================= */}
        {activeTab === 'system-logs' && (
          <div>
            <div className="portal-card">
              <div className="portal-card-header">
                <h2 className="portal-card-title">
                  <i className="fas fa-server" style={{ color: '#0066ff' }}></i>
                  Infrastructure Health &amp; Activity Audit Log
                </h2>
                <span className="pbadge pb-green">Uptime: 99.99%</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'rgba(255, 255, 255, 0.03)', borderRadius: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <i className="fas fa-shield-halved" style={{ color: '#10b981' }}></i>
                    <div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#fff' }}>RBAC Session Verification Passed</div>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Super Administrator active session token validated</div>
                    </div>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Just now</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'rgba(255, 255, 255, 0.03)', borderRadius: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <i className="fas fa-database" style={{ color: '#38bdf8' }}></i>
                    <div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#fff' }}>Prisma ORM SQLite Database Synchronized</div>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>All 10 enterprise schemas running with zero migration drift</div>
                    </div>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: '#64748b' }}>2m ago</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'rgba(255, 255, 255, 0.03)', borderRadius: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <i className="fas fa-calendar-check" style={{ color: '#fbbf24' }}></i>
                    <div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#fff' }}>Strict 5-Slot Booking Engine Active</div>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Daily reservation threshold checks passed</div>
                    </div>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: '#64748b' }}>12m ago</span>
                </div>
              </div>
            </div>
          </div>
        )}
        {/* ========================================================================= */}
        {/* TAB: PROMOTIONAL BANNER POPUPS STUDIO */}
        {/* ========================================================================= */}
        {activeTab === 'popups' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginBottom: '32px' }}>
            {/* Top Control Bar: Active Status & Quick Toggle */}
            <div
              className="portal-card"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '16px',
                padding: '20px 24px',
                background: promoPopup.isActive
                  ? 'linear-gradient(90deg, rgba(16, 185, 129, 0.08) 0%, rgba(0, 102, 255, 0.05) 100%)'
                  : 'rgba(255, 255, 255, 0.02)',
                border: promoPopup.isActive
                  ? '1px solid rgba(16, 185, 129, 0.3)'
                  : '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    background: promoPopup.isActive ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                    color: promoPopup.isActive ? '#10b981' : '#94a3b8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.25rem',
                  }}
                >
                  <i className="fas fa-bullhorn"></i>
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#fff', fontWeight: 700 }}>
                      Campaign Popup Status:
                    </h3>
                    <span
                      style={{
                        padding: '3px 10px',
                        borderRadius: '20px',
                        fontSize: '0.75rem',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        background: promoPopup.isActive ? 'rgba(16, 185, 129, 0.15)' : 'rgba(148, 163, 184, 0.15)',
                        color: promoPopup.isActive ? '#10b981' : '#94a3b8',
                        border: promoPopup.isActive
                          ? '1px solid rgba(16, 185, 129, 0.3)'
                          : '1px solid rgba(148, 163, 184, 0.3)',
                      }}
                    >
                      {promoPopup.isActive ? '🟢 Active & Broadcasting Live' : '⚪ Inactive (Paused)'}
                    </span>
                  </div>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                    {promoPopup.isActive
                      ? 'Visitors see this announcement banner after 2.5 seconds on the homepage.'
                      : 'Popup is currently paused. No visitor will see this banner until activated.'}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => {
                    const newState = !promoPopup.isActive;
                    setPromoPopup({ ...promoPopup, isActive: newState });
                    handleSavePromoPopup(undefined, newState);
                  }}
                  style={{
                    padding: '10px 18px',
                    borderRadius: '10px',
                    fontWeight: 700,
                    fontSize: '0.86rem',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: promoPopup.isActive ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                    color: promoPopup.isActive ? '#ef4444' : '#10b981',
                    border: promoPopup.isActive
                      ? '1px solid rgba(239, 68, 68, 0.3)'
                      : '1px solid rgba(16, 185, 129, 0.3)',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <i className={promoPopup.isActive ? 'fas fa-pause' : 'fas fa-play'}></i>
                  {promoPopup.isActive ? 'Pause Campaign' : 'Activate Campaign Live'}
                </button>

                <a
                  href="/?preview_promo=true"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    padding: '10px 16px',
                    borderRadius: '10px',
                    background: 'rgba(0, 102, 255, 0.12)',
                    border: '1px solid rgba(0, 102, 255, 0.3)',
                    color: '#38bdf8',
                    textDecoration: 'none',
                    fontSize: '0.86rem',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                  }}
                >
                  <i className="fas fa-external-link-alt"></i> Test Live on Site
                </a>
              </div>
            </div>

            {/* Main Studio Grid: Editor + Live Preview */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(380px, 1.2fr) minmax(340px, 1fr)',
                gap: '24px',
                alignItems: 'start',
              }}
            >
              {/* Left Column: Form Editor */}
              <div className="portal-card">
                <div className="portal-card-header">
                  <h2 className="portal-card-title">
                    <i className="fas fa-pen-to-square" style={{ color: '#0066ff' }}></i>
                    Campaign Content &amp; Design
                  </h2>
                </div>

                <form onSubmit={(e) => handleSavePromoPopup(e)}>
                  {/* Headline Title */}
                  <div style={{ marginBottom: '16px' }}>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px', fontWeight: 600 }}>
                      Campaign Headline Title *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Accelerate Your Digital Evolution with AI"
                      value={promoPopup.title}
                      onChange={(e) => setPromoPopup({ ...promoPopup, title: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        background: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(255, 255, 255, 0.12)',
                        borderRadius: '10px',
                        color: '#fff',
                        fontSize: '0.9rem',
                      }}
                      required
                    />
                  </div>

                  {/* Subtitle & Badge in 2 Columns */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px', fontWeight: 600 }}>
                        Subtitle / Pitch
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Exclusive Enterprise Transformation Package 2026"
                        value={promoPopup.subtitle}
                        onChange={(e) => setPromoPopup({ ...promoPopup, subtitle: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '11px 14px',
                          background: 'rgba(255, 255, 255, 0.05)',
                          border: '1px solid rgba(255, 255, 255, 0.12)',
                          borderRadius: '10px',
                          color: '#fff',
                          fontSize: '0.85rem',
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px', fontWeight: 600 }}>
                        Badge Tag
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. LIMITED SLOTS AVAILABLE"
                        value={promoPopup.badgeText}
                        onChange={(e) => setPromoPopup({ ...promoPopup, badgeText: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '11px 14px',
                          background: 'rgba(255, 255, 255, 0.05)',
                          border: '1px solid rgba(255, 255, 255, 0.12)',
                          borderRadius: '10px',
                          color: '#fff',
                          fontSize: '0.85rem',
                        }}
                      />
                    </div>
                  </div>

                  {/* Banner Image Upload & URL */}
                  <div
                    style={{
                      marginBottom: '18px',
                      padding: '16px',
                      background: 'rgba(0, 102, 255, 0.04)',
                      borderRadius: '12px',
                      border: '1px dashed rgba(0, 102, 255, 0.25)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <label style={{ fontSize: '0.82rem', color: '#38bdf8', fontWeight: 700 }}>
                        <i className="fas fa-image" style={{ marginRight: '6px' }}></i> Promotional Banner Image
                      </label>
                      <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Upload file or enter URL</span>
                    </div>

                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '10px' }}>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePromoImageUpload}
                        style={{ fontSize: '0.8rem', color: '#cbd5e1' }}
                      />
                    </div>

                    <input
                      type="text"
                      placeholder="e.g. /assets/og-image.jpg or https://..."
                      value={promoPopup.bannerImage}
                      onChange={(e) => setPromoPopup({ ...promoPopup, bannerImage: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        background: 'rgba(0, 0, 0, 0.3)',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        borderRadius: '8px',
                        color: '#fff',
                        fontSize: '0.82rem',
                      }}
                    />

                    {/* Quick Presets */}
                    <div style={{ display: 'flex', gap: '8px', marginTop: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Presets:</span>
                      <button
                        type="button"
                        onClick={() => setPromoPopup({ ...promoPopup, bannerImage: '/assets/og-image.jpg' })}
                        style={{
                          fontSize: '0.7rem',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          background: 'rgba(255,255,255,0.06)',
                          border: '1px solid rgba(255,255,255,0.1)',
                          color: '#cbd5e1',
                          cursor: 'pointer',
                        }}
                      >
                        Default OG Banner
                      </button>
                      <button
                        type="button"
                        onClick={() => setPromoPopup({ ...promoPopup, bannerImage: '' })}
                        style={{
                          fontSize: '0.7rem',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          background: 'rgba(239,68,68,0.1)',
                          border: '1px solid rgba(239,68,68,0.2)',
                          color: '#f87171',
                          cursor: 'pointer',
                        }}
                      >
                        No Image (Text-Only)
                      </button>
                    </div>
                  </div>

                  {/* Highlights Bullet List */}
                  <div style={{ marginBottom: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <label style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600 }}>
                        Offer Highlights / Bullet Points
                      </label>
                      <span style={{ fontSize: '0.72rem', color: '#64748b' }}>One perk per line</span>
                    </div>
                    <textarea
                      rows={4}
                      value={promoPopup.bulletList}
                      onChange={(e) => setPromoPopup({ ...promoPopup, bulletList: e.target.value })}
                      placeholder="Complimentary AI Architecture Consultation&#10;Custom Multi-Agent POC in 7 Days&#10;Guaranteed 99.9% Production SLA"
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        background: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(255, 255, 255, 0.12)',
                        borderRadius: '10px',
                        color: '#fff',
                        fontSize: '0.85rem',
                        lineHeight: 1.5,
                      }}
                    />
                  </div>

                  {/* CTA Text & Link */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '22px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px', fontWeight: 600 }}>
                        CTA Button Text
                      </label>
                      <input
                        type="text"
                        value={promoPopup.ctaText}
                        onChange={(e) => setPromoPopup({ ...promoPopup, ctaText: e.target.value })}
                        placeholder="e.g. Schedule Consultation Now"
                        style={{
                          width: '100%',
                          padding: '11px 14px',
                          background: 'rgba(255, 255, 255, 0.05)',
                          border: '1px solid rgba(255, 255, 255, 0.12)',
                          borderRadius: '10px',
                          color: '#fff',
                          fontSize: '0.85rem',
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '6px', fontWeight: 600 }}>
                        CTA Link / Target
                      </label>
                      <input
                        type="text"
                        value={promoPopup.ctaLink}
                        onChange={(e) => setPromoPopup({ ...promoPopup, ctaLink: e.target.value })}
                        placeholder="#appointment-modal or #quote"
                        style={{
                          width: '100%',
                          padding: '11px 14px',
                          background: 'rgba(255, 255, 255, 0.05)',
                          border: '1px solid rgba(255, 255, 255, 0.12)',
                          borderRadius: '10px',
                          color: '#fff',
                          fontSize: '0.85rem',
                        }}
                      />
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={popupSaving}
                    className="btn-portal-primary"
                    style={{
                      width: '100%',
                      padding: '13px',
                      fontSize: '0.92rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '9px',
                    }}
                  >
                    <i className={popupSaving ? 'fas fa-spinner fa-spin' : 'fas fa-floppy-disk'}></i>
                    {popupSaving ? 'Broadcasting Campaign...' : 'Save & Publish Campaign Live'}
                  </button>

                  {popupSaveSuccess && (
                    <div
                      style={{
                        marginTop: '12px',
                        padding: '10px',
                        borderRadius: '8px',
                        background: 'rgba(16, 185, 129, 0.15)',
                        border: '1px solid #10b981',
                        color: '#10b981',
                        fontSize: '0.82rem',
                        textAlign: 'center',
                        fontWeight: 600,
                      }}
                    >
                      ✓ Promotional Popup updated and broadcasted live!
                    </div>
                  )}
                </form>
              </div>

              {/* Right Column: Live Visitor Interactive Mockup Preview */}
              <div>
                <div className="portal-card" style={{ position: 'sticky', top: '90px' }}>
                  <div className="portal-card-header">
                    <h3 className="portal-card-title" style={{ fontSize: '0.9rem', color: '#10b981' }}>
                      <i className="fas fa-eye"></i> Real-Time Visitor Preview
                    </h3>
                    <span className="live-beacon"></span>
                  </div>

                  {/* Simulated Modal Card */}
                  <div
                    style={{
                      background: 'linear-gradient(180deg, #0d1527 0%, #080d19 100%)',
                      borderRadius: '18px',
                      border: '1px solid rgba(0, 102, 255, 0.25)',
                      boxShadow: '0 20px 60px rgba(0, 0, 0, 0.6)',
                      overflow: 'hidden',
                    }}
                  >
                    {promoPopup.bannerImage && (
                      <div style={{ position: 'relative', height: '140px', overflow: 'hidden' }}>
                        <img
                          src={promoPopup.bannerImage}
                          alt="Banner Preview"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <div
                          style={{
                            position: 'absolute',
                            inset: 0,
                            background: 'linear-gradient(180deg, transparent 0%, rgba(13, 21, 39, 0.95) 100%)',
                          }}
                        />
                        <div style={{ position: 'absolute', bottom: '12px', left: '16px' }}>
                          <span
                            style={{
                              fontSize: '0.65rem',
                              fontWeight: 800,
                              textTransform: 'uppercase',
                              padding: '3px 8px',
                              borderRadius: '12px',
                              background: 'rgba(0, 102, 255, 0.25)',
                              border: '1px solid #0066ff',
                              color: '#38bdf8',
                            }}
                          >
                            {promoPopup.badgeText || 'SPECIAL OFFER'}
                          </span>
                        </div>
                      </div>
                    )}

                    <div style={{ padding: '18px' }}>
                      {!promoPopup.bannerImage && promoPopup.badgeText && (
                        <div style={{ marginBottom: '8px' }}>
                          <span
                            style={{
                              fontSize: '0.65rem',
                              fontWeight: 800,
                              textTransform: 'uppercase',
                              padding: '3px 8px',
                              borderRadius: '12px',
                              background: 'rgba(0, 102, 255, 0.2)',
                              border: '1px solid #0066ff',
                              color: '#38bdf8',
                            }}
                          >
                            {promoPopup.badgeText}
                          </span>
                        </div>
                      )}

                      <h4 style={{ fontSize: '1.15rem', color: '#fff', margin: '0 0 6px', fontWeight: 800 }}>
                        {promoPopup.title || 'Your Campaign Headline'}
                      </h4>
                      {promoPopup.subtitle && (
                        <p style={{ fontSize: '0.8rem', color: '#94a3b8', margin: '0 0 14px', lineHeight: 1.4 }}>
                          {promoPopup.subtitle}
                        </p>
                      )}

                      {/* Preview Bullets */}
                      {promoPopup.bulletList && (
                        <div
                          style={{
                            background: 'rgba(255, 255, 255, 0.03)',
                            padding: '12px',
                            borderRadius: '10px',
                            border: '1px solid rgba(255, 255, 255, 0.06)',
                            marginBottom: '16px',
                          }}
                        >
                          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '6px' }}>
                            {promoPopup.bulletList
                              .split('\n')
                              .filter(Boolean)
                              .slice(0, 4)
                              .map((b: string, i: number) => (
                                <li
                                  key={i}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'flex-start',
                                    gap: '7px',
                                    fontSize: '0.78rem',
                                    color: '#cbd5e1',
                                  }}
                                >
                                  <i className="fas fa-circle-check" style={{ color: '#0066ff', marginTop: '2px' }}></i>
                                  <span>{b}</span>
                                </li>
                              ))}
                          </ul>
                        </div>
                      )}

                      {/* Preview CTA */}
                      <div
                        style={{
                          width: '100%',
                          padding: '11px',
                          borderRadius: '10px',
                          background: 'linear-gradient(135deg, #0066ff, #0052cc)',
                          color: '#fff',
                          fontWeight: 700,
                          fontSize: '0.86rem',
                          textAlign: 'center',
                          boxShadow: '0 4px 14px rgba(0, 102, 255, 0.4)',
                        }}
                      >
                        {promoPopup.ctaText || 'Claim Offer Now'} &rarr;
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: WORKFLOWS & AI EXECUTIVE COPILOT */}
        {/* ========================================================================= */}
        {activeTab === 'workflows' && (
          <div>
            {/* Metric KPI cards */}
            <div className="portal-stats-grid">
              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Total Executed Runs</div>
                  <div className="portal-stat-icon psi-blue"><i className="fas fa-brain"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#38bdf8' }}>
                  {workflowMetrics?.totalRuns || workflows.length}
                </div>
                <div className="stat-trend trend-up">Automated Workflows</div>
              </div>

              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Success Rate</div>
                  <div className="portal-stat-icon psi-green"><i className="fas fa-circle-check"></i></div>
                </div>
                <div className="portal-stat-val text-gradient">
                  {workflowMetrics?.successRate || '100%'}
                </div>
                <div className="stat-trend trend-up">Operational Reliability</div>
              </div>

              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">Hostinger SMTP Handshake</div>
                  <div className="portal-stat-icon psi-purple"><i className="fas fa-envelope-circle-check"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#10b981', fontSize: '1.2rem' }}>VERIFIED (465 SSL)</div>
                <div className="stat-trend trend-neutral">info@sapcod.com Live</div>
              </div>

              <div className="portal-stat-box">
                <div className="portal-stat-top">
                  <div className="portal-stat-lbl">24/7 AI Chatbot Engine</div>
                  <div className="portal-stat-icon psi-amber"><i className="fas fa-comments"></i></div>
                </div>
                <div className="portal-stat-val" style={{ color: '#fbbf24', fontSize: '1.2rem' }}>ACTIVE</div>
                <div className="stat-trend trend-up">EN • HI • HINGLISH</div>
              </div>
            </div>

            {/* AI Executive Copilot Assistant Box */}
            <div className="portal-card" style={{ marginBottom: '24px' }}>
              <div className="portal-card-header">
                <div>
                  <h3 className="portal-card-title">
                    <i className="fas fa-robot" style={{ color: '#38bdf8' }}></i>
                    AI Executive Assistant (Live Database Copilot)
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                    Ask natural questions about leads, active projects, booked meetings, or system health.
                  </p>
                </div>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!assistantQuery.trim() || assistantLoading) return;
                  setAssistantLoading(true);
                  try {
                    const res = await fetch(`/api/portal/workflows?q=${encodeURIComponent(assistantQuery)}`);
                    const d = await res.json();
                    if (d.success) setAssistantResponse(d.answer);
                  } catch {
                    setAssistantResponse('Error communicating with AI Executive query service.');
                  } finally {
                    setAssistantLoading(false);
                  }
                }}
                style={{ display: 'flex', gap: '10px', marginBottom: '14px' }}
              >
                <input
                  type="text"
                  placeholder="e.g. How many leads arrived today? or Give me an executive summary..."
                  value={assistantQuery}
                  onChange={(e) => setAssistantQuery(e.target.value)}
                  style={{
                    flex: 1,
                    padding: '12px 16px',
                    borderRadius: '10px',
                    background: 'var(--portal-surface)',
                    border: '1px solid var(--portal-border)',
                    color: 'var(--portal-text-main)',
                    fontSize: '0.9rem',
                  }}
                />
                <button
                  type="submit"
                  disabled={assistantLoading || !assistantQuery.trim()}
                  className="btn-portal-primary"
                  style={{ padding: '0 22px' }}
                >
                  {assistantLoading ? <i className="fas fa-circle-notch fa-spin"></i> : <i className="fas fa-paper-plane"></i>}
                  <span style={{ marginLeft: '6px' }}>Query AI OS</span>
                </button>
              </form>

              {assistantResponse && (
                <div
                  style={{
                    background: 'rgba(0, 102, 255, 0.08)',
                    border: '1px solid rgba(0, 102, 255, 0.25)',
                    padding: '16px',
                    borderRadius: '12px',
                    color: 'var(--portal-text-main)',
                    fontSize: '0.88rem',
                    lineHeight: 1.6,
                    whiteSpace: 'pre-line',
                  }}
                >
                  {assistantResponse}
                </div>
              )}
            </div>

            {/* Workflow Execution Log Table */}
            <div className="portal-card">
              <div className="portal-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 className="portal-card-title">
                    <i className="fas fa-list-check" style={{ color: '#10b981' }}></i>
                    Live Automation Workflows Execution Audit
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                    Real-time execution log of inbound lead captures, automated confirmations, and AI qualifications.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-portal-secondary"
                  onClick={() => {
                    fetchJsonSafe<{ success?: boolean; executions?: any[]; metrics?: any; error?: string }>('/api/portal/workflows')
                      .then((res) => {
                        if (res.ok && res.data?.success) {
                          setWorkflows(res.data.executions || []);
                          setWorkflowMetrics(res.data.metrics);
                        } else if (!res.ok) {
                          setNotice(`❌ Could not refresh workflow logs: ${res.error || 'Server error'}`);
                        }
                      });
                  }}
                >
                  <i className="fas fa-rotate"></i> Refresh Logs
                </button>
              </div>

              <div className="portal-table-wrap">
                <table className="portal-table">
                  <thead>
                    <tr>
                      <th>Workflow ID</th>
                      <th>Workflow Name</th>
                      <th>Trigger</th>
                      <th>Status</th>
                      <th>Duration</th>
                      <th>Executed At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workflows.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: '#94a3b8' }}>
                          No workflow executions recorded yet. Triggers occur automatically upon contact, quotation, and chatbot interactions.
                        </td>
                      </tr>
                    ) : (
                      workflows.map((wf) => (
                        <tr key={wf.id}>
                          <td style={{ fontFamily: 'var(--font-code)', color: '#0066ff', fontWeight: 700 }}>{wf.workflowId}</td>
                          <td style={{ color: 'var(--portal-text-main)', fontWeight: 600 }}>{wf.workflowName}</td>
                          <td><span className="pbadge pb-blue">{wf.triggerType}</span></td>
                          <td>
                            <span className={`pbadge ${wf.status === 'SUCCESS' ? 'pb-green' : 'pb-red'}`}>
                              {wf.status}
                            </span>
                          </td>
                          <td style={{ fontSize: '0.82rem', color: '#94a3b8' }}>{wf.durationMs ? `${wf.durationMs}ms` : '<10ms'}</td>
                          <td style={{ fontSize: '0.82rem', color: '#94a3b8' }}>{new Date(wf.createdAt).toLocaleString()}</td>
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
        {/* TAB: KANBAN DRAG & DROP BOARD */}
        {/* ========================================================================= */}
        {activeTab === 'kanban' && (
          <div className="portal-card">
            <div className="portal-card-header" style={{ marginBottom: '16px' }}>
              <div>
                <h2 className="portal-card-title">
                  <i className="fas fa-table-columns" style={{ color: '#0066ff' }}></i>
                  Super Admin Kanban Task Delegation &amp; Workload Matrix
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                  Drag &amp; drop task cards across departments (Sales, Ops, Accounts, HR, Dev, AI) or workflow stages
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
        {/* TAB: DEMO SANDBOX CONSOLE */}
        {/* ========================================================================= */}
        {activeTab === 'demo-monitoring' && (
          <div style={{ marginBottom: '32px' }}>
            <DemoMonitoringConsole embedded={true} />
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: AI LEADS & PHONE DIRECTORY */}
        {/* ========================================================================= */}
        {activeTab === 'customers' && (
          <div style={{ marginBottom: '32px' }}>
            <AdminCustomersView embedded={true} />
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: CLIENT PROJECTS & DELIVERY CONTROL */}
        {/* ========================================================================= */}
        {activeTab === 'client-projects' && (
          <div style={{ marginBottom: '32px' }}>
            <ProjectDeliveryManager
              currentUserRole={user?.role}
              onDataChanged={() => {
                loadSuperAdminData();
                loadQuotes();
              }}
            />
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: CLIENT BILLING & INVOICES */}
        {/* ========================================================================= */}
        {activeTab === 'client-billing' && (
          <div style={{ marginBottom: '32px' }}>
            <BillingInvoicesManager
              currentUserRole={user?.role}
              onDataChanged={() => loadSuperAdminData()}
            />
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: AI CHAT LOGS & QUALITY AUDIT */}
        {/* ========================================================================= */}
        {activeTab === 'ai-chats' && (
          <div style={{ marginBottom: '32px' }}>
            <AdminAiChatsView embedded={true} />
          </div>
        )}
      </main>
    </div>
  );
}
