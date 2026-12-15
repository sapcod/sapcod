'use client';

import React, { useEffect, useState } from 'react';
import { IntegrationsConfig, getDefaultIntegrations } from '@/lib/integrations-data';
import { fetchJsonSafe } from '@/lib/fetch-safe';

export default function IntegrationsManager() {
  const [cfg, setCfg] = useState<IntegrationsConfig>(getDefaultIntegrations);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    fetchJsonSafe<{ config?: IntegrationsConfig }>('/api/integrations').then((res) => {
      if (res.ok && res.data?.config) setCfg(res.data.config);
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetchJsonSafe<{ success?: boolean; config?: IntegrationsConfig }>('/api/integrations', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cfg),
    });
    setSaving(false);
    if (res.ok && res.data?.success) {
      setNotice('All integration keys & tokens saved!');
      setTimeout(() => setNotice(''), 4000);
    }
  };

  return (
    <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {notice && (
        <div style={{ padding: '10px 14px', borderRadius: '10px', background: '#ECFDF5', color: '#059669', fontWeight: 700, fontSize: '0.85rem' }}>
          {notice}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '16px' }}>
        {/* Razorpay */}
        <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '1rem' }}>Razorpay Payment Gateway</strong>
            <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>
              <input type="checkbox" checked={cfg.razorpay.enabled} onChange={(e) => setCfg({ ...cfg, razorpay: { ...cfg.razorpay, enabled: e.target.checked } })} /> Enabled
            </label>
          </div>
          <select value={cfg.razorpay.mode} onChange={(e) => setCfg({ ...cfg, razorpay: { ...cfg.razorpay, mode: e.target.value as any } })} style={{ padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1' }}>
            <option value="test">Test Mode</option>
            <option value="live">Live Mode</option>
          </select>
          <input type="text" value={cfg.razorpay.keyId} onChange={(e) => setCfg({ ...cfg, razorpay: { ...cfg.razorpay, keyId: e.target.value } })} placeholder="Razorpay Key ID (rzp_...)" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <input type="password" value={cfg.razorpay.keySecret} onChange={(e) => setCfg({ ...cfg, razorpay: { ...cfg.razorpay, keySecret: e.target.value } })} placeholder="Razorpay Key Secret" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        </div>

        {/* Cashfree */}
        <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '1rem' }}>Cashfree Payment Gateway</strong>
            <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>
              <input type="checkbox" checked={cfg.cashfree.enabled} onChange={(e) => setCfg({ ...cfg, cashfree: { ...cfg.cashfree, enabled: e.target.checked } })} /> Enabled
            </label>
          </div>
          <select value={cfg.cashfree.mode} onChange={(e) => setCfg({ ...cfg, cashfree: { ...cfg.cashfree, mode: e.target.value as any } })} style={{ padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1' }}>
            <option value="sandbox">Sandbox Mode</option>
            <option value="production">Production Mode</option>
          </select>
          <input type="text" value={cfg.cashfree.appId} onChange={(e) => setCfg({ ...cfg, cashfree: { ...cfg.cashfree, appId: e.target.value } })} placeholder="Cashfree App ID" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <input type="password" value={cfg.cashfree.secretKey} onChange={(e) => setCfg({ ...cfg, cashfree: { ...cfg.cashfree, secretKey: e.target.value } })} placeholder="Cashfree Secret Key" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        </div>

        {/* Email SMTP */}
        <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <strong style={{ fontSize: '1rem' }}>Email / SMTP Settings</strong>
          <input type="text" value={cfg.email.smtpHost} onChange={(e) => setCfg({ ...cfg, email: { ...cfg.email, smtpHost: e.target.value } })} placeholder="SMTP Host (e.g. smtp.gmail.com)" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <input type="text" value={cfg.email.smtpUser} onChange={(e) => setCfg({ ...cfg, email: { ...cfg.email, smtpUser: e.target.value } })} placeholder="SMTP Email (sapcod.com@gmail.com)" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <input type="password" value={cfg.email.smtpPass} onChange={(e) => setCfg({ ...cfg, email: { ...cfg.email, smtpPass: e.target.value } })} placeholder="App Password / SMTP Secret" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        </div>

        {/* Google Meet & Telegram */}
        <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <strong style={{ fontSize: '1rem' }}>Google Meet &amp; Telegram Alerts</strong>
          <input type="text" value={cfg.googleMeet.calendarLink} onChange={(e) => setCfg({ ...cfg, googleMeet: { ...cfg.googleMeet, calendarLink: e.target.value } })} placeholder="Google Calendar / Meet Link" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <input type="password" value={cfg.telegram.botToken} onChange={(e) => setCfg({ ...cfg, telegram: { ...cfg.telegram, botToken: e.target.value } })} placeholder="Telegram Bot Token" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <input type="text" value={cfg.telegram.chatId} onChange={(e) => setCfg({ ...cfg, telegram: { ...cfg.telegram, chatId: e.target.value } })} placeholder="Telegram Chat ID" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        </div>
      </div>

      <button type="submit" disabled={saving} style={{ alignSelf: 'flex-start', padding: '11px 22px', borderRadius: '10px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>
        {saving ? 'Saving Keys...' : 'Save Integration Settings'}
      </button>
    </form>
  );
}
