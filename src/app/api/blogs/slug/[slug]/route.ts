import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';
import { ensureDefaultBlogsSeeded, parseTags } from '@/lib/blog-utils';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    await ensureCoreDatabaseReady();
    await ensureDefaultBlogsSeeded();

    const { slug } = await context.params;
    const post = await withDbRetry(() =>
      prisma.blogPost.findUnique({ where: { slug } })
    );

    if (!post) {
      return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
    }

    if (post.status !== 'PUBLISHED') {
      const user = await getCurrentUser();
      if (!user || !['SUPER_ADMIN', 'MANAGER', 'STAFF'].includes(user.role)) {
        return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
      }
    } else {
      // Increment views asynchronously
      prisma.blogPost
        .update({
          where: { id: post.id },
          data: { views: { increment: 1 } },
        })
        .catch(() => {});
    }

    const relatedRaw = await withDbRetry(() =>
      prisma.blogPost.findMany({
        where: {
          status: 'PUBLISHED',
          id: { not: post.id },
        },
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        take: 12,
      })
    );

    const postTags = parseTags(post.tags).map((t) => t.toLowerCase());
    const scored = relatedRaw
      .map((r) => {
        const rTags = parseTags(r.tags).map((t) => t.toLowerCase());
        let score = r.category === post.category ? 5 : 0;
        for (const t of rTags) {
          if (postTags.includes(t)) score += 2;
        }
        return { post: r, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((x) => ({ ...x.post, tags: parseTags(x.post.tags) }));

    return NextResponse.json({
      success: true,
      post: { ...post, tags: parseTags(post.tags) },
      relatedPosts: scored,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load blog post.' },
      { status: 500 }
    );
  }
}
