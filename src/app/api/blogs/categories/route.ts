import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { BLOG_CATEGORIES } from '@/lib/blog-utils';
import { readBlogCategories, writeBlogCategories } from '@/lib/blog-categories-store';

export async function GET() {
  return NextResponse.json({
    success: true,
    categories: readBlogCategories(),
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !['SUPER_ADMIN', 'MANAGER', 'STAFF'].includes(user.role)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const name = String(body.name || '').trim();
  if (!name || name.length < 2) {
    return NextResponse.json({ error: 'Category name is required (min 2 chars).' }, { status: 400 });
  }

  const current = readBlogCategories();
  if (!current.some((c) => c.toLowerCase() === name.toLowerCase())) {
    current.push(name);
    writeBlogCategories(current);
  }

  return NextResponse.json({
    success: true,
    categories: readBlogCategories(),
  });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !['SUPER_ADMIN', 'MANAGER'].includes(user.role)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const name = searchParams.get('name')?.trim();
  if (!name) {
    return NextResponse.json({ error: 'Category name is required.' }, { status: 400 });
  }

  const defaults = new Set<string>(BLOG_CATEGORIES as readonly string[]);
  if (defaults.has(name)) {
    return NextResponse.json({ error: 'Default core categories cannot be deleted.' }, { status: 400 });
  }

  const next = readBlogCategories().filter((c) => c !== name);
  writeBlogCategories(next);

  return NextResponse.json({
    success: true,
    categories: readBlogCategories(),
  });
}
