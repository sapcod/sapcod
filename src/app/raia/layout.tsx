import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'SEBI RA / IA Automation Live Interactive Demo | SapCod',
  description:
    'Interactive multi-portal demo for SEBI Registered Research Analysts (RAs) & Investment Advisers (IAs): CVL KRA, Digio Aadhaar eSign, WhatsApp/Telegram alerts, and 5-year SHA-256 audit vaults.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function RaiaDemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ minHeight: '100dvh', background: 'var(--canvas-primary, #FFFFFF)', color: 'var(--text-main, #0F172A)' }}>
      {children}
    </div>
  );
}
