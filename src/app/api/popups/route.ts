import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';

// GET: Return current active promo popup (and all popups if admin query is set)
export async function GET(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();

    const { searchParams } = new URL(req.url);
    const isAdmin = searchParams.get('admin') === 'true';

    const now = new Date();
    const activePopup = await withDbRetry(() =>
      prisma.promoPopup.findFirst({
        where: {
          isActive: true,
          OR: [
            { startDate: null, endDate: null },
            { startDate: { lte: now }, endDate: null },
            { startDate: null, endDate: { gte: now } },
            { startDate: { lte: now }, endDate: { gte: now } },
          ],
        },
        orderBy: { updatedAt: 'desc' },
      })
    );

    let allPopups: any[] = [];
    if (isAdmin) {
      allPopups = await withDbRetry(() =>
        prisma.promoPopup.findMany({
          orderBy: { updatedAt: 'desc' },
        })
      );
    }

    return NextResponse.json({
      success: true,
      popup: activePopup,
      allPopups: isAdmin ? allPopups : undefined,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    console.warn('Popups GET fallback:', msg);
    return NextResponse.json({ success: true, popup: null, allPopups: [] });
  }
}

// POST: Create or update promo popup (Manager/Super Admin protected)
export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();

    const user = await getCurrentUser();
    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'MANAGER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json();
    const {
      id,
      title,
      subtitle,
      badgeText,
      bulletList,
      ctaText,
      ctaLink,
      bannerImage,
      isActive,
      startDate,
      endDate,
    } = body;

    if (!title) {
      return NextResponse.json({ error: 'Title is required.' }, { status: 400 });
    }

    // Resolve valid creator ID so synthetic fallback IDs never violate FK constraints
    const dbCreator = await prisma.user.findUnique({
      where: { email: user.email },
      select: { id: true },
    });
    const safeCreatorId = dbCreator?.id || null;

    // If activating this popup, deactivate others so only one is active at a time
    const shouldBeActive = isActive !== undefined ? Boolean(isActive) : true;
    if (shouldBeActive) {
      await withDbRetry(() =>
        prisma.promoPopup.updateMany({
          where: id ? { id: { not: id } } : {},
          data: { isActive: false },
        })
      );
    }

    let popup;
    if (id) {
      popup = await withDbRetry(() =>
        prisma.promoPopup.update({
          where: { id },
          data: {
            title,
            subtitle: subtitle || null,
            badgeText: badgeText || null,
            bulletList:
              typeof bulletList === 'string'
                ? bulletList
                : JSON.stringify(bulletList || []),
            ctaText: ctaText || 'Claim Offer',
            ctaLink: ctaLink || '#quote',
            bannerImage: bannerImage || null,
            isActive: shouldBeActive,
            startDate: startDate ? new Date(startDate) : null,
            endDate: endDate ? new Date(endDate) : null,
          },
        })
      );
    } else {
      popup = await withDbRetry(() =>
        prisma.promoPopup.create({
          data: {
            title,
            subtitle: subtitle || null,
            badgeText: badgeText || null,
            bulletList:
              typeof bulletList === 'string'
                ? bulletList
                : JSON.stringify(bulletList || []),
            ctaText: ctaText || 'Claim Offer',
            ctaLink: ctaLink || '#quote',
            bannerImage: bannerImage || null,
            isActive: shouldBeActive,
            startDate: startDate ? new Date(startDate) : null,
            endDate: endDate ? new Date(endDate) : null,
            createdById: safeCreatorId,
          },
        })
      );
    }

    return NextResponse.json({
      success: true,
      popup,
      message: 'Promotional popup saved and activated successfully.',
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// DELETE: Remove promo popup
export async function DELETE(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();

    const user = await getCurrentUser();
    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'MANAGER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Popup ID required.' }, { status: 400 });
    }

    await withDbRetry(() =>
      prisma.promoPopup.delete({
        where: { id },
      })
    );

    return NextResponse.json({
      success: true,
      message: 'Popup deleted successfully.',
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
