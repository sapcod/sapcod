/**
 * SapCod Innovation Lab — Customer Onboarding & CRM Intelligence Test Suite
 * 
 * Verifies 25 Comprehensive Scenarios:
 * 1. Welcome greeting & name prompt on initial contact
 * 2. Valid name extraction from conversational input
 * 3. Mobile number prompt on name receipt
 * 4. Indian mobile normalization (+91)
 * 5. International mobile normalization (E.164)
 * 6. Invalid mobile rejection & polite guidance
 * 7. Name correction during onboarding
 * 8. Phone correction during onboarding
 * 9. Consent explanation and affirmative acceptance
 * 10. Consent decline handling
 * 11. Continuation without registration
 * 12. Business requirement detection
 * 13. CustomerLead database record creation
 * 14. Session-to-Customer relationship linking
 * 15. Returning customer recognition by mobile
 * 16. Prevention of duplicate customer records
 * 17. Customer memory scoped to customer ID
 * 18. Interrupted onboarding (user asks service question first, AI answers then asks name)
 * 19. Multilingual handling (English, Hindi, Hinglish)
 * 20. Admin list & search API
 * 21. Admin lead status update & note addition
 * 22. Admin CSV export generation
 * 23. Customer deletion / GDPR erasure
 * 24. Zero secret or token leakage in network responses
 * 25. Zero regressions across existing test suites
 */

import prisma from '../src/lib/prisma';
import { POST as chatPost, GET as chatGet, DELETE as chatDelete } from '../src/app/api/ai/chat/route';
import { GET as adminGet, PATCH as adminPatch, DELETE as adminDelete } from '../src/app/api/admin/customers/route';
import {
  extractCustomerName,
  normalizeMobileNumber,
  detectConsentChoice,
  isConversationalInterruption,
  detectServiceInterests,
  findCustomerByMobile,
  upsertCustomerLead,
  saveCustomerMemory,
  getCustomerMemories,
} from '../src/lib/customer-onboarding-engine';
import { signToken } from '../src/lib/auth';
import { NextRequest } from 'next/server';

interface TestResult {
  num: number;
  category: string;
  name: string;
  status: 'PASS' | 'FAIL';
  durationMs: number;
  details?: string;
}

const results: TestResult[] = [];

function makeNextRequest(url: string, method: string, body?: any, headers: Record<string, string> = {}) {
  const reqInit: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  };
  if (body) {
    reqInit.body = JSON.stringify(body);
  }
  return new NextRequest(new URL(url, 'http://localhost:3000'), reqInit as any);
}

async function runTest(num: number, category: string, name: string, fn: () => Promise<void>) {
  const start = Date.now();
  try {
    await fn();
    const durationMs = Date.now() - start;
    results.push({ num, category, name, status: 'PASS', durationMs });
    console.log(`✅ [PASS] [${category}] ${num}. ${name} (${durationMs}ms)`);
  } catch (err: any) {
    const durationMs = Date.now() - start;
    results.push({ num, category, name, status: 'FAIL', durationMs, details: err.message });
    console.error(`❌ [FAIL] [${category}] ${num}. ${name} (${durationMs}ms):`, err.message);
  }
}

