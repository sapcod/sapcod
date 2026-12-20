'use client';

import React, { useEffect, useState } from 'react';
import {
  BellRing,
  Calendar,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  MailCheck,
  Save,
  Send,
  Server,
  ShieldCheck,
} from 'lucide-react';
import { IntegrationsConfig, getDefaultIntegrations } from '@/lib/integrations-data';
import { fetchJsonSafe } from '@/lib/fetch-safe';

type EmailProvider = 'gmail' | 'custom';

export default function IntegrationsManager() {
  const [cfg, setCfg] = useState<IntegrationsConfig>(getDefaultIntegrations);
  const [emailProvider, setEmailProvider] = useState<EmailProvider>('gmail');
  const [saving, setSaving] = useState(false);
  const [testingType, setTestingType] = useState<'telegram' | 'email' | 'razorpay' | null>(null);
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [botStartUrl, setBotStartUrl] = useState('');

  useEffect(() => {
    fetchJsonSafe<{ config?: IntegrationsConfig }>('/api/integrations').then((res) => {
      if (res.ok && res.data?.config) {
        setCfg(res.data.config);
        const host = (res.data.config.email?.smtpHost || '').toLowerCase();
        setEmailProvider(host.includes('gmail.com') ? 'gmail' : 'custom');
      }
    });
  }, []);

  const toggleSecret = (key: string) =>
    setShowSecrets((prev) => ({ ...prev, [key]: !prev[key] }));

  const showNotice = (msg: string) => {
    setErrorMsg('');
    setBotStartUrl('');
    setNotice(msg);
    setTimeout(() => setNotice(''), 5000);
  };

  const showError = (msg: string, botUrl?: string) => {
    setNotice('');
    setErrorMsg(msg);
    setBotStartUrl(botUrl || '');
    setTimeout(() => {
      setErrorMsg('');
      setBotStartUrl('');
    }, 10000);
  };

  const handleSelectEmailProvider = (provider: EmailProvider) => {
    setEmailProvider(provider);
    if (provider === 'gmail') {
      setCfg((prev) => ({
        ...prev,
        email: {
          ...prev.email,
          smtpHost: 'smtp.gmail.com',
          smtpPort: '465',
        },
      }));
    } else {
      setCfg((prev) => ({
        ...prev,
        email: {
          ...prev.email,
          smtpHost:
            prev.email.smtpHost === 'smtp.gmail.com' ? 'smtp.hostinger.com' : prev.email.smtpHost,
          smtpPort: prev.email.smtpPort || '465',
        },
      }));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetchJsonSafe<{ success?: boolean; config?: IntegrationsConfig; error?: string }>(
      '/api/integrations',
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cfg),
      }
    );
    setSaving(false);
    if (res.ok && res.data?.success) {
      showNotice('All integration keys, Email/SMTP & Telegram settings saved!');
    } else {
      showError(res.data?.error || 'Could not save integration settings.');
    }
  };

  const handleTest = async (type: 'telegram' | 'email' | 'razorpay') => {
    if (
      type === 'email' &&
      emailProvider === 'gmail' &&
      cfg.email.smtpUser &&
      !cfg.email.smtpUser.toLowerCase().endsWith('@gmail.com') &&
      !cfg.email.smtpUser.toLowerCase().endsWith('@googlemail.com')
    ) {
      showError(
        `${cfg.email.smtpUser} is a custom domain email. Please click "Personal / Custom SMTP" above (e.g. Hostinger: smtp.hostinger.com) or enter a @gmail.com address for Gmail.`
      );
      return;
    }
    setTestingType(type);
    const payload =
      type === 'telegram'
        ? { type: 'telegram', botToken: cfg.telegram.botToken, chatId: cfg.telegram.chatId }
        : type === 'razorpay'
          ? {
              type: 'razorpay',
              mode: cfg.razorpay.mode,
              keyId: cfg.razorpay.keyId,
              keySecret: cfg.razorpay.keySecret,
            }
          : {
              type: 'email',
              smtpHost: cfg.email.smtpHost,
              smtpPort: cfg.email.smtpPort,
              smtpUser: cfg.email.smtpUser,
              smtpPass: cfg.email.smtpPass,
              adminEmail: cfg.email.adminEmail,
            };
    const res = await fetchJsonSafe<{
      success?: boolean;
      message?: string;
      error?: string;
      botUrl?: string;
    }>('/api/integrations/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    setTestingType(null);
    if (res.ok && res.data?.success) {
      showNotice(res.data.message || 'Verification succeeded!');
    } else {
      showError(res.data?.error || 'Test failed. Please verify your credentials.', res.data?.botUrl);
    }
  };

  const rzpReady = Boolean(cfg.razorpay.keyId && cfg.razorpay.keySecret);
  const cfReady = Boolean(cfg.cashfree.appId && cfg.cashfree.secretKey);
  const smtpReady = Boolean(cfg.email.smtpHost && cfg.email.smtpUser && cfg.email.smtpPass);
  const tgReady = Boolean(cfg.telegram.enabled && cfg.telegram.botToken && cfg.telegram.chatId);
  const meetReady = Boolean(cfg.googleMeet.enabled && cfg.googleMeet.calendarLink);

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '9px 11px',
    borderRadius: '9px',
    border: '1px solid var(--portal-border, #CBD5E1)',
    fontSize: '0.83rem',
    boxSizing: 'border-box',
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '0.69rem',
    fontWeight: 800,
    color: 'var(--portal-text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    marginBottom: '4px',
  };

  return (
    <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Integration Status Overview Strip */}
      <div
        className="portal-card"
        style={{
          padding: '16px 20px',
          borderRadius: '16px',
          marginBottom: 0,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          background: 'linear-gradient(135deg, rgba(11,93,107,0.06) 0%, rgba(69,196,214,0.03) 100%)',
        }}
      >
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          {[
            { name: 'Razorpay', ok: rzpReady && cfg.razorpay.enabled },
            { name: 'Cashfree', ok: cfReady && cfg.cashfree.enabled },
            { name: emailProvider === 'gmail' ? 'Gmail SMTP' : 'Custom SMTP', ok: smtpReady },
            { name: 'Telegram', ok: tgReady },
            { name: 'Google Meet', ok: meetReady },
          ].map((item) => (
            <span
              key={item.name}
              style={{
                padding: '5px 11px',
                borderRadius: '999px',
                fontSize: '0.73rem',
                fontWeight: 800,
                background: item.ok ? '#ECFDF5' : '#FEF3C7',
                color: item.ok ? '#047857' : '#B45309',
                border: `1px solid ${item.ok ? '#A7F3D0' : '#FDE68A'}`,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '999px',
                  background: item.ok ? '#10B981' : '#F59E0B',
                }}
              />
              {item.name}
            </span>
          ))}
        </div>

        <button
          type="submit"
          disabled={saving}
          style={{
            padding: '10px 20px',
            borderRadius: '10px',
            border: 'none',
            background: '#0B5D6B',
            color: '#FFFFFF',
            fontWeight: 800,
            fontSize: '0.82rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            boxShadow: '0 4px 12px rgba(11, 93, 107, 0.2)',
          }}
        >
          <Save size={15} /> {saving ? 'Saving...' : 'Save All Settings'}
        </button>
      </div>

      {notice && (
        <div
          style={{
            padding: '11px 16px',
            borderRadius: '12px',
            background: '#ECFDF5',
            border: '1px solid #A7F3D0',
            color: '#047857',
            fontWeight: 700,
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}

      {errorMsg && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '12px',
            background: '#FFF1F2',
            border: '1px solid #FECDD3',
            color: '#BE123C',
            fontWeight: 700,
            fontSize: '0.85rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <span>{errorMsg}</span>
          {botStartUrl && (
            <a
              href={botStartUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                background: '#0B5D6B',
                color: '#FFFFFF',
                textDecoration: 'none',
                fontSize: '0.78rem',
                fontWeight: 800,
              }}
            >
              Open Bot &amp; Click START →
            </a>
          )}
        </div>
      )}

      {/* Integration Cards Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))',
          gap: '18px',
        }}
      >
        {/* 1. Razorpay Payment Gateway */}
        <div
          className="portal-card"
          style={{
            padding: '20px',
            borderRadius: '16px',
            marginBottom: 0,
            borderTop: '3px solid #0B5D6B',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
              <span style={{ width: '34px', height: '34px', borderRadius: '10px', background: '#E6F7FA', color: '#0B5D6B', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                <CreditCard size={17} />
              </span>
              <div>
                <strong style={{ fontSize: '0.98rem', display: 'block' }}>Razorpay Gateway</strong>
                <span style={{ fontSize: '0.7rem', color: 'var(--portal-text-muted)' }}>Cards, UPI, Netbanking &amp; Wallets</span>
              </div>
            </div>
            <label style={{ fontSize: '0.76rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={cfg.razorpay.enabled}
                onChange={(e) => setCfg({ ...cfg, razorpay: { ...cfg.razorpay, enabled: e.target.checked } })}
              />
              Enabled
            </label>
          </div>

          <div>
            <label style={labelStyle}>Environment Mode</label>
            <select
              value={cfg.razorpay.mode}
              onChange={(e) => setCfg({ ...cfg, razorpay: { ...cfg.razorpay, mode: e.target.value as 'test' | 'live' } })}
              style={inputStyle}
            >
              <option value="test">Test Mode (rzp_test_)</option>
              <option value="live">Live Mode (rzp_live_)</option>
            </select>
          </div>

          <div>
            <label style={labelStyle}>Key ID</label>
            <input
              type="text"
              value={cfg.razorpay.keyId}
              onChange={(e) => setCfg({ ...cfg, razorpay: { ...cfg.razorpay, keyId: e.target.value.trim() } })}
              placeholder="rzp_test_... or rzp_live_..."
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Key Secret</label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type={showSecrets.rzp ? 'text' : 'password'}
                value={cfg.razorpay.keySecret}
                onChange={(e) => setCfg({ ...cfg, razorpay: { ...cfg.razorpay, keySecret: e.target.value.trim() } })}
                placeholder="Razorpay Key Secret"
                style={{ ...inputStyle, paddingRight: '36px' }}
              />
              <button
                type="button"
                onClick={() => toggleSecret('rzp')}
                aria-label="Toggle Razorpay Key Secret"
                style={{ position: 'absolute', right: '8px', background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', display: 'inline-flex', padding: '4px' }}
              >
                {showSecrets.rzp ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: 'auto', paddingTop: '4px' }}>
            <button
              type="button"
              disabled={testingType === 'razorpay'}
              onClick={() => handleTest('razorpay')}
              style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #0B5D6B', background: '#E6F7FA', color: '#0B5D6B', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <ShieldCheck size={14} /> {testingType === 'razorpay' ? 'Verifying...' : 'Verify Keys'}
            </button>
            <a
              href="/checkout"
              target="_blank"
              rel="noopener noreferrer"
              style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#F8FAFC', color: '#334155', fontWeight: 700, fontSize: '0.76rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
            >
              <ExternalLink size={13} /> Test Checkout
            </a>
          </div>
        </div>

        {/* 2. Cashfree Payment Gateway */}
        <div
          className="portal-card"
          style={{
            padding: '20px',
            borderRadius: '16px',
            marginBottom: 0,
            borderTop: '3px solid #7C3AED',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
              <span style={{ width: '34px', height: '34px', borderRadius: '10px', background: '#F5F3FF', color: '#7C3AED', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                <CreditCard size={17} />
              </span>
              <div>
                <strong style={{ fontSize: '0.98rem', display: 'block' }}>Cashfree Payments</strong>
                <span style={{ fontSize: '0.7rem', color: 'var(--portal-text-muted)' }}>Instant UPI &amp; Payment Gateway</span>
              </div>
            </div>
            <label style={{ fontSize: '0.76rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={cfg.cashfree.enabled}
                onChange={(e) => setCfg({ ...cfg, cashfree: { ...cfg.cashfree, enabled: e.target.checked } })}
              />
              Enabled
            </label>
          </div>

          <div>
            <label style={labelStyle}>Environment Mode</label>
            <select
              value={cfg.cashfree.mode}
              onChange={(e) => setCfg({ ...cfg, cashfree: { ...cfg.cashfree, mode: e.target.value as 'sandbox' | 'production' } })}
              style={inputStyle}
            >
              <option value="sandbox">Sandbox Mode</option>
              <option value="production">Production Mode</option>
            </select>
          </div>

          <div>
            <label style={labelStyle}>App ID</label>
            <input
              type="text"
              value={cfg.cashfree.appId}
              onChange={(e) => setCfg({ ...cfg, cashfree: { ...cfg.cashfree, appId: e.target.value.trim() } })}
              placeholder="Cashfree App ID"
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Secret Key</label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type={showSecrets.cf ? 'text' : 'password'}
                value={cfg.cashfree.secretKey}
                onChange={(e) => setCfg({ ...cfg, cashfree: { ...cfg.cashfree, secretKey: e.target.value.trim() } })}
                placeholder="Cashfree Secret Key"
                style={{ ...inputStyle, paddingRight: '36px' }}
              />
              <button
                type="button"
                onClick={() => toggleSecret('cf')}
                aria-label="Toggle Cashfree Secret"
                style={{ position: 'absolute', right: '8px', background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', display: 'inline-flex', padding: '4px' }}
              >
                {showSecrets.cf ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
        </div>

        {/* 3. Email / SMTP (Gmail OR Personal / Custom Domain) */}
        <div
          className="portal-card"
          style={{
            padding: '20px',
            borderRadius: '16px',
            marginBottom: 0,
            borderTop: '3px solid #059669',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
              <span style={{ width: '34px', height: '34px', borderRadius: '10px', background: '#ECFDF5', color: '#059669', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                <MailCheck size={17} />
              </span>
              <div>
                <strong style={{ fontSize: '0.98rem', display: 'block' }}>Email / SMTP Relay</strong>
                <span style={{ fontSize: '0.7rem', color: 'var(--portal-text-muted)' }}>Choose Gmail or Custom Domain Email</span>
              </div>
            </div>
          </div>

          {/* Provider Choice Switcher */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '6px',
              padding: '4px',
              borderRadius: '10px',
              background: 'var(--portal-bg, #F4FAFB)',
              border: '1px solid var(--portal-border, #E2E8F0)',
            }}
          >
            <button
              type="button"
              onClick={() => handleSelectEmailProvider('gmail')}
              style={{
                padding: '7px 10px',
                borderRadius: '8px',
                border: 'none',
                background: emailProvider === 'gmail' ? '#0B5D6B' : 'transparent',
                color: emailProvider === 'gmail' ? '#FFFFFF' : 'var(--portal-text-muted)',
                fontWeight: 800,
                fontSize: '0.76rem',
                cursor: 'pointer',
              }}
            >
              Gmail (App Password)
            </button>
            <button
              type="button"
              onClick={() => handleSelectEmailProvider('custom')}
              style={{
                padding: '7px 10px',
                borderRadius: '8px',
                border: 'none',
                background: emailProvider === 'custom' ? '#0B5D6B' : 'transparent',
                color: emailProvider === 'custom' ? '#FFFFFF' : 'var(--portal-text-muted)',
                fontWeight: 800,
                fontSize: '0.76rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
              }}
            >
              <Server size={13} /> Personal / Custom SMTP
            </button>
          </div>

          {emailProvider === 'custom' && (
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {[
                { label: 'Hostinger', host: 'smtp.hostinger.com', port: '465' },
                { label: 'Zoho Mail', host: 'smtp.zoho.in', port: '465' },
                { label: 'Outlook / 365', host: 'smtp.office365.com', port: '587' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    setCfg((prev) => ({
                      ...prev,
                      email: { ...prev.email, smtpHost: preset.host, smtpPort: preset.port },
                    }))
                  }
                  style={{
                    padding: '4px 9px',
                    borderRadius: '999px',
                    border: '1px solid #CBD5E1',
                    background: cfg.email.smtpHost === preset.host ? '#E6F7FA' : '#FFFFFF',
                    color: cfg.email.smtpHost === preset.host ? '#0B5D6B' : '#475569',
                    fontSize: '0.69rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}

          {emailProvider === 'custom' && (
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '8px' }}>
              <div>
                <label style={labelStyle}>SMTP Host</label>
                <input
                  type="text"
                  value={cfg.email.smtpHost}
                  onChange={(e) => setCfg({ ...cfg, email: { ...cfg.email, smtpHost: e.target.value.trim() } })}
                  placeholder="smtp.yourdomain.com"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Port (465 / 587)</label>
                <input
                  type="text"
                  value={cfg.email.smtpPort || '465'}
                  onChange={(e) => setCfg({ ...cfg, email: { ...cfg.email, smtpPort: e.target.value.trim() } })}
                  placeholder="465"
                  style={inputStyle}
                />
              </div>
            </div>
          )}

          <div>
            <label style={labelStyle}>
              {emailProvider === 'gmail' ? 'Gmail Address' : 'Personal / Business Email (SMTP User)'}
            </label>
            <input
              type="email"
              value={cfg.email.smtpUser}
              onChange={(e) => setCfg({ ...cfg, email: { ...cfg.email, smtpUser: e.target.value.trim() } })}
              placeholder={emailProvider === 'gmail' ? 'yourname@gmail.com' : 'info@yourdomain.com'}
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>
              {emailProvider === 'gmail' ? 'Gmail 16-Char App Password' : 'Email / SMTP Password'}
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type={showSecrets.smtp ? 'text' : 'password'}
                value={cfg.email.smtpPass}
                onChange={(e) => {
                  const raw = e.target.value;
                  const cleaned =
                    emailProvider === 'gmail' || (cfg.email.smtpHost || '').toLowerCase().includes('gmail')
                      ? raw.replace(/\s+/g, '')
                      : raw;
                  setCfg({ ...cfg, email: { ...cfg.email, smtpPass: cleaned } });
                }}
                placeholder={emailProvider === 'gmail' ? '16-char App Password (no spaces)' : 'SMTP Password'}
                style={{ ...inputStyle, paddingRight: '36px' }}
              />
              <button
                type="button"
                onClick={() => toggleSecret('smtp')}
                aria-label="Toggle SMTP Password"
                style={{ position: 'absolute', right: '8px', background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', display: 'inline-flex', padding: '4px' }}
              >
                {showSecrets.smtp ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div>
            <label style={labelStyle}>Admin Alert Recipient Email</label>
            <input
              type="email"
              value={cfg.email.adminEmail}
              onChange={(e) => setCfg({ ...cfg, email: { ...cfg.email, adminEmail: e.target.value.trim() } })}
              placeholder="Where lead & payment alerts should arrive"
              style={inputStyle}
            />
          </div>

          <button
            type="button"
            disabled={testingType === 'email'}
            onClick={() => handleTest('email')}
            style={{ alignSelf: 'flex-start', padding: '8px 13px', borderRadius: '8px', border: '1px solid #059669', background: '#ECFDF5', color: '#047857', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px', marginTop: 'auto' }}
          >
            <Send size={13} /> {testingType === 'email' ? 'Sending Test...' : 'Send Test Email'}
          </button>
        </div>

        {/* 4. Telegram Instant Notifications */}
        <div
          className="portal-card"
          style={{
            padding: '20px',
            borderRadius: '16px',
            marginBottom: 0,
            borderTop: '3px solid #0284C7',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
              <span style={{ width: '34px', height: '34px', borderRadius: '10px', background: '#E0F2FE', color: '#0284C7', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                <BellRing size={17} />
              </span>
              <div>
                <strong style={{ fontSize: '0.98rem', display: 'block' }}>Telegram Lead Alerts</strong>
                <span style={{ fontSize: '0.7rem', color: 'var(--portal-text-muted)' }}>Instant Inquiry &amp; Payment Alerts</span>
              </div>
            </div>
            <label style={{ fontSize: '0.76rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={cfg.telegram.enabled}
                onChange={(e) => setCfg({ ...cfg, telegram: { ...cfg.telegram, enabled: e.target.checked } })}
              />
              Enabled
            </label>
          </div>

          <div>
            <label style={labelStyle}>Bot Token (@BotFather)</label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type={showSecrets.tg ? 'text' : 'password'}
                value={cfg.telegram.botToken}
                onChange={(e) => setCfg({ ...cfg, telegram: { ...cfg.telegram, botToken: e.target.value.trim() } })}
                placeholder="123456:ABC..."
                style={{ ...inputStyle, paddingRight: '36px' }}
              />
              <button
                type="button"
                onClick={() => toggleSecret('tg')}
                aria-label="Toggle Bot Token"
                style={{ position: 'absolute', right: '8px', background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', display: 'inline-flex', padding: '4px' }}
              >
                {showSecrets.tg ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div>
            <label style={labelStyle}>Chat ID (@userinfobot)</label>
            <input
              type="text"
              value={cfg.telegram.chatId}
              onChange={(e) => setCfg({ ...cfg, telegram: { ...cfg.telegram, chatId: e.target.value.trim() } })}
              placeholder="e.g. 987654321"
              style={inputStyle}
            />
          </div>

          <button
            type="button"
            disabled={testingType === 'telegram'}
            onClick={() => handleTest('telegram')}
            style={{ alignSelf: 'flex-start', padding: '8px 13px', borderRadius: '8px', border: '1px solid #0284C7', background: '#E0F2FE', color: '#0369A1', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px', marginTop: 'auto' }}
          >
            <Send size={13} /> {testingType === 'telegram' ? 'Sending Alert...' : 'Send Test Alert'}
          </button>
        </div>

        {/* 5. Google Calendar & Google Meet */}
        <div
          className="portal-card"
          style={{
            padding: '20px',
            borderRadius: '16px',
            marginBottom: 0,
            borderTop: '3px solid #D97706',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
              <span style={{ width: '34px', height: '34px', borderRadius: '10px', background: '#FEF3C7', color: '#D97706', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                <Calendar size={17} />
              </span>
              <div>
                <strong style={{ fontSize: '0.98rem', display: 'block' }}>Google Calendar &amp; Meet</strong>
                <span style={{ fontSize: '0.7rem', color: 'var(--portal-text-muted)' }}>Strategy Call &amp; Meeting Links</span>
              </div>
            </div>
            <label style={{ fontSize: '0.76rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={cfg.googleMeet.enabled}
                onChange={(e) => setCfg({ ...cfg, googleMeet: { ...cfg.googleMeet, enabled: e.target.checked } })}
              />
              Enabled
            </label>
          </div>

          <div>
            <label style={labelStyle}>Default Booking / Calendar Link</label>
            <input
              type="url"
              value={cfg.googleMeet.calendarLink}
              onChange={(e) => setCfg({ ...cfg, googleMeet: { ...cfg.googleMeet, calendarLink: e.target.value } })}
              placeholder="https://calendar.google.com/..."
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Calendar API Key / Workspace ID (Optional)</label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type={showSecrets.gcal ? 'text' : 'password'}
                value={cfg.googleMeet.apiKey}
                onChange={(e) => setCfg({ ...cfg, googleMeet: { ...cfg.googleMeet, apiKey: e.target.value } })}
                placeholder="Optional API Key"
                style={{ ...inputStyle, paddingRight: '36px' }}
              />
              <button
                type="button"
                onClick={() => toggleSecret('gcal')}
                aria-label="Toggle Google API Key"
                style={{ position: 'absolute', right: '8px', background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', display: 'inline-flex', padding: '4px' }}
              >
                {showSecrets.gcal ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <a
            href={
              cfg.googleMeet.calendarLink ||
              'https://calendar.google.com/calendar/render?action=TEMPLATE&text=SapCod+15-Min+Strategy+Call'
            }
            target="_blank"
            rel="noopener noreferrer"
            style={{ alignSelf: 'flex-start', padding: '8px 13px', borderRadius: '8px', border: '1px solid #D97706', background: '#FEF3C7', color: '#B45309', fontWeight: 700, fontSize: '0.76rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px', marginTop: 'auto' }}
          >
            <ExternalLink size={13} /> Open Google Calendar
          </a>
        </div>
      </div>
    </form>
  );
}
