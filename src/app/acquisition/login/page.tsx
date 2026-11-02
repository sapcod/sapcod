'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import '@/styles/acquisition.css';

export default function AcquisitionLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Sync theme with site-wide sapcod-theme
  useEffect(() => {
    const currentDomTheme = document.documentElement.getAttribute('data-theme') as 'dark' | 'light' | null;
    const savedTheme = (localStorage.getItem('sapcod-theme') as 'dark' | 'light') || currentDomTheme || 'dark';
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/acquisition/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: identifier.trim(),
          password: password.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Login failed. Please verify credentials.');
      }

      router.push(data.redirectUrl || '/acquisition/dashboard');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleFillDemo = (username: string, roleLabel: string) => {
    setIdentifier(username);
    setPassword('SapCod@2026');
    setSelectedRole(roleLabel);
    setError(null);
  };

  const isDark = theme === 'dark';

  return (
    <div
      style={{
        minHeight: '100vh',
        position: 'relative',
        background: isDark ? '#040711' : '#f1f5f9',
        backgroundImage: isDark
          ? `
            radial-gradient(circle at 50% 15%, rgba(2, 132, 199, 0.22) 0%, transparent 60%),
            radial-gradient(circle at 85% 85%, rgba(168, 85, 247, 0.15) 0%, transparent 50%),
            radial-gradient(rgba(56, 189, 248, 0.08) 1px, transparent 1px)
          `
          : `
            radial-gradient(circle at 50% 15%, rgba(2, 132, 199, 0.08) 0%, transparent 60%),
            radial-gradient(circle at 85% 85%, rgba(168, 85, 247, 0.06) 0%, transparent 50%),
            radial-gradient(rgba(14, 165, 233, 0.06) 1px, transparent 1px)
          `,
        backgroundSize: '100% 100%, 100% 100%, 28px 28px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px 16px',
        color: isDark ? '#f8fafc' : '#0f172a',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        overflow: 'hidden',
        boxSizing: 'border-box',
        transition: 'background 0.25s ease',
      }}
    >
      {/* Central Ambient Glow */}
      <div
        style={{
          position: 'absolute',
          top: '30%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '600px',
          height: '320px',
          background: isDark
            ? 'radial-gradient(ellipse at center, rgba(0, 102, 255, 0.18), transparent 70%)'
            : 'radial-gradient(ellipse at center, rgba(0, 102, 255, 0.06), transparent 70%)',
          filter: 'blur(80px)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          width: '100%',
          maxWidth: '460px',
          background: isDark ? 'rgba(11, 18, 33, 0.92)' : '#ffffff',
          border: isDark ? '1px solid rgba(56, 189, 248, 0.25)' : '1px solid #e2e8f0',
          borderRadius: '20px',
          padding: '28px 28px',
          backdropFilter: 'blur(24px)',
          boxShadow: isDark
            ? '0 25px 70px -15px rgba(0, 0, 0, 0.8), 0 0 40px rgba(2, 132, 199, 0.15)'
            : '0 20px 45px -10px rgba(15, 23, 42, 0.08), 0 0 0 1px rgba(15, 23, 42, 0.04)',
          transition: 'all 0.25s ease',
        }}
      >
        {/* Top Control Bar: Back to Home + Light/Dark Toggle */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <Link
            href="/"
            style={{
              color: isDark ? '#38bdf8' : '#0284c7',
              textDecoration: 'none',
              fontSize: '0.8rem',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <i className="fas fa-arrow-left" style={{ fontSize: '0.74rem' }}></i>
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
              padding: '4px 10px',
              borderRadius: '16px',
              fontSize: '0.74rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              transition: 'all 0.15s ease',
            }}
          >
            <i className={isDark ? 'fas fa-moon' : 'fas fa-sun'} style={{ fontSize: '0.75rem' }}></i>
            <span>{isDark ? 'Dark Mode' : 'Light Mode'}</span>
          </button>
        </div>

        {/* Brand Header with Real SapCod Logo */}
        <div style={{ textAlign: 'center', marginBottom: '18px' }}>
          <Link href="/" style={{ display: 'inline-block', textDecoration: 'none' }}>
            <img
              src="/assets/sapcod_logo.png"
              alt="SapCod Innovation Lab"
              style={{
                height: '36px',
                width: 'auto',
                maxWidth: '180px',
                objectFit: 'contain',
                filter: isDark ? 'drop-shadow(0 4px 12px rgba(2, 132, 199, 0.35))' : 'none',
                marginBottom: '10px',
              }}
            />
          </Link>

          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.7rem',
                fontWeight: 800,
                letterSpacing: '0.06em',
                color: isDark ? '#38bdf8' : '#0284c7',
                background: isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(2, 132, 199, 0.08)',
                border: isDark ? '1px solid rgba(56, 189, 248, 0.3)' : '1px solid rgba(2, 132, 199, 0.2)',
                padding: '3px 10px',
                borderRadius: '16px',
                textTransform: 'uppercase',
              }}
            >
              <span className="acq-pulse-dot"></span>
              Sales &amp; Acquisition Fleet
            </span>
          </div>

          <h1
            style={{
              fontSize: '1.45rem',
              fontWeight: 800,
              color: isDark ? '#ffffff' : '#0f172a',
              margin: '0 0 4px 0',
              letterSpacing: '-0.02em',
            }}
          >
            Acquisition Master Console
          </h1>
          <p style={{ fontSize: '0.8rem', color: isDark ? '#94a3b8' : '#64748b', margin: 0, lineHeight: 1.4 }}>
            Outreach management, Pine Script pipelines &amp; client conversion operations.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div
            style={{
              background: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fee2e2',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              color: isDark ? '#f87171' : '#b91c1c',
              padding: '9px 12px',
              borderRadius: '8px',
              marginBottom: '14px',
              fontSize: '0.8rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <i className="fas fa-circle-exclamation" style={{ fontSize: '0.9rem', flexShrink: 0 }}></i>
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: isDark ? '#cbd5e1' : '#334155', fontWeight: 600, marginBottom: '5px' }}>
              Username or Email
            </label>
            <div style={{ position: 'relative' }}>
              <i
                className="fas fa-user-shield"
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#64748b',
                  fontSize: '0.82rem',
                }}
              />
              <input
                type="text"
                required
                placeholder="superadmin, acqadmin, or salesexec"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  setSelectedRole(null);
                }}
                style={{
                  width: '100%',
                  background: isDark ? 'rgba(7, 12, 24, 0.95)' : '#ffffff',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #cbd5e1',
                  borderRadius: '8px',
                  padding: '10px 12px 10px 36px',
                  color: isDark ? '#fff' : '#0f172a',
                  fontSize: '0.88rem',
                  outline: 'none',
                  transition: 'border-color 0.15s ease',
                  boxSizing: 'border-box',
                }}
                onFocus={(e) => (e.target.style.borderColor = '#0284c7')}
                onBlur={(e) => (e.target.style.borderColor = isDark ? 'rgba(255, 255, 255, 0.12)' : '#cbd5e1')}
              />
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
              <label style={{ fontSize: '0.78rem', color: isDark ? '#cbd5e1' : '#334155', fontWeight: 600, margin: 0 }}>
                Fleet Access Password
              </label>
              <a
                href="mailto:info@sapcod.com?subject=Acquisition%20Fleet%20Access%20Request"
                style={{ fontSize: '0.74rem', color: isDark ? '#38bdf8' : '#0284c7', textDecoration: 'none', fontWeight: 600 }}
              >
                Need Access?
              </a>
            </div>
            <div style={{ position: 'relative' }}>
              <i
                className="fas fa-lock"
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#64748b',
                  fontSize: '0.82rem',
                }}
              />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  background: isDark ? 'rgba(7, 12, 24, 0.95)' : '#ffffff',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #cbd5e1',
                  borderRadius: '8px',
                  padding: '10px 38px 10px 36px',
                  color: isDark ? '#fff' : '#0f172a',
                  fontSize: '0.88rem',
                  outline: 'none',
                  transition: 'border-color 0.15s ease',
                  boxSizing: 'border-box',
                }}
                onFocus={(e) => (e.target.style.borderColor = '#0284c7')}
                onBlur={(e) => (e.target.style.borderColor = isDark ? 'rgba(255, 255, 255, 0.12)' : '#cbd5e1')}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#64748b',
                  cursor: 'pointer',
                  fontSize: '0.82rem',
                  padding: '4px',
                }}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                <i className={showPassword ? 'fas fa-eye-slash' : 'fas fa-eye'} />
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: '4px',
              padding: '11px 16px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 50%, #4f46e5 100%)',
              border: 'none',
              color: '#fff',
              fontSize: '0.88rem',
              fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 4px 14px rgba(37, 99, 235, 0.35)',
              transition: 'all 0.15s ease',
              opacity: loading ? 0.75 : 1,
            }}
          >
            {loading ? (
              <>
                <i className="fas fa-circle-notch fa-spin"></i>
                <span>Authenticating Fleet Access...</span>
              </>
            ) : (
              <>
                <i className="fas fa-arrow-right-to-bracket"></i>
                <span>Sign In to Acquisition Hub</span>
              </>
            )}
          </button>
        </form>

        {/* Quick Demo Role Selector Chips */}
        <div
          style={{
            marginTop: '16px',
            paddingTop: '14px',
            borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '8px',
            }}
          >
            <span
              style={{
                fontSize: '0.7rem',
                color: isDark ? '#94a3b8' : '#64748b',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              1-Click Demo Credentials
            </span>
            {selectedRole && (
              <span style={{ fontSize: '0.7rem', color: '#10b981', fontWeight: 700 }}>
                ✓ {selectedRole} filled
              </span>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
            <button
              type="button"
              onClick={() => handleFillDemo('superadmin', 'Super Admin')}
              style={{
                background: selectedRole === 'Super Admin'
                  ? (isDark ? 'rgba(56, 189, 248, 0.25)' : 'rgba(2, 132, 199, 0.15)')
                  : (isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc'),
                border: selectedRole === 'Super Admin'
                  ? '1px solid #0284c7'
                  : (isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0'),
                color: isDark ? '#38bdf8' : '#0284c7',
                padding: '6px 6px',
                borderRadius: '6px',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              👑 Super Admin
            </button>

            <button
              type="button"
              onClick={() => handleFillDemo('acqadmin', 'Acq Admin')}
              style={{
                background: selectedRole === 'Acq Admin'
                  ? (isDark ? 'rgba(168, 85, 247, 0.25)' : 'rgba(147, 51, 234, 0.15)')
                  : (isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc'),
                border: selectedRole === 'Acq Admin'
                  ? '1px solid #a855f7'
                  : (isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0'),
                color: isDark ? '#c084fc' : '#7e22ce',
                padding: '6px 6px',
                borderRadius: '6px',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              🛡️ Acq Admin
            </button>

            <button
              type="button"
              onClick={() => handleFillDemo('salesmanager', 'Sales Manager')}
              style={{
                background: selectedRole === 'Sales Manager'
                  ? (isDark ? 'rgba(16, 185, 129, 0.25)' : 'rgba(16, 185, 129, 0.15)')
                  : (isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc'),
                border: selectedRole === 'Sales Manager'
                  ? '1px solid #10b981'
                  : (isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0'),
                color: isDark ? '#34d399' : '#059669',
                padding: '6px 6px',
                borderRadius: '6px',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              📊 Manager
            </button>

            <button
              type="button"
              onClick={() => handleFillDemo('salesexec', 'Sales Executive')}
              style={{
                background: selectedRole === 'Sales Executive'
                  ? (isDark ? 'rgba(251, 191, 36, 0.25)' : 'rgba(217, 119, 6, 0.15)')
                  : (isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc'),
                border: selectedRole === 'Sales Executive'
                  ? '1px solid #f59e0b'
                  : (isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0'),
                color: isDark ? '#fbbf24' : '#d97706',
                padding: '6px 6px',
                borderRadius: '6px',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              💼 Sales Rep
            </button>

            <button
              type="button"
              onClick={() => handleFillDemo('viewer', 'Viewer')}
              style={{
                background: selectedRole === 'Viewer'
                  ? (isDark ? 'rgba(148, 163, 184, 0.25)' : 'rgba(100, 116, 139, 0.15)')
                  : (isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc'),
                border: selectedRole === 'Viewer'
                  ? '1px solid #94a3b8'
                  : (isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0'),
                color: isDark ? '#94a3b8' : '#475569',
                padding: '6px 6px',
                borderRadius: '6px',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              👁️ Viewer
            </button>

            <div
              style={{
                display: 'grid',
                placeItems: 'center',
                fontSize: '0.68rem',
                color: isDark ? '#64748b' : '#94a3b8',
                fontFamily: 'monospace',
                background: isDark ? 'transparent' : '#f8fafc',
                borderRadius: '6px',
                border: isDark ? 'none' : '1px dashed #cbd5e1',
              }}
            >
              SapCod@2026
            </div>
          </div>
        </div>

        {/* Cross Portal Navigation Switcher */}
        <div
          style={{
            marginTop: '14px',
            padding: '9px 12px',
            borderRadius: '8px',
            background: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc',
            border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.76rem', color: isDark ? '#94a3b8' : '#64748b' }}>
            <i className="fas fa-cube" style={{ color: '#0284c7' }}></i>
            <span>Client &amp; Engineering Portal:</span>
          </div>
          <Link
            href="/portal/login"
            style={{
              fontSize: '0.76rem',
              fontWeight: 700,
              color: isDark ? '#38bdf8' : '#0284c7',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            Client Login &rarr;
          </Link>
        </div>

        {/* Security Trust Strip */}
        <div
          style={{
            marginTop: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            fontSize: '0.7rem',
            color: isDark ? '#64748b' : '#94a3b8',
            flexWrap: 'wrap',
          }}
        >
          <span>🔒 256-Bit Encrypted</span>
          <span>&bull;</span>
          <span>🛡️ RBAC Enforced</span>
          <span>&bull;</span>
          <Link href="/" style={{ color: isDark ? '#64748b' : '#94a3b8', textDecoration: 'none' }}>
            SapCod.com &larr;
          </Link>
        </div>
      </div>
    </div>
  );
}
