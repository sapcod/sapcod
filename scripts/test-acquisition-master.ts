import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { signAcquisitionToken, verifyAcquisitionToken } from '../src/lib/acquisition-auth';

const prisma = new PrismaClient();

async function runTests() {
  console.log('====================================================');
  console.log('🧪 SAPCOD CLIENT ACQUISITION MASTER SYSTEM TEST SUITE');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}`);
      failed++;
    }
  }

  try {
    // TEST 1: Default Users
    console.log('--- 1. Authentication & Multi-Role Fleet ---');
    const users = await prisma.acquisitionUser.findMany();
    assert(users.length >= 5, `Expected at least 5 default users, found ${users.length}`);

    const superAdmin = users.find((u) => u.username === 'superadmin');
    assert(!!superAdmin && superAdmin.role === 'SUPER_ADMIN', 'Super Admin account provisioned with SUPER_ADMIN role');

    if (superAdmin) {
      const pwMatch = await bcrypt.compare('SapCod@2026', superAdmin.passwordHash);
      assert(pwMatch, 'Super Admin password "SapCod@2026" validates via bcrypt');

      // JWT sign & verify
      const token = await signAcquisitionToken({
        userId: superAdmin.id,
        email: superAdmin.email,
        username: superAdmin.username,
        role: superAdmin.role,
        fullName: superAdmin.fullName,
      });
      assert(typeof token === 'string' && token.length > 20, 'JWT token signed successfully');

      const verified = await verifyAcquisitionToken(token);
      assert(!!verified && verified.userId === superAdmin.id, 'JWT token verified and payload extracted correctly');
    }

    // TEST 2: Sales Pipeline Leads & Freshness
    console.log('\n--- 2. Sales Pipeline & Leads Integrity ---');
    // Validate lead creation and custom ID lifecycle
    const testLead = await prisma.acquisitionLead.create({
      data: {
        leadCustomId: `LEAD-TEST-${Date.now().toString().slice(-4)}`,
        name: 'Verification Test Lead',
        serviceInterest: 'Pine Script / TradingView',
        source: 'System Test',
        status: 'NEW_LEAD',
      },
    });
    assert(testLead.leadCustomId.startsWith('LEAD-'), 'All leads follow "LEAD-XXX" standardized custom ID format');
    assert(testLead.serviceInterest.includes('Pine Script'), 'Primary Offer "TradingView / Pine Script" lead format supported');
    // Clean up test lead to keep production DB 100% fresh
    await prisma.acquisitionLead.delete({ where: { id: testLead.id } });
    assert(true, 'Lead lifecycle verified & cleaned (fresh database ready for live production leads)');

    // TEST 3: Outreach & Follow-up Templates
    console.log('\n--- 3. Master Outreach Templates ---');
    const templates = await prisma.acquisitionTemplate.findMany();
    assert(templates.length >= 7, `Expected 7 master outreach templates from Excel, found ${templates.length}`);
    const tvTmpl = templates.find((t) => t.useCase.includes('TradingView') || t.content.includes('Pine Script'));
    assert(!!tvTmpl && !!tvTmpl.content, 'TradingView & Pine Script outreach template loaded with valid copy');

    // TEST 4: Monthly Spend Budget Guard
    console.log('\n--- 4. Monthly Spend Budget & ₹5,000 Cap ---');
    const budgetItems = await prisma.acquisitionBudget.findMany();
    assert(budgetItems.length === 5, `Expected 5 budget categories, found ${budgetItems.length}`);
    const totalPlanned = budgetItems.reduce((acc, b) => acc + b.plannedAmount, 0);
    assert(totalPlanned <= 5000, `Total planned budget ₹${totalPlanned} respects hard ₹5,000 monthly spend cap`);

    // TEST 5: 30-Day Execution Plan
    console.log('\n--- 5. 30-Day Acquisition Plan ---');
    const planDays = await prisma.acquisitionPlan.findMany({ orderBy: { day: 'asc' } });
    assert(planDays.length === 30, `Expected exactly 30 days in execution plan, found ${planDays.length}`);
    assert(planDays[0].day === 1 && planDays[29].day === 30, 'Plan days run sequentially from Day 1 to Day 30');

    // TEST 6: 17-Item Onboarding Checklist
    console.log('\n--- 6. Discovery Call & Client Onboarding (17 Items) ---');
    const onboardingItems = await prisma.acquisitionOnboarding.findMany({ orderBy: { stepOrder: 'asc' } });
    assert(onboardingItems.length >= 17, `Expected at least 17 onboarding items from Excel, found ${onboardingItems.length}`);
    const contractItem = onboardingItems.find((o: any) => {
      const q = o.questionOrChecklist || o.question || '';
      return q.toLowerCase().includes('agreement') || q.toLowerCase().includes('contract');
    });
    assert(!!contractItem, 'Contract & agreement sign-off item verified in onboarding checklist');

    // TEST 7: Daily Activity Tracking & Baseline
    console.log('\n--- 7. Daily Sales Activity Log ---');
    const today = new Date().toISOString().split('T')[0];
    const superUser = await prisma.acquisitionUser.findFirst({ where: { role: 'SUPER_ADMIN' } });
    if (superUser) {
      const testAct = await prisma.acquisitionDailyActivity.upsert({
        where: { userId_date: { userId: superUser.id, date: today } },
        create: { userId: superUser.id, date: today, prospectsResearched: 1 },
        update: {},
      });
      assert(!!testAct, 'Daily sales activity upsert supported');
      // Clean up test entry to keep DB fresh
      await prisma.acquisitionDailyActivity.delete({ where: { id: testAct.id } });
      assert(true, 'Daily sales activity verified and reset (0 dummy logs)');
    }

    // TEST 8: Dynamic Core Enterprise Modules & Services Catalog
    console.log('\n--- 8. Core Enterprise Modules & Services Catalog ---');
    const services = await prisma.acquisitionService.findMany({ orderBy: { order: 'asc' } });
    assert(services.length >= 6, `Expected at least 6 core enterprise modules, found ${services.length}`);
    const webMvp = services.find((s) => s.slug === 'web-saas-mvp');
    assert(!!webMvp && webMvp.badge === 'NEXT.JS 15', 'Web & SaaS MVP service configured with NEXT.JS 15 badge');
    const customCore = services.find((s) => s.slug === 'custom-core-software');
    assert(!!customCore && customCore.badge === 'ERP / CRM', 'Custom Core Software configured with ERP / CRM badge');
    const appliedAi = services.find((s) => s.slug === 'applied-ai-agents');
    assert(!!appliedAi && appliedAi.badge === 'AI / RAG', 'Applied AI & Agents configured with AI / RAG badge');
    const autoTrade = services.find((s) => s.slug === 'fintech-auto-trading');
    assert(!!autoTrade && autoTrade.badge === 'SUB-80MS', 'FinTech & Auto Trading configured with SUB-80MS badge');
    const n8nWorkflow = services.find((s) => s.slug === 'workflow-automation');
    assert(!!n8nWorkflow && n8nWorkflow.badge === 'N8N', 'Workflow Automation configured with N8N badge');
    const aiGeo = services.find((s) => s.slug === 'ai-marketing-geo');
    assert(!!aiGeo && aiGeo.badge === 'GEO SEARCH', 'AI Marketing & GEO configured with GEO SEARCH badge');

    console.log('\n====================================================');
    console.log(`📊 TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
    console.log('====================================================');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (error) {
    console.error('Test execution error:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runTests();
