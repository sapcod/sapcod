import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Partner & Affiliate Program | SapCod Innovation Lab',
  description:
    'Join the SapCod Partner & Affiliate Program to earn recurring commissions referring businesses for SaaS MVPs, AI Agents, Algo Trading, and SEBI RA/IA Automation software.',
  alternates: {
    canonical: 'https://sapcod.com/partner-with-us',
  },
  openGraph: {
    title: 'Partner & Affiliate Program | SapCod Innovation Lab',
    description:
      'Earn recurring commissions by referring clients to SapCod Innovation Lab for custom AI, SaaS, and SEBI RA/IA automation.',
    url: 'https://sapcod.com/partner-with-us',
    siteName: 'SapCod Innovation Lab',
    type: 'website',
    images: [
      {
        url: 'https://sapcod.com/assets/og-sapcod.png',
        width: 1200,
        height: 630,
        alt: 'SapCod Partner & Affiliate Program',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Partner & Affiliate Program | SapCod Innovation Lab',
    description: 'Earn recurring commissions referring SapCod AI, SaaS & SEBI RA/IA automation solutions.',
    images: ['https://sapcod.com/assets/og-sapcod.png'],
  },
};

export default function PartnerWithUsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
