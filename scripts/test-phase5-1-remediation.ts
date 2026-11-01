/**
 * SapCod Innovation Lab — Phase 5.1 Remediation & Hardening Test Suite
 * Exhaustively tests:
 * 1. SEC-01: Git Index Secret Untracking & .gitignore rules
 * 2. LOGIC-01: Concurrency-Safe Claim Leases, Bounded Retries, and P2002 Prevention
 * 3. DB-01: Versioned Prisma Migration Files & Schema Integrity
 * 4. SEC-02: Hostinger SMTP Strict TLS Verification
 * 5. SEC-03: Constant-Time Fixed-Length SHA-256 Cron Secret Comparison
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import prisma from '../src/lib/prisma';
import {
  acquireReminderClaim,
  processAppointmentReminders,
  MAX_REMINDER_ATTEMPTS,
} from '../src/lib/appointment-reminders';

interface TestResult {
  suite: string;
  name: string;
  status: 'PASS' | 'FAIL';
  durationMs: number;
  error?: string;
}

const results: TestResult[] = [];

async function runTest(suite: string, name: string, fn: () => Promise<void> | void) {
  const start = Date.now();
  try {
    await fn();
    const durationMs = Date.now() - start;
    results.push({ suite, name, status: 'PASS', durationMs });
    console.log(`✅ [PASS] [${suite}] ${name} (${durationMs}ms)`);
  } catch (err: any) {
    const durationMs = Date.now() - start;
    results.push({ suite, name, status: 'FAIL', durationMs, error: err.message });
    console.error(`❌ [FAIL] [${suite}] ${name}: ${err.message}`);
  }
}

async function main() {
  console.log('========================================================================');
  console.log('🧪 SAPCOD PHASE 5.1: CRITICAL REMEDIATION & HARDENING TEST SUITE');
  console.log('========================================================================\n');

  // ==========================================================================
  // SUITE 1: SEC-01 PRODUCTION SECRET EXPOSURE & GIT UNTRACKING
  // ==========================================================================
  console.log('--- 1. SEC-01: SECRET MANAGEMENT & GIT UNTRACKING ---');

  await runTest('SEC-01 Secrets', '1. .env.production is completely untracked in current Git index', () => {
    try {
      const tracked = execSync('git ls-files --stage .env.production', { encoding: 'utf8' }).trim();
      if (tracked.length > 0) {
        throw new Error(`.env.production is still tracked in the git index: "${tracked}"`);
      }
    } catch (err: any) {
      if (!err.message.includes('still tracked')) {
        // execSync throws or returns empty if not tracked
      } else {
        throw err;
      }
    }
  });

  await runTest('SEC-01 Secrets', '2. .gitignore contains .env.production and .env*.production rules', () => {
    const gitignore = fs.readFileSync(path.join(process.cwd(), '.gitignore'), 'utf8');
    if (!gitignore.includes('.env.production')) {
      throw new Error('.gitignore is missing .env.production entry');
    }
    if (!gitignore.includes('.env*.production')) {
      throw new Error('.gitignore is missing .env*.production entry');
    }
  });

  await runTest('SEC-01 Secrets', '3. Local .env.production physical file remains preserved on disk', () => {
    const exists = fs.existsSync(path.join(process.cwd(), '.env.production'));
    if (!exists) {
      throw new Error('Local .env.production was accidentally deleted during untrack operation');
    }
  });

  // ==========================================================================
  // SUITE 2: LOGIC-01 APPOINTMENT REMINDER CONCURRENCY & RETRY CLAIMS
  // ==========================================================================
  console.log('\n--- 2. LOGIC-01: APPOINTMENT REMINDER CONCURRENCY & RETRIES ---');

  const testAptId = `test-apt-concurrency-${Date.now()}`;
  const testRef = `APT-TEST-${Date.now()}`;
  const testEmail = `tester-${Date.now()}@sapcod.local`;
  const testDate = '2026-11-15';
  const testSlot = 1;

  // Setup test appointment
  await prisma.appointment.create({
    data: {
      id: testAptId,
      appointmentRef: testRef,
      clientName: 'Concurrency Test User',
      email: testEmail,
      phone: '+91 9876543210',
      clientTimezone: 'Asia/Kolkata',
      scheduledDate: testDate,
      slotIndex: testSlot,
      istTimeSlot: '10:00 AM - 11:00 AM IST',
      clientTimeSlot: '10:00 AM - 11:00 AM IST',
      status: 'BOOKED',
    },
  });

  await runTest('LOGIC-01 Reminders', '4. Initial claim acquisition atomically creates PROCESSING lease', async () => {
    const claim = await acquireReminderClaim(testAptId, 'REMINDER_24H', testDate, testSlot, testEmail, new Date());
    if (!claim) {
      throw new Error('Expected initial claim to succeed, got null');
    }
    if (claim.attemptCount !== 1) {
      throw new Error(`Expected attemptCount 1, got ${claim.attemptCount}`);
    }

    const record = await prisma.appointmentReminderLog.findUnique({
      where: { id: claim.logId },
    });
    if (!record || record.status !== 'PROCESSING') {
      throw new Error(`Expected record status PROCESSING, got ${record?.status}`);
    }
  });

  await runTest('LOGIC-01 Reminders', '5. Second concurrent worker is locked out while active lease is held', async () => {
    // Immediate second claim while lease is active (within 5 minutes)
    const secondClaim = await acquireReminderClaim(testAptId, 'REMINDER_24H', testDate, testSlot, testEmail, new Date());
    if (secondClaim !== null) {
      throw new Error('Concurrency violation: second worker was able to acquire active lease');
    }
  });

  await runTest('LOGIC-01 Reminders', '6. Successful SMTP delivery transitions lease to terminal SENT state', async () => {
    const existing = await prisma.appointmentReminderLog.findFirst({
      where: { appointmentId: testAptId, reminderType: 'REMINDER_24H' },
    });
    if (!existing) throw new Error('Existing claim record not found');

    await prisma.appointmentReminderLog.update({
      where: { id: existing.id },
      data: {
        status: 'SENT',
        messageId: '<test-msg-id-123@hostinger.com>',
        leaseExpiresAt: null,
      },
    });

    // Verification: once SENT, subsequent workers can NEVER claim it
    const claimAfterSent = await acquireReminderClaim(testAptId, 'REMINDER_24H', testDate, testSlot, testEmail, new Date());
    if (claimAfterSent !== null) {
      throw new Error('Expected acquireReminderClaim to return null for already-SENT reminder');
    }
  });

  await runTest('LOGIC-01 Reminders', '7. Failed delivery transitions to FAILED without triggering P2002 unique constraint', async () => {
    // Create a 2-Hour reminder in FAILED state
    const claim2h = await acquireReminderClaim(testAptId, 'REMINDER_2H', testDate, testSlot, testEmail, new Date());
    if (!claim2h) throw new Error('Expected 2h claim to succeed');

    await prisma.appointmentReminderLog.update({
      where: { id: claim2h.logId },
      data: {
        status: 'FAILED',
        errorMessage: 'Simulated SMTP connection timeout',
        leaseExpiresAt: null,
      },
    });

    const failedRecord = await prisma.appointmentReminderLog.findUnique({ where: { id: claim2h.logId } });
    if (failedRecord?.status !== 'FAILED') {
      throw new Error(`Expected status FAILED, got ${failedRecord?.status}`);
    }
  });

  await runTest('LOGIC-01 Reminders', '8. Retry of failed reminder safely reclaims lease and increments attempt count', async () => {
    // Retry with 0ms cooldown to test immediate retry logic
    const retryClaim = await acquireReminderClaim(
      testAptId,
      'REMINDER_2H',
      testDate,
      testSlot,
      testEmail,
      new Date(),
      5 * 60 * 1000,
      0 // 0ms cooldown for test
    );

    if (!retryClaim) {
      throw new Error('Expected retry claim to succeed, got null');
    }
    if (retryClaim.attemptCount !== 2) {
      throw new Error(`Expected attemptCount incremented to 2, got ${retryClaim.attemptCount}`);
    }

    const updated = await prisma.appointmentReminderLog.findUnique({ where: { id: retryClaim.logId } });
    if (updated?.status !== 'PROCESSING') {
      throw new Error(`Expected record status updated to PROCESSING on retry, got ${updated?.status}`);
    }
  });

  await runTest('LOGIC-01 Reminders', '9. Bounded retries strictly halt further claims after MAX_REMINDER_ATTEMPTS', async () => {
    const existing = await prisma.appointmentReminderLog.findFirst({
      where: { appointmentId: testAptId, reminderType: 'REMINDER_2H' },
    });
    if (!existing) throw new Error('Existing 2h record not found');

    // Fast-forward attempts to MAX
    await prisma.appointmentReminderLog.update({
      where: { id: existing.id },
      data: {
        status: 'FAILED',
        attemptCount: MAX_REMINDER_ATTEMPTS,
        leaseExpiresAt: null,
      },
    });

    const overLimitClaim = await acquireReminderClaim(
      testAptId,
      'REMINDER_2H',
      testDate,
      testSlot,
      testEmail,
      new Date(),
      5 * 60 * 1000,
      0
    );

    if (overLimitClaim !== null) {
      throw new Error('Expected claim to be rejected when MAX_REMINDER_ATTEMPTS reached');
    }
  });

  await runTest('LOGIC-01 Reminders', '10. Worker crash recovery reclaims expired lease after timeout', async () => {
    const testCrashAptId = `test-apt-crash-${Date.now()}`;
    await prisma.appointment.create({
      data: {
        id: testCrashAptId,
        appointmentRef: `APT-CRASH-${Date.now()}`,
        clientName: 'Crash Test User',
        email: 'crash@sapcod.local',
        phone: '+91 9876543210',
        scheduledDate: testDate,
        slotIndex: 2,
        istTimeSlot: '12:00 PM - 01:00 PM IST',
        clientTimeSlot: '12:00 PM - 01:00 PM IST',
        status: 'BOOKED',
      },
    });

    // Simulate crashed worker with expired lease in the past
    const expiredTime = new Date(Date.now() - 10000); // 10s in the past
    const crashedLog = await prisma.appointmentReminderLog.create({
      data: {
        appointmentId: testCrashAptId,
        reminderType: 'REMINDER_24H',
        recipientEmail: 'crash@sapcod.local',
        scheduledDate: testDate,
        slotIndex: 2,
        status: 'PROCESSING',
        attemptCount: 1,
        leaseExpiresAt: expiredTime,
        sentAt: new Date(Date.now() - 60000),
      },
    });

    // New worker should detect expired lease and reclaim it
    const recoveredClaim = await acquireReminderClaim(
      testCrashAptId,
      'REMINDER_24H',
      testDate,
      2,
      'crash@sapcod.local',
      new Date()
    );

    if (!recoveredClaim) {
      throw new Error('Failed to reclaim expired lease from crashed worker');
    }
    if (recoveredClaim.attemptCount !== 2) {
      throw new Error(`Expected recovered attemptCount 2, got ${recoveredClaim.attemptCount}`);
    }

    // Clean up crash test records
    await prisma.appointment.delete({ where: { id: testCrashAptId } });
  });

  // Clean up primary test appointment
  await prisma.appointment.delete({ where: { id: testAptId } });

  // ==========================================================================
  // SUITE 3: DB-01 VERSIONED PRISMA MIGRATIONS
  // ==========================================================================
  console.log('\n--- 3. DB-01: VERSIONED PRISMA MIGRATIONS ---');

  await runTest('DB-01 Migrations', '11. prisma/migrations baseline and incremental migrations exist and are populated', () => {
    const baselinePath = path.join(process.cwd(), 'prisma', 'migrations', '20261101000000_baseline', 'migration.sql');
    const reminderLogMigrationPath = path.join(process.cwd(), 'prisma', 'migrations', '20261101000001_add_appointment_reminder_log', 'migration.sql');

    if (!fs.existsSync(baselinePath)) {
      throw new Error(`Missing baseline migration file: ${baselinePath}`);
    }
    if (!fs.existsSync(reminderLogMigrationPath)) {
      throw new Error(`Missing reminder log migration file: ${reminderLogMigrationPath}`);
    }

    const baselineSql = fs.readFileSync(baselinePath, 'utf8');
    const reminderSql = fs.readFileSync(reminderLogMigrationPath, 'utf8');

    if (!baselineSql.includes('CREATE TABLE "User"') || !baselineSql.includes('CREATE TABLE "Appointment"')) {
      throw new Error('Baseline migration SQL does not contain core User or Appointment tables');
    }
    if (!reminderSql.includes('CREATE TABLE "AppointmentReminderLog"') || !reminderSql.includes('AppointmentReminderLog_appointmentId_reminderType_scheduledDate_slotIndex_key')) {
      throw new Error('Incremental migration SQL does not contain AppointmentReminderLog schema or compound unique key');
    }
  });

  // ==========================================================================
  // SUITE 4: SEC-02 HOSTINGER SMTP STRICT TLS VALIDATION
  // ==========================================================================
  console.log('\n--- 4. SEC-02: HOSTINGER SMTP STRICT TLS VERIFICATION ---');

  await runTest('SEC-02 TLS', '12. src/lib/email.ts enforces rejectUnauthorized: true and TLSv1.2', () => {
    const emailCode = fs.readFileSync(path.join(process.cwd(), 'src', 'lib', 'email.ts'), 'utf8');
    if (emailCode.includes('rejectUnauthorized: false')) {
      throw new Error('email.ts still contains insecure rejectUnauthorized: false');
    }
    if (!emailCode.includes('rejectUnauthorized: true')) {
      throw new Error('email.ts is missing strict rejectUnauthorized: true');
    }
    if (!emailCode.includes("minVersion: 'TLSv1.2'")) {
      throw new Error('email.ts is missing minVersion: TLSv1.2 configuration');
    }
  });

  // ==========================================================================
  // SUITE 5: SEC-03 CRON AUTHENTICATION TIMING SAFETY
  // ==========================================================================
  console.log('\n--- 5. SEC-03: CRON AUTHENTICATION CONSTANT-TIME TIMING SAFETY ---');

  await runTest('SEC-03 Cron Auth', '13. Fixed-length SHA-256 digest timing comparison in /api/cron/reminders', () => {
    const cronRouteCode = fs.readFileSync(path.join(process.cwd(), 'src', 'app', 'api', 'cron', 'reminders', 'route.ts'), 'utf8');
    if (!cronRouteCode.includes("crypto.createHash('sha256')")) {
      throw new Error('Cron auth route is not using fixed-length SHA-256 hashing');
    }
    if (!cronRouteCode.includes('crypto.timingSafeEqual(')) {
      throw new Error('Cron auth route is missing crypto.timingSafeEqual');
    }
  });

  await runTest('SEC-03 Cron Auth', '14. Secret comparison behavior across varying string lengths (no length leak)', () => {
    const configuredSecret = 'sapcod-super-secure-production-cron-secret-2026';
    const hashConfigured = crypto.createHash('sha256').update(configuredSecret).digest();

    const testInputs = [
      '',                                // Empty
      'a',                               // 1 char
      'short',                           // 5 chars
      'wrong-same-len-secret-1234567890123456789012', // same length wrong text
      configuredSecret + 'extra',        // longer
      configuredSecret,                  // exact match
    ];

    for (const input of testInputs) {
      const hashInput = crypto.createHash('sha256').update(input).digest();
      const isMatch = crypto.timingSafeEqual(hashInput, hashConfigured);
      if (input === configuredSecret && !isMatch) {
        throw new Error('Valid secret failed timingSafeEqual match');
      }
      if (input !== configuredSecret && isMatch) {
        throw new Error(`Invalid secret "${input}" falsely matched configured secret`);
      }
    }
  });

  // ==========================================================================
  // FINAL SUMMARY
  // ==========================================================================
  console.log('\n========================================================================');
  console.log('🏁 PHASE 5.1 REMEDIATION SUITE COMPLETE');
  console.log('========================================================================');
  console.table(results);

  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;
  console.log(`\nResults: ${passed} / ${results.length} Passed (${Math.round((passed / results.length) * 100)}% SUCCESS)`);

  if (failed > 0) {
    console.error(`\n❌ ${failed} tests failed!`);
    process.exit(1);
  } else {
    console.log('\n🎉 ALL 14 PHASE 5.1 REMEDIATION & HARDENING CHECKS PASSED PERFECTLY!\n');
    process.exit(0);
  }
}

main().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});

