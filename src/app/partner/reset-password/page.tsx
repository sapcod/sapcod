'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock } from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';

function PartnerResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!token) {
      setError('Invalid or missing reset token. Please request a new reset link.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    const res = await fetchJsonSafe<{ success?: boolean; message?: string; error?: string }>(
      '/api/partner/auth/reset-password',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      }
    );
    setLoading(false);

    if (res.ok && res.data?.success) {
      setSuccess(res.data.message || 'Password updated!');
      setTimeout(() => router.push('/partner/login'), 1800);
    } else {
      setError(res.data?.error || 'Could not reset password.');
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#F4FAFB', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px' }}>
      <div style={{ width: '100%', maxWidth: '430px', background: '#FFFFFF', borderRadius: '20px', border: '1px solid #C5ECF2', padding: '32px 28px', boxShadow: '0 24px 54px -20px rgba(11, 93, 107, 0.22)' }}>
        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#E6F7FA', color: '#0B5D6B', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
          <Lock size={22} />
        </div>

        <h1 style={{ margin: '0 0 6px', fontSize: '1.45rem', fontWeight: 900, color: '#0F172A' }}>
          Set New Partner Password
        </h1>
        <p style={{ margin: '0 0 20px', fontSize: '0.86rem', color: '#475569' }}>
          Choose a strong password for your SapCod Partner &amp; Affiliate account.
        </p>

        {error && (
          <div style={{ padding: '10px 12px', borderRadius: '9px', background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', fontSize: '0.82rem', fontWeight: 700, marginBottom: '14px' }}>
            {error}
          </div>
        )}

        {success ? (
          <div style={{ padding: '14px', borderRadius: '12px', background: '#ECFDF5', color: '#059669', fontWeight: 700, fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <CheckCircle2 size={20} />
            <span>{success}</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px', color: '#0F172A' }}>
                New Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showNew ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  style={{ width: '100%', padding: '10px 38px 10px 12px', borderRadius: '9px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  aria-label={showNew ? 'Hide password' : 'Show password'}
                  style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#64748B', cursor: 'pointer', display: 'flex' }}
                >
                  {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '5px', color: '#0F172A' }}>
                Confirm New Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showConfirm ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  style={{ width: '100%', padding: '10px 38px 10px 12px', borderRadius: '9px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}
                  style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#64748B', cursor: 'pointer', display: 'flex' }}
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{ width: '100%', padding: '12px', borderRadius: '10px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 800, fontSize: '0.92rem', cursor: 'pointer', marginTop: '4px' }}
            >
              {loading ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        )}

        <div style={{ marginTop: '18px', display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <Link href="/partner/login" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#0B5D6B', fontWeight: 700, fontSize: '0.84rem', textDecoration: 'none' }}>
            <ArrowLeft size={15} /> Back to Partner Login
          </Link>
          <Link href="/partner/login?forgot=1" style={{ color: '#475569', fontWeight: 600, fontSize: '0.84rem', textDecoration: 'none' }}>
            Request New Link
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function PartnerResetPasswordPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: '#F4FAFB' }} />}>
      <PartnerResetPasswordForm />
    </Suspense>
  );
}
