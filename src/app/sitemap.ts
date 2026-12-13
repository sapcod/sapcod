import { MetadataRoute } from 'next';
import { SERVICES_CATALOG, SUPPORTED_LOCATIONS } from '@/lib/seo-data';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://sapcod.com';
  const lastModified = new Date();

  // 1. Core pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/sebi-ra-ia-automation`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.95,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/terms-of-service`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/cookie-policy`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];

  // 2. 6 Service Category Hubs
  const servicePages: MetadataRoute.Sitemap = Object.keys(SERVICES_CATALOG).map((slug) => ({
    url: `${baseUrl}/services/${slug}`,
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.9,
  }));

  // 3. Programmatic Location Landing Pages
  const locationPages: MetadataRoute.Sitemap = [];
  for (const svcSlug of Object.keys(SERVICES_CATALOG)) {
    for (const loc of SUPPORTED_LOCATIONS) {
      locationPages.push({
        url: `${baseUrl}/services/${svcSlug}/in/${loc.slug}`,
        lastModified,
        changeFrequency: 'weekly',
        priority: 0.8,
      });
    }
  }

  return [...staticPages, ...servicePages, ...locationPages];
}
