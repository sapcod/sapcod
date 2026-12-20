import React from 'react';
import PortalSessionAndNotify from '@/components/portal/PortalSessionAndNotify';

export default function PortalRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PortalSessionAndNotify>{children}</PortalSessionAndNotify>;
}
