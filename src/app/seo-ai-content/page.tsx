import type { Metadata } from 'next';
import SeoAiContentClient from './SeoAiContentClient';

export const metadata: Metadata = {
  title: 'SEO + AI Search (AEO/GEO) Content Retainer | SapCod',
  description:
    'Managed SEO & AI Search (AEO/GEO) content retainers starting at ₹7,199/mo (12-mo term). Get cited by Google, ChatGPT, and Perplexity.',
  alternates: {
    canonical: 'https://www.sapcod.com/seo-ai-content',
  },
  openGraph: {
    title: 'SEO + AI Search (AEO/GEO) Content Retainer | SapCod',
    description:
      'Managed SEO & AI Search (AEO/GEO) content retainers. Save up to 40% on 12-month introductory terms.',
    url: 'https://www.sapcod.com/seo-ai-content',
    type: 'website',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      name: 'SapCod Innovation Lab',
      url: 'https://www.sapcod.com',
      email: 'info@sapcod.com',
    },
    {
      '@type': 'Service',
      name: 'SEO + AI Search (AEO/GEO) Content Retainer',
      provider: {
        '@type': 'Organization',
        name: 'SapCod Innovation Lab',
      },
      areaServed: ['IN', 'US', 'Global'],
      offers: [
        {
          '@type': 'Offer',
          name: 'Starter',
          priceCurrency: 'INR',
          price: '11999',
          description: '4 AEO articles/month, 10 tracked buyer questions, 1 visibility check/month (excl. GST).',
        },
        {
          '@type': 'Offer',
          name: 'Growth',
          priceCurrency: 'INR',
          price: '21999',
          description: '8 AEO articles/month, 20 tracked buyer questions, 2 visibility checks/month (excl. GST).',
        },
        {
          '@type': 'Offer',
          name: 'Authority',
          priceCurrency: 'INR',
          price: '34999',
          description: '12 AEO articles/month, 35 tracked buyer questions, 4 visibility checks/month (excl. GST).',
        },
      ],
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Why use a managed SEO + AEO retainer instead of DIY ChatGPT prompts?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'DIY prompts lack source-of-truth knowledge bases, Google Autocomplete intent scoring, FAQPage JSON-LD schema, and monthly AI citation tracking. SapCod enforces strict never-claim rules and delivers ready-to-publish DOCX/TXT assets.',
          },
        },
        {
          '@type': 'Question',
          name: 'How does the 10%, 20%, and 40% term discount work?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: '3-month terms receive 10% off, 6-month terms receive 20% off, and 12-month terms receive 40% off the monthly retainer for the initial billing term. Standard monthly rates apply on renewal unless renewed on an active multi-month offer.',
          },
        },
        {
          '@type': 'Question',
          name: 'Do you guarantee #1 Google or ChatGPT rankings?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No. No ethical agency can guarantee #1 rankings or fixed AI citations. We guarantee consistent, high-intent AEO deliverables, transparent AI visibility tracking, and schema-ready formatting.',
          },
        },
      ],
    },
  ],
};

export default function SeoAiContentPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SeoAiContentClient />
    </>
  );
}
