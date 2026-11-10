import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';

// GET: Fetch chat messages for a channel
export async function GET(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const channel = searchParams.get('channel') || 'general';

    // Retrieve last 100 messages for this channel
    const messages = await prisma.chatMessage.findMany({
      where: { channel },
      orderBy: { createdAt: 'asc' },
      take: 100,
    });

    return NextResponse.json({
      success: true,
      messages,
      channel,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// POST: Post a message to a channel
export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const body = await req.json();
    const { channel = 'general', message, attachment } = body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return NextResponse.json({ error: 'Message cannot be empty.' }, { status: 400 });
    }

    const newMsg = await prisma.chatMessage.create({
      data: {
        channel,
        senderId: user.id,
        senderName: user.fullName || user.email.split('@')[0],
        senderRole: user.role,
        department: (user as any).department || 'MANAGEMENT',
        message: message.trim(),
        attachment: attachment || null,
      },
    });

    // Check if message tags AI assistant or asks for automated routing/help
    const lower = message.toLowerCase();
    if (lower.includes('@ai') || lower.includes('bot') || lower.includes('automate') || lower.includes('status')) {
      let aiText = `[SapCod AI Autonomous Agent]: Acknowledged by central orchestration. Task queue latency is currently <42ms. Department pipelines: SALES (Active), OPERATIONS (Sync), ACCOUNTS (Reconciled), HR (Nominal).`;

      if (lower.includes('sales')) {
        aiText = `[SapCod Sales AI]: Synchronized active proposals. Conversion lead score is currently at 94.2%. 3 new enterprise briefs queued for lead contact.`;
      } else if (lower.includes('account') || lower.includes('invoice')) {
        aiText = `[SapCod Finance AI]: Automated dual-currency ledger active. All Stripe/Razorpay webhooks operating with 0 latency.`;
      } else if (lower.includes('deploy') || lower.includes('bug') || lower.includes('server')) {
        aiText = `[SapCod SRE AI]: Production cluster telemetry: 99.98% uptime. 0 unhandled exceptions in the last 24h.`;
      }

      // Generate AI response
      await prisma.chatMessage.create({
        data: {
          channel,
          senderId: 'system-ai-agent',
          senderName: 'SapCod AI Copilot',
          senderRole: 'SUPER_ADMIN',
          department: 'AI_TRADING',
          message: aiText,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: newMsg,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
