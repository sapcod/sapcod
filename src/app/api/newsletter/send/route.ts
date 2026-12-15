import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';
import { sendBrandedEmail, EmailAttachment } from '@/lib/email';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function POST(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();
    const user = await getCurrentUser();
    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'MANAGER')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json();
    const mode = (body.mode || 'text') as 'text' | 'html' | 'image';
    const subject = String(body.subject || '').trim();
    const messageBody = String(body.body || '').trim();
    const htmlCode = String(body.htmlCode || '').trim();
    const imageData = String(body.imageData || '').trim();
    const ctaText = String(body.ctaText || '').trim();
    const ctaLink = String(body.ctaLink || 'https://www.sapcod.com').trim();
    const testEmail = String(body.testEmail || '').trim().toLowerCase();
    const selectedEmails: string[] = Array.isArray(body.recipientEmails) ? body.recipientEmails : [];
    const attachments: EmailAttachment[] = Array.isArray(body.attachments) ? body.attachments : [];

    if (!subject) {
      return NextResponse.json({ error: 'Email subject is required.' }, { status: 400 });
    }

    let finalHtml = '';
    let rawHtml = false;
    const finalAttachments: EmailAttachment[] = [...attachments];

    if (mode === 'html') {
      if (!htmlCode) {
        return NextResponse.json({ error: 'HTML code is required in HTML mode.' }, { status: 400 });
      }
      finalHtml = htmlCode;
      rawHtml = true;
    } else if (mode === 'image') {
      let imgSrc = imageData;
      if (imageData.startsWith('data:image/')) {
        const match = imageData.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
        if (match) {
          const ext = match[1].split('/')[1]?.replace('jpeg', 'jpg') || 'png';
          finalAttachments.push({
            filename: `newsletter-banner.${ext}`,
            content: match[2],
            encoding: 'base64',
            contentType: match[1],
          });
          imgSrc = 'cid:newsletter-banner-cid';
          // Also attach cid reference if supported, or fallback to inline base64 data URI
        }
      }
      const paragraphs = messageBody
        .split('\n')
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => `<p>${escapeHtml(p)}</p>`)
        .join('');

      finalHtml = `
        ${imgSrc ? `<div style="margin-bottom:18px;border-radius:12px;overflow:hidden;"><img src="${imageData}" alt="${escapeHtml(subject)}" style="width:100%;max-width:580px;height:auto;display:block;border-radius:12px;" /></div>` : ''}
        <h2>${escapeHtml(subject)}</h2>
        ${paragraphs}
        ${ctaText ? `<p style="margin-top:20px;"><a href="${escapeHtml(ctaLink)}" style="display:inline-block;padding:12px 22px;background:#0B5D6B;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:700;">${escapeHtml(ctaText)}</a></p>` : ''}
      `;
    } else {
      if (!messageBody) {
        return NextResponse.json({ error: 'Message content is required.' }, { status: 400 });
      }
      const paragraphs = messageBody
        .split('\n')
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => `<p>${escapeHtml(p)}</p>`)
        .join('');

      finalHtml = `
        <h2>${escapeHtml(subject)}</h2>
        ${imageData ? `<div style="margin:14px 0;"><img src="${imageData}" alt="Banner" style="width:100%;max-width:560px;height:auto;border-radius:10px;display:block;" /></div>` : ''}
        ${paragraphs}
        ${ctaText ? `<p style="margin-top:20px;"><a href="${escapeHtml(ctaLink)}" style="display:inline-block;padding:12px 22px;background:#0B5D6B;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:700;">${escapeHtml(ctaText)}</a></p>` : ''}
      `;
    }

    let targets: string[] = [];
    if (testEmail) {
      targets = [testEmail];
    } else if (selectedEmails.length > 0) {
      targets = selectedEmails;
    } else {
      const subs = await withDbRetry(() =>
        prisma.newsletterSubscriber.findMany({
          where: { isActive: true },
          select: { email: true },
        })
      );
      targets = subs.map((s) => s.email);
    }

    if (targets.length === 0) {
      return NextResponse.json({ error: 'No active subscribers found to send to.' }, { status: 400 });
    }

    let sentCount = 0;
    let simulatedCount = 0;
    let failedCount = 0;

    for (const recipient of targets) {
      const res = await sendBrandedEmail({
        to: recipient,
        subject,
        html: finalHtml,
        badge: 'Stay Ahead Insights',
        rawHtml,
        customAttachments: finalAttachments,
      });
      if (res.success) {
        sentCount++;
        if ((res as any).simulated) simulatedCount++;
      } else {
        failedCount++;
      }
    }

    return NextResponse.json({
      success: true,
      totalTargets: targets.length,
      sentCount,
      simulatedCount,
      failedCount,
      message: testEmail
        ? `Test email processed for ${testEmail}.`
        : `Campaign processed for ${sentCount}/${targets.length} subscribers.`,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to send campaign.' },
      { status: 500 }
    );
  }
}
