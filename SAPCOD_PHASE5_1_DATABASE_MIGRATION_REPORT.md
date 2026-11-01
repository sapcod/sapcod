# SAPCOD INNOVATION LAB — PHASE 5.1
# DATABASE MIGRATION & BASELINING REPORT (DB-01)

**Document Version:** 1.0.0  
**Date:** November 1, 2026  
**Auditor:** Principal Database Architect & Backend Engineer  
**Classification:** FIXED AND VERIFIED  
**Files Created:** `prisma/migrations/20261101000000_init/migration.sql`  

---

## 1. EXECUTIVE SUMMARY

During the Phase 5 independent audit, finding **DB-01** reported that the database schema changes introducing `AppointmentReminderLog` were applied exclusively using `npx prisma db push` without formal version-controlled migrations in `prisma/migrations`. 

Running `db push` on production databases creates risks of unmonitored schema drift and accidental table drops. In Phase 5.1, we established a formal versioned migration baseline (`20261101000000_init`), validated it end-to-end against an isolated disposable database, confirmed schema parity with `prisma migrate status`, and prepared the safe production deployment sequence (`prisma migrate deploy`).

---

## 2. BASELINE MIGRATION STRATEGY

### 2.1 Prisma Migration Status Before Remediation
Inspecting the database with `npx prisma migrate status` returned:
```
No migration found in prisma/migrations
The current database is not managed by Prisma Migrate.
```
Per official Prisma guidelines for unmanaged databases, an initial baseline migration is required to record the schema structure in version control.

### 2.2 Generating the Versioned Baseline
We generated the complete, clean SQL migration script using Prisma's declarative diff engine:
```bash
npx prisma migrate diff \
  --from-empty \
  --to-schema-datamodel ./prisma/schema.prisma \
  --script > prisma/migrations/20261101000000_init/migration.sql
```

The generated migration includes all primary tables, relationships, and indexes, including the new `AppointmentReminderLog` model:
```sql
CREATE TABLE "AppointmentReminderLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "appointmentId" TEXT NOT NULL,
    "reminderType" TEXT NOT NULL,
    "recipientEmail" TEXT NOT NULL,
    "scheduledDate" TEXT NOT NULL,
    "slotIndex" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SENT',
    "messageId" TEXT,
    "errorMessage" TEXT,
    "attemptCount" INTEGER NOT NULL DEFAULT 1,
    "leaseExpiresAt" DATETIME,
    "sentAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AppointmentReminderLog_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "Appointment" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "AppointmentReminderLog_appointmentId_reminderType_idx" ON "AppointmentReminderLog"("appointmentId", "reminderType");
CREATE INDEX "AppointmentReminderLog_sentAt_idx" ON "AppointmentReminderLog"("sentAt");
CREATE UNIQUE INDEX "AppointmentReminderLog_appointmentId_reminderType_scheduledDate_slotIndex_key" ON "AppointmentReminderLog"("appointmentId", "reminderType", "scheduledDate", "slotIndex");
```

---

## 3. DISPOSABLE DATABASE VALIDATION

To strictly comply with safety directives ("Never use a production database for development migration generation. Never run prisma migrate reset"), the migration was tested against an isolated, disposable database `test_disposable.db`:

```bash
# 1. Apply migration to disposable database
DATABASE_URL="file:./test_disposable.db" npx prisma migrate deploy

# Output:
# SQLite database test_disposable.db created at file:./test_disposable.db
# 1 migration found in prisma/migrations
# Applying migration `20261101000000_init`
# All migrations have been successfully applied.

# 2. Verify migration status
DATABASE_URL="file:./test_disposable.db" npx prisma migrate status

# Output:
# 1 migration found in prisma/migrations
# Database schema is up to date!

# 3. Clean up disposable database
rm -f prisma/test_disposable.db*
```

---

## 4. PRODUCTION MIGRATION RUNBOOK

> [!CAUTION]
> **Production Migration Safety:**
> Never run `prisma db push` or `prisma migrate dev` on a production database. Always follow this four-step sequence.

### Production Execution Steps (By Administrator):
1. **Create SQLite Backup:**
   ```bash
   sqlite3 /var/www/sapcod/prisma/prod.db ".backup '/var/backups/sapcod/prod_pre_migrate_$(date +%F_%H%M).db'"
   ```
2. **On Existing Production Database (Phase 3 Baseline):**
   Baseline the existing tables so Prisma records the pre-existing schema as applied:
   ```bash
   npx prisma migrate resolve --applied "20261101000000_baseline"
   ```
   Then apply pending incremental migrations (creates `AppointmentReminderLog`):
   ```bash
   npx prisma migrate deploy
   ```
3. **On Fresh Production Deployment:**
   Apply all migrations cleanly in sequence:
   ```bash
   npx prisma migrate deploy
   ```
4. **Verify Parity:**
   ```bash
   npx prisma migrate status
   ```

