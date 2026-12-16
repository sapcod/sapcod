import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';
import { calculateReadTime, parseTags, serializeTags, slugifyTitle } from '@/lib/blog-utils';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user || !['SUPER_ADMIN', 'MANAGER', 'STAFF'].includes(user.role)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const { id } = await context.params;
    const post = await withDbRetry(() => prisma.blogPost.findUnique({ where: { id } }));
    if (!post) {
      return NextResponse.json({ error: 'Blog post not found.' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      post: { ...post, tags: parseTags(post.tags) },
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load post.' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user || !['SUPER_ADMIN', 'MANAGER', 'STAFF'].includes(user.role)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const { id } = await context.params;
    const existing = await prisma.blogPost.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Blog post not found.' }, { status: 404 });
    }

    const body = await req.json().catch(() => ({}));
    const updateData: Record<string, any> = {};

    if (body.title !== undefined) updateData.title = String(body.title).trim();
    if (body.excerpt !== undefined) updateData.excerpt = String(body.excerpt).trim();
    if (body.bannerImage !== undefined) updateData.bannerImage = body.bannerImage ? String(body.bannerImage).trim() : null;
    if (body.bannerAlt !== undefined) updateData.bannerAlt = body.bannerAlt ? String(body.bannerAlt).trim() : null;
    if (body.content !== undefined) {
      updateData.content = String(body.content);
      updateData.readTime = calculateReadTime(updateData.content);
    }
    if (body.category !== undefined) updateData.category = String(body.category).trim();
    if (body.tags !== undefined) updateData.tags = serializeTags(body.tags);

    if (body.slug !== undefined) {
      const nextSlug = slugifyTitle(body.slug || updateData.title || existing.title);
      if (nextSlug && nextSlug !== existing.slug) {
        const collision = await prisma.blogPost.findUnique({ where: { slug: nextSlug }, select: { id: true } });
        updateData.slug = collision && collision.id !== id ? `${nextSlug}-${Date.now().toString().slice(-4)}` : nextSlug;
      }
    }

    if (body.status !== undefined) {
      const nextStatus = body.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
      updateData.status = nextStatus;
      if (nextStatus === 'PUBLISHED' && !existing.publishedAt) {
        updateData.publishedAt = new Date();
      }
    }

    if (body.authorName !== undefined) updateData.authorName = String(body.authorName).trim();
    if (body.authorRole !== undefined) updateData.authorRole = String(body.authorRole).trim();
    if (body.authorBio !== undefined) updateData.authorBio = body.authorBio ? String(body.authorBio).trim() : null;
    if (body.authorImage !== undefined) updateData.authorImage = body.authorImage ? String(body.authorImage).trim() : null;
    if (body.authorLinkedIn !== undefined) updateData.authorLinkedIn = body.authorLinkedIn ? String(body.authorLinkedIn).trim() : null;

    if (body.metaTitle !== undefined) updateData.metaTitle = body.metaTitle ? String(body.metaTitle).trim() : null;
    if (body.metaDescription !== undefined) updateData.metaDescription = body.metaDescription ? String(body.metaDescription).trim() : null;
    if (body.keywords !== undefined) updateData.keywords = String(body.keywords || '').trim();
    if (body.canonicalUrl !== undefined) updateData.canonicalUrl = body.canonicalUrl ? String(body.canonicalUrl).trim() : null;
    if (body.ogImage !== undefined) updateData.ogImage = body.ogImage ? String(body.ogImage).trim() : null;
    if (body.noIndex !== undefined) updateData.noIndex = Boolean(body.noIndex);

    const updated = await withDbRetry(() =>
      prisma.blogPost.update({
        where: { id },
        data: updateData,
      })
    );

    return NextResponse.json({
      success: true,
      post: { ...updated, tags: parseTags(updated.tags) },
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update post.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user || !['SUPER_ADMIN', 'MANAGER'].includes(user.role)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const { id } = await context.params;
    await withDbRetry(() => prisma.blogPost.delete({ where: { id } }));
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to delete post.' },
      { status: 500 }
    );
  }
}
