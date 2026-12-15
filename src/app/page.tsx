import type { Metadata } from 'next';
import HomeClient from '@/components/HomeClient';

export const metadata: Metadata = {
  title: 'SapCod Innovation Lab | AI Agents, SEBI RA Software, Algo Trading & SaaS',
  description:
    'SapCod engineers 0%-commission SEBI RA/IA automation, sub-80ms Algo trading bots, AI voice agents, self-hosted n8n workflows, custom ERPs & SaaS MVPs in India.',
  keywords: [
    'SapCod Innovation Lab',
    'AI software development India',
    'SEBI RA automation software',
    'custom SaaS development Delhi',
    'algo trading developers India',
  ],
  alternates: {
    canonical: 'https://sapcod.com/',
  },
  openGraph: {
    title: 'SapCod Innovation Lab | AI Agents, SEBI RA Software, Algo Trading & SaaS',
    description:
      'SapCod engineers 0%-commission SEBI RA/IA automation, sub-80ms Algo trading bots, AI voice agents, self-hosted n8n workflows, custom ERPs & SaaS MVPs in India.',
    url: 'https://sapcod.com/',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SapCod Innovation Lab | AI Agents, SEBI RA Software, Algo Trading & SaaS',
    description:
      'SapCod engineers 0%-commission SEBI RA/IA automation, sub-80ms Algo trading bots, AI voice agents, self-hosted n8n workflows, custom ERPs & SaaS MVPs in India.',
  },
};

export default function HomePage() {
  return <HomeClient />;
}
