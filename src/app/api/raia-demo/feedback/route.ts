import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import { readIntegrations } from '@/lib/integrations-store';
import { escapeTelegramHtml, sendInstantTelegramAlert } from '@/lib/telegram';
import { sanitizeEmail, sanitizePhone, sanitizeText } from '@/lib/sanitize';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const fullName = sanitizeText(body.fullName || 'RA/IA Demo Visitor', 100);
    const email = sanitizeEmail(body.email || 'demo-visitor@sapcod.com');
    const mobile = sanitizePhone(body.mobile || '');
    const rating = Math.min(5, Math.max(1, Number(body.rating || 5)));
    const tags = Array.isArray(body.tags) ? body.tags.map((t: unknown) => sanitizeText(String(t), 50)).join(', ') : '';
    const nextStepChoice = sanitizeText(body.nextStepChoice || 'Book Customization Call', 100);
    const comment = sanitizeText(body.comment || '', 500);

    const cfg = await readIntegrations().catch(() => null);
    if (cfg?.raiaDemo?.syncLeadsToSapcod !== false) {
      try {
        await ensureCoreDatabaseReady();
        await prisma.contactInquiry.create({
          data: {
            name: fullName,
            email,
            phone: mobile || undefined,
            subject: `RA/IA Demo Feedback (${rating}/5): ${nextStepChoice}`,
            message: `Rating: ${rating}/5 | Tags: ${tags || '-'} | Next Step: ${nextStepChoice} | Comment: ${comment || '-'}`,
            status: 'NEW',
          },
        });
      } catch (dbErr) {
        console.warn('raia-demo feedback DB log warning:', dbErr);
      }

      await sendInstantTelegramAlert(
        `⭐ <b>RA/IA Demo Feedback</b>\n\n👤 <b>${escapeTelegramHtml(fullName)}</b>\n📧 ${escapeTelegramHtml(email)}\n📱 ${escapeTelegramHtml(mobile || '-')}\n⭐ Rating: ${rating}/5\n🎯 Next Step: ${escapeTelegramHtml(nextStepChoice)}\n💬 ${escapeTelegramHtml(comment || '-')}`
      ).catch(() => {});
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to submit feedback.' },
      { status: 500 }
    );
  }
}