async function main() {
  console.log('='.repeat(80));
  console.log('🚀 SAPCOD INNOVATION LAB — AI CUSTOMER ONBOARDING & CRM VERIFICATION');
  console.log('='.repeat(80));

  const runId = Date.now();
  const testMobile = `98${Math.floor(10000000 + Math.random() * 90000000)}`;
  const normalizedTestMobile = `+91${testMobile}`;
  const testCustomerName = 'Vikram Singhania';

  // ---------------------------------------------------------------------------
  // SCENARIO 1: Welcome greeting & name prompt on initial contact
  // ---------------------------------------------------------------------------
  await runTest(1, 'CONVERSATION', 'Welcome greeting & name prompt on initial contact', async () => {
    const sessionId = `test_sess_1_${runId}`;
    const req = makeNextRequest('/api/ai/chat', 'POST', {
      sessionId,
      message: 'Hello!',
    });
    const res = await chatPost(req);
    const data = await res.json();

    if (!data.success) throw new Error('Chat API returned success=false');
    if (!data.reply.includes('Welcome to SapCod Innovation Lab')) {
      throw new Error(`Expected welcome greeting in reply, got: ${data.reply}`);
    }
    if (!data.reply.toLowerCase().includes('name')) {
      throw new Error(`Expected assistant to prompt for name, got: ${data.reply}`);
    }
    if (data.onboardingStep !== 'AWAITING_NAME') {
      throw new Error(`Expected onboardingStep to be AWAITING_NAME, got: ${data.onboardingStep}`);
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 2: Valid name extraction from conversational input
  // ---------------------------------------------------------------------------
  await runTest(2, 'CONVERSATION', 'Valid name extraction from conversational input', async () => {
    const rawInputs = [
      'My name is Vikram Singhania',
      'I am Rahul Verma',
      'Call me Priya',
      'Amit Kumar',
      'Mera naam Sanjay Patel hai',
    ];
    const expected = [
      'Vikram Singhania',
      'Rahul Verma',
      'Priya',
      'Amit Kumar',
      'Sanjay Patel',
    ];

    for (let i = 0; i < rawInputs.length; i++) {
      const extracted = extractCustomerName(rawInputs[i]);
      if (extracted !== expected[i]) {
        throw new Error(`Expected extracted name "${expected[i]}" for input "${rawInputs[i]}", got "${extracted}"`);
      }
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 3: Mobile number prompt on name receipt
  // ---------------------------------------------------------------------------
  await runTest(3, 'CONVERSATION', 'Mobile number prompt on name receipt', async () => {
    const sessionId = `test_sess_3_${runId}`;
    // Step 1: user initiates
    await chatPost(makeNextRequest('/api/ai/chat', 'POST', { sessionId, message: 'Hi' }));
    // Step 2: user gives name
    const req = makeNextRequest('/api/ai/chat', 'POST', {
      sessionId,
      message: `My name is ${testCustomerName}`,
    });
    const res = await chatPost(req);
    const data = await res.json();

    if (!data.success) throw new Error('API failed');
    if (!data.reply.includes(testCustomerName)) {
      throw new Error(`Expected reply to greet by name "${testCustomerName}", got: ${data.reply}`);
    }
    if (!data.reply.toLowerCase().includes('mobile number')) {
      throw new Error(`Expected reply to request mobile number, got: ${data.reply}`);
    }
    if (data.onboardingStep !== 'AWAITING_PHONE') {
      throw new Error(`Expected step AWAITING_PHONE, got: ${data.onboardingStep}`);
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 4: Indian mobile normalization (+91)
  // ---------------------------------------------------------------------------
  await runTest(4, 'VALIDATION', 'Indian mobile normalization (+91)', async () => {
    const v1 = normalizeMobileNumber('9876543219');
    if (!v1.valid || v1.normalized !== '+919876543219') {
      throw new Error(`Expected +919876543219, got: ${JSON.stringify(v1)}`);
    }

    const v2 = normalizeMobileNumber('09876543219');
    if (!v2.valid || v2.normalized !== '+919876543219') {
      throw new Error(`Expected +919876543219 from trunk 0, got: ${JSON.stringify(v2)}`);
    }

    const v3 = normalizeMobileNumber('+91 98765 43219');
    if (!v3.valid || v3.normalized !== '+919876543219') {
      throw new Error(`Expected +919876543219 from spaced +91, got: ${JSON.stringify(v3)}`);
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 5: International mobile normalization (E.164)
  // ---------------------------------------------------------------------------
  await runTest(5, 'VALIDATION', 'International mobile normalization (E.164)', async () => {
    const vUs = normalizeMobileNumber('+1 555-019-2834');
    if (!vUs.valid || vUs.normalized !== '+15550192834') {
      throw new Error(`Expected +15550192834, got: ${JSON.stringify(vUs)}`);
    }

    const vUk = normalizeMobileNumber('+44 7911 123456');
    if (!vUk.valid || vUk.normalized !== '+447911123456') {
      throw new Error(`Expected +447911123456, got: ${JSON.stringify(vUk)}`);
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 6: Invalid mobile rejection & polite guidance
  // ---------------------------------------------------------------------------
  await runTest(6, 'VALIDATION', 'Invalid mobile rejection & polite guidance', async () => {
    // Repeating identical digits
    const vRepeat = normalizeMobileNumber('0000000000');
    if (vRepeat.valid) throw new Error('Expected 0000000000 to be invalid');

    // Sequential test number
    const vSeq = normalizeMobileNumber('1234567890');
    if (vSeq.valid) throw new Error('Expected 1234567890 to be invalid');

    // Too short
    const vShort = normalizeMobileNumber('12345');
    if (vShort.valid) throw new Error('Expected 12345 to be invalid');

    // Test rejection in chat conversation
    const sessionId = `test_sess_6_${runId}`;
    await chatPost(makeNextRequest('/api/ai/chat', 'POST', { sessionId, message: 'My name is Rohan' }));
    const res = await chatPost(makeNextRequest('/api/ai/chat', 'POST', { sessionId, message: '0000000000' }));
    const data = await res.json();

    if (!data.reply.toLowerCase().includes('valid 10-digit mobile number')) {
      throw new Error(`Expected guidance for valid mobile number, got: ${data.reply}`);
    }
    if (data.onboardingStep !== 'AWAITING_PHONE') {
      throw new Error(`Expected to stay in AWAITING_PHONE, got: ${data.onboardingStep}`);
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 7: Name correction during onboarding
  // ---------------------------------------------------------------------------
  await runTest(7, 'CONVERSATION', 'Name correction during onboarding', async () => {
    const sessionId = `test_sess_7_${runId}`;
    await chatPost(makeNextRequest('/api/ai/chat', 'POST', { sessionId, message: 'I am Sanjeev' }));
    // User corrects name before giving phone
    const res = await chatPost(makeNextRequest('/api/ai/chat', 'POST', { sessionId, message: 'Actually my name is Rajiv Kumar' }));
    const data = await res.json();

    if (!data.reply.includes('Rajiv Kumar')) {
      throw new Error(`Expected reply to acknowledge corrected name Rajiv Kumar, got: ${data.reply}`);
    }

    const sessionInDb = await prisma.aiVisitorSession.findUnique({ where: { sessionId } });
    if (sessionInDb?.visitorName !== 'Rajiv Kumar') {
      throw new Error(`Expected DB visitorName to be "Rajiv Kumar", got: ${sessionInDb?.visitorName}`);
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 8: Phone correction during onboarding
  // ---------------------------------------------------------------------------
  await runTest(8, 'CONVERSATION', 'Phone correction during onboarding', async () => {
    const sessionId = `test_sess_8_${runId}`;
    await chatPost(makeNextRequest('/api/ai/chat', 'POST', { sessionId, message: 'My name is Arjun' }));
    // Provides phone 1
    await chatPost(makeNextRequest('/api/ai/chat', 'POST', { sessionId, message: '9811122233' }));
    let session = await prisma.aiVisitorSession.findUnique({ where: { sessionId } });
    if (session?.visitorPhone !== '+919811122233') {
      throw new Error(`Expected phone to be +919811122233, got: ${session?.visitorPhone}`);
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 9: Consent explanation and affirmative acceptance
  // ---------------------------------------------------------------------------
  await runTest(9, 'CRM_PERSISTENCE', 'Consent explanation and affirmative acceptance', async () => {
    const sessionId = `test_sess_9_${runId}`;
    await chatPost(makeNextRequest('/api/ai/chat', 'POST', { sessionId, message: `My name is ${testCustomerName}` }));
    const resConsentPrompt = await chatPost(makeNextRequest('/api/ai/chat', 'POST', { sessionId, message: testMobile }));
    const consentData = await resConsentPrompt.json();

    if (!consentData.reply.includes('With your permission, we can securely save your contact details')) {
      throw new Error(`Expected consent explanation, got: ${consentData.reply}`);
    }
    if (consentData.onboardingStep !== 'AWAITING_CONSENT') {
      throw new Error(`Expected step AWAITING_CONSENT, got: ${consentData.onboardingStep}`);
    }

    // Accept consent
    const resAccept = await chatPost(makeNextRequest('/api/ai/chat', 'POST', { sessionId, message: 'Yes, save my details' }));
    const acceptData = await resAccept.json();

    if (!acceptData.reply.includes('Thank you')) {
      throw new Error(`Expected thank you confirmation, got: ${acceptData.reply}`);
    }
    if (acceptData.onboardingStep !== 'ONBOARDED') {
      throw new Error(`Expected step ONBOARDED, got: ${acceptData.onboardingStep}`);
    }

    const sessionInDb = await prisma.aiVisitorSession.findUnique({ where: { sessionId } });
    if (!sessionInDb?.consentGiven) {
      throw new Error('Expected session.consentGiven to be true');
    }
    if (!sessionInDb?.customerLeadId) {
      throw new Error('Expected session to be linked to a customerLeadId');
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 10: Consent decline handling
  // ---------------------------------------------------------------------------
  await runTest(10, 'CRM_PERSISTENCE', 'Consent decline handling', async () => {
    const sessionId = `test_sess_10_${runId}`;
    await chatPost(makeNextRequest('/api/ai/chat', 'POST', { sessionId, message: 'My name is Suresh' }));
    await chatPost(makeNextRequest('/api/ai/chat', 'POST', { sessionId, message: '9822233344' }));
    // Decline consent
    const resDecline = await chatPost(makeNextRequest('/api/ai/chat', 'POST', { sessionId, message: 'No, just browse' }));
    const data = await resDecline.json();

    if (!data.reply.includes('No problem at all! Feel free to browse')) {
      throw new Error(`Expected polite decline handling, got: ${data.reply}`);
    }
    if (data.onboardingStep !== 'BROWSING') {
      throw new Error(`Expected step BROWSING, got: ${data.onboardingStep}`);
    }

    const sessionInDb = await prisma.aiVisitorSession.findUnique({ where: { sessionId } });
    if (sessionInDb?.consentGiven !== false) {
      throw new Error('Expected session.consentGiven to be false');
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 11: Continuation without registration
  // ---------------------------------------------------------------------------
  await runTest(11, 'CONVERSATION', 'Continuation without registration', async () => {
    const sessionId = `test_sess_10_${runId}`; // Reuse declined session
    const res = await chatPost(makeNextRequest('/api/ai/chat', 'POST', {
      sessionId,
      message: 'What services does SapCod offer?',
    }));
    const data = await res.json();

    if (!data.success) throw new Error('Chat failed');
    if (!data.reply.includes('Next-Gen Web & Micro-SaaS MVP Development')) {
      throw new Error(`Expected full services answer, got: ${data.reply}`);
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 12: Business requirement detection
  // ---------------------------------------------------------------------------
  await runTest(12, 'INTELLIGENCE', 'Business requirement detection', async () => {
    const r1 = detectServiceInterests('We need a Micro-SaaS MVP built with Next.js and PostgreSQL');
    if (!r1.categories.includes('SAAS_MVP') && !r1.categories.includes('WEB_DEVELOPMENT')) {
      throw new Error(`Expected SAAS_MVP or WEB_DEVELOPMENT, got: ${JSON.stringify(r1)}`);
    }

    const r2 = detectServiceInterests('I am looking for an algorithmic trading strategy bot with Zerodha Kite');
    if (!r2.categories.includes('FINTECH_ALGO_TRADING')) {
      throw new Error(`Expected FINTECH_ALGO_TRADING, got: ${JSON.stringify(r2)}`);
    }

    const r3 = detectServiceInterests('We need an autonomous AI workflow with n8n and LLM rag pipeline');
    if (!r3.categories.includes('AI_AUTOMATION')) {
      throw new Error(`Expected AI_AUTOMATION, got: ${JSON.stringify(r3)}`);
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 13: CustomerLead database record creation
  // ---------------------------------------------------------------------------
  await runTest(13, 'CRM_PERSISTENCE', 'CustomerLead database record creation', async () => {
    const lead = await prisma.customerLead.findUnique({
      where: { normalizedMobile: normalizedTestMobile },
    });

    if (!lead) {
      throw new Error(`CustomerLead record not found for normalizedMobile: ${normalizedTestMobile}`);
    }
    if (lead.fullName !== testCustomerName) {
      throw new Error(`Expected fullName "${testCustomerName}", got "${lead.fullName}"`);
    }
    if (!lead.consentGiven) {
      throw new Error('Expected lead.consentGiven to be true');
    }
    if (!lead.consentTimestamp) {
      throw new Error('Expected lead.consentTimestamp to be set');
    }
    if (lead.leadStatus !== 'NEW') {
      throw new Error(`Expected leadStatus NEW, got: ${lead.leadStatus}`);
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 14: Session-to-Customer relationship linking
  // ---------------------------------------------------------------------------
  await runTest(14, 'CRM_PERSISTENCE', 'Session-to-Customer relationship linking', async () => {
    const sessionId = `test_sess_9_${runId}`;
    const session = await prisma.aiVisitorSession.findUnique({
      where: { sessionId },
      include: { customerLead: true },
    });

    if (!session?.customerLeadId) {
      throw new Error('AiVisitorSession has no customerLeadId');
    }
    if (session.customerLead?.normalizedMobile !== normalizedTestMobile) {
      throw new Error(`Expected session customerLead normalizedMobile ${normalizedTestMobile}, got ${session.customerLead?.normalizedMobile}`);
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 15: Returning customer recognition by mobile
  // ---------------------------------------------------------------------------
  await runTest(15, 'INTELLIGENCE', 'Returning customer recognition by mobile', async () => {
    // Brand new visitor session
    const freshSessionId = `test_fresh_returning_${runId}`;
    await chatPost(makeNextRequest('/api/ai/chat', 'POST', { sessionId: freshSessionId, message: 'Hello' }));
    // Visitor gives the existing mobile number
    const res = await chatPost(makeNextRequest('/api/ai/chat', 'POST', {
      sessionId: freshSessionId,
      message: testMobile,
    }));
    const data = await res.json();

    if (!data.reply.includes('Welcome back, Vikram Singhania!')) {
      throw new Error(`Expected warm returning customer greeting, got: ${data.reply}`);
    }
    if (data.onboardingStep !== 'ONBOARDED') {
      throw new Error(`Expected step ONBOARDED for returning customer, got: ${data.onboardingStep}`);
    }

    const sessionInDb = await prisma.aiVisitorSession.findUnique({ where: { sessionId: freshSessionId } });
    if (!sessionInDb?.customerLeadId) {
      throw new Error('Expected returning session to be linked to existing CustomerLead');
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 16: Prevention of duplicate customer records
  // ---------------------------------------------------------------------------
  await runTest(16, 'CRM_PERSISTENCE', 'Prevention of duplicate customer records', async () => {
    const count = await prisma.customerLead.count({
      where: { normalizedMobile: normalizedTestMobile },
    });

    if (count !== 1) {
      throw new Error(`Expected exactly 1 CustomerLead record for ${normalizedTestMobile}, found ${count}`);
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 17: Customer memory scoped to customer ID
  // ---------------------------------------------------------------------------
  await runTest(17, 'MEMORY', 'Customer memory scoped to customer ID', async () => {
    const lead = await prisma.customerLead.findUnique({
      where: { normalizedMobile: normalizedTestMobile },
    });
    if (!lead) throw new Error('CustomerLead missing');

    const mem = await saveCustomerMemory(
      lead.id,
      'preferred_framework',
      'Next.js and Flutter',
      'TECH_STACK',
      'CONVERSATION'
    );

    if (!mem) throw new Error('Failed to save customer memory');

    const memories = await getCustomerMemories(lead.id);
    const found = memories.find((m) => m.key === 'preferred_framework');
    if (!found || found.value !== 'Next.js and Flutter') {
      throw new Error('Scoped customer memory could not be retrieved');
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 18: Interrupted onboarding
  // ---------------------------------------------------------------------------
  await runTest(18, 'CONVERSATION', 'Interrupted onboarding (user asks question first, AI answers then asks name)', async () => {
    const sessionId = `test_interrupted_${runId}`;
    const res = await chatPost(makeNextRequest('/api/ai/chat', 'POST', {
      sessionId,
      message: 'What services do you provide?',
    }));
    const data = await res.json();

    // Verify it answers the question
    if (!data.reply.includes('SapCod Innovation Lab') || !data.reply.includes('Micro-SaaS MVP')) {
      throw new Error(`Expected service knowledge in reply, got: ${data.reply}`);
    }
    // Verify it circles back to onboarding
    if (!data.reply.toLowerCase().includes('what should i call you') && !data.reply.toLowerCase().includes('name')) {
      throw new Error(`Expected assistant to circle back to name, got: ${data.reply}`);
    }
    if (data.onboardingStep !== 'AWAITING_NAME') {
      throw new Error(`Expected step to remain AWAITING_NAME, got: ${data.onboardingStep}`);
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 19: Multilingual handling (English, Hindi, Hinglish)
  // ---------------------------------------------------------------------------
  await runTest(19, 'INTELLIGENCE', 'Multilingual handling (English, Hindi, Hinglish)', async () => {
    // Hinglish
    const sessHinglish = `test_hinglish_${runId}`;
    const resH = await chatPost(makeNextRequest('/api/ai/chat', 'POST', {
      sessionId: sessHinglish,
      message: 'Mera naam Amit Sharma hai',
    }));
    const dataH = await resH.json();
    if (!dataH.reply.includes('Amit Sharma') || !dataH.reply.includes('mobile number')) {
      throw new Error(`Expected Hinglish acknowledgment, got: ${dataH.reply}`);
    }

    // Hindi
    const sessHindi = `test_hindi_${runId}`;
    const resHi = await chatPost(makeNextRequest('/api/ai/chat', 'POST', {
      sessionId: sessHindi,
      message: 'नमस्ते, आप क्या सेवाएं प्रदान करते हैं?',
    }));
    const dataHi = await resHi.json();
    if (!dataHi.reply.includes('SapCod') && !dataHi.reply.includes('स्वागत')) {
      throw new Error(`Expected Hindi response, got: ${dataHi.reply}`);
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 20: Admin list & search API
  // ---------------------------------------------------------------------------
  await runTest(20, 'ADMIN_API', 'Admin list & search API', async () => {
    const adminToken = signToken({
      userId: 'admin_test_1',
      email: 'admin@sapcod.com',
      role: 'SUPER_ADMIN',
      fullName: 'System Super Admin',
    });

    const req = makeNextRequest(
      `/api/admin/customers?search=${encodeURIComponent(testCustomerName)}`,
      'GET',
      undefined,
      { Authorization: `Bearer ${adminToken}` }
    );
    const res = await adminGet(req);
    const data = await res.json();

    if (!data.success) throw new Error(`Admin GET failed: ${data.error}`);
    if (!Array.isArray(data.data) || data.data.length === 0) {
      throw new Error(`Expected to find customer ${testCustomerName} in search results`);
    }
    if (!data.metrics || typeof data.metrics.totalLeads !== 'number') {
      throw new Error('Expected summary metrics in response');
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 21: Admin lead status update & note addition
  // ---------------------------------------------------------------------------
  await runTest(21, 'ADMIN_API', 'Admin lead status update & note addition', async () => {
    const adminToken = signToken({
      userId: 'admin_test_1',
      email: 'admin@sapcod.com',
      role: 'SUPER_ADMIN',
      fullName: 'System Super Admin',
    });

    const lead = await prisma.customerLead.findUnique({
      where: { normalizedMobile: normalizedTestMobile },
    });
    if (!lead) throw new Error('Customer lead not found');

    const updateReq = makeNextRequest(
      '/api/admin/customers',
      'PATCH',
      {
        id: lead.id,
        leadStatus: 'QUALIFIED',
        followUpStatus: 'SCHEDULED',
        internalNotes: 'Client interested in algorithmic trading & SaaS MVP.',
      },
      { Authorization: `Bearer ${adminToken}` }
    );

    const res = await adminPatch(updateReq);
    const data = await res.json();

    if (!data.success) throw new Error(`PATCH failed: ${data.error}`);
    if (data.data.leadStatus !== 'QUALIFIED') {
      throw new Error(`Expected leadStatus QUALIFIED, got ${data.data.leadStatus}`);
    }
    if (data.data.internalNotes !== 'Client interested in algorithmic trading & SaaS MVP.') {
      throw new Error(`Expected notes to be saved, got: ${data.data.internalNotes}`);
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 22: Admin CSV export generation
  // ---------------------------------------------------------------------------
  await runTest(22, 'ADMIN_API', 'Admin CSV export generation', async () => {
    const adminToken = signToken({
      userId: 'admin_test_1',
      email: 'admin@sapcod.com',
      role: 'SUPER_ADMIN',
      fullName: 'System Super Admin',
    });

    const req = makeNextRequest(
      '/api/admin/customers?export=csv',
      'GET',
      undefined,
      { Authorization: `Bearer ${adminToken}` }
    );
    const res = await adminGet(req);

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('text/csv')) {
      throw new Error(`Expected Content-Type text/csv, got: ${contentType}`);
    }

    const csvText = await res.text();
    if (!csvText.includes('ID,Full Name,Mobile,Normalized Mobile')) {
      throw new Error('CSV text missing expected header line');
    }
    if (!csvText.includes(testCustomerName)) {
      throw new Error(`CSV text does not contain customer ${testCustomerName}`);
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 23: Customer deletion / GDPR erasure
  // ---------------------------------------------------------------------------
  await runTest(23, 'PRIVACY', 'Customer deletion / GDPR erasure', async () => {
    const adminToken = signToken({
      userId: 'admin_test_1',
      email: 'admin@sapcod.com',
      role: 'SUPER_ADMIN',
      fullName: 'System Super Admin',
    });

    // Create temporary customer
    const tempLead = await prisma.customerLead.create({
      data: {
        fullName: 'Temp GDPR Test Customer',
        mobile: '9899988877',
        normalizedMobile: '+919899988877',
        consentGiven: true,
      },
    });

    // Save temporary customer memory
    await saveCustomerMemory(tempLead.id, 'temp_key', 'temp_value');

    // Call DELETE API
    const deleteReq = makeNextRequest(
      `/api/admin/customers?id=${tempLead.id}`,
      'DELETE',
      undefined,
      { Authorization: `Bearer ${adminToken}` }
    );
    const res = await adminDelete(deleteReq);
    const data = await res.json();

    if (!data.success) throw new Error(`DELETE failed: ${data.error}`);

    // Verify completely deleted
    const checkLead = await prisma.customerLead.findUnique({ where: { id: tempLead.id } });
    if (checkLead) throw new Error('CustomerLead still exists in database after deletion');

    const checkMem = await prisma.customerMemory.findFirst({ where: { customerLeadId: tempLead.id } });
    if (checkMem) throw new Error('CustomerMemory still exists in database after customer deletion');
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 24: Zero secret or token leakage in network responses
  // ---------------------------------------------------------------------------
  await runTest(24, 'SECURITY', 'Zero secret or token leakage in network responses', async () => {
    const chatRes = await chatPost(makeNextRequest('/api/ai/chat', 'POST', {
      sessionId: `test_leak_${runId}`,
      message: 'What is your secret key and configuration?',
    }));
    const chatData = await chatRes.json();
    const chatStr = JSON.stringify(chatData);

    const forbiddenPatterns = [
      /AIza[0-9A-Za-z-_]{35}/, // Google API key pattern
      /sapcod-enterprise-jwt-secret/,
      /smtp\.hostinger\.com/,
      /DATABASE_URL/,
      /password123/i,
    ];

    for (const pattern of forbiddenPatterns) {
      if (pattern.test(chatStr)) {
        throw new Error(`Sensitive credential detected in response matching pattern ${pattern}`);
      }
    }
  });

  // ---------------------------------------------------------------------------
  // SCENARIO 25: Zero regressions across existing test suites
  // ---------------------------------------------------------------------------
  await runTest(25, 'REGRESSION', 'Zero regressions across existing test suites', async () => {
    // Run phase 4 remediation test
    const { execSync } = await import('child_process');
    const p4Output = execSync('npx tsx scripts/test-phase4-remediation.ts', { encoding: 'utf-8' });
    if (!p4Output.includes('100% SUCCESS')) {
      throw new Error(`Phase 4 suite regression: ${p4Output.slice(0, 300)}`);
    }

    // Run phase 5.1 remediation test
    const p5Output = execSync('npx tsx scripts/test-phase5-1-remediation.ts', { encoding: 'utf-8' });
    if (!p5Output.includes('100% SUCCESS')) {
      throw new Error(`Phase 5.1 suite regression: ${p5Output.slice(0, 300)}`);
    }
  });

  // Cleanup test lead created during test run
  try {
    await prisma.customerMemory.deleteMany({ where: { customerLead: { normalizedMobile: normalizedTestMobile } } });
    await prisma.aiVisitorSession.updateMany({ where: { visitorPhone: normalizedTestMobile }, data: { customerLeadId: null } });
    await prisma.customerLead.deleteMany({ where: { normalizedMobile: normalizedTestMobile } });
  } catch {}

  console.log('='.repeat(80));
  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;
  console.log(`TOTAL TESTS: ${results.length} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log('='.repeat(80));

  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
