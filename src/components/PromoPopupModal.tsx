'use client';

import React, { useState, useEffect } from 'react';

interface PromoPopupModalProps {
  onOpenAppointment?: () => void;
  onOpenQuote?: () => void;
}

interface PopupData {
  id: string;
  title: string;
  subtitle?: string;
  badgeText?: string;
  bulletList?: string;
  ctaText: string;
  ctaLink: string;
  bannerImage?: string;
}

export default function PromoPopupModal({ onOpenAppointment, onOpenQuote }: PromoPopupModalProps) {
  const [popup, setPopup] = useState<PopupData | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Check if user previously dismissed today
    const dismissedAt = localStorage.getItem('sapcod_promo_dismissed');
    if (dismissedAt) {
      const diff = Date.now() - parseInt(dismissedAt, 10);
      if (diff < 24 * 60 * 60 * 1000) {
        return; // Suppressed for 24 hours
      }
    }

    // Fetch active popup from API
    fetch('/api/popups')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.popup) {
          setPopup(data.popup);
          // Show popup after 3.5s delay for pleasant UX
          const timer = setTimeout(() => setIsVisible(true), 3500);
          return () => clearTimeout(timer);
        }
      })
      .catch(() => {
        // Silent fail
      });
  }, []);

  if (!popup || !isVisible) return null;

  const handleDismiss = () => {
    setIsVisible(false);
    localStorage.setItem('sapcod_promo_dismissed', Date.now().toString());
  };

  const handleCtaClick = () => {
    handleDismiss();
    if (popup.ctaLink.includes('appointment')) {
      if (onOpenAppointment) onOpenAppointment();
    } else {
      if (onOpenQuote) onOpenQuote();
      else {
        const el = document.getElementById('quote');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  let bullets: string[] = [];
  if (popup.bulletList) {
    try {
      bullets = JSON.parse(popup.bulletList);
    } catch {
      bullets = popup.bulletList.split('\n').filter(Boolean);
    }
  }

  return (
    <div
      id="sapcodDiwaliPopup"
      className="dp-show"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 999998,
        display: 'grid',
        placeItems: 'center',
        padding: '18px',
        opacity: 1,
        visibility: 'visible',
      }}
    >
      <div className="dp-backdrop" onClick={handleDismiss}></div>
      <div className="dp-dialog">
        <button
          type="button"
          className="dp-close"
          onClick={handleDismiss}
          aria-label="Close Announcement"
        >
          &times;
        </button>

        <div className="dp-layout">
          {/* Visual Side */}
          <div
            style={{
              background: 'linear-gradient(135deg, #07111f, #0c1a30)',
              padding: '32px 24px',
              borderRight: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-block',
                  background: 'rgba(0, 102, 255, 0.15)',
                  border: '1px solid #0066ff',
                  color: '#38bdf8',
                  padding: '4px 12px',
                  borderRadius: '20px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  marginBottom: '16px',
                  letterSpacing: '1px',
                }}
              >
                {popup.badgeText || 'Exclusive Enterprise Update'}
              </div>

              {popup.bannerImage && (
                <div
                  style={{
                    marginBottom: '16px',
                    borderRadius: '10px',
                    overflow: 'hidden',
                    border: '1px solid rgba(255,255,255,0.12)',
                    boxShadow: '0 8px 20px rgba(0,0,0,0.4)',
                    maxHeight: '160px',
                  }}
                >
                  <img
                    src={popup.bannerImage}
                    alt={popup.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </div>
              )}

              <h3 style={{ fontSize: '1.45rem', color: '#fff', margin: '0 0 10px', lineHeight: 1.3 }}>
                {popup.title}
              </h3>

              {popup.subtitle && (
                <p style={{ color: '#94a3b8', fontSize: '0.88rem', margin: 0, lineHeight: 1.5 }}>
                  {popup.subtitle}
                </p>
              )}
            </div>

            <div
              style={{
                marginTop: '24px',
                padding: '12px',
                background: 'rgba(255,255,255,0.03)',
                borderRadius: '12px',
                border: '1px solid rgba(255,255,255,0.06)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: '#339966', fontSize: '1.1rem' }}>🛡️</span>
                <span style={{ fontSize: '0.78rem', color: '#cbd5e1', fontWeight: 600 }}>
                  ISO 27001 Certified • 99.9% SLA Guaranteed
                </span>
              </div>
            </div>
          </div>

          {/* Details & CTA Side */}
          <div style={{ padding: '32px 28px', background: '#ffffff', color: '#07111f' }}>
            <h4
              style={{
                fontSize: '0.85rem',
                textTransform: 'uppercase',
                letterSpacing: '1.5px',
                color: '#64748b',
                margin: '0 0 16px',
                fontWeight: 700,
              }}
            >
              What&apos;s Included In This Release:
            </h4>

            {bullets.length > 0 ? (
              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24px', display: 'grid', gap: '12px' }}>
                {bullets.map((item, idx) => (
                  <li
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '10px',
                      fontSize: '0.9rem',
                      lineHeight: 1.4,
                      color: '#1e293b',
                    }}
                  >
                    <i
                      className="fas fa-check-circle"
                      style={{ color: '#0066ff', marginTop: '3px', flexShrink: 0 }}
                    ></i>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ fontSize: '0.9rem', color: '#475569', marginBottom: '24px' }}>
                Take your business to the next tier with custom algorithmic software, autonomous AI
                agents, and enterprise web solutions engineered by SapCod.
              </p>
            )}

            <button
              type="button"
              onClick={handleCtaClick}
              style={{
                width: '100%',
                background: 'linear-gradient(135deg, #0066ff, #0052cc)',
                color: '#ffffff',
                border: 'none',
                padding: '14px',
                borderRadius: '12px',
                fontWeight: 700,
                fontSize: '0.95rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 8px 24px rgba(0, 102, 255, 0.35)',
                transition: 'all 0.2s ease',
              }}
            >
              <span>{popup.ctaText || 'Get Started Now'}</span>
              <i className="fas fa-arrow-right"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
