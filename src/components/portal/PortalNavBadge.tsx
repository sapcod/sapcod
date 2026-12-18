'use client';

import React from 'react';

interface PortalNavBadgeProps {
  count?: number;
  tone?: 'default' | 'alert' | 'success';
}

/**
 * Compact numeric badge pill rendered next to portal sidebar menu items.
 */
export default function PortalNavBadge({ count, tone = 'default' }: PortalNavBadgeProps) {
  if (!count || count <= 0) return null;

  const palette =
    tone === 'alert'
      ? { bg: '#FFF1F2', color: '#E11D48', border: '1px solid #FECDD3' }
      : tone === 'success'
      ? { bg: '#ECFDF5', color: '#059669', border: '1px solid #A7F3D0' }
      : { bg: '#E6F7FA', color: '#0B5D6B', border: '1px solid #BAE6FD' };

  return (
    <span
      style={{
        marginLeft: 'auto',
        padding: '1px 7px',
        borderRadius: '999px',
        fontSize: '0.68rem',
        fontWeight: 800,
        lineHeight: 1.4,
        flexShrink: 0,
        background: palette.bg,
        color: palette.color,
        border: palette.border,
      }}
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}
