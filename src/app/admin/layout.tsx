import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: {
    default: 'Admin Panel | SapCod Innovation Lab',
    template: '%s | SapCod Admin',
  },
  description: 'Internal SapCod administration panel for blogs, SEO, and customer operations.',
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

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
