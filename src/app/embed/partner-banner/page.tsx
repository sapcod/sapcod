'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

function PartnerBannerEmbedInner() {
  const searchParams = useSearchParams();
  const code = searchParams.get('code') || 'SAP-PARTNER';
  const title = searchParams.get('title') || 'Launch Your SaaS, AI Agent & SEBI Suite With SapCod';
  const desc = searchParams.get('desc') || '30-Day SaaS MVPs, Sub-80ms Algo Bots & 48H SEBI RA/IA Automation.';
  const cta = searchParams.get('cta') || 'Explore SapCod →';
  const to = searchParams.get('to') || '/';
  const img = searchParams.get('img') || '/assets/sapcod_logo.png';
  const materialId = searchParams.get('material') || '';

  const [origin, setOrigin] = useState('https://www.sapcod.com');

  useEffect(() => {
    setOrigin(window.location.origin);
    // Fire live impression event
    fetch(
      `/api/partner/track?code=${encodeURIComponent(code)}&type=IMPRESSION&to=${encodeURIComponent(to)}&material=${encodeURIComponent(materialId)}`
    ).catch(() => null);
  }, [code, to, materialId]);

  const clickHref = `${origin}/r/${encodeURIComponent(code)}?to=${encodeURIComponent(to)}${materialId ? `&material=${encodeURIComponent(materialId)}` : ''}`;

  return (
    <a
      href={clickHref}
      target="_top"
      rel="noopener noreferrer"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        padding: '16px 20px',
        borderRadius: '14px',
        background: 'linear-gradient(135deg, #0B5D6B 0%, #0F172A 100%)',
        color: '#FFFFFF',
        textDecoration: 'none',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
        boxSizing: 'border-box',
        width: '100%',
        minHeight: '92px',
        border: '1px solid rgba(69, 196, 214, 0.35)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: '10px',
            padding: '6px 10px',
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <img src={img} alt="SapCod" style={{ height: '28px', width: 'auto', objectFit: 'contain' }} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: '0.96rem', fontWeight: 800, lineHeight: 1.25, color: '#FFFFFF' }}>
            {title}
          </div>
          <div style={{ fontSize: '0.76rem', color: '#CBD5E1', marginTop: '3px', lineHeight: 1.35 }}>
            {desc}
          </div>
        </div>
      </div>

      <span
        style={{
          flexShrink: 0,
          padding: '9px 16px',
          borderRadius: '9px',
          background: '#45C4D6',
          color: '#071015',
          fontWeight: 800,
          fontSize: '0.8rem',
          whiteSpace: 'nowrap',
        }}
      >
        {cta}
      </span>
    </a>
  );
}

export default function PartnerBannerEmbedPage() {
  return (
    <Suspense fallback={<div style={{ padding: '16px', fontFamily: 'sans-serif' }}>Loading SapCod Banner...</div>}>
      <PartnerBannerEmbedInner />
    </Suspense>
  );
}
