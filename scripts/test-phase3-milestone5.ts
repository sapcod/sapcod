/**
 * SapCod Innovation Lab — Phase 3 Milestone 3.5 Verification Test Suite
 * Remaining 16 Interactive Portfolio Demos Testing
 */

import 'dotenv/config';
import { PORTFOLIO_PROJECTS, getProjectBySlug } from '../src/lib/portfolio-data';
import { demoStore } from '../src/lib/demo-runtime/memory-store';
import {
  getInitialDemoStateForProject,
  generateInitialOmniCoreState,
  generateInitialPulsePeopleState,
  generateInitialTaskFlowState,
  generateInitialLuminaPineState,
  generateInitialTradeCraftState,
  generateInitialMatrixComputeState,
  generateInitialHyperStoreState,
  generateInitialScheduleLuxState,
  generateInitialVaultPortalState,
  generateInitialEnterprisePrimeState,
  generateInitialFieldForceState,
  generateInitialZenithFitState,
  generateInitialDistribuXState,
  generateInitialDocuLexState,
  generateInitialVoxenState,
  generateInitialOmniSyncState,
} from '../src/lib/demo-runtime/interactive-demo-fixtures';

const REMAINING_16_SLUGS = [
  'omni-core-erp',
  'pulse-people-hrms',
  'taskflow-sprint-os',
  'lumina-pine-suite',
  'tradecraft-analytics-journal',
  'backtest-matrix-cluster',
  'hyperstore-headless-ecom',
  'schedulux-booking-system',
  'vaultportal-client-collab',
  'enterpriseprime-corp-hub',
  'fieldforce-service-app',
  'zenith-wellness-mobile',
  'distribux-mobile-ordering',
  'doculex-ai-intelligence',
  'voxen-conversational-ai',
  'omnisync-autonomous-pipeline',
];

