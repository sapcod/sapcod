/**
 * SapCod Innovation Lab — Appointment Reminder Engine
 * Reliable, persistent, restart-safe background scheduler for 24h & 2h consultation reminders.
 * Hardened with concurrency-safe claim/lease acquisition and bounded retry backoff.
 */

import prisma from './prisma';
import { sendBrandedEmail } from './email';
import { convertSlotToClientTime, IST_SLOTS } from './timezone';
import { ensureCoreDatabaseReady } from './db-bootstrap';

export interface ReminderProcessMetrics {
  totalChecked: number;
  eligibleCount: number;
  sent24h: number;
  sent2h: number;
  skippedCount: number;
  failedCount: number;
  dryRun?: boolean;
  errors: string[];
}

export const MAX_REMINDER_ATTEMPTS = 3;
export const REMINDER_LEASE_DURATION_MS = 5 * 60 * 1000; // 5-minute lease timeout
export const REMINDER_RETRY_BACKOFF_MS = 5 * 60 * 1000;  // 5-minute cooldown between retries

export interface ReminderClaim {
  logId: string;
  attemptCount: number;
}

/**
 * Computes exact UTC Date when the appointment starts based on scheduledDate and slotIndex
 */
export function getAppointmentStartTimeUtc(scheduledDate: string, slotIndex: number): Date {
  const slot = IST_SLOTS.find((s) => s.slotIndex === slotIndex) || IST_SLOTS[0];
  const [year, month, day] = scheduledDate.split('-').map(Number);

  // IST is UTC+5:30.
  // Convert IST start hour/minute to UTC
  let utcMinutes = slot.startMinuteIST - 30;
  let utcHours = slot.startHourIST - 5;
  if (utcMinutes < 0) {
    utcMinutes += 60;
    utcHours -= 1;
  }

  return new Date(Date.UTC(year, month - 1, day, utcHours, utcMinutes, 0));
}

/**
 * Concurrency-safe atomic lease acquisition before external email dispatch.
 * Guarantees that only ONE worker can claim a reminder slot at any given time.
 * Automatically recovers from crashed workers with expired leases.
 */
