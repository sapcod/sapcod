'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Lock } from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';

export default function PartnerLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Forgot Password Mode
  const [forgotMode, setForgotMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMsg, setResetMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('forgot') === '1') {
      setForgotMode(true);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = await fetchJsonSafe<{ success?: boolean; error?: string }>('/api/partner/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    setLoading(false);
    if (res.ok && res.data?.success) {
      router.push('/partner/dashboard');
    } else {
      setError(res.data?.error || 'Invalid email or password.');
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) {
      setResetMsg({ type: 'err', text: 'Please enter your registered partner email address.' });
      return;
    }
    setResetLoading(true);
    setResetMsg(null);
    const res = await fetchJsonSafe<{ success?: boolean; message?: string; error?: string }>(
      '/api/partner/auth/forgot-password',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail.trim() }),
      }
    );
    setResetLoading(false);
    if (res.ok && res.data?.success) {
      setResetMsg({
        type: 'ok',
        text: res.data.message || 'Password reset link sent! Please check your inbox.',
      });
    } else {
      setResetMsg({ type: 'err', text: res.data?.error || 'Unable to send reset link.' });
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#F4FAFB', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px' }}>
      <div style={{ width: '100%', maxWidth: '430px', background: '#FFFFFF', borderRadius: '20px', border: '1px solid #C5ECF2', padding: '28px 26px', boxShadow: '0 24px 54px -20px rgba(11, 93, 107, 0.22)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
            <img src="/assets/sapcod_logo.png" alt="SapCod" style={{ height: '32px', width: 'auto' }} />
          </Link>
          <Link href="/partner-with-us" style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0B5D6B', textDecoration: 'none' }}>
            ← Partner Program
          </Link>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.72rem', fontWeight: 800, marginBottom: '10px' }}>
          <Lock size={12} /> PARTNER &amp; AFFILIATE PORTAL
        </div>

        {!forgotMode ? (
          <>
            <h1 style={{ margin: '0 0 6px', fontSize: '1.45rem', fontWeight: 900, color: '#0F172A' }}>
              Partner Sign In
            </h1>
            <p style={{ margin: '0 0 18px', fontSize: '0.84rem', color: '#475569' }}>
              Track your referral clicks, impressions, IPs, devices, and commissions.
            </p>

            {error && (
              <div style={{ padding: '10px 12px', borderRadius: '9px', background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', fontSize: '0.82rem', fontWeight: 700, marginBottom: '14px' }}>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Partner Email *</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="partner@domain.com" style={{ width: '100%', padding: '10px 12px', borderRadius: '9px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }} />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <label style={{ fontSize: '0.74rem', fontWeight: 700 }}>Password *</label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      setResetEmail(email);
                      setResetMsg(null);
                    }}
                    style={{ background: 'none', border: 'none', color: '#0B5D6B', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                  >
                    Forgot Password?
                  </button>
                </div>
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" style={{ width: '100%', padding: '10px 12px', borderRadius: '9px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }} />
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  marginTop: '4px',
                  padding: '12px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#0B5D6B',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '0.92rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                }}
              >
                {loading ? 'Signing In...' : <>Open Partner Dashboard <ArrowRight size={16} /></>}
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 style={{ margin: '0 0 6px', fontSize: '1.4rem', fontWeight: 900, color: '#0F172A' }}>
              Reset Partner Password
            </h1>
            <p style={{ margin: '0 0 18px', fontSize: '0.84rem', color: '#475569' }}>
              Enter your registered partner email address and we&apos;ll send you a secure reset link.
            </p>

            {resetMsg && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '9px',
                  background: resetMsg.type === 'ok' ? '#ECFDF5' : '#FEF2F2',
                  border: `1px solid ${resetMsg.type === 'ok' ? '#A7F3D0' : '#FECACA'}`,
                  color: resetMsg.type === 'ok' ? '#059669' : '#DC2626',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  marginBottom: '14px',
                }}
              >
                {resetMsg.text}
              </div>
            )}

            <form onSubmit={handleForgotPassword} style={{ display: 'grid', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Registered Partner Email *</label>
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="partner@domain.com"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '9px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
                />
              </div>

              <button
                type="submit"
                disabled={resetLoading}
                style={{
                  marginTop: '4px',
                  padding: '12px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#0B5D6B',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '0.92rem',
                  cursor: 'pointer',
                }}
              >
                {resetLoading ? 'Sending Reset Link...' : 'Send Reset Link to Email'}
              </button>

              <button
                type="button"
                onClick={() => setForgotMode(false)}
                style={{ background: 'none', border: 'none', color: '#0B5D6B', fontWeight: 700, fontSize: '0.84rem', cursor: 'pointer', padding: '6px' }}
              >
                ← Back to Sign In
              </button>
            </form>
          </>
        )}

        <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px solid #E2ECEF', fontSize: '0.82rem', color: '#475569' }}>
          New to SapCod Partners?{' '}
          <Link href="/partner/register" style={{ color: '#0B5D6B', fontWeight: 800, textDecoration: 'none' }}>
            Register Free →
          </Link>
        </div>
      </div>
    </div>
  );
}
