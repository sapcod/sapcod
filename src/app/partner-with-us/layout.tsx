import type { Metadata } from 'next';
import JsonLd from '@/components/JsonLd';

export const metadata: Metadata = {
  title: {
    absolute: 'Partner & Affiliate Program (15%+ Commission) | SapCod',
  },
  description:
    'Join the SapCod Partner Program and earn 15%+ commission referring clients for SaaS MVPs, AI agents, algo trading & SEBI RA/IA automation software.',
  keywords: [
    'SapCod partner program',
    'software affiliate program India',
    'SEBI RA software affiliate commission',
    'SaaS referral program India',
    'earn commission referring software clients',
  ],
  alternates: {
    canonical: 'https://sapcod.com/partner-with-us',
  },
  openGraph: {
    title: 'Partner & Affiliate Program | SapCod Innovation Lab',
    description:
      'Earn 15%+ commissions by referring clients to SapCod Innovation Lab for custom AI, SaaS, and SEBI RA/IA automation.',
    url: 'https://sapcod.com/partner-with-us',
    siteName: 'SapCod Innovation Lab',
    locale: 'en_IN',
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
    description: 'Earn 15%+ commissions referring SapCod AI, SaaS & SEBI RA/IA automation solutions.',
    images: ['https://sapcod.com/assets/og-sapcod.png'],
  },
};

export default function PartnerWithUsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const breadcrumbSchema = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://sapcod.com/' },
      { '@type': 'ListItem', position: 2, name: 'Partner With Us', item: 'https://sapcod.com/partner-with-us' },
    ],
  };

  const faqSchema = {
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'How much commission does the SapCod Partner Program pay?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Partners earn 15%+ commission on every verified, paid client referral across SaaS MVPs, AI agents, algo trading bridges, and SEBI RA/IA automation.',
        },
      },
      {
        '@type': 'Question',
        name: 'How long is the referral tracking window?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'SapCod uses a 30-day attribution window with live click, impression, and conversion analytics inside your Partner Portal.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is joining the SapCod Partner Program free?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Registration is 100% free with instant access to referral links, banners, iframe embeds, and UPI/bank payout requests.',
        },
      },
    ],
  };

  return (
    <>
      <JsonLd data={[breadcrumbSchema, faqSchema]} />
      {children}
    </>
  );
}
