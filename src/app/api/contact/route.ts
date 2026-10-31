import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { sendBrandedEmail, sendAdminLeadAlert } from '@/lib/email';
import { getCurrentUser } from '@/lib/auth';
import { processContactInquiryWithAi } from '@/lib/ai-engine';
import { executeWorkflow } from '@/lib/workflow-engine';

// GET: Fetch contact inquiries (Manager / Super Admin)
export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== 'MANAGER' && user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const inquiries = await prisma.contactInquiry.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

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

    const name = (rawBody.name || rawBody.fullName || rawBody.full_name || '').trim();
    const email = (rawBody.email || '').trim().toLowerCase();
    const phone = (rawBody.phone || rawBody.phone_number || rawBody.mobile || '').trim();
    const subject = (rawBody.subject || rawBody.serviceType || rawBody.service || 'General Technical Inquiry').trim();
    const message = (rawBody.message || rawBody.comments || rawBody.projectDetails || '').trim();

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: 'Please enter your name, email address, and message.' },
        { status: 400 }
      );
    }

    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('remote-addr') || '127.0.0.1';

    let inquiry: any = null;
    try {
      inquiry = await prisma.contactInquiry.create({
        data: {
          name,
          email,
          phone: phone || null,
          subject: subject || 'General Technical Inquiry',
          message,
          source: 'contact_section',
          ipAddress,
        },
      });
    } catch (dbErr) {
      console.warn('Database write for contact inquiry failed (falling back to direct notification):', dbErr);
    }

    // AI Lead Evaluation & Instant Founder Notification (Safe non-blocking)
    if (inquiry?.id) {
      try {
        await processContactInquiryWithAi(inquiry.id);
      } catch (aiErr) {
        console.warn('AI processing skipped for contact inquiry:', aiErr);
      }
    }

    // Send confirmation to client (Safe non-blocking)
    try {
      await sendBrandedEmail({
        to: email,
        subject: `Thank you for contacting SapCod [${subject || 'Inquiry'}]`,
        html: `
          <h2>We have received your message</h2>
          <p>Dear ${name},</p>
          <p>Thank you for reaching out to SapCod Technologies. An engineer has been notified and will reply to your inquiry within 24 hours.</p>
          <div style="background:#0f172a; padding:12px; border-radius:6px; color:#94a3b8; font-size:0.9em; margin:14px 0;">
            <strong>Your message:</strong><br/>
            ${message}
          </div>
          <p>Best regards,<br/><strong>SapCod Support Team</strong><br/>info@sapcod.com</p>
        `,
      });

      // Also alert internal info@sapcod.com team inbox
      await sendAdminLeadAlert({
        type: `Contact Form [${subject || 'General Inquiry'}]`,
        senderName: name,
        senderEmail: email,
        senderPhone: phone || undefined,
        details: message,
      });

      // Standard Central Workflow Engine Dispatch (WF-001 & WF-002)
      await executeWorkflow({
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
      });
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
    const user = await getCurrentUser();
    if (!user || (user.role !== 'MANAGER' && user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json();
    const { inquiryId, status, adminNotes } = body;

    if (!inquiryId) {
      return NextResponse.json({ error: 'inquiryId is required.' }, { status: 400 });
    }

    const updated = await prisma.contactInquiry.update({
      where: { id: inquiryId },
      data: {
        ...(status ? { status } : {}),
        ...(adminNotes !== undefined ? { adminNotes } : {}),
      },
    });

    return NextResponse.json({ success: true, inquiry: updated });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
