'use client';

import React, { useState } from 'react';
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

  return (
    <div
      style={{
        minHeight: '100vh',
        position: 'relative',
        background: '#040711',
        backgroundImage: `
          radial-gradient(circle at 50% 15%, rgba(2, 132, 199, 0.22) 0%, transparent 60%),
          radial-gradient(circle at 85% 85%, rgba(168, 85, 247, 0.15) 0%, transparent 50%),
          radial-gradient(rgba(56, 189, 248, 0.08) 1px, transparent 1px)
        `,
        backgroundSize: '100% 100%, 100% 100%, 28px 28px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 16px',
        color: '#f8fafc',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        overflow: 'hidden',
      }}
    >
      {/* Central Ambient Glow */}
      <div
        style={{
          position: 'absolute',
          top: '30%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '650px',
          height: '350px',
          background: 'radial-gradient(ellipse at center, rgba(0, 102, 255, 0.18), transparent 70%)',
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
          maxWidth: '480px',
          background: 'rgba(11, 18, 33, 0.85)',
          border: '1px solid rgba(56, 189, 248, 0.25)',
          borderRadius: '24px',
          padding: '40px 36px',
          backdropFilter: 'blur(24px)',
          boxShadow: '0 30px 80px -15px rgba(0, 0, 0, 0.8), 0 0 50px rgba(2, 132, 199, 0.15)',
        }}
      >
        {/* Brand Header with Real SapCod Logo */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <Link href="/" style={{ display: 'inline-block', textDecoration: 'none' }}>
            <img
              src="/assets/sapcod_logo.png"
              alt="SapCod Innovation Lab"
              style={{
                height: '42px',
                width: 'auto',
                maxWidth: '220px',
                objectFit: 'contain',
                filter: 'drop-shadow(0 4px 12px rgba(2, 132, 199, 0.35))',
                marginBottom: '16px',
              }}
            />
          </Link>

          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.72rem',
                fontWeight: 800,
                letterSpacing: '0.08em',
                color: '#38bdf8',
                background: 'rgba(56, 189, 248, 0.12)',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                padding: '4px 12px',
                borderRadius: '20px',
                textTransform: 'uppercase',
              }}
            >
              <span className="acq-pulse-dot"></span>
              Sales &amp; Acquisition Fleet
            </span>
          </div>

          <h1
            style={{
              fontSize: '1.65rem',
              fontWeight: 800,
              margin: '0 0 8px 0',
              letterSpacing: '-0.02em',
              background: 'linear-gradient(135deg, #ffffff 0%, #cbd5e1 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Acquisition Master Console
          </h1>
          <p style={{ fontSize: '0.84rem', color: '#94a3b8', margin: 0, lineHeight: 1.5 }}>
            Outreach management, Pine Script pipelines &amp; client conversion operations.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div
            style={{
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              color: '#f87171',
              padding: '12px 14px',
              borderRadius: '10px',
              marginBottom: '20px',
              fontSize: '0.84rem',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <i className="fas fa-circle-exclamation" style={{ fontSize: '1rem', flexShrink: 0 }}></i>
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '8px' }}>
              Username or Email
            </label>
            <div style={{ position: 'relative' }}>
              <i
                className="fas fa-user-shield"
                style={{
                  position: 'absolute',
                  left: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#64748b',
                  fontSize: '0.9rem',
                }}
              />
              <input
                type="text"
                required
                placeholder="e.g. superadmin, acqadmin, or salesexec"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  setSelectedRole(null);
                }}
                style={{
                  width: '100%',
                  background: 'rgba(7, 12, 24, 0.95)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  borderRadius: '10px',
                  padding: '12px 14px 12px 42px',
                  color: '#fff',
                  fontSize: '0.9rem',
                  outline: 'none',
                  transition: 'border-color 0.15s ease',
                }}
                onFocus={(e) => (e.target.style.borderColor = '#38bdf8')}
                onBlur={(e) => (e.target.style.borderColor = 'rgba(255, 255, 255, 0.12)')}
              />
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <label style={{ fontSize: '0.82rem', color: '#cbd5e1', fontWeight: 600, margin: 0 }}>
                Fleet Access Password
              </label>
              <a
                href="mailto:info@sapcod.com?subject=Acquisition%20Fleet%20Access%20Request"
                style={{ fontSize: '0.76rem', color: '#38bdf8', textDecoration: 'none', fontWeight: 600 }}
              >
                Need Access?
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
              />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  background: 'rgba(7, 12, 24, 0.95)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  borderRadius: '10px',
                  padding: '12px 42px 12px 42px',
                  color: '#fff',
                  fontSize: '0.9rem',
                  outline: 'none',
                  transition: 'border-color 0.15s ease',
                }}
                onFocus={(e) => (e.target.style.borderColor = '#38bdf8')}
                onBlur={(e) => (e.target.style.borderColor = 'rgba(255, 255, 255, 0.12)')}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#64748b',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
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
              padding: '13px 20px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #0284c7 0%, #2563eb 50%, #4f46e5 100%)',
              border: 'none',
              color: '#fff',
              fontSize: '0.94rem',
              fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '10px',
              boxShadow: '0 4px 18px rgba(37, 99, 235, 0.45)',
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
            marginTop: '24px',
            paddingTop: '20px',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '10px',
            }}
          >
            <span
              style={{
                fontSize: '0.72rem',
                color: '#64748b',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
              }}
            >
              1-Click Demo Credentials
            </span>
            {selectedRole && (
              <span style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: 700 }}>
                ✓ {selectedRole} filled
              </span>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
            <button
              type="button"
              onClick={() => handleFillDemo('superadmin', 'Super Admin')}
              style={{
                background: selectedRole === 'Super Admin' ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255, 255, 255, 0.04)',
                border: selectedRole === 'Super Admin' ? '1px solid #38bdf8' : '1px solid rgba(255, 255, 255, 0.08)',
                color: '#38bdf8',
                padding: '7px 8px',
                borderRadius: '8px',
                fontSize: '0.74rem',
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
                background: selectedRole === 'Acq Admin' ? 'rgba(168, 85, 247, 0.2)' : 'rgba(255, 255, 255, 0.04)',
                border: selectedRole === 'Acq Admin' ? '1px solid #c084fc' : '1px solid rgba(255, 255, 255, 0.08)',
                color: '#c084fc',
                padding: '7px 8px',
                borderRadius: '8px',
                fontSize: '0.74rem',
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
                background: selectedRole === 'Sales Manager' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 255, 255, 0.04)',
                border: selectedRole === 'Sales Manager' ? '1px solid #10b981' : '1px solid rgba(255, 255, 255, 0.08)',
                color: '#34d399',
                padding: '7px 8px',
                borderRadius: '8px',
                fontSize: '0.74rem',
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
                background: selectedRole === 'Sales Executive' ? 'rgba(251, 191, 36, 0.2)' : 'rgba(255, 255, 255, 0.04)',
                border: selectedRole === 'Sales Executive' ? '1px solid #fbbf24' : '1px solid rgba(255, 255, 255, 0.08)',
                color: '#fbbf24',
                padding: '7px 8px',
                borderRadius: '8px',
                fontSize: '0.74rem',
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
                background: selectedRole === 'Viewer' ? 'rgba(148, 163, 184, 0.2)' : 'rgba(255, 255, 255, 0.04)',
                border: selectedRole === 'Viewer' ? '1px solid #94a3b8' : '1px solid rgba(255, 255, 255, 0.08)',
                color: '#94a3b8',
                padding: '7px 8px',
                borderRadius: '8px',
                fontSize: '0.74rem',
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
                fontSize: '0.7rem',
                color: '#64748b',
                fontFamily: 'monospace',
              }}
            >
              Pass: SapCod@2026
            </div>
          </div>
        </div>

        {/* Cross Portal Navigation Switcher */}
        <div
          style={{
            marginTop: '22px',
            padding: '12px 14px',
            borderRadius: '10px',
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: '#94a3b8' }}>
            <i className="fas fa-cube" style={{ color: '#38bdf8' }}></i>
            <span>Client &amp; Engineering Portal:</span>
          </div>
          <Link
            href="/portal/login"
            style={{
              fontSize: '0.8rem',
              fontWeight: 700,
              color: '#38bdf8',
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
            marginTop: '22px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            fontSize: '0.74rem',
            color: '#64748b',
            flexWrap: 'wrap',
          }}
        >
          <span>🔒 256-Bit Encrypted</span>
          <span>&bull;</span>
          <span>🛡️ RBAC Enforced</span>
          <span>&bull;</span>
          <Link href="/" style={{ color: '#94a3b8', textDecoration: 'none' }}>
            SapCod.com &larr;
          </Link>
        </div>
      </div>
    </div>
  );
}
