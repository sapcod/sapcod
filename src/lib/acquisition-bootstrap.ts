import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

let isAcquisitionBootstrapped = false;

export async function ensureAcquisitionSystemReady(): Promise<void> {
  if (isAcquisitionBootstrapped) return;

  try {
    // 1. Create AcquisitionUser table and indexes
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "AcquisitionUser" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "username" TEXT NOT NULL,
        "email" TEXT NOT NULL,
        "passwordHash" TEXT NOT NULL,
        "fullName" TEXT NOT NULL,
        "role" TEXT NOT NULL DEFAULT 'SALES_EXECUTIVE',
        "teamId" TEXT,
        "phone" TEXT,
        "avatar" TEXT,
        "isActive" BOOLEAN NOT NULL DEFAULT true,
        "lastLogin" DATETIME,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionUser_username_key" ON "AcquisitionUser"("username");`);
    await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionUser_email_key" ON "AcquisitionUser"("email");`);

    // 2. Create AcquisitionTeam table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "AcquisitionTeam" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "name" TEXT NOT NULL,
        "description" TEXT,
        "managerId" TEXT,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 3. Create AcquisitionLead table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "AcquisitionLead" (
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
      );
    `);
    await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionLead_leadCustomId_key" ON "AcquisitionLead"("leadCustomId");`);

    // 4. Create AcquisitionLeadActivity table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "AcquisitionLeadActivity" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "leadId" TEXT NOT NULL,
        "userId" TEXT,
        "type" TEXT NOT NULL,
        "title" TEXT NOT NULL,
        "description" TEXT,
        "metadata" TEXT,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 5. Create AcquisitionFollowUp table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "AcquisitionFollowUp" (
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
      );
    `);

    // 6. Create AcquisitionTask table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "AcquisitionTask" (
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
      );
    `);

    // 7. Create AcquisitionProposal table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "AcquisitionProposal" (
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
      );
    `);
    await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionProposal_proposalCustomId_key" ON "AcquisitionProposal"("proposalCustomId");`);

    // 8. Create AcquisitionTemplate table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "AcquisitionTemplate" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "useCase" TEXT NOT NULL,
        "channel" TEXT NOT NULL,
        "content" TEXT NOT NULL,
        "personalizationReminder" TEXT,
        "category" TEXT NOT NULL DEFAULT 'OUTREACH',
        "isDefault" BOOLEAN NOT NULL DEFAULT true,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 9. Create AcquisitionBudget table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "AcquisitionBudget" (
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
      );
    `);
    await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionBudget_category_month_year_key" ON "AcquisitionBudget"("category", "month", "year");`);

    // 10. Create AcquisitionDailyActivity table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "AcquisitionDailyActivity" (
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
      );
    `);
    await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionDailyActivity_userId_date_key" ON "AcquisitionDailyActivity"("userId", "date");`);

    // 11. Create AcquisitionPlan table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "AcquisitionPlan" (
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
      );
    `);
    await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionPlan_day_key" ON "AcquisitionPlan"("day");`);

    // 12. Create AcquisitionOnboarding table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "AcquisitionOnboarding" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "leadId" TEXT,
        "stepOrder" INTEGER NOT NULL,
        "stage" TEXT NOT NULL,
        "questionOrChecklist" TEXT NOT NULL,
        "clientAnswer" TEXT,
        "isDone" BOOLEAN NOT NULL DEFAULT false,
        "notes" TEXT,
        "assignedStaff" TEXT,
        "completedAt" DATETIME,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 13. Create AcquisitionAuditLog table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "AcquisitionAuditLog" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "userId" TEXT,
        "userEmail" TEXT,
        "action" TEXT NOT NULL,
        "entity" TEXT NOT NULL,
        "entityId" TEXT,
        "details" TEXT,
        "ipAddress" TEXT,
        "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 14. Create AcquisitionService table
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "AcquisitionService" (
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
        "isActive" BOOLEAN NOT NULL DEFAULT true,
        "order" INTEGER NOT NULL DEFAULT 0,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionService_slug_key" ON "AcquisitionService"("slug");`);

    // 15. Ensure Default Super Admin & Fleet Users Exist
    const adminCount = await prisma.acquisitionUser.count();
    if (adminCount === 0) {
      const defaultPasswordHash = await bcrypt.hash('SapCod@2026', 10);
      const defaultUsers = [
        {
          username: 'superadmin',
          email: 'superadmin@sapcod.com',
          fullName: 'SapCod Super Administrator',
          role: 'SUPER_ADMIN' as const,
        },
        {
          username: 'acqadmin',
          email: 'acqadmin@sapcod.com',
          fullName: 'Acquisition System Administrator',
          role: 'ACQUISITION_ADMIN' as const,
        },
        {
          username: 'salesmanager',
          email: 'manager@sapcod.com',
          fullName: 'Sales Operations Manager',
          role: 'SALES_MANAGER' as const,
        },
        {
          username: 'salesexec',
          email: 'sales@sapcod.com',
          fullName: 'Outreach & Lead Specialist',
          role: 'SALES_EXECUTIVE' as const,
        },
        {
          username: 'viewer',
          email: 'viewer@sapcod.com',
          fullName: 'Investor & Analytics Viewer',
          role: 'VIEWER' as const,
        },
      ];

      for (const u of defaultUsers) {
        await prisma.acquisitionUser.upsert({
          where: { username: u.username },
          create: {
            username: u.username,
            email: u.email,
            fullName: u.fullName,
            passwordHash: defaultPasswordHash,
            role: u.role,
            isActive: true,
          },
          update: {},
        });
      }
    }

    // 16. Ensure Default Services Exist
    const serviceCount = await prisma.acquisitionService.count();
    if (serviceCount === 0) {
      const defaultServices = [
        {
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

      for (const s of defaultServices) {
        await prisma.acquisitionService.upsert({
          where: { slug: s.slug },
          create: s,
          update: {},
        });
      }
    }

    isAcquisitionBootstrapped = true;
  } catch (err) {
    console.warn('[Acquisition Bootstrap] Non-fatal notice during bootstrap:', err);
    // Mark as true so we don't spam if tables already exist
    isAcquisitionBootstrapped = true;
  }
}