export async function acquireReminderClaim(
  appointmentId: string,
  reminderType: 'REMINDER_24H' | 'REMINDER_2H',
  scheduledDate: string,
  slotIndex: number,
  recipientEmail: string,
  now: Date = new Date(),
  customLeaseDurationMs: number = REMINDER_LEASE_DURATION_MS,
  customBackoffMs: number = REMINDER_RETRY_BACKOFF_MS
): Promise<ReminderClaim | null> {
  const leaseExpiresAt = new Date(now.getTime() + customLeaseDurationMs);

  // 1. Check if an existing record exists for this specific reminder slot
  const existing = await prisma.appointmentReminderLog.findUnique({
    where: {
      appointmentId_reminderType_scheduledDate_slotIndex: {
        appointmentId,
        reminderType,
        scheduledDate,
        slotIndex,
      },
    },
  });

  if (!existing) {
    // First attempt: atomically insert a PROCESSING claim
    try {
      const created = await prisma.appointmentReminderLog.create({
        data: {
          appointmentId,
          reminderType,
          recipientEmail,
          scheduledDate,
          slotIndex,
          status: 'PROCESSING',
          attemptCount: 1,
          leaseExpiresAt,
          sentAt: now,
        },
      });
      return { logId: created.id, attemptCount: 1 };
    } catch (err: any) {
      // P2002: Another concurrent worker created the claim simultaneously
      if (err.code === 'P2002') {
        return null;
      }
      throw err;
    }
  }

  // Terminal state: already successfully dispatched
  if (existing.status === 'SENT') {
    return null;
  }

  // Active lease check: another worker is actively processing
  if (existing.status === 'PROCESSING') {
    if (existing.leaseExpiresAt && existing.leaseExpiresAt.getTime() > now.getTime()) {
      return null; // Valid active lease held by another worker
    }
    // Expired lease (e.g. previous worker crashed mid-flight)
    if (existing.attemptCount >= MAX_REMINDER_ATTEMPTS) {
      return null; // Bounded attempt limit reached
    }

    try {
      const updated = await prisma.appointmentReminderLog.update({
        where: { id: existing.id },
        data: {
          status: 'PROCESSING',
          leaseExpiresAt,
          attemptCount: { increment: 1 },
        },
      });
      return { logId: updated.id, attemptCount: updated.attemptCount };
    } catch {
      return null;
    }
  }

  // Failed state: verify retry attempt limits and backoff cooldown
  if (existing.status === 'FAILED') {
    if (existing.attemptCount >= MAX_REMINDER_ATTEMPTS) {
      return null; // Exceeded maximum retry attempts
    }

    const lastAttemptTime = existing.updatedAt ? existing.updatedAt.getTime() : existing.sentAt.getTime();
    if (now.getTime() - lastAttemptTime < customBackoffMs) {
      return null; // In backoff cooldown window
    }

    try {
      const updated = await prisma.appointmentReminderLog.update({
        where: { id: existing.id },
        data: {
          status: 'PROCESSING',
          leaseExpiresAt,
          attemptCount: { increment: 1 },
        },
      });
      return { logId: updated.id, attemptCount: updated.attemptCount };
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * Core reminder processing function
 * Evaluates active appointments and sends persistent, duplicate-safe 24h and 2h reminders.
 */
export async function processAppointmentReminders(options?: {
  now?: Date;
  dryRun?: boolean;
}): Promise<ReminderProcessMetrics> {
  const now = options?.now || new Date();
  const dryRun = Boolean(options?.dryRun);

  const metrics: ReminderProcessMetrics = {
    totalChecked: 0,
    eligibleCount: 0,
    sent24h: 0,
    sent2h: 0,
    skippedCount: 0,
    failedCount: 0,
    dryRun,
    errors: [],
  };

  try {
    await ensureCoreDatabaseReady();
    // 1. Fetch all appointments that are active (BOOKED or RESCHEDULED)
    // Completed, cancelled, or no-show appointments are strictly excluded
    const activeAppointments = await prisma.appointment.findMany({
      where: {
        status: { in: ['BOOKED', 'RESCHEDULED'] },
      },
      include: {
        reminderLogs: true,
      },
    });

    metrics.totalChecked = activeAppointments.length;

    for (const apt of activeAppointments) {
      // Validate customer email
      if (!apt.email || !apt.email.includes('@')) {
        metrics.skippedCount++;
        continue;
      }

      const appointmentStartTime = getAppointmentStartTimeUtc(apt.scheduledDate, apt.slotIndex);
      const msUntilStart = appointmentStartTime.getTime() - now.getTime();

      // If appointment is already in the past, skip
      if (msUntilStart <= 0) {
        metrics.skippedCount++;
        continue;
      }

      const hoursUntilStart = msUntilStart / (1000 * 60 * 60);

      // Check timezone converted display time for the client
      const timeInfo = convertSlotToClientTime(
        apt.scheduledDate,
        apt.slotIndex,
        apt.clientTimezone || 'Asia/Kolkata'
      );

      // ----------------------------------------------------------------------
      // 24-HOUR REMINDER EVALUATION
      // ----------------------------------------------------------------------
      // Window: Between 2 hours and 25 hours before meeting
      // Rule: Appointment must have been booked before the 24-hour mark arrived
      const bookingTimestamp = apt.createdAt.getTime();
      const mark24h = appointmentStartTime.getTime() - 24 * 60 * 60 * 1000;
      const isEligibleFor24h =
        hoursUntilStart <= 25 &&
        hoursUntilStart > 2.5 &&
        bookingTimestamp <= mark24h + 30 * 60 * 1000; // Allow 30m grace

      if (isEligibleFor24h) {
        const existingLog24h = apt.reminderLogs.find(
          (log) =>
            log.reminderType === 'REMINDER_24H' &&
            log.scheduledDate === apt.scheduledDate &&
            log.slotIndex === apt.slotIndex
        );

        const canProcess24h =
          !existingLog24h ||
          (existingLog24h.status === 'FAILED' && existingLog24h.attemptCount < MAX_REMINDER_ATTEMPTS) ||
          (existingLog24h.status === 'PROCESSING' && existingLog24h.leaseExpiresAt && existingLog24h.leaseExpiresAt.getTime() <= now.getTime());

        if (canProcess24h) {
          metrics.eligibleCount++;

          if (!dryRun) {
            // Concurrency-safe atomic lease acquisition
            const claim = await acquireReminderClaim(
              apt.id,
              'REMINDER_24H',
              apt.scheduledDate,
              apt.slotIndex,
              apt.email,
              now
            );

            if (claim) {
              try {
                const emailResult = await sendBrandedEmail({
                  to: apt.email,
                  subject: `Reminder: Your Strategy Consultation Tomorrow [${apt.appointmentRef}] - SapCod`,
                  html: `
                    <h2>Consultation Reminder — Tomorrow</h2>
                    <p>Dear ${apt.clientName},</p>
                    <p>This is a reminder that your 1-on-1 strategy consultation with SapCod Senior Solutions Architects is scheduled for tomorrow.</p>
                    <div style="background:#f8fafc; padding:18px; border-radius:10px; color:#1e293b; margin:18px 0; border:1px solid #e2e8f0; border-left:4px solid #0066ff;">
                      <p style="margin:0 0 6px;"><strong>Reference:</strong> ${apt.appointmentRef}</p>
                      <p style="margin:0 0 6px;"><strong>Date:</strong> ${apt.scheduledDate}</p>
                      <p style="margin:0 0 6px;"><strong>Your Local Time:</strong> ${apt.clientTimeSlot || timeInfo.clientDisplay} (${apt.clientTimezone})</p>
                      <p style="margin:0 0 6px;"><strong>IST Time:</strong> ${apt.istTimeSlot || timeInfo.istDisplay}</p>
                      <p style="margin:0 0 6px;"><strong>Focus Service:</strong> ${apt.serviceInterest || 'Technical Consultation'}</p>
                      ${apt.meetingLink ? `<p style="margin:12px 0 0;"><strong>Google Meet URL:</strong> <a href="${apt.meetingLink}" style="color:#38bdf8;">${apt.meetingLink}</a></p>` : ''}
                    </div>
                    <p>Need to reschedule? Please contact us at <a href="mailto:info@sapcod.com">info@sapcod.com</a> at least 4 hours in advance.</p>
                    <p>Best regards,<br/><strong>SapCod Engineering Solutions Team</strong><br/>info@sapcod.com</p>
                  `,
                });

                if (emailResult.success) {
                  await prisma.appointmentReminderLog.update({
                    where: { id: claim.logId },
                    data: {
                      status: 'SENT',
                      messageId: emailResult.messageId || null,
                      errorMessage: null,
                      leaseExpiresAt: null,
                      sentAt: new Date(),
                    },
                  });
                  metrics.sent24h++;
                } else {
                  await prisma.appointmentReminderLog.update({
                    where: { id: claim.logId },
                    data: {
                      status: 'FAILED',
                      errorMessage: emailResult.error || 'SMTP delivery failure',
                      leaseExpiresAt: null,
                    },
                  });
                  metrics.failedCount++;
                  metrics.errors.push(`24h email send failed for ${apt.appointmentRef}: ${emailResult.error}`);
                }
              } catch (err: any) {
                await prisma.appointmentReminderLog.update({
                  where: { id: claim.logId },
                  data: {
                    status: 'FAILED',
                    errorMessage: err.message,
                    leaseExpiresAt: null,
                  },
                }).catch(() => {});
                metrics.failedCount++;
                metrics.errors.push(`24h reminder error for ${apt.appointmentRef}: ${err.message}`);
              }
            } else {
              metrics.skippedCount++;
            }
          } else {
            metrics.sent24h++;
          }
        }
      }

      // ----------------------------------------------------------------------
      // 2-HOUR REMINDER EVALUATION
      // ----------------------------------------------------------------------
      // Window: Between 0 and 2.5 hours before meeting
      // Rule: Appointment must have been booked before the 2-hour mark arrived
      const mark2h = appointmentStartTime.getTime() - 2 * 60 * 60 * 1000;
      const isEligibleFor2h =
        hoursUntilStart <= 2.5 &&
        hoursUntilStart > 0 &&
        bookingTimestamp <= mark2h + 15 * 60 * 1000; // Allow 15m grace

      if (isEligibleFor2h) {
        const existingLog2h = apt.reminderLogs.find(
          (log) =>
            log.reminderType === 'REMINDER_2H' &&
            log.scheduledDate === apt.scheduledDate &&
            log.slotIndex === apt.slotIndex
        );

        const canProcess2h =
          !existingLog2h ||
          (existingLog2h.status === 'FAILED' && existingLog2h.attemptCount < MAX_REMINDER_ATTEMPTS) ||
          (existingLog2h.status === 'PROCESSING' && existingLog2h.leaseExpiresAt && existingLog2h.leaseExpiresAt.getTime() <= now.getTime());

        if (canProcess2h) {
          metrics.eligibleCount++;

          if (!dryRun) {
            // Concurrency-safe atomic lease acquisition
            const claim = await acquireReminderClaim(
              apt.id,
              'REMINDER_2H',
              apt.scheduledDate,
              apt.slotIndex,
              apt.email,
              now
            );

            if (claim) {
              try {
                const emailResult = await sendBrandedEmail({
                  to: apt.email,
                  subject: `Starting Soon: Your Strategy Consultation in 2 Hours [${apt.appointmentRef}] - SapCod`,
                  html: `
                    <h2>Consultation Starting in ~2 Hours</h2>
                    <p>Dear ${apt.clientName},</p>
                    <p>Your 1-on-1 strategy consultation with SapCod Senior Solutions Architects begins in approximately two hours.</p>
                    <div style="background:#f8fafc; padding:18px; border-radius:10px; color:#1e293b; margin:18px 0; border:1px solid #e2e8f0; border-left:4px solid #10b981;">
                      <p style="margin:0 0 6px;"><strong>Reference:</strong> ${apt.appointmentRef}</p>
                      <p style="margin:0 0 6px;"><strong>Scheduled Date:</strong> ${apt.scheduledDate}</p>
                      <p style="margin:0 0 6px;"><strong>Your Local Time:</strong> ${apt.clientTimeSlot || timeInfo.clientDisplay} (${apt.clientTimezone})</p>
                      <p style="margin:0 0 6px;"><strong>IST Time:</strong> ${apt.istTimeSlot || timeInfo.istDisplay}</p>
                      ${apt.meetingLink ? `<p style="margin:12px 0 0;"><strong>Join via Google Meet:</strong> <a href="${apt.meetingLink}" style="color:#38bdf8;">${apt.meetingLink}</a></p>` : ''}
                    </div>
                    <p>Please ensure you are in a quiet environment and have any technical briefs or code repositories ready to share.</p>
                    <p>Best regards,<br/><strong>SapCod Engineering Solutions Team</strong><br/>info@sapcod.com</p>
                  `,
                });

                if (emailResult.success) {
                  await prisma.appointmentReminderLog.update({
                    where: { id: claim.logId },
                    data: {
                      status: 'SENT',
                      messageId: emailResult.messageId || null,
                      errorMessage: null,
                      leaseExpiresAt: null,
                      sentAt: new Date(),
                    },
                  });
                  metrics.sent2h++;
                } else {
                  await prisma.appointmentReminderLog.update({
                    where: { id: claim.logId },
                    data: {
                      status: 'FAILED',
                      errorMessage: emailResult.error || 'SMTP delivery failure',
                      leaseExpiresAt: null,
                    },
                  });
                  metrics.failedCount++;
                  metrics.errors.push(`2h email send failed for ${apt.appointmentRef}: ${emailResult.error}`);
                }
              } catch (err: any) {
                await prisma.appointmentReminderLog.update({
                  where: { id: claim.logId },
                  data: {
                    status: 'FAILED',
                    errorMessage: err.message,
                    leaseExpiresAt: null,
                  },
                }).catch(() => {});
                metrics.failedCount++;
                metrics.errors.push(`2h reminder error for ${apt.appointmentRef}: ${err.message}`);
              }
            } else {
              metrics.skippedCount++;
            }
          } else {
            metrics.sent2h++;
          }
        }
      }
    }
  } catch (err: any) {
    metrics.errors.push(`Database or query exception during reminder run: ${err.message}`);
  }

  return metrics;
}
