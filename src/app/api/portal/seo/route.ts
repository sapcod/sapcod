import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';

// GET: Fetch all SEO pages
export async function GET(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get('slug');

    if (slug) {
      const page = await prisma.seoPage.findUnique({
        where: { slug },
      });
      return NextResponse.json({ success: true, page });
    }

    const pages = await prisma.seoPage.findMany({
      orderBy: { updatedAt: 'desc' },
      take: 100,
    });

    return NextResponse.json({ success: true, pages });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// POST: Create or update SEO & OG Image metadata (Super Admin)
export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user || user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Super Admin access required.' }, { status: 403 });
    }

    const body = await req.json();
    const {
      slug,
      path,
      pageTitle,
      metaDescription,
      canonicalUrl,
      ogTitle,
      ogDescription,
      ogImage,
      twitterCard,
      keywords,
      isDynamicLocation,
      serviceCategory,
      locationName,
      locationState,
      locationCountry,
      h1Title,
      localizedContent,
    } = body;

    if (!slug || !pageTitle || !metaDescription) {
      return NextResponse.json({ error: 'Slug, title, and description are required.' }, { status: 400 });
    }

    const savedPage = await prisma.seoPage.upsert({
      where: { slug },
      update: {
        path: path || `/${slug}`,
        pageTitle,
        metaDescription,
        canonicalUrl: canonicalUrl || `https://sapcod.com/${slug}`,
        ogTitle: ogTitle || pageTitle,
        ogDescription: ogDescription || metaDescription,
        ogImage: ogImage || 'assets/og-sapcod.png',
        twitterCard: twitterCard || 'summary_large_image',
        keywords: keywords || null,
        isDynamicLocation: Boolean(isDynamicLocation),
        serviceCategory: serviceCategory || null,
        locationName: locationName || null,
        locationState: locationState || null,
        locationCountry: locationCountry || 'India',
        h1Title: h1Title || pageTitle,
        localizedContent: localizedContent || null,
      },
      create: {
        slug,
        path: path || `/${slug}`,
        pageTitle,
        metaDescription,
        canonicalUrl: canonicalUrl || `https://sapcod.com/${slug}`,
        ogTitle: ogTitle || pageTitle,
        ogDescription: ogDescription || metaDescription,
        ogImage: ogImage || 'assets/og-sapcod.png',
        twitterCard: twitterCard || 'summary_large_image',
        keywords: keywords || null,
        isDynamicLocation: Boolean(isDynamicLocation),
        serviceCategory: serviceCategory || null,
        locationName: locationName || null,
        locationState: locationState || null,
        locationCountry: locationCountry || 'India',
        h1Title: h1Title || pageTitle,
        localizedContent: localizedContent || null,
      },
    });

    return NextResponse.json({
      success: true,
      page: savedPage,
      message: 'Page SEO metadata and OG preview successfully updated!',
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
