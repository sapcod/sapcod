import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { processAppointmentReminders } from '@/lib/appointment-reminders';

/**
 * Constant-time comparison to prevent timing side-channel attacks on CRON_SECRET
 */
function verifyCronAuth(req: NextRequest): boolean {
  const configuredSecret = process.env.CRON_SECRET;
  if (!configuredSecret || configuredSecret.trim().length === 0) {
    return false;
  }

  const authHeader = req.headers.get('authorization') || '';
  const cronHeader = req.headers.get('x-cron-secret') || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const provided = bearerToken || cronHeader;

  if (!provided) return false;

  try {
    // Fixed-length cryptographic digest comparison:
    // Comparing 32-byte SHA-256 digests guarantees strictly identical buffer lengths,
    // completely eliminating early-return timing side-channels that leak secret string length.
    const hashProvided = crypto.createHash('sha256').update(provided).digest();
    const hashConfigured = crypto.createHash('sha256').update(configuredSecret).digest();
    return crypto.timingSafeEqual(hashProvided, hashConfigured);
  } catch {
    return false;
  }
}

async function handleCronRequest(req: NextRequest) {
  // Timing-safe authentication
  if (!verifyCronAuth(req)) {
    return NextResponse.json(
      { error: 'Unauthorized: Invalid or missing CRON_SECRET.' },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(req.url);
  const dryRun = searchParams.get('dryRun') === 'true';

  try {
    const metrics = await processAppointmentReminders({ dryRun });
    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      metrics,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Error processing appointment reminders' },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  return handleCronRequest(req);
}

export async function POST(req: NextRequest) {
  return handleCronRequest(req);
}

