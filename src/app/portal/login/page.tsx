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
      setErrorMsg('Please enter both your email address and password.');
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
        setErrorMsg(data.error || 'Incorrect email address or password. Please try again.');
      }
    } catch {
      setErrorMsg('Connection error. Please check your internet connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const isDark = theme === 'dark';

  return (
    <div
      className="portal-login-root"
      style={{
        position: 'relative',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        background: isDark ? '#060a12' : '#f8fafc',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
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

      <div
        className="portal-login-matrix"
        style={{
          maxWidth: '1000px',
          width: '100%',
          borderRadius: '20px',
          overflow: 'hidden',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          boxShadow: isDark
            ? '0 20px 50px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.08)'
            : '0 20px 50px rgba(0, 0, 0, 0.08), 0 0 0 1px rgba(0, 0, 0, 0.06)',
          zIndex: 2,
        }}
      >
        {/* ================================================================= */}
        {/* LEFT PANEL: Clean Platform Overview */}
        {/* ================================================================= */}
        <div
          className="portal-login-left"
          style={{
            background: isDark ? '#0b1120' : '#ffffff',
            padding: '40px 36px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            borderRight: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
          }}
        >
          <div>
            {/* Logo */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '28px' }}>
              <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <img
                  src="/assets/sapcod_logo.png"
                  alt="SapCod Logo"
                  style={{ height: '36px', width: 'auto' }}
                />
              </Link>
              <div style={{ height: '22px', width: '1px', background: isDark ? 'rgba(255, 255, 255, 0.15)' : '#cbd5e1' }} />
              <span
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  color: '#38bdf8',
                  background: isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(2, 132, 199, 0.08)',
                  padding: '3px 10px',
                  borderRadius: '6px',
                  border: isDark ? '1px solid rgba(56, 189, 248, 0.25)' : '1px solid rgba(2, 132, 199, 0.2)',
                  letterSpacing: '0.5px',
                }}
              >
                SAPCOD PORTAL
              </span>
            </div>

            <h1
              style={{
                fontSize: '1.75rem',
                fontWeight: 800,
                color: isDark ? '#f8fafc' : '#0f172a',
                lineHeight: 1.3,
                margin: '0 0 12px 0',
                letterSpacing: '-0.02em',
              }}
            >
              Welcome to Your Dashboard
            </h1>
            <p
              style={{
                fontSize: '0.9rem',
                color: isDark ? '#94a3b8' : '#64748b',
                lineHeight: 1.6,
                margin: '0 0 32px 0',
              }}
            >
              Log in to manage your active projects, view tasks, access invoices, and communicate with the team.
            </p>

            {/* Feature Highlights */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  padding: '14px 16px',
                  borderRadius: '12px',
                  background: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.06)' : '1px solid #e2e8f0',
                }}
              >
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    background: 'rgba(0, 102, 255, 0.12)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <i className="fas fa-layer-group" style={{ color: '#0066ff', fontSize: '1rem' }}></i>
                </div>
                <div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700, color: isDark ? '#f1f5f9' : '#0f172a' }}>
                    Project &amp; Task Management
                  </div>
                  <div style={{ fontSize: '0.78rem', color: isDark ? '#94a3b8' : '#64748b', marginTop: '2px' }}>
                    Track milestones, sprint updates, and deliverable timelines.
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  padding: '14px 16px',
                  borderRadius: '12px',
                  background: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.06)' : '1px solid #e2e8f0',
                }}
              >
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    background: 'rgba(16, 185, 129, 0.12)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <i className="fas fa-file-invoice-dollar" style={{ color: '#10b981', fontSize: '1rem' }}></i>
                </div>
                <div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700, color: isDark ? '#f1f5f9' : '#0f172a' }}>
                    Billing &amp; Invoices
                  </div>
                  <div style={{ fontSize: '0.78rem', color: isDark ? '#94a3b8' : '#64748b', marginTop: '2px' }}>
                    Download official receipts, quotes, and payment records.
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  padding: '14px 16px',
                  borderRadius: '12px',
                  background: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.06)' : '1px solid #e2e8f0',
                }}
              >
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    background: 'rgba(168, 85, 247, 0.12)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <i className="fas fa-comments" style={{ color: '#a855f7', fontSize: '1rem' }}></i>
                </div>
                <div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700, color: isDark ? '#f1f5f9' : '#0f172a' }}>
                    Team Chat &amp; AI Intelligence
                  </div>
                  <div style={{ fontSize: '0.78rem', color: isDark ? '#94a3b8' : '#64748b', marginTop: '2px' }}>
                    Communicate with engineers and review AI customer insights.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Security Assurance */}
          <div
            style={{
              marginTop: '32px',
              paddingTop: '18px',
              borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '0.78rem',
              color: isDark ? '#94a3b8' : '#64748b',
            }}
          >
            <i className="fas fa-shield-halved" style={{ color: '#10b981', fontSize: '1rem' }}></i>
            <span>Protected with 256-bit secure encryption</span>
          </div>
        </div>

        {/* ================================================================= */}
        {/* RIGHT PANEL: Easy-to-understand Login Form */}
        {/* ================================================================= */}
        <div
          className="portal-login-right"
          style={{
            background: isDark ? '#0e1626' : '#ffffff',
            padding: '40px 36px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div>
            {/* Top Navigation Row */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
              <Link
                href="/"
                style={{
                  color: '#38bdf8',
                  textDecoration: 'none',
                  fontSize: '0.86rem',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <i className="fas fa-arrow-left"></i> Back to Home
              </Link>

              <button
                type="button"
                onClick={toggleTheme}
                title="Toggle Light / Dark Mode"
                style={{
                  background: isDark ? 'rgba(255, 255, 255, 0.06)' : '#f1f5f9',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #cbd5e1',
                  color: isDark ? '#fbbf24' : '#0066ff',
                  padding: '6px 12px',
                  borderRadius: '20px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <i className={isDark ? 'fas fa-moon' : 'fas fa-sun'}></i>
                {isDark ? 'Dark Mode' : 'Light Mode'}
              </button>
            </div>

            {/* Login Header */}
            <div style={{ marginBottom: '24px' }}>
              <h2
                style={{
                  fontSize: '1.6rem',
                  fontWeight: 800,
                  color: isDark ? '#ffffff' : '#0f172a',
                  margin: '0 0 6px 0',
                  letterSpacing: '-0.02em',
                }}
              >
                Sign In
              </h2>
              <p style={{ fontSize: '0.88rem', color: isDark ? '#94a3b8' : '#64748b', margin: 0 }}>
                Enter your email address and password to access your account.
              </p>
            </div>

            {/* Error Banner */}
            {errorMsg && (
              <div
                style={{
                  background: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fee2e2',
                  border: '1px solid rgba(239, 68, 68, 0.35)',
                  color: isDark ? '#f87171' : '#b91c1c',
                  padding: '11px 14px',
                  borderRadius: '10px',
                  fontSize: '0.84rem',
                  marginBottom: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <i className="fas fa-circle-exclamation" style={{ fontSize: '1rem', flexShrink: 0 }}></i>
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleLogin}>
              <div style={{ marginBottom: '18px' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.84rem',
                    color: isDark ? '#cbd5e1' : '#334155',
                    marginBottom: '8px',
                    fontWeight: 600,
                  }}
                >
                  Email Address
                </label>
                <div style={{ position: 'relative' }}>
                  <i
                    className="fas fa-envelope"
                    style={{
                      position: 'absolute',
                      left: '14px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: '#64748b',
                      fontSize: '0.9rem',
                    }}
                  ></i>
                  <input
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      padding: '11px 14px 11px 40px',
                      background: isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc',
                      border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #cbd5e1',
                      borderRadius: '10px',
                      color: isDark ? '#ffffff' : '#0f172a',
                      fontSize: '0.9rem',
                      outline: 'none',
                    }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <label
                    style={{
                      fontSize: '0.84rem',
                      color: isDark ? '#cbd5e1' : '#334155',
                      fontWeight: 600,
                      margin: 0,
                    }}
                  >
                    Password
                  </label>
                  <a
                    href="mailto:info@sapcod.com?subject=Password%20Reset%20Request"
                    style={{
                      fontSize: '0.78rem',
                      color: '#38bdf8',
                      textDecoration: 'none',
                      fontWeight: 600,
                    }}
                  >
                    Forgot password?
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
                      color: '#64748b',
                      fontSize: '0.9rem',
                    }}
                  ></i>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      padding: '11px 42px 11px 40px',
                      background: isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc',
                      border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #cbd5e1',
                      borderRadius: '10px',
                      color: isDark ? '#ffffff' : '#0f172a',
                      fontSize: '0.9rem',
                      outline: 'none',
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
                      color: '#64748b',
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

              {/* Remember Me */}
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '24px' }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '0.84rem',
                    color: isDark ? '#94a3b8' : '#64748b',
                    cursor: 'pointer',
                    userSelect: 'none',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    style={{
                      accentColor: '#0066ff',
                      borderRadius: '4px',
                      cursor: 'pointer',
                    }}
                  />
                  Remember me on this device
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '12px 20px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)',
                  border: 'none',
                  color: '#ffffff',
                  fontSize: '0.92rem',
                  fontWeight: 700,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 14px rgba(37, 99, 235, 0.35)',
                  transition: 'all 0.15s ease',
                  opacity: loading ? 0.7 : 1,
                }}
              >
                {loading ? (
                  <>
                    <i className="fas fa-circle-notch fa-spin"></i>
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <i className="fas fa-arrow-right-to-bracket"></i>
                    <span>Sign In</span>
                  </>
                )}
              </button>
            </form>

            {/* Direct Link to Client Acquisition Portal */}
            <div
              style={{
                marginTop: '20px',
                padding: '12px 14px',
                borderRadius: '8px',
                background: isDark ? 'rgba(2, 132, 199, 0.08)' : '#eff6ff',
                border: isDark ? '1px solid rgba(56, 189, 248, 0.2)' : '1px solid #bfdbfe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <i className="fas fa-bullseye" style={{ color: '#0284c7' }}></i>
                <span style={{ fontSize: '0.82rem', color: isDark ? '#cbd5e1' : '#1e3a8a', fontWeight: 600 }}>
                  Sales &amp; Acquisition Fleet
                </span>
              </div>
              <Link
                href="/acquisition/login"
                style={{
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: '#0284c7',
                  textDecoration: 'none',
                }}
              >
                Acquisition Login &rarr;
              </Link>
            </div>
          </div>

          {/* Footer Info */}
          <div
            style={{
              marginTop: '32px',
              paddingTop: '18px',
              borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '0.78rem',
              color: isDark ? '#64748b' : '#94a3b8',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <span>Authorized access only</span>
            <span>
              Support:{' '}
              <a href="mailto:info@sapcod.com" style={{ color: '#38bdf8', textDecoration: 'none' }}>
                info@sapcod.com
              </a>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
