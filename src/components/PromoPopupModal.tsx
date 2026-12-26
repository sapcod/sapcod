'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, X } from 'lucide-react';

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
  const [isClosing, setIsClosing] = useState(false);
  const [imgSrc, setImgSrc] = useState<string>('');
  const [imgHidden, setImgHidden] = useState(false);

  const dismiss = () => {
    setIsClosing(true);
    setTimeout(() => {
      setIsVisible(false);
      setIsClosing(false);
    }, 380);
  };

  useEffect(() => {
    let openTimer: ReturnType<typeof setTimeout> | null = null;
    let closeTimer: ReturnType<typeof setTimeout> | null = null;
    let loopTimer: ReturnType<typeof setInterval> | null = null;
    let isMounted = true;

    const fetchAndShowBanner = () => {
      fetch(`/api/popups?ts=${Date.now()}`, { cache: 'no-store' })
        .then((res) => res.json())
        .then((data) => {
          if (!isMounted || !data?.success || !data?.popup || !data.popup.isActive) return;
          setPopup(data.popup);
          setImgSrc(data.popup.bannerImage || '');
          setImgHidden(false);
          setIsClosing(false);
          setIsVisible(true);

          if (closeTimer) clearTimeout(closeTimer);
          // Smoothly auto-close after 5 seconds
          closeTimer = setTimeout(() => {
            if (isMounted) dismiss();
          }, 5000);
        })
        .catch(() => {});
    };

    const isPreview =
      typeof window !== 'undefined' &&
      (window.location.search.includes('preview_promo') || window.location.hash.includes('preview-promo'));

    // First appearance: 5 seconds after page load/refresh
    openTimer = setTimeout(() => {
      if (!isMounted) return;
      fetchAndShowBanner();

      // Repeat every 2 minutes (120,000 ms) continuously
      loopTimer = setInterval(() => {
        if (isMounted) fetchAndShowBanner();
      }, 120000);
    }, isPreview ? 300 : 5000);

    return () => {
      isMounted = false;
      if (openTimer) clearTimeout(openTimer);
      if (closeTimer) clearTimeout(closeTimer);
      if (loopTimer) clearInterval(loopTimer);
    };
  }, []);

  if (!isVisible || !popup) return null;

  const bullets = (popup.bulletList || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  const handleCta = () => {
    dismiss();
    if (popup.ctaLink === '#appointment' && onOpenAppointment) {
      onOpenAppointment();
    } else if (popup.ctaLink === '#quote' && onOpenQuote) {
      onOpenQuote();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={popup.title}
      onClick={dismiss}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(15, 23, 42, 0.48)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        opacity: isClosing ? 0 : 1,
        transition: 'opacity 0.38s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      <style>{`
        @keyframes promoPopIn {
          0% { opacity: 0; transform: translateY(22px) scale(0.94); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes promoBarShrink {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative',
          width: '80vw',
          maxWidth: '80vw',
          maxHeight: '80vh',
          display: 'flex',
          flexDirection: 'column',
          background: '#FFFFFF',
          border: '1.5px solid #45C4D6',
          borderRadius: '20px',
          overflow: 'hidden',
          boxShadow: '0 28px 64px -18px rgba(11, 93, 107, 0.35)',
          animation: isClosing ? 'none' : 'promoPopIn 0.45s cubic-bezier(0.16, 1, 0.3, 1)',
          opacity: isClosing ? 0 : 1,
          transform: isClosing ? 'translateY(16px) scale(0.95)' : 'translateY(0) scale(1)',
          transition: 'opacity 0.38s ease, transform 0.38s cubic-bezier(0.16, 1, 0.3, 1)',
          fontFamily: 'var(--font-sans, Inter, sans-serif)',
        }}
      >
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close promotional banner"
          style={{
            position: 'absolute',
            top: '12px',
            right: '12px',
            zIndex: 3,
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            border: '1px solid #E2ECEF',
            background: 'rgba(255, 255, 255, 0.94)',
            color: '#0F172A',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={16} />
        </button>

        <div style={{ overflowY: 'auto', flex: 1 }}>
        {imgSrc && !imgHidden && (
          <div style={{ width: '100%', background: '#F4FAFB', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <img
              src={imgSrc}
              alt={popup.title}
              onError={() => {
                if (imgSrc !== '/assets/promo-launch-offer.webp') {
                  setImgSrc('/assets/promo-launch-offer.webp');
                } else {
                  setImgHidden(true);
                }
              }}
              style={{ width: '100%', height: 'auto', maxHeight: '42vh', objectFit: 'cover', objectPosition: 'center', display: 'block' }}
            />
          </div>
        )}

        <div style={{ padding: '24px 26px 22px' }}>
          {popup.badgeText && (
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
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                marginBottom: '10px',
              }}
            >
              <CheckCircle2 size={12} /> {popup.badgeText}
            </span>
          )}

          <h3 style={{ margin: '0 0 8px', fontSize: '1.35rem', fontWeight: 800, color: '#0F172A', lineHeight: 1.2 }}>
            {popup.title}
          </h3>

          {popup.subtitle && (
            <p style={{ margin: '0 0 14px', fontSize: '0.9rem', color: '#475569', lineHeight: 1.55 }}>
              {popup.subtitle}
            </p>
          )}

          {bullets.length > 0 && (
            <ul style={{ margin: '0 0 18px', paddingLeft: '18px', fontSize: '0.84rem', color: '#0F172A', lineHeight: 1.7 }}>
              {bullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            {popup.ctaLink?.startsWith('#') ? (
              <button
                type="button"
                onClick={handleCta}
                style={{
                  padding: '11px 20px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#0B5D6B',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  cursor: 'pointer',
                }}
              >
                <span>{popup.ctaText || 'Get Started'}</span>
                <ArrowRight size={16} />
              </button>
            ) : (
              <Link
                href={popup.ctaLink || '/checkout'}
                onClick={dismiss}
                style={{
                  padding: '11px 20px',
                  borderRadius: '10px',
                  background: '#0B5D6B',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                }}
              >
                <span>{popup.ctaText || 'Explore Offer'}</span>
                <ArrowRight size={16} />
              </Link>
            )}

            <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>
              Auto-closes in 5s
            </span>
          </div>
        </div>
        </div>

        {/* 5-second auto-close progress bar */}
        <div style={{ height: '4px', width: '100%', background: '#E2ECEF' }}>
          <div
            style={{
              height: '100%',
              background: 'linear-gradient(90deg, #0B5D6B, #45C4D6)',
              animation: 'promoBarShrink 5s linear forwards',
            }}
          />
        </div>
      </div>
    </div>
  );
}
