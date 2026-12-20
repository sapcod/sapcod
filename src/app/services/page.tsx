import type { Metadata } from 'next';
import ServicesHubClient from './ServicesHubClient';
import JsonLd from '@/components/JsonLd';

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
  return (
    <>
      <JsonLd
        data={{
          '@type': 'CollectionPage',
          name: 'SapCod Core Services & Live Architecture Matrix',
          url: 'https://sapcod.com/services',
          description:
            'Explore SapCod engineering, AI, FinTech, SEBI RA/IA automation, n8n workflow, and growth marketing services.',
        }}
      />
      <ServicesHubClient />
    </>
  );
}
