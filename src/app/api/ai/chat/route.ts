import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { handleChatbotMessage } from '@/lib/chatbot-engine';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { sanitizeText } from '@/lib/sanitize';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rateCheck = checkRateLimit(`ai-chat:${ip}`, { limit: 30, windowMs: 60 * 1000 });
  if (!rateCheck.success) {
    return NextResponse.json(
      { error: 'Too many messages. Please wait a moment before sending again.' },
      { status: 429 }
    );
  }

  let body: Record<string, any> = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  const message = sanitizeText(body.message || '', 2000);
  const actionId = body.actionId ? sanitizeText(body.actionId, 100) : undefined;
  let sessionId = sanitizeText(body.sessionId || '', 100);

  if (!message && !actionId) {
    return NextResponse.json({ error: 'Message or actionId is required.' }, { status: 400 });
  }

  if (!sessionId || sessionId.length < 6) {
    sessionId = `web_${crypto.randomBytes(8).toString('hex')}`;
  } else if (!sessionId.startsWith('web_')) {
    sessionId = `web_${sessionId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  }

  try {
    const result = await handleChatbotMessage({
      channel: 'WEB',
      sessionId,
      text: message,
      actionId,
      ipAddress: ip,
    });

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (err) {
    console.error('[Web AI Chat Error]:', err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: 'Unable to process your message right now. Please try again.' },
      { status: 500 }
    );
  }
}
