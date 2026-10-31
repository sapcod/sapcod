import { Metadata } from 'next';
import PortfolioCatalogClient from './PortfolioCatalogClient';

export const metadata: Metadata = {
  title: 'Interactive Software Portfolio & Product Marketplace | SapCod Innovation Lab',
  description:
    'Browse production-grade SaaS platforms, institutional algorithmic trading bridges, high-conversion headless web apps, and applied AI agents. Explore architecture specs, package tiers, and request customization.',
  openGraph: {
    title: 'Software Portfolio & Product Marketplace | SapCod Innovation Lab',
    description:
      'Turnkey software products and bespoke enterprise architectures engineered by SapCod Innovation Lab with full source code ownership.',
    url: 'https://sapcod.com/portfolio',
    type: 'website',
  },
  alternates: {
    canonical: 'https://sapcod.com/portfolio',
  },
};

export default function Page() {
  return <PortfolioCatalogClient />;
}
