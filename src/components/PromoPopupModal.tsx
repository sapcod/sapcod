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
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [aspectRatio, setAspectRatio] = useState<number | null>(null); // width / height

  useEffect(() => {
    // Sync current active theme (dark / light)
    const currentTheme = (document.documentElement.getAttribute('data-theme') as 'dark' | 'light') ||
      (localStorage.getItem('sapcod-theme') as 'dark' | 'light') ||
      'dark';
    setTheme(currentTheme);

    const handleThemeChange = (e: any) => {
      const newTheme = e.detail?.theme || (document.documentElement.getAttribute('data-theme') as 'dark' | 'light') || 'dark';
      setTheme(newTheme);
    };

    window.addEventListener('themeChange', handleThemeChange);
    const observer = new MutationObserver(() => {
      const docTheme = document.documentElement.getAttribute('data-theme') as 'dark' | 'light';
      if (docTheme) setTheme(docTheme);
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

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

          // Measure image aspect ratio dynamically
          if (data.popup.bannerImage) {
            const img = new Image();
            img.src = data.popup.bannerImage;
            img.onload = () => {
              if (img.naturalWidth && img.naturalHeight) {
                setAspectRatio(img.naturalWidth / img.naturalHeight);
              }
            };
          }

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
      window.removeEventListener('themeChange', handleThemeChange);
      observer.disconnect();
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
        window.dispatchEvent(new CustomEvent('sapcod:open-appointment'));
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

  const isDark = theme === 'dark';

  // Responsive modal dimensions based on image aspect ratio
  // If 16:9 or wider (ratio >= 1.7), modal accommodates wider presentation up to 720px
  // If square/tall (ratio < 1.3), modal stays compact around 540px
  const modalWidth = aspectRatio && aspectRatio >= 1.6 ? '720px' : aspectRatio && aspectRatio <= 1.2 ? '540px' : '640px';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 999999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        animation: 'sapcodFadeIn 0.25s ease-out forwards',
      }}
    >
      {/* Backdrop */}
      <div
        onClick={handleDismiss}
        style={{
          position: 'absolute',
          inset: 0,
          background: isDark ? 'rgba(4, 9, 20, 0.85)' : 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          cursor: 'pointer',
        }}
      />

      {/* Modal Dialog Card (Theme & Ratio Adaptive) */}
      <div
        style={{
          position: 'relative',
          width: modalWidth,
          maxWidth: '100%',
          maxHeight: '90vh',
          background: isDark
            ? 'linear-gradient(180deg, #0e172a 0%, #070d1a 100%)'
            : 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
          color: isDark ? '#f8fafc' : '#0f172a',
          borderRadius: '22px',
          border: isDark ? '1px solid rgba(0, 102, 255, 0.3)' : '1px solid rgba(0, 102, 255, 0.2)',
          boxShadow: isDark
            ? '0 30px 90px rgba(0, 0, 0, 0.85), 0 0 50px rgba(0, 102, 255, 0.2)'
            : '0 25px 70px rgba(0, 0, 0, 0.25), 0 0 35px rgba(0, 102, 255, 0.12)',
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
            zIndex: 30,
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            background: isDark ? 'rgba(15, 23, 42, 0.8)' : 'rgba(255, 255, 255, 0.9)',
            backdropFilter: 'blur(8px)',
            border: isDark ? '1px solid rgba(255, 255, 255, 0.15)' : '1px solid rgba(0, 0, 0, 0.1)',
            color: isDark ? '#e2e8f0' : '#475569',
            fontSize: '1.25rem',
            lineHeight: 1,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.2s ease',
            boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)';
            e.currentTarget.style.borderColor = '#ef4444';
            e.currentTarget.style.color = '#ef4444';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = isDark ? 'rgba(15, 23, 42, 0.8)' : 'rgba(255, 255, 255, 0.9)';
            e.currentTarget.style.borderColor = isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.1)';
            e.currentTarget.style.color = isDark ? '#e2e8f0' : '#475569';
          }}
        >
          &times;
        </button>

        {/* Adaptive Banner Image Container */}
        {formattedImage ? (
          <div
            style={{
              position: 'relative',
              width: '100%',
              // Dynamically adjust aspect ratio to fit 16:9, 4:3, etc., while preventing screen overflow
              aspectRatio: aspectRatio ? `${aspectRatio}` : '16 / 9',
              maxHeight: '40vh',
              minHeight: '160px',
              overflow: 'hidden',
              background: isDark ? '#020617' : '#e2e8f0',
            }}
          >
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
            {/* Gradient overlay for seamless transition to body */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: isDark
                  ? 'linear-gradient(180deg, rgba(14, 23, 42, 0.05) 0%, rgba(14, 23, 42, 0.95) 100%)'
                  : 'linear-gradient(180deg, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.92) 100%)',
              }}
            />
            {/* Badge overlay on top of banner */}
            <div style={{ position: 'absolute', bottom: '14px', left: '22px', zIndex: 10 }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: isDark ? 'rgba(0, 102, 255, 0.25)' : 'rgba(0, 102, 255, 0.12)',
                  border: '1px solid #0066ff',
                  backdropFilter: 'blur(8px)',
                  color: isDark ? '#38bdf8' : '#0066ff',
                  padding: '4px 12px',
                  borderRadius: '20px',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                }}
              >
                <i className="fas fa-sparkles" style={{ fontSize: '0.68rem', color: '#0066ff' }}></i>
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
                background: isDark ? 'rgba(0, 102, 255, 0.15)' : 'rgba(0, 102, 255, 0.08)',
                border: '1px solid rgba(0, 102, 255, 0.35)',
                color: isDark ? '#38bdf8' : '#0066ff',
                padding: '4px 12px',
                borderRadius: '20px',
                fontSize: '0.72rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '1px',
              }}
            >
              <i className="fas fa-bolt" style={{ fontSize: '0.7rem', color: '#0066ff' }}></i>
              {popup.badgeText || 'SPECIAL ANNOUNCEMENT'}
            </span>
          </div>
        )}

        {/* Content Body */}
        <div style={{ padding: '22px 26px 26px' }}>
          <h3
            style={{
              fontSize: '1.4rem',
              fontWeight: 800,
              color: isDark ? '#ffffff' : '#0f172a',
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
                color: isDark ? '#94a3b8' : '#64748b',
                lineHeight: 1.5,
                margin: '0 0 18px',
              }}
            >
              {popup.subtitle}
            </p>
          )}

          {/* Key Bullets List */}
          {bullets.length > 0 && (
            <div
              style={{
                background: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f1f5f9',
                border: isDark ? '1px solid rgba(255, 255, 255, 0.07)' : '1px solid #e2e8f0',
                borderRadius: '14px',
                padding: '16px 18px',
                marginBottom: '20px',
              }}
            >
              <div
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '1.4px',
                  color: isDark ? '#64748b' : '#64748b',
                  marginBottom: '10px',
                }}
              >
                Key Highlights:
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
                      color: isDark ? '#e2e8f0' : '#334155',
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
            <span>{popup.ctaText || 'Get Started Now'}</span>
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
              color: isDark ? '#64748b' : '#94a3b8',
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
