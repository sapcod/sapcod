import { MetadataRoute } from 'next';
import prisma from '@/lib/prisma';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import { SERVICES_CATALOG, SUPPORTED_LOCATIONS } from '@/lib/seo-data';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://sapcod.com';
  const lastModified = new Date();

  // 1. Core & Public Pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/services`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/sebi-ra-ia-automation`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.95,
    },
    {
      url: `${baseUrl}/checkout`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/partner-with-us`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/partner/register`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/partner/login`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/portal/login`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.6,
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

  // 2. Core Service Category Hubs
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

  // 4. Published Blog Posts
  let blogPages: MetadataRoute.Sitemap = [];
  try {
    await ensureCoreDatabaseReady();
    const publishedPosts = await prisma.blogPost.findMany({
      where: { status: 'PUBLISHED', noIndex: false },
      select: { slug: true, updatedAt: true },
    });
    blogPages = publishedPosts.map((post) => ({
      url: `${baseUrl}/blog/${post.slug}`,
      lastModified: post.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.8,
    }));
  } catch {
    blogPages = [];
  }

  return [...staticPages, ...servicePages, ...locationPages, ...blogPages];
}
