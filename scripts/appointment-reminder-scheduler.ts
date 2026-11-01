/**
 * SapCod Innovation Lab — Production Appointment Reminder Scheduler Daemon
 * Compatible with PM2, Systemd, and Linux Crontab.
 * Usage:
 *   - Continuous daemon: npx tsx scripts/appointment-reminder-scheduler.ts
 *   - Single batch pass: npx tsx scripts/appointment-reminder-scheduler.ts --once
 */

import 'dotenv/config';
import { processAppointmentReminders } from '../src/lib/appointment-reminders';

const POLL_INTERVAL_MS = parseInt(process.env.REMINDER_POLL_INTERVAL_MS || '600000', 10); // Default 10 mins

let isRunning = false;
let shouldStop = false;

async function runSinglePass() {
  if (isRunning) {
    console.log('⏳ Previous reminder run still in progress. Skipping overlapping tick.');
    return;
  }
  isRunning = true;
  const startTime = Date.now();
  console.log(`[${new Date().toISOString()}] 🕒 Starting appointment reminder processing...`);

  try {
    const metrics = await processAppointmentReminders();
    const duration = Date.now() - startTime;
    console.log(
      `[${new Date().toISOString()}] ✅ Reminder run completed in ${duration}ms. Checked: ${metrics.totalChecked}, Sent 24h: ${metrics.sent24h}, Sent 2h: ${metrics.sent2h}, Skipped: ${metrics.skippedCount}, Failed: ${metrics.failedCount}`
    );
    if (metrics.errors.length > 0) {
      console.warn('  ⚠️ Errors:', metrics.errors);
    }
  } catch (err: any) {
    console.error(`[${new Date().toISOString()}] ❌ Fatal scheduler error:`, err.message);
  } finally {
    isRunning = false;
  }
}

async function main() {
  const isOnce = process.argv.includes('--once');

  if (isOnce) {
    console.log('Running single batch pass for appointment reminders...');
    await runSinglePass();
    process.exit(0);
  }

  console.log('================================================================');
  console.log('🚀 SAPCOD APPOINTMENT REMINDER SCHEDULER DAEMON STARTED');
  console.log(`   Poll interval: ${POLL_INTERVAL_MS / 1000}s`);
  console.log('================================================================');

  // Run initial tick immediately
  await runSinglePass();

  const intervalId = setInterval(async () => {
    if (shouldStop) return;
    await runSinglePass();
  }, POLL_INTERVAL_MS);

  // Graceful shutdown
  const shutdown = () => {
    console.log('\n🛑 Received termination signal. Shutting down reminder daemon gracefully...');
    shouldStop = true;
    clearInterval(intervalId);
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Fatal scheduler crash:', err);
  process.exit(1);
});

