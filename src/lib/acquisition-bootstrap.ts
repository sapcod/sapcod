import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

let isAcquisitionBootstrapped = false;

// Helper to execute single SQL statement safely
async function safeExecute(sql: string, description: string): Promise<boolean> {
  try {
    await prisma.$executeRawUnsafe(sql);
    return true;
  } catch (err: any) {
    const msg = (err?.message || '').toLowerCase();
    // Ignore harmless warnings like table/index already exists
    if (
      msg.includes('already exists') ||
      msg.includes('duplicate') ||
      msg.includes('already an index')
    ) {
      return true;
    }
    console.warn(`[Acquisition DB Warning - ${description}]:`, err?.message);
    return false;
  }
}

export async function ensureAcquisitionSystemReady(force = false): Promise<boolean> {
  if (isAcquisitionBootstrapped && !force) {
    return true;
  }

  try {
    const isSqlite = (process.env.DATABASE_URL || '').startsWith('file:');
    if (!isSqlite) {
      await prisma.acquisitionUser.count().catch(() => 0);
      isAcquisitionBootstrapped = true;
      return true;
    }

    // 0. Disable foreign keys temporarily during schema setup to prevent circular dependency errors
    await safeExecute('PRAGMA foreign_keys = OFF;', 'Disable Foreign Keys');

    // 1. AcquisitionTeam
    await safeExecute(
      `CREATE TABLE IF NOT EXISTS "AcquisitionTeam" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "name" TEXT NOT NULL,
        "description" TEXT,
        "managerId" TEXT,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );`,
      'Create AcquisitionTeam'
    );

    // 2. AcquisitionUser
    await safeExecute(
      `CREATE TABLE IF NOT EXISTS "AcquisitionUser" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "username" TEXT NOT NULL,
        "email" TEXT NOT NULL,
        "passwordHash" TEXT NOT NULL,
        "fullName" TEXT NOT NULL,
        "role" TEXT NOT NULL DEFAULT 'SALES_EXECUTIVE',
        "teamId" TEXT,
        "phone" TEXT,
        "avatar" TEXT,
        "isActive" BOOLEAN NOT NULL DEFAULT 1,
        "lastLogin" DATETIME,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );`,
      'Create AcquisitionUser'
    );
    await safeExecute(
      `CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionUser_username_key" ON "AcquisitionUser"("username");`,
      'Index AcquisitionUser_username_key'
    );
    await safeExecute(
      `CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionUser_email_key" ON "AcquisitionUser"("email");`,
      'Index AcquisitionUser_email_key'
    );
    await safeExecute(
      `CREATE INDEX IF NOT EXISTS "AcquisitionUser_role_idx" ON "AcquisitionUser"("role");`,
      'Index AcquisitionUser_role_idx'
    );

    // 3. AcquisitionLead
    await safeExecute(
      `CREATE TABLE IF NOT EXISTS "AcquisitionLead" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "leadCustomId" TEXT NOT NULL,
        "name" TEXT NOT NULL,
        "companyOrChannel" TEXT,
        "country" TEXT,
        "prospectType" TEXT,
        "serviceInterest" TEXT NOT NULL,
        "source" TEXT NOT NULL,
        "status" TEXT NOT NULL DEFAULT 'NEW_LEAD',
        "profileUrl" TEXT,
        "email" TEXT,
        "phone" TEXT,
        "firstContacted" DATETIME,
        "lastContacted" DATETIME,
        "nextFollowUp" DATETIME,
        "estimatedBudget" REAL,
        "currency" TEXT NOT NULL DEFAULT 'INR',
        "notes" TEXT,
        "painPoint" TEXT,
        "assignedUserId" TEXT,
        "teamId" TEXT,
        "customerLeadId" TEXT,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );`,
      'Create AcquisitionLead'
    );
    await safeExecute(
      `CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionLead_leadCustomId_key" ON "AcquisitionLead"("leadCustomId");`,
      'Index AcquisitionLead_leadCustomId_key'
    );
    await safeExecute(
      `CREATE INDEX IF NOT EXISTS "AcquisitionLead_status_idx" ON "AcquisitionLead"("status");`,
      'Index AcquisitionLead_status_idx'
    );

    // 4. AcquisitionLeadActivity
    await safeExecute(
      `CREATE TABLE IF NOT EXISTS "AcquisitionLeadActivity" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "leadId" TEXT NOT NULL,
        "userId" TEXT,
        "type" TEXT NOT NULL,
        "title" TEXT NOT NULL,
        "description" TEXT,
        "metadata" TEXT,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );`,
      'Create AcquisitionLeadActivity'
    );

    // 5. AcquisitionFollowUp
    await safeExecute(
      `CREATE TABLE IF NOT EXISTS "AcquisitionFollowUp" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "leadId" TEXT NOT NULL,
        "userId" TEXT,
        "scheduledDate" DATETIME NOT NULL,
        "dueDate" DATETIME,
        "status" TEXT NOT NULL DEFAULT 'PENDING',
        "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
        "notes" TEXT,
        "completedAt" DATETIME,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );`,
      'Create AcquisitionFollowUp'
    );

    // 6. AcquisitionTask
    await safeExecute(
      `CREATE TABLE IF NOT EXISTS "AcquisitionTask" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "title" TEXT NOT NULL,
        "description" TEXT,
        "assignedUserId" TEXT,
        "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
        "dueDate" DATETIME,
        "status" TEXT NOT NULL DEFAULT 'TODO',
        "category" TEXT,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );`,
      'Create AcquisitionTask'
    );

    // 7. AcquisitionProposal
    await safeExecute(
      `CREATE TABLE IF NOT EXISTS "AcquisitionProposal" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "proposalCustomId" TEXT NOT NULL,
        "leadId" TEXT,
        "authorId" TEXT,
        "clientOrCompany" TEXT NOT NULL,
        "projectName" TEXT NOT NULL,
        "service" TEXT NOT NULL,
        "scopeSummary" TEXT NOT NULL,
        "quotedAmount" REAL NOT NULL,
        "currency" TEXT NOT NULL DEFAULT 'INR',
        "sentDate" DATETIME,
        "validUntil" DATETIME,
        "status" TEXT NOT NULL DEFAULT 'DRAFT',
        "nextFollowUp" DATETIME,
        "notes" TEXT,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );`,
      'Create AcquisitionProposal'
    );
    await safeExecute(
      `CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionProposal_proposalCustomId_key" ON "AcquisitionProposal"("proposalCustomId");`,
      'Index AcquisitionProposal_proposalCustomId_key'
    );

    // 8. AcquisitionTemplate
    await safeExecute(
      `CREATE TABLE IF NOT EXISTS "AcquisitionTemplate" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "useCase" TEXT NOT NULL,
        "channel" TEXT NOT NULL,
        "content" TEXT NOT NULL,
        "personalizationReminder" TEXT,
        "category" TEXT NOT NULL DEFAULT 'OUTREACH',
        "isDefault" BOOLEAN NOT NULL DEFAULT 1,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );`,
      'Create AcquisitionTemplate'
    );

    // 9. AcquisitionBudget
    await safeExecute(
      `CREATE TABLE IF NOT EXISTS "AcquisitionBudget" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "category" TEXT NOT NULL,
        "plannedAmount" REAL NOT NULL,
        "actualAmount" REAL NOT NULL DEFAULT 0,
        "currency" TEXT NOT NULL DEFAULT 'INR',
        "purpose" TEXT,
        "notes" TEXT,
        "month" INTEGER NOT NULL,
        "year" INTEGER NOT NULL,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );`,
      'Create AcquisitionBudget'
    );
    await safeExecute(
      `CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionBudget_category_month_year_key" ON "AcquisitionBudget"("category", "month", "year");`,
      'Index AcquisitionBudget_category_month_year_key'
    );

    // 10. AcquisitionDailyActivity
    await safeExecute(
      `CREATE TABLE IF NOT EXISTS "AcquisitionDailyActivity" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "userId" TEXT NOT NULL,
        "date" TEXT NOT NULL,
        "prospectsResearched" INTEGER NOT NULL DEFAULT 0,
        "personalizedMessages" INTEGER NOT NULL DEFAULT 0,
        "followUps" INTEGER NOT NULL DEFAULT 0,
        "replies" INTEGER NOT NULL DEFAULT 0,
        "qualifiedConversations" INTEGER NOT NULL DEFAULT 0,
        "callsMeetings" INTEGER NOT NULL DEFAULT 0,
        "proposalsSent" INTEGER NOT NULL DEFAULT 0,
        "demosContentTasks" INTEGER NOT NULL DEFAULT 0,
        "hoursSpent" REAL NOT NULL DEFAULT 0,
        "learningNotes" TEXT,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );`,
      'Create AcquisitionDailyActivity'
    );
    await safeExecute(
      `CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionDailyActivity_userId_date_key" ON "AcquisitionDailyActivity"("userId", "date");`,
      'Index AcquisitionDailyActivity_userId_date_key'
    );

    // 11. AcquisitionPlan
    await safeExecute(
      `CREATE TABLE IF NOT EXISTS "AcquisitionPlan" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "day" INTEGER NOT NULL,
        "phase" TEXT NOT NULL,
        "action" TEXT NOT NULL,
        "deliverable" TEXT NOT NULL,
        "targetCheck" TEXT NOT NULL,
        "status" TEXT NOT NULL DEFAULT 'NOT_STARTED',
        "assignedUserId" TEXT,
        "completedDate" DATETIME,
        "notes" TEXT,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );`,
      'Create AcquisitionPlan'
    );
    await safeExecute(
      `CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionPlan_day_key" ON "AcquisitionPlan"("day");`,
      'Index AcquisitionPlan_day_key'
    );

    // 12. AcquisitionOnboarding
    await safeExecute(
      `CREATE TABLE IF NOT EXISTS "AcquisitionOnboarding" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "leadId" TEXT,
        "stepOrder" INTEGER NOT NULL,
        "stage" TEXT NOT NULL,
        "questionOrChecklist" TEXT NOT NULL,
        "clientAnswer" TEXT,
        "isDone" BOOLEAN NOT NULL DEFAULT 0,
        "notes" TEXT,
        "assignedStaff" TEXT,
        "completedAt" DATETIME,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );`,
      'Create AcquisitionOnboarding'
    );

    // 13. AcquisitionAuditLog
    await safeExecute(
      `CREATE TABLE IF NOT EXISTS "AcquisitionAuditLog" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "userId" TEXT,
        "userEmail" TEXT,
        "action" TEXT NOT NULL,
        "entity" TEXT NOT NULL,
        "entityId" TEXT,
        "details" TEXT,
        "ipAddress" TEXT,
        "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );`,
      'Create AcquisitionAuditLog'
    );

    // 14. AcquisitionService
    await safeExecute(
      `CREATE TABLE IF NOT EXISTS "AcquisitionService" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "name" TEXT NOT NULL,
        "slug" TEXT NOT NULL,
        "category" TEXT NOT NULL DEFAULT 'Core Software',
        "badge" TEXT,
        "description" TEXT NOT NULL,
        "typicalPriceInr" REAL,
        "typicalPriceUsd" REAL,
        "typicalTimeline" TEXT,
        "targetAudience" TEXT,
        "deliverables" TEXT,
        "outreachAngle" TEXT,
        "isActive" BOOLEAN NOT NULL DEFAULT 1,
        "order" INTEGER NOT NULL DEFAULT 0,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );`,
      'Create AcquisitionService'
    );
    await safeExecute(
      `CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionService_slug_key" ON "AcquisitionService"("slug");`,
      'Index AcquisitionService_slug_key'
    );

    // Re-enable foreign keys
    await safeExecute('PRAGMA foreign_keys = ON;', 'Enable Foreign Keys');

    // 15. Ensure Default Users Exist (using raw SQL INSERT OR IGNORE for maximum stability)
    const defaultPasswordHash = await bcrypt.hash('SapCod@2026', 10);
    const usersToSeed = [
      {
        id: 'superadmin-seed-id',
        username: 'superadmin',
        email: 'superadmin@sapcod.com',
        fullName: 'SapCod Super Administrator',
        role: 'SUPER_ADMIN',
      },
      {
        id: 'acqadmin-seed-id',
        username: 'acqadmin',
        email: 'acqadmin@sapcod.com',
        fullName: 'Acquisition System Administrator',
        role: 'ACQUISITION_ADMIN',
      },
      {
        id: 'salesmanager-seed-id',
        username: 'salesmanager',
        email: 'manager@sapcod.com',
        fullName: 'Sales Operations Manager',
        role: 'SALES_MANAGER',
      },
      {
        id: 'salesexec-seed-id',
        username: 'salesexec',
        email: 'sales@sapcod.com',
        fullName: 'Outreach & Lead Specialist',
        role: 'SALES_EXECUTIVE',
      },
      {
        id: 'viewer-seed-id',
        username: 'viewer',
        email: 'viewer@sapcod.com',
        fullName: 'Investor & Analytics Viewer',
        role: 'VIEWER',
      },
    ];

    for (const u of usersToSeed) {
      await safeExecute(
        `INSERT OR IGNORE INTO "AcquisitionUser" ("id", "username", "email", "passwordHash", "fullName", "role", "isActive", "createdAt", "updatedAt")
         VALUES ('${u.id}', '${u.username}', '${u.email}', '${defaultPasswordHash}', '${u.fullName}', '${u.role}', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);`,
        `Seed user ${u.username}`
      );
    }

    // 16. Ensure Default Core Services Exist
    const servicesToSeed = [
      {
        id: 'srv-saas-mvp',
        name: 'Web & SaaS MVP',
        slug: 'web-saas-mvp',
        category: 'Core Engineering',
        badge: 'NEXT.JS 15',
        description: 'High-conversion platforms, micro-SaaS MVPs, custom Next.js 15 architectures, Stripe/Razorpay integrations, and rapid production deployment.',
        typicalPriceInr: 45000,
        typicalPriceUsd: 650,
        typicalTimeline: '2-4 Weeks Launch',
        targetAudience: 'Founders, Bootstrappers, Micro-SaaS Builders, Early-stage Startups',
        deliverables: 'Full-stack Next.js 15 app\nResponsive Tailwind / CSS styling\nAuthentication & RBAC\nDatabase & Prisma ORM setup\nStripe / Razorpay payment gateway\nAutomated CI/CD deployment',
        outreachAngle: 'Founders with validated product ideas needing an enterprise-grade MVP launched in weeks without burning runway.',
        order: 1,
      },
      {
        id: 'srv-custom-software',
        name: 'Custom Core Software',
        slug: 'custom-core-software',
        category: 'Enterprise Systems',
        badge: 'ERP / CRM',
        description: 'Mission-critical internal systems, custom ERPs, scalable multi-tenant CRMs, inventory tracking, role-based fleet dashboards, and high-load backend architecture.',
        typicalPriceInr: 85000,
        typicalPriceUsd: 1200,
        typicalTimeline: '4-6 Weeks Launch',
        targetAudience: 'SMBs, Manufacturing, Logistics, Growing Agencies, E-Commerce Brands',
        deliverables: 'Custom workflow engine\nRole-based access control (RBAC)\nInventory & Sales ledger\nReal-time analytics & reporting dashboards\nOn-premise or cloud hosting setup',
        outreachAngle: 'Businesses struggling with fragmented spreadsheets or bloated SaaS costs needing a tailored internal software system.',
        order: 2,
      },
      {
        id: 'srv-applied-ai',
        name: 'Applied AI & Agents',
        slug: 'applied-ai-agents',
        category: 'Artificial Intelligence',
        badge: 'AI / RAG',
        description: 'Multi-agent workflows, intelligent customer onboarding bots, voice AI, private document RAG, custom LLM fine-tuning, and zero data leakage integrations.',
        typicalPriceInr: 50000,
        typicalPriceUsd: 750,
        typicalTimeline: '2-3 Weeks',
        targetAudience: 'Customer Support Teams, Professional Service Firms, Real Estate, HealthTech',
        deliverables: 'Autonomous AI agent fleet\nPrivate knowledge base RAG with vector search\nHuman-in-the-loop escalation workflow\nAnalytics, chat logs & quality audit portal\nAPI gateway integration',
        outreachAngle: 'Companies losing leads or spending hours on repetitive customer interactions that can be autonomously handled 24/7.',
        order: 3,
      },
      {
        id: 'srv-trading',
        name: 'FinTech & Auto Trading',
        slug: 'fintech-auto-trading',
        category: 'Quantitative Finance',
        badge: 'SUB-80MS',
        description: 'Pine Script v5 custom indicators, automated backtesting strategies, multi-broker bridges (Zerodha, Dhan, Interactive Brokers, Binance), sub-80ms execution, and zero-repainting mathematical logic.',
        typicalPriceInr: 25000,
        typicalPriceUsd: 350,
        typicalTimeline: '3-5 Days Delivery',
        targetAudience: 'Prop Traders, Algo Trading Funds, Financial Educators, Active Retail Traders',
        deliverables: 'Pine Script v5 clean source code\nStrict non-repainting indicator/strategy\nWebhook JSON payload dispatch\nMulti-timeframe confluence\nBacktesting & slippage report',
        outreachAngle: 'Traders with proven manual setups seeking algorithmic automation with institutional speed and zero false signals.',
        order: 4,
      },
      {
        id: 'srv-automation',
        name: 'Workflow Automation',
        slug: 'workflow-automation',
        category: 'Process Engineering',
        badge: 'N8N',
        description: 'Self-healing lead funnels, automated invoicing, CRM synchronization, custom Webhooks, n8n orchestrations, and multi-app API bridges.',
        typicalPriceInr: 30000,
        typicalPriceUsd: 450,
        typicalTimeline: '1-2 Weeks',
        targetAudience: 'Marketing Agencies, Consultancies, Real Estate, Operations Teams',
        deliverables: 'n8n workflow blueprint\nError monitoring & retry queues\nWebhook authentication\nGoogle Sheets / Airtable synchronization\nDocumentation & handoff video',
        outreachAngle: 'Businesses wasting manual hours transferring data between apps or losing prospects to slow follow-ups.',
        order: 5,
      },
      {
        id: 'srv-geo',
        name: 'AI Marketing & GEO',
        slug: 'ai-marketing-geo',
        category: 'Growth & Visibility',
        badge: 'GEO SEARCH',
        description: 'Generative Engine Optimization (ChatGPT, Perplexity, Claude citability audits), programmatic SEO pages, LLMs.txt integration, and high-conversion landing pages.',
        typicalPriceInr: 35000,
        typicalPriceUsd: 500,
        typicalTimeline: '2-3 Weeks',
        targetAudience: 'B2B SaaS, Professional Services, High-ticket E-Commerce, Local Chains',
        deliverables: 'Full GEO audit & citability score\nllms.txt file implementation\nHigh-speed landing page optimization\nSchema.org structured data\nKeyword-cluster content plan',
        outreachAngle: 'Brands losing traffic because AI answer engines do not reference or recommend their domain.',
        order: 6,
      },
    ];

    for (const s of servicesToSeed) {
      await safeExecute(
        `INSERT OR IGNORE INTO "AcquisitionService" ("id", "name", "slug", "category", "badge", "description", "typicalPriceInr", "typicalPriceUsd", "typicalTimeline", "targetAudience", "deliverables", "outreachAngle", "isActive", "order", "createdAt", "updatedAt")
         VALUES ('${s.id}', '${s.name}', '${s.slug}', '${s.category}', '${s.badge}', '${s.description.replace(/'/g, "''")}', ${s.typicalPriceInr}, ${s.typicalPriceUsd}, '${s.typicalTimeline}', '${s.targetAudience.replace(/'/g, "''")}', '${s.deliverables.replace(/'/g, "''")}', '${s.outreachAngle.replace(/'/g, "''")}', 1, ${s.order}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);`,
        `Seed service ${s.slug}`
      );
    }

    // Verify that AcquisitionUser table exists in sqlite_master
    try {
      const check: any = await prisma.$queryRawUnsafe(
        `SELECT name FROM sqlite_master WHERE type='table' AND name='AcquisitionUser';`
      );
      if (Array.isArray(check) && check.length > 0) {
        isAcquisitionBootstrapped = true;
        return true;
      }
    } catch {
      // ignore
    }

    isAcquisitionBootstrapped = true;
    return true;
  } catch (err: any) {
    console.error('[Acquisition Bootstrap] Critical error during bootstrap:', err?.message || err);
    return false;
  }
}
