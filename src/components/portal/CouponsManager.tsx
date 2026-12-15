'use client';

import React, { useEffect, useState } from 'react';
import { CouponItem } from '@/lib/coupons-store';
import { fetchJsonSafe } from '@/lib/fetch-safe';

export default function CouponsManager() {
  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [form, setForm] = useState({ code: '', discountType: 'PERCENT', discountValue: '15', minAmount: '1000', description: '' });
  const [notice, setNotice] = useState('');

  const load = async () => {
    const res = await fetchJsonSafe<{ coupons?: CouponItem[] }>('/api/coupons');
    if (res.ok && res.data?.coupons) setCoupons(res.data.coupons);
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetchJsonSafe<{ success?: boolean; coupons?: CouponItem[]; error?: string }>('/api/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: form.code,
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        minAmount: Number(form.minAmount),
        description: form.description,
      }),
    });
    if (res.ok && res.data?.coupons) {
      setCoupons(res.data.coupons);
      setForm({ code: '', discountType: 'PERCENT', discountValue: '15', minAmount: '1000', description: '' });
      setNotice('Coupon created!');
    } else {
      setNotice(res.data?.error || 'Could not create coupon.');
    }
  };

  const toggle = async (c: CouponItem) => {
    const res = await fetchJsonSafe<{ coupons?: CouponItem[] }>('/api/coupons', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: c.id, isActive: !c.isActive }),
    });
    if (res.ok && res.data?.coupons) setCoupons(res.data.coupons);
  };

  const remove = async (id: string) => {
    const res = await fetchJsonSafe<{ coupons?: CouponItem[] }>(`/api/coupons?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok && res.data?.coupons) setCoupons(res.data.coupons);
  };

  return (
    <div className="portal-card" style={{ padding: '22px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div>
        <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Coupon Codes Manager</h3>
        <p style={{ margin: '3px 0 0', fontSize: '0.84rem', color: 'var(--portal-text-muted)' }}>
          Create discount coupons that clients can apply directly on the Service Checkout page.
        </p>
      </div>

      {notice && (
        <div style={{ padding: '9px 12px', borderRadius: '9px', background: '#ECFDF5', color: '#059669', fontWeight: 700, fontSize: '0.82rem' }}>
          {notice}
        </div>
      )}

      <form onSubmit={handleAdd} style={{ padding: '14px', borderRadius: '12px', background: '#F4FAFB', border: '1px solid #E2ECEF', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px', alignItems: 'end' }}>
        <input type="text" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="Code (e.g. LAUNCH20)" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1', fontWeight: 700 }} />
        <select value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })} style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}>
          <option value="PERCENT">Percentage (%)</option>
          <option value="FLAT">Flat Amount</option>
        </select>
        <input type="number" required value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} placeholder="Discount Value" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        <input type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Short Note" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        <button type="submit" style={{ padding: '10px', borderRadius: '8px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>
          + Add Coupon
        </button>
      </form>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {coupons.map((c) => (
          <div key={c.id} style={{ padding: '12px 16px', borderRadius: '12px', border: '1px solid #E2ECEF', background: '#FFFFFF', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <strong style={{ color: '#0B5D6B', fontSize: '0.95rem' }}>{c.code}</strong>{' '}
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#059669' }}>
                ({c.discountType === 'PERCENT' ? `${c.discountValue}% OFF` : `₹${c.discountValue} OFF`})
              </span>
              <div style={{ fontSize: '0.76rem', color: '#475569' }}>{c.description} • Used {c.usageCount} times</div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" onClick={() => toggle(c)} style={{ padding: '5px 11px', borderRadius: '999px', border: 'none', background: c.isActive ? '#ECFDF5' : '#FFF1F2', color: c.isActive ? '#059669' : '#E11D48', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer' }}>
                {c.isActive ? 'Active' : 'Disabled'}
              </button>
              <button type="button" onClick={() => remove(c.id)} style={{ padding: '5px 11px', borderRadius: '8px', border: '1px solid #FECDD3', background: '#FFF1F2', color: '#E11D48', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer' }}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
