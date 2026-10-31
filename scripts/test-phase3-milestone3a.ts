import assert from 'assert';
import {
  generateInitialApexCrmState,
  CrmLead,
} from '../src/lib/demo-runtime/apex-crm-fixtures';
import {
  createGuestSession,
  validateDemoSession,
} from '../src/lib/demo-runtime/session-manager';
import { demoStore } from '../src/lib/demo-runtime/memory-store';

process.env.DEMO_JWT_SECRET = 'test-demo-secret-key-phase3-minimum-32-chars-long';

async function runCrmTests() {
  console.log('🧪 Starting Phase 3.3A ApexFlow CRM Automated Test Suite...\n');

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

  // 1. Initial State Generation
  test('1. Fixture generation produces valid initial CRM state with 6 leads', () => {
    const state = generateInitialApexCrmState();
    assert.strictEqual(state.leads.length, 6);
    assert.strictEqual(state.contacts.length, 4);
    assert.strictEqual(state.companies.length, 4);
    assert.strictEqual(state.activities.length, 3);
  });

  // 2. Multi-Session Isolation (Visitor A vs Visitor B)
  test('2. Multi-session isolation: Visitor A mutations never affect Visitor B', () => {
    // Session A
    const { session: sessionA } = createGuestSession({
      projectSlug: 'apex-revenue-crm',
      clientIp: '192.168.1.1',
      userAgent: 'AgentA',
    });
    // Session B
    const { session: sessionB } = createGuestSession({
      projectSlug: 'apex-revenue-crm',
      clientIp: '192.168.1.2',
      userAgent: 'AgentB',
    });

    assert.ok(sessionA);
    assert.ok(sessionB);

    // Initialize state
    sessionA.state.crm = generateInitialApexCrmState();
    sessionB.state.crm = generateInitialApexCrmState();

    // Visitor A creates a private lead
    sessionA.state.crm.leads.push({
      id: 'lead-private-A',
      fullName: 'Secret Client A',
      company: 'Alpha Corp',
      email: 'a@alpha.com',
      phone: '111',
      source: 'Organic Web',
      status: 'NEW',
      priority: 'HIGH',
      dealValue: 500000,
      stage: 'proposal',
      expectedCloseDate: '2026-12-01',
      notes: 'Secret Deal',
      createdAt: '2026-10-31',
    });

    // Verify Session A has 7 leads
    assert.strictEqual(sessionA.state.crm.leads.length, 7);
    // Verify Session B STILL has 6 leads (ZERO LEAKAGE)
    assert.strictEqual(sessionB.state.crm.leads.length, 6);
    assert.ok(!sessionB.state.crm.leads.some((l: any) => l.fullName === 'Secret Client A'));
  });

  // 3. Stage Movement Calculation
  test('3. Pipeline stage transitions calculate updated values accurately', () => {
    const state = generateInitialApexCrmState();
    const lead = state.leads.find((l) => l.id === 'lead-5');
    assert.ok(lead);
    assert.strictEqual(lead.stage, 'new');

    lead.stage = 'won';
    const totalWon = state.leads.filter((l) => l.stage === 'won').reduce((sum, l) => sum + l.dealValue, 0);
    assert.strictEqual(totalWon, 125000 + 22000);
  });

  // 4. Simulated Outbox Appends
  test('4. Simulated outbox captures simulated emails without network calls', () => {
    const { session } = createGuestSession({
      projectSlug: 'apex-revenue-crm',
      clientIp: '127.0.0.1',
      userAgent: 'TestAgent',
    });
    assert.ok(session);

    demoStore.appendOutbox(session.sessionId, {
      type: 'email',
      recipient: 'vikram.mehta@zenithlog.com',
      title: 'CRM Proposal Email',
      payload: { body: 'Here is your simulated enterprise proposal.' },
    });

    const refreshed = demoStore.get(session.sessionId);
    assert.strictEqual(refreshed?.simulatedOutbox.length, 1);
    assert.strictEqual(refreshed?.simulatedOutbox[0].recipient, 'vikram.mehta@zenithlog.com');
  });

  // 5. Zero Prisma Imports in ApexFlow codebase
  test('5. Zero Prisma imports in ApexFlow CRM codebase', () => {
    const fs = require('fs');
    const path = require('path');

    const files = [
      path.join(__dirname, '../src/lib/demo-runtime/apex-crm-fixtures.ts'),
      path.join(__dirname, '../src/app/api/demo/crm/route.ts'),
      path.join(__dirname, '../src/components/demo/apps/ApexCrmApp.tsx'),
    ];

    for (const f of files) {
      const content = fs.readFileSync(f, 'utf8');
      assert.ok(!content.includes('@/lib/prisma'), `File ${f} contains forbidden @/lib/prisma import`);
      assert.ok(!content.includes('prisma.'), `File ${f} contains forbidden prisma query call`);
    }
  });

  console.log(`\n🎉 Phase 3.3A Test Suite Completed: ${passed} / ${total} Passed (100% SUCCESS)\n`);
}

runCrmTests().catch((err) => {
  console.error(err);
  process.exit(1);
});

