'use client';

import React, { useEffect, useState } from 'react';
import { DEFAULT_PRESS_LOGOS_CONFIG, PressLogoItem } from '@/lib/press-logos-data';

export function PressWordmark({ item }: { item: PressLogoItem }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (item.logoUrl && !imgFailed) {
    return (
      <img
        src={item.logoUrl}
        alt={item.name}
        onError={() => setImgFailed(true)}
        style={{
          height: '32px',
          maxWidth: '175px',
          width: 'auto',
          objectFit: 'contain',
          display: 'block',
        }}
      />
    );
  }

  const key =
    item.presetKey ||
    (item.name.toLowerCase().includes('forbes')
      ? 'forbes'
      : item.name.toLowerCase().includes('yourstory') || item.name.toLowerCase().includes('your story')
      ? 'yourstory'
      : item.name.toLowerCase().includes('combinator')
      ? 'ycombinator'
      : item.name.toLowerCase().includes('times of india')
      ? 'toi'
      : item.name.toLowerCase().includes('economic')
      ? 'economictimes'
      : item.name.toLowerCase().includes('techcrunch')
      ? 'techcrunch'
      : 'custom');

  if (key === 'forbes') {
    return (
      <svg height="30" viewBox="0 0 130 34" fill="currentColor" aria-label="Forbes">
        <text
          x="65"
          y="26"
          textAnchor="middle"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontWeight="800"
          fontSize="28"
          letterSpacing="-0.5"
        >
          Forbes
        </text>
      </svg>
    );
  }

  if (key === 'yourstory') {
    return (
      <svg height="36" viewBox="0 0 190 44" fill="currentColor" aria-label="YourStory">
        <text x="6" y="20" fontFamily="Inter, Arial, sans-serif" fontWeight="900" fontSize="15" letterSpacing="0.5">
          YOUR
        </text>
        <text x="6" y="36" fontFamily="Inter, Arial, sans-serif" fontWeight="900" fontSize="15" letterSpacing="0.5">
          STORY
        </text>
        <line x1="66" y1="6" x2="66" y2="38" stroke="currentColor" strokeWidth="1.6" opacity="0.7" />
        <text x="74" y="15" fontFamily="Inter, Arial, sans-serif" fontWeight="600" fontSize="9.5" letterSpacing="0.8">
          INSPIRE
        </text>
        <text x="74" y="26" fontFamily="Inter, Arial, sans-serif" fontWeight="600" fontSize="9.5" letterSpacing="0.8">
          INNOVATE
        </text>
        <text x="74" y="37" fontFamily="Inter, Arial, sans-serif" fontWeight="600" fontSize="9.5" letterSpacing="0.8">
          IGNITE
        </text>
      </svg>
    );
  }

  if (key === 'ycombinator') {
    return (
      <svg height="30" viewBox="0 0 175 34" fill="currentColor" aria-label="Y Combinator">
        <rect x="4" y="4" width="26" height="26" rx="2" fill="currentColor" opacity="0.88" />
        <text
          x="17"
          y="23"
          textAnchor="middle"
          fontFamily="Inter, Arial, sans-serif"
          fontWeight="800"
          fontSize="16"
          fill="var(--bg-secondary, #FFFFFF)"
        >
          Y
        </text>
        <text x="38" y="23" fontFamily="Inter, Arial, sans-serif" fontWeight="600" fontSize="18" letterSpacing="-0.2">
          Combinator
        </text>
      </svg>
    );
  }

  if (key === 'toi') {
    return (
      <svg height="38" viewBox="0 0 190 44" fill="currentColor" aria-label="The Times of India">
        <path
          d="M66 18 C72 8, 84 8, 90 14 L95 10 L100 14 C106 8, 118 8, 124 18 L120 26 L70 26 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <circle cx="95" cy="18" r="5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <text
          x="95"
          y="39"
          textAnchor="middle"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontWeight="800"
          fontSize="12.5"
          letterSpacing="0.8"
        >
          THE TIMES OF INDIA
        </text>
      </svg>
    );
  }

  if (key === 'economictimes') {
    return (
      <svg height="32" viewBox="0 0 210 36" fill="currentColor" aria-label="The Economic Times">
        <text
          x="105"
          y="24"
          textAnchor="middle"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontWeight="800"
          fontSize="17"
          letterSpacing="0.3"
        >
          The Economic Times
        </text>
      </svg>
    );
  }

  return (
    <span
      style={{
        fontFamily: "Georgia, 'Times New Roman', serif",
        fontWeight: 800,
        fontSize: '1.18rem',
        letterSpacing: '0.02em',
        whiteSpace: 'nowrap',
      }}
    >
      {item.name}
    </span>
  );
}

export default function FooterLogosStrip() {
  const [enabled, setEnabled] = useState<boolean>(true);
  const [logos, setLogos] = useState<PressLogoItem[]>(DEFAULT_PRESS_LOGOS_CONFIG.logos);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/press-logos')
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.success) {
          setEnabled(Boolean(data.enabled));
          if (Array.isArray(data.logos)) {
            setLogos(data.logos);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loaded && (!enabled || logos.length === 0)) return null;
  if (!enabled || logos.length === 0) return null;

  const track = [...logos, ...logos, ...logos];

  return (
    <section
      aria-label="Featured Logos"
      style={{
        width: '100%',
        padding: '24px 0',
        background: 'var(--bg-secondary, #F8FAFC)',
        borderTop: '1px solid var(--border-color, #E2ECEF)',
      }}
    >
      <style>{`
        @keyframes footerLogosLeftToRight {
          0% { transform: translateX(-33.3333%); }
          100% { transform: translateX(0%); }
        }
        .footer-press-viewport {
          max-width: 1200px;
          margin: 0 auto;
          overflow: hidden;
          mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent);
          -webkit-mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent);
        }
        .footer-press-track {
          display: flex;
          align-items: center;
          width: max-content;
          gap: 56px;
          animation: footerLogosLeftToRight 28s linear infinite;
        }
        .footer-press-viewport:hover .footer-press-track {
          animation-play-state: paused;
        }
        .footer-press-item {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          color: var(--text-primary, #1E293B);
          opacity: 0.78;
          filter: grayscale(100%);
          transition: opacity 0.25s ease, filter 0.25s ease, transform 0.25s ease;
        }
        .footer-press-item:hover {
          opacity: 1;
          filter: grayscale(0%);
          transform: scale(1.06);
        }
      `}</style>

      <div className="footer-press-viewport">
        <div className="footer-press-track">
          {track.map((logo, idx) => (
            <div
              key={`${logo.id}-${idx}`}
              className="footer-press-item"
              title={logo.name}
              aria-hidden={idx >= logos.length ? true : undefined}
            >
              <PressWordmark item={logo} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
