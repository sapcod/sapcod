import React from 'react';
import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { notFound } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AppointmentModal from '@/components/AppointmentModal';
import JsonLd from '@/components/JsonLd';
import { SERVICES_CATALOG } from '@/lib/seo-data';

const ServiceDetailPageClient = dynamic(() => import('./ServiceDetailPageClient'));
const DigitalMarketingLandingClient = dynamic(() => import('./DigitalMarketingLandingClient'));
const WebSaaSLandingClient = dynamic(() => import('./WebSaaSLandingClient'));
const CustomCoreLandingClient = dynamic(() => import('./CustomCoreLandingClient'));
const AiAgentsLandingClient = dynamic(() => import('./AiAgentsLandingClient'));
const AlgoTradingLandingClient = dynamic(() => import('./AlgoTradingLandingClient'));
const WorkflowAutomationLandingClient = dynamic(() => import('./WorkflowAutomationLandingClient'));

interface PageProps {
  params: Promise<{ serviceSlug: string }>;
}

export async function generateStaticParams() {
  return Object.keys(SERVICES_CATALOG).map((slug) => ({
    serviceSlug: slug,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { serviceSlug } = await params;
  const service = SERVICES_CATALOG[serviceSlug];

  if (!service) {
    return {
      title: 'Service Not Found | SapCod',
    };
  }

  return {
    title: `${service.title} | SapCod`,
    description: service.metaDesc,
    alternates: {
      canonical: `https://sapcod.com/services/${service.slug}`,
    },
    openGraph: {
      title: `${service.title} - SapCod`,
      description: service.metaDesc,
      url: `https://sapcod.com/services/${service.slug}`,
      images: [
        {
          url: '/assets/og-image.jpg',
          width: 1200,
          height: 630,
          alt: service.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${service.title} | SapCod`,
      description: service.metaDesc,
    },
  };
}

export default async function ServicePage({ params }: PageProps) {
  const { serviceSlug } = await params;
  const service = SERVICES_CATALOG[serviceSlug];

  if (!service) {
    notFound();
  }

  const serviceSchema = {
    '@type': 'Service',
    '@id': `https://sapcod.com/services/${service.slug}#service`,
    name: service.title,
    provider: {
      '@type': 'Organization',
      name: 'SapCod Technologies',
      url: 'https://sapcod.com',
    },
    description: service.metaDesc,
    areaServed: 'Worldwide',
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: `${service.title} Offerings`,
      itemListElement: service.subServices.map((sub, idx) => ({
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: sub.title,
          description: sub.desc,
        },
        position: idx + 1,
      })),
    },
  };

  return (
    <>
      <JsonLd data={serviceSchema} />
      {serviceSlug === 'digital-marketing-branding' ? (
        <DigitalMarketingLandingClient service={service} />
      ) : serviceSlug === 'web-saas-development' ? (
        <WebSaaSLandingClient service={service} />
      ) : serviceSlug === 'custom-core-software' ? (
        <CustomCoreLandingClient service={service} />
      ) : serviceSlug === 'ai-integration-agents' ? (
        <AiAgentsLandingClient service={service} />
      ) : serviceSlug === 'auto-trading-strategy' ? (
        <AlgoTradingLandingClient service={service} />
      ) : serviceSlug === 'workflow-automation' ? (
        <WorkflowAutomationLandingClient service={service} />
      ) : (
        <ServiceDetailPageClient service={service} />
      )}
    </>
  );
}
