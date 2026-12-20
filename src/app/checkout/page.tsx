'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  Mail,
  PartyPopper,
  Phone,
  ShieldCheck,
  Tag,
  User,
} from 'lucide-react';
import { DEFAULT_SERVICE_PRICING, ServicePriceItem } from '@/lib/pricing-data';
import { fetchJsonSafe } from '@/lib/fetch-safe';

function CheckoutInner() {
  const router = useRouter();
  const params = useSearchParams();
  const initialSlug = params.get('service') || 'web-saas-development';
  const invoiceRefParam = params.get('invoiceRef') || '';
  const fromParam = params.get('from') || '';
  const initialCoupon = (params.get('coupon') || '').trim().toUpperCase();
  const rawMonths = Number(params.get('months') || 1);
  const initialMonths = [3, 6, 12].includes(rawMonths) ? rawMonths : 1;

  const [pricingMap, setPricingMap] = useState<Record<string, ServicePriceItem>>(DEFAULT_SERVICE_PRICING);
  const [selectedSlug, setSelectedSlug] = useState(
    DEFAULT_SERVICE_PRICING[initialSlug] ? initialSlug : 'web-saas-development'
  );
  const [billingMonths, setBillingMonths] = useState<number>(initialMonths);
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');
  const [gateway, setGateway] = useState<'RAZORPAY' | 'CASHFREE'>('RAZORPAY');
  const [gateways, setGateways] = useState({
    razorpay: { enabled: true, mode: 'test', keyId: '' },
    cashfree: { enabled: true, mode: 'sandbox' },
  });

  const [paymentLinkData, setPaymentLinkData] = useState<{
    invoiceRef: string;
    amount: number;
    currency: string;
    description: string;
    status: string;
  } | null>(null);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    companyName: '',
  });

  const [couponInput, setCouponInput] = useState(initialCoupon);
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number; description: string } | null>(null);
  const [couponMsg, setCouponMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [showCouponCelebration, setShowCouponCelebration] = useState(false);
  const [backHref, setBackHref] = useState<string>(() => {
    if (fromParam.startsWith('/')) return fromParam;
    if (initialSlug.startsWith('sebi-')) return '/sebi-ra-ia-automation';
    if (DEFAULT_SERVICE_PRICING[initialSlug]) return `/services/${initialSlug}`;
    return '/#services';
  });

  useEffect(() => {
    if (fromParam.startsWith('/')) {
      setBackHref(fromParam);
      return;
    }
    try {
      if (document.referrer) {
        const refUrl = new URL(document.referrer);
        if (refUrl.origin === window.location.origin && !refUrl.pathname.startsWith('/checkout')) {
          setBackHref(`${refUrl.pathname}${refUrl.search}${refUrl.hash}`);
          return;
        }
      }
    } catch {
      // ignore invalid referrer
    }
    if (selectedSlug.startsWith('sebi-')) {
      setBackHref('/sebi-ra-ia-automation');
    } else if (DEFAULT_SERVICE_PRICING[selectedSlug]) {
      setBackHref(`/services/${selectedSlug}`);
    } else {
      setBackHref('/#services');
    }
  }, [fromParam, selectedSlug]);

  const [paying, setPaying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetchJsonSafe<{ pricingList?: ServicePriceItem[] }>('/api/pricing').then((res) => {
      if (res.ok && res.data?.pricingList) {
        const map: Record<string, ServicePriceItem> = { ...DEFAULT_SERVICE_PRICING };
        res.data.pricingList.forEach((p) => {
          map[p.serviceSlug] = p;
        });
        setPricingMap(map);
      }
    });

    fetchJsonSafe<{ gateways?: any }>('/api/integrations?public=true').then((res) => {
      if (res.ok && res.data?.gateways) {
        const gw = res.data.gateways;
        setGateways(gw);
        if (!gw.razorpay?.enabled && gw.cashfree?.enabled) {
          setGateway('CASHFREE');
        } else if (gw.razorpay?.enabled) {
          setGateway('RAZORPAY');
        }
      }
    });
  }, []);

  useEffect(() => {
    if (!invoiceRefParam) return;
    fetchJsonSafe<{ success?: boolean; paymentLink?: any }>(
      `/api/checkout?invoiceRef=${encodeURIComponent(invoiceRefParam)}`
    ).then((res) => {
      if (res.ok && res.data?.paymentLink) {
        const pl = res.data.paymentLink;
        setPaymentLinkData({
          invoiceRef: pl.invoiceRef,
          amount: pl.amount,
          currency: pl.currency || 'INR',
          description: pl.description,
          status: pl.status,
        });
        setCurrency(pl.currency === 'USD' ? 'USD' : 'INR');
        setForm({
          fullName: pl.clientName || '',
          email: pl.clientEmail || '',
          phone: pl.clientPhone || '',
          companyName: pl.companyName || '',
        });
      }
    });
  }, [invoiceRefParam]);

  const service = pricingMap[selectedSlug] || DEFAULT_SERVICE_PRICING['web-saas-development'];
  const unitPrice = currency === 'USD' ? service.startingPriceUsd : service.startingPriceInr;
  const isSebiPlan = selectedSlug.startsWith('sebi-');
  const effectiveMonths = isSebiPlan ? ([3, 6, 12].includes(billingMonths) ? billingMonths : 3) : 1;
  const rawBase = unitPrice * effectiveMonths;
  const basePrice = paymentLinkData
    ? paymentLinkData.amount
    : effectiveMonths === 12
    ? Math.round(rawBase * 0.85)
    : rawBase;
  const symbol = currency === 'USD' ? '$' : '₹';
  const discount = appliedCoupon && !paymentLinkData ? appliedCoupon.discountAmount : 0;
  const finalAmount = Math.max(1, basePrice - discount);

  const anyGatewayEnabled = gateways.razorpay.enabled || gateways.cashfree.enabled;

  const handleApplyCoupon = async () => {
    setCouponMsg(null);
    if (!couponInput.trim() || paymentLinkData) return;
    const res = await fetchJsonSafe<{
      success?: boolean;
      coupon?: { code: string; description: string };
      discountAmount?: number;
      error?: string;
    }>('/api/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'validate', code: couponInput.trim(), amount: basePrice }),
    });

    if (res.ok && res.data?.success && res.data.coupon) {
      setAppliedCoupon({
        code: res.data.coupon.code,
        discountAmount: res.data.discountAmount || 0,
        description: res.data.coupon.description,
      });
      setCouponMsg({
        type: 'ok',
        text: `Coupon ${res.data.coupon.code} applied! Saved ${symbol}${(res.data.discountAmount || 0).toLocaleString('en-IN')}.`,
      });
      setShowCouponCelebration(true);
      setTimeout(() => setShowCouponCelebration(false), 2600);
    } else {
      setAppliedCoupon(null);
      setCouponMsg({ type: 'err', text: res.data?.error || res.error || 'Invalid coupon code.' });
    }
  };

  const handlePayNow = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!anyGatewayEnabled) {
      setErrorMsg('No payment gateway is currently active. Please contact SapCod support.');
      return;
    }
    if (!form.fullName.trim() || !form.email.trim() || !form.phone.trim()) {
      setErrorMsg('Please fill in your Full Name, Email Address, and Phone Number.');
      return;
    }

    setPaying(true);
    const res = await fetchJsonSafe<{
      success?: boolean;
      transaction?: any;
      credentials?: any;
      gatewayFlow?: 'SANDBOX_HOSTED' | 'RAZORPAY_SDK' | 'CASHFREE_SDK';
      razorpayOrder?: { orderId: string; keyId: string; amountPaise: number; currency: string } | null;
      cashfreeSession?: { orderId: string; paymentSessionId: string; mode: 'sandbox' | 'production' } | null;
      redirectUrl?: string;
      error?: string;
    }>('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        invoiceRef: paymentLinkData?.invoiceRef || undefined,
        serviceSlug: selectedSlug,
        billingMonths: effectiveMonths,
        ...form,
        currency,
        gateway,
        couponCode: appliedCoupon?.code || '',
      }),
    });

    if (!res.ok || !res.data?.success || !res.data.transaction) {
      setPaying(false);
      setErrorMsg(res.data?.error || res.error || 'Could not initiate payment. Please try again.');
      return;
    }

    const txn = res.data.transaction;
    const creds = res.data.credentials;
    sessionStorage.setItem('sapcod_last_order', JSON.stringify({ transaction: txn, credentials: creds }));

    // Real Razorpay Sandbox/Live SDK Checkout when keys are configured
    if (res.data.gatewayFlow === 'RAZORPAY_SDK' && res.data.razorpayOrder) {
      const rzpOrder = res.data.razorpayOrder;
      const loadRzp = () =>
        new Promise<boolean>((resolve) => {
          if ((window as any).Razorpay) return resolve(true);
          const s = document.createElement('script');
          s.src = 'https://checkout.razorpay.com/v1/checkout.js';
          s.onload = () => resolve(true);
          s.onerror = () => resolve(false);
          document.body.appendChild(s);
        });

      const loaded = await loadRzp();
      if (loaded && (window as any).Razorpay) {
        let paymentHandled = false;
        const rzp = new (window as any).Razorpay({
          key: rzpOrder.keyId,
          amount: rzpOrder.amountPaise,
          currency: rzpOrder.currency,
          name: 'SapCod Innovation Lab',
          description: txn.serviceName,
          order_id: rzpOrder.orderId,
          prefill: { name: form.fullName, email: form.email, contact: form.phone },
          theme: { color: '#0B5D6B' },
          handler: async (response: any) => {
            if (paymentHandled) return;
            paymentHandled = true;
            const vRes = await fetchJsonSafe<{ transaction?: any; redirectUrl?: string }>('/api/checkout/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                txnRef: txn.txnRef,
                status: 'SUCCESS',
                paymentMethod: 'Razorpay Checkout',
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                tempPassword: creds?.tempPassword || null,
              }),
            });
            if (vRes.ok && vRes.data?.transaction) {
              sessionStorage.setItem('sapcod_last_order', JSON.stringify({ transaction: vRes.data.transaction, credentials: creds }));
            }
            router.push(vRes.data?.redirectUrl || `/checkout/success?txn=${encodeURIComponent(txn.txnRef)}&status=paid`);
          },
          modal: {
            ondismiss: async () => {
              if (paymentHandled) return;
              paymentHandled = true;
              await fetchJsonSafe('/api/checkout/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  txnRef: txn.txnRef,
                  status: 'FAILED',
                  paymentMethod: 'Razorpay Checkout',
                  failureReason: 'Payment cancelled by customer on Razorpay gateway',
                }),
              });
              router.push(`/checkout/success?txn=${encodeURIComponent(txn.txnRef)}&status=failed`);
            },
          },
        });
        rzp.on('payment.failed', async (resp: any) => {
          if (paymentHandled) return;
          paymentHandled = true;
          await fetchJsonSafe('/api/checkout/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              txnRef: txn.txnRef,
              status: 'FAILED',
              paymentMethod: 'Razorpay Checkout',
              gatewayPaymentId: resp?.error?.metadata?.payment_id,
              failureReason: resp?.error?.description || 'Payment failed on Razorpay gateway',
            }),
          });
          router.push(`/checkout/success?txn=${encodeURIComponent(txn.txnRef)}&status=failed`);
        });
        setPaying(false);
        rzp.open();
        return;
      }
    }

    // Real Cashfree Sandbox/Production SDK Checkout when keys are configured
    if (res.data.gatewayFlow === 'CASHFREE_SDK' && res.data.cashfreeSession) {
      const cfSession = res.data.cashfreeSession;
      const loadCf = () =>
        new Promise<boolean>((resolve) => {
          if ((window as any).Cashfree) return resolve(true);
          const s = document.createElement('script');
          s.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
          s.onload = () => resolve(true);
          s.onerror = () => resolve(false);
          document.body.appendChild(s);
        });
      const loaded = await loadCf();
      if (loaded && (window as any).Cashfree) {
        const cf = (window as any).Cashfree({ mode: cfSession.mode });
        setPaying(false);
        cf.checkout({ paymentSessionId: cfSession.paymentSessionId, redirectTarget: '_self' });
        return;
      }
    }

    setPaying(false);
    router.push(res.data.redirectUrl || `/checkout/gateway?txn=${encodeURIComponent(txn.txnRef)}`);
  };

  return (
    <div className="checkout-shell" style={{ minHeight: '100vh', background: 'radial-gradient(circle at 12% 8%, #E0F5F9 0%, #F4FAFB 40%, #FFFFFF 100%)', color: '#0F172A', padding: '12px 16px', fontFamily: 'var(--font-sans, Inter, sans-serif)', display: 'flex', alignItems: 'center', boxSizing: 'border-box' }}>
      <style>{`
        @keyframes couponBurst {
          0% { opacity: 0; transform: scale(0.86) translateY(8px); }
          18% { opacity: 1; transform: scale(1.03) translateY(0); }
          85% { opacity: 1; transform: scale(1) translateY(0); }
          100% { opacity: 0; transform: scale(0.96) translateY(-6px); }
        }
        @keyframes confettiDot {
          0% { opacity: 1; transform: translate(0, 0) scale(1); }
          100% { opacity: 0; transform: translate(var(--tx), var(--ty)) scale(0.3); }
        }
        .checkout-grid {
          display: grid;
          grid-template-columns: 1.04fr 0.96fr;
          gap: 16px;
          align-items: stretch;
        }
        .checkout-form-2col {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 9px;
        }
        .checkout-billed-2col {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
          font-size: 0.78rem;
        }
        @media (max-width: 960px) {
          .checkout-shell {
            display: block !important;
            padding: 14px 12px 40px !important;
          }
          .checkout-grid {
            grid-template-columns: 1fr !important;
            gap: 14px !important;
          }
        }
        @media (max-width: 640px) {
          .checkout-form-2col,
          .checkout-billed-2col {
            grid-template-columns: 1fr !important;
          }
          .checkout-steps-bar {
            padding: 8px 10px !important;
            gap: 6px !important;
          }
          .checkout-step-label {
            font-size: 0.68rem !important;
          }
          .checkout-card {
            padding: 16px 14px !important;
            border-radius: 16px !important;
          }
        }
      `}</style>

      <div style={{ maxWidth: '1160px', width: '100%', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '10px' }}>
          <Link href={backHref} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#0B5D6B', fontWeight: 700, fontSize: '0.82rem', textDecoration: 'none' }}>
            <ArrowLeft size={15} /> Back to Service
          </Link>
          <img src="/assets/sapcod_logo.png" alt="SapCod Innovation Lab" style={{ height: '28px' }} />
        </div>

        {/* 3-Step Checkout Progress Bar */}
        <div
          className="checkout-steps-bar"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            padding: '7px 14px',
            borderRadius: '10px',
            background: '#FFFFFF',
            border: '1px solid #D5E9EE',
            marginBottom: '12px',
            flexWrap: 'wrap',
          }}
        >
          {[
            { num: '1', label: 'Select Service & Details', active: true },
            { num: '2', label: 'Secure Gateway Payment', active: false },
            { num: '3', label: 'Confirmed & Receipt', active: false },
          ].map((s, idx) => (
            <React.Fragment key={s.num}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span
                  style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    background: s.active ? '#0B5D6B' : '#E2ECEF',
                    color: s.active ? '#FFFFFF' : '#475569',
                  }}
                >
                  {s.num}
                </span>
                <span className="checkout-step-label" style={{ fontSize: '0.74rem', fontWeight: s.active ? 800 : 600, color: s.active ? '#0B5D6B' : '#64748B' }}>
                  {s.label}
                </span>
              </div>
              {idx < 2 && <div style={{ flex: 1, minWidth: '12px', height: '1px', background: '#CBD5E1' }} />}
            </React.Fragment>
          ))}
        </div>

        <div className="checkout-grid">
          {/* Left: Client Details & Payment Gateway */}
          <form
            onSubmit={handlePayNow}
            className="checkout-card"
            style={{
              background: '#FFFFFF',
              border: '1px solid #D5E9EE',
              borderRadius: '18px',
              padding: '18px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              boxShadow: '0 20px 45px -28px rgba(11, 93, 107, 0.22)',
              minWidth: 0,
            }}
          >
            <div>
              <span style={{ display: 'inline-block', padding: '3px 9px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.64rem', fontWeight: 800, letterSpacing: '0.05em' }}>
                {paymentLinkData ? `INVOICE PAYMENT LINK • #${paymentLinkData.invoiceRef}` : 'INSTANT SERVICE CHECKOUT'}
              </span>
              <h1 style={{ margin: '5px 0 2px', fontSize: '1.25rem', fontWeight: 800 }}>Complete Your Order</h1>
              <p style={{ margin: 0, fontSize: '0.78rem', color: '#475569' }}>
                Client Portal &amp; workspace activate automatically right after gateway confirmation.
              </p>
            </div>

            {errorMsg && (
              <div style={{ padding: '11px 14px', borderRadius: '10px', background: '#FFF1F2', border: '1px solid #FECDD3', color: '#E11D48', fontWeight: 600, fontSize: '0.85rem' }}>
                {errorMsg}
              </div>
            )}

            {!paymentLinkData && (
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '5px' }}>Select Service</label>
                <select
                  value={selectedSlug}
                  onChange={(e) => {
                    setSelectedSlug(e.target.value);
                    setAppliedCoupon(null);
                    setCouponMsg(null);
                  }}
                  style={{ width: '100%', padding: '11px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontWeight: 600, color: '#0F172A', background: '#FFFFFF' }}
                >
                  {Object.values(pricingMap).map((s) => (
                    <option key={s.serviceSlug} value={s.serviceSlug}>
                      {s.serviceName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {isSebiPlan && !paymentLinkData && (
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '6px' }}>Billing Cycle</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                  {[
                    { m: 3, label: '3 Months', sub: 'Min. Advance' },
                    { m: 6, label: '6 Months', sub: 'Half-Yearly' },
                    { m: 12, label: '12 Months', sub: 'Save 15% Extra' },
                  ].map((opt) => (
                    <button
                      key={opt.m}
                      type="button"
                      onClick={() => {
                        setBillingMonths(opt.m);
                        setAppliedCoupon(null);
                        setCouponMsg(null);
                      }}
                      style={{
                        padding: '9px 8px',
                        borderRadius: '10px',
                        border: effectiveMonths === opt.m ? '2px solid #45C4D6' : '1px solid #E2ECEF',
                        background: effectiveMonths === opt.m ? '#E6F7FA' : '#FFFFFF',
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0F172A' }}>{opt.label}</div>
                      <div style={{ fontSize: '0.68rem', color: opt.m === 12 ? '#059669' : '#475569', fontWeight: 700 }}>{opt.sub}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="checkout-form-2col">
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '3px' }}>Full Name *</label>
                <input type="text" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Your full name" style={{ width: '100%', padding: '8px 10px', borderRadius: '9px', border: '1px solid #CBD5E1', fontSize: '0.84rem', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '3px' }}>Email Address *</label>
                <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@company.com" style={{ width: '100%', padding: '8px 10px', borderRadius: '9px', border: '1px solid #CBD5E1', fontSize: '0.84rem', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '3px' }}>Phone / WhatsApp *</label>
                <input type="tel" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 78380 20709" style={{ width: '100%', padding: '8px 10px', borderRadius: '9px', border: '1px solid #CBD5E1', fontSize: '0.84rem', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '3px' }}>Company Name</label>
                <input type="text" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} placeholder="Optional" style={{ width: '100%', padding: '8px 10px', borderRadius: '9px', border: '1px solid #CBD5E1', fontSize: '0.84rem', boxSizing: 'border-box' }} />
              </div>
            </div>

            {/* Admin-Controlled Payment Gateway Selection */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <label style={{ fontSize: '0.76rem', fontWeight: 700 }}>Choose Payment Gateway</label>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#0B5D6B', background: '#E6F7FA', padding: '2px 8px', borderRadius: '999px' }}>
                  Sandbox Ready
                </span>
              </div>

              {!anyGatewayEnabled ? (
                <div style={{ padding: '12px', borderRadius: '10px', background: '#FFF1F2', color: '#E11D48', fontSize: '0.84rem', fontWeight: 600 }}>
                  Payment gateways are temporarily offline. Please contact SapCod support.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: gateways.razorpay.enabled && gateways.cashfree.enabled ? '1fr 1fr' : '1fr', gap: '10px' }}>
                  {gateways.razorpay.enabled && (
                    <button
                      type="button"
                      onClick={() => setGateway('RAZORPAY')}
                      style={{
                        padding: '13px',
                        borderRadius: '12px',
                        border: gateway === 'RAZORPAY' ? '2px solid #45C4D6' : '1px solid #E2ECEF',
                        background: gateway === 'RAZORPAY' ? '#E6F7FA' : '#FFFFFF',
                        color: '#0F172A',
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 800, fontSize: '0.9rem' }}>Razorpay</span>
                        <span style={{ fontSize: '0.66rem', fontWeight: 800, color: '#0B5D6B', textTransform: 'uppercase' }}>{gateways.razorpay.mode}</span>
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#475569', marginTop: '2px' }}>UPI, Cards, Netbanking</div>
                    </button>
                  )}

                  {gateways.cashfree.enabled && (
                    <button
                      type="button"
                      onClick={() => setGateway('CASHFREE')}
                      style={{
                        padding: '13px',
                        borderRadius: '12px',
                        border: gateway === 'CASHFREE' ? '2px solid #45C4D6' : '1px solid #E2ECEF',
                        background: gateway === 'CASHFREE' ? '#E6F7FA' : '#FFFFFF',
                        color: '#0F172A',
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 800, fontSize: '0.9rem' }}>Cashfree Payments</span>
                        <span style={{ fontSize: '0.66rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase' }}>{gateways.cashfree.mode}</span>
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#475569', marginTop: '2px' }}>Instant UPI &amp; Cards</div>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Coupon Box — Placed just above Proceed to Pay */}
            {!paymentLinkData && (
              <div style={{ padding: '9px 11px', borderRadius: '10px', background: '#F4FAFB', border: '1px solid #D5E9EE' }}>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '4px', color: '#0F172A' }}>Have a Coupon Code?</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <div style={{ position: 'relative', flex: 1 }}>
                    <Tag size={13} color="#475569" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Try SAPCOD10"
                      style={{ width: '100%', padding: '7px 10px 7px 29px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontWeight: 700, fontSize: '0.82rem', textTransform: 'uppercase', boxSizing: 'border-box' }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    style={{ padding: '7px 14px', borderRadius: '8px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                  >
                    Apply
                  </button>
                </div>
                {couponMsg && (
                  <div style={{ marginTop: '4px', fontSize: '0.75rem', fontWeight: 700, color: couponMsg.type === 'ok' ? '#059669' : '#E11D48' }}>
                    {couponMsg.text}
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={paying || !anyGatewayEnabled}
              style={{
                padding: '12px 16px',
                borderRadius: '11px',
                border: 'none',
                background: 'linear-gradient(135deg, #0B5D6B 0%, #0E7485 100%)',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: '0.92rem',
                cursor: paying || !anyGatewayEnabled ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 12px 26px -12px rgba(11, 93, 107, 0.7)',
              }}
            >
              <CreditCard size={17} />
              {paying ? 'Redirecting to Gateway...' : `Proceed to Pay ${symbol}${finalAmount.toLocaleString('en-IN')} via ${gateway}`}
            </button>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '0.72rem', color: '#475569' }}>
              <Lock size={12} color="#0B5D6B" />
              <span>256-bit Encrypted Checkout • Redirects to {gateway} Payment Page</span>
            </div>
          </form>

          {/* Right: Live Client Details Card + Order Summary */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', minWidth: 0 }}>
            {/* Live Client Preview Card above Order Summary */}
            <div
              className="checkout-card"
              style={{
                background: '#FFFFFF',
                border: '1px solid #D5E9EE',
                borderRadius: '16px',
                padding: '13px 16px',
                boxShadow: '0 14px 34px -24px rgba(11, 93, 107, 0.18)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#0B5D6B', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  Billed To • Live Client Details
                </span>
                <span style={{ fontSize: '0.66rem', fontWeight: 700, padding: '2px 7px', borderRadius: '999px', background: '#ECFDF5', color: '#059669' }}>
                  Live Sync
                </span>
              </div>

              <div className="checkout-billed-2col">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', borderRadius: '10px', background: '#F4FAFB', border: '1px solid #E2ECEF' }}>
                  <User size={14} color="#0B5D6B" />
                  <div style={{ overflow: 'hidden' }}>
                    <div style={{ fontSize: '0.66rem', color: '#64748B', fontWeight: 700 }}>CLIENT NAME</div>
                    <div style={{ fontWeight: 700, color: form.fullName ? '#0F172A' : '#94A3B8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {form.fullName || 'Enter your name...'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', borderRadius: '10px', background: '#F4FAFB', border: '1px solid #E2ECEF' }}>
                  <Mail size={14} color="#0B5D6B" />
                  <div style={{ overflow: 'hidden' }}>
                    <div style={{ fontSize: '0.66rem', color: '#64748B', fontWeight: 700 }}>EMAIL ID</div>
                    <div style={{ fontWeight: 700, color: form.email ? '#0F172A' : '#94A3B8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {form.email || 'name@company.com'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', borderRadius: '10px', background: '#F4FAFB', border: '1px solid #E2ECEF' }}>
                  <Phone size={14} color="#0B5D6B" />
                  <div style={{ overflow: 'hidden' }}>
                    <div style={{ fontSize: '0.66rem', color: '#64748B', fontWeight: 700 }}>MOBILE NO</div>
                    <div style={{ fontWeight: 700, color: form.phone ? '#0F172A' : '#94A3B8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {form.phone || '+91 78380 20709'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', borderRadius: '10px', background: '#F4FAFB', border: '1px solid #E2ECEF' }}>
                  <Building2 size={14} color="#0B5D6B" />
                  <div style={{ overflow: 'hidden' }}>
                    <div style={{ fontSize: '0.66rem', color: '#64748B', fontWeight: 700 }}>COMPANY</div>
                    <div style={{ fontWeight: 700, color: form.companyName ? '#0F172A' : '#94A3B8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {form.companyName || 'Individual / Firm'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Order Summary Card */}
            <div
              className="checkout-card"
              style={{
                background: '#FFFFFF',
                border: '1px solid #D5E9EE',
                borderRadius: '18px',
                padding: '16px 18px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                position: 'relative',
                overflow: 'hidden',
                flex: 1,
                justifyContent: 'space-between',
                boxShadow: '0 20px 45px -28px rgba(11, 93, 107, 0.22)',
              }}
            >
              {/* Celebration Confetti Overlay when Coupon Applied */}
              {showCouponCelebration && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    pointerEvents: 'none',
                    zIndex: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <div
                    style={{
                      padding: '12px 20px',
                      borderRadius: '999px',
                      background: 'linear-gradient(135deg, #059669 0%, #0B5D6B 100%)',
                      color: '#FFFFFF',
                      fontWeight: 800,
                      fontSize: '0.9rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      boxShadow: '0 18px 36px -10px rgba(5, 150, 105, 0.65)',
                      animation: 'couponBurst 2.4s ease forwards',
                    }}
                  >
                    <PartyPopper size={18} />
                    Coupon Applied! You Saved {symbol}{discount.toLocaleString('en-IN')}!
                  </div>
                  {[
                    { tx: '-90px', ty: '-70px', c: '#45C4D6' },
                    { tx: '95px', ty: '-65px', c: '#059669' },
                    { tx: '-110px', ty: '40px', c: '#F59E0B' },
                    { tx: '105px', ty: '50px', c: '#0B5D6B' },
                    { tx: '0px', ty: '-95px', c: '#34D399' },
                    { tx: '0px', ty: '85px', c: '#45C4D6' },
                  ].map((p, idx) => (
                    <span
                      key={idx}
                      style={{
                        position: 'absolute',
                        width: '10px',
                        height: '10px',
                        borderRadius: '50%',
                        background: p.c,
                        ['--tx' as any]: p.tx,
                        ['--ty' as any]: p.ty,
                        animation: 'confettiDot 1.1s ease-out forwards',
                      }}
                    />
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Order Summary</h2>
                {!paymentLinkData && (
                  <div style={{ display: 'flex', gap: '6px' }}>
                    {(['INR', 'USD'] as const).map((curr) => (
                      <button
                        key={curr}
                        type="button"
                        onClick={() => {
                          setCurrency(curr);
                          setAppliedCoupon(null);
                          setCouponMsg(null);
                        }}
                        style={{
                          padding: '4px 10px',
                          borderRadius: '7px',
                          border: currency === curr ? '1.5px solid #45C4D6' : '1px solid #E2ECEF',
                          background: currency === curr ? '#E6F7FA' : '#FFFFFF',
                          fontWeight: 700,
                          fontSize: '0.75rem',
                          cursor: 'pointer',
                        }}
                      >
                        {curr}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ padding: '16px', borderRadius: '14px', background: '#F4FAFB', border: '1px solid #E2ECEF' }}>
                <div style={{ fontWeight: 800, fontSize: '1.02rem', color: '#0F172A' }}>
                  {paymentLinkData ? paymentLinkData.description : service.serviceName}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#0B5D6B', fontWeight: 700, marginTop: '3px' }}>
                  {paymentLinkData
                    ? `Invoice #${paymentLinkData.invoiceRef}`
                    : `${service.deliveryTimeline}${isSebiPlan ? ` • ${effectiveMonths === 3 ? 'Monthly (Min. 3 Months Advance)' : effectiveMonths === 6 ? 'Half-Yearly (Min. 6 Months Advance)' : 'Annual Billing (15% Extra Off)'}` : ''}`}
                </div>
                {!paymentLinkData && (
                  <>
                    <p style={{ margin: '8px 0 10px', fontSize: '0.83rem', color: '#475569', lineHeight: 1.5 }}>{service.priceNote}</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                      {(service.includedFeatures || []).map((f: string) => (
                        <div key={f} style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '0.8rem', color: '#0F172A' }}>
                          <CheckCircle2 size={14} color="#059669" />
                          <span>{f}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div style={{ borderTop: '1px solid #E2ECEF', paddingTop: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', color: '#475569' }}>
                  <span>Service Total</span>
                  <strong style={{ color: '#0F172A' }}>{symbol}{basePrice.toLocaleString('en-IN')}</strong>
                </div>
                {discount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', color: '#059669' }}>
                    <span>Coupon Discount ({appliedCoupon?.code})</span>
                    <strong>-{symbol}{discount.toLocaleString('en-IN')}</strong>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', paddingTop: '6px', borderTop: '1px dashed #E2ECEF' }}>
                  <span>Payable Total</span>
                  <span style={{ color: '#0B5D6B' }}>{symbol}{finalAmount.toLocaleString('en-IN')} {currency}</span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 12px', borderRadius: '10px', background: '#ECFDF5', color: '#059669', fontSize: '0.8rem', fontWeight: 600 }}>
                <ShieldCheck size={16} />
                <span>Invoice auto-syncs with payment gateway status + instant email receipt.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: '#F4FAFB' }} />}>
      <CheckoutInner />
    </Suspense>
  );
}
