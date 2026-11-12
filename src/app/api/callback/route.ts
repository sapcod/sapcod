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
          subject: `Callback Confirmed: SapCod Priority Solutions [Ref: ${callbackId}]`,
          badge: 'Priority Callback',
          html: `
            <h2>Your Callback Request Has Been Scheduled</h2>
            <p>Dear <strong>${fullName}</strong>,</p>
            <p>Thank you for requesting a direct technical consultation with <strong>SapCod Innovation Lab Pvt Ltd</strong>. We have prioritized your callback request in our system.</p>
            
            <div style="background:#081120; border:1px solid #1e293b; border-left:4px solid #10b981; border-radius:10px; padding:18px; margin:20px 0;">
              <div style="font-size:12px; text-transform:uppercase; color:#34d399; font-weight:700; letter-spacing:1px; margin-bottom:8px;">Callback Booking Details:</div>
              <p style="margin:4px 0; font-size:14px; color:#e2e8f0;">&bull; <strong>Registered Phone:</strong> ${phone}</p>
              <p style="margin:4px 0; font-size:14px; color:#e2e8f0;">&bull; <strong>Preferred Time Window:</strong> ${preferredTime}</p>
              <p style="margin:4px 0; font-size:14px; color:#e2e8f0;">&bull; <strong>Timezone:</strong> ${timezone}</p>
              ${requirement ? `<p style="margin:4px 0; font-size:14px; color:#e2e8f0;">&bull; <strong>Requirement Focus:</strong> ${requirement}</p>` : ''}
              <p style="margin:4px 0; font-size:14px; color:#38bdf8;">&bull; <strong>Request Reference ID:</strong> ${callbackId}</p>
            </div>

            <p>A Senior Solutions Architect or Department Lead will call you at <strong>${phone}</strong> during your requested window to discuss requirements, feasibility, and architecture options.</p>
            
            <p style="margin-top:20px;">Best regards,<br/>
            <strong>Client Consultation Desk</strong><br/>
            SapCod Innovation Lab Pvt Ltd<br/>
            <a href="https://sapcod.com" style="color:#0066ff; text-decoration:none;">https://sapcod.com</a></p>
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
