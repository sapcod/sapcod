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
        padding: '36px 16px',
        background: isDark ? '#050813' : '#f8fafc',
        backgroundImage: isDark
          ? `
            radial-gradient(circle at 15% 20%, rgba(2, 132, 199, 0.18) 0%, transparent 45%),
            radial-gradient(circle at 85% 80%, rgba(99, 102, 241, 0.14) 0%, transparent 45%),
            radial-gradient(rgba(56, 189, 248, 0.08) 1px, transparent 1px)
          `
          : `
            radial-gradient(circle at 15% 20%, rgba(2, 132, 199, 0.08) 0%, transparent 45%),
            radial-gradient(circle at 85% 80%, rgba(99, 102, 241, 0.06) 0%, transparent 45%),
            radial-gradient(rgba(14, 165, 233, 0.06) 1px, transparent 1px)
          `,
        backgroundSize: '100% 100%, 100% 100%, 28px 28px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        overflow: 'hidden',
      }}
    >
      {/* Dynamic Ambient Background Lights */}
      <div
        style={{
          position: 'absolute',
          top: '25%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '900px',
          height: '500px',
          background: isDark
            ? 'radial-gradient(ellipse at center, rgba(0, 102, 255, 0.14), transparent 70%)'
            : 'radial-gradient(ellipse at center, rgba(0, 102, 255, 0.06), transparent 70%)',
          filter: 'blur(90px)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      <div
        className="portal-login-matrix"
        style={{
          maxWidth: '1060px',
          width: '100%',
          borderRadius: '24px',
          overflow: 'hidden',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          boxShadow: isDark
            ? '0 30px 80px -15px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(56, 189, 248, 0.2)'
            : '0 25px 60px -10px rgba(0, 0, 0, 0.08), 0 0 0 1px rgba(0, 0, 0, 0.06)',
          backdropFilter: 'blur(20px)',
          zIndex: 2,
        }}
      >
        {/* ================================================================= */}
        {/* LEFT PANEL: Enterprise Client Showcase */}
        {/* ================================================================= */}
        <div
          className="portal-login-left"
          style={{
            background: isDark ? 'rgba(11, 18, 33, 0.95)' : '#ffffff',
            padding: '44px 40px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            borderRight: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
          }}
        >
          <div>
            {/* Real SapCod Logo & Enterprise Badge */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '32px' }}>
              <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}>
                <img
                  src="/assets/sapcod_logo.png"
                  alt="SapCod Innovation Lab"
                  style={{
                    height: '38px',
                    width: 'auto',
                    maxWidth: '180px',
                    objectFit: 'contain',
                    filter: isDark ? 'drop-shadow(0 2px 8px rgba(2, 132, 199, 0.35))' : 'none',
                  }}
                />
              </Link>
              <div style={{ height: '24px', width: '1px', background: isDark ? 'rgba(255, 255, 255, 0.15)' : '#cbd5e1' }} />
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  color: '#38bdf8',
                  background: isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(2, 132, 199, 0.08)',
                  padding: '4px 10px',
                  borderRadius: '20px',
                  border: isDark ? '1px solid rgba(56, 189, 248, 0.25)' : '1px solid rgba(2, 132, 199, 0.2)',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                }}
              >
                <span
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    background: '#10b981',
                    boxShadow: '0 0 8px #10b981',
                  }}
                />
                Client Cloud
              </span>
            </div>

            <h1
              style={{
                fontSize: '1.85rem',
                fontWeight: 900,
                color: isDark ? '#ffffff' : '#0f172a',
                lineHeight: 1.25,
                margin: '0 0 14px 0',
                letterSpacing: '-0.025em',
                background: isDark
                  ? 'linear-gradient(135deg, #ffffff 0%, #cbd5e1 100%)'
                  : 'linear-gradient(135deg, #0f172a 0%, #334155 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Engineering Scalable Software &amp; Applied AI Systems
            </h1>

            <p
              style={{
                fontSize: '0.9rem',
                color: isDark ? '#94a3b8' : '#64748b',
                lineHeight: 1.6,
                margin: '0 0 36px 0',
              }}
            >
              Access your project milestones, live sprint deliverables, verified invoices, and direct channel with our principal engineering team.
            </p>

            {/* Feature Highlights with Glowing Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  padding: '16px 18px',
                  borderRadius: '14px',
                  background: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.07)' : '1px solid #e2e8f0',
                  boxShadow: isDark ? '0 4px 20px rgba(0, 0, 0, 0.2)' : 'none',
                  transition: 'all 0.2s ease',
                }}
              >
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '12px',
                    background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.2), rgba(37, 99, 235, 0.2))',
                    border: '1px solid rgba(56, 189, 248, 0.3)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <i className="fas fa-layer-group" style={{ color: '#38bdf8', fontSize: '1.05rem' }}></i>
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: isDark ? '#f1f5f9' : '#0f172a' }}>
                    Milestone &amp; Sprint Tracking
                  </div>
                  <div style={{ fontSize: '0.8rem', color: isDark ? '#94a3b8' : '#64748b', marginTop: '2px', lineHeight: 1.4 }}>
                    Live sprint updates, GitHub commit synchronization &amp; delivery timelines.
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  padding: '16px 18px',
                  borderRadius: '14px',
                  background: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.07)' : '1px solid #e2e8f0',
                  boxShadow: isDark ? '0 4px 20px rgba(0, 0, 0, 0.2)' : 'none',
                  transition: 'all 0.2s ease',
                }}
              >
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '12px',
                    background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(5, 150, 105, 0.2))',
                    border: '1px solid rgba(16, 185, 129, 0.3)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <i className="fas fa-file-invoice-dollar" style={{ color: '#10b981', fontSize: '1.05rem' }}></i>
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: isDark ? '#f1f5f9' : '#0f172a' }}>
                    Cryptographic Billing &amp; Invoices
                  </div>
                  <div style={{ fontSize: '0.8rem', color: isDark ? '#94a3b8' : '#64748b', marginTop: '2px', lineHeight: 1.4 }}>
                    Official GST receipts, automated payment milestones &amp; commercial statements.
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  padding: '16px 18px',
                  borderRadius: '14px',
                  background: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.07)' : '1px solid #e2e8f0',
                  boxShadow: isDark ? '0 4px 20px rgba(0, 0, 0, 0.2)' : 'none',
                  transition: 'all 0.2s ease',
                }}
              >
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '12px',
                    background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.2), rgba(124, 58, 237, 0.2))',
                    border: '1px solid rgba(168, 85, 247, 0.3)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <i className="fas fa-headset" style={{ color: '#a855f7', fontSize: '1.05rem' }}></i>
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: isDark ? '#f1f5f9' : '#0f172a' }}>
                    Direct Principal Architect Desk
                  </div>
                  <div style={{ fontSize: '0.8rem', color: isDark ? '#94a3b8' : '#64748b', marginTop: '2px', lineHeight: 1.4 }}>
                    Direct communication line with lead engineers and rapid architectural resolution.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SLA & Security Trust Badge */}
          <div
            style={{
              marginTop: '36px',
              paddingTop: '20px',
              borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '0.78rem',
              color: isDark ? '#94a3b8' : '#64748b',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <i className="fas fa-shield-halved" style={{ color: '#10b981', fontSize: '1rem' }}></i>
              <span>256-Bit Encrypted TLS</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <i className="fas fa-bolt" style={{ color: '#38bdf8' }}></i>
              <span>99.98% SLA Availability</span>
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* RIGHT PANEL: Sleek & Modern Login Form */}
        {/* ================================================================= */}
        <div
          className="portal-login-right"
          style={{
            background: isDark ? 'rgba(14, 22, 38, 0.98)' : '#ffffff',
            padding: '44px 40px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div>
            {/* Top Navigation Row */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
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
                  transition: 'transform 0.15s ease',
                }}
              >
                <i className="fas fa-arrow-left"></i>
                <span>Back to Home</span>
              </Link>

              <button
                type="button"
                onClick={toggleTheme}
                title="Toggle Light / Dark Mode"
                style={{
                  background: isDark ? 'rgba(255, 255, 255, 0.06)' : '#f1f5f9',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #cbd5e1',
                  color: isDark ? '#fbbf24' : '#0284c7',
                  padding: '7px 14px',
                  borderRadius: '20px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.15s ease',
                }}
              >
                <i className={isDark ? 'fas fa-moon' : 'fas fa-sun'}></i>
                <span>{isDark ? 'Dark Mode' : 'Light Mode'}</span>
              </button>
            </div>

            {/* Login Header */}
            <div style={{ marginBottom: '28px' }}>
              <h2
                style={{
                  fontSize: '1.75rem',
                  fontWeight: 800,
                  color: isDark ? '#ffffff' : '#0f172a',
                  margin: '0 0 8px 0',
                  letterSpacing: '-0.02em',
                }}
              >
                Sign In to Portal
              </h2>
              <p style={{ fontSize: '0.88rem', color: isDark ? '#94a3b8' : '#64748b', margin: 0 }}>
                Enter your registered credentials to access your dashboard.
              </p>
            </div>

            {/* Error Banner */}
            {errorMsg && (
              <div
                style={{
                  background: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fee2e2',
                  border: '1px solid rgba(239, 68, 68, 0.35)',
                  color: isDark ? '#f87171' : '#b91c1c',
                  padding: '12px 16px',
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
              <div style={{ marginBottom: '20px' }}>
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
                      padding: '12px 14px 12px 42px',
                      background: isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc',
                      border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #cbd5e1',
                      borderRadius: '10px',
                      color: isDark ? '#ffffff' : '#0f172a',
                      fontSize: '0.92rem',
                      outline: 'none',
                      transition: 'border-color 0.15s ease',
                    }}
                    onFocus={(e) => (e.target.style.borderColor = '#38bdf8')}
                    onBlur={(e) => (e.target.style.borderColor = isDark ? 'rgba(255, 255, 255, 0.12)' : '#cbd5e1')}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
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
                      padding: '12px 44px 12px 42px',
                      background: isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc',
                      border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #cbd5e1',
                      borderRadius: '10px',
                      color: isDark ? '#ffffff' : '#0f172a',
                      fontSize: '0.92rem',
                      outline: 'none',
                      transition: 'border-color 0.15s ease',
                    }}
                    onFocus={(e) => (e.target.style.borderColor = '#38bdf8')}
                    onBlur={(e) => (e.target.style.borderColor = isDark ? 'rgba(255, 255, 255, 0.12)' : '#cbd5e1')}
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
                      accentColor: '#0284c7',
                      borderRadius: '4px',
                      cursor: 'pointer',
                    }}
                  />
                  Remember me on this browser
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '13px 20px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 50%, #4f46e5 100%)',
                  border: 'none',
                  color: '#ffffff',
                  fontSize: '0.94rem',
                  fontWeight: 700,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 18px rgba(37, 99, 235, 0.4)',
                  transition: 'all 0.15s ease',
                  opacity: loading ? 0.75 : 1,
                }}
              >
                {loading ? (
                  <>
                    <i className="fas fa-circle-notch fa-spin"></i>
                    <span>Verifying Credentials...</span>
                  </>
                ) : (
                  <>
                    <i className="fas fa-arrow-right-to-bracket"></i>
                    <span>Sign In to Portal</span>
                  </>
                )}
              </button>
            </form>

            {/* ============================================================= */}
            {/* High-Impact Gateway Card: Sales & Acquisition Fleet */}
            {/* ============================================================= */}
            <div
              style={{
                marginTop: '24px',
                padding: '16px',
                borderRadius: '12px',
                background: isDark
                  ? 'linear-gradient(135deg, rgba(2, 132, 199, 0.12) 0%, rgba(168, 85, 247, 0.08) 100%)'
                  : 'linear-gradient(135deg, #f0f9ff 0%, #faf5ff 100%)',
                border: isDark ? '1px solid rgba(56, 189, 248, 0.25)' : '1px solid #bfdbfe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                boxShadow: isDark ? '0 4px 20px rgba(0, 0, 0, 0.2)' : 'none',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, #0284c7, #7c3aed)',
                    display: 'grid',
                    placeItems: 'center',
                    color: '#fff',
                    flexShrink: 0,
                    boxShadow: '0 2px 10px rgba(2, 132, 199, 0.4)',
                  }}
                >
                  <i className="fas fa-crosshairs" style={{ fontSize: '0.95rem' }}></i>
                </div>
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: isDark ? '#f1f5f9' : '#0f172a' }}>
                    Sales &amp; Acquisition Fleet
                  </div>
                  <div style={{ fontSize: '0.74rem', color: isDark ? '#94a3b8' : '#64748b' }}>
                    Leads, Outreach &amp; Conversion Hub
                  </div>
                </div>
              </div>
              <Link
                href="/acquisition/login"
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)',
                  color: '#fff',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                  boxShadow: '0 2px 8px rgba(2, 132, 199, 0.3)',
                }}
              >
                Access Fleet &rarr;
              </Link>
            </div>
          </div>

          {/* Footer Info */}
          <div
            style={{
              marginTop: '36px',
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
            <span>Authorized Enterprise Access Only</span>
            <span>
              Support:{' '}
              <a href="mailto:info@sapcod.com" style={{ color: '#38bdf8', textDecoration: 'none', fontWeight: 600 }}>
                info@sapcod.com
              </a>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
