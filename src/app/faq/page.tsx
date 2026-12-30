import type { Metadata } from 'next';
import JsonLd from '@/components/JsonLd';
import { ALL_FAQS } from '@/lib/faq-data';
import FaqPageClient from './FaqPageClient';

export const metadata: Metadata = {
  title: 'FAQ — Short Answers on SEBI RA/IA, AI Agents, Algo Trading, SaaS & GEO',
  description:
    'Quick, clear answers to 58 frequently asked questions about SapCod Innovation Lab: 0%-commission SEBI RA/IA software, AI voice bots, algo trading, n8n automation, SaaS MVPs, pricing, NDA & partner program.',
  keywords: [
    'SapCod FAQ',
    'SEBI RA automation software FAQ',
    'algo trading bot FAQ India',
    'AI voice agent FAQ',
    'n8n workflow automation FAQ',
    'SaaS MVP development cost India',
    'GEO vs SEO FAQ',
    'custom ERP CRM FAQ',
  ],
  alternates: {
    canonical: 'https://sapcod.com/faq',
  },
  openGraph: {
    title: 'FAQ — Short Answers on SEBI RA/IA, AI Agents, Algo Trading & SaaS | SapCod',
    description:
      '58 short, direct answers covering every SapCod service, feature, policy, pricing model, security guarantee, and partner commission rule.',
    url: 'https://sapcod.com/faq',
    siteName: 'SapCod Innovation Lab',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: 'https://sapcod.com/assets/og-sapcod.png',
        width: 1200,
        height: 630,
        alt: 'SapCod Innovation Lab FAQ Knowledge Base',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FAQ — Short Answers on SEBI RA/IA, AI Agents, Algo Trading & SaaS | SapCod',
    description:
      '58 short, clear answers covering every SapCod service, policy, pricing baseline, and security standard.',
    images: ['https://sapcod.com/assets/og-sapcod.png'],
  },
};

export default function FaqPage() {
  const faqSchema = {
    '@type': 'FAQPage',
    '@id': 'https://sapcod.com/faq#faqpage',
    url: 'https://sapcod.com/faq',
    mainEntity: ALL_FAQS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.shortAnswer,
      },
    })),
  };

  const collectionSchema = {
    '@type': 'CollectionPage',
    '@id': 'https://sapcod.com/faq#collection',
    name: 'SapCod Innovation Lab FAQ Knowledge Base',
    url: 'https://sapcod.com/faq',
    inLanguage: 'en-IN',
    dateModified: '2026-12-30',
    description:
      'Structured short-answer FAQ covering every SapCod service, platform, compliance workflow, pricing structure, security guarantee, and partner program.',
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['.faq-tldr-box', '.faq-qa-answer'],
    },
    isPartOf: { '@id': 'https://sapcod.com/#website' },
    publisher: { '@id': 'https://sapcod.com/#organization' },
  };

  const breadcrumbSchema = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://sapcod.com/' },
      { '@type': 'ListItem', position: 2, name: 'FAQ', item: 'https://sapcod.com/faq' },
    ],
  };

  return (
    <>
      <JsonLd data={[faqSchema, collectionSchema, breadcrumbSchema]} />
      <FaqPageClient />
    </>
  );
}
