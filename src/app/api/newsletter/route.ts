import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';

export async function POST(req: NextRequest) {
  try {
    let body: Record<string, any> = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const email = String(body.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Valid email required' }, { status: 400 });
    }

    const ipAddress =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('remote-addr') ||
      '127.0.0.1';

    await ensureCoreDatabaseReady();

    try {
      await withDbRetry(() =>
        prisma.newsletterSubscriber.upsert({
          where: { email },
          update: { isActive: true },
          create: {
            email,
            source: 'footer',
            ipAddress,
          },
        })
      );
    } catch (firstErr: any) {
      console.warn('[Newsletter POST] Retrying after forced schema repair:', firstErr?.message || firstErr);
      await ensureCoreDatabaseReady(true);
      await withDbRetry(() =>
        prisma.newsletterSubscriber.upsert({
          where: { email },
          update: { isActive: true },
          create: {
            email,
            source: 'footer',
            ipAddress,
          },
        })
      );
    }

    return NextResponse.json({ success: true, message: 'Subscribed successfully.' });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    console.error('Newsletter subscription error:', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
