import React from 'react';
import PortalSessionAndNotify from '@/components/portal/PortalSessionAndNotify';

export default function PartnerRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PortalSessionAndNotify>{children}</PortalSessionAndNotify>;
}
