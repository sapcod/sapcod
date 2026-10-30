'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface DemoRole {
  key: string;
  roleName: string;
  badge: string;
  email: string;
  pass: string;
  icon: string;
  color: string;
  scope: string;
}

const DEMO_ROLES: DemoRole[] = [
  {
    key: 'SUPER_ADMIN',
    roleName: 'Super Admin',
    badge: 'God-Mode',
    email: 'superadmin@sapcod.com',
    pass: 'Admin@123',
    icon: 'fa-shield-halved',
    color: '#c084fc',
    scope: 'Full Cluster & Root Settings',
  },
  {
    key: 'ADMIN_LEAD',
    roleName: 'Admin',
    badge: 'Lead Admin',
    email: 'admin@sapcod.com',
    pass: 'Admin@123',
    icon: 'fa-user-shield',
    color: '#a855f7',
    scope: 'System Admin & Infrastructure',
  },
  {
    key: 'MANAGER',
    roleName: 'Manager Admin',
    badge: 'Operations',
    email: 'manager@sapcod.com',
    pass: 'Admin@123',
    icon: 'fa-briefcase',
    color: '#38bdf8',
    scope: 'Sprints, Popups, Tickets & Invoices',
  },
  {
    key: 'STAFF_DEV',
    roleName: 'Staff (Developer)',
    badge: 'Agile Team',
    email: 'developer@sapcod.com',
    pass: 'Admin@123',
    icon: 'fa-code',
    color: '#34d399',
    scope: 'Kanban, Task Matrix & Telemetry',
  },
  {
    key: 'CLIENT',
    roleName: 'Enterprise Client',
    badge: 'Client Portal',
    email: 'client@techcorp.com',
    pass: 'Client@123',
    icon: 'fa-building',
    color: '#fbbf24',
    scope: 'Milestones, Support & Dual Invoices',
  },
];

