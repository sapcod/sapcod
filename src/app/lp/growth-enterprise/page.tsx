import React from 'react';
import type { Metadata } from 'next';
import LandingPageClient from './LandingPageClient';

export const metadata: Metadata = {
  title: 'Enterprise AI & Custom Software Engineering | Google & Meta Ads Partner | SapCod',
  description:
    'Accelerate your enterprise with AI agents, algorithmic trading software, and next-gen SaaS architecture. 175+ systems delivered with 99.9% SLA. Request your instant architecture audit.',
  alternates: {
    canonical: 'https://sapcod.com/lp/growth-enterprise',
  },
  robots: {
    index: false, // Recommended for PPC dedicated landing pages
    follow: false,
  },
};

export default function GrowthEnterpriseLandingPage() {
  return <LandingPageClient />;
}
