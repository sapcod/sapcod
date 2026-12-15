'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  MessageCircle,
  PartyPopper,
  Printer,
  Receipt,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { DEFAULT_SERVICE_PRICING, getServiceCapabilities } from '@/lib/pricing-data';
import { fetchJsonSafe } from '@/lib/fetch-safe';

function SuccessInner() {
  const params = useSearchParams();
  const txnRef = params.get('txn') || '';
  const cfOrderId = params.get('cf_order_id') || '';
  const statusParam = (params.get('status') || '').toLowerCase();
  const [order, setOrder] = useState<{ transaction: any; credentials?: any } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cachedCreds: any = null;
    try {
      const cached = sessionStorage.getItem('sapcod_last_order');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (!txnRef || parsed?.transaction?.txnRef === txnRef) {
          cachedCreds = parsed?.credentials || null;
          if (!txnRef && parsed?.transaction) {
            setOrder(parsed);
            setLoading(false);
            return;
          }
        }
      }
    } catch {
      // ignore
    }

    const loadOrder = async () => {
      if (txnRef && cfOrderId) {
        const vRes = await fetchJsonSafe<{ success?: boolean; transaction?: any }>('/api/checkout/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            txnRef,
            cashfreeOrderId: cfOrderId,
            paymentMethod: 'Cashfree Checkout',
            tempPassword: cachedCreds?.tempPassword || null,
          }),
        });
        if (vRes.ok && vRes.data?.transaction) {
          setOrder({ transaction: vRes.data.transaction, credentials: cachedCreds });
          setLoading(false);
          return;
        }
      }

      if (txnRef) {
        const res = await fetchJsonSafe<{ transaction?: any }>(
          `/api/transactions?txnRef=${encodeURIComponent(txnRef)}`
        );
        if (res.ok && res.data?.transaction) {
          setOrder({ transaction: res.data.transaction, credentials: cachedCreds });
        }
      }
      setLoading(false);
    };

    loadOrder();
  }, [txnRef, cfOrderId]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#F4FAFB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-sans, Inter, sans-serif)', color: '#0B5D6B', fontWeight: 700 }}>
        Loading order status...
      </div>
    );
  }

  const txn = order?.transaction;
  const creds = order?.credentials;
  const isFailed = txn ? txn.status === 'FAILED' : statusParam === 'failed';
  const serviceMeta = txn?.serviceSlug ? DEFAULT_SERVICE_PRICING[txn.serviceSlug] : null;
  const capabilities = getServiceCapabilities(serviceMeta);
  const symbol =
    txn?.currency === 'USD' ? '$' : txn?.currency === 'EUR' ? '€' : txn?.currency === 'GBP' ? '£' : '₹';

  return (
    <div
      style={{
        minHeight: '100vh',
        background: isFailed
          ? 'radial-gradient(circle at 15% 10%, #FFE4E6 0%, #FFF1F2 40%, #FFFFFF 100%)'
          : 'radial-gradient(circle at 15% 10%, #CCFBF1 0%, #E6F7FA 38%, #F8FAFC 100%)',
        padding: '24px 20px 36px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'var(--font-sans, Inter, sans-serif)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <style>{`
        @keyframes popIn {
          0% { opacity: 0; transform: translateY(16px) scale(0.96); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes confettiFall {
          0% { opacity: 1; transform: translateY(-20px) rotate(0deg) scale(1); }
          100% { opacity: 0; transform: translateY(520px) rotate(340deg) scale(0.6); }
        }
      `}</style>

      {/* Celebration Confetti Particles on Payment Success */}
      {!isFailed && (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 1 }}>
          {[
            { left: '8%', delay: '0s', color: '#45C4D6', size: 10 },
            { left: '16%', delay: '0.2s', color: '#059669', size: 8 },
            { left: '24%', delay: '0.45s', color: '#F59E0B', size: 11 },
            { left: '34%', delay: '0.1s', color: '#0B5D6B', size: 9 },
            { left: '46%', delay: '0.35s', color: '#10B981', size: 10 },
            { left: '58%', delay: '0.15s', color: '#38BDF8', size: 8 },
            { left: '68%', delay: '0.5s', color: '#F59E0B', size: 10 },
            { left: '78%', delay: '0.25s', color: '#059669', size: 9 },
            { left: '88%', delay: '0.4s', color: '#45C4D6', size: 11 },
            { left: '94%', delay: '0.05s', color: '#0B5D6B', size: 8 },
          ].map((c, idx) => (
            <span
              key={idx}
              style={{
                position: 'absolute',
                top: '0',
                left: c.left,
                width: `${c.size}px`,
                height: `${c.size}px`,
                borderRadius: idx % 2 === 0 ? '50%' : '3px',
                background: c.color,
                animation: `confettiFall 3.2s ease-out ${c.delay} forwards`,
              }}
            />
          ))}
        </div>
      )}

      <div
        style={{
          width: '100%',
          maxWidth: '1120px',
          background: '#FFFFFF',
          border: `1px solid ${isFailed ? '#FECDD3' : '#C5ECF2'}`,
          borderRadius: '24px',
          overflow: 'hidden',
          boxShadow: isFailed
            ? '0 28px 60px -24px rgba(225, 29, 72, 0.18)'
            : '0 28px 60px -24px rgba(11, 93, 107, 0.22)',
          animation: 'popIn 0.45s ease-out',
          position: 'relative',
        }}
      >
        {/* Top Accent Strip */}
        <div
          style={{
            height: '6px',
            background: isFailed
              ? 'linear-gradient(90deg, #E11D48, #FB7185)'
              : 'linear-gradient(90deg, #0B5D6B, #45C4D6, #059669)',
          }}
        />

        <div style={{ padding: '24px 28px' }}>
          {/* Header Badge */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '6px 14px',
                borderRadius: '999px',
                background: isFailed ? '#FFF1F2' : '#ECFDF5',
                color: isFailed ? '#E11D48' : '#059669',
                fontWeight: 800,
                fontSize: '0.76rem',
                border: `1px solid ${isFailed ? '#FECDD3' : '#A7F3D0'}`,
              }}
            >
              {isFailed ? <XCircle size={16} /> : <CheckCircle2 size={16} />}
              {isFailed ? 'PAYMENT FAILED • INVOICE UNPAID' : 'PAYMENT SUCCESSFUL • ORDER CONFIRMED'}
            </div>

            <img src="/assets/sapcod_logo.png" alt="SapCod Innovation Lab" style={{ height: '30px' }} />
          </div>

          {!isFailed && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#0B5D6B', fontWeight: 700, fontSize: '0.82rem', marginBottom: '6px' }}>
              <PartyPopper size={16} color="#059669" />
              <span>
                {txn?.couponCode
                  ? `Celebration! Coupon ${txn.couponCode} saved you ${symbol}${Number(txn.discountAmount || 0).toLocaleString('en-IN')}!`
                  : 'Welcome to SapCod Innovation Lab — your workspace is live!'}
              </span>
            </div>
          )}

          <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(1.5rem, 3vw, 1.95rem)', fontWeight: 800, color: '#0F172A' }}>
            {isFailed
              ? `Payment Could Not Be Completed${txn?.clientName ? `, ${txn.clientName}` : ''}`
              : `Thank You${txn?.clientName ? `, ${txn.clientName}` : ''}!`}
          </h1>

          <p style={{ margin: '0 0 16px', fontSize: '0.92rem', color: '#475569', lineHeight: 1.55 }}>
            {isFailed ? (
              <>
                Your payment attempt via <strong>{txn?.gateway || 'Payment Gateway'}</strong> did not go through.
                {txn?.failureReason ? (
                  <>
                    {' '}
                    Reason: <strong style={{ color: '#E11D48' }}>{txn.failureReason}</strong>.
                  </>
                ) : null}{' '}
                Your invoice remains marked <strong>UNPAID / FAILED</strong> and no amount was charged.
              </>
            ) : (
              <>
                Your payment is verified, your invoice is automatically marked <strong>PAID</strong>, and a confirmation receipt has been sent to{' '}
                <strong>{txn?.clientEmail || 'your email'}</strong>.
              </>
            )}
          </p>

          {/* Transaction & Full Service Details */}
          {txn && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px', marginBottom: '16px' }}>
              {/* Left: Transaction & Invoice Summary */}
              <div style={{ padding: '18px', borderRadius: '16px', background: '#F4FAFB', border: '1px solid #E2ECEF' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '0.75rem', fontWeight: 800, color: '#0B5D6B', textTransform: 'uppercase', marginBottom: '12px' }}>
                  <Receipt size={15} /> Transaction &amp; Invoice Status
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.84rem' }}>
                  <div>
                    <span style={{ color: '#64748B', fontSize: '0.74rem' }}>Transaction ID</span>
                    <div style={{ fontWeight: 800, color: '#0F172A' }}>{txn.txnRef}</div>
                  </div>
                  <div>
                    <span style={{ color: '#64748B', fontSize: '0.74rem' }}>Invoice Number</span>
                    <div style={{ fontWeight: 800, color: '#0F172A' }}>
                      #{txn.invoiceRef}{' '}
                      <span style={{ fontSize: '0.7rem', color: isFailed ? '#E11D48' : '#059669' }}>
                        ({isFailed ? 'FAILED / UNPAID' : 'PAID'})
                      </span>
                    </div>
                  </div>
                  <div>
                    <span style={{ color: '#64748B', fontSize: '0.74rem' }}>Gateway</span>
                    <div style={{ fontWeight: 700 }}>{txn.gateway} {txn.paymentMethod ? `(${txn.paymentMethod})` : ''}</div>
                  </div>
                  <div>
                    <span style={{ color: '#64748B', fontSize: '0.74rem' }}>{isFailed ? 'Attempted Amount' : 'Amount Paid'}</span>
                    <div style={{ fontWeight: 800, color: isFailed ? '#E11D48' : '#059669', fontSize: '0.96rem' }}>
                      {symbol}{Number(txn.finalAmount).toLocaleString('en-IN')} {txn.currency}
                    </div>
                  </div>
                  {txn.projectCode && (
                    <div>
                      <span style={{ color: '#64748B', fontSize: '0.74rem' }}>Project Code</span>
                      <div style={{ fontWeight: 700 }}>{txn.projectCode}</div>
                    </div>
                  )}
                  {txn.gatewayPaymentId && (
                    <div>
                      <span style={{ color: '#64748B', fontSize: '0.74rem' }}>Gateway Ref</span>
                      <div style={{ fontWeight: 700 }}>{txn.gatewayPaymentId}</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Complete Service Details & Deliverables */}
              <div style={{ padding: '18px', borderRadius: '16px', background: '#FFFFFF', border: '1px solid #D5E9EE' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '0.75rem', fontWeight: 800, color: '#0B5D6B', textTransform: 'uppercase', marginBottom: '8px' }}>
                  <ShieldCheck size={15} /> Service &amp; Deliverables
                </div>
                <div style={{ fontWeight: 800, fontSize: '0.98rem', color: '#0F172A', marginBottom: '4px' }}>
                  {txn.serviceName}
                </div>
                {serviceMeta?.deliveryTimeline && (
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0B5D6B', marginBottom: '8px' }}>
                    Timeline: {serviceMeta.deliveryTimeline}
                    {txn.billingMonths && txn.billingMonths > 1 ? ` • ${txn.billingMonths} Months Billing` : ''}
                  </div>
                )}
                {serviceMeta?.includedFeatures?.length ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', marginBottom: '12px' }}>
                    {serviceMeta.includedFeatures.map((feat: string) => (
                      <div key={feat} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#334155' }}>
                        <CheckCircle2 size={13} color="#059669" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '0.82rem', color: '#475569', marginBottom: '10px' }}>
                    Full service scope and milestones are synced in your Client Portal.
                  </div>
                )}

                <div style={{ borderTop: '1px dashed #CBD5E1', paddingTop: '10px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                  <div>
                    <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#0B5D6B', textTransform: 'uppercase', marginBottom: '4px' }}>
                      What You Will Get
                    </div>
                    {capabilities.whatYouGet.slice(0, 3).map((item) => (
                      <div key={item} style={{ fontSize: '0.76rem', color: '#475569', lineHeight: 1.45 }}>• {item}</div>
                    ))}
                  </div>
                  <div>
                    <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase', marginBottom: '4px' }}>
                      What You Can Do
                    </div>
                    {capabilities.whatYouCanDo.slice(0, 3).map((item) => (
                      <div key={item} style={{ fontSize: '0.76rem', color: '#475569', lineHeight: 1.45 }}>• {item}</div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Client Portal Credentials (shown on success) */}
          {!isFailed && creds?.email && (
            <div style={{ padding: '18px', borderRadius: '16px', background: '#E6F7FA', border: '1.5px solid #45C4D6', marginBottom: '22px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '0.76rem', fontWeight: 800, color: '#0B5D6B', textTransform: 'uppercase', marginBottom: '8px' }}>
                <KeyRound size={15} /> Your Client Portal Login Details
              </div>
              <div style={{ fontSize: '0.88rem', color: '#0F172A', lineHeight: 1.7 }}>
                <div><strong>User ID:</strong> {creds.email}</div>
                {creds.tempPassword ? (
                  <div>
                    <strong>Temporary Password:</strong>{' '}
                    <code style={{ background: '#FFFFFF', padding: '2px 8px', borderRadius: '6px', border: '1px solid #C5ECF2', color: '#0B5D6B', fontWeight: 800 }}>
                      {creds.tempPassword}
                    </code>
                  </div>
                ) : (
                  <div style={{ fontSize: '0.82rem', color: '#475569' }}>Linked to your existing Client Portal account.</div>
                )}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {isFailed ? (
              <>
                {txn?.txnRef && (
                  <Link
                    href={`/checkout/gateway?txn=${encodeURIComponent(txn.txnRef)}`}
                    style={{ padding: '12px 22px', borderRadius: '11px', background: '#E11D48', color: '#FFFFFF', fontWeight: 800, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                  >
                    <RefreshCw size={16} />
                    <span>Retry Payment Now</span>
                  </Link>
                )}
                <Link
                  href={`/checkout${txn?.serviceSlug ? `?service=${encodeURIComponent(txn.serviceSlug)}` : ''}`}
                  style={{ padding: '12px 20px', borderRadius: '11px', border: '1px solid #E2ECEF', background: '#FFFFFF', color: '#0F172A', fontWeight: 700, textDecoration: 'none' }}
                >
                  Change Gateway / Edit Order
                </Link>
                <a
                  href="https://wa.me/919876543210?text=Hi%20SapCod%20Support%2C%20my%20payment%20failed%20and%20I%20need%20help."
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ padding: '12px 18px', borderRadius: '11px', border: '1px solid #A7F3D0', background: '#ECFDF5', color: '#059669', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '7px' }}
                >
                  <MessageCircle size={16} /> Support on WhatsApp
                </a>
              </>
            ) : (
              <>
                <Link
                  href="/portal/login"
                  style={{ padding: '12px 22px', borderRadius: '11px', background: 'linear-gradient(135deg, #0B5D6B, #0E7485)', color: '#FFFFFF', fontWeight: 800, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                >
                  <span>Open Client Portal</span>
                  <ArrowRight size={16} />
                </Link>
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{ padding: '12px 18px', borderRadius: '11px', border: '1px solid #D5E9EE', background: '#F4FAFB', color: '#0B5D6B', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '7px' }}
                >
                  <Printer size={16} /> Print Receipt
                </button>
                <Link
                  href="/"
                  style={{ padding: '12px 18px', borderRadius: '11px', border: '1px solid #E2ECEF', background: '#FFFFFF', color: '#0F172A', fontWeight: 700, textDecoration: 'none' }}
                >
                  Return to Website
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: '#F4FAFB' }} />}>
      <SuccessInner />
    </Suspense>
  );
}
