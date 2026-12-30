import type { Metadata } from 'next';
import ServicesHubClient from './ServicesHubClient';
import JsonLd from '@/components/JsonLd';
import { SERVICES_CATALOG } from '@/lib/seo-data';

export const metadata: Metadata = {
  title: 'All Core Services & Live Architecture Matrix | SapCod Innovation Lab',
  description:
    'Explore all 7 SapCod core services: Web & Micro-SaaS MVPs, Custom Core Software & ERP, Applied AI & Autonomous Agents, Algo Trading, SEBI RA/IA Automation, n8n Workflows & GEO Growth.',
  keywords: [
    'SapCod services',
    'SaaS MVP development India',
    'custom ERP CRM software',
    'AI voice agents India',
    'SEBI RA IA automation',
    'algo trading developers',
    'n8n workflow automation',
    'GEO generative engine optimization',
  ],
  alternates: {
    canonical: 'https://sapcod.com/services',
  },
  openGraph: {
    title: 'All Core Services & Live Architecture Matrix | SapCod Innovation Lab',
    description:
      'Interactive explorer for all 7 SapCod engineering, AI, FinTech, and automation services with live architecture previews and deliverables.',
    url: 'https://sapcod.com/services',
    siteName: 'SapCod Innovation Lab',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: 'https://sapcod.com/assets/og-sapcod.png',
        width: 1200,
        height: 630,
        alt: 'SapCod Innovation Lab Services Matrix',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'All Core Services & Live Architecture Matrix | SapCod Innovation Lab',
    description:
      'Interactive explorer for all 7 SapCod engineering, AI, FinTech, and automation services.',
    images: ['https://sapcod.com/assets/og-sapcod.png'],
  },
};

export default function ServicesHubPage() {
  const collectionSchema = {
    '@type': 'CollectionPage',
    '@id': 'https://sapcod.com/services#collection',
    name: 'SapCod Core Services & Live Architecture Matrix',
    url: 'https://sapcod.com/services',
    inLanguage: 'en-IN',
    description:
      'Explore SapCod engineering, AI, FinTech, SEBI RA/IA automation, n8n workflow, and growth marketing services.',
  };

  const itemListSchema = {
    '@type': 'ItemList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'SEBI RA & IA Automation Software',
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

  const breadcrumbSchema = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://sapcod.com/' },
      { '@type': 'ListItem', position: 2, name: 'Services', item: 'https://sapcod.com/services' },
    ],
  };

  return (
    <>
      <JsonLd data={[collectionSchema, itemListSchema, breadcrumbSchema]} />
      <ServicesHubClient />
    </>
  );
}
