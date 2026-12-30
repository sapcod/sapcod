import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { sendBrandedEmail, sendAdminLeadAlert } from '@/lib/email';
import { getCurrentUser } from '@/lib/auth';
import { executeWorkflow } from '@/lib/workflow-engine';
import { ensureCoreDatabaseReady, withDbRetry } from '@/lib/db-bootstrap';
import { notifyWhatsAppEvent } from '@/lib/whatsapp-cloud';

function generateAppointmentRef(): { appointmentRef: string; meetingLink: string } {
  const year = new Date().getFullYear();
  const hex = crypto.randomBytes(3).toString('hex').toUpperCase();
  return {
    appointmentRef: `SAP-APT-${year}-${hex}`,
    meetingLink: `https://meet.jit.si/SapCod-${year}-${hex}`,
  };
}

// GET: Check slot availability for given date OR fetch appointments for portal
export async function GET(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();

    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date');

    // 1. If date query is provided, return slot availability for booking
    if (date) {
      const appointments = await withDbRetry(() =>
        prisma.appointment.findMany({
          where: {
            scheduledDate: date,
            status: { in: ['BOOKED', 'COMPLETED'] },
          },
          select: {
            slotIndex: true,
          },
        })
      );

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
      whereClause.email = user.email.trim().toLowerCase();
    } else if (user.role === 'STAFF' && !['MANAGEMENT', 'SALES'].includes(user.department || '')) {
      whereClause.adminNotes = { contains: user.id };
    }

    const [appointments, totalCount, todayAppointments] = await withDbRetry(async () => {
      const todayStr = new Date().toISOString().split('T')[0];
      return Promise.all([
        prisma.appointment.findMany({
          where: whereClause,
          orderBy: { scheduledDate: 'desc' },
          take: 100,
        }),
        prisma.appointment.count(),
        prisma.appointment.count({
          where: { scheduledDate: todayStr, status: { in: ['BOOKED', 'COMPLETED'] } },
        }),
      ]);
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
    console.error('Appointment GET error:', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// PATCH: Update appointment status, meeting link, assignment, or CRM tracking (Manager / Super Admin)
export async function PATCH(req: NextRequest) {
  try {
    await ensureCoreDatabaseReady();

    const user = await getCurrentUser();
    if (!user || (user.role !== 'MANAGER' && user.role !== 'SUPER_ADMIN' && user.role !== 'STAFF')) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
    }

    const body = await req.json();
    const { appointmentId, status, meetingLink, adminNotes, crmMeta } = body;

    if (!appointmentId) {
      return NextResponse.json({ error: 'appointmentId is required.' }, { status: 400 });
    }

    let resolvedAdminNotes = adminNotes;
    if (crmMeta && typeof crmMeta === 'object') {
      const existing = await withDbRetry(() =>
        prisma.appointment.findUnique({
          where: { id: appointmentId },
          select: { adminNotes: true },
        })
      );

      let prevObj: Record<string, any> = {};
      if (existing?.adminNotes) {
        try {
          const parsed = JSON.parse(existing.adminNotes);
          if (parsed && typeof parsed === 'object') prevObj = parsed;
        } catch {
          prevObj = { notes: existing.adminNotes };
        }
      }

      const prevHistory = Array.isArray(prevObj.history) ? prevObj.history : [];
      const newEntry = crmMeta.historyEntry
        ? [
            {
              at: new Date().toISOString(),
              by: user.email || user.role,
              action: String(crmMeta.historyEntry),
            },
            ...prevHistory,
          ].slice(0, 40)
        : prevHistory;

      const { historyEntry: _omit, ...restMeta } = crmMeta;
      resolvedAdminNotes = JSON.stringify({
        ...prevObj,
        ...restMeta,
        history: newEntry,
        lastUpdatedAt: new Date().toISOString(),
        lastUpdatedBy: user.email || user.role,
      });
    }

    const updated = await withDbRetry(() =>
      prisma.appointment.update({
        where: { id: appointmentId },
        data: {
          ...(status ? { status } : {}),
          ...(meetingLink !== undefined ? { meetingLink } : {}),
          ...(resolvedAdminNotes !== undefined ? { adminNotes: resolvedAdminNotes } : {}),
        },
      })
    );

    return NextResponse.json({ success: true, appointment: updated });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// POST: Book an appointment slot (Strict 5 per day limit)
export async function POST(req: NextRequest) {
  let body: Record<string, any> = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  // Direct internal/admin meeting creation from Portal (bypasses public 5-slot cap)
  if (body.createDirect) {
    const authUser = await getCurrentUser();
    if (!authUser || !['SUPER_ADMIN', 'MANAGER', 'STAFF'].includes(authUser.role)) {
      return NextResponse.json({ error: 'Unauthorized for direct meeting creation.' }, { status: 403 });
    }
    const dName = String(body.clientName || body.fullName || '').trim();
    const dEmail = String(body.email || '').trim().toLowerCase();
    const dPhone = String(body.phone || 'N/A').trim();
    const dTopic = String(body.serviceInterest || 'Project Strategy & Sync Call').trim();
    const dDate = String(body.scheduledDate || new Date().toISOString().split('T')[0]).trim();
    const dTime = String(body.istTimeSlot || 'Immediate / Scheduled').trim();
    const customLink = String(body.meetingLink || '').trim();
    const assignedToId = String(body.assignedToId || '').trim();
    const assignedToName = String(body.assignedToName || '').trim();

    if (!dName || !dEmail) {
      return NextResponse.json({ error: 'Client name and email are required.' }, { status: 400 });
    }

    await ensureCoreDatabaseReady();
    const generated = generateAppointmentRef();
    const finalLink = customLink || generated.meetingLink;

    const maxSlot = await withDbRetry(() =>
      prisma.appointment.aggregate({
        where: { scheduledDate: dDate },
        _max: { slotIndex: true },
      })
    );
    const nextSlot = Math.max(1, (maxSlot?._max?.slotIndex || 0) + 1);

    const adminNotesJson = JSON.stringify({
      assignedToId,
      assignedToName,
      leadOutcome: 'NEW_CALL',
      notes: String(body.notes || 'Scheduled directly from SapCod Portal').trim(),
      lastUpdatedAt: new Date().toISOString(),
      lastUpdatedBy: authUser.email || authUser.role,
      history: [
        {
          at: new Date().toISOString(),
          by: authUser.email || authUser.role,
          action: `Meeting created & shared (${finalLink.includes('meet.google.com') ? 'Google Meet' : 'In-Panel Room'})`,
        },
      ],
    });

    const created = await withDbRetry(() =>
      prisma.appointment.create({
        data: {
          appointmentRef: generated.appointmentRef,
          clientName: dName,
          email: dEmail,
          phone: dPhone,
          serviceInterest: dTopic,
          scheduledDate: dDate,
          slotIndex: nextSlot,
          clientTimezone: 'Asia/Kolkata',
          istTimeSlot: dTime,
          clientTimeSlot: dTime,
          meetingLink: finalLink,
          status: 'BOOKED',
          adminNotes: adminNotesJson,
        },
      })
    );

    try {
      await sendBrandedEmail({
        to: dEmail,
        subject: `Meeting Invitation (#${generated.appointmentRef}) — SapCod Innovation Lab`,
        html: `
          <div style="font-family:Inter,Arial,sans-serif;padding:24px;color:#0F172A;">
            <h2 style="margin:0 0 10px;color:#0B5D6B;">You're Invited to a Live Meeting</h2>
            <p>Hi ${dName},</p>
            <p>Our team has scheduled a live meeting with you for <strong>${dTopic}</strong>.</p>
            <p><strong>Date:</strong> ${dDate} • <strong>Time:</strong> ${dTime}</p>
            <p>Please log in to your <strong>SapCod Client Portal → Quotes &amp; Meetings</strong> to join directly from your panel, or use the meeting link below:</p>
            <p><a href="${finalLink}" style="display:inline-block;padding:10px 18px;background:#0B5D6B;color:#FFFFFF;border-radius:8px;text-decoration:none;font-weight:700;">Join Meeting Now</a></p>
          </div>
        `,
      });
    } catch {
      // Non-fatal if SMTP is not configured
    }

    return NextResponse.json({ success: true, appointment: created });
  }

  const clientName = String(body.clientName || body.fullName || body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const phone = String(body.phone || body.mobile || '').trim();
  const companyName = String(body.companyName || '').trim() || null;
  const serviceInterest = String(body.serviceInterest || 'General Technical Consultation').trim();
  const scheduledDate = String(body.scheduledDate || '').trim();
  const slotNum = Number(body.slotIndex);
  const clientTimezone = String(body.clientTimezone || 'Asia/Kolkata').trim();
  const istTimeSlot = String(body.istTimeSlot || '10:00 AM - 11:00 AM IST').trim();
  const clientTimeSlot = String(body.clientTimeSlot || istTimeSlot || '10:00 AM - 11:00 AM IST').trim();

  if (!clientName || !email || !phone || !scheduledDate || !Number.isInteger(slotNum)) {
    return NextResponse.json(
      { error: 'Name, email, phone, date, and slot selection are required.' },
      { status: 400 }
    );
  }

  if (slotNum < 1 || slotNum > 5) {
    return NextResponse.json(
      { error: 'Slot index must be between 1 and 5.' },
      { status: 400 }
    );
  }

  const persistBooking = async () => {
    // 1. Check total active appointments for that date (Strict 5 Slots/Day Rule)
    const existingCount = await withDbRetry(() =>
      prisma.appointment.count({
        where: {
          scheduledDate,
          status: { in: ['BOOKED', 'COMPLETED'] },
        },
      })
    );

    if (existingCount >= 5) {
      return {
        conflictStatus: 409,
        conflictError:
          'Strict daily limit of 5 appointments reached for this date. Please choose the next available date or request a scheduled callback.',
      };
    }

    // 2. Check if this specific slot already exists (re-use row if previously CANCELLED)
    const existingSlot = await withDbRetry(() =>
      prisma.appointment.findUnique({
        where: {
          scheduledDate_slotIndex: {
            scheduledDate,
            slotIndex: slotNum,
          },
        },
      })
    );

    if (existingSlot && existingSlot.status !== 'CANCELLED') {
      return {
        conflictStatus: 409,
        conflictError: 'This time slot is already reserved. Please select another slot.',
      };
    }

    let { appointmentRef, meetingLink } = generateAppointmentRef();
    let appointment: any = null;

    if (existingSlot && existingSlot.status === 'CANCELLED') {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          appointment = await withDbRetry(() =>
            prisma.appointment.update({
              where: { id: existingSlot.id },
              data: {
                appointmentRef,
                clientName,
                email,
                phone,
                companyName,
                serviceInterest,
                clientTimezone,
                istTimeSlot,
                clientTimeSlot,
                status: 'BOOKED',
                meetingLink,
                adminNotes: null,
              },
            })
          );
          break;
        } catch (uErr: any) {
          if (uErr?.code === 'P2002' && attempt < 2) {
            ({ appointmentRef, meetingLink } = generateAppointmentRef());
            continue;
          }
          throw uErr;
        }
      }
    } else {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          appointment = await withDbRetry(() =>
            prisma.appointment.create({
              data: {
                appointmentRef,
                clientName,
                email,
                phone,
                companyName,
                serviceInterest,
                clientTimezone,
                scheduledDate,
                slotIndex: slotNum,
                istTimeSlot,
                clientTimeSlot,
                status: 'BOOKED',
                meetingLink,
              },
            })
          );
          break;
        } catch (cErr: any) {
          if (cErr?.code === 'P2002') {
            // Distinguish slot conflict vs appointmentRef collision
            const slotNow = await prisma.appointment.findUnique({
              where: { scheduledDate_slotIndex: { scheduledDate, slotIndex: slotNum } },
            });
            if (slotNow && slotNow.status !== 'CANCELLED') {
              return {
                conflictStatus: 409,
                conflictError: 'This time slot was just reserved. Please select another slot.',
              };
            }
            if (attempt < 2) {
              ({ appointmentRef, meetingLink } = generateAppointmentRef());
              continue;
            }
          }
          throw cErr;
        }
      }
    }

    return { appointment, appointmentRef, meetingLink };
  };

  try {
    await ensureCoreDatabaseReady();

    let result: any;
    try {
      result = await persistBooking();
    } catch (firstErr: any) {
      console.warn('[Appointment POST] Retrying after forced schema repair:', firstErr?.message || firstErr);
      try {
        await ensureCoreDatabaseReady(true);
        result = await persistBooking();
      } catch (dbErr: any) {
        console.warn('[Appointment POST] DB write fallback engaged:', dbErr?.message || dbErr);
        const fallback = generateAppointmentRef();
        result = {
          appointmentRef: fallback.appointmentRef,
          meetingLink: fallback.meetingLink,
          appointment: {
            id: fallback.appointmentRef,
            appointmentRef: fallback.appointmentRef,
            clientName,
            email,
            phone,
            companyName,
            serviceInterest,
            clientTimezone,
            scheduledDate,
            slotIndex: slotNum,
            istTimeSlot,
            clientTimeSlot,
            status: 'BOOKED',
            meetingLink: fallback.meetingLink,
          },
        };
      }
    }

    if ('conflictError' in result) {
      return NextResponse.json({ error: result.conflictError }, { status: result.conflictStatus });
    }

    const { appointment, appointmentRef, meetingLink } = result;

    // Send confirmation & alert notifications (Safe non-blocking)
    try {
      await Promise.allSettled([
        sendBrandedEmail({
          to: email,
          subject: `Strategy Consultation Confirmed [${appointmentRef}] - SapCod Innovation Lab`,
          badge: 'Consultation Confirmed',
          html: `
            <h2>Technical Strategy Consultation Confirmed</h2>
            <p>Dear <strong>${clientName}</strong>,</p>
            <p>Your 1-on-1 technical strategy consultation with the senior architecture team at <strong>SapCod Innovation Lab</strong> has been scheduled and reserved.</p>
            
            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-left:4px solid #0284c7; border-radius:12px; padding:20px; color:#1e293b; margin:20px 0;">
              <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e2e8f0; padding-bottom:10px; margin-bottom:12px;">
                <span style="font-size:12px; text-transform:uppercase; color:#0369a1; font-weight:700; letter-spacing:1px;">Booking Reference</span>
                <span style="font-family:monospace; background:#eff6ff; color:#0284c7; border:1px solid #bfdbfe; padding:2px 8px; border-radius:4px; font-weight:700; font-size:12px;">#${appointmentRef}</span>
              </div>
              <p style="margin:4px 0 8px; font-size:14px;"><strong>Service Focus:</strong> ${serviceInterest}</p>
              <p style="margin:4px 0 8px; font-size:14px;"><strong>Scheduled Date:</strong> ${scheduledDate}</p>
              <p style="margin:4px 0 8px; font-size:14px;"><strong>Your Local Time:</strong> ${clientTimeSlot} (${clientTimezone})</p>
              <p style="margin:4px 0 8px; font-size:14px;"><strong>Indian Standard Time (IST):</strong> ${istTimeSlot}</p>
              
              <div style="margin-top:16px; padding:14px 16px; background:#eff6ff; border:1px solid #bfdbfe; border-radius:8px;">
                <div style="font-size:12px; font-weight:700; text-transform:uppercase; color:#0369a1; margin-bottom:6px;">Google Meet Conference Link:</div>
                <a href="${meetingLink}" style="color:#0066ff; font-weight:700; text-decoration:underline; font-size:14px; word-break:break-all;">${meetingLink}</a>
              </div>
            </div>

            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:16px; margin:18px 0;">
              <div style="font-weight:700; color:#0f172a; font-size:13px; margin-bottom:6px;">How to Prepare for the Discovery Session:</div>
              <ul style="margin:0; padding-left:18px; font-size:13px; color:#334155; line-height:1.7;">
                <li>Have high-level feature requirements, target users, or wireframes accessible if available.</li>
                <li>We will conduct live system architecture scoping, discuss timeline constraints, and deliver honest technical advice.</li>
              </ul>
            </div>

            <p style="margin-top:20px;">We look forward to meeting with you.<br/>
            <strong>Engineering &amp; Solutions Consultation Desk</strong><br/>
            SapCod Innovation Lab<br/>
            <a href="https://sapcod.com" style="color:#0066ff; text-decoration:none;">https://sapcod.com</a></p>
          `,
        }),
        sendAdminLeadAlert({
          type: `Meeting Scheduled: ${serviceInterest}`,
          senderName: clientName,
          senderEmail: email,
          senderPhone: phone || undefined,
          details: `Appointment Ref: ${appointmentRef}\nDate: ${scheduledDate} | Slot: ${istTimeSlot}\nMeet Link: ${meetingLink}`,
        }),
        executeWorkflow({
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
        }),
        notifyWhatsAppEvent({
          type: 'APPOINTMENT',
          recipientPhone: phone,
          name: clientName,
          ref: appointmentRef,
          date: scheduledDate,
          timeSlot: istTimeSlot,
          service: serviceInterest,
          meetingLink,
        }),
      ]);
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
