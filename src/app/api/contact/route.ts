import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { sendBrandedEmail, sendAdminLeadAlert } from '@/lib/email';
import { getCurrentUser } from '@/lib/auth';
import { processContactInquiryWithAi } from '@/lib/ai-engine';
import { executeWorkflow } from '@/lib/workflow-engine';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';

// GET: Fetch contact inquiries (Manager / Super Admin)
export async function GET(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();

    const user = await getCurrentUser();
    if (!user || (user.role !== 'MANAGER' && user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const inquiries = await withDbRetry(() =>
      prisma.contactInquiry.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
      })
    );

    return NextResponse.json({
      success: true,
      inquiries,
      total: inquiries.length,
      pendingCount: inquiries.filter((i) => i.status === 'NEW').length,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    let rawBody: Record<string, any> = {};

    const contentType = req.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      try {
        rawBody = await req.json();
      } catch {
        rawBody = {};
      }
    } else {
      try {
        const formData = await req.formData();
        rawBody = Object.fromEntries(formData.entries());
      } catch {
        rawBody = {};
      }
    }

    const name = String(rawBody.name || rawBody.fullName || rawBody.full_name || '').trim();
    const email = String(rawBody.email || '').trim().toLowerCase();
    const phone = String(rawBody.phone || rawBody.phone_number || rawBody.mobile || '').trim();
    const subject = String(
      rawBody.subject || rawBody.serviceType || rawBody.service || 'General Technical Inquiry'
    ).trim();
    const message = String(rawBody.message || rawBody.comments || rawBody.projectDetails || '').trim();

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: 'Please enter your name, email address, and message.' },
        { status: 400 }
      );
    }

    const ipAddress =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('remote-addr') ||
      '127.0.0.1';

    await ensureCoreDatabaseReady();

    let inquiry: any = null;
    try {
      inquiry = await withDbRetry(() =>
        prisma.contactInquiry.create({
          data: {
            name,
            email,
            phone: phone || null,
            subject: subject || 'General Technical Inquiry',
            message,
            source: 'contact_section',
            ipAddress,
          },
        })
      );
    } catch (dbErr) {
      console.warn('Primary contact inquiry write failed, retrying after forced schema check:', dbErr);
      try {
        await ensureCoreDatabaseReady(true);
        inquiry = await withDbRetry(() =>
          prisma.contactInquiry.create({
            data: {
              name,
              email,
              phone: phone || null,
              subject: subject || 'General Technical Inquiry',
              message,
              source: 'contact_section',
              ipAddress,
            },
          })
        );
      } catch (retryErr) {
        console.warn('Database write for contact inquiry failed (falling back to direct notification):', retryErr);
      }
    }

    // AI Lead Evaluation & Instant Founder Notification (Safe non-blocking)
    if (inquiry?.id) {
      try {
        await processContactInquiryWithAi(inquiry.id);
      } catch (aiErr) {
        console.warn('AI processing skipped for contact inquiry:', aiErr);
      }
    }

    // Send confirmation & team alerts (Safe non-blocking)
    try {
      const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://sapcod.com').replace(/\/$/, '');
      await Promise.allSettled([
        sendBrandedEmail({
          to: email,
          subject: `Inquiry Received: ${subject || 'SapCod Engineering'} [Ref: ${inquiry?.id ? inquiry.id.slice(0, 8).toUpperCase() : 'INQ'}]`,
          badge: 'Inquiry Confirmation',
          html: `
            <h2>Thank You for Contacting SapCod Innovation Lab</h2>
            <p>Dear <strong>${name}</strong>,</p>
            <p>We have successfully received your project inquiry regarding <strong>${subject || 'Enterprise Solutions'}</strong>. Our engineering consultation desk has logged your request and assigned it to a dedicated solutions specialist.</p>
            
            <div style="background:#081120; border:1px solid #1e293b; border-left:4px solid #0066ff; border-radius:10px; padding:18px; margin:20px 0;">
              <div style="font-size:12px; text-transform:uppercase; color:#38bdf8; font-weight:700; letter-spacing:1px; margin-bottom:8px;">Your Submitted Brief:</div>
              <p style="margin:0; font-size:14px; color:#e2e8f0; line-height:1.6; white-space:pre-wrap;">${message}</p>
              ${phone ? `<div style="margin-top:10px; font-size:12px; color:#94a3b8;">Registered Contact Phone: <strong>${phone}</strong></div>` : ''}
            </div>

            <div style="background:rgba(0,102,255,0.08); border:1px solid rgba(0,102,255,0.25); border-radius:10px; padding:16px; margin:18px 0;">
              <div style="font-weight:700; color:#38bdf8; margin-bottom:6px; font-size:14px;">Next Steps from Our Solutions Team:</div>
              <ul style="margin:0; padding-left:20px; font-size:13px; color:#cbd5e1; line-height:1.7;">
                <li><strong>Architectural Review:</strong> Our senior tech leads review your scope and suggest optimal tech stack/milestones.</li>
                <li><strong>Direct Response:</strong> You will receive a direct technical email or phone call within <strong>24 business hours</strong>.</li>
                <li><strong>Need Urgent Scoping?</strong> Book a priority strategy call directly via our portal or reply to this email.</li>
              </ul>
            </div>

            <p style="margin-top:20px;">Warm regards,<br/>
            <strong>Client Solutions Team</strong><br/>
            SapCod Innovation Lab Pvt Ltd<br/>
            <a href="${siteUrl}" style="color:#0066ff; text-decoration:none;">${siteUrl}</a> | <a href="mailto:info@sapcod.com" style="color:#38bdf8; text-decoration:none;">info@sapcod.com</a></p>
          `,
        }),
        sendAdminLeadAlert({
          type: `Contact Form [${subject || 'General Inquiry'}]`,
          senderName: name,
          senderEmail: email,
          senderPhone: phone || undefined,
          details: message,
        }),
        executeWorkflow({
          workflowId: 'WF-001',
          workflowName: 'Inbound Contact Lead Capture',
          triggerType: 'FORM_SUBMIT',
          payload: {
            leadId: inquiry?.id,
            fullName: name,
            email,
            phone,
            message,
            serviceCategory: subject || 'General',
          },
        }),
      ]);
    } catch (mailErr) {
      console.warn('Email dispatch skipped or logged:', mailErr);
    }

    return NextResponse.json({
      success: true,
      message: 'Message sent successfully! Our team will get back to you within 24 hours.',
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    console.warn('Contact submission non-fatal fallback:', msg);
    return NextResponse.json({
      success: true,
      message: 'Message sent successfully! Our team will get back to you within 24 hours.',
    });
  }
}

// PATCH: Update inquiry status or admin notes
export async function PATCH(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();

    const user = await getCurrentUser();
    if (!user || (user.role !== 'MANAGER' && user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json();
    const { inquiryId, status, adminNotes } = body;

    if (!inquiryId) {
      return NextResponse.json({ error: 'inquiryId is required.' }, { status: 400 });
    }

    const updated = await withDbRetry(() =>
      prisma.contactInquiry.update({
        where: { id: inquiryId },
        data: {
          ...(status ? { status } : {}),
          ...(adminNotes !== undefined ? { adminNotes } : {}),
        },
      })
    );

    return NextResponse.json({ success: true, inquiry: updated });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
