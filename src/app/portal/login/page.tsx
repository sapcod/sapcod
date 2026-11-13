'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

export default function PortalLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const [activeHelpRole, setActiveHelpRole] = useState<'client' | 'staff' | 'admin'>('client');

  // Synchronize with document and local storage theme
  useEffect(() => {
    const currentDomTheme = document.documentElement.getAttribute('data-theme') as 'dark' | 'light' | null;
    const savedTheme = (localStorage.getItem('sapcod-theme') as 'dark' | 'light') || currentDomTheme || 'light';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);

    const handleThemeEvent = (e: any) => {
      const newTheme = e.detail?.theme || (localStorage.getItem('sapcod-theme') as 'dark' | 'light') || 'light';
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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const loginEmail = email.trim();
    const loginPassword = password.trim();

    if (!loginEmail || !loginPassword) {
      setErrorMsg('कृपया अपना ईमेल/यूजरनेम और पासवर्ड दर्ज करें (Please enter both email and password).');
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
        const destination = data.redirectUrl || '/portal/client';
        window.location.href = destination;
      } else {
        setErrorMsg(data.error || 'अमान्य क्रेडेंशियल्स! कृपया अपना ईमेल और पासवर्ड दोबारा जांचें (Invalid credentials).');
      }
    } catch {
      setErrorMsg('सर्वर से संपर्क नहीं हो पाया। कृपया इंटरनेट कनेक्शन जांचें (Connection error).');
    } finally {
      setLoading(false);
    }
  };

  const isDark = theme === 'dark';

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        background: isDark ? '#060a14' : '#f8fafc',
        color: isDark ? '#f8fafc' : '#0f172a',
        fontFamily: 'var(--font-sans, system-ui, -apple-system, sans-serif)',
        transition: 'background 0.2s ease, color 0.2s ease',
        boxSizing: 'border-box',
      }}
    >
      {/* Top Bar: Home Link & Theme Toggle */}
      <div
        style={{
          width: '100%',
          maxWidth: '520px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
        }}
      >
        <Link
          href="/"
          style={{
            color: isDark ? '#38bdf8' : '#0066ff',
            textDecoration: 'none',
            fontSize: '0.85rem',
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 12px',
            borderRadius: '8px',
            background: isDark ? 'rgba(255, 255, 255, 0.04)' : '#ffffff',
            border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
          }}
        >
          <i className="fas fa-arrow-left" style={{ fontSize: '0.75rem' }}></i>
          <span>← Back to SapCod Home</span>
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          style={{
            background: isDark ? 'rgba(255, 255, 255, 0.05)' : '#ffffff',
            border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #e2e8f0',
            color: isDark ? '#fbbf24' : '#0066ff',
            padding: '6px 14px',
            borderRadius: '8px',
            fontSize: '0.8rem',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <i className={isDark ? 'fas fa-moon' : 'fas fa-sun'}></i>
          <span>{isDark ? 'Dark Mode' : 'Light Mode'}</span>
        </button>
      </div>

      {/* Main Single Clean Login Card */}
      <div
        style={{
          width: '100%',
          maxWidth: '520px',
          background: isDark ? '#0d1526' : '#ffffff',
          border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #e2e8f0',
          borderRadius: '16px',
          boxShadow: isDark
            ? '0 20px 45px -10px rgba(0, 0, 0, 0.6)'
            : '0 10px 30px -5px rgba(15, 23, 42, 0.08)',
          padding: '36px 32px',
          boxSizing: 'border-box',
        }}
      >
        {/* Brand & Heading */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{ display: 'inline-block', marginBottom: '14px' }}>
            <img
              src="/assets/sapcod_logo.png"
              alt="SapCod Innovation Lab Pvt Ltd"
              style={{
                height: '42px',
                width: 'auto',
                maxWidth: '220px',
                objectFit: 'contain',
              }}
            />
          </div>
          <h1
            style={{
              fontSize: '1.4rem',
              fontWeight: 800,
              margin: '0 0 6px',
              color: isDark ? '#ffffff' : '#0f172a',
              letterSpacing: '-0.02em',
            }}
          >
            Unified Portal Login
          </h1>
          <p
            style={{
              fontSize: '0.85rem',
              color: isDark ? '#94a3b8' : '#64748b',
              margin: 0,
              lineHeight: 1.5,
            }}
          >
            Single Sign-On for <strong>Clients, Staff, Managers &amp; Admins</strong>.<br />
            Our system automatically directs you to your designated dashboard.
          </p>
        </div>

        {/* Error Notice */}
        {errorMsg && (
          <div
            style={{
              background: isDark ? 'rgba(239, 68, 68, 0.15)' : '#fee2e2',
              border: isDark ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid #fca5a5',
              color: isDark ? '#fca5a5' : '#b91c1c',
              padding: '12px 14px',
              borderRadius: '10px',
              fontSize: '0.85rem',
              marginBottom: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <i className="fas fa-circle-exclamation" style={{ flexShrink: 0 }}></i>
            <span style={{ lineHeight: 1.4 }}>{errorMsg}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div>
            <label
              htmlFor="login-email"
              style={{
                display: 'block',
                fontSize: '0.82rem',
                fontWeight: 700,
                color: isDark ? '#cbd5e1' : '#334155',
                marginBottom: '6px',
              }}
            >
              Email Address / Registered Email *
            </label>
            <div style={{ position: 'relative' }}>
              <i
                className="fas fa-envelope"
                style={{
                  position: 'absolute',
                  left: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94a3b8',
                  fontSize: '0.9rem',
                }}
              />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="client@company.com or staff@sapcod.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '12px 14px 12px 42px',
                  background: isDark ? '#080d1a' : '#f8fafc',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #cbd5e1',
                  borderRadius: '10px',
                  color: isDark ? '#ffffff' : '#0f172a',
                  fontSize: '0.92rem',
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.15s ease',
                }}
              />
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <label
                htmlFor="login-password"
                style={{
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  color: isDark ? '#cbd5e1' : '#334155',
                  margin: 0,
                }}
              >
                Password *
              </label>
              <a
                href="mailto:info@sapcod.com?subject=SapCod%20Portal%20Password%20Reset"
                style={{
                  fontSize: '0.78rem',
                  color: isDark ? '#38bdf8' : '#0066ff',
                  textDecoration: 'none',
                  fontWeight: 600,
                }}
              >
                Forgot Password?
              </a>
            </div>

            <div style={{ position: 'relative' }}>
              <i
                className="fas fa-lock"
                style={{
                  position: 'absolute',
                  left: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94a3b8',
                  fontSize: '0.9rem',
                }}
              />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your secret password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '12px 42px 12px 42px',
                  background: isDark ? '#080d1a' : '#f8fafc',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #cbd5e1',
                  borderRadius: '10px',
                  color: isDark ? '#ffffff' : '#0f172a',
                  fontSize: '0.92rem',
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.15s ease',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  padding: '4px',
                }}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                <i className={showPassword ? 'fas fa-eye-slash' : 'fas fa-eye'}></i>
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.82rem',
                color: isDark ? '#94a3b8' : '#64748b',
                cursor: 'pointer',
                userSelect: 'none',
              }}
            >
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                style={{ accentColor: '#0066ff', cursor: 'pointer' }}
              />
              Remember me on this browser
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '13px 20px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #0066ff 0%, #0284c7 100%)',
              border: 'none',
              color: '#ffffff',
              fontSize: '0.95rem',
              fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              boxShadow: '0 4px 14px rgba(0, 102, 255, 0.3)',
              opacity: loading ? 0.75 : 1,
              marginTop: '4px',
            }}
          >
            {loading ? (
              <>
                <i className="fas fa-circle-notch fa-spin"></i>
                <span>Signing In...</span>
              </>
            ) : (
              <>
                <i className="fas fa-arrow-right-to-bracket"></i>
                <span>Sign In to Dashboard</span>
              </>
            )}
          </button>
        </form>

        {/* Clear, Simple Help Tabs: What should I use? */}
        <div
          style={{
            marginTop: '28px',
            paddingTop: '20px',
            borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
          }}
        >
          <div style={{ fontSize: '0.78rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.6px', color: isDark ? '#94a3b8' : '#64748b', marginBottom: '10px', textAlign: 'center' }}>
            Where do I get my login details?
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px', marginBottom: '12px' }}>
            <button
              type="button"
              onClick={() => setActiveHelpRole('client')}
              style={{
                padding: '6px 8px',
                borderRadius: '8px',
                border: activeHelpRole === 'client'
                  ? '1px solid #0066ff'
                  : isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0',
                background: activeHelpRole === 'client'
                  ? (isDark ? 'rgba(0,102,255,0.2)' : 'rgba(0,102,255,0.1)')
                  : 'transparent',
                color: activeHelpRole === 'client' ? '#0066ff' : 'inherit',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              🏢 Clients
            </button>
            <button
              type="button"
              onClick={() => setActiveHelpRole('staff')}
              style={{
                padding: '6px 8px',
                borderRadius: '8px',
                border: activeHelpRole === 'staff'
                  ? '1px solid #0066ff'
                  : isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0',
                background: activeHelpRole === 'staff'
                  ? (isDark ? 'rgba(0,102,255,0.2)' : 'rgba(0,102,255,0.1)')
                  : 'transparent',
                color: activeHelpRole === 'staff' ? '#0066ff' : 'inherit',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              👨‍💻 Team / Staff
            </button>
            <button
              type="button"
              onClick={() => setActiveHelpRole('admin')}
              style={{
                padding: '6px 8px',
                borderRadius: '8px',
                border: activeHelpRole === 'admin'
                  ? '1px solid #0066ff'
                  : isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0',
                background: activeHelpRole === 'admin'
                  ? (isDark ? 'rgba(0,102,255,0.2)' : 'rgba(0,102,255,0.1)')
                  : 'transparent',
                color: activeHelpRole === 'admin' ? '#0066ff' : 'inherit',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              🛡️ Admin
            </button>
          </div>

          <div
            style={{
              background: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc',
              border: isDark ? '1px solid rgba(255, 255, 255, 0.06)' : '1px solid #e2e8f0',
              borderRadius: '10px',
              padding: '12px 14px',
              fontSize: '0.8rem',
              lineHeight: 1.5,
              color: isDark ? '#cbd5e1' : '#475569',
            }}
          >
            {activeHelpRole === 'client' && (
              <div>
                <strong>For Clients:</strong> When you submit a quote on SapCod, your client account is automatically provisioned and login credentials are sent to your registered email. Once logged in, your proposals, project progress, milestones, and billing updates will appear as soon as the team publishes them.
              </div>
            )}
            {activeHelpRole === 'staff' && (
              <div>
                <strong>For Engineering &amp; Operations Staff:</strong> Use your assigned <code>@sapcod.com</code> email and corporate password to access assigned department tasks, client milestones, and tickets.
              </div>
            )}
            {activeHelpRole === 'admin' && (
              <div>
                <strong>For Management &amp; Super Admins:</strong> Sign in with your administrative credentials to access full system control, client project provisioning, invoicing, and leads.
              </div>
            )}
          </div>
        </div>

        {/* Optional Sales Link */}
        <div style={{ marginTop: '16px', textAlign: 'center' }}>
          <Link
            href="/acquisition/login"
            style={{
              fontSize: '0.78rem',
              color: isDark ? '#38bdf8' : '#0066ff',
              textDecoration: 'none',
              fontWeight: 600,
            }}
          >
            Looking for Sales &amp; Acquisition Fleet? Click here &rarr;
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer
        style={{
          marginTop: '24px',
          textAlign: 'center',
          fontSize: '0.78rem',
          color: isDark ? '#64748b' : '#94a3b8',
        }}
      >
        <div>SapCod Innovation Lab Pvt Ltd &bull; Secure Enterprise Portal</div>
        <div style={{ marginTop: '4px' }}>
          Need assistance? Email{' '}
          <a
            href="mailto:info@sapcod.com"
            style={{ color: isDark ? '#38bdf8' : '#0066ff', textDecoration: 'none', fontWeight: 600 }}
          >
            info@sapcod.com
          </a>
        </div>
      </footer>
    </div>
  );
}
