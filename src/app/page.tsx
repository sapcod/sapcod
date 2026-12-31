import type { Metadata } from 'next';
import HomeClient from '@/components/HomeClient';
import JsonLd from '@/components/JsonLd';
import { HOME_FEATURED_FAQS } from '@/lib/faq-data';
import { SERVICES_CATALOG } from '@/lib/seo-data';
import { readClientLogos } from '@/lib/clients-store';
import { getHolidayOgImageUrl } from '@/components/holiday/christmas/holidayConfig';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: {
    absolute: 'SapCod | AI Agents, SEBI RA Software, Algo Trading & SaaS',
  },
  description:
    'SapCod engineers 0%-commission SEBI RA/IA automation, sub-80ms algo trading bots, AI voice agents, n8n workflows, custom ERPs & SaaS MVPs in India.',
  keywords: [
    'SapCod Innovation Lab',
    'AI software development India',
    'SEBI RA automation software',
    'SEBI IA compliance software',
    'custom SaaS development Delhi',
    'algo trading developers India',
    'n8n workflow automation India',
    'Generative Engine Optimization GEO',
    'Answer Engine Optimization AEO',
  ],
  alternates: {
    canonical: 'https://sapcod.com/',
  },
  openGraph: {
    title: 'SapCod Innovation Lab | AI Agents, SEBI RA Software, Algo Trading & SaaS',
    description:
      'SapCod engineers 0%-commission SEBI RA/IA automation, sub-80ms Algo trading bots, AI voice agents, self-hosted n8n workflows, custom ERPs & SaaS MVPs in India.',
    url: 'https://sapcod.com/',
    siteName: 'SapCod Innovation Lab',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: getHolidayOgImageUrl('https://sapcod.com/assets/og-sapcod.png'),
        width: 1200,
        height: 630,
        alt: 'SapCod Innovation Lab — Enterprise AI, Algo Trading & SaaS',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SapCod Innovation Lab | AI Agents, SEBI RA Software, Algo Trading & SaaS',
    description:
      'SapCod engineers 0%-commission SEBI RA/IA automation, sub-80ms Algo trading bots, AI voice agents, self-hosted n8n workflows, custom ERPs & SaaS MVPs in India.',
    images: [getHolidayOgImageUrl('https://sapcod.com/assets/og-sapcod.png')],
  },
};

export default async function HomePage() {
  const allClients = await readClientLogos();
  const initialClients = allClients.filter((item) => item.isActive !== false);

  const webPageSchema = {
    '@type': 'WebPage',
    '@id': 'https://sapcod.com/#webpage',
    url: 'https://sapcod.com/',
    name: 'SapCod Innovation Lab | AI Agents, SEBI RA Software, Algo Trading & SaaS',
    description:
      'SapCod engineers 0%-commission SEBI RA/IA automation, sub-80ms Algo trading bots, AI voice agents, self-hosted n8n workflows, custom ERPs & SaaS MVPs in India.',
    inLanguage: 'en-IN',
    dateModified: '2026-12-30',
    isPartOf: { '@id': 'https://sapcod.com/#website' },
    about: { '@id': 'https://sapcod.com/#organization' },
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['.hero-tech-heading', '.hero-tech-desc', '.faq-v2-answer-inner p'],
    },
  };

  const servicesListSchema = {
    '@type': 'ItemList',
    name: 'SapCod Core Engineering & Automation Services',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'SEBI RA & IA Automation Software (0% Commission)',
        url: 'https://sapcod.com/sebi-ra-ia-automation',
      },
      ...Object.values(SERVICES_CATALOG).map((svc, idx) => ({
        '@type': 'ListItem',
        position: idx + 2,
        name: svc.title,
        url: `https://sapcod.com/services/${svc.slug}`,
      })),
    ],
  };

  const homeFaqSchema = {
    '@type': 'FAQPage',
    '@id': 'https://sapcod.com/#faqpage',
    mainEntity: HOME_FEATURED_FAQS.slice(0, 12).map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.shortAnswer,
      },
    })),
  };

  return (
    <>
      <JsonLd data={[webPageSchema, servicesListSchema, homeFaqSchema]} />
      <HomeClient initialClients={initialClients} />
    </>
  );
}
