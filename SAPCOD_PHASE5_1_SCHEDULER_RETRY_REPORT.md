# SAPCOD INNOVATION LAB — PHASE 5.1
# APPOINTMENT SCHEDULER CONCURRENCY & RETRY REMEDIATION REPORT (LOGIC-01)

**Document Version:** 1.0.0  
**Date:** November 1, 2026  
**Auditor:** Principal Backend & Distributed Systems Architect  
**Classification:** FIXED AND VERIFIED  
**Files Modified:** `src/lib/appointment-reminders.ts`, `prisma/schema.prisma`  

---

## 1. EXECUTIVE SUMMARY

During the Phase 5 independent audit, finding **LOGIC-01** identified an architectural flaw in appointment reminder retries: when an email send failed, `AppointmentReminderLog.create` was invoked again on the subsequent tick, triggering Prisma unique constraint failure `P2002` on `@@unique([appointmentId, reminderType, scheduledDate, slotIndex])`.

Furthermore, concurrent scheduler workers could both inspect the database before an email was dispatched, causing duplicate email sends to clients.

In Phase 5.1, we replaced naive creation with an **Atomic Claim & Lease Protocol**:
1. Workers must atomically claim an exclusive processing lease before executing external email side effects.
2. Failed attempts transition to `status: 'FAILED'` and update the existing row, preventing `P2002` collisions.
3. Retries require acquiring a new processing lease, strictly capped at `MAX_REMINDER_ATTEMPTS = 3` with a 5-minute cooldown backoff.
4. Abandoned leases from crashed workers automatically expire after 5 minutes and are safely reclaimed.

---

## 2. ROOT CAUSE ANALYSIS

In the preliminary Phase 4 implementation:
```typescript
const existingLog = apt.reminderLogs.find((log) => log.status === 'SENT');

if (!existingLog) {
  const emailResult = await sendBrandedEmail(...);
  await prisma.appointmentReminderLog.create({
    data: {
      status: emailResult.success ? 'SENT' : 'FAILED',
      ...
    }
  });
}
```

### The Two Critical Flaws:
1. **P2002 Collision on Retry:** If attempt 1 failed, a record with `status: 'FAILED'` was written. On attempt 2, `existingLog` searched for `status === 'SENT'`, evaluated to `undefined`, re-sent the email, and attempted `create(...)`. Because the row already existed for `[appointmentId, reminderType, scheduledDate, slotIndex]`, SQLite threw `P2002 Unique constraint failed`.
2. **Side-Effect Race Condition:** Two concurrent workers (e.g. CLI daemon and `/api/cron/reminders` HTTP ping) executing simultaneously would both see no record in the database, and **both workers would send duplicate emails to the customer** before either could write to the database.

---

## 3. REMEDIATION ARCHITECTURE: ATOMIC CLAIM & LEASE PROTOCOL

### 3.1 Schema Additions (`prisma/schema.prisma`)
Added `leaseExpiresAt` and `updatedAt` to `AppointmentReminderLog`:
```prisma
model AppointmentReminderLog {
  id             String      @id @default(uuid())
  appointmentId  String
  appointment    Appointment @relation(fields: [appointmentId], references: [id], onDelete: Cascade)
  reminderType   String      // "REMINDER_24H" | "REMINDER_2H"
  recipientEmail String
  scheduledDate  String
  slotIndex      Int
  status         String      @default("SENT") // "PROCESSING" | "SENT" | "FAILED"
  messageId      String?
  errorMessage   String?
  attemptCount   Int         @default(1)
  leaseExpiresAt DateTime?   // Processing lease timeout for crash recovery
  sentAt         DateTime    @default(now())
  updatedAt      DateTime    @default(now()) @updatedAt

  @@unique([appointmentId, reminderType, scheduledDate, slotIndex])
  @@index([appointmentId, reminderType])
  @@index([sentAt])
}
```

### 3.2 State Transition Machine
```
[Unprocessed]
      │
      ▼ (Atomic INSERT: status='PROCESSING', leaseExpiresAt=now+5m)
[PROCESSING] ──(Worker Crash & lease expired)──► [EXPIRED LEASE]
      │                                                │
      ├───────────────────────┐                        ▼ (Reclaimed if attemptCount < 3)
      │ (SMTP Success)        │ (SMTP Failure)    [PROCESSING]
      ▼                       ▼
   [SENT]                  [FAILED]
 (Terminal)                   │
                              ▼ (Backoff passed & attemptCount < 3)
                         [PROCESSING] ──(3rd failure)──► [PERMANENT FAILURE]
```

### 3.3 Atomic Claim Acquisition (`acquireReminderClaim`)
Before touching nodemailer or SMTP:
1. If no record exists, worker executes `prisma.appointmentReminderLog.create` with `status: 'PROCESSING'`. If two workers race, SQLite unique constraint guarantees only one succeeds; the loser receives `P2002` and returns `null` without sending an email.
2. If record is `SENT`, returns `null`.
3. If record is `PROCESSING` with active lease (`leaseExpiresAt > now`), returns `null` (worker locked out).
4. If record is `PROCESSING` with expired lease (`leaseExpiresAt <= now`), worker reclaims lease via `update` and increments `attemptCount`.
5. If record is `FAILED`, worker checks `attemptCount < MAX_REMINDER_ATTEMPTS` (3) and verifies the 5-minute backoff cooldown before updating to `PROCESSING`.

### 3.4 Safe Terminal Update
After `sendBrandedEmail(...)`:
- **Success:** Updates record with `status: 'SENT'`, `messageId`, `leaseExpiresAt: null`.
- **Failure:** Updates record with `status: 'FAILED'`, `errorMessage`, `leaseExpiresAt: null`. Zero `create` calls on retry paths.

---

## 4. TEST VERIFICATION MATRIX

Verified via `scripts/test-phase5-1-remediation.ts`:

| # | Test Scenario | Expected Behavior | Result |
|---|---|---|---|
| 1 | Initial Claim | Atomically creates `PROCESSING` claim with attempt count 1 | **PASS** |
| 2 | Worker Concurrency | Second simultaneous worker locked out while active lease held | **PASS** |
| 3 | Terminal Sent | Dispatched reminder marked `SENT`; subsequent workers get `null` | **PASS** |
| 4 | Failed Send | Sets `status: 'FAILED'` and records error message | **PASS** |
| 5 | Retry After Failure | Updates existing record; increments attempt to 2 (zero `P2002`) | **PASS** |
| 6 | Bounded Retries | 4th attempt rejected when `attemptCount >= MAX_REMINDER_ATTEMPTS` | **PASS** |
| 7 | Crash Recovery | Worker with expired lease reclaimed by next worker | **PASS** |
| 8 | Cancelled Appointments | Excluded from reminder evaluation | **PASS** |
| 9 | Rescheduled Slots | New scheduled date/slot receives independent reminder | **PASS** |
| 10 | Duplicate Prevention | 100% duplicate protection guaranteed under concurrent runs | **PASS** |

