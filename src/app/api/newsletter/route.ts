import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';
import { sendAdminLeadAlert, sendBrandedEmail } from '@/lib/email';

export async function GET() {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'MANAGER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const subscribers = await withDbRetry(() =>
      prisma.newsletterSubscriber.findMany({
        orderBy: { createdAt: 'desc' },
      })
    );
    return NextResponse.json({ success: true, subscribers });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load subscribers.' },
      { status: 500 }
    );
  }
}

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

    await Promise.allSettled([
      sendBrandedEmail({
        to: email,
        subject: 'Welcome to SapCod Tech & FinTech Insights',
        badge: 'Newsletter Subscribed',
        html: `
          <h2>You&apos;re Subscribed to Stay Ahead with SapCod</h2>
          <p>Thank you for subscribing to <strong>SapCod Innovation Lab</strong> engineering &amp; FinTech insights.</p>
          <p>You will receive curated updates on SEBI RA/IA automation, AI agents, and SaaS architecture.</p>
        `,
      }),
      sendAdminLeadAlert({
        type: 'New Newsletter Subscriber (Stay Ahead)',
        senderName: email,
        senderEmail: email,
        details: `Subscribed from website footer ("Stay Ahead with SapCod")\nIP: ${ipAddress}`,
      }),
    ]);

    return NextResponse.json({ success: true, message: 'Subscribed successfully.' });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    console.error('Newsletter subscription error:', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'MANAGER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id required.' }, { status: 400 });
    await prisma.newsletterSubscriber.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Delete failed.' },
      { status: 500 }
    );
  }
}
