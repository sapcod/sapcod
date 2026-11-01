# SAPCOD INNOVATION LAB — PHASE 5
# DATABASE SCHEMA & APPOINTMENT SCHEDULER AUDIT

**Review Date:** November 1, 2026  
**Auditor:** Principal Backend & Database Architect  
**Scope:** SQLite Persistence, Prisma ORM Models, Foreign Keys, Concurrency, Scheduler Timing, Timezones, and Retry Mechanics

---

## 1. DATABASE SCHEMA AUDIT (`prisma/schema.prisma`)

### 1.1 `AppointmentReminderLog` Model Architecture
```prisma
model AppointmentReminderLog {
  id             String      @id @default(uuid())
  appointmentId  String
  appointment    Appointment @relation(fields: [appointmentId], references: [id], onDelete: Cascade)
  reminderType   String      // "REMINDER_24H" | "REMINDER_2H"
  recipientEmail String
  scheduledDate  String      // Snapshot of date when reminder sent
  slotIndex      Int         // Snapshot of slotIndex when reminder sent
  status         String      @default("SENT") // "SENT" | "FAILED"
  messageId      String?
  errorMessage   String?
  attemptCount   Int         @default(1)
  sentAt         DateTime    @default(now())

  @@unique([appointmentId, reminderType, scheduledDate, slotIndex])
  @@index([appointmentId, reminderType])
  @@index([sentAt])
}
```

### 1.2 Verification Checklist:
- **Foreign Key & Deletion Behavior:** Linked to `Appointment(id)` with `onDelete: Cascade`. If an appointment is pruned or purged from the database, all corresponding reminder logs are safely removed without orphan rows. (PASS)
- **Compound Unique Constraint:** `@@unique([appointmentId, reminderType, scheduledDate, slotIndex])`. Guarantees that at the database engine level, an appointment cannot have multiple reminder logs for the same reminder type on the same scheduled date and slot index. (PASS)
- **Rescheduled Appointment Compatibility:** Because `scheduledDate` and `slotIndex` are part of the unique compound key, if a client reschedules their consultation to a new date or slot, reminders for the new session are permitted. (PASS)
- **Indexes:**
  - Compound unique constraint automatically creates a primary composite B-tree index.
  - `@@index([appointmentId, reminderType])` accelerates per-appointment log checks.
  - `@@index([sentAt])` enables efficient date-range administrative telemetry and auditing.

---

## 2. APPOINTMENT REMINDER ENGINE AUDIT (`src/lib/appointment-reminders.ts`)

### 2.1 Timezone & Slot Calculations (`getAppointmentStartTimeUtc`)
- **Mapping:**
  - Slot 1 (10:00 AM IST) = 04:30 UTC
  - Slot 2 (12:00 PM IST) = 06:30 UTC
  - Slot 3 (02:30 PM IST) = 09:00 UTC
  - Slot 4 (04:30 PM IST) = 11:00 UTC
  - Slot 5 (06:30 PM IST) = 13:00 UTC
- **Timezone Drift:** Indian Standard Time (IST) does not observe Daylight Saving Time (DST). Fixed UTC+05:30 offset is mathematically invariant throughout the year. The UTC conversion logic correctly accounts for minute wrap-around (`startMinuteIST - 30 < 0`). (PASS)

### 2.2 Reminder Evaluation Windows
- **24-Hour Reminder:** Evaluated between 2.5 hours and 25 hours before consultation. Appointment must have been booked before `appointmentStartTime - 24h` (+30m grace).
- **2-Hour Reminder:** Evaluated between 0 and 2.5 hours before consultation. Appointment must have been booked before `appointmentStartTime - 2h` (+15m grace).
- **Cancelled Appointments:** Filter strictly queries `status: { in: ['BOOKED', 'RESCHEDULED'] }`. Appointments with status `CANCELLED` or `NO_SHOW` are never sent reminders. (PASS)

---

## 3. IDENTIFIED SCHEDULER & DATABASE DEFECT (LOGIC-01)

### 3.1 Defect Description
In `src/lib/appointment-reminders.ts`:
```typescript
const existingLog24h = apt.reminderLogs.find(
  (log) =>
    log.reminderType === 'REMINDER_24H' &&
    log.scheduledDate === apt.scheduledDate &&
    log.slotIndex === apt.slotIndex &&
    log.status === 'SENT'
);

if (!existingLog24h) {
  // Dispatches email...
  await prisma.appointmentReminderLog.create({
    data: {
      appointmentId: apt.id,
      reminderType: 'REMINDER_24H',
      status: emailResult.success ? 'SENT' : 'FAILED',
      ...
    }
  });
}
```

### 3.2 Root Cause Analysis:
1. If the initial email dispatch encounters a temporary network or SMTP timeout, `emailResult.success` is `false`.
2. A record is inserted into the database with `status: 'FAILED'`.
3. On the next scheduler tick (10 minutes later), `existingLog24h` looks for `log.status === 'SENT'`. Because the existing record has `status: 'FAILED'`, `existingLog24h` evaluates to `undefined`.
4. The scheduler re-dispatches the email via SMTP.
5. Next, the scheduler executes `prisma.appointmentReminderLog.create(...)`.
6. **Failure:** The database throws Prisma error `P2002` (Unique constraint failed on `[appointmentId, reminderType, scheduledDate, slotIndex]`) because the failed row from attempt 1 already occupies the unique key!
7. The catch block catches `P2002` and skips the update.
8. The database record remains `status: 'FAILED'`.
9. On attempt 3, the scheduler repeats the email dispatch again, resulting in repeated duplicate emails on temporary failures!

### 3.3 Exact Remediation Code:
Replace `prisma.appointmentReminderLog.create` with `upsert` or find the existing record ID to update:
```typescript
await prisma.appointmentReminderLog.upsert({
  where: {
    appointmentId_reminderType_scheduledDate_slotIndex: {
      appointmentId: apt.id,
      reminderType: 'REMINDER_24H',
      scheduledDate: apt.scheduledDate,
      slotIndex: apt.slotIndex,
    },
  },
  create: {
    appointmentId: apt.id,
    reminderType: 'REMINDER_24H',
    recipientEmail: apt.email,
    scheduledDate: apt.scheduledDate,
    slotIndex: apt.slotIndex,
    status: emailResult.success ? 'SENT' : 'FAILED',
    messageId: emailResult.messageId || null,
    errorMessage: emailResult.error || null,
    attemptCount: 1,
  },
  update: {
    status: emailResult.success ? 'SENT' : 'FAILED',
    messageId: emailResult.messageId || null,
    errorMessage: emailResult.error || null,
    attemptCount: { increment: 1 },
    sentAt: new Date(),
  },
});
```
This guarantees idempotent retries with accurate attempt counting and zero `P2002` errors.

---

## 4. PRODUCTION MIGRATION PROCEDURE (DB-01)

### 4.1 Migration State:
- `prisma/migrations` directory does not currently exist in the repository.
- Schema changes in development were pushed using `npx prisma db push`.
- While `db push` is suitable for local development, executing `db push` on production databases can cause unintended data loss or drift.

### 4.2 Recommended Production Migration Command:
To initialize formal versioned migrations before merging:
```bash
# 1. Generate versioned migration file
npx prisma migrate dev --name init_appointment_reminder_logs

# 2. In production deployment pipeline, apply migrations safely:
npx prisma migrate deploy
```
Applying `prisma migrate deploy` checks applied migrations in `_prisma_migrations` and applies pending changes in a single safe transaction.

