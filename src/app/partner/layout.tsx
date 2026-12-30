import React from 'react';
import type { Metadata } from 'next';
import PortalSessionAndNotify from '@/components/portal/PortalSessionAndNotify';

export const metadata: Metadata = {
  title: {
    default: 'Partner & Affiliate Portal',
    template: '%s | SapCod Partners',
  },
  description: 'Track referral clicks, conversions, marketing banners, and commissions inside the SapCod Partner Portal.',
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function PartnerRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PortalSessionAndNotify>{children}</PortalSessionAndNotify>;
}
