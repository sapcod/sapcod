import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import {
  ensureDefaultBlogsSeeded,
  getDefaultBlogSeedPosts,
  extractTocAndInjectAnchors,
  parseTags,
} from '@/lib/blog-utils';
import JsonLd from '@/components/JsonLd';
import BlogPostClient from './BlogPostClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  let post: ReturnType<typeof getDefaultBlogSeedPosts>[number] | null = null;
  try {
    await ensureCoreDatabaseReady();
    await ensureDefaultBlogsSeeded();
    post = await prisma.blogPost.findUnique({ where: { slug } });
  } catch (err) {
    console.warn('Blog generateMetadata DB fallback:', err);
  }
  if (!post) {
    post = getDefaultBlogSeedPosts().find((p) => p.slug === slug) ?? null;
  }
  if (!post || post.status !== 'PUBLISHED') {
    return {
      title: 'Article Not Found | SapCod Blog',
    };
  }

  const title = post.metaTitle || post.title;
  const description = post.metaDescription || post.excerpt;
  const canonical = post.canonicalUrl || `https://sapcod.com/blog/${post.slug}`;
  const ogImg = post.ogImage || post.bannerImage || 'https://sapcod.com/assets/sapcod-founder-banner.jpg';

  return {
    title,
    description,
    keywords: post.keywords
      ? post.keywords.split(',').map((k) => k.trim()).filter(Boolean)
      : parseTags(post.tags),
    alternates: {
      canonical,
    },
    robots: post.noIndex ? { index: false, follow: false } : undefined,
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: 'SapCod Innovation Lab',
      locale: 'en_IN',
      type: 'article',
      publishedTime: (post.publishedAt || post.createdAt).toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      images: [{ url: ogImg, alt: post.bannerAlt || post.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImg],
    },
  };
}

export default async function SingleBlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let post: ReturnType<typeof getDefaultBlogSeedPosts>[number] | null = null;
  let dbAvailable = true;
  try {
    await ensureCoreDatabaseReady();
    await ensureDefaultBlogsSeeded();
    post = await prisma.blogPost.findUnique({ where: { slug } });
  } catch (err) {
    dbAvailable = false;
    console.warn('SingleBlogPostPage DB fallback:', err);
  }
  if (!post) {
    post = getDefaultBlogSeedPosts().find((p) => p.slug === slug) ?? null;
  }
  if (!post || post.status !== 'PUBLISHED') {
    notFound();
  }

  if (dbAvailable && !post.id.startsWith('default-blog-')) {
    prisma.blogPost
      .update({ where: { id: post.id }, data: { views: { increment: 1 } } })
      .catch(() => {});
  }

  const { processedHtml, toc } = extractTocAndInjectAnchors(post.content);

  let relatedRaw: ReturnType<typeof getDefaultBlogSeedPosts> = [];
  if (dbAvailable) {
    try {
      relatedRaw = await prisma.blogPost.findMany({
        where: { status: 'PUBLISHED', id: { not: post.id } },
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        take: 10,
      });
    } catch (err) {
      console.warn('SingleBlogPostPage relatedRaw fallback:', err);
    }
  }
  if (relatedRaw.length === 0) {
    relatedRaw = getDefaultBlogSeedPosts().filter((p) => p.slug !== post.slug);
  }

  const postTags = parseTags(post.tags);
  const postTagsLower = postTags.map((t) => t.toLowerCase());
  const relatedPosts = relatedRaw
    .map((r) => {
      const rTags = parseTags(r.tags).map((t) => t.toLowerCase());
      let score = r.category === post.category ? 5 : 0;
      for (const t of rTags) {
        if (postTagsLower.includes(t)) score += 2;
      }
      return { post: r, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => ({
      id: x.post.id,
      title: x.post.title,
      slug: x.post.slug,
      excerpt: x.post.excerpt,
      bannerImage: x.post.bannerImage,
      bannerAlt: x.post.bannerAlt,
      category: x.post.category,
      readTime: x.post.readTime,
      publishedAt: x.post.publishedAt ? x.post.publishedAt.toISOString() : null,
      createdAt: x.post.createdAt.toISOString(),
    }));

  const canonicalUrl = post.canonicalUrl || `https://sapcod.com/blog/${post.slug}`;
  const ogImg = post.ogImage || post.bannerImage || 'https://sapcod.com/assets/sapcod-founder-banner.jpg';

  const plainTextLength = post.content.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length;
  const blogPostingSchema = {
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.metaDescription || post.excerpt,
    image: ogImg.startsWith('http') ? ogImg : `https://sapcod.com${ogImg}`,
    articleSection: post.category,
    keywords: postTags.join(', '),
    wordCount: plainTextLength,
    inLanguage: 'en-IN',
    datePublished: (post.publishedAt || post.createdAt).toISOString(),
    dateModified: post.updatedAt.toISOString(),
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['.blog-detail-h1', '.blog-detail-excerpt'],
    },
    author: {
      '@type': 'Person',
      name: post.authorName,
      url: post.authorLinkedIn || 'https://sapcod.com/',
    },
    publisher: {
      '@type': 'Organization',
      name: 'SapCod Innovation Lab',
      logo: {
        '@type': 'ImageObject',
        url: 'https://sapcod.com/assets/sapcod_logo.png',
      },
    },
  };

  const breadcrumbSchema = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://sapcod.com/' },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: 'https://sapcod.com/blog' },
      { '@type': 'ListItem', position: 3, name: post.title, item: canonicalUrl },
    ],
  };

  return (
    <>
      <JsonLd data={[blogPostingSchema, breadcrumbSchema]} />
      <BlogPostClient
        post={{
          id: post.id,
          title: post.title,
          slug: post.slug,
          excerpt: post.excerpt,
          bannerImage: post.bannerImage,
          bannerAlt: post.bannerAlt,
          category: post.category,
          tags: postTags,
          readTime: post.readTime,
          publishedAt: post.publishedAt ? post.publishedAt.toISOString() : null,
          createdAt: post.createdAt.toISOString(),
          authorName: post.authorName,
          authorRole: post.authorRole,
          authorBio: post.authorBio,
          authorImage: post.authorImage,
          authorLinkedIn: post.authorLinkedIn,
        }}
        processedHtml={processedHtml}
        toc={toc}
        relatedPosts={relatedPosts}
      />
    </>
  );
}