export default function PortalLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('superadmin@sapcod.com');
  const [password, setPassword] = useState('Admin@123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [selectedRole, setSelectedRole] = useState('SUPER_ADMIN');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Simulated live telemetry audit log ticker
  const [telemetryIndex, setTelemetryIndex] = useState(0);
  const telemetryLogs = [
    'CLUSTER HEALTH: 99.998% SLA • ZERO-TRUST AUDIT PASS',
    'TLS 1.3 / ChaCha20-Poly1305 ENCRYPTED SESSION READY',
    'RBAC POLICY ENGINE: MULTI-TENANT ISOLATION ACTIVE',
    'NODE SYNC: AWS-US-EAST-1 (PROD-CLUSTER-PRIMARY)',
  ];

  useEffect(() => {
    const ticker = setInterval(() => {
      setTelemetryIndex((prev) => (prev + 1) % telemetryLogs.length);
    }, 3500);
    return () => clearInterval(ticker);
  }, [telemetryLogs.length]);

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
    return () => window.removeEventListener('sapcod-theme-change', handleThemeEvent);
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
    localStorage.setItem('sapcod-theme', nextTheme);
    window.dispatchEvent(new CustomEvent('sapcod-theme-change', { detail: { theme: nextTheme } }));
  };

  const handleLogin = async (e?: React.FormEvent, directEmail?: string, directPassword?: string) => {
    if (e) e.preventDefault();
    const loginEmail = (directEmail || email).trim();
    const loginPassword = (directPassword || password).trim();

    if (!loginEmail || !loginPassword) {
      setErrorMsg('Please enter both corporate email and password.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        const destination = data.redirectUrl || '/portal/super-admin';
        window.location.href = destination;
      } else {
        setErrorMsg(data.error || 'Authentication failed. Please verify your credentials or click a 1-Click Demo Profile.');
      }
    } catch {
      setErrorMsg('Network error. Unable to connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = (role: DemoRole) => {
    setEmail(role.email);
    setPassword(role.pass);
    setSelectedRole(role.key);
    setErrorMsg('');
  };

  const currentRole = DEMO_ROLES.find(
    (r) => r.key === selectedRole && r.email.toLowerCase() === email.trim().toLowerCase()
  );

  const isDark = theme === 'dark';

  return (
    <div className="portal-login-root" style={{ position: 'relative', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px' }}>
      {/* Background ambient lighting */}
      <div
        style={{
          position: 'absolute',
          top: '20%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '800px',
          height: '450px',
          background: isDark
            ? 'radial-gradient(ellipse at center, rgba(0, 102, 255, 0.16), transparent 70%)'
            : 'radial-gradient(ellipse at center, rgba(0, 102, 255, 0.08), transparent 70%)',
          filter: 'blur(70px)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      <div className="portal-login-matrix" style={{ maxWidth: '1120px', width: '100%', borderRadius: '20px', overflow: 'hidden' }}>
        {/* ================================================================= */}
        {/* LEFT PANEL: Enterprise Security & Platform Telemetry Showcase */}
        {/* ================================================================= */}
        <div className="portal-login-left">
          {/* Top Brand & Node Telemetry */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '22px' }}>
              <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <img
                  src="/assets/sapcod_logo.png"
                  alt="SapCod Logo"
                  style={{ height: '36px', width: 'auto' }}
                />
              </Link>
              <div
                style={{
                  height: '22px',
                  width: '1px',
                  background: 'var(--portal-border)',
                }}
              />
              <span
                style={{
                  fontSize: '0.72rem',
                  fontFamily: 'var(--portal-font-mono)',
                  letterSpacing: '1px',
                  color: '#38bdf8',
                  background: isDark ? 'rgba(0, 102, 255, 0.15)' : 'rgba(0, 102, 255, 0.08)',
                  padding: '3px 9px',
                  borderRadius: '6px',
                  border: '1px solid rgba(0, 102, 255, 0.3)',
                  fontWeight: 700,
                }}
              >
                ENTERPRISE SSO v3.4
              </span>
            </div>

            <h1
              style={{
                fontSize: '1.75rem',
                fontWeight: 800,
                color: 'var(--portal-text-main)',
                lineHeight: 1.25,
                margin: '0 0 10px 0',
                letterSpacing: '-0.025em',
              }}
            >
              Unified Digital Operations Console
            </h1>
            <p
              style={{
                fontSize: '0.88rem',
                color: 'var(--portal-text-muted)',
                lineHeight: 1.6,
                margin: '0 0 26px 0',
              }}
            >
              High-concurrency role-based architecture uniting Super Admins, Project Managers, Engineering Staff, and Enterprise Clients in one single pane of glass.
            </p>

            {/* Department Hub Matrix */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '28px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '11px 14px',
                  borderRadius: '12px',
                  background: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc',
                  border: '1px solid var(--portal-border)',
                  transition: 'all 0.15s ease',
                }}
              >
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    background: 'rgba(0, 102, 255, 0.15)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <i className="fas fa-layer-group" style={{ color: '#0066ff', fontSize: '0.95rem' }}></i>
                </div>
                <div>
                  <div style={{ fontSize: '0.83rem', fontWeight: 700, color: 'var(--portal-text-main)' }}>
                    Super &amp; Executive Admin Suite
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>
                    Drag &amp; drop task matrix, system telemetry &amp; live promo studio
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '11px 14px',
                  borderRadius: '12px',
                  background: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc',
                  border: '1px solid var(--portal-border)',
                  transition: 'all 0.15s ease',
                }}
              >
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    background: 'rgba(16, 185, 129, 0.15)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <i className="fas fa-sitemap" style={{ color: '#10b981', fontSize: '0.95rem' }}></i>
                </div>
                <div>
                  <div style={{ fontSize: '0.83rem', fontWeight: 700, color: 'var(--portal-text-main)' }}>
                    Operations, Accounts &amp; Billing Dispatch
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>
                    Autonomous ticket routing, dual INR/USD billing &amp; sprint tracking
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '11px 14px',
                  borderRadius: '12px',
                  background: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc',
                  border: '1px solid var(--portal-border)',
                  transition: 'all 0.15s ease',
                }}
              >
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    background: 'rgba(139, 92, 246, 0.15)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <i className="fas fa-comments" style={{ color: '#8b5cf6', fontSize: '0.95rem' }}></i>
                </div>
                <div>
                  <div style={{ fontSize: '0.83rem', fontWeight: 700, color: 'var(--portal-text-main)' }}>
                    Real-Time Team Chat &amp; @AI Copilot
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>
                    Department channels with autonomous agent assistance
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Security Telemetry & SLA with dynamic ticker */}
          <div
            style={{
              paddingTop: '18px',
              borderTop: '1px solid var(--portal-border)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: '#10b981',
                    boxShadow: '0 0 10px #10b981',
                    display: 'inline-block',
                  }}
                />
                <span
                  style={{
                    fontSize: '0.74rem',
                    fontFamily: 'var(--portal-font-mono)',
                    color: '#10b981',
                    fontWeight: 700,
                  }}
                >
                  CLUSTER ACTIVE: 99.998% SLA
                </span>
              </div>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontFamily: 'var(--portal-font-mono)',
                  color: 'var(--portal-text-subtle)',
                }}
              >
                AES-256-GCM
              </span>
            </div>

            <div
              style={{
                fontSize: '0.7rem',
                fontFamily: 'var(--portal-font-mono)',
                color: 'var(--portal-text-muted)',
                background: isDark ? 'rgba(0, 0, 0, 0.25)' : 'rgba(0, 0, 0, 0.04)',
                padding: '6px 10px',
                borderRadius: '6px',
                border: '1px solid var(--portal-border)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              <i className="fas fa-terminal" style={{ marginRight: '6px', color: '#0066ff' }}></i>
              {telemetryLogs[telemetryIndex]}
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* RIGHT PANEL: Authentication Console & 1-Click Role Switcher */}
        {/* ================================================================= */}
        <div className="portal-login-right">
          {/* Top Utilities (Back to Website & Theme Toggle) */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <Link
              href="/"
              style={{
                color: 'var(--portal-primary)',
                textDecoration: 'none',
                fontSize: '0.84rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'transform 0.15s ease',
              }}
            >
              <i className="fas fa-arrow-left"></i> Back to Main Website
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              title="Toggle Light / Dark Mode"
              style={{
                background: isDark ? 'rgba(255, 255, 255, 0.06)' : '#f1f5f9',
                border: '1px solid var(--portal-border)',
                color: isDark ? '#fbbf24' : '#0066ff',
                padding: '7px 14px',
                borderRadius: '20px',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.2s ease',
              }}
            >
              <i className={isDark ? 'fas fa-moon' : 'fas fa-sun'}></i>
              {isDark ? 'Dark Mode' : 'Light Mode'}
            </button>
          </div>

          <div>
            <h2 className="portal-login-title">
              Sign In to Workspace
            </h2>
            <p className="portal-login-subtitle">
              Select a quick-switch test profile below or enter your official credentials.
            </p>

            {/* Quick-Switch 1-Click Role Selector */}
            <div style={{ marginBottom: '22px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '10px',
                }}
              >
                <span
                  style={{
                    fontSize: '0.74rem',
                    color: 'var(--portal-text-subtle)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.8px',
                    fontWeight: 700,
                  }}
                >
                  ⚡ One-Click Role Switcher
                </span>
                <span style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: 600 }}>
                  Pre-configured Demo Accounts
                </span>
              </div>

              <div className="portal-demo-grid">
                {DEMO_ROLES.map((role) => {
                  const isActive = selectedRole === role.key;
                  return (
                    <button
                      key={role.key}
                      type="button"
                      onClick={() => {
                        if (isActive) {
                          handleLogin(undefined, role.email, role.pass);
                        } else {
                          fillDemoAccount(role);
                        }
                      }}
                      title={isActive ? "Already selected: Click again to instant sign-in" : `Select ${role.roleName}`}
                      className={`portal-demo-btn ${isActive ? 'active' : ''}`}
                      style={{
                        position: 'relative',
                        padding: '10px 12px',
                        border: isActive
                          ? '1.5px solid var(--portal-primary)'
                          : '1px solid var(--portal-border)',
                        boxShadow: isActive ? '0 0 12px rgba(0, 102, 255, 0.25)' : 'none',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <i className={`fas ${role.icon}`} style={{ color: role.color, fontSize: '0.9rem' }}></i>
                        <div>
                          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--portal-text-main)' }}>
                            {role.roleName}
                          </div>
                          <div style={{ fontSize: '0.68rem', color: 'var(--portal-text-muted)' }}>
                            {role.scope}
                          </div>
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: '0.66rem',
                          padding: '2px 6px',
                          borderRadius: '4px',
                          background: isActive ? 'var(--portal-primary)' : 'rgba(255,255,255,0.08)',
                          color: isActive ? '#ffffff' : 'var(--portal-text-muted)',
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                      >
                        {role.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Error Banner */}
            {errorMsg && (
              <div
                style={{
                  background: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fee2e2',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  color: isDark ? '#f87171' : '#b91c1c',
                  padding: '11px 14px',
                  borderRadius: '10px',
                  fontSize: '0.84rem',
                  marginBottom: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <i className="fas fa-circle-exclamation" style={{ fontSize: '1rem', flexShrink: 0 }}></i>
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Authentication Form */}
            <form onSubmit={handleLogin}>
              <div style={{ marginBottom: '16px' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.82rem',
                    color: 'var(--portal-text-muted)',
                    marginBottom: '7px',
                    fontWeight: 600,
                  }}
                >
                  Corporate Email
                </label>
                <div className="portal-input-wrap">
                  <i className="fas fa-envelope portal-input-icon"></i>
                  <input
                    type="email"
                    placeholder="name@sapcod.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="portal-login-input"
                    required
                  />
                </div>
              </div>

              <div style={{ marginBottom: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '7px' }}>
                  <label
                    style={{
                      fontSize: '0.82rem',
                      color: 'var(--portal-text-muted)',
                      fontWeight: 600,
                      margin: 0,
                    }}
                  >
                    Account Password
                  </label>
                  <a
                    href="mailto:info@sapcod.com?subject=Password%20Reset%20Request"
                    style={{
                      fontSize: '0.76rem',
                      color: 'var(--portal-primary)',
                      textDecoration: 'none',
                      fontWeight: 600,
                    }}
                  >
                    Forgot password?
                  </a>
                </div>

                <div className="portal-input-wrap">
                  <i className="fas fa-lock portal-input-icon"></i>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="portal-login-input"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="portal-password-toggle"
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <i className={showPassword ? 'fas fa-eye-slash' : 'fas fa-eye'}></i>
                  </button>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '22px',
                }}
              >
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '0.8rem',
                    color: 'var(--portal-text-secondary)',
                    cursor: 'pointer',
                    userSelect: 'none',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    style={{
                      accentColor: 'var(--portal-primary)',
                      borderRadius: '4px',
                      cursor: 'pointer',
                    }}
                  />
                  Keep workstation session active for 30 days
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-portal-submit"
              >
                {loading ? (
                  <>
                    <i className="fas fa-circle-notch fa-spin"></i>
                    <span>Verifying Cryptographic Credentials...</span>
                  </>
                ) : (
                  <>
                    <i className="fas fa-shield-halved"></i>
                    <span>
                      {currentRole
                        ? `Authenticate & Enter as ${currentRole.roleName}`
                        : 'Authenticate & Enter Portal'}
                    </span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Secure Footer Telemetry */}
          <div
            style={{
              marginTop: '28px',
              paddingTop: '16px',
              borderTop: '1px solid var(--portal-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '0.78rem',
              color: 'var(--portal-text-subtle)',
            }}
          >
            <span>Authorized access only • Zero-Trust Gateway</span>
            <span>
              Assistance:{' '}
              <a href="mailto:info@sapcod.com" style={{ color: 'var(--portal-primary)', textDecoration: 'none' }}>
                info@sapcod.com
              </a>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
