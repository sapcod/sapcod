'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import { getWhatsAppLink } from '@/config/conversion';

export default function FloatingWhatsApp() {
  const pathname = usePathname();
  const [hovered, setHovered] = useState(false);

  if (
    pathname?.startsWith('/portal') ||
    pathname?.startsWith('/admin') ||
    pathname?.startsWith('/partner/dashboard') ||
    pathname?.startsWith('/embed')
  ) {
    return null;
  }

  const href = getWhatsAppLink(pathname);

  let contextLabel = 'Chat on WhatsApp • Instant Reply';
  if (pathname?.startsWith('/sebi-ra-ia-automation')) {
    contextLabel = 'SEBI RA/IA Demo • Instant Reply';
  } else if (pathname?.startsWith('/services/workflow-automation')) {
    contextLabel = 'n8n Automation • Instant Reply';
  } else if (pathname?.startsWith('/services/auto-trading-strategy')) {
    contextLabel = 'Algo Strategy NDA • Instant Reply';
  } else if (pathname?.startsWith('/services/ai-integration-agents')) {
    contextLabel = 'AI Voice & Agents • Instant Reply';
  } else if (pathname?.startsWith('/services/web-saas-development')) {
    contextLabel = '30-Day SaaS MVP • Instant Reply';
  } else if (pathname?.startsWith('/services/custom-core-software')) {
    contextLabel = 'Custom ERP/CRM • Instant Reply';
  } else if (pathname?.startsWith('/services/digital-marketing-branding')) {
    contextLabel = 'Free Growth Audit • Instant Reply';
  }

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex items-center gap-3"
      style={{ position: 'fixed', bottom: '20px', right: '20px', zIndex: 950 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <style>{`
        @keyframes waPulseRing {
          0% { transform: scale(0.95); opacity: 0.7; }
          70% { transform: scale(1.28); opacity: 0; }
          100% { transform: scale(1.28); opacity: 0; }
        }
        .wa-tooltip-desktop {
          display: none;
        }
        @media (min-width: 768px) {
          .wa-tooltip-desktop {
            display: inline-flex;
          }
        }
        @media (max-width: 640px) {
          .wa-fab-btn {
            width: 48px !important;
            height: 48px !important;
          }
        }
      `}</style>

      {/* Desktop Hover Tooltip */}
      <div
        className="wa-tooltip-desktop"
        style={{
          alignItems: 'center',
          gap: '8px',
          padding: '8px 13px',
          borderRadius: '10px',
          background: '#0F172A',
          color: '#FFFFFF',
          fontSize: '0.78rem',
          fontWeight: 700,
          boxShadow: '0 12px 28px -8px rgba(15, 23, 42, 0.35)',
          whiteSpace: 'nowrap',
          opacity: hovered ? 1 : 0,
          transform: hovered ? 'translateX(0)' : 'translateX(8px)',
          pointerEvents: 'none',
          transition: 'opacity 0.2s ease, transform 0.2s ease',
        }}
      >
        <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#25D366' }} />
        <span>{contextLabel}</span>
      </div>

      {/* Official WhatsApp Floating Action Button */}
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={contextLabel}
        className="wa-fab-btn"
        style={{
          position: 'relative',
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          background: '#25D366',
          color: '#FFFFFF',
          display: 'grid',
          placeItems: 'center',
          boxShadow: '0 14px 32px -6px rgba(37, 211, 102, 0.55)',
          textDecoration: 'none',
          transition: 'transform 0.2s ease',
          transform: hovered ? 'scale(1.06)' : 'scale(1)',
        }}
      >
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            border: '2px solid #25D366',
            animation: 'waPulseRing 2.2s cubic-bezier(0.24, 0, 0.38, 1) infinite',
            pointerEvents: 'none',
          }}
        />
        {/* Online Dot */}
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: '3px',
            right: '3px',
            width: '12px',
            height: '12px',
            borderRadius: '50%',
            background: '#10B981',
            border: '2px solid #FFFFFF',
          }}
        />
        {/* Clean WhatsApp SVG Icon */}
        <svg width="28" height="28" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
          <path d="M16.004 3.2C8.94 3.2 3.2 8.94 3.2 16.004c0 2.26.592 4.466 1.716 6.412L3.09 29.08l6.82-1.788a12.74 12.74 0 0 0 6.094 1.552h.006c7.06 0 12.8-5.74 12.8-12.8 0-3.42-1.33-6.634-3.748-9.054A12.716 12.716 0 0 0 16.004 3.2Zm7.46 18.21c-.314.884-1.832 1.69-2.534 1.796-.646.096-1.464.136-2.362-.15-.546-.174-1.246-.404-2.144-.792-3.77-1.628-6.232-5.432-6.42-5.682-.188-.25-1.532-2.038-1.532-3.888 0-1.85.97-2.76 1.314-3.136.344-.376.752-.47 1.002-.47.25 0 .502.002.72.012.232.012.542-.088.848.646.314.752 1.066 2.602 1.16 2.79.094.188.156.408.032.658-.126.25-.188.408-.376.628-.188.22-.396.49-.564.658-.188.188-.384.392-.166.768.22.376.976 1.61 2.096 2.608 1.44 1.284 2.654 1.682 3.03 1.87.376.188.596.156.816-.094.22-.25.94-1.096 1.192-1.472.25-.376.502-.314.846-.188.344.126 2.194 1.034 2.57 1.222.376.188.626.282.72.438.094.156.094.908-.22 1.792Z" />
        </svg>
      </a>
    </div>
  );
}
