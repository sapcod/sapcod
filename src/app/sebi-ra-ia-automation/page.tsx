import type { Metadata } from 'next';
import JsonLd from '@/components/JsonLd';
import SebiRaIaPageClient from './SebiRaIaPageClient';

export const metadata: Metadata = {
  title: 'SEBI RA & IA Automation Software India (0% Commission) | SapCod',
  description:
    'Best SEBI Registered Research Analyst (RA) & Investment Adviser (IA) automation software in India. 0% revenue share, automated CVL KRA KYC, Digio Aadhaar eSign, MITC agreements, GST invoicing, WhatsApp/Telegram alerts & 5-year SEBI Reg 25 audit vault.',
  keywords: [
    'SEBI RA automation software',
    'SEBI IA automation software',
    'best SEBI RA software India',
    'SEBI compliance software India',
    'Research Analyst automation software',
    'Investment Adviser compliance software',
    'SEBI registered research analyst CRM',
    'CVL KRA Digio eSign automation',
    'SEBI MITC agreement eSign software',
    '0% commission RA platform India',
    'smallcase alternative for SEBI RA',
    'SEBI Reg 25 5-year audit trail software',
    'Telegram WhatsApp trade alert automation SEBI',
    'SEBI RA subscription billing GST software',
    'white-label SEBI RA software India',
    'automated KYC onboarding for Research Analysts',
  ],
  alternates: {
    canonical: 'https://sapcod.com/sebi-ra-ia-automation',
  },
  openGraph: {
    title: 'SEBI RA & IA Automation Software (0% Revenue Share) | SapCod',
    description:
      'Run your SEBI RA/IA advisory business on autopilot with 0% commission. Automated CVL KRA, Digio Aadhaar eSign, WhatsApp/Telegram alerts, AI research reports & 5-year audit vault.',
    url: 'https://sapcod.com/sebi-ra-ia-automation',
    siteName: 'SapCod Innovation Lab',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: 'https://sapcod.com/assets/og-sebi-ra-ia.png',
        width: 1200,
        height: 630,
        alt: 'SapCod SEBI RA & IA Compliance Automation Software — 0% Revenue Share',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SEBI RA & IA Automation Software (0% Revenue Share) | SapCod',
    description:
      'Run your SEBI RA/IA advisory on autopilot with 0% commission. Automated CVL KRA, Digio eSign, WhatsApp/Telegram alerts & 5-year audit vault.',
    images: ['https://sapcod.com/assets/og-sebi-ra-ia.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1,
    },
  },
};

export default function SebiRaIaAutomationPage() {
  const softwareSchema = {
    '@type': 'SoftwareApplication',
    name: 'SapCod SEBI RA & IA Automation Suite',
    applicationCategory: 'BusinessApplication',
    applicationSubCategory: 'Financial Compliance & Advisory Automation Software',
    operatingSystem: 'Web, Cloud SaaS',
    url: 'https://sapcod.com/sebi-ra-ia-automation',
    image: 'https://sapcod.com/assets/og-sebi-ra-ia.png',
    screenshot: 'https://sapcod.com/assets/sebi-platform-overview.jpg',
    description:
      'End-to-end compliance and client onboarding automation software built for SEBI Registered Research Analysts (RAs) and Investment Advisers (IAs) in India with 0% revenue share.',
    featureList: [
      'Automated PAN & CVL KRA KYC Verification',
      'Digio Aadhaar eSign for 12-Page MITC Agreements',
      'Direct Razorpay & Cashfree Billing with 0% Commission',
      'Automated GST Invoice PDF Generation & Email Delivery',
      'Instant WhatsApp & Telegram Trade Call Broadcasts',
      '5-Year Tamper-Proof SEBI Reg 25(3) Audit Trail Vault',
      'AI-Assisted Research Rationale & Report Builder',
    ],
    provider: {
      '@type': 'Organization',
      name: 'SapCod Innovation Lab',
      url: 'https://sapcod.com',
      logo: 'https://sapcod.com/assets/sapcod_logo.png',
      telephone: '+91-7838020709',
      email: 'info@sapcod.com',
    },
    areaServed: {
      '@type': 'Country',
      name: 'India',
    },
    inLanguage: 'en-IN',
    offers: [
      {
        '@type': 'Offer',
        name: 'Starter (Solo RA/IA)',
        price: '2499',
        priceCurrency: 'INR',
        url: 'https://sapcod.com/checkout?service=sebi-starter&months=3',
      },
      {
        '@type': 'Offer',
        name: 'Growth Autopilot',
        price: '5999',
        priceCurrency: 'INR',
        url: 'https://sapcod.com/sebi-ra-ia-automation',
      },
      {
        '@type': 'Offer',
        name: 'White-Label Enterprise',
        price: '12999',
        priceCurrency: 'INR',
        url: 'https://sapcod.com/sebi-ra-ia-automation',
      },
    ],
  };

  const howToSchema = {
    '@type': 'HowTo',
    name: 'How to Automate SEBI RA/IA Onboarding & Compliance in 3 Steps',
    description:
      'Launch a 100% automated, SEBI-compliant advisory platform with instant KYC, Aadhaar eSign, direct billing, and 5-year audit records.',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Connect Your Payment Gateway & Brand',
        text: 'Link your own Razorpay or Cashfree merchant account and custom domain so you keep 100% of your advisory revenue with 0% commission.',
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Automate KYC, Risk Profiling & Digio eSign',
        text: 'Clients verify PAN/CVL KRA, accept risk disclosures, and Aadhaar eSign the MITC agreement automatically in under 2 minutes.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Broadcast Compliant Calls & Archive Audit Trails',
        text: 'Send instant WhatsApp/Telegram research alerts while every call, timestamp, signed MITC, and GST invoice is archived for 5 years.',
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
      {
        '@type': 'Question',
        name: 'Can I broadcast research alerts automatically to WhatsApp and Telegram?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Verified active subscribers automatically receive compliant WhatsApp and Telegram trade calls with expiry-based auto-removal.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is white-label custom domain deployment available for SEBI RA/IA firms?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Our White-Label Enterprise plan deploys the complete platform on your own domain, branding, email SMTP, and payment gateway keys.',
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

  const webPageSchema = {
    '@type': 'WebPage',
    '@id': 'https://sapcod.com/sebi-ra-ia-automation#webpage',
    url: 'https://sapcod.com/sebi-ra-ia-automation',
    name: 'SEBI RA & IA Automation Software India (0% Commission) | SapCod',
    inLanguage: 'en-IN',
    dateModified: '2026-12-30',
    isPartOf: { '@id': 'https://sapcod.com/#website' },
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['h1', 'p'],
    },
  };

  return (
    <>
      <JsonLd data={[webPageSchema, softwareSchema, howToSchema, faqSchema, breadcrumbSchema]} />
      <SebiRaIaPageClient />
    </>
  );
}
