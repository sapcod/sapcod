import type { Metadata } from 'next';
import prisma from '@/lib/prisma';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import { ensureDefaultBlogsSeeded, getDefaultBlogSeedPosts, parseTags } from '@/lib/blog-utils';
import { readBlogCategories } from '@/lib/blog-categories-store';
import JsonLd from '@/components/JsonLd';
import BlogHubClient from './BlogHubClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'SapCod Engineering & Growth Insights | AI, SEBI RA, Algo Trading & SaaS Blog',
  description:
    'Read deep-dive engineering guides on 0%-commission SEBI RA/IA automation, sub-80ms algo trading systems, self-hosted n8n workflows, and AI growth marketing.',
  alternates: {
    canonical: 'https://sapcod.com/blog',
  },
  openGraph: {
    title: 'SapCod Engineering & Growth Insights',
    description:
      'Actionable playbooks on SEBI RA/IA compliance automation, algo trading, AI agents, and SaaS architecture.',
    url: 'https://sapcod.com/blog',
    siteName: 'SapCod Innovation Lab',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: 'https://sapcod.com/assets/og-sapcod.png',
        width: 1200,
        height: 630,
        alt: 'SapCod Engineering & Growth Blog',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SapCod Engineering & Growth Insights',
    description: 'Actionable engineering & FinTech automation guides by SapCod Innovation Lab.',
    images: ['https://sapcod.com/assets/og-sapcod.png'],
  },
};

export default async function BlogHubPage() {
  let postsRaw: ReturnType<typeof getDefaultBlogSeedPosts> = [];
  try {
    await ensureCoreDatabaseReady();
    await ensureDefaultBlogsSeeded();

    postsRaw = await prisma.blogPost.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    });
  } catch (err) {
    console.warn('BlogHubPage DB fallback:', err);
  }

  if (postsRaw.length === 0) {
    postsRaw = getDefaultBlogSeedPosts();
  }

  const posts = postsRaw.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt,
    bannerImage: p.bannerImage,
    bannerAlt: p.bannerAlt,
    category: p.category,
    tags: parseTags(p.tags),
    readTime: p.readTime,
    publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
    createdAt: p.createdAt.toISOString(),
    authorName: p.authorName,
  }));

  const categories = readBlogCategories();
  const collectionSchema = {
    '@type': 'CollectionPage',
    '@id': 'https://sapcod.com/blog#collection',
    name: 'SapCod Engineering & Growth Insights',
    url: 'https://sapcod.com/blog',
    inLanguage: 'en-IN',
    description:
      'Deep-dive engineering guides on 0%-commission SEBI RA/IA automation, sub-80ms algo trading systems, self-hosted n8n workflows, and AI growth marketing.',
  };
  const itemListSchema = {
    '@type': 'ItemList',
    itemListElement: posts.slice(0, 20).map((p, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: p.title,
      url: `https://sapcod.com/blog/${p.slug}`,
    })),
  };
  const breadcrumbSchema = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://sapcod.com/' },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: 'https://sapcod.com/blog' },
    ],
  };

  return (
    <>
      <JsonLd data={[collectionSchema, itemListSchema, breadcrumbSchema]} />
      <BlogHubClient initialPosts={posts} categories={categories} />
    </>
  );
}
