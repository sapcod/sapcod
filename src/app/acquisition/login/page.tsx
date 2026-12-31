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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Forgot Password Mode
  const [forgotMode, setForgotMode] = useState(false);
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMsg, setResetMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Sync theme with site-wide sapcod-theme
  useEffect(() => {
    const currentDomTheme = document.documentElement.getAttribute('data-theme') as 'dark' | 'light' | null;
    const savedTheme = (localStorage.getItem('sapcod-theme') as 'dark' | 'light') || currentDomTheme || 'dark';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);

    const params = new URLSearchParams(window.location.search);
    if (params.get('forgot') === '1') {
      setForgotMode(true);
    }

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

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetIdentifier.trim()) {
      setResetMsg({ type: 'err', text: 'Please enter your registered email address or username.' });
      return;
    }
    setResetLoading(true);
    setResetMsg(null);
    try {
      const res = await fetch('/api/acquisition/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: resetIdentifier.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setResetMsg({
          type: 'ok',
          text: data.message || 'Password reset link sent! Please check your inbox.',
        });
      } else {
        setResetMsg({ type: 'err', text: data.error || 'Unable to send reset link.' });
      }
    } catch {
      setResetMsg({ type: 'err', text: 'Network error. Please try again.' });
    } finally {
      setResetLoading(false);
    }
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
          padding: '32px 30px',
          backdropFilter: 'blur(24px)',
          boxShadow: isDark
            ? '0 25px 70px -15px rgba(0, 0, 0, 0.8), 0 0 40px rgba(2, 132, 199, 0.15)'
            : '0 20px 45px -10px rgba(15, 23, 42, 0.08), 0 0 0 1px rgba(15, 23, 42, 0.04)',
          transition: 'all 0.25s ease',
        }}
      >
        {/* Top Control Bar: Back to Home + Light/Dark Toggle */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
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
        <div style={{ textAlign: 'center', marginBottom: '22px' }}>
          <Link href="/" style={{ display: 'inline-block', textDecoration: 'none' }}>
            <img
              src="/assets/sapcod_logo.png"
              alt="SapCod Innovation Lab"
              style={{
                height: '38px',
                width: 'auto',
                maxWidth: '190px',
                objectFit: 'contain',
                filter: isDark ? 'drop-shadow(0 4px 12px rgba(2, 132, 199, 0.35))' : 'none',
                marginBottom: '12px',
              }}
            />
          </Link>

          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '10px' }}>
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
              fontSize: '1.5rem',
              fontWeight: 800,
              color: isDark ? '#ffffff' : '#0f172a',
              margin: '0 0 6px 0',
              letterSpacing: '-0.02em',
            }}
          >
            Acquisition Master Console
          </h1>
          <p style={{ fontSize: '0.82rem', color: isDark ? '#94a3b8' : '#64748b', margin: 0, lineHeight: 1.45 }}>
            Outreach management, Pine Script pipelines &amp; client conversion operations.
          </p>
        </div>

        {/* Error Alert */}
        {!forgotMode && error && (
          <div
            style={{
              background: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fee2e2',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              color: isDark ? '#f87171' : '#b91c1c',
              padding: '10px 14px',
              borderRadius: '8px',
              marginBottom: '16px',
              fontSize: '0.82rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <i className="fas fa-circle-exclamation" style={{ fontSize: '0.9rem', flexShrink: 0 }}></i>
            <span>{error}</span>
          </div>
        )}

        {/* Login Form / Forgot Password Form */}
        {!forgotMode ? (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: isDark ? '#cbd5e1' : '#334155', fontWeight: 600, marginBottom: '6px' }}>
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
                  fontSize: '0.84rem',
                }}
              />
              <input
                type="text"
                required
                placeholder="Enter username or work email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                style={{
                  width: '100%',
                  background: isDark ? 'rgba(7, 12, 24, 0.95)' : '#ffffff',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #cbd5e1',
                  borderRadius: '8px',
                  padding: '11px 12px 11px 36px',
                  color: isDark ? '#fff' : '#0f172a',
                  fontSize: '0.9rem',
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <label style={{ fontSize: '0.8rem', color: isDark ? '#cbd5e1' : '#334155', fontWeight: 600, margin: 0 }}>
                Fleet Access Password
              </label>
              <button
                type="button"
                onClick={() => {
                  setForgotMode(true);
                  setResetIdentifier(identifier);
                  setResetMsg(null);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '0.74rem',
                  color: isDark ? '#38bdf8' : '#0284c7',
                  cursor: 'pointer',
                  fontWeight: 600,
                  padding: 0,
                }}
              >
                Forgot Password?
              </button>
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
                  fontSize: '0.84rem',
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
                  padding: '11px 38px 11px 36px',
                  color: isDark ? '#fff' : '#0f172a',
                  fontSize: '0.9rem',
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
                  fontSize: '0.84rem',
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
              marginTop: '6px',
              padding: '12px 16px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 50%, #4f46e5 100%)',
              border: 'none',
              color: '#fff',
              fontSize: '0.9rem',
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
        ) : (
        <form onSubmit={handleForgotPassword} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {resetMsg && (
            <div
              style={{
                background: resetMsg.type === 'ok' ? (isDark ? 'rgba(16, 185, 129, 0.14)' : '#ecfdf5') : (isDark ? 'rgba(239, 68, 68, 0.12)' : '#fee2e2'),
                border: `1px solid ${resetMsg.type === 'ok' ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)'}`,
                color: resetMsg.type === 'ok' ? (isDark ? '#34d399' : '#059669') : (isDark ? '#f87171' : '#b91c1c'),
                padding: '10px 14px',
                borderRadius: '8px',
                fontSize: '0.82rem',
                fontWeight: 600,
              }}
            >
              {resetMsg.text}
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: isDark ? '#cbd5e1' : '#334155', fontWeight: 600, marginBottom: '6px' }}>
              Registered Email or Username
            </label>
            <input
              type="text"
              required
              placeholder="Enter your email or username"
              value={resetIdentifier}
              onChange={(e) => setResetIdentifier(e.target.value)}
              style={{
                width: '100%',
                background: isDark ? 'rgba(7, 12, 24, 0.95)' : '#ffffff',
                border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #cbd5e1',
                borderRadius: '8px',
                padding: '11px 12px',
                color: isDark ? '#fff' : '#0f172a',
                fontSize: '0.9rem',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <button
            type="submit"
            disabled={resetLoading}
            style={{
              marginTop: '4px',
              padding: '12px 16px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 50%, #4f46e5 100%)',
              border: 'none',
              color: '#fff',
              fontSize: '0.9rem',
              fontWeight: 700,
              cursor: resetLoading ? 'not-allowed' : 'pointer',
              opacity: resetLoading ? 0.75 : 1,
            }}
          >
            {resetLoading ? 'Sending Reset Link...' : 'Send Password Reset Link'}
          </button>

          <button
            type="button"
            onClick={() => setForgotMode(false)}
            style={{
              background: 'none',
              border: 'none',
              color: isDark ? '#38bdf8' : '#0284c7',
              fontSize: '0.84rem',
              fontWeight: 700,
              cursor: 'pointer',
              padding: '4px',
            }}
          >
            ← Back to Sign In
          </button>
        </form>
        )}

        {/* Cross Portal Navigation Switcher */}
        <div
          style={{
            marginTop: '20px',
            padding: '10px 14px',
            borderRadius: '8px',
            background: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc',
            border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: isDark ? '#94a3b8' : '#64748b' }}>
            <i className="fas fa-cube" style={{ color: '#0284c7' }}></i>
            <span>Client &amp; Engineering Portal:</span>
          </div>
          <Link
            href="/portal/login"
            style={{
              fontSize: '0.78rem',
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
            marginTop: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            fontSize: '0.72rem',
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
