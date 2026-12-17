import { NextRequest, NextResponse } from 'next/server';
import { readIntegrations } from '@/lib/integrations-store';
import prisma from '@/lib/prisma';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import { escapeTelegramHtml, sendInstantTelegramAlert } from '@/lib/telegram';

function isAuthorizedBridge(req: NextRequest): boolean {
  const configuredSecret = process.env.RAIA_BRIDGE_SECRET?.trim();
  const provided = req.headers.get('x-raia-bridge-secret')?.trim();
  if (configuredSecret) {
    return provided === configuredSecret;
  }
  const host = req.headers.get('host') || '';
  const fwd = req.headers.get('x-forwarded-for') || '';
  return (
    host.startsWith('localhost') ||
    host.startsWith('127.0.0.1') ||
    fwd === '127.0.0.1' ||
    fwd === '::1' ||
    provided === 'local-raia-bridge'
  );
}

export async function GET(req: NextRequest) {
  if (!isAuthorizedBridge(req)) {
    return NextResponse.json({ error: 'Unauthorized bridge request.' }, { status: 401 });
  }

  const cfg = await readIntegrations();
  const rawPass = cfg.email.smtpPass || process.env.SMTP_PASS || process.env.SMTP_PASSWORD || '';
  const smtpHost = cfg.email.smtpHost || process.env.SMTP_HOST || 'smtp.gmail.com';
  const cleanPass = smtpHost.toLowerCase().includes('gmail')
    ? rawPass.replace(/\s+/g, '')
    : rawPass.trim();

  return NextResponse.json({
    ok: true,
    gateEnabled: cfg.raiaDemo?.gateEnabled ?? true,
    exitFeedbackEnabled: cfg.raiaDemo?.exitFeedbackEnabled ?? true,
    syncLeadsToSapcod: cfg.raiaDemo?.syncLeadsToSapcod ?? true,
    email: {
      configured: Boolean(cleanPass),
      smtpHost,
      smtpPort: cfg.email.smtpPort || process.env.SMTP_PORT || '465',
      smtpUser: cfg.email.smtpUser || process.env.SMTP_USER || 'sapcod.com@gmail.com',
      smtpPass: cleanPass,
      adminEmail: cfg.email.adminEmail || 'sapcod.com@gmail.com',
    },
  });
}

export async function POST(req: NextRequest) {
  if (!isAuthorizedBridge(req)) {
    return NextResponse.json({ error: 'Unauthorized bridge request.' }, { status: 401 });
  }

  try {
    const cfg = await readIntegrations();
    if (cfg.raiaDemo?.syncLeadsToSapcod === false) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const body = await req.json().catch(() => ({}));
    const event = String(body.event || 'DEMO_LEAD');
    const fullName = String(body.fullName || 'Demo Visitor').trim();
    const email = String(body.email || '').trim();
    const mobile = String(body.mobile || '').trim();
    const sourcePage = String(body.sourcePage || '/raia').trim();

    if (event === 'DEMO_OTP_VERIFIED' || event === 'DEMO_EXIT_FEEDBACK') {
      try {
        await ensureCoreDatabaseReady();
        await prisma.contactInquiry.create({
          data: {
            name: fullName || 'RA/IA Demo Visitor',
            email: email || 'demo-visitor@sapcod.com',
            phone: mobile || undefined,
            subject:
              event === 'DEMO_EXIT_FEEDBACK'
                ? `RA/IA Demo Feedback (${body.rating || '-'}/5): ${body.nextStepChoice || 'Demo'}`
                : 'RA/IA Live Demo Unlocked (OTP Verified)',
            message:
              event === 'DEMO_EXIT_FEEDBACK'
                ? `Rating: ${body.rating}/5 | Tags: ${body.tags || '-'} | Next Step: ${body.nextStepChoice || '-'} | Comment: ${body.comment || '-'}`
                : `Verified 4-digit Email OTP on ${sourcePage}`,
            status: 'NEW',
          },
        });
      } catch (dbErr) {
        console.warn('raia-bridge DB log warning:', dbErr);
      }

      const alertText =
        event === 'DEMO_EXIT_FEEDBACK'
          ? `⭐ <b>RA/IA Demo Feedback</b>\n\n👤 <b>${escapeTelegramHtml(fullName)}</b>\n📧 ${escapeTelegramHtml(email)}\n📱 ${escapeTelegramHtml(mobile)}\n⭐ Rating: ${escapeTelegramHtml(String(body.rating || '-'))}/5\n🎯 Next Step: ${escapeTelegramHtml(String(body.nextStepChoice || '-'))}`
          : `🔓 <b>RA/IA Live Demo Unlocked</b>\n\n👤 <b>${escapeTelegramHtml(fullName)}</b>\n📧 ${escapeTelegramHtml(email)}\n📱 ${escapeTelegramHtml(mobile)}\n🌐 Source: <code>${escapeTelegramHtml(sourcePage)}</code>`;

      await sendInstantTelegramAlert(alertText).catch(() => {});
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Bridge error.' },
      { status: 500 }
    );
  }
}
