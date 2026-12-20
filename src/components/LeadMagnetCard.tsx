'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowRight, Calendar, CheckCircle2, Download, FileText, Loader2 } from 'lucide-react';
import { getLeadMagnetForPath, LeadMagnetConfig } from '@/config/conversion';
import { useBookingModal } from '@/components/BookingModal';

export default function LeadMagnetCard({
  config: propConfig,
  compact = false,
  onSubmitted,
}: {
  config?: LeadMagnetConfig;
  compact?: boolean;
  onSubmitted?: () => void;
}) {
  const pathname = usePathname();
  const { openBookingModal } = useBookingModal();
  const config = propConfig || getLeadMagnetForPath(pathname);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('+91 ');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successUrl, setSuccessUrl] = useState('');

  if (!config) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const digits = whatsapp.replace(/\D/g, '');
    const local10 = digits.length > 10 ? digits.slice(-10) : digits;

    if (cleanName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid work email address.');
      return;
    }
    if (local10.length !== 10) {
      setError('Please enter a valid 10-digit WhatsApp number.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/lead-magnet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          whatsapp: whatsapp.trim(),
          leadMagnetId: config.id,
          pageUrl: typeof window !== 'undefined' ? window.location.href : pathname || '/',
          submittedAt: new Date().toISOString(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setError(data.error || 'Could not process your request. Please try again.');
        setSubmitting(false);
        return;
      }

      try {
        sessionStorage.setItem('sapcod_lead_magnet_submitted', 'true');
      } catch {
        // ignore
      }
      setSuccessUrl(data.downloadUrl || config.downloadUrl);
      if (onSubmitted) onSubmitted();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label={config.headline}
      style={{
        maxWidth: compact ? '100%' : '1160px',
        margin: compact ? '0' : '0 auto',
        padding: compact ? '0' : '28px 20px',
      }}
    >
      <div
        style={{
          borderRadius: '20px',
          background: 'linear-gradient(135deg, #F4FAFB 0%, #FFFFFF 100%)',
          border: '1.5px solid #C5ECF2',
          padding: compact ? '18px' : '30px 28px',
          boxShadow: '0 20px 44px -22px rgba(11, 93, 107, 0.2)',
          display: 'grid',
          gridTemplateColumns: compact ? '1fr' : 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: compact ? '14px' : '28px',
          alignItems: 'center',
          color: '#0F172A',
        }}
      >
        {/* Left: Checklist Preview & Highlights */}
        <div>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 11px',
              borderRadius: '999px',
              background: '#E6F7FA',
              color: '#0B5D6B',
              fontSize: '0.7rem',
              fontWeight: 800,
              letterSpacing: '0.05em',
              marginBottom: '10px',
            }}
          >
            <FileText size={12} /> {config.badge}
          </span>

          <h2
            style={{
              margin: '0 0 8px',
              fontSize: compact ? '1.12rem' : 'clamp(1.35rem, 2.5vw, 1.75rem)',
              fontWeight: 900,
              color: '#0F172A',
              lineHeight: 1.2,
            }}
          >
            {config.headline}
          </h2>

          <p style={{ margin: '0 0 14px', fontSize: compact ? '0.8rem' : '0.9rem', color: '#475569', lineHeight: 1.55 }}>
            {config.subtext}
          </p>

          {!compact && (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '8px' }}>
              {config.highlights.map((pt, i) => (
                <li
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    color: '#0F172A',
                  }}
                >
                  <CheckCircle2 size={16} color="#059669" style={{ flexShrink: 0 }} />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Right: 3-Field Lead Capture Form OR Instant PDF Success State */}
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: '16px',
            border: '1px solid #D5E9EE',
            padding: compact ? '14px' : '22px',
            boxShadow: '0 10px 26px -14px rgba(11, 93, 107, 0.14)',
          }}
        >
          {successUrl ? (
            <div style={{ textAlign: 'center', display: 'grid', gap: '12px' }}>
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  background: '#ECFDF5',
                  color: '#059669',
                  display: 'grid',
                  placeItems: 'center',
                  margin: '0 auto',
                }}
              >
                <CheckCircle2 size={24} />
              </div>
              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: '1.08rem', fontWeight: 800, color: '#0F172A' }}>
                  Your Free PDF Blueprint is Ready!
                </h3>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#475569' }}>
                  Click below to download immediately.
                </p>
              </div>

              <a
                href={successUrl}
                download={config.downloadFilename}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '12px 18px',
                  borderRadius: '10px',
                  background: '#059669',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '0.88rem',
                  textDecoration: 'none',
                }}
              >
                <Download size={16} /> Download PDF Now
              </a>

              <button
                type="button"
                onClick={openBookingModal}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '7px',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1px solid #0B5D6B',
                  background: '#F4FAFB',
                  color: '#0B5D6B',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                }}
              >
                <Calendar size={14} /> Want us to set this up for you? Book a 15-Min Call
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '10px' }}>
              {error && (
                <div
                  style={{
                    padding: '8px 10px',
                    borderRadius: '8px',
                    background: '#FFF1F2',
                    border: '1px solid #FECDD3',
                    color: '#E11D48',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                  }}
                >
                  {error}
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, marginBottom: '3px', color: '#0F172A' }}>
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  style={{
                    width: '100%',
                    padding: '9px 11px',
                    borderRadius: '9px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.84rem',
                    color: '#0F172A',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, marginBottom: '3px', color: '#0F172A' }}>
                  Work Email *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  style={{
                    width: '100%',
                    padding: '9px 11px',
                    borderRadius: '9px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.84rem',
                    color: '#0F172A',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, marginBottom: '3px', color: '#0F172A' }}>
                  WhatsApp Number *
                </label>
                <input
                  type="tel"
                  required
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="+91 78380 20709"
                  style={{
                    width: '100%',
                    padding: '9px 11px',
                    borderRadius: '9px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.84rem',
                    color: '#0F172A',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                style={{
                  marginTop: '4px',
                  padding: '11px 16px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#0B5D6B',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '0.86rem',
                  cursor: submitting ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '7px',
                }}
              >
                {submitting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" /> Unlocking PDF...
                  </>
                ) : (
                  <>
                    {config.ctaText} <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
