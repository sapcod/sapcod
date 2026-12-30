import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Secure Service Checkout | SapCod Innovation Lab',
  description: 'Complete your SapCod service order securely via Razorpay or Cashfree Payments.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
