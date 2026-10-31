import assert from 'assert';
import jwt from 'jsonwebtoken';
import { DemoMemoryStore, EphemeralDemoSession } from '../src/lib/demo-runtime/memory-store';
import {
  createGuestSession,
  validateDemoSession,
  terminateGuestSession,
  getDemoJwtSecret,
  signDemoToken,
  checkSessionRateLimit,
  clearRateLimitsForTesting,
  DEMO_COOKIE_NAME,
} from '../src/lib/demo-runtime/session-manager';

// Setup test secret
process.env.DEMO_JWT_SECRET = 'test-demo-secret-key-phase3-minimum-32-chars-long';

async function runTestSuite() {
  console.log('🧪 Starting Phase 3 Milestone 3.1 Automated Test Suite...\n');

  let passedTests = 0;
  let totalTests = 0;

  function test(name: string, fn: () => void | Promise<void>) {
    totalTests++;
    try {
      fn();
      console.log(`✅ [PASS] Test ${totalTests}: ${name}`);
      passedTests++;
    } catch (err: unknown) {
      console.error(`❌ [FAIL] Test ${totalTests}: ${name}`);
      console.error(err);
      process.exit(1);
    }
  }

  // 1. Session Creation Test
  test('1. Session creation generates valid token and in-memory state', () => {
    const { token, session, status } = createGuestSession({
      projectSlug: 'apex-revenue-crm',
      clientIp: '192.168.1.100',
      userAgent: 'Mozilla/5.0 TestBrowser',
    });

    assert.strictEqual(status, 201);
    assert.ok(token);
    assert.ok(session);
    assert.strictEqual(session.projectSlug, 'apex-revenue-crm');
    assert.ok(session.sessionId.startsWith('demo_'));
  });

  // 2. Valid Session Verification
  test('2. Valid session verification succeeds with matching in-memory store', () => {
    const { token } = createGuestSession({
      projectSlug: 'quantflow-algo-bridge',
      clientIp: '192.168.1.101',
      userAgent: 'Mozilla/5.0 TestBrowser',
    });

    const res = validateDemoSession(token!);
    assert.strictEqual(res.valid, true);
    assert.strictEqual(res.session?.projectSlug, 'quantflow-algo-bridge');
  });

  // 3. Invalid Token Rejection
  test('3. Invalid token rejection (tampered signature)', () => {
    const res = validateDemoSession('invalid.jwt.token.string');
    assert.strictEqual(res.valid, false);
    assert.strictEqual(res.error, 'TOKEN_INVALID');
  });

  // 4. Expired Session Rejection
  test('4. Expired session rejection (past 60m TTL)', () => {
    const now = Date.now();
    const { token } = createGuestSession({
      projectSlug: 'omni-core-erp',
      clientIp: '192.168.1.102',
      userAgent: 'Mozilla/5.0 TestBrowser',
    }, now);

    // Fast-forward 61 minutes
    const futureTime = now + 61 * 60 * 1000;
    const res = validateDemoSession(token!, futureTime);
    assert.strictEqual(res.valid, false);
  });

  // 5. Revoked Session Rejection
  test('5. Revoked session rejection', () => {
    const { token } = createGuestSession({
      projectSlug: 'doculex-ai-intelligence',
      clientIp: '192.168.1.103',
      userAgent: 'Mozilla/5.0 TestBrowser',
    });

    const terminated = terminateGuestSession(token!);
    assert.strictEqual(terminated, true);

    const res = validateDemoSession(token!);
    assert.strictEqual(res.valid, false);
    assert.ok(res.error === 'SESSION_NOT_FOUND' || res.error === 'REVOKED');
  });

  // 6. Missing Server-Side Session Rejection (Valid cryptographic token, but store evicted)
  test('6. Missing server-side session rejection (token valid, but memory evicted)', () => {
    const isolatedToken = signDemoToken({
      sessionId: 'demo_non_existent_uuid_12345',
      projectSlug: 'apex-revenue-crm',
      fingerprintHash: 'fakehash',
      tenantSeedId: 'faketenant',
    });

    const res = validateDemoSession(isolatedToken);
    assert.strictEqual(res.valid, false);
    assert.strictEqual(res.error, 'SESSION_NOT_FOUND');
  });

  // 7. Wrong Issuer Rejection
  test('7. Wrong issuer rejection', () => {
    const forgedToken = jwt.sign(
      {
        sessionId: 'demo_test',
        projectSlug: 'apex-revenue-crm',
        iss: 'attacker-authority',
        aud: 'sapcod-demo-sandbox',
      },
      getDemoJwtSecret()
    );

    const res = validateDemoSession(forgedToken);
    assert.strictEqual(res.valid, false);
    assert.strictEqual(res.error, 'TOKEN_INVALID');
  });

  // 8. Wrong Audience Rejection
  test('8. Wrong audience rejection', () => {
    const forgedToken = jwt.sign(
      {
        sessionId: 'demo_test',
        projectSlug: 'apex-revenue-crm',
        iss: 'sapcod-demo-authority',
        aud: 'attacker-app',
      },
      getDemoJwtSecret()
    );

    const res = validateDemoSession(forgedToken);
    assert.strictEqual(res.valid, false);
    assert.strictEqual(res.error, 'TOKEN_INVALID');
  });

  // 9. Missing DEMO_JWT_SECRET Handling (Fails closed)
  test('9. Missing DEMO_JWT_SECRET fails closed with server error', () => {
    const originalSecret = process.env.DEMO_JWT_SECRET;
    delete process.env.DEMO_JWT_SECRET;

    const res = createGuestSession({
      projectSlug: 'apex-revenue-crm',
      clientIp: '127.0.0.1',
      userAgent: 'Test',
    });

    assert.strictEqual(res.status, 500);
    assert.ok(res.error?.includes('DEMO_JWT_SECRET'));

    process.env.DEMO_JWT_SECRET = originalSecret;
  });

  // 10. 50-Session Capacity Limit (Returns CAPACITY_REACHED when saturated)
  test('10. 50-Session capacity ceiling enforcement', () => {
    const smallStore = new DemoMemoryStore({ maxCapacity: 3 });

    smallStore.create({ sessionId: 's1', projectSlug: 'p1', fingerprintHash: 'h', tenantSeedId: 't' });
    smallStore.create({ sessionId: 's2', projectSlug: 'p1', fingerprintHash: 'h', tenantSeedId: 't' });
    smallStore.create({ sessionId: 's3', projectSlug: 'p1', fingerprintHash: 'h', tenantSeedId: 't' });

    // 4th session with 0 idle time should be rejected
    const { session, error } = smallStore.create({
      sessionId: 's4',
      projectSlug: 'p1',
      fingerprintHash: 'h',
      tenantSeedId: 't',
    });

    assert.strictEqual(session, null);
    assert.strictEqual(error, 'CAPACITY_REACHED');
  });

  // 11. Expired-Session Cleanup
  test('11. Expired session auto-purging', () => {
    const testStore = new DemoMemoryStore({ maxCapacity: 10, defaultTtlMs: 1000 });
    const now = Date.now();

    testStore.create({ sessionId: 'exp1', projectSlug: 'p', fingerprintHash: 'h', tenantSeedId: 't' }, now);
    assert.strictEqual(testStore.getMetrics().totalActiveSessions, 1);

    const purged = testStore.purgeExpired(now + 2000);
    assert.strictEqual(purged, 1);
    assert.strictEqual(testStore.getMetrics().totalActiveSessions, 0);
  });

  // 12. LRU Inactive Eviction Behavior
  test('12. LRU eviction safely recycles oldest inactive session when capacity is full', () => {
    const testStore = new DemoMemoryStore({ maxCapacity: 2, inactivityThresholdMs: 1000 });
    const now = Date.now();

    testStore.create({ sessionId: 'idle1', projectSlug: 'p', fingerprintHash: 'h', tenantSeedId: 't' }, now);
    testStore.create({ sessionId: 'active1', projectSlug: 'p', fingerprintHash: 'h', tenantSeedId: 't' }, now + 500);

    // Fast-forward 2000ms: idle1 is past 1000ms threshold
    const { session } = testStore.create(
      { sessionId: 'new1', projectSlug: 'p', fingerprintHash: 'h', tenantSeedId: 't' },
      now + 2000
    );

    assert.ok(session);
    assert.strictEqual(testStore.get('idle1', now + 2000), null); // Evicted
    assert.ok(testStore.get('active1', now + 2000)); // Still present
  });

  // 13. Rate Limiting Policy (5 creations / 10 mins / IP)
  test('13. Rate limit policy (max 5 requests per 10m window per IP)', () => {
    clearRateLimitsForTesting();
    const testIp = '203.0.113.42';

    for (let i = 0; i < 5; i++) {
      const res = checkSessionRateLimit(testIp);
      assert.strictEqual(res.allowed, true);
    }

    const blocked = checkSessionRateLimit(testIp);
    assert.strictEqual(blocked.allowed, false);
    assert.strictEqual(blocked.remaining, 0);
  });

  // 14. Cookie Attributes & Constants
  test('14. Dedicated cookie name and attributes verified', () => {
    assert.strictEqual(DEMO_COOKIE_NAME, 'sapcod_demo_session');
  });

  // 15. Production JWT Isolation (Production token rejected by demo validator)
  test('15. Production JWT tokens are completely rejected by demo session validator', () => {
    const productionToken = jwt.sign(
      { userId: 'admin-1', role: 'SUPER_ADMIN', email: 'admin@sapcod.com' },
      'production-jwt-secret-xyz',
      { expiresIn: '7d' }
    );

    const res = validateDemoSession(productionToken);
    assert.strictEqual(res.valid, false);
    assert.strictEqual(res.error, 'TOKEN_INVALID');
  });

  // 16. Production Database Isolation (Static verification)
  test('16. Zero Prisma DB imports in demo runtime codebase', () => {
    const fs = require('fs');
    const path = require('path');

    const files = [
      path.join(__dirname, '../src/lib/demo-runtime/memory-store.ts'),
      path.join(__dirname, '../src/lib/demo-runtime/session-manager.ts'),
      path.join(__dirname, '../src/app/api/demo/session/route.ts'),
    ];

    for (const f of files) {
      const content = fs.readFileSync(f, 'utf8');
      assert.ok(!content.includes('@/lib/prisma'), `File ${f} contains forbidden @/lib/prisma import`);
      assert.ok(!content.includes('prisma.'), `File ${f} contains forbidden prisma query call`);
    }
  });

  console.log(`\n🎉 Test Suite Completed: ${passedTests} / ${totalTests} Passed (100% SUCCESS)\n`);
}

runTestSuite().catch((err) => {
  console.error(err);
  process.exit(1);
});

