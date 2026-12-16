import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';
import {
  calculateReadTime,
  DEFAULT_BLOG_AUTHOR,
  ensureDefaultBlogsSeeded,
  getDefaultBlogSeedPosts,
  parseTags,
  serializeTags,
  slugifyTitle,
} from '@/lib/blog-utils';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const includeAll = searchParams.get('all') === 'true';
    const category = searchParams.get('category')?.trim();
    const q = searchParams.get('q')?.trim().toLowerCase();
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '12', 10)));

    let isAdmin = false;
    if (includeAll) {
      const user = await getCurrentUser().catch(() => null);
      isAdmin = Boolean(user && ['SUPER_ADMIN', 'MANAGER', 'STAFF'].includes(user.role));
    }

    let allPosts: ReturnType<typeof getDefaultBlogSeedPosts> = [];
    try {
      await ensureCoreDatabaseReady();
      await ensureDefaultBlogsSeeded();

      const whereClause: Record<string, any> = {};
      if (!isAdmin) {
        whereClause.status = 'PUBLISHED';
      }
      if (category && category !== 'All') {
        whereClause.category = category;
      }

      allPosts = await withDbRetry(() =>
        prisma.blogPost.findMany({
          where: whereClause,
          orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        })
      );
    } catch (dbErr) {
      console.warn('GET /api/blogs DB fallback:', dbErr);
    }

    if (allPosts.length === 0) {
      allPosts = getDefaultBlogSeedPosts().filter((p) => {
        if (!isAdmin && p.status !== 'PUBLISHED') return false;
        if (category && category !== 'All' && p.category !== category) return false;
        return true;
      });
    }

    const filtered = allPosts.filter((post) => {
      if (!q) return true;
      const tagsStr = parseTags(post.tags).join(' ').toLowerCase();
      return (
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        tagsStr.includes(q)
      );
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const paginated = filtered.slice((page - 1) * limit, page * limit).map((p) => ({
      ...p,
      tags: parseTags(p.tags),
    }));

    return NextResponse.json({
      success: true,
      posts: paginated,
      total,
      page,
      totalPages,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Failed to load blog posts.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user || !['SUPER_ADMIN', 'MANAGER', 'STAFF'].includes(user.role)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const title = String(body.title || '').trim();
    const excerpt = String(body.excerpt || '').trim();
    const content = String(body.content || '').trim();

    if (!title || !content) {
      return NextResponse.json({ error: 'Title and content are required.' }, { status: 400 });
    }

    let slug = slugifyTitle(body.slug || title) || `post-${Date.now()}`;
    const existingSlug = await prisma.blogPost.findUnique({ where: { slug }, select: { id: true } });
    if (existingSlug) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    const status = body.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
    const readTime = calculateReadTime(content);

    const created = await withDbRetry(() =>
      prisma.blogPost.create({
        data: {
          title,
          slug,
          excerpt: excerpt || title,
          bannerImage: body.bannerImage ? String(body.bannerImage).trim() : null,
          bannerAlt: body.bannerAlt ? String(body.bannerAlt).trim() : title,
          content,
          category: String(body.category || 'AI & Agents').trim(),
          tags: serializeTags(body.tags),
          readTime,
          status,
          publishedAt: status === 'PUBLISHED' ? new Date() : null,
          authorName: String(body.authorName || DEFAULT_BLOG_AUTHOR.authorName).trim(),
          authorRole: String(body.authorRole || DEFAULT_BLOG_AUTHOR.authorRole).trim(),
          authorBio: body.authorBio ? String(body.authorBio).trim() : DEFAULT_BLOG_AUTHOR.authorBio,
          authorImage: body.authorImage ? String(body.authorImage).trim() : DEFAULT_BLOG_AUTHOR.authorImage,
          authorLinkedIn: body.authorLinkedIn
            ? String(body.authorLinkedIn).trim()
            : DEFAULT_BLOG_AUTHOR.authorLinkedIn,
          metaTitle: body.metaTitle ? String(body.metaTitle).trim() : title.slice(0, 60),
          metaDescription: body.metaDescription
            ? String(body.metaDescription).trim()
            : (excerpt || title).slice(0, 160),
          keywords: body.keywords ? String(body.keywords).trim() : '',
          canonicalUrl: body.canonicalUrl ? String(body.canonicalUrl).trim() : null,
          ogImage: body.ogImage
            ? String(body.ogImage).trim()
            : body.bannerImage
              ? String(body.bannerImage).trim()
              : null,
          noIndex: Boolean(body.noIndex),
        },
      })
    );

    return NextResponse.json(
      {
        success: true,
        post: { ...created, tags: parseTags(created.tags) },
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Failed to create blog post.' },
      { status: 500 }
    );
  }
}
