'use client';

import React, { useEffect, useState } from 'react';
import { Building2, CheckCircle2 } from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';

export default function ClientBillingProfilePanel({
  onSaved,
}: {
  onSaved?: (msg: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    companyName: '',
    designation: '',
    gstin: '',
    panNumber: '',
    billingAddress: '',
    billingCity: '',
    billingState: '',
    billingPincode: '',
    country: 'India',
    websiteUrl: '',
  });

  useEffect(() => {
    fetchJsonSafe<{
      profile?: {
        fullName?: string;
        email?: string;
        phone?: string | null;
        clientProfile?: {
          companyName?: string | null;
          designation?: string | null;
          gstin?: string | null;
          panNumber?: string | null;
          billingAddress?: string | null;
          billingCity?: string | null;
          billingState?: string | null;
          billingPincode?: string | null;
          country?: string | null;
          websiteUrl?: string | null;
        } | null;
      };
    }>('/api/portal/profile').then((res) => {
      if (res.ok && res.data?.profile) {
        const p = res.data.profile;
        const cp = p.clientProfile;
        setForm({
          fullName: p.fullName || '',
          email: p.email || '',
          phone: p.phone || '',
          companyName: cp?.companyName || '',
          designation: cp?.designation || '',
          gstin: cp?.gstin || '',
          panNumber: cp?.panNumber || '',
          billingAddress: cp?.billingAddress || '',
          billingCity: cp?.billingCity || '',
          billingState: cp?.billingState || '',
          billingPincode: cp?.billingPincode || '',
          country: cp?.country || 'India',
          websiteUrl: cp?.websiteUrl || '',
        });
      }
      setLoading(false);
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg('');
    const res = await fetchJsonSafe<{ success?: boolean; error?: string }>('/api/portal/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (res.ok && res.data?.success) {
      setStatusMsg('Billing & Invoice profile saved! Admin invoice generator will auto-fill these details.');
      onSaved?.('Billing & Invoice profile updated!');
    } else {
      setStatusMsg(res.data?.error || 'Could not update billing profile.');
    }
  };

  if (loading) {
    return (
      <div className="portal-card" style={{ padding: '22px', borderRadius: '14px' }}>
        Loading billing profile...
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="portal-card" style={{ padding: '22px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Building2 size={18} color="#0B5D6B" />
        <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Invoicing &amp; Company Billing Profile</h3>
      </div>
      <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--portal-text-muted)' }}>
        Update your Company Name, GSTIN, PAN, and Billing Address here — these details appear automatically on your official tax invoices.
      </p>

      {statusMsg && (
        <div style={{ padding: '9px 12px', borderRadius: '8px', background: '#ECFDF5', color: '#059669', fontSize: '0.8rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
          <CheckCircle2 size={14} /> {statusMsg}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Email (User ID)</label>
          <input type="text" value={form.email} disabled style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #E2ECEF', opacity: 0.7 }} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Full Name *</label>
          <input type="text" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Phone / WhatsApp</label>
          <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Company / Legal Name</label>
          <input type="text" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>GSTIN (Optional)</label>
          <input type="text" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} placeholder="e.g. 07AABCU9603R1ZM" style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>PAN Number (Optional)</label>
          <input type="text" value={form.panNumber} onChange={(e) => setForm({ ...form, panNumber: e.target.value.toUpperCase() })} placeholder="e.g. AABCU9603R" style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        </div>
      </div>

      <div>
        <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>Billing Street Address</label>
        <input type="text" value={form.billingAddress} onChange={(e) => setForm({ ...form, billingAddress: e.target.value })} placeholder="Office / Building / Street" style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px' }}>
        <input type="text" value={form.billingCity} onChange={(e) => setForm({ ...form, billingCity: e.target.value })} placeholder="City" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        <input type="text" value={form.billingState} onChange={(e) => setForm({ ...form, billingState: e.target.value })} placeholder="State" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        <input type="text" value={form.billingPincode} onChange={(e) => setForm({ ...form, billingPincode: e.target.value })} placeholder="PIN / ZIP" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        <input type="text" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} placeholder="Country" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
      </div>

      <button type="submit" disabled={saving} style={{ padding: '11px', borderRadius: '10px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>
        {saving ? 'Saving Billing Profile...' : 'Save Billing & Invoice Profile'}
      </button>
    </form>
  );
}
