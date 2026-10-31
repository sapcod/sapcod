import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { demoStore } from '@/lib/demo-runtime/memory-store';

/**
 * SapCod Innovation Lab — Phase 3 Milestone 3.4
 * Administrative Demo Monitoring & Control API
 *
 * RBAC ACCESS:
 * - Allowed: SUPER_ADMIN, MANAGER
 * - Blocked: GUEST, CLIENT, STAFF (401 / 403)
 * - Zero Database / Production State Mutation
 */

async function verifyAdminAuth() {
  const user = await getCurrentUser();
  if (!user) {
    return { authorized: false, status: 401, error: 'UNAUTHORIZED', message: 'Authentication required' };
  }
  if (user.role !== 'SUPER_ADMIN' && user.role !== 'MANAGER') {
    return { authorized: false, status: 403, error: 'FORBIDDEN', message: 'Insufficient administrative privileges. Requires SUPER_ADMIN or MANAGER role.' };
  }
  return { authorized: true, user };
}

export async function GET() {
  const auth = await verifyAdminAuth();
  if (!auth.authorized) {
    return NextResponse.json({ success: false, error: auth.error, message: auth.message }, { status: auth.status });
  }

  const metrics = demoStore.getMetrics();
  const summaries = demoStore.getAdminSessionSummaries();
  const auditEvents = demoStore.getAuditEvents();

  // Aggregate project and category distributions
  const projectDistribution: Record<string, number> = {};
  for (const s of summaries) {
    projectDistribution[s.projectSlug] = (projectDistribution[s.projectSlug] || 0) + 1;
  }

  return NextResponse.json({
    success: true,
    user: {
      userId: auth.user!.userId,
      email: auth.user!.email,
      role: auth.user!.role,
      fullName: auth.user!.fullName,
    },
    metrics,
    sessions: summaries,
    projectDistribution,
    auditEvents,
    serverTime: Date.now(),
  });
}

export async function POST(req: NextRequest) {
  const auth = await verifyAdminAuth();
  if (!auth.authorized) {
    return NextResponse.json({ success: false, error: auth.error, message: auth.message }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const action = body?.action;

    switch (action) {
      case 'REVOKE_SESSION': {
        const rawSessionId = body?.sessionId;
        if (!rawSessionId || typeof rawSessionId !== 'string') {
          return NextResponse.json({ success: false, error: 'INVALID_SESSION_ID', message: 'Session ID is required.' }, { status: 400 });
        }
        const revoked = demoStore.revoke(rawSessionId);
        demoStore.recordAuditEvent(
          'REVOKE_SESSION',
          `Session ${rawSessionId.substring(0, 8)}... revoked by ${auth.user!.email} (${auth.user!.role})`
        );
        return NextResponse.json({
          success: true,
          revoked,
          message: revoked ? 'Session successfully revoked.' : 'Session not found or already expired.',
        });
      }

      case 'PURGE_EXPIRED': {
        const purged = demoStore.purgeExpired();
        demoStore.recordAuditEvent(
          'PURGE_EXPIRED',
          `Purged ${purged} expired/revoked sessions by ${auth.user!.email}`
        );
        return NextResponse.json({
          success: true,
          purgedCount: purged,
          message: `Purged ${purged} expired or revoked sessions.`,
        });
      }

      case 'CLEANUP_INACTIVE': {
        const cleaned = demoStore.cleanupInactiveSessions(20 * 60 * 1000);
        demoStore.recordAuditEvent(
          'CLEANUP_INACTIVE',
          `Cleaned ${cleaned} inactive sessions by ${auth.user!.email}`
        );
        return NextResponse.json({
          success: true,
          cleanedCount: cleaned,
          message: `Cleaned up ${cleaned} idle sessions past inactivity threshold.`,
        });
      }

      case 'PAUSE_PLATFORM': {
        demoStore.pausePlatform();
        demoStore.recordAuditEvent(
          'PAUSE_PLATFORM',
          `Platform demo provisioning paused by ${auth.user!.email}`
        );
        return NextResponse.json({
          success: true,
          isPaused: true,
          message: 'Guest demo session creation has been paused. Existing sessions can finish their TTL.',
        });
      }

      case 'RESUME_PLATFORM': {
        demoStore.resumePlatform();
        demoStore.recordAuditEvent(
          'RESUME_PLATFORM',
          `Platform demo provisioning resumed by ${auth.user!.email}`
        );
        return NextResponse.json({
          success: true,
          isPaused: false,
          message: 'Guest demo session creation has been resumed.',
        });
      }

      default:
        return NextResponse.json({
          success: false,
          error: 'UNSUPPORTED_ACTION',
          message: `Action '${action}' is not supported. Supported actions: REVOKE_SESSION, PURGE_EXPIRED, CLEANUP_INACTIVE, PAUSE_PLATFORM, RESUME_PLATFORM.`,
        }, { status: 400 });
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ success: false, error: 'BAD_REQUEST', message }, { status: 400 });
  }
}
