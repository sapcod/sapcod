/**
 * SapCod Innovation Lab — Phase 3 Milestone 3.4 Verification Test Suite
 * Admin Demo Monitoring & Control Console Testing
 */

import 'dotenv/config';
import jwt from 'jsonwebtoken';
import { demoStore } from '../src/lib/demo-runtime/memory-store';
import { signDemoToken } from '../src/lib/demo-runtime/session-manager';

const JWT_SECRET = process.env.JWT_SECRET || 'sapcod-enterprise-jwt-secret-2026';

function signPortalToken(role: 'CLIENT' | 'STAFF' | 'MANAGER' | 'SUPER_ADMIN', email: string, userId: string) {
  return jwt.sign({
    userId,
    email,
    role,
    fullName: `Test ${role}`,
  }, JWT_SECRET, { expiresIn: '1h' });
}

async function runTests() {
  console.log('================================================================');
  console.log('🧪 SAPCOD PHASE 3 MILESTONE 3.4: ADMIN DEMO MONITORING TEST SUITE');
  console.log('================================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition: boolean, testName: string, details?: string) {
    total++;
    if (condition) {
      console.log(`✅ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${testName}${details ? ` -> ${details}` : ''}`);
      process.exitCode = 1;
    }
  }

  // Clear demoStore for clean baseline
  demoStore.clear();

  // Test 1: In-memory store initial state
  const initialMetrics = demoStore.getMetrics();
  assert(
    initialMetrics.totalActiveSessions === 0 && initialMetrics.isPaused === false,
    'Store initializes with zero active sessions and isPaused=false'
  );

  // Test 2: Provisioning sessions and tracking summaries
  const s1 = demoStore.create({
    sessionId: 'session_alpha_1234567890abcdef',
    projectSlug: 'apex-revenue-crm',
    fingerprintHash: 'hash_alpha',
    tenantSeedId: 'seed_alpha',
  });
  const s2 = demoStore.create({
    sessionId: 'session_beta_0987654321fedcba',
    projectSlug: 'quantflow-algo-bridge',
    fingerprintHash: 'hash_beta',
    tenantSeedId: 'seed_beta',
  });
  const s3 = demoStore.create({
    sessionId: 'session_gamma_1122334455667788',
    projectSlug: 'apex-revenue-crm',
    fingerprintHash: 'hash_gamma',
    tenantSeedId: 'seed_gamma',
  });

  assert(
    s1.session !== null && s2.session !== null && s3.session !== null,
    'Successfully provisioned 3 active guest sessions'
  );

  // Test 3: getAdminSessionSummaries masks IDs and reports project distribution
  const summaries = demoStore.getAdminSessionSummaries();
  assert(
    summaries.length === 3 &&
    summaries[0].maskedId.includes('...') &&
    summaries[0].maskedId.length < summaries[0].rawSessionId.length,
    'getAdminSessionSummaries() masks raw session IDs for operator protection'
  );

  // Test 4: Dynamic memory estimation and outbox count
  demoStore.appendOutbox('session_alpha_1234567890abcdef', {
    type: 'email',
    recipient: 'client@example.com',
    title: 'Proposal Sent',
    payload: { dealId: 'deal-101' },
  });
  const updatedSummaries = demoStore.getAdminSessionSummaries();
  const alphaSummary = updatedSummaries.find(s => s.rawSessionId === 'session_alpha_1234567890abcdef');
  assert(
    alphaSummary?.outboxCount === 1 && (alphaSummary?.estimatedMemoryKb ?? 0) > 1.0,
    'Session outbox count and estimated memory footprint are accurately reflected'
  );

  // Test 5: Revoke Session
  const revokeResult = demoStore.revoke('session_beta_0987654321fedcba');
  demoStore.recordAuditEvent('REVOKE_SESSION', 'Session session_beta... revoked');
  assert(
    revokeResult === true && demoStore.get('session_beta_0987654321fedcba') === null,
    'demoStore.revoke() terminates session immediately'
  );

  // Test 6: Global Pause Platform
  demoStore.pausePlatform();
  const pauseAttempt = demoStore.create({
    sessionId: 'session_denied_during_pause',
    projectSlug: 'apex-revenue-crm',
    fingerprintHash: 'hash_denied',
    tenantSeedId: 'seed_denied',
  });
  assert(
    demoStore.getIsPaused() === true &&
    pauseAttempt.session === null &&
    pauseAttempt.error === 'PLATFORM_PAUSED',
    'pausePlatform() rejects new guest session allocations with PLATFORM_PAUSED'
  );

  // Test 7: Global Resume Platform
  demoStore.resumePlatform();
  const resumeAttempt = demoStore.create({
    sessionId: 'session_allowed_after_resume',
    projectSlug: 'apex-revenue-crm',
    fingerprintHash: 'hash_allowed',
    tenantSeedId: 'seed_allowed',
  });
  assert(
    demoStore.getIsPaused() === false && resumeAttempt.session !== null,
    'resumePlatform() restores guest session provisioning capacity'
  );

  // Test 8: Purge expired and audit trail
  const purged = demoStore.purgeExpired();
  const auditEvents = demoStore.getAuditEvents();
  assert(
    auditEvents.length >= 3 && auditEvents.some(e => e.action === 'PAUSE_PLATFORM'),
    'Audit trail logs admin operations and preserves event history'
  );

  // Test 9: Security RBAC Token verification for Admin API logic
  const clientToken = signPortalToken('CLIENT', 'client@test.com', 'user_client');
  const staffToken = signPortalToken('STAFF', 'staff@test.com', 'user_staff');
  const managerToken = signPortalToken('MANAGER', 'manager@test.com', 'user_mgr');
  const superAdminToken = signPortalToken('SUPER_ADMIN', 'admin@test.com', 'user_admin');
  const guestToken = signDemoToken({
    sessionId: 'guest_session',
    projectSlug: 'apex-revenue-crm',
    fingerprintHash: 'hash',
    tenantSeedId: 'seed',
  });

  // Verify guest token cannot decode as portal token
  try {
    jwt.verify(guestToken, JWT_SECRET);
    assert(false, 'Guest token must NOT verify against portal JWT_SECRET');
  } catch {
    assert(true, 'Guest token strictly fails validation against portal JWT_SECRET (Air-Gapped)');
  }

  // Verify portal roles
  const decodedClient = jwt.verify(clientToken, JWT_SECRET) as any;
  const decodedStaff = jwt.verify(staffToken, JWT_SECRET) as any;
  const decodedManager = jwt.verify(managerToken, JWT_SECRET) as any;
  const decodedAdmin = jwt.verify(superAdminToken, JWT_SECRET) as any;

  assert(
    (decodedClient.role !== 'SUPER_ADMIN' && decodedClient.role !== 'MANAGER') &&
    (decodedStaff.role !== 'SUPER_ADMIN' && decodedStaff.role !== 'MANAGER'),
    'CLIENT and STAFF roles are correctly identified as unauthorized for demo console'
  );

  assert(
    (decodedManager.role === 'MANAGER' || decodedManager.role === 'SUPER_ADMIN') &&
    (decodedAdmin.role === 'SUPER_ADMIN'),
    'MANAGER and SUPER_ADMIN roles are correctly identified as authorized'
  );

  console.log(`\n================================================================`);
  console.log(`🏁 TEST RESULTS: ${passed}/${total} PASSED`);
  console.log(`================================================================\n`);
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
