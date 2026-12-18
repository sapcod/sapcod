'use client';

import React from 'react';

export default function PortalPoweredByFooter() {
  return (
    <footer
      style={{
        marginTop: 'auto',
        paddingTop: '20px',
        paddingBottom: '6px',
        display: 'flex',
        justifyContent: 'flex-end',
        alignItems: 'center',
        fontSize: '0.75rem',
        fontWeight: 600,
        color: 'var(--portal-text-muted)',
      }}
    >
      <span>
        Powered by <strong style={{ color: '#0B5D6B', fontWeight: 800 }}>SapCod Innovation Lab</strong>
      </span>
    </footer>
  );
}
