'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MessageSquare,
  Moon,
  ShieldCheck,
  Sun,
  Zap,
} from 'lucide-react';

export default function PortalLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [theme, setTheme] = useState<'dark' | 'light'>('light');

  // Forgot Password Mode
  const [forgotMode, setForgotMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMsg, setResetMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const currentDomTheme = document.documentElement.getAttribute('data-theme') as 'dark' | 'light' | null;
    const savedTheme =
      (localStorage.getItem('sapcod-fintech-theme') as 'dark' | 'light') ||
      (localStorage.getItem('sapcod-theme') as 'dark' | 'light') ||
      currentDomTheme ||
      'light';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);

    const params = new URLSearchParams(window.location.search);
    if (params.get('forgot') === '1') {
      setForgotMode(true);
    }
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
    localStorage.setItem('sapcod-fintech-theme', nextTheme);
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
        window.location.href = data.redirectUrl || '/portal/client';
      } else {
        setErrorMsg(data.error || 'Invalid credentials. Please check your email and password.');
      }
    } catch {
      setErrorMsg('Unable to connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) {
      setResetMsg({ type: 'err', text: 'Please enter your registered email address.' });
      return;
    }
    setResetLoading(true);
    setResetMsg(null);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail.trim() }),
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
    <div className={`sapcod-login-page ${isDark ? 'is-dark' : ''}`}>
      <style>{`
        .sapcod-login-page {
          min-height: 100vh;
          display: grid;
          grid-template-columns: 1fr 1fr;
          background: #FFFFFF;
          color: #0F172A;
          font-family: var(--font-sans, 'Inter', sans-serif);
        }
        .sapcod-login-page.is-dark {
          background: #071015;
          color: #F8FAFC;
        }
        .login-visual-pane {
          position: relative;
          background-color: #F4FAFB;
          background-image:
            linear-gradient(to right, rgba(11, 93, 107, 0.05) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(11, 93, 107, 0.05) 1px, transparent 1px);
          background-size: 48px 48px;
          border-right: 1px solid #E2ECEF;
          padding: 32px 44px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          overflow: hidden;
        }
        .login-visual-pane::before {
          content: '';
          position: absolute;
          inset: 0;
          background: radial-gradient(ellipse 75% 65% at 50% 50%, rgba(69, 196, 214, 0.1) 0%, transparent 72%);
          pointer-events: none;
        }
        .is-dark .login-visual-pane {
          background-color: #09151C;
          background-image:
            linear-gradient(to right, rgba(69, 196, 214, 0.08) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(69, 196, 214, 0.08) 1px, transparent 1px);
          border-right-color: rgba(69, 196, 214, 0.16);
        }
        .login-stage-wrap {
          position: relative;
          z-index: 2;
          margin: auto;
          width: 100%;
          max-width: 560px;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 20px;
        }
        .login-pill-strip {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          flex-wrap: wrap;
          width: 100%;
        }
        .login-telemetry-pill {
          background: #FFFFFF;
          border: 1px solid #E2ECEF;
          border-radius: 12px;
          padding: 8px 13px;
          box-shadow: 0 10px 26px -12px rgba(11, 93, 107, 0.18);
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-size: 0.76rem;
          font-weight: 700;
          color: #0F172A;
          animation: loginFloatY 4.5s ease-in-out infinite;
        }
        .is-dark .login-telemetry-pill {
          background: #0E1F28;
          border-color: rgba(69, 196, 214, 0.25);
          color: #F8FAFC;
        }
        @keyframes loginFloatY {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        .login-form-pane {
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 32px 48px;
          background: #FFFFFF;
        }
        .is-dark .login-form-pane {
          background: #0B161E;
        }
        .login-input {
          width: 100%;
          padding: 12px 14px 12px 40px;
          border-radius: 10px;
          border: 1.5px solid #E2ECEF;
          background: #F8FAFC;
          color: #0F172A;
          font-size: 0.94rem;
          outline: none;
          transition: border-color 0.2s ease, background 0.2s ease;
          box-sizing: border-box;
        }
        .login-input:focus {
          border-color: #45C4D6;
          background: #FFFFFF;
          box-shadow: 0 0 0 3px rgba(69, 196, 214, 0.16);
        }
        .is-dark .login-input {
          background: #0E1F28;
          border-color: rgba(69, 196, 214, 0.22);
          color: #F8FAFC;
        }
        @media (max-width: 980px) {
          .sapcod-login-page {
            grid-template-columns: 1fr;
          }
          .login-visual-pane {
            display: none;
          }
          .login-form-pane {
            padding: 24px 20px;
            min-height: 100vh;
          }
        }
      `}</style>

      {/* LEFT SIDE (50%): Centered Realistic Human Collaboration + Live Project Motion Graphic */}
      <div className="login-visual-pane">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', zIndex: 2 }}>
          <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
            <img
              src="/assets/sapcod_logo.png"
              alt="SapCod Innovation Lab"
              style={{ height: '38px', width: 'auto' }}
            />
          </Link>
        </div>

        <div className="login-stage-wrap">
          <div>
            <h2
              style={{
                fontSize: 'clamp(1.65rem, 2.5vw, 2.2rem)',
                fontWeight: 800,
                margin: '0 0 10px',
                lineHeight: 1.15,
                color: isDark ? '#F8FAFC' : '#0F172A',
              }}
            >
              Real-Time Project Delivery,{' '}
              <span style={{ color: isDark ? '#45C4D6' : '#0B5D6B' }}>Support &amp; Billing</span> in One Place
            </h2>
            <p
              style={{
                margin: '0 auto',
                maxWidth: '470px',
                fontSize: '0.92rem',
                color: isDark ? '#94A3B8' : '#475569',
                lineHeight: 1.6,
              }}
            >
              Track live engineering milestones, chat directly with our delivery team, approve
              invoices, and manage every request transparently.
            </p>
          </div>

          {/* Realistic Illustrated Studio & Client Collaboration Scene */}
          <div style={{ width: '100%', maxWidth: '540px' }}>
            <svg viewBox="0 0 600 320" fill="none" style={{ width: '100%', height: 'auto', display: 'block' }} aria-hidden="true">
              <defs>
                <linearGradient id="deskGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#0B5D6B" />
                  <stop offset="100%" stopColor="#084853" />
                </linearGradient>
                <linearGradient id="screenGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={isDark ? '#122833' : '#FFFFFF'} />
                  <stop offset="100%" stopColor={isDark ? '#0B1A22' : '#F4FAFB'} />
                </linearGradient>
                <linearGradient id="skinA" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F5C2A3" />
                  <stop offset="100%" stopColor="#E4A480" />
                </linearGradient>
                <linearGradient id="skinB" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#EBB292" />
                  <stop offset="100%" stopColor="#D69472" />
                </linearGradient>
              </defs>

              {/* Soft Studio Floor Shadow */}
              <ellipse cx="300" cy="292" rx="260" ry="18" fill={isDark ? 'rgba(69,196,214,0.1)' : 'rgba(11,93,107,0.08)'} />

              {/* Central Large Project Command Display (Glass Monitor) */}
              <g transform="translate(178, 22)">
                <rect x="0" y="0" width="244" height="162" rx="16" fill="url(#screenGrad)" stroke="#45C4D6" strokeWidth="2" />
                {/* Window Top Bar */}
                <rect x="1" y="1" width="242" height="30" rx="15" fill={isDark ? '#142E3B' : '#E6F7FA'} />
                <circle cx="18" cy="16" r="4" fill="#0B5D6B" />
                <circle cx="31" cy="16" r="4" fill="#45C4D6" />
                <circle cx="44" cy="16" r="4" fill="#059669" />
                <rect x="64" y="12" width="90" height="8" rx="4" fill="#0B5D6B" fillOpacity="0.3" />
                {/* Progress & Sprint Bar */}
                <rect x="18" y="44" width="120" height="9" rx="4" fill={isDark ? '#F8FAFC' : '#0F172A'} fillOpacity="0.85" />
                <rect x="176" y="42" width="50" height="14" rx="7" fill="#ECFDF5" />
                <text x="201" y="52" textAnchor="middle" fill="#059669" fontSize="8.5" fontWeight="800">88% LIVE</text>
                <rect x="18" y="64" width="208" height="8" rx="4" fill={isDark ? '#1E3A47' : '#E2ECEF'} />
                <rect x="18" y="64" width="182" height="8" rx="4" fill="#45C4D6" />
                {/* Chart Area */}
                <path d="M18 134 L54 118 L92 124 L130 98 L168 106 L204 82 L226 88 L226 144 L18 144 Z" fill="#45C4D6" fillOpacity="0.16" />
                <path id="dashCurve" d="M18 134 L54 118 L92 124 L130 98 L168 106 L204 82 L226 88" stroke="#059669" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="204" cy="82" r="4.5" fill="#059669" />
                <circle cx="226" cy="88" r="4" fill="#0B5D6B" />
              </g>

              {/* Animated Data Streams Between People & Central Display */}
              <path id="leftStream" d="M 142 195 C 155 150, 175 135, 196 125" stroke="#45C4D6" strokeWidth="2.2" strokeDasharray="5 5" />
              <path id="rightStream" d="M 452 192 C 440 150, 422 135, 404 125" stroke="#059669" strokeWidth="2.2" strokeDasharray="5 5" />
              <circle r="4.5" fill="#0B5D6B">
                <animateMotion dur="2.2s" repeatCount="indefinite"><mpath href="#leftStream" /></animateMotion>
              </circle>
              <circle r="4.5" fill="#059669">
                <animateMotion dur="2.4s" repeatCount="indefinite"><mpath href="#rightStream" /></animateMotion>
              </circle>

              {/* LEFT PERSON: Realistic Software Architect at Desk */}
              <g transform="translate(36, 118)">
                {/* Ergonomic Chair Back */}
                <rect x="14" y="54" width="54" height="72" rx="14" fill={isDark ? '#1A3442' : '#CBD5E1'} />
                {/* Shoulders & Tailored Blazer */}
                <path d="M10 156 C10 106, 86 106, 88 156 Z" fill="#0B5D6B" />
                {/* White Shirt Collar */}
                <polygon points="40,114 48,136 56,114" fill="#FFFFFF" />
                {/* Neck & Head with realistic shadow */}
                <rect x="41" y="88" width="14" height="18" rx="6" fill="url(#skinA)" />
                <ellipse cx="48" cy="68" rx="21" ry="24" fill="url(#skinA)" />
                {/* Ears */}
                <circle cx="27" cy="70" r="4.5" fill="#E4A480" />
                <circle cx="69" cy="70" r="4.5" fill="#E4A480" />
                {/* Modern Styled Hair */}
                <path d="M27 64 C26 40, 70 38, 70 64 C64 52, 34 50, 27 64 Z" fill="#1E293B" />
                {/* Glasses & Smile */}
                <rect x="34" y="63" width="12" height="8" rx="2.5" stroke="#0F172A" strokeWidth="1.8" fill="rgba(255,255,255,0.2)" />
                <rect x="50" y="63" width="12" height="8" rx="2.5" stroke="#0F172A" strokeWidth="1.8" fill="rgba(255,255,255,0.2)" />
                <line x1="46" y1="67" x2="50" y2="67" stroke="#0F172A" strokeWidth="1.6" />
                <path d="M43 79 Q48 83 54 79" stroke="#9A5B44" strokeWidth="1.8" strokeLinecap="round" fill="none" />
                {/* Forearm reaching to Laptop */}
                <path d="M68 134 L106 146" stroke="#084853" strokeWidth="14" strokeLinecap="round" />
                <circle cx="108" cy="147" r="6" fill="#F5C2A3" />
                {/* Desk */}
                <rect x="-12" y="156" width="184" height="12" rx="6" fill="url(#deskGrad)" />
                {/* Coffee Mug */}
                <rect x="4" y="138" width="14" height="18" rx="3" fill="#FFFFFF" stroke="#E2ECEF" />
                {/* Realistic Angled Laptop */}
                <polygon points="88,156 148,156 164,112 104,112" fill="#0F172A" />
                <polygon points="94,152 144,152 158,116 108,116" fill="#16323F" />
                <rect x="114" y="122" width="32" height="18" rx="3" fill="#45C4D6" fillOpacity="0.3" />
              </g>

              {/* RIGHT PERSON: Client Executive with Tablet */}
              <g transform="translate(428, 114)">
                {/* Tailored Suit / Jacket */}
                <path d="M22 168 C22 110, 102 110, 104 168 Z" fill="#0F172A" />
                {/* Inner Teal Shirt */}
                <polygon points="52,116 63,146 74,116" fill="#E6F7FA" />
                {/* Neck & Head */}
                <rect x="56" y="90" width="14" height="18" rx="6" fill="url(#skinB)" />
                <ellipse cx="63" cy="68" rx="21" ry="24" fill="url(#skinB)" />
                <circle cx="42" cy="70" r="4.5" fill="#D69472" />
                <circle cx="84" cy="70" r="4.5" fill="#D69472" />
                {/* Hair */}
                <path d="M42 64 C40 36, 86 36, 85 65 C77 50, 50 50, 42 64 Z" fill="#0F172A" />
                {/* Eyes & Smile */}
                <circle cx="55" cy="67" r="2" fill="#0F172A" />
                <circle cx="71" cy="67" r="2" fill="#0F172A" />
                <path d="M57 79 Q63 83 69 79" stroke="#8C4E37" strokeWidth="1.8" strokeLinecap="round" fill="none" />
                {/* Arm holding Tablet */}
                <path d="M36 138 L8 134" stroke="#0F172A" strokeWidth="14" strokeLinecap="round" />
                <circle cx="6" cy="134" r="6" fill="#EBB292" />
                {/* Tablet */}
                <rect x="-26" y="102" width="44" height="58" rx="7" fill={isDark ? '#0E1F28' : '#FFFFFF'} stroke="#0B5D6B" strokeWidth="2.4" />
                <rect x="-18" y="112" width="28" height="6" rx="3" fill="#45C4D6" />
                <rect x="-18" y="124" width="22" height="5" rx="2.5" fill="#059669" />
                <rect x="-18" y="135" width="26" height="14" rx="3" fill="#E6F7FA" />
                {/* Desk Base */}
                <rect x="-18" y="160" width="154" height="12" rx="6" fill="url(#deskGrad)" />
              </g>
            </svg>
          </div>

          {/* Clean Non-Overlapping Telemetry Strip */}
          <div className="login-pill-strip">
            <div className="login-telemetry-pill" style={{ animationDelay: '0s' }}>
              <CheckCircle2 size={15} style={{ color: '#059669' }} />
              <span>Sprint 3 • 88% Synced</span>
            </div>
            <div className="login-telemetry-pill" style={{ animationDelay: '1.1s' }}>
              <MessageSquare size={15} style={{ color: '#0B5D6B' }} />
              <span>Support Online • &lt; 2m</span>
            </div>
            <div className="login-telemetry-pill" style={{ animationDelay: '2.1s' }}>
              <Zap size={15} style={{ color: '#059669' }} />
              <span>Invoice #INV-104 Paid</span>
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '24px',
            flexWrap: 'wrap',
            fontSize: '0.8rem',
            fontWeight: 600,
            color: isDark ? '#94A3B8' : '#475569',
            zIndex: 2,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <ShieldCheck size={16} style={{ color: '#059669' }} /> AES-256 Encrypted Portal
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <CheckCircle2 size={16} style={{ color: '#0B5D6B' }} /> Live Milestones &amp; Support
          </span>
        </div>
      </div>

      {/* RIGHT SIDE (50%): Centered Premium Login / Forgot Password Panel */}
      <div className="login-form-pane">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Link
            href="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              fontSize: '0.85rem',
              fontWeight: 600,
              color: isDark ? '#94A3B8' : '#475569',
              textDecoration: 'none',
            }}
          >
            <ArrowLeft size={15} />
            <span>Back to Website</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              border: isDark ? '1px solid rgba(69,196,214,0.25)' : '1px solid #E2ECEF',
              background: isDark ? '#0E1F28' : '#F4FAFB',
              color: isDark ? '#45C4D6' : '#0B5D6B',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>

        <div style={{ width: '100%', maxWidth: '400px', margin: 'auto' }}>
          {!forgotMode ? (
            <>
              <div style={{ marginBottom: '26px', textAlign: 'center' }}>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '4px 12px',
                    borderRadius: '999px',
                    background: '#E6F7FA',
                    color: '#0B5D6B',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    letterSpacing: '0.07em',
                    marginBottom: '12px',
                  }}
                >
                  SECURE PORTAL SIGN IN
                </span>
                <h1 style={{ margin: '0 0 8px', fontSize: '1.8rem', fontWeight: 800 }}>
                  Welcome Back
                </h1>
                <p style={{ margin: 0, fontSize: '0.92rem', color: isDark ? '#94A3B8' : '#475569' }}>
                  Sign in with your email ID and password to access your dashboard.
                </p>
              </div>

              {errorMsg && (
                <div
                  style={{
                    padding: '11px 14px',
                    borderRadius: '10px',
                    background: '#FFF1F2',
                    border: '1px solid #FECDD3',
                    color: '#E11D48',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    marginBottom: '18px',
                  }}
                >
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '7px' }}>
                    Email Address (User ID)
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Mail
                      size={16}
                      style={{
                        position: 'absolute',
                        left: '13px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#64748B',
                      }}
                    />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      required
                      className="login-input"
                    />
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '7px' }}>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotMode(true);
                        setResetEmail(email);
                        setResetMsg(null);
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: isDark ? '#45C4D6' : '#0B5D6B',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <Lock
                      size={16}
                      style={{
                        position: 'absolute',
                        left: '13px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#64748B',
                      }}
                    />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                      className="login-input"
                      style={{ paddingRight: '42px' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      style={{
                        position: 'absolute',
                        right: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: '#64748B',
                        cursor: 'pointer',
                        display: 'flex',
                      }}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    marginTop: '6px',
                    width: '100%',
                    padding: '13px',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#0B5D6B',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: '0.96rem',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    boxShadow: '0 8px 20px -6px rgba(11, 93, 107, 0.35)',
                  }}
                >
                  <span>{loading ? 'Signing In...' : 'Sign In to Portal'}</span>
                  <ArrowRight size={17} />
                </button>
              </form>
            </>
          ) : (
            <>
              <div style={{ marginBottom: '22px', textAlign: 'center' }}>
                <h1 style={{ margin: '0 0 8px', fontSize: '1.65rem', fontWeight: 800 }}>
                  Reset Your Password
                </h1>
                <p style={{ margin: 0, fontSize: '0.9rem', color: isDark ? '#94A3B8' : '#475569' }}>
                  Enter your registered email address and we&apos;ll send you a secure link to set a new password.
                </p>
              </div>

              {resetMsg && (
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: '10px',
                    background: resetMsg.type === 'ok' ? '#ECFDF5' : '#FFF1F2',
                    color: resetMsg.type === 'ok' ? '#059669' : '#E11D48',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    marginBottom: '16px',
                  }}
                >
                  {resetMsg.text}
                </div>
              )}

              <form onSubmit={handleForgotPassword} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '7px' }}>
                    Registered Email Address
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Mail
                      size={16}
                      style={{
                        position: 'absolute',
                        left: '13px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#64748B',
                      }}
                    />
                    <input
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="name@company.com"
                      required
                      className="login-input"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={resetLoading}
                  style={{
                    width: '100%',
                    padding: '13px',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#0B5D6B',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    cursor: 'pointer',
                  }}
                >
                  {resetLoading ? 'Sending Reset Link...' : 'Send Reset Link to Email'}
                </button>

                <button
                  type="button"
                  onClick={() => setForgotMode(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: isDark ? '#45C4D6' : '#0B5D6B',
                    fontWeight: 700,
                    fontSize: '0.86rem',
                    cursor: 'pointer',
                    padding: '6px',
                  }}
                >
                  ← Back to Sign In
                </button>
              </form>
            </>
          )}
        </div>

        <div style={{ fontSize: '0.76rem', color: '#64748B', textAlign: 'center' }}>
          &copy; {new Date().getFullYear()} SapCod Innovation Lab • Support:{' '}
          <a href="mailto:sapcod.com@gmail.com" style={{ color: isDark ? '#45C4D6' : '#0B5D6B', fontWeight: 600 }}>
            sapcod.com@gmail.com
          </a>
        </div>
      </div>
    </div>
  );
}
