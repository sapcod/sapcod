import React from 'react';
import { Metadata } from 'next';
import AcquisitionLayout from '@/components/acquisition/AcquisitionLayout';
import PortalSessionAndNotify from '@/components/portal/PortalSessionAndNotify';

export const metadata: Metadata = {
  title: 'Client Acquisition Master System | SapCod Innovation Lab',
  description: 'Enterprise multi-user client acquisition operations, Pine Script pipeline, outreach automation, and deal tracking.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootAcquisitionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PortalSessionAndNotify>
      <AcquisitionLayout>{children}</AcquisitionLayout>
    </PortalSessionAndNotify>
  );
}

