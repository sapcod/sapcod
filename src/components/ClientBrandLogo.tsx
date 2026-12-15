'use client';

import React from 'react';
import { ClientLogoItem } from '@/lib/clients-data';

export default function ClientBrandLogo({
  item,
  size = 42,
}: {
  item: ClientLogoItem;
  size?: number;
}) {
  if (item.logoUrl) {
    return (
      <img
        src={item.logoUrl}
        alt={item.companyName}
        style={{
          maxWidth: '100%',
          maxHeight: '100%',
          width: 'auto',
          height: 'auto',
          objectFit: 'contain',
          borderRadius: '8px',
          display: 'block',
        }}
      />
    );
  }

  const color = item.accentColor || '#0B5D6B';
  const slug = (item.brandSlug || item.companyName || '').toLowerCase();

  if (slug.includes('cashfree')) {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="34" height="34" rx="9" fill={color} fillOpacity="0.1" />
        <path d="M12 15H28L23 21H12V15Z" fill={color} />
        <path d="M12 22H24L19 28H12V22Z" fill="#45C4D6" />
      </svg>
    );
  }

  if (slug.includes('smallcase')) {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="34" height="34" rx="9" fill="#E6F7FA" />
        <rect x="11" y="11" width="8" height="8" rx="2" fill="#0B5D6B" />
        <rect x="21" y="11" width="8" height="8" rx="2" fill="#45C4D6" />
        <rect x="11" y="21" width="8" height="8" rx="2" fill="#45C4D6" />
        <rect x="21" y="21" width="8" height="8" rx="2" fill="#0F172A" />
      </svg>
    );
  }

  if (slug.includes('dhan')) {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="34" height="34" rx="9" fill="#ECFDF5" />
        <path d="M11 26L18 14L23 21L29 13" stroke="#059669" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="29" cy="13" r="2.5" fill="#0B5D6B" />
      </svg>
    );
  }

  if (slug.includes('chargebee')) {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="34" height="34" rx="9" fill="#E6F7FA" />
        <polygon points="20,9 29,14.5 29,25.5 20,31 11,25.5 11,14.5" stroke={color} strokeWidth="2.4" fill="none" />
        <circle cx="20" cy="20" r="4" fill="#45C4D6" />
      </svg>
    );
  }

  if (slug.includes('darwinbox')) {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="34" height="34" rx="9" fill="#F1F5F9" />
        <path d="M12 12H21C25.5 12 28.5 15.5 28.5 20C28.5 24.5 25.5 28 21 28H12V12Z" stroke="#0F172A" strokeWidth="2.5" />
        <circle cx="18.5" cy="20" r="3" fill="#45C4D6" />
      </svg>
    );
  }

  if (slug.includes('khatabook')) {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="34" height="34" rx="9" fill="#FFF1F2" />
        <rect x="12" y="10" width="16" height="20" rx="3" stroke="#E11D48" strokeWidth="2.4" />
        <path d="M16 16H24M16 21H22" stroke="#E11D48" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (slug.includes('jupiter')) {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="34" height="34" rx="9" fill="#E6F7FA" />
        <circle cx="20" cy="20" r="8" stroke="#0B5D6B" strokeWidth="2.4" />
        <ellipse cx="20" cy="20" rx="13" ry="4.5" transform="rotate(-22 20 20)" stroke="#45C4D6" strokeWidth="2" />
      </svg>
    );
  }

  if (slug.includes('keka')) {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="34" height="34" rx="9" fill="#ECFDF5" />
        <path d="M14 11V29M14 20L24 12M16 19L25 29" stroke="#059669" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (slug.includes('leadsquared')) {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="34" height="34" rx="9" fill="#E6F7FA" />
        <path d="M13 13V27H27" stroke="#0B5D6B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="20" y="12" width="7" height="7" rx="1.5" fill="#45C4D6" />
      </svg>
    );
  }

  if (slug.includes('fyers')) {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="34" height="34" rx="9" fill="#F1F5F9" />
        <path d="M13 28V12H27M13 20H23" stroke="#0F172A" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="27" cy="26" r="2.5" fill="#45C4D6" />
      </svg>
    );
  }

  // Generic crisp geometric monogram fallback for any custom added company
  const initials = (item.companyName || 'SC')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="34" height="34" rx="9" fill={color} fillOpacity="0.12" stroke={color} strokeOpacity="0.3" />
      <text
        x="20"
        y="24.5"
        textAnchor="middle"
        fill={color}
        fontSize="13.5"
        fontWeight="800"
        fontFamily="Inter, system-ui, sans-serif"
      >
        {initials || 'CO'}
      </text>
    </svg>
  );
}
