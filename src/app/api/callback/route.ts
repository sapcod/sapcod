import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { sendBrandedEmail, sendAdminLeadAlert } from '@/lib/email';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';

export async function POST(req: NextRequest) {
  let body: Record<string, any> = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const fullName = String(body.fullName || body.name || '').trim();
  const phone = String(body.phone || body.mobile || '').trim();
  const email = String(body.email || '').trim().toLowerCase() || null;
  const preferredTime = String(body.preferredTime || 'Business Hours').trim();
  const timezone = String(body.timezone || 'Asia/Kolkata').trim();
  const requirement = String(body.requirement || '').trim() || null;

  if (!fullName || !phone) {
    return NextResponse.json(
      { error: 'Name and phone number are required.' },
      { status: 400 }
    );
  }

  const ipAddress =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('remote-addr') ||
    '127.0.0.1';

  let callbackId = `CB-${Date.now().toString(36).toUpperCase()}`;

  try {
    await ensureCoreDatabaseReady();

    let callback: any = null;
    try {
      callback = await withDbRetry(() =>
        prisma.callbackRequest.create({
          data: {
            fullName,
            phone,
            email,
            preferredTime,
            timezone,
            requirement,
            ipAddress,
          },
        })
      );
      if (callback?.id) callbackId = callback.id;
    } catch (firstErr: any) {
      console.warn('[Callback POST] Retrying after forced schema repair:', firstErr?.message || firstErr);
      await ensureCoreDatabaseReady(true);
      try {
        callback = await withDbRetry(() =>
          prisma.callbackRequest.create({
            data: {
              fullName,
              phone,
              email,
              preferredTime,
              timezone,
              requirement,
              ipAddress,
            },
          })
        );
        if (callback?.id) callbackId = callback.id;
      } catch (dbErr) {
        console.warn('[Callback POST] DB write failed, continuing with direct email dispatch:', dbErr);
      }
    }

    // Confirmation & admin alerts (Safe non-blocking)
    const notificationTasks: Promise<unknown>[] = [
      sendAdminLeadAlert({
        type: 'Urgent Callback Request',
        senderName: fullName,
        senderEmail: email || 'No email provided',
        senderPhone: phone,
        details: `Preferred Window: ${preferredTime} (${timezone})\nRequirement: ${requirement || 'General Callback'}`,
      }),
    ];

    if (email) {
      notificationTasks.push(
        sendBrandedEmail({
          to: email,
          subject: 'Callback Request Received - SapCod Technologies',
          html: `
            <h2>Callback Request Confirmed</h2>
            <p>Dear ${fullName},</p>
            <p>We have logged your callback request. A senior consultant will call you at <strong>${phone}</strong> during your preferred window: <strong>${preferredTime}</strong>.</p>
            <p>Best regards,<br/><strong>SapCod Solutions Team</strong><br/>info@sapcod.com</p>
          `,
        })
      );
    }

    await Promise.allSettled(notificationTasks);

    return NextResponse.json({
      success: true,
      callbackId,
      message: 'Callback request registered successfully.',
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    console.error('Callback request error:', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
