'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import '@/styles/acquisition.css';

interface AcquisitionLayoutProps {
  children: React.ReactNode;
}

export default function AcquisitionLayout({ children }: AcquisitionLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<{ fullName: string; role: string; username: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // If on login page, don't show the dashboard shell
  const isLoginPage = pathname === '/acquisition/login';

  // Automatically close mobile menu on route navigation
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Lock background scroll when mobile drawer is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (isLoginPage) {
      setLoading(false);
      return;
    }

    fetch('/api/acquisition/auth/me')
      .then((res) => {
        if (!res.ok) throw new Error('Unauthenticated');
        return res.json();
      })
      .then((data) => {
        if (data.success && data.user) {
          setUser(data.user);
        } else {
          router.push('/acquisition/login');
        }
      })
      .catch(() => {
        router.push('/acquisition/login');
      })
      .finally(() => setLoading(false));
  }, [pathname, isLoginPage, router]);

  const handleLogout = async () => {
    await fetch('/api/acquisition/auth/logout', { method: 'POST' });
    router.push('/acquisition/login');
  };

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#070c18', display: 'grid', placeItems: 'center', color: '#38bdf8' }}>
        <div style={{ textAlign: 'center' }}>
          <i className="fas fa-spinner fa-spin fa-2x"></i>
          <p style={{ marginTop: '12px', fontSize: '0.86rem', color: '#94a3b8' }}>Loading Acquisition Portal...</p>
        </div>
      </div>
    );
  }

  const navItems = [
    {
      group: 'Core Operations',
      items: [
        { href: '/acquisition/dashboard', label: 'Dashboard Overview', icon: 'fas fa-chart-pie', color: '#38bdf8' },
        { href: '/acquisition/leads', label: 'Leads Directory', icon: 'fas fa-users-viewfinder', color: '#10b981' },
        { href: '/acquisition/pipeline', label: 'Sales Pipeline (Kanban)', icon: 'fas fa-table-columns', color: '#a855f7' },
        { href: '/acquisition/follow-ups', label: 'Follow-ups & Tasks', icon: 'fas fa-calendar-check', color: '#f59e0b' },
        { href: '/acquisition/activities', label: 'Daily Activity Tracker', icon: 'fas fa-stopwatch-20', color: '#06b6d4' },
      ],
    },
    {
      group: 'Sales Execution & Tools',
      items: [
        { href: '/acquisition/services', label: 'Services & Offerings', icon: 'fas fa-cubes', color: '#38bdf8' },
        { href: '/acquisition/proposals', label: 'Proposal Tracker', icon: 'fas fa-file-signature', color: '#60a5fa' },
        { href: '/acquisition/templates', label: 'Outreach Templates', icon: 'fas fa-envelope-open-text', color: '#c084fc' },
        { href: '/acquisition/budget', label: 'Monthly Spend Budget', icon: 'fas fa-wallet', color: '#34d399' },
        { href: '/acquisition/plan', label: '30-Day Execution Plan', icon: 'fas fa-list-check', color: '#f43f5e' },
        { href: '/acquisition/onboarding', label: 'Discovery & Onboarding', icon: 'fas fa-clipboard-check', color: '#fbbf24' },
      ],
    },
    {
      group: 'Administration & Reports',
      items: [
        { href: '/acquisition/team', label: 'Acquisition Team', icon: 'fas fa-user-shield', color: '#38bdf8' },
        { href: '/acquisition/reports', label: 'Performance Reports', icon: 'fas fa-chart-line', color: '#10b981' },
        { href: '/acquisition/settings', label: 'Portal Settings', icon: 'fas fa-sliders', color: '#94a3b8' },
      ],
    },
  ];

  return (
    <div className="acq-container">
      {/* Mobile Drawer Backdrop Overlay */}
      {mobileMenuOpen && (
        <div
          className="acq-sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar (Desktop Sticky / Mobile Off-Canvas Slide Drawer) */}
      <aside className={`acq-sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="acq-sidebar-header-row">
          <Link
            href="/acquisition/dashboard"
            className="acq-brand"
            title="SapCod Acquisition Master Dashboard"
            onClick={() => setMobileMenuOpen(false)}
          >
            <img
              src="/assets/sapcod_logo.png"
              alt="SapCod Innovation Lab"
              className="acq-brand-img"
            />
            <div className="acq-brand-badge">
              <span className="acq-pulse-dot"></span>
              <span>Acquisition Master</span>
            </div>
          </Link>

          {/* Close button for mobile drawer */}
          <button
            type="button"
            className="acq-sidebar-close-btn"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close Navigation Menu"
          >
            <i className="fas fa-xmark"></i>
          </button>
        </div>

        <nav style={{ marginTop: '12px' }}>
          {navItems.map((group, idx) => (
            <div key={idx} className="acq-nav-group">
              <div className="acq-nav-lbl">{group.group}</div>
              {group.items.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`acq-nav-link ${isActive ? 'active' : ''}`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <i className={item.icon} style={{ color: isActive ? '#38bdf8' : item.color }}></i>
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="acq-sidebar-footer">
          <Link
            href="/portal/super-admin"
            className="acq-nav-link"
            style={{ color: '#94a3b8', fontSize: '0.82rem' }}
            onClick={() => setMobileMenuOpen(false)}
          >
            <i className="fas fa-arrow-left"></i>
            <span>Main Website Portal</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              handleLogout();
            }}
            className="acq-nav-link"
            style={{ width: '100%', background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', textAlign: 'left' }}
          >
            <i className="fas fa-arrow-right-from-bracket"></i>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="acq-main">
        {/* Top Header with Hamburger Toggle */}
        <header className="acq-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            {/* Hamburger Button for Mobile */}
            <button
              type="button"
              className="acq-mobile-toggle-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open Navigation Menu"
            >
              <i className="fas fa-bars"></i>
            </button>

            <div className="acq-header-title">
              <h1>
                {pathname === '/acquisition/dashboard' && 'Acquisition Command Center'}
                {pathname === '/acquisition/leads' && 'Prospects & Lead Directory'}
                {pathname.startsWith('/acquisition/leads/') && 'Lead 360° Profile'}
                {pathname === '/acquisition/pipeline' && 'Sales Pipeline & Kanban Funnel'}
                {pathname === '/acquisition/follow-ups' && 'Scheduled Follow-ups & Reminders'}
                {pathname === '/acquisition/activities' && 'Daily Sales Work Tracker'}
                {pathname === '/acquisition/proposals' && 'Client Proposals & Commercials'}
                {pathname === '/acquisition/templates' && 'Outreach & Follow-up Scripts'}
                {pathname === '/acquisition/budget' && 'Monthly Cash Spend Budget (₹5K Cap)'}
                {pathname === '/acquisition/plan' && '30-Day Founder Execution Plan'}
                {pathname === '/acquisition/onboarding' && 'Discovery Call & Client Onboarding'}
                {pathname === '/acquisition/services' && 'Core Capabilities & Service Modules'}
                {pathname === '/acquisition/team' && 'Acquisition Team & Access RBAC'}
                {pathname === '/acquisition/reports' && 'Sales Analytics & Conversion Reports'}
                {pathname === '/acquisition/settings' && 'Portal Preferences & Configuration'}
              </h1>
              <p>Founder-led sales operations &bull; Pine Script, AI Automation &amp; Web Development</p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
            <Link
              href="/acquisition/leads?action=new"
              className="acq-btn-primary acq-header-new-lead-btn"
              style={{ fontSize: '0.8rem', padding: '7px 14px' }}
            >
              <i className="fas fa-plus"></i> <span className="acq-btn-text">+ New Lead</span>
            </Link>

            {user && (
              <div className="acq-user-pill">
                <div className="acq-avatar">
                  {user.fullName.slice(0, 2).toUpperCase()}
                </div>
                <div className="acq-user-details">
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#fff', whiteSpace: 'nowrap' }}>{user.fullName}</div>
                  <div style={{ fontSize: '0.7rem', color: '#38bdf8', fontWeight: 600 }}>{user.role.replace('_', ' ')}</div>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Dynamic Page Content */}
        <main className="acq-content">
          {children}
        </main>
      </div>
    </div>
  );
}
