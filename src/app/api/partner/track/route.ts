import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import { parseUserAgentInfo } from '@/lib/partner-auth';

async function recordEvent(
  req: NextRequest,
  params: {
    code: string;
    eventType: 'IMPRESSION' | 'CLICK' | 'CONVERSION';
    sourceUrl?: string;
    landingPage?: string;
    campaignTag?: string;
    materialId?: string;
    conversionAmount?: number;
  }
) {
  await ensureCoreDatabaseReady();
  const code = params.code.trim();
  if (!code) return null;

  const partner = await prisma.partner.findUnique({
    where: { partnerCode: code },
  });
  if (!partner || partner.status !== 'ACTIVE') return null;

  const ipAddress =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    '127.0.0.1';
  const ua = req.headers.get('user-agent') || '';
  const { deviceType, browser, os } = parseUserAgentInfo(ua);
  const country =
    req.headers.get('x-vercel-ip-country') ||
    req.headers.get('cf-ipcountry') ||
    'IN';
  const sourceUrl =
    params.sourceUrl ||
    req.headers.get('referer') ||
    'Direct / Unknown';

  const conversionAmount = Number(params.conversionAmount || 0);
  const commissionAmount =
    params.eventType === 'CONVERSION' && conversionAmount > 0
      ? Math.round((conversionAmount * partner.commissionRate) / 100)
      : 0;

  const ev = await prisma.partnerEvent.create({
    data: {
      partnerId: partner.id,
      eventType: params.eventType,
      sourceUrl,
      landingPage: params.landingPage || '/',
      ipAddress,
      userAgent: ua.slice(0, 300),
      deviceType,
      browser,
      os,
      country,
      campaignTag: params.campaignTag || null,
      materialId: params.materialId || null,
      conversionAmount,
      commissionAmount,
    },
  });

  if (commissionAmount > 0) {
    await prisma.partner.update({
      where: { id: partner.id },
      data: {
        totalEarnings: { increment: commissionAmount },
        pendingPayout: { increment: commissionAmount },
      },
    });
  }

  return ev;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const code = searchParams.get('code') || '';
    const type = (searchParams.get('type') || 'IMPRESSION').toUpperCase() as
      | 'IMPRESSION'
      | 'CLICK'
      | 'CONVERSION';
    const landingPage = searchParams.get('to') || '/';
    const campaignTag = searchParams.get('sub') || undefined;
    const materialId = searchParams.get('material') || undefined;

    await recordEvent(req, {
      code,
      eventType: type === 'CLICK' ? 'CLICK' : 'IMPRESSION',
      landingPage,
      campaignTag,
      materialId,
    });

    // Return 1x1 transparent GIF for image-pixel tracking
    const gif = Buffer.from(
      'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
      'base64'
    );
    return new NextResponse(gif, {
      status: 200,
      headers: {
        'Content-Type': 'image/gif',
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const ev = await recordEvent(req, {
      code: String(body.code || ''),
      eventType: (String(body.eventType || 'CLICK').toUpperCase() as
        | 'IMPRESSION'
        | 'CLICK'
        | 'CONVERSION'),
      sourceUrl: body.sourceUrl,
      landingPage: body.landingPage,
      campaignTag: body.campaignTag,
      materialId: body.materialId,
      conversionAmount: body.conversionAmount,
    });
    return NextResponse.json({ success: Boolean(ev), eventId: ev?.id || null });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Track failed.' },
      { status: 500 }
    );
  }
}
