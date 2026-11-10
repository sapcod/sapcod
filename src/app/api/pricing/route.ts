import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { DEFAULT_SERVICE_PRICING } from '@/lib/pricing-data';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';

function safeParseFeatures(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return raw
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
  }
}

// GET: Public read of service basic pricing (used on all pages)
export async function GET(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();

    const { searchParams } = new URL(req.url);
    const serviceSlug = searchParams.get('serviceSlug');

    if (serviceSlug) {
      const pricing = await withDbRetry(() =>
        prisma.servicePricing.findUnique({
          where: { serviceSlug },
        })
      );

      if (!pricing) {
        const fallback = DEFAULT_SERVICE_PRICING[serviceSlug];
        return NextResponse.json({ success: true, pricing: fallback || null });
      }

      return NextResponse.json({
        success: true,
        pricing: {
          ...pricing,
          includedFeatures: safeParseFeatures(pricing.includedFeatures),
        },
      });
    }

    const allPricing = await withDbRetry(() =>
      prisma.servicePricing.findMany({
        orderBy: { createdAt: 'asc' },
      })
    );

    if (!allPricing || allPricing.length === 0) {
      return NextResponse.json({
        success: true,
        pricingList: Object.values(DEFAULT_SERVICE_PRICING),
      });
    }

    const parsedList = allPricing.map((item) => ({
      ...item,
      includedFeatures: safeParseFeatures(item.includedFeatures),
    }));

    return NextResponse.json({
      success: true,
      pricingList: parsedList,
    });
  } catch (error: any) {
    console.error('Error fetching service pricing (serving defaults):', error);
    return NextResponse.json({
      success: true,
      pricingList: Object.values(DEFAULT_SERVICE_PRICING),
    });
  }
}

// POST/PUT: Admin-Only Service Pricing Manager
export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();

    const user = await getCurrentUser();
    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'MANAGER')) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Only Managers and Super Admins can manage service pricing.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      serviceSlug,
      serviceName,
      startingPriceUsd,
      startingPriceInr,
      billingModel,
      priceNote,
      includedFeatures,
      deliveryTimeline,
      badgeText,
      isActive,
    } = body;

    if (!serviceSlug) {
      return NextResponse.json(
        { success: false, error: 'serviceSlug is required' },
        { status: 400 }
      );
    }

    const featuresJson = Array.isArray(includedFeatures)
      ? JSON.stringify(includedFeatures)
      : typeof includedFeatures === 'string'
      ? includedFeatures
      : JSON.stringify([]);

    const updated = await withDbRetry(() =>
      prisma.servicePricing.upsert({
        where: { serviceSlug },
        update: {
          serviceName: serviceName || undefined,
          startingPriceUsd: startingPriceUsd !== undefined ? Number(startingPriceUsd) : undefined,
          startingPriceInr: startingPriceInr !== undefined ? Number(startingPriceInr) : undefined,
          billingModel: billingModel || undefined,
          priceNote: priceNote !== undefined ? priceNote : undefined,
          includedFeatures: featuresJson,
          deliveryTimeline: deliveryTimeline || undefined,
          badgeText: badgeText || undefined,
          isActive: isActive !== undefined ? Boolean(isActive) : undefined,
          updatedByEmail: user.email,
        },
        create: {
          serviceSlug,
          serviceName: serviceName || serviceSlug,
          startingPriceUsd: Number(startingPriceUsd) || 1499,
          startingPriceInr: Number(startingPriceInr) || 125000,
          billingModel: billingModel || 'One-time / Milestone',
          priceNote: priceNote || 'Estimated basic tier; final scope tailored per enterprise architecture',
          includedFeatures: featuresJson,
          deliveryTimeline: deliveryTimeline || '3-6 Weeks',
          badgeText: badgeText || 'Enterprise Grade',
          isActive: isActive !== undefined ? Boolean(isActive) : true,
          updatedByEmail: user.email,
        },
      })
    );

    // Log admin activity safely
    try {
      const dbUser = await prisma.user.findUnique({ where: { email: user.email }, select: { id: true } });
      await prisma.activityLog.create({
        data: {
          userId: dbUser?.id || null,
          action: 'UPDATE_SERVICE_PRICING',
          description: `Admin ${user.email} updated basic pricing for ${serviceSlug}: $${updated.startingPriceUsd} / ₹${updated.startingPriceInr}`,
        },
      });
    } catch {
      // non-fatal activity log
    }

    return NextResponse.json({
      success: true,
      pricing: {
        ...updated,
        includedFeatures: safeParseFeatures(updated.includedFeatures),
      },
      message: `Pricing for ${updated.serviceName} updated successfully!`,
    });
  } catch (error: any) {
    console.error('Error saving service pricing:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
