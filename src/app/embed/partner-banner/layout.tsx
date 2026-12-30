import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Partner Banner Embed | SapCod',
  robots: {
    index: false,
    follow: false,
  },
};

export default function EmbedPartnerBannerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
