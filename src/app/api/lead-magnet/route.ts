import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ensureCoreDatabaseReady } from '@/lib/db-bootstrap';
import { CONVERSION_CONFIG } from '@/config/conversion';
import { sanitizeEmail, sanitizePhone, sanitizeText } from '@/lib/sanitize';
import { sendAdminLeadAlert, sendBrandedEmail } from '@/lib/email';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const name = sanitizeText(body.name || '', 100);
    const email = sanitizeEmail(body.email || '');
    const whatsapp = sanitizePhone(body.whatsapp || '');
    const leadMagnetId = sanitizeText(body.leadMagnetId || '', 100);
    const pageUrl = sanitizeText(body.pageUrl || '', 300);
    const submittedAt = sanitizeText(body.submittedAt || new Date().toISOString(), 60);

    if (!name || !email || !whatsapp) {
      return NextResponse.json(
        { error: 'Full Name, Work Email, and WhatsApp Number are required.' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const digits = whatsapp.replace(/\D/g, '');
    if (digits.length < 10) {
      return NextResponse.json({ error: 'Please enter a valid 10-digit WhatsApp number.' }, { status: 400 });
    }

    const matchedMagnet = Object.values(CONVERSION_CONFIG.leadMagnets).find(
      (m) => m.id === leadMagnetId
    );
    const downloadUrl =
      matchedMagnet?.downloadUrl || '/downloads/sapcod-2026-sebi-ra-ia-compliance-checklist.pdf';

    // Log into ContactInquiry so Super Admin can also view lead magnet captures
    try {
      await ensureCoreDatabaseReady();
      await prisma.contactInquiry.create({
        data: {
          name,
          email,
          phone: whatsapp,
          subject: `Lead Magnet Download: ${matchedMagnet?.headline || leadMagnetId}`,
          message: `Downloaded PDF (${leadMagnetId}) from ${pageUrl} at ${submittedAt}`,
          status: 'NEW',
        },
      });
    } catch (dbErr) {
      console.warn('Non-fatal lead magnet DB log warning:', dbErr);
    }

    // Forward to n8n / CRM webhook if configured
    if (CONVERSION_CONFIG.leadWebhookUrl) {
      fetch(CONVERSION_CONFIG.leadWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          whatsapp,
          leadMagnetId,
          pageUrl,
          submittedAt,
        }),
      }).catch((err) => console.warn('Lead magnet webhook warning:', err));
    }

    // Notify customer + Admin (sapcod.com@gmail.com + Telegram)
    await Promise.allSettled([
      sendBrandedEmail({
        to: email,
        subject: `Your Free Blueprint: ${matchedMagnet?.headline || 'SapCod Resource'}`,
        html: `
          <h2>Your SapCod Blueprint Is Ready</h2>
          <p>Hi <strong>${name}</strong>,</p>
          <p>Thank you for requesting <strong>${matchedMagnet?.headline || leadMagnetId}</strong>.</p>
          <p>You can download your PDF anytime or reply directly to this email if you'd like our engineering team to implement this for you.</p>
        `,
        badge: 'Blueprint Unlocked',
      }),
      sendAdminLeadAlert({
        type: 'New Lead Magnet Download',
        senderName: name,
        senderEmail: email,
        senderPhone: whatsapp,
        details: `Resource: ${matchedMagnet?.headline || leadMagnetId}\nPage URL: ${pageUrl}\nSubmitted: ${submittedAt}`,
      }),
    ]);

    return NextResponse.json({
      success: true,
      downloadUrl,
      message: 'Blueprint unlocked! Your PDF download is ready.',
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to process lead magnet request.' },
      { status: 500 }
    );
  }
}