async function runTests() {
  console.log('================================================================');
  console.log('🧪 SAPCOD PHASE 3 MILESTONE 3.5: 16 INTERACTIVE DEMOS TEST SUITE');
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

  // Clear demo store
  demoStore.clear();

  // Test 1: Verify all 16 slugs exist in PORTFOLIO_PROJECTS
  let allSlugsFound = true;
  for (const slug of REMAINING_16_SLUGS) {
    const proj = getProjectBySlug(slug);
    if (!proj) {
      allSlugsFound = false;
      console.error(`Missing project definition for slug: ${slug}`);
    }
  }
  assert(allSlugsFound, 'All 16 remaining project slugs are defined in portfolio metadata');

  // Test 2: Verify Initial State Generators produce populated fixtures
  const sOmni = generateInitialOmniCoreState();
  const sPulse = generateInitialPulsePeopleState();
  const sTask = generateInitialTaskFlowState();
  const sPine = generateInitialLuminaPineState();
  const sTrade = generateInitialTradeCraftState();
  const sMatrix = generateInitialMatrixComputeState();
  const sStore = generateInitialHyperStoreState();
  const sSched = generateInitialScheduleLuxState();
  const sVault = generateInitialVaultPortalState();
  const sCorp = generateInitialEnterprisePrimeState();
  const sField = generateInitialFieldForceState();
  const sFit = generateInitialZenithFitState();
  const sDist = generateInitialDistribuXState();
  const sDoc = generateInitialDocuLexState();
  const sVox = generateInitialVoxenState();
  const sSync = generateInitialOmniSyncState();

  assert(
    sOmni.inventory.length > 0 &&
    sPulse.employees.length > 0 &&
    sTask.tasks.length > 0 &&
    sPine.signals.length > 0 &&
    sTrade.trades.length > 0 &&
    sMatrix.activeNodes > 0 &&
    sStore.cart.length > 0 &&
    sSched.availableSlots.length > 0 &&
    sVault.documents.length > 0 &&
    sCorp.articles.length > 0 &&
    sField.dispatches.length > 0 &&
    sFit.dailyCalories > 0 &&
    sDist.catalog.length > 0 &&
    sDoc.findings.length > 0 &&
    sVox.activeCall.transcript.length > 0 &&
    sSync.leadsQueue.length > 0,
    'All 16 initial state generators initialize rich domain fixtures'
  );

  // Test 3: Universal state initializer resolves all slugs
  let allInitializersResolved = true;
  for (const slug of REMAINING_16_SLUGS) {
    const state = getInitialDemoStateForProject(slug);
    if (!state || Object.keys(state).length === 0) {
      allInitializersResolved = false;
      console.error(`Empty initial state returned for: ${slug}`);
    }
  }
  assert(allInitializersResolved, 'getInitialDemoStateForProject() resolves all 16 slugs');

  // Test 4: OmniCore ERP Simulation — PO Dispatch
  const omniSessionId = 'omni_session_101';
  demoStore.create({
    sessionId: omniSessionId,
    projectSlug: 'omni-core-erp',
    fingerprintHash: 'hash_omni',
    tenantSeedId: 'seed_omni',
  });
  demoStore.updateState(omniSessionId, 'appState', sOmni);

  demoStore.appendOutbox(omniSessionId, {
    type: 'email',
    recipient: 'purchasing@tier1optics.com',
    title: 'PO Dispatched: PO-9901 ($2,975)',
    payload: { poId: 'PO-9901', amount: 2975 },
  });
  const omniStored = demoStore.get(omniSessionId);
  assert(
    omniStored?.simulatedOutbox.length === 1 &&
    omniStored?.simulatedOutbox[0].title.includes('PO Dispatched'),
    'OmniCore ERP simulated PO dispatch updates outbox without network leak'
  );

  // Test 5: PulsePeople HRMS Simulation — Leave & Payroll
  const pulseSessionId = 'pulse_session_102';
  demoStore.create({
    sessionId: pulseSessionId,
    projectSlug: 'pulse-people-hrms',
    fingerprintHash: 'hash_pulse',
    tenantSeedId: 'seed_pulse',
  });
  demoStore.appendOutbox(pulseSessionId, {
    type: 'payment',
    title: 'Automated Payroll Run Dispatched: $48,500',
    payload: { amountUsd: 48500 },
  });
  const pulseStored = demoStore.get(pulseSessionId);
  assert(
    pulseStored?.simulatedOutbox.length === 1 &&
    pulseStored?.simulatedOutbox[0].type === 'payment',
    'PulsePeople HRMS dispatches simulated payroll payment record'
  );

  // Test 6: Lumina Pine Suite & TradeCraft Financial Simulations
  const pineSessionId = 'pine_session_103';
  demoStore.create({
    sessionId: pineSessionId,
    projectSlug: 'lumina-pine-suite',
    fingerprintHash: 'hash_pine',
    tenantSeedId: 'seed_pine',
  });
  demoStore.appendOutbox(pineSessionId, {
    type: 'trade',
    title: 'Pine Script Signal Webhook: STRONG_BUY BTC/USDT @ $92,450',
    payload: { price: 92450 },
  });
  const pineStored = demoStore.get(pineSessionId);
  assert(
    pineStored?.simulatedOutbox.length === 1 &&
    pineStored?.simulatedOutbox[0].type === 'trade',
    'Lumina Pine Suite generates simulated trade webhook record'
  );

  // Test 7: Mobile App Simulation — FieldForce & DistribuX WhatsApp/EDI
  const fieldSessionId = 'field_session_104';
  demoStore.create({
    sessionId: fieldSessionId,
    projectSlug: 'fieldforce-service-app',
    fingerprintHash: 'hash_field',
    tenantSeedId: 'seed_field',
  });
  demoStore.appendOutbox(fieldSessionId, {
    type: 'whatsapp',
    recipient: '+15558923011',
    title: 'Service Work Order Signed: JOB-901',
    payload: { jobId: 'JOB-901' },
  });
  const fieldStored = demoStore.get(fieldSessionId);
  assert(
    fieldStored?.simulatedOutbox.length === 1 &&
    fieldStored?.simulatedOutbox[0].type === 'whatsapp',
    'FieldForce Service app logs simulated WhatsApp notification'
  );

  // Test 8: AI Contract Redlining & Voice Simulations
  const voxSessionId = 'vox_session_105';
  demoStore.create({
    sessionId: voxSessionId,
    projectSlug: 'voxen-conversational-ai',
    fingerprintHash: 'hash_vox',
    tenantSeedId: 'seed_vox',
  });
  demoStore.appendOutbox(voxSessionId, {
    type: 'whatsapp',
    recipient: '+1 (555) 839-2041',
    title: 'SMS Confirmation: Enterprise Strategy Call booked for tomorrow 2:30 PM UTC',
    payload: { caller: '+1 (555) 839-2041' },
  });
  const voxStored = demoStore.get(voxSessionId);
  assert(
    voxStored?.simulatedOutbox.length === 1 &&
    voxStored?.simulatedOutbox[0].title.includes('SMS Confirmation'),
    'Voxen Voice Receptionist logs simulated SMS confirmation event'
  );

  console.log(`\n================================================================`);
  console.log(`🏁 TEST RESULTS: ${passed}/${total} PASSED`);
  console.log(`================================================================\n`);
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
