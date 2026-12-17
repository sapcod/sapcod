'use client';

import React, { useEffect, useState } from 'react';
import { BellRing, Calendar, ExternalLink, KeyRound, MailCheck, Send } from 'lucide-react';
import { IntegrationsConfig, getDefaultIntegrations } from '@/lib/integrations-data';
import { fetchJsonSafe } from '@/lib/fetch-safe';

export default function IntegrationsManager() {
  const [cfg, setCfg] = useState<IntegrationsConfig>(getDefaultIntegrations);
  const [saving, setSaving] = useState(false);
  const [testingType, setTestingType] = useState<'telegram' | 'email' | null>(null);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [botStartUrl, setBotStartUrl] = useState('');

  useEffect(() => {
    fetchJsonSafe<{ config?: IntegrationsConfig }>('/api/integrations').then((res) => {
      if (res.ok && res.data?.config) setCfg(res.data.config);
    });
  }, []);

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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetchJsonSafe<{ success?: boolean; config?: IntegrationsConfig; error?: string }>('/api/integrations', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cfg),
    });
    setSaving(false);
    if (res.ok && res.data?.success) {
      showNotice('All integration keys, SMTP & Telegram alert settings saved!');
    } else {
      showError(res.data?.error || 'Could not save integration settings.');
    }
  };

  const handleTest = async (type: 'telegram' | 'email') => {
    setTestingType(type);
    const res = await fetchJsonSafe<{ success?: boolean; message?: string; error?: string; botUrl?: string }>('/api/integrations/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        type === 'telegram'
          ? { type: 'telegram', botToken: cfg.telegram.botToken, chatId: cfg.telegram.chatId }
          : {
              type: 'email',
              smtpHost: cfg.email.smtpHost,
              smtpPort: cfg.email.smtpPort,
              smtpUser: cfg.email.smtpUser,
              smtpPass: cfg.email.smtpPass,
            }
      ),
    });
    setTestingType(null);
    if (res.ok && res.data?.success) {
      showNotice(res.data.message || 'Test notification dispatched!');
    } else {
      showError(res.data?.error || 'Test failed. Please verify your credentials.', res.data?.botUrl);
    }
  };

  return (
    <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {notice && (
        <div style={{ padding: '10px 14px', borderRadius: '10px', background: '#ECFDF5', color: '#059669', fontWeight: 700, fontSize: '0.85rem' }}>
          {notice}
        </div>
      )}
      {errorMsg && (
        <div style={{ padding: '12px 14px', borderRadius: '10px', background: '#FFF1F2', color: '#E11D48', fontWeight: 700, fontSize: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <span>{errorMsg}</span>
          {botStartUrl && (
            <a
              href={botStartUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ padding: '6px 12px', borderRadius: '8px', background: '#0B5D6B', color: '#FFFFFF', textDecoration: 'none', fontSize: '0.78rem', fontWeight: 800 }}
            >
              Open Bot &amp; Click START →
            </a>
          )}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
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

        {/* Email SMTP (sapcod.com@gmail.com) */}
        <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '1rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <MailCheck size={16} color="#0B5D6B" /> Email / SMTP (sapcod.com@gmail.com)
            </strong>
          </div>
          <p style={{ margin: 0, fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>
            All client confirmations &amp; admin alerts are dispatched from <strong>sapcod.com@gmail.com</strong>. Enter your Gmail App Password below.
          </p>
          <input type="text" value={cfg.email.smtpHost} onChange={(e) => setCfg({ ...cfg, email: { ...cfg.email, smtpHost: e.target.value } })} placeholder="SMTP Host (smtp.gmail.com)" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <input type="text" value={cfg.email.smtpUser || 'sapcod.com@gmail.com'} onChange={(e) => setCfg({ ...cfg, email: { ...cfg.email, smtpUser: e.target.value } })} placeholder="SMTP Email (sapcod.com@gmail.com)" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <input
            type="password"
            value={cfg.email.smtpPass}
            onChange={(e) => {
              const raw = e.target.value;
              const cleaned = (cfg.email.smtpHost || 'smtp.gmail.com').toLowerCase().includes('gmail')
                ? raw.replace(/\s+/g, '')
                : raw;
              setCfg({ ...cfg, email: { ...cfg.email, smtpPass: cleaned } });
            }}
            placeholder="Gmail 16-char App Password (no spaces)"
            style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
          />
          <button
            type="button"
            disabled={testingType === 'email'}
            onClick={() => handleTest('email')}
            style={{ alignSelf: 'flex-start', padding: '7px 12px', borderRadius: '8px', border: '1px solid #0B5D6B', background: '#E6F7FA', color: '#0B5D6B', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Send size={13} /> {testingType === 'email' ? 'Sending Test...' : 'Send Test Email'}
          </button>
        </div>

        {/* Telegram Instant Notifications */}
        <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '1rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <BellRing size={16} color="#0B5D6B" /> Telegram Instant Lead Alerts
            </strong>
            <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>
              <input type="checkbox" checked={cfg.telegram.enabled} onChange={(e) => setCfg({ ...cfg, telegram: { ...cfg.telegram, enabled: e.target.checked } })} /> Enabled
            </label>
          </div>
          <p style={{ margin: 0, fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>
            Get instant Telegram alerts for every new Inquiry, Appointment, Quote, Payment &amp; Download. Create a bot via <strong>@BotFather</strong> &amp; get Chat ID via <strong>@userinfobot</strong>.
          </p>
          <input type="password" value={cfg.telegram.botToken} onChange={(e) => setCfg({ ...cfg, telegram: { ...cfg.telegram, botToken: e.target.value } })} placeholder="Telegram Bot Token (123456:ABC...)" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <input type="text" value={cfg.telegram.chatId} onChange={(e) => setCfg({ ...cfg, telegram: { ...cfg.telegram, chatId: e.target.value } })} placeholder="Telegram Chat ID (e.g. 987654321)" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <button
            type="button"
            disabled={testingType === 'telegram'}
            onClick={() => handleTest('telegram')}
            style={{ alignSelf: 'flex-start', padding: '7px 12px', borderRadius: '8px', border: '1px solid #0B5D6B', background: '#E6F7FA', color: '#0B5D6B', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Send size={13} /> {testingType === 'telegram' ? 'Sending Alert...' : 'Send Test Telegram Alert'}
          </button>
        </div>

        {/* Google Calendar & Google Meet Integration */}
        <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '1rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Calendar size={16} color="#0B5D6B" /> Google Calendar &amp; Meet
            </strong>
            <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>
              <input type="checkbox" checked={cfg.googleMeet.enabled} onChange={(e) => setCfg({ ...cfg, googleMeet: { ...cfg.googleMeet, enabled: e.target.checked } })} /> Enabled
            </label>
          </div>
          <p style={{ margin: 0, fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>
            Default booking &amp; calendar invite link powered by Google Calendar (<strong>sapcod.com@gmail.com</strong>).
          </p>
          <input
            type="url"
            value={cfg.googleMeet.calendarLink}
            onChange={(e) => setCfg({ ...cfg, googleMeet: { ...cfg.googleMeet, calendarLink: e.target.value } })}
            placeholder="Google Calendar Appointment / Invite Link"
            style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
          />
          <input
            type="password"
            value={cfg.googleMeet.apiKey}
            onChange={(e) => setCfg({ ...cfg, googleMeet: { ...cfg.googleMeet, apiKey: e.target.value } })}
            placeholder="Google Calendar API Key / Workspace ID (Optional)"
            style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
          />
          <a
            href={cfg.googleMeet.calendarLink || 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=SapCod+15-Min+Strategy+Call&add=sapcod.com@gmail.com'}
            target="_blank"
            rel="noopener noreferrer"
            style={{ alignSelf: 'flex-start', padding: '7px 12px', borderRadius: '8px', border: '1px solid #0B5D6B', background: '#E6F7FA', color: '#0B5D6B', fontWeight: 700, fontSize: '0.76rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <ExternalLink size={13} /> Open Google Calendar
          </a>
        </div>

        {/* SEBI RA/IA Demo (/raia) OTP Gate Control */}
        <div className="portal-card" style={{ padding: '18px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <strong style={{ fontSize: '1rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <KeyRound size={16} color="#0B5D6B" /> RA/IA Demo Popup (/raia)
            </strong>
            <span
              style={{
                padding: '3px 9px',
                borderRadius: '999px',
                fontSize: '0.7rem',
                fontWeight: 800,
                background: cfg.email.smtpPass?.trim() ? '#ECFDF5' : '#FFF1F2',
                color: cfg.email.smtpPass?.trim() ? '#059669' : '#E11D48',
              }}
            >
              {cfg.email.smtpPass?.trim() ? 'Gmail OTP Active' : 'Add Gmail App Password'}
            </span>
          </div>
          <p style={{ margin: 0, fontSize: '0.74rem', color: 'var(--portal-text-muted)' }}>
            Controls the <strong>Unlock Live Demo Access</strong> popup on <code>/raia</code>. Uses your Gmail SMTP settings above to send 4-digit OTPs automatically.
          </p>
          <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={cfg.raiaDemo?.gateEnabled ?? true}
              onChange={(e) =>
                setCfg({
                  ...cfg,
                  raiaDemo: {
                    gateEnabled: e.target.checked,
                    exitFeedbackEnabled: cfg.raiaDemo?.exitFeedbackEnabled ?? true,
                    syncLeadsToSapcod: cfg.raiaDemo?.syncLeadsToSapcod ?? true,
                  },
                })
              }
            />
            Require 4-Digit Email OTP to Unlock /raia
          </label>
          <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={cfg.raiaDemo?.exitFeedbackEnabled ?? true}
              onChange={(e) =>
                setCfg({
                  ...cfg,
                  raiaDemo: {
                    gateEnabled: cfg.raiaDemo?.gateEnabled ?? true,
                    exitFeedbackEnabled: e.target.checked,
                    syncLeadsToSapcod: cfg.raiaDemo?.syncLeadsToSapcod ?? true,
                  },
                })
              }
            />
            Show Exit Feedback Popup on /raia
          </label>
          <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={cfg.raiaDemo?.syncLeadsToSapcod ?? true}
              onChange={(e) =>
                setCfg({
                  ...cfg,
                  raiaDemo: {
                    gateEnabled: cfg.raiaDemo?.gateEnabled ?? true,
                    exitFeedbackEnabled: cfg.raiaDemo?.exitFeedbackEnabled ?? true,
                    syncLeadsToSapcod: e.target.checked,
                  },
                })
              }
            />
            Sync /raia Demo Leads to SapCod CRM &amp; Telegram
          </label>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
            <a
              href="/raia"
              target="_blank"
              rel="noopener noreferrer"
              style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid #0B5D6B', background: '#E6F7FA', color: '#0B5D6B', fontWeight: 700, fontSize: '0.76rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <ExternalLink size={13} /> Open /raia Demo
            </a>
            <a
              href="/raia/admin/integrations"
              target="_blank"
              rel="noopener noreferrer"
              style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#0F172A', fontWeight: 700, fontSize: '0.76rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <ExternalLink size={13} /> RAIA Admin Integrations
            </a>
          </div>
        </div>
      </div>

      <button type="submit" disabled={saving} style={{ alignSelf: 'flex-start', padding: '11px 22px', borderRadius: '10px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>
        {saving ? 'Saving Keys...' : 'Save Integration Settings'}
      </button>
    </form>
  );
}
