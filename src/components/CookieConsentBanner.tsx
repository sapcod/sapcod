'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Cookie, Settings2, ShieldCheck, X } from 'lucide-react';

interface ConsentPreferences {
  essential: boolean;
  analytics: boolean;
  marketing: boolean;
  updatedAt: string;
}

const STORAGE_KEY = 'sapcod_cookie_consent';

export default function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [analytics, setAnalytics] = useState(true);
  const [marketing, setMarketing] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        const timer = setTimeout(() => setVisible(true), 900);
        return () => clearTimeout(timer);
      }
    } catch {
      // ignore storage restrictions
    }
  }, []);

  const saveConsent = (prefs: { analytics: boolean; marketing: boolean }) => {
    const payload: ConsentPreferences = {
      essential: true,
      analytics: prefs.analytics,
      marketing: prefs.marketing,
      updatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      document.cookie = `sapcod_cookie_consent=${encodeURIComponent(
        prefs.analytics || prefs.marketing ? 'accepted' : 'essential-only'
      )}; path=/; max-age=${60 * 60 * 24 * 180}; SameSite=Lax`;
    } catch {
      // ignore
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie Consent Preferences"
      style={{
        position: 'fixed',
        bottom: '18px',
        left: '18px',
        right: '18px',
        zIndex: 9998,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          pointerEvents: 'auto',
          width: '100%',
          maxWidth: '720px',
          background: 'rgba(255, 255, 255, 0.97)',
          backdropFilter: 'blur(14px)',
          border: '1.5px solid #C5ECF2',
          borderRadius: '18px',
          padding: '16px 20px',
          boxShadow: '0 24px 56px -16px rgba(11, 93, 107, 0.28)',
          color: '#0F172A',
          fontFamily: 'var(--font-sans, Inter, sans-serif)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: '#E6F7FA',
                color: '#0B5D6B',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
                marginTop: '2px',
              }}
            >
              <Cookie size={18} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                <strong style={{ fontSize: '0.94rem', color: '#0F172A' }}>
                  Your Privacy &amp; Cookie Preferences
                </strong>
                <span style={{ fontSize: '0.66rem', fontWeight: 800, padding: '2px 7px', borderRadius: '999px', background: '#ECFDF5', color: '#059669' }}>
                  GDPR • CCPA • DPDP
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '0.78rem', color: '#475569', lineHeight: 1.5 }}>
                SapCod uses essential cookies for portal security, checkout, and session auth, plus optional analytics &amp; partner attribution cookies. Read our{' '}
                <Link href="/cookie-policy" style={{ color: '#0B5D6B', fontWeight: 700, textDecoration: 'underline' }}>
                  Cookie Policy
                </Link>{' '}
                &amp;{' '}
                <Link href="/privacy-policy" style={{ color: '#0B5D6B', fontWeight: 700, textDecoration: 'underline' }}>
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => saveConsent({ analytics: false, marketing: false })}
            aria-label="Close and keep essential cookies only"
            style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer', padding: '4px' }}
          >
            <X size={16} />
          </button>
        </div>

        {showPrefs && (
          <div
            style={{
              marginTop: '12px',
              padding: '12px',
              borderRadius: '12px',
              background: '#F4FAFB',
              border: '1px solid #E2ECEF',
              display: 'grid',
              gap: '8px',
              fontSize: '0.78rem',
            }}
          >
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
              <span>
                <strong>Strictly Necessary Cookies</strong> — Auth, checkout security &amp; theme (Always Active)
              </span>
              <input type="checkbox" checked disabled />
            </label>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
              <span>
                <strong>Analytics &amp; Performance</strong> — Helps us improve page speed &amp; user experience
              </span>
              <input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} />
            </label>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
              <span>
                <strong>Partner &amp; Campaign Attribution</strong> — Tracks referral links &amp; promo offers
              </span>
              <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
            </label>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginTop: '12px' }}>
          <button
            type="button"
            onClick={() => setShowPrefs((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '7px 11px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              background: '#FFFFFF',
              color: '#334155',
              fontSize: '0.75rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Settings2 size={13} />
            {showPrefs ? 'Hide Preferences' : 'Manage Preferences'}
          </button>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => saveConsent({ analytics: false, marketing: false })}
              style={{
                padding: '8px 14px',
                borderRadius: '9px',
                border: '1px solid #CBD5E1',
                background: '#FFFFFF',
                color: '#0F172A',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Reject Non-Essential
            </button>
            {showPrefs ? (
              <button
                type="button"
                onClick={() => saveConsent({ analytics, marketing })}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '8px 16px',
                  borderRadius: '9px',
                  border: 'none',
                  background: '#0B5D6B',
                  color: '#FFFFFF',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                <ShieldCheck size={14} /> Save Preferences
              </button>
            ) : (
              <button
                type="button"
                onClick={() => saveConsent({ analytics: true, marketing: true })}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '8px 16px',
                  borderRadius: '9px',
                  border: 'none',
                  background: '#0B5D6B',
                  color: '#FFFFFF',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                <ShieldCheck size={14} /> Accept All Cookies
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
