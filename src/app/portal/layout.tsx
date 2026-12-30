import React from 'react';
import type { Metadata } from 'next';
import PortalSessionAndNotify from '@/components/portal/PortalSessionAndNotify';

export const metadata: Metadata = {
  title: {
    default: 'SapCod Client & Operations Portal',
    template: '%s | SapCod Portal',
  },
  description: 'Secure private portal for SapCod clients, engineers, managers, and administrators.',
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

export default function PortalRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PortalSessionAndNotify>{children}</PortalSessionAndNotify>;
}
