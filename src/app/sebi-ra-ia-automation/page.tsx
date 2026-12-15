import type { Metadata } from 'next';
import JsonLd from '@/components/JsonLd';
import SebiRaIaPageClient from './SebiRaIaPageClient';

export const metadata: Metadata = {
  title: 'SEBI RA & IA Automation Software (0% Revenue Share) | SapCod',
  description:
    'Run your SEBI RA/IA business on autopilot with 0% commission. Automated CVL KRA, Digio eSign, WhatsApp/Telegram alerts, AI research reports & 5-year audit vault.',
  keywords: [
    'SEBI RA automation software',
    'SEBI IA compliance software India',
    'CVL KRA Digio eSign automation',
    '0% commission RA platform',
    'SEBI audit trail software',
  ],
  alternates: {
    canonical: 'https://sapcod.com/sebi-ra-ia-automation',
  },
  openGraph: {
    title: 'SEBI RA & IA Automation Software (0% Revenue Share) | SapCod',
    description:
      'Run your SEBI RA/IA business on autopilot with 0% commission. Automated CVL KRA, Digio eSign, WhatsApp/Telegram alerts, AI research reports & 5-year audit vault.',
    url: 'https://sapcod.com/sebi-ra-ia-automation',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SEBI RA & IA Automation Software (0% Revenue Share) | SapCod',
    description:
      'Run your SEBI RA/IA business on autopilot with 0% commission. Automated CVL KRA, Digio eSign, WhatsApp/Telegram alerts, AI research reports & 5-year audit vault.',
  },
};

export default function SebiRaIaAutomationPage() {
  const softwareSchema = {
    '@type': 'SoftwareApplication',
    name: 'SapCod SEBI RA & IA Automation Suite',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web, Cloud SaaS',
    url: 'https://sapcod.com/sebi-ra-ia-automation',
    provider: {
      '@type': 'Organization',
      name: 'SapCod Innovation Lab',
      url: 'https://sapcod.com',
    },
    offers: [
      {
        '@type': 'Offer',
        name: 'Starter (Solo RA/IA)',
        price: '2499',
        priceCurrency: 'INR',
      },
      {
        '@type': 'Offer',
        name: 'Growth Autopilot',
        price: '5999',
        priceCurrency: 'INR',
      },
      {
        '@type': 'Offer',
        name: 'White-Label Enterprise',
        price: '12999',
        priceCurrency: 'INR',
      },
    ],
  };

  const faqSchema = {
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Does SapCod charge any revenue share or commission on my SEBI RA/IA advisory fees?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'No. SapCod charges 0% revenue share. You keep 100% of your subscriber fees via your own Razorpay or Cashfree merchant account.',
        },
      },
      {
        '@type': 'Question',
        name: 'How does automated CVL KRA and Digio Aadhaar eSign onboarding work?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'New subscribers complete PAN/KRA verification, risk profiling, and Digio Aadhaar eSign on the 12-page MITC agreement automatically in under 2 minutes.',
        },
      },
      {
        '@type': 'Question',
        name: 'How long are trade calls, research rationales, and audit logs stored?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'All timestamps, KYC records, signed MITC agreements, GST invoices, and broadcast logs are preserved in a tamper-proof 5-year SEBI Reg 25(3) audit vault.',
        },
      },
    ],
  };

  const breadcrumbSchema = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://sapcod.com/' },
      { '@type': 'ListItem', position: 2, name: 'SEBI RA & IA Automation', item: 'https://sapcod.com/sebi-ra-ia-automation' },
    ],
  };

  return (
    <>
      <JsonLd data={[softwareSchema, faqSchema, breadcrumbSchema]} />
      <SebiRaIaPageClient />
    </>
  );
}
