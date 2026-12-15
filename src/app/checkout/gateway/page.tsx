'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
  Wallet,
  XCircle,
} from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';

const FAILURE_REASONS = [
  'Bank declined transaction (Insufficient funds / Limit exceeded)',
  'UPI collect request timed out',
  '3D Secure / OTP verification failed',
  'Payment cancelled by customer',
];

function GatewayInner() {
  const router = useRouter();
  const params = useSearchParams();
  const txnRef = params.get('txn') || '';

  const [txn, setTxn] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState<'UPI / QR' | 'Credit / Debit Card' | 'Netbanking' | 'Wallets'>('UPI / QR');
  const [failureReason, setFailureReason] = useState(FAILURE_REASONS[0]);
  const [processing, setProcessing] = useState<'SUCCESS' | 'FAILED' | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!txnRef) {
      setLoading(false);
      return;
    }
    fetchJsonSafe<{ transaction?: any }>(`/api/transactions?txnRef=${encodeURIComponent(txnRef)}`).then((res) => {
      if (res.ok && res.data?.transaction) {
        setTxn(res.data.transaction);
      }
      setLoading(false);
    });
  }, [txnRef]);

  const handleComplete = async (status: 'SUCCESS' | 'FAILED') => {
    if (!txnRef) return;
    setProcessing(status);
    setErrorMsg('');

    let tempPassword: string | null = null;
    try {
      const cached = sessionStorage.getItem('sapcod_last_order');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.transaction?.txnRef === txnRef) {
          tempPassword = parsed?.credentials?.tempPassword || null;
        }
      }
    } catch {
      // ignore
    }

    const res = await fetchJsonSafe<{
      success?: boolean;
      transaction?: any;
      redirectUrl?: string;
      error?: string;
    }>('/api/checkout/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        txnRef,
        status,
        paymentMethod: method,
        failureReason: status === 'FAILED' ? failureReason : undefined,
        tempPassword,
      }),
    });

    setProcessing(null);
    if (!res.ok || !res.data?.success) {
      setErrorMsg(res.data?.error || res.error || 'Could not verify payment.');
      return;
    }

    try {
      const cached = sessionStorage.getItem('sapcod_last_order');
      const prev = cached ? JSON.parse(cached) : {};
      sessionStorage.setItem(
        'sapcod_last_order',
        JSON.stringify({
          transaction: res.data.transaction,
          credentials: prev?.credentials || null,
        })
      );
    } catch {
      // ignore
    }

    router.push(res.data.redirectUrl || `/checkout/success?txn=${encodeURIComponent(txnRef)}`);
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#F4FAFB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-sans, Inter, sans-serif)', color: '#0B5D6B', fontWeight: 700 }}>
        Connecting to Payment Gateway...
      </div>
    );
  }

  if (!txn) {
    return (
      <div style={{ minHeight: '100vh', background: '#F4FAFB', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', fontFamily: 'var(--font-sans, Inter, sans-serif)' }}>
        <div style={{ maxWidth: '460px', width: '100%', background: '#FFFFFF', border: '1px solid #E2ECEF', borderRadius: '18px', padding: '28px', textAlign: 'center' }}>
          <AlertTriangle size={36} color="#E11D48" style={{ marginBottom: '10px' }} />
          <h2 style={{ margin: '0 0 8px', color: '#0F172A' }}>Payment Session Not Found</h2>
          <p style={{ margin: '0 0 18px', fontSize: '0.9rem', color: '#475569' }}>
            This payment session is invalid or has expired. Please start a fresh checkout.
          </p>
          <Link href="/checkout" style={{ display: 'inline-block', padding: '11px 20px', borderRadius: '10px', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, textDecoration: 'none' }}>
            Go to Checkout
          </Link>
        </div>
      </div>
    );
  }

  const isRazorpay = txn.gateway === 'RAZORPAY';
  const brandColor = isRazorpay ? '#0B5D6B' : '#059669';
  const symbol = txn.currency === 'USD' ? '$' : txn.currency === 'EUR' ? '€' : txn.currency === 'GBP' ? '£' : '₹';

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #F4FAFB 0%, #E6F7FA 100%)', padding: '28px 16px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-sans, Inter, sans-serif)' }}>
      <div style={{ width: '100%', maxWidth: '520px', background: '#FFFFFF', borderRadius: '22px', border: '1px solid #D5E9EE', boxShadow: '0 28px 60px -24px rgba(11, 93, 107, 0.25)', overflow: 'hidden' }}>
        {/* Gateway Header */}
        <div style={{ background: brandColor, color: '#FFFFFF', padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.08em', opacity: 0.9 }}>
              {isRazorpay ? 'RAZORPAY SECURE CHECKOUT' : 'CASHFREE PAYMENTS GATEWAY'} • SANDBOX
            </div>
            <div style={{ fontSize: '1.18rem', fontWeight: 800, marginTop: '3px' }}>
              SapCod Innovation Lab
            </div>
            <div style={{ fontSize: '0.78rem', opacity: 0.88 }}>
              Order #{txn.orderId} • Invoice #{txn.invoiceRef}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.72rem', opacity: 0.85 }}>Payable Amount</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800 }}>
              {symbol}{Number(txn.finalAmount).toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        {/* Sandbox Notice */}
        <div style={{ padding: '10px 24px', background: '#FFFBEB', borderBottom: '1px solid #FDE68A', fontSize: '0.78rem', color: '#92400E', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ShieldCheck size={15} color="#D97706" />
          Sandbox Test Environment: Simulate a successful or failed gateway response below.
        </div>

        <div style={{ padding: '22px 24px' }}>
          {/* Client & Service Mini Summary */}
          <div style={{ padding: '12px 14px', borderRadius: '12px', background: '#F4FAFB', border: '1px solid #E2ECEF', marginBottom: '18px', fontSize: '0.84rem' }}>
            <div style={{ fontWeight: 800, color: '#0F172A', marginBottom: '4px' }}>{txn.serviceName}</div>
            <div style={{ color: '#475569', display: 'flex', flexWrap: 'wrap', gap: '10px', fontSize: '0.78rem' }}>
              <span><strong>Client:</strong> {txn.clientName}</span>
              <span>•</span>
              <span>{txn.clientEmail}</span>
              <span>•</span>
              <span>{txn.clientPhone}</span>
            </div>
          </div>

          {/* Payment Methods */}
          <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0F172A', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>
            Select Test Payment Method
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '18px' }}>
            {[
              { id: 'UPI / QR' as const, icon: QrCode, sub: 'GPay, PhonePe, Paytm' },
              { id: 'Credit / Debit Card' as const, icon: CreditCard, sub: 'Visa, Mastercard, RuPay' },
              { id: 'Netbanking' as const, icon: Building2, sub: 'HDFC, ICICI, SBI, Axis' },
              { id: 'Wallets' as const, icon: Wallet, sub: 'Amazon Pay, PhonePe' },
            ].map((m) => {
              const Icon = m.icon;
              const active = method === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: active ? `2px solid ${brandColor}` : '1px solid #E2ECEF',
                    background: active ? '#E6F7FA' : '#FFFFFF',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '9px',
                  }}
                >
                  <Icon size={17} color={active ? brandColor : '#475569'} />
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0F172A' }}>{m.id}</div>
                    <div style={{ fontSize: '0.68rem', color: '#475569' }}>{m.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {errorMsg && (
            <div style={{ padding: '10px 12px', borderRadius: '9px', background: '#FFF1F2', color: '#E11D48', fontSize: '0.84rem', fontWeight: 600, marginBottom: '14px' }}>
              {errorMsg}
            </div>
          )}

          {/* Simulate Success Button */}
          <button
            type="button"
            disabled={processing !== null}
            onClick={() => handleComplete('SUCCESS')}
            style={{
              width: '100%',
              padding: '13px 18px',
              borderRadius: '11px',
              border: 'none',
              background: '#059669',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: '0.94rem',
              cursor: processing ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              marginBottom: '12px',
              boxShadow: '0 10px 22px -10px rgba(5, 150, 105, 0.6)',
            }}
          >
            <CheckCircle2 size={18} />
            {processing === 'SUCCESS'
              ? 'Verifying Payment...'
              : `Simulate Payment Success (${symbol}${Number(txn.finalAmount).toLocaleString('en-IN')})`}
          </button>

          {/* Simulate Failure Controls */}
          <div style={{ padding: '12px', borderRadius: '11px', background: '#FFF1F2', border: '1px solid #FECDD3', marginBottom: '14px' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9F1239', marginBottom: '6px' }}>
              Test Payment Failure Scenario:
            </div>
            <select
              value={failureReason}
              onChange={(e) => setFailureReason(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: '8px',
                border: '1px solid #FDA4AF',
                background: '#FFFFFF',
                fontSize: '0.8rem',
                color: '#0F172A',
                marginBottom: '8px',
              }}
            >
              {FAILURE_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={processing !== null}
              onClick={() => handleComplete('FAILED')}
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '9px',
                border: '1px solid #E11D48',
                background: '#FFFFFF',
                color: '#E11D48',
                fontWeight: 700,
                fontSize: '0.84rem',
                cursor: processing ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '7px',
              }}
            >
              <XCircle size={16} />
              {processing === 'FAILED' ? 'Recording Failure...' : 'Simulate Payment Failed'}
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.76rem', color: '#475569' }}>
            <Link href={`/checkout?service=${encodeURIComponent(txn.serviceSlug)}`} style={{ color: '#0B5D6B', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <ArrowLeft size={14} /> Cancel &amp; Return
            </Link>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <Lock size={13} /> 256-bit SSL Encrypted
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function GatewaySandboxPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: '#F4FAFB' }} />}>
      <GatewayInner />
    </Suspense>
  );
}
