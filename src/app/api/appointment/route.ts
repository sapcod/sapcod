import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { sendBrandedEmail, sendAdminLeadAlert } from '@/lib/email';
import { getCurrentUser } from '@/lib/auth';
import { executeWorkflow } from '@/lib/workflow-engine';

// GET: Check slot availability for given date OR fetch appointments for portal
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date');

    // 1. If date query is provided, return slot availability for booking
    if (date) {
      const appointments = await prisma.appointment.findMany({
        where: {
          scheduledDate: date,
          status: { in: ['BOOKED', 'COMPLETED'] },
        },
        select: {
          slotIndex: true,
        },
      });

      const bookedSlotIndexes = appointments.map((a) => a.slotIndex);
      const bookedCount = bookedSlotIndexes.length;
      const isFull = bookedCount >= 5;

      return NextResponse.json({
        success: true,
        date,
        bookedCount,
        bookedSlotIndexes,
        isFull,
        availableSlotsCount: Math.max(0, 5 - bookedCount),
      });
    }

    // 2. Otherwise authenticate user and return appointments list
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Date query parameter is required or user must be authenticated.' },
        { status: 400 }
      );
    }

    const whereClause: Record<string, unknown> = {};
    if (user.role === 'CLIENT') {
      whereClause.email = user.email;
    }

    const appointments = await prisma.appointment.findMany({
      where: whereClause,
      orderBy: { scheduledDate: 'desc' },
      take: 100,
    });

    const totalCount = await prisma.appointment.count();
    const todayStr = new Date().toISOString().split('T')[0];
    const todayAppointments = await prisma.appointment.count({
      where: { scheduledDate: todayStr, status: { in: ['BOOKED', 'COMPLETED'] } },
    });

    return NextResponse.json({
      success: true,
      appointments,
      totalCount,
      todayAppointments,
      todaySlotsLeft: Math.max(0, 5 - todayAppointments),
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// PATCH: Update appointment status or meeting link (Manager / Super Admin)
export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== 'MANAGER' && user.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json();
    const { appointmentId, status, meetingLink, adminNotes } = body;

    if (!appointmentId) {
      return NextResponse.json({ error: 'appointmentId is required.' }, { status: 400 });
    }

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        ...(status ? { status } : {}),
        ...(meetingLink !== undefined ? { meetingLink } : {}),
        ...(adminNotes !== undefined ? { adminNotes } : {}),
      },
    });

    return NextResponse.json({ success: true, appointment: updated });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// POST: Book an appointment slot (Strict 5 per day limit)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      clientName,
      email,
      phone,
      companyName,
      serviceInterest,
      scheduledDate,
      slotIndex,
      clientTimezone,
      istTimeSlot,
      clientTimeSlot,
    } = body;

    if (!clientName || !email || !phone || !scheduledDate || !slotIndex) {
      return NextResponse.json(
        { error: 'Name, email, phone, date, and slot selection are required.' },
        { status: 400 }
      );
    }

    const slotNum = Number(slotIndex);
    if (slotNum < 1 || slotNum > 5) {
      return NextResponse.json(
        { error: 'Slot index must be between 1 and 5.' },
        { status: 400 }
      );
    }

    // 1. Check total appointments for that date (Strict 5 Slots/Day Rule)
    const existingCount = await prisma.appointment.count({
      where: {
        scheduledDate,
        status: { in: ['BOOKED', 'COMPLETED'] },
      },
    });

    if (existingCount >= 5) {
      return NextResponse.json(
        {
          error:
            'Strict daily limit of 5 appointments reached for this date. Please choose the next available date or request a scheduled callback.',
        },
        { status: 409 }
      );
    }

    // 2. Check if this specific slot is already booked
    const existingSlot = await prisma.appointment.findUnique({
      where: {
        scheduledDate_slotIndex: {
          scheduledDate,
          slotIndex: slotNum,
        },
      },
    });

    if (existingSlot && existingSlot.status !== 'CANCELLED') {
      return NextResponse.json(
        { error: 'This time slot is already reserved. Please select another slot.' },
        { status: 409 }
      );
    }

    const year = new Date().getFullYear();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const appointmentRef = `SAP-APT-${year}-${randomSuffix}`;
    const meetingLink = `https://meet.google.com/sap-${randomSuffix.toString().slice(0, 3)}-${randomSuffix.toString().slice(3)}`;

    const appointment = await prisma.appointment.create({
      data: {
        appointmentRef,
        clientName,
        email,
        phone,
        companyName: companyName || null,
        serviceInterest: serviceInterest || 'General Technical Consultation',
        clientTimezone: clientTimezone || 'Asia/Kolkata',
        scheduledDate,
        slotIndex: slotNum,
        istTimeSlot: istTimeSlot || '10:00 AM - 11:00 AM IST',
        clientTimeSlot: clientTimeSlot || istTimeSlot || '10:00 AM - 11:00 AM IST',
        status: 'BOOKED',
        meetingLink,
      },
    });

    // Send confirmation email (Safe non-blocking)
    try {
      await sendBrandedEmail({
        to: email,
        subject: `Appointment Confirmed: Strategy Consultation [${appointmentRef}] - SapCod`,
        html: `
          <h2>Strategy Consultation Confirmed</h2>
          <p>Dear ${clientName},</p>
          <p>Your 1-on-1 strategy consultation with SapCod senior IT architects has been confirmed.</p>
          <div style="background:#0f172a; padding:18px; border-radius:10px; color:#e2e8f0; margin:18px 0; border:1px solid #339966;">
            <p style="margin:0 0 6px;"><strong>Reference:</strong> ${appointmentRef}</p>
            <p style="margin:0 0 6px;"><strong>Date:</strong> ${scheduledDate}</p>
            <p style="margin:0 0 6px;"><strong>Your Local Time:</strong> ${clientTimeSlot} (${clientTimezone})</p>
            <p style="margin:0 0 6px;"><strong>IST Time:</strong> ${istTimeSlot}</p>
            <p style="margin:0 0 6px;"><strong>Service:</strong> ${serviceInterest || 'Technical Consultation'}</p>
            <p style="margin:12px 0 0;"><strong>Google Meet Link:</strong> <a href="${meetingLink}" style="color:#38bdf8;">${meetingLink}</a></p>
          </div>
          <p>Please have any technical specifications or current architectural questions ready. We look forward to meeting with you.</p>
          <p>Best regards,<br/><strong>SapCod Engineering Solutions Team</strong><br/>info@sapcod.com</p>
        `,
      });

      // Internal team alert to info@sapcod.com
      await sendAdminLeadAlert({
        type: `Meeting Scheduled: ${serviceInterest || 'Strategy Call'}`,
        senderName: clientName,
        senderEmail: email,
        senderPhone: phone || undefined,
        details: `Appointment Ref: ${appointmentRef}\nDate: ${scheduledDate} | Slot: ${istTimeSlot}\nMeet Link: ${meetingLink}`,
      });

      // Central Workflow Automation (WF-006: Meeting Scheduling)
      await executeWorkflow({
        workflowId: 'WF-006',
        workflowName: 'Strategy Consultation Scheduled',
        triggerType: 'EVENT',
        payload: {
          appointmentRef,
          clientName,
          email,
          phone,
          scheduledDate,
          istTimeSlot,
          meetingLink,
          serviceInterest,
        },
      });
    } catch (mailErr) {
      console.warn('Appointment confirmation email dispatch skipped:', mailErr);
    }

    return NextResponse.json({
      success: true,
      appointment,
      message: 'Appointment successfully booked!',
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    console.error('Appointment booking error:', msg);
    return NextResponse.json(
      { error: 'Failed to book appointment. Please try again.' },
      { status: 500 }
    );
  }
}
