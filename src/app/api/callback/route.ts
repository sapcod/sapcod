import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { sendBrandedEmail, sendAdminLeadAlert } from '@/lib/email';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { fullName, phone, email, preferredTime, timezone, requirement } = body;

    if (!fullName || !phone) {
      return NextResponse.json(
        { error: 'Name and phone number are required.' },
        { status: 400 }
      );
    }

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('remote-addr') || '127.0.0.1';

    const callback = await prisma.callbackRequest.create({
      data: {
        fullName,
        phone,
        email: email || null,
        preferredTime: preferredTime || 'Business Hours',
        timezone: timezone || 'Asia/Kolkata',
        requirement: requirement || null,
        ipAddress,
      },
    });

    // If email provided, send confirmation (Safe non-blocking)
    if (email) {
      try {
        await sendBrandedEmail({
          to: email,
          subject: 'Callback Request Received - SapCod Technologies',
          html: `
            <h2>Callback Request Confirmed</h2>
            <p>Dear ${fullName},</p>
            <p>We have logged your callback request. A senior consultant will call you at <strong>${phone}</strong> during your preferred window: <strong>${preferredTime || 'Business Hours'}</strong>.</p>
            <p>Best regards,<br/><strong>SapCod Solutions Team</strong><br/>info@sapcod.com</p>
          `,
        });
      } catch (mailErr) {
        console.warn('Callback confirmation email dispatch skipped:', mailErr);
      }
    }

    // Always alert internal info@sapcod.com inbox
    try {
      await sendAdminLeadAlert({
        type: 'Urgent Callback Request',
        senderName: fullName,
        senderEmail: email || 'No email provided',
        senderPhone: phone,
        details: `Preferred Window: ${preferredTime || 'Business Hours'} (${timezone || 'Asia/Kolkata'})\nRequirement: ${requirement || 'General Callback'}`,
      });
    } catch (alertErr) {
      console.warn('Callback alert dispatch skipped:', alertErr);
    }

    return NextResponse.json({
      success: true,
      callbackId: callback.id,
      message: 'Callback request registered successfully.',
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
