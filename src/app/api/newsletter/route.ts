import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();
    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Valid email required' }, { status: 400 });
    }

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('remote-addr') || '127.0.0.1';

    await prisma.newsletterSubscriber.upsert({
      where: { email },
      update: { isActive: true },
      create: {
        email,
        source: 'footer',
        ipAddress,
      },
    });

    return NextResponse.json({ success: true, message: 'Subscribed successfully.' });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
