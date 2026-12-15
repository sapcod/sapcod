import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import { parseUserAgentInfo } from '@/lib/partner-auth';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const { searchParams } = new URL(req.url);
  const to = searchParams.get('to') || '/';
  const sub = searchParams.get('sub') || undefined;
  const material = searchParams.get('material') || undefined;

  const safeTarget = to.startsWith('/') ? to : '/';
  const destination = new URL(safeTarget, req.url);
  destination.searchParams.set('ref', code);

  try {
    await ensureCoreDatabaseReady();
    const partner = await prisma.partner.findUnique({
      where: { partnerCode: code },
    });

    if (partner && partner.status === 'ACTIVE') {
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
      const sourceUrl = req.headers.get('referer') || 'Direct Link';

      await prisma.partnerEvent.create({
        data: {
          partnerId: partner.id,
          eventType: 'CLICK',
          sourceUrl,
          landingPage: safeTarget,
          ipAddress,
          userAgent: ua.slice(0, 300),
          deviceType,
          browser,
          os,
          country,
          campaignTag: sub || null,
          materialId: material || null,
        },
      });
    }
  } catch (err) {
    console.warn('Partner referral tracking warning:', err);
  }

  const res = NextResponse.redirect(destination);
  res.cookies.set('sapcod_partner_ref', code, {
    path: '/',
    maxAge: 60 * 60 * 24 * 30, // 30-day attribution window
    sameSite: 'lax',
  });
  return res;
}
