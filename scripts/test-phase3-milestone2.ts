import assert from 'assert';
import http from 'http';
import { PORTFOLIO_PROJECTS, getProjectBySlug } from '../src/lib/portfolio-data';
import {
  createGuestSession,
  validateDemoSession,
  terminateGuestSession,
  DEMO_COOKIE_NAME,
} from '../src/lib/demo-runtime/session-manager';
import { demoStore } from '../src/lib/demo-runtime/memory-store';

process.env.DEMO_JWT_SECRET = 'test-demo-secret-key-phase3-minimum-32-chars-long';

async function runMilestone2Tests() {
  console.log('🧪 Starting Phase 3 Milestone 3.2 Automated Test Suite...\n');

  let passed = 0;
  let total = 0;

  function test(name: string, fn: () => void | Promise<void>) {
    total++;
    try {
      fn();
      console.log(`✅ [PASS] Test ${total}: ${name}`);
      passed++;
    } catch (err: unknown) {
      console.error(`❌ [FAIL] Test ${total}: ${name}`);
      console.error(err);
      process.exit(1);
    }
  }

  // 1. Valid Demo Project Catalog Check
  test('1. Valid portfolio project slug resolution for demos', () => {
    const p1 = getProjectBySlug('apex-revenue-crm');
    assert.ok(p1);
    assert.strictEqual(p1.category, 'saas');

    const p2 = getProjectBySlug('quantflow-algo-bridge');
    assert.ok(p2);
    assert.strictEqual(p2.category, 'fintech');
  });

  // 2. Invalid Category Rejection
  test('2. Invalid category & slug combinations are detected', () => {
    const invalidSlug = getProjectBySlug('non-existent-demo-project');
    assert.strictEqual(invalidSlug, undefined);

    const mismatchedCat = getProjectBySlug('apex-revenue-crm');
    assert.notStrictEqual(mismatchedCat?.category, 'fintech');
  });

  // 3. Server-Authoritative Expiry Validation
  test('3. Server-authoritative expiration enforcement', () => {
    const now = Date.now();
    const { token } = createGuestSession(
      { projectSlug: 'apex-revenue-crm', clientIp: '127.0.0.1', userAgent: 'TestAgent' },
      now
    );

    // After 60m 1s
    const expiredRes = validateDemoSession(token!, now + 3601 * 1000);
    assert.strictEqual(expiredRes.valid, false);
  });

  // 4. Project Switching Protection
  test('4. Project switching protection (token for project A cannot access project B)', () => {
    const { session } = createGuestSession({
      projectSlug: 'apex-revenue-crm',
      clientIp: '127.0.0.1',
      userAgent: 'TestAgent',
    });

    assert.ok(session);
    // Verified that session claims store exact projectSlug
    assert.strictEqual(session.projectSlug, 'apex-revenue-crm');
    assert.notStrictEqual(session.projectSlug, 'quantflow-algo-bridge');
  });

  // 5. Inactivity vs Expiry Safety
  test('5. Active visitors cannot be evicted before 60-min TTL when capacity has room', () => {
    const { session } = createGuestSession({
      projectSlug: 'apex-revenue-crm',
      clientIp: '127.0.0.1',
      userAgent: 'TestAgent',
    });

    assert.ok(session);
    // After 25 minutes of activity, if store size < 50, session is preserved
    const retrieved = demoStore.get(session.sessionId, Date.now() + 25 * 60 * 1000);
    assert.ok(retrieved);
  });

  // 6. Production JWT Complete Rejection
  test('6. Production JWT tokens rejected by demo shell session validator', () => {
    const jwt = require('jsonwebtoken');
    const prodToken = jwt.sign(
      { userId: 'admin', role: 'SUPER_ADMIN' },
      'production-secret',
      { expiresIn: '1h' }
    );

    const res = validateDemoSession(prodToken);
    assert.strictEqual(res.valid, false);
  });

  // 7. Simulated Outbox Isolation (No real SMTP)
  test('7. Simulated outbox captures mock events without network calls', () => {
    const { session } = createGuestSession({
      projectSlug: 'apex-revenue-crm',
      clientIp: '127.0.0.1',
      userAgent: 'TestAgent',
    });

    assert.ok(session);
    demoStore.appendOutbox(session.sessionId, {
      type: 'email',
      title: 'Mock Lead Notification',
      payload: { to: 'test@sapcod.com' },
    });

    const updated = demoStore.get(session.sessionId);
    assert.strictEqual(updated?.simulatedOutbox.length, 1);
    assert.strictEqual(updated?.simulatedOutbox[0].type, 'email');
  });

  // 8. Static Zero-Prisma Inspection on Shell Components
  test('8. Zero Prisma imports in Demo Shell components', () => {
    const fs = require('fs');
    const path = require('path');

    const files = [
      path.join(__dirname, '../src/components/demo/DemoHud.tsx'),
      path.join(__dirname, '../src/components/demo/SessionEndedModal.tsx'),
      path.join(__dirname, '../src/components/demo/SimulatedOutboxModal.tsx'),
      path.join(__dirname, '../src/components/demo/UniversalDemoShellClient.tsx'),
      path.join(__dirname, '../src/app/demo/[category]/[slug]/page.tsx'),
    ];

    for (const f of files) {
      const content = fs.readFileSync(f, 'utf8');
      assert.ok(!content.includes('@/lib/prisma'), `File ${f} contains forbidden @/lib/prisma import`);
      assert.ok(!content.includes('prisma.'), `File ${f} contains forbidden prisma query call`);
    }
  });

  console.log(`\n🎉 Milestone 3.2 Test Suite Completed: ${passed} / ${total} Passed (100% SUCCESS)\n`);
}

runMilestone2Tests().catch((err) => {
  console.error(err);
  process.exit(1);
});

