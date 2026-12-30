import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import JsonLd from '@/components/JsonLd';
import prisma from '@/lib/prisma';
import { SERVICES_CATALOG, SUPPORTED_LOCATIONS } from '@/lib/seo-data';
import LocationPageClient from './LocationPageClient';

interface LocationPageProps {
  params: Promise<{
    serviceSlug: string;
    locationSlug: string;
  }>;
}

export async function generateStaticParams() {
  const params: { serviceSlug: string; locationSlug: string }[] = [];
  const services = Object.keys(SERVICES_CATALOG);

  for (const svc of services) {
    for (const loc of SUPPORTED_LOCATIONS) {
      params.push({
        serviceSlug: svc,
        locationSlug: loc.slug,
      });
    }
  }

  return params;
}

export async function generateMetadata({ params }: LocationPageProps): Promise<Metadata> {
  const { serviceSlug, locationSlug } = await params;
  const service = SERVICES_CATALOG[serviceSlug];
  const loc = SUPPORTED_LOCATIONS.find((l) => l.slug === locationSlug) || {
    slug: locationSlug,
    name: locationSlug.charAt(0).toUpperCase() + locationSlug.slice(1).replace(/-/g, ' '),
    state: '',
    country: 'Global',
    landmark: '',
  };

  if (!service) {
    return { title: 'Not Found | SapCod' };
  }

  // Check if admin has custom override in DB
  const fullSlug = `services/${serviceSlug}/in/${locationSlug}`;
  const dbSeo = await prisma.seoPage.findUnique({ where: { slug: fullSlug } }).catch(() => null);

  const title = dbSeo?.pageTitle || `${service.title} in ${loc.name} | SapCod Enterprise IT`;
  const description =
    dbSeo?.metaDescription ||
    `Enterprise ${service.title} in ${loc.name}, ${loc.country}. Architected by SapCod with 99.9% uptime SLA, AI intelligence, and custom scalable engineering.`;

  return {
    title,
    description,
    keywords: [
      `${service.title} ${loc.name}`,
      `${service.badge} ${loc.name}`,
      `SapCod ${loc.name}`,
      `${service.slug.replace(/-/g, ' ')} ${loc.country}`,
    ],
    alternates: {
      canonical: `https://sapcod.com/${fullSlug}`,
    },
    openGraph: {
      title: dbSeo?.ogTitle || title,
      description: dbSeo?.ogDescription || description,
      url: `https://sapcod.com/${fullSlug}`,
      siteName: 'SapCod Innovation Lab',
      locale: loc.country === 'India' ? 'en_IN' : 'en_US',
      type: 'website',
      images: [
        {
          url: dbSeo?.ogImage && !dbSeo.ogImage.includes('og-image.jpg') ? `https://sapcod.com/${dbSeo.ogImage.replace(/^\//, '')}` : 'https://sapcod.com/assets/og-sapcod.png',
          width: 1200,
          height: 630,
          alt: `${service.title} in ${loc.name}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['https://sapcod.com/assets/og-sapcod.png'],
    },
  };
}

export default async function LocationServicePage({ params }: LocationPageProps) {
  const { serviceSlug, locationSlug } = await params;
  const service = SERVICES_CATALOG[serviceSlug];

  const loc = SUPPORTED_LOCATIONS.find((l) => l.slug === locationSlug) || {
    slug: locationSlug,
    name: locationSlug.charAt(0).toUpperCase() + locationSlug.slice(1).replace(/-/g, ' '),
    state: '',
    country: 'Global',
    landmark: '',
  };

  if (!service) {
    notFound();
  }

  const fullSlug = `services/${serviceSlug}/in/${locationSlug}`;
  const dbSeo = await prisma.seoPage.findUnique({ where: { slug: fullSlug } }).catch(() => null);

  const h1Title = dbSeo?.h1Title || `${service.title} in ${loc.name}`;
  const localizedContent =
    dbSeo?.localizedContent ||
    `Looking for premier ${service.title.toLowerCase()} in ${loc.name}, ${loc.country}? SapCod delivers institutional-grade software engineering, AI automation, and high-concurrency systems tailored to the business environment of ${loc.name}.`;

  const localBusinessSchema = {
    '@type': 'LocalBusiness',
    '@id': `https://sapcod.com/${fullSlug}#localbusiness`,
    name: `SapCod - ${service.title} (${loc.name})`,
    image: 'https://sapcod.com/assets/og-sapcod.png',
    url: `https://sapcod.com/${fullSlug}`,
    telephone: '+91 7838 02 0709',
    email: 'info@sapcod.com',
    address: {
      '@type': 'PostalAddress',
      addressLocality: loc.name,
      addressRegion: loc.state,
      addressCountry: loc.country,
    },
    priceRange: '$$$$',
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        opens: '09:00',
        closes: '19:00',
      },
    ],
  };

  const serviceSchema = {
    '@type': 'Service',
    '@id': `https://sapcod.com/${fullSlug}#service`,
    name: `${service.title} in ${loc.name}`,
    provider: { '@id': `https://sapcod.com/${fullSlug}#localbusiness` },
    description: service.metaDesc,
    areaServed: loc.name,
  };

  const breadcrumbSchema = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://sapcod.com/' },
      { '@type': 'ListItem', position: 2, name: 'Services', item: 'https://sapcod.com/services' },
      { '@type': 'ListItem', position: 3, name: service.title, item: `https://sapcod.com/services/${service.slug}` },
      { '@type': 'ListItem', position: 4, name: loc.name, item: `https://sapcod.com/${fullSlug}` },
    ],
  };

  const locationFaqSchema = {
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `Does SapCod provide ${service.title} in ${loc.name}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Yes. SapCod delivers custom ${service.title} for startups and enterprises in ${loc.name}, ${loc.country}, with timezone-aligned communication, mutual NDA, and 100% source code ownership.`,
        },
      },
      {
        '@type': 'Question',
        name: `How quickly can I start a ${service.badge} project in ${loc.name}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `You can book a 15-minute consultation slot directly on sapcod.com and receive a tailored sprint roadmap and cost estimate within 24 business hours.`,
        },
      },
      {
        '@type': 'Question',
        name: `Do clients in ${loc.name} own the source code and data?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Yes. Upon milestone settlement, 100% of bespoke source code, cloud architecture, and intellectual property belong exclusively to your organization.`,
        },
      },
    ],
  };

  return (
    <>
      <JsonLd data={[localBusinessSchema, serviceSchema, breadcrumbSchema, locationFaqSchema]} />
      <LocationPageClient
        service={service}
        location={loc}
        h1Title={h1Title}
        localizedContent={localizedContent}
      />
    </>
  );
}
