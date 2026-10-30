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
  isActive: boolean;
}

export default function PromoPopupModal({ onOpenAppointment, onOpenQuote }: PromoPopupModalProps) {
  const [popup, setPopup] = useState<PopupData | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Check if preview mode is requested via URL (?preview_promo=true or #preview-promo)
    const isPreview =
      typeof window !== 'undefined' &&
      (window.location.search.includes('preview_promo') || window.location.hash.includes('preview-promo'));

    // Check if user previously dismissed today
    if (!isPreview) {
      const dismissedAt = localStorage.getItem('sapcod_promo_dismissed');
      if (dismissedAt) {
        const diff = Date.now() - parseInt(dismissedAt, 10);
        if (diff < 24 * 60 * 60 * 1000) {
          return; // Suppressed for 24 hours
        }
      }
    }

    let timer: NodeJS.Timeout | null = null;
    let isMounted = true;

    // Fetch active popup from API
    fetch('/api/popups')
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted) return;
        if (data.success && data.popup && data.popup.isActive) {
          setPopup(data.popup);
          // Show popup after delay for natural visitor UX (immediate in preview mode)
          const delay = isPreview ? 200 : 2500;
          timer = setTimeout(() => {
            if (isMounted) setIsVisible(true);
          }, delay);
        }
      })
      .catch(() => {
        // Silent fail
      });

    return () => {
      isMounted = false;
      if (timer) clearTimeout(timer);
    };
  }, []);

  // Listen for Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isVisible) {
        handleDismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVisible]);

  if (!popup || !isVisible) return null;

  const handleDismiss = () => {
    setIsVisible(false);
    localStorage.setItem('sapcod_promo_dismissed', Date.now().toString());
  };

  const handleCtaClick = () => {
    handleDismiss();
    const link = popup.ctaLink?.toLowerCase() || '';
    if (link.includes('appointment') || link.includes('call')) {
      if (onOpenAppointment) onOpenAppointment();
      else {
        const el = document.getElementById('appointment-modal');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }
    } else if (link.includes('quote') || link.includes('#quote')) {
      if (onOpenQuote) onOpenQuote();
      else {
        const el = document.getElementById('quote');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }
    } else if (popup.ctaLink && popup.ctaLink.startsWith('http')) {
      window.open(popup.ctaLink, '_blank', 'noopener,noreferrer');
    } else if (popup.ctaLink && popup.ctaLink.startsWith('/')) {
      window.location.href = popup.ctaLink;
    } else {
      if (onOpenQuote) onOpenQuote();
    }
  };

  // Parse bullets
  let bullets: string[] = [];
  if (popup.bulletList) {
    try {
      bullets = JSON.parse(popup.bulletList);
    } catch {
      bullets = popup.bulletList
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }

  // Format image URL cleanly
  const formattedImage = popup.bannerImage
    ? popup.bannerImage.startsWith('http') ||
      popup.bannerImage.startsWith('data:') ||
      popup.bannerImage.startsWith('/')
      ? popup.bannerImage
      : '/' + popup.bannerImage
    : null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 999999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        animation: 'sapcodFadeIn 0.25s ease-out forwards',
      }}
    >
      {/* Backdrop */}
      <div
        onClick={handleDismiss}
        style={{
          position: 'absolute',
          inset: 0,
          background: 'rgba(5, 10, 22, 0.82)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          cursor: 'pointer',
        }}
      />

      {/* Modal Dialog Card */}
      <div
        style={{
          position: 'relative',
          width: '640px',
          maxWidth: '100%',
          maxHeight: '92vh',
          background: 'linear-gradient(180deg, #0d1527 0%, #080d19 100%)',
          borderRadius: '22px',
          border: '1px solid rgba(0, 102, 255, 0.25)',
          boxShadow: '0 30px 90px rgba(0, 0, 0, 0.8), 0 0 45px rgba(0, 102, 255, 0.18)',
          overflowY: 'auto',
          overflowX: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 10,
          animation: 'sapcodScaleUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        }}
      >
        {/* Floating Close Button */}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Close Announcement"
          style={{
            position: 'absolute',
            top: '14px',
            right: '14px',
            zIndex: 20,
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            background: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(6px)',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            color: '#cbd5e1',
            fontSize: '1.25rem',
            lineHeight: 1,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)';
            e.currentTarget.style.borderColor = '#ef4444';
            e.currentTarget.style.color = '#ffffff';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(15, 23, 42, 0.75)';
            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.15)';
            e.currentTarget.style.color = '#cbd5e1';
          }}
        >
          &times;
        </button>

        {/* Top Banner Image or Visual Header */}
        {formattedImage ? (
          <div style={{ position: 'relative', width: '100%', height: '170px', overflow: 'hidden' }}>
            <img
              src={formattedImage}
              alt={popup.title}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(180deg, rgba(13, 21, 39, 0.1) 0%, rgba(13, 21, 39, 0.95) 100%)',
              }}
            />
            {/* Badge overlay on top of banner */}
            <div style={{ position: 'absolute', bottom: '16px', left: '24px' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'rgba(0, 102, 255, 0.2)',
                  border: '1px solid #0066ff',
                  backdropFilter: 'blur(8px)',
                  color: '#38bdf8',
                  padding: '4px 12px',
                  borderRadius: '20px',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                }}
              >
                <i className="fas fa-sparkles" style={{ fontSize: '0.68rem', color: '#38bdf8' }}></i>
                {popup.badgeText || 'SPECIAL OFFER'}
              </span>
            </div>
          </div>
        ) : (
          <div
            style={{
              padding: '24px 28px 0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(0, 102, 255, 0.15)',
                border: '1px solid rgba(0, 102, 255, 0.35)',
                color: '#38bdf8',
                padding: '4px 12px',
                borderRadius: '20px',
                fontSize: '0.72rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '1px',
              }}
            >
              <i className="fas fa-bolt" style={{ fontSize: '0.7rem', color: '#0066ff' }}></i>
              {popup.badgeText || 'SPECIAL CAMPAIGN'}
            </span>
          </div>
        )}

        {/* Content Body */}
        <div style={{ padding: '24px 28px 28px' }}>
          <h3
            style={{
              fontSize: '1.45rem',
              fontWeight: 800,
              color: '#ffffff',
              lineHeight: 1.3,
              margin: '0 0 8px',
              letterSpacing: '-0.3px',
            }}
          >
            {popup.title}
          </h3>

          {popup.subtitle && (
            <p
              style={{
                fontSize: '0.92rem',
                color: '#94a3b8',
                lineHeight: 1.5,
                margin: '0 0 20px',
              }}
            >
              {popup.subtitle}
            </p>
          )}

          {/* Key Bullets List */}
          {bullets.length > 0 && (
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.07)',
                borderRadius: '14px',
                padding: '16px 18px',
                marginBottom: '22px',
              }}
            >
              <div
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '1.4px',
                  color: '#64748b',
                  marginBottom: '10px',
                }}
              >
                Key Highlights &amp; Inclusions:
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '9px' }}>
                {bullets.map((bullet, idx) => (
                  <li
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '9px',
                      fontSize: '0.86rem',
                      color: '#e2e8f0',
                      lineHeight: 1.4,
                    }}
                  >
                    <i
                      className="fas fa-circle-check"
                      style={{ color: '#0066ff', marginTop: '3px', fontSize: '0.85rem', flexShrink: 0 }}
                    ></i>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Primary Action Button */}
          <button
            type="button"
            onClick={handleCtaClick}
            style={{
              width: '100%',
              padding: '14px 20px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #0066ff 0%, #0052cc 100%)',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '0.98rem',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '9px',
              boxShadow: '0 8px 28px rgba(0, 102, 255, 0.4)',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 12px 35px rgba(0, 102, 255, 0.55)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 8px 28px rgba(0, 102, 255, 0.4)';
            }}
          >
            <span>{popup.ctaText || 'Claim Offer Now'}</span>
            <i className="fas fa-arrow-right"></i>
          </button>

          {/* Trust Guarantee Strip */}
          <div
            style={{
              marginTop: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              flexWrap: 'wrap',
              fontSize: '0.74rem',
              color: '#64748b',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <i className="fas fa-shield-halved" style={{ color: '#10b981' }}></i> 99.9% Production SLA
            </span>
            <span>•</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <i className="fas fa-lock" style={{ color: '#0066ff' }}></i> Strict Enterprise NDA
            </span>
            <span>•</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <i className="fas fa-bolt" style={{ color: '#f59e0b' }}></i> Zero Obligation
            </span>
          </div>
        </div>
      </div>

      {/* Scoped CSS animations */}
      <style jsx global>{`
        @keyframes sapcodFadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        @keyframes sapcodScaleUp {
          from {
            opacity: 0;
            transform: scale(0.92) translateY(16px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
      `}</style>
    </div>
  );
}
