import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';

let isCoreBootstrapped = false;
let bootstrapPromise: Promise<boolean> | null = null;

/**
 * Shared transient-lock retry helper for SQLite / Prisma operations.
 */
export async function withDbRetry<T>(fn: () => Promise<T>, retries = 3): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      const msg = String(err?.message || '').toLowerCase();
      const isTransient =
        msg.includes('sqlite_busy') ||
        msg.includes('database is locked') ||
        msg.includes('timed out') ||
        msg.includes('socket');
      if (i < retries - 1 && isTransient) {
        await new Promise((r) => setTimeout(r, 80 * (i + 1)));
        continue;
      }
      if (i < retries - 1 && err?.code !== 'P2002' && err?.code !== 'P2025') {
        await new Promise((r) => setTimeout(r, 60 * (i + 1)));
        continue;
      }
      break;
    }
  }
  throw lastError;
}

async function safeExecute(sql: string, description: string): Promise<boolean> {
  try {
    await prisma.$executeRawUnsafe(sql);
    return true;
  } catch (err: any) {
    const msg = (err?.message || '').toLowerCase();
    if (
      msg.includes('already exists') ||
      msg.includes('duplicate column') ||
      msg.includes('already an index')
    ) {
      return true;
    }
    console.warn(`[Core DB Bootstrap Warn - ${description}]:`, err?.message || err);
    return false;
  }
}

interface TableColumnInfo {
  name: string;
  notnull: number;
  dflt_value: string | null;
}

async function getTableColumns(tableName: string): Promise<TableColumnInfo[]> {
  try {
    const cols: any = await prisma.$queryRawUnsafe(`PRAGMA table_info("${tableName}");`);
    if (!Array.isArray(cols)) return [];
    return cols.map((c: any) => ({
      name: String(c.name),
      notnull: Number(c.notnull || 0),
      dflt_value: c.dflt_value !== null && c.dflt_value !== undefined ? String(c.dflt_value) : null,
    }));
  } catch {
    return [];
  }
}

async function ensureColumnsExist(
  tableName: string,
  expectedColumns: Array<{ name: string; ddl: string }>
) {
  const existing = await getTableColumns(tableName);
  if (existing.length === 0) return;
  const existingNames = new Set(existing.map((c) => c.name));
  for (const col of expectedColumns) {
    if (!existingNames.has(col.name)) {
      await safeExecute(
        `ALTER TABLE "${tableName}" ADD COLUMN ${col.ddl};`,
        `Add column ${tableName}.${col.name}`
      );
    }
  }
}

/**
 * Repairs legacy tables created by the outdated 20261101000000_baseline migration
 * so they match prisma/schema.prisma without losing existing rows.
 */
async function repairLegacyBaselineDrift() {
  // 1. Project: baseline had progressPercent & targetDate instead of progressPct & targetDeliveryDate
  const projectCols = await getTableColumns('Project');
  if (projectCols.length > 0) {
    const names = new Set(projectCols.map((c) => c.name));
    if (!names.has('progressPct') || !names.has('targetDeliveryDate')) {
      const progressExpr = names.has('progressPct')
        ? '"progressPct"'
        : names.has('progressPercent')
        ? 'COALESCE("progressPercent", 0)'
        : '0';
      const targetDateExpr = names.has('targetDeliveryDate')
        ? '"targetDeliveryDate"'
        : names.has('targetDate')
        ? '"targetDate"'
        : 'NULL';
      const deliveredExpr = names.has('deliveredAt') ? '"deliveredAt"' : 'NULL';
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "__Project_new" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "projectCode" TEXT NOT NULL,
          "title" TEXT NOT NULL,
          "description" TEXT NOT NULL DEFAULT '',
          "serviceCategory" TEXT NOT NULL,
          "status" TEXT NOT NULL DEFAULT 'ONBOARDING',
          "progressPct" INTEGER NOT NULL DEFAULT 0,
          "clientUserId" TEXT NOT NULL,
          "quotationId" TEXT,
          "startDate" DATETIME,
          "targetDeliveryDate" DATETIME,
          "deliveredAt" DATETIME,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create __Project_new'
      );
      await safeExecute(
        `INSERT OR IGNORE INTO "__Project_new"
          ("id","projectCode","title","description","serviceCategory","status","progressPct","clientUserId","quotationId","startDate","targetDeliveryDate","deliveredAt","createdAt","updatedAt")
         SELECT "id","projectCode","title",COALESCE("description",''),"serviceCategory","status",${progressExpr},"clientUserId","quotationId","startDate",${targetDateExpr},${deliveredExpr},"createdAt","updatedAt" FROM "Project";`,
        'Copy Project rows'
      );
      await safeExecute(`DROP TABLE "Project";`, 'Drop legacy Project');
      await safeExecute(`ALTER TABLE "__Project_new" RENAME TO "Project";`, 'Rename __Project_new');
    }
  }

  // 2. Milestone: baseline lacked isCompleted
  const milestoneCols = await getTableColumns('Milestone');
  if (milestoneCols.length > 0) {
    const names = new Set(milestoneCols.map((c) => c.name));
    if (!names.has('isCompleted')) {
      const completedExpr = names.has('status')
        ? `CASE WHEN "status" IN ('COMPLETED','APPROVED','DONE') THEN 1 ELSE 0 END`
        : '0';
      await safeExecute(
        `ALTER TABLE "Milestone" ADD COLUMN "isCompleted" BOOLEAN NOT NULL DEFAULT 0;`,
        'Add Milestone.isCompleted'
      );
      if (names.has('status')) {
        await safeExecute(
          `UPDATE "Milestone" SET "isCompleted" = ${completedExpr};`,
          'Sync Milestone.isCompleted from legacy status'
        );
      }
    }
  }

  // 3. Task: baseline had required NOT NULL taskCode and integer escalationLevel without department
  const taskCols = await getTableColumns('Task');
  if (taskCols.length > 0) {
    const names = new Set(taskCols.map((c) => c.name));
    const hasStrictLegacyTaskCode = taskCols.some(
      (c) => c.name === 'taskCode' && c.notnull === 1 && c.dflt_value === null
    );
    if (hasStrictLegacyTaskCode || !names.has('department')) {
      const assignedExpr = names.has('assignedStaffId')
        ? '"assignedStaffId"'
        : names.has('assignedToId')
        ? '"assignedToId"'
        : 'NULL';
      const milestoneExpr = names.has('milestoneId') ? '"milestoneId"' : 'NULL';
      const reviewerExpr = names.has('currentReviewerId') ? '"currentReviewerId"' : 'NULL';
      const deptExpr = names.has('department') ? '"department"' : `'DEVELOPER'`;
      const escExpr = names.has('escalationLevel')
        ? `CASE WHEN typeof("escalationLevel")='integer' THEN 'JUNIOR' ELSE COALESCE("escalationLevel",'JUNIOR') END`
        : `'JUNIOR'`;
      const dueExpr = names.has('dueDate')
        ? '"dueDate"'
        : names.has('slaDeadline')
        ? '"slaDeadline"'
        : 'NULL';
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "__Task_new" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "projectId" TEXT NOT NULL,
          "milestoneId" TEXT,
          "title" TEXT NOT NULL,
          "description" TEXT NOT NULL DEFAULT '',
          "department" TEXT NOT NULL DEFAULT 'DEVELOPER',
          "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
          "status" TEXT NOT NULL DEFAULT 'TODO',
          "escalationLevel" TEXT NOT NULL DEFAULT 'JUNIOR',
          "assignedStaffId" TEXT,
          "currentReviewerId" TEXT,
          "dueDate" DATETIME,
          "completedAt" DATETIME,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create __Task_new'
      );
      await safeExecute(
        `INSERT OR IGNORE INTO "__Task_new"
          ("id","projectId","milestoneId","title","description","department","priority","status","escalationLevel","assignedStaffId","currentReviewerId","dueDate","completedAt","createdAt","updatedAt")
         SELECT "id","projectId",${milestoneExpr},"title",COALESCE("description",''),${deptExpr},"priority","status",${escExpr},${assignedExpr},${reviewerExpr},${dueExpr},"completedAt","createdAt","updatedAt" FROM "Task";`,
        'Copy Task rows'
      );
      await safeExecute(`DROP TABLE "Task";`, 'Drop legacy Task');
      await safeExecute(`ALTER TABLE "__Task_new" RENAME TO "Task";`, 'Rename __Task_new');
    }
  }

  // 4. SupportTicket: baseline had subject/description/serviceCategory NOT NULL without title/category
  const ticketCols = await getTableColumns('SupportTicket');
  if (ticketCols.length > 0) {
    const names = new Set(ticketCols.map((c) => c.name));
    if (!names.has('title') || names.has('subject')) {
      const titleExpr = names.has('title') ? '"title"' : names.has('subject') ? '"subject"' : `'Support Ticket'`;
      const catExpr = names.has('category') ? '"category"' : `'GENERAL'`;
      const projExpr = names.has('projectId') ? '"projectId"' : 'NULL';
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "__SupportTicket_new" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "ticketRef" TEXT NOT NULL,
          "title" TEXT NOT NULL,
          "category" TEXT NOT NULL DEFAULT 'GENERAL',
          "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
          "status" TEXT NOT NULL DEFAULT 'OPEN',
          "clientUserId" TEXT NOT NULL,
          "projectId" TEXT,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create __SupportTicket_new'
      );
      await safeExecute(
        `INSERT OR IGNORE INTO "__SupportTicket_new"
          ("id","ticketRef","title","category","priority","status","clientUserId","projectId","createdAt","updatedAt")
         SELECT "id","ticketRef",${titleExpr},${catExpr},"priority","status","clientUserId",${projExpr},"createdAt","updatedAt" FROM "SupportTicket";`,
        'Copy SupportTicket rows'
      );
      await safeExecute(`DROP TABLE "SupportTicket";`, 'Drop legacy SupportTicket');
      await safeExecute(`ALTER TABLE "__SupportTicket_new" RENAME TO "SupportTicket";`, 'Rename __SupportTicket_new');
    }
  }

  // 5. SeoPage: baseline had title/description NOT NULL without pageTitle/metaDescription
  const seoCols = await getTableColumns('SeoPage');
  if (seoCols.length > 0) {
    const names = new Set(seoCols.map((c) => c.name));
    if (!names.has('pageTitle') || !names.has('metaDescription')) {
      const pageTitleExpr = names.has('pageTitle') ? '"pageTitle"' : names.has('title') ? '"title"' : `''`;
      const metaDescExpr = names.has('metaDescription') ? '"metaDescription"' : names.has('description') ? '"description"' : `''`;
      const canonExpr = names.has('canonicalUrl') ? `COALESCE("canonicalUrl", '')` : `''`;
      const locExpr = names.has('locationName') ? '"locationName"' : names.has('targetLocation') ? '"targetLocation"' : 'NULL';
      const h1Expr = names.has('h1Title') ? '"h1Title"' : names.has('h1') ? '"h1"' : 'NULL';
      const locContentExpr = names.has('localizedContent') ? '"localizedContent"' : names.has('contentBrief') ? '"contentBrief"' : 'NULL';
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "__SeoPage_new" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "slug" TEXT NOT NULL,
          "path" TEXT NOT NULL,
          "pageTitle" TEXT NOT NULL,
          "metaDescription" TEXT NOT NULL,
          "canonicalUrl" TEXT NOT NULL DEFAULT '',
          "ogTitle" TEXT,
          "ogDescription" TEXT,
          "ogImage" TEXT,
          "twitterCard" TEXT NOT NULL DEFAULT 'summary_large_image',
          "keywords" TEXT,
          "schemaType" TEXT NOT NULL DEFAULT 'Service',
          "isDynamicLocation" BOOLEAN NOT NULL DEFAULT 0,
          "serviceCategory" TEXT,
          "locationName" TEXT,
          "locationState" TEXT,
          "locationCountry" TEXT DEFAULT 'India',
          "h1Title" TEXT,
          "localizedContent" TEXT,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create __SeoPage_new'
      );
      await safeExecute(
        `INSERT OR IGNORE INTO "__SeoPage_new"
          ("id","slug","path","pageTitle","metaDescription","canonicalUrl","ogTitle","ogDescription","ogImage","keywords","schemaType","serviceCategory","locationName","h1Title","localizedContent","createdAt","updatedAt")
         SELECT "id","slug","path",${pageTitleExpr},${metaDescExpr},${canonExpr},"ogTitle","ogDescription","ogImage","keywords","schemaType","serviceCategory",${locExpr},${h1Expr},${locContentExpr},"createdAt","updatedAt" FROM "SeoPage";`,
        'Copy SeoPage rows'
      );
      await safeExecute(`DROP TABLE "SeoPage";`, 'Drop legacy SeoPage');
      await safeExecute(`ALTER TABLE "__SeoPage_new" RENAME TO "SeoPage";`, 'Rename __SeoPage_new');
    }
  }

  // 6. NewsletterSubscriber: baseline lacked isActive
  const subCols = await getTableColumns('NewsletterSubscriber');
  if (subCols.length > 0 && !subCols.some((c) => c.name === 'isActive')) {
    await safeExecute(
      `ALTER TABLE "NewsletterSubscriber" ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT 1;`,
      'Add NewsletterSubscriber.isActive'
    );
  }

  // 7. AiVisitorSession: add any columns missing across baseline/migrations
  await ensureColumnsExist('AiVisitorSession', [
    { name: 'userId', ddl: '"userId" TEXT' },
    { name: 'customerLeadId', ddl: '"customerLeadId" TEXT' },
    { name: 'onboardingStep', ddl: `"onboardingStep" TEXT NOT NULL DEFAULT 'INITIAL'` },
    { name: 'consentGiven', ddl: '"consentGiven" BOOLEAN NOT NULL DEFAULT 0' },
    { name: 'marketingConsent', ddl: '"marketingConsent" BOOLEAN NOT NULL DEFAULT 0' },
    { name: 'title', ddl: '"title" TEXT' },
    { name: 'qualityRating', ddl: '"qualityRating" TEXT' },
    { name: 'qualityNotes', ddl: '"qualityNotes" TEXT' },
    { name: 'isArchived', ddl: '"isArchived" BOOLEAN NOT NULL DEFAULT 0' },
  ]);

  // 8. Quotation: ensure all columns exist if legacy Quotation table existed
  await ensureColumnsExist('Quotation', [
    { name: 'companyName', ddl: '"companyName" TEXT' },
    { name: 'designation', ddl: '"designation" TEXT' },
    { name: 'companySize', ddl: '"companySize" TEXT' },
    { name: 'industry', ddl: '"industry" TEXT' },
    { name: 'country', ddl: '"country" TEXT' },
    { name: 'budgetRange', ddl: '"budgetRange" TEXT' },
    { name: 'currency', ddl: `"currency" TEXT NOT NULL DEFAULT 'USD'` },
    { name: 'timeline', ddl: '"timeline" TEXT' },
    { name: 'referralSource', ddl: '"referralSource" TEXT' },
    { name: 'aiBrief', ddl: '"aiBrief" TEXT' },
    { name: 'aiScopeEstimate', ddl: '"aiScopeEstimate" TEXT' },
    { name: 'aiTechStack', ddl: '"aiTechStack" TEXT' },
    { name: 'proposalUrl', ddl: '"proposalUrl" TEXT' },
    { name: 'proposalNotes', ddl: '"proposalNotes" TEXT' },
    { name: 'clientProposalSummary', ddl: '"clientProposalSummary" TEXT' },
    { name: 'proposalSentAt', ddl: '"proposalSentAt" DATETIME' },
    { name: 'clientUserId', ddl: '"clientUserId" TEXT' },
    { name: 'ipAddress', ddl: '"ipAddress" TEXT' },
  ]);

  // 9. Project: ensure client-facing update, department & NDA columns exist
  await ensureColumnsExist('Project', [
    { name: 'department', ddl: `"department" TEXT NOT NULL DEFAULT 'DEVELOPER'` },
    { name: 'budget', ddl: '"budget" REAL' },
    { name: 'currency', ddl: `"currency" TEXT NOT NULL DEFAULT 'INR'` },
    { name: 'sprintLabel', ddl: '"sprintLabel" TEXT' },
    { name: 'buildStatus', ddl: '"buildStatus" TEXT' },
    { name: 'stagingUrl', ddl: '"stagingUrl" TEXT' },
    { name: 'productionUrl', ddl: '"productionUrl" TEXT' },
    { name: 'docsUrl', ddl: '"docsUrl" TEXT' },
    { name: 'clientUpdateNote', ddl: '"clientUpdateNote" TEXT' },
    { name: 'warrantyStatus', ddl: '"warrantyStatus" TEXT' },
    { name: 'ndaRequired', ddl: '"ndaRequired" BOOLEAN NOT NULL DEFAULT 0' },
    { name: 'ndaSigned', ddl: '"ndaSigned" BOOLEAN NOT NULL DEFAULT 0' },
    { name: 'ndaSignerName', ddl: '"ndaSignerName" TEXT' },
    { name: 'ndaSignerTitle', ddl: '"ndaSignerTitle" TEXT' },
    { name: 'ndaSignerCompany', ddl: '"ndaSignerCompany" TEXT' },
    { name: 'ndaSignedAt', ddl: '"ndaSignedAt" DATETIME' },
    { name: 'ndaHash', ddl: '"ndaHash" TEXT' },
  ]);

  // 10. User, StaffProfile, ClientProfile, Invoice: prevent column drift on legacy DBs
  await ensureColumnsExist('User', [
    { name: 'phone', ddl: '"phone" TEXT' },
    { name: 'avatar', ddl: '"avatar" TEXT' },
    { name: 'isActive', ddl: '"isActive" BOOLEAN NOT NULL DEFAULT 1' },
    { name: 'lastLogin', ddl: '"lastLogin" DATETIME' },
  ]);

  await ensureColumnsExist('StaffProfile', [
    { name: 'department', ddl: `"department" TEXT NOT NULL DEFAULT 'DEVELOPER'` },
    { name: 'escalationLevel', ddl: `"escalationLevel" TEXT NOT NULL DEFAULT 'JUNIOR'` },
    { name: 'designation', ddl: `"designation" TEXT NOT NULL DEFAULT 'Software Specialist'` },
    { name: 'skills', ddl: '"skills" TEXT' },
    { name: 'maxActiveTasks', ddl: '"maxActiveTasks" INTEGER NOT NULL DEFAULT 5' },
  ]);

  await ensureColumnsExist('ClientProfile', [
    { name: 'companyName', ddl: '"companyName" TEXT' },
    { name: 'designation', ddl: '"designation" TEXT' },
    { name: 'companySize', ddl: '"companySize" TEXT' },
    { name: 'industry', ddl: '"industry" TEXT' },
    { name: 'country', ddl: '"country" TEXT' },
    { name: 'timezone', ddl: `"timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata'` },
    { name: 'websiteUrl', ddl: '"websiteUrl" TEXT' },
    { name: 'billingAddress', ddl: '"billingAddress" TEXT' },
    { name: 'billingCity', ddl: '"billingCity" TEXT' },
    { name: 'billingState', ddl: '"billingState" TEXT' },
    { name: 'billingPincode', ddl: '"billingPincode" TEXT' },
    { name: 'gstin', ddl: '"gstin" TEXT' },
    { name: 'panNumber', ddl: '"panNumber" TEXT' },
  ]);

  await ensureColumnsExist('Invoice', [
    { name: 'projectId', ddl: '"projectId" TEXT' },
    { name: 'currency', ddl: `"currency" TEXT NOT NULL DEFAULT 'INR'` },
    { name: 'status', ddl: `"status" TEXT NOT NULL DEFAULT 'UNPAID'` },
    { name: 'dueDate', ddl: '"dueDate" DATETIME' },
    { name: 'paidAt', ddl: '"paidAt" DATETIME' },
    { name: 'paymentRail', ddl: '"paymentRail" TEXT' },
    { name: 'transactionRef', ddl: '"transactionRef" TEXT' },
    { name: 'notes', ddl: '"notes" TEXT' },
    { name: 'verifiedByAdmin', ddl: '"verifiedByAdmin" BOOLEAN NOT NULL DEFAULT 1' },
    { name: 'verifiedAt', ddl: '"verifiedAt" DATETIME' },
    { name: 'verifiedByEmail', ddl: '"verifiedByEmail" TEXT' },
    { name: 'billingSnapshotJson', ddl: '"billingSnapshotJson" TEXT' },
    { name: 'lineItemsJson', ddl: '"lineItemsJson" TEXT' },
  ]);
}

/**
 * Guarantees all 27 core application SQLite tables, indexes, and essential defaults
 * exist at runtime — preventing "no such table" or column mismatch 500 errors in
 * standalone production builds or fresh database volumes.
 */
export async function ensureCoreDatabaseReady(force = false): Promise<boolean> {
  if (isCoreBootstrapped && !force) {
    return true;
  }

  if (bootstrapPromise && !force) {
    return bootstrapPromise;
  }

  bootstrapPromise = (async () => {
    try {
      const isSqlite = (process.env.DATABASE_URL || '').startsWith('file:');
      if (!isSqlite) {
        // MySQL mode: schema is managed by `prisma db push`; seed essential admin accounts via Prisma ORM
        try {
          const adminCount = await prisma.user.count({
            where: { role: { in: ['SUPER_ADMIN', 'MANAGER', 'STAFF'] } },
          });
          if (adminCount === 0) {
            const defaultAdminHash = await bcrypt.hash('Admin@123', 10);
            await prisma.user.upsert({
              where: { email: 'superadmin@sapcod.com' },
              update: {},
              create: {
                email: 'superadmin@sapcod.com',
                passwordHash: defaultAdminHash,
                fullName: 'SapCod Super Administrator',
                role: 'SUPER_ADMIN',
                phone: '+91 90000 00001',
                isActive: true,
              },
            });
            await prisma.user.upsert({
              where: { email: 'admin@sapcod.com' },
              update: {},
              create: {
                email: 'admin@sapcod.com',
                passwordHash: defaultAdminHash,
                fullName: 'SapCod Lead Administrator',
                role: 'SUPER_ADMIN',
                phone: '+91 90000 00000',
                isActive: true,
              },
            });
          }
        } catch (seedErr) {
          console.warn('[Core MySQL Seed Warn]:', seedErr instanceof Error ? seedErr.message : seedErr);
        }
        isCoreBootstrapped = true;
        return true;
      }

      await safeExecute('PRAGMA foreign_keys = OFF;', 'Disable Foreign Keys');

      // 1. User
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "User" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "email" TEXT NOT NULL,
          "passwordHash" TEXT NOT NULL,
          "fullName" TEXT NOT NULL,
          "role" TEXT NOT NULL DEFAULT 'CLIENT',
          "phone" TEXT,
          "avatar" TEXT,
          "isActive" BOOLEAN NOT NULL DEFAULT 1,
          "lastLogin" DATETIME,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create User'
      );

      // 2. StaffProfile
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "StaffProfile" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "userId" TEXT NOT NULL,
          "department" TEXT NOT NULL DEFAULT 'DEVELOPER',
          "escalationLevel" TEXT NOT NULL DEFAULT 'JUNIOR',
          "designation" TEXT NOT NULL DEFAULT 'Software Specialist',
          "skills" TEXT,
          "maxActiveTasks" INTEGER NOT NULL DEFAULT 5,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create StaffProfile'
      );

      // 3. ClientProfile
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "ClientProfile" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "userId" TEXT NOT NULL,
          "companyName" TEXT,
          "designation" TEXT,
          "companySize" TEXT,
          "industry" TEXT,
          "country" TEXT,
          "timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata',
          "websiteUrl" TEXT,
          "billingAddress" TEXT,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create ClientProfile'
      );

      // 4. ContactInquiry
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "ContactInquiry" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "name" TEXT NOT NULL,
          "email" TEXT NOT NULL,
          "phone" TEXT,
          "subject" TEXT,
          "message" TEXT NOT NULL,
          "serviceType" TEXT,
          "source" TEXT NOT NULL DEFAULT 'contact_form',
          "status" TEXT NOT NULL DEFAULT 'NEW',
          "aiSummary" TEXT,
          "assignedToId" TEXT,
          "adminNotes" TEXT,
          "ipAddress" TEXT,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create ContactInquiry'
      );

      // 5. CallbackRequest
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "CallbackRequest" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "fullName" TEXT NOT NULL,
          "email" TEXT,
          "phone" TEXT NOT NULL,
          "preferredTime" TEXT,
          "timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata',
          "requirement" TEXT,
          "status" TEXT NOT NULL DEFAULT 'PENDING',
          "notes" TEXT,
          "ipAddress" TEXT,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create CallbackRequest'
      );

      // 6. Quotation
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "Quotation" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "quoteRef" TEXT NOT NULL,
          "fullName" TEXT NOT NULL,
          "companyName" TEXT,
          "designation" TEXT,
          "companySize" TEXT,
          "industry" TEXT,
          "email" TEXT NOT NULL,
          "phone" TEXT NOT NULL,
          "country" TEXT,
          "serviceCategory" TEXT NOT NULL,
          "projectDetails" TEXT NOT NULL,
          "budgetRange" TEXT,
          "currency" TEXT NOT NULL DEFAULT 'USD',
          "timeline" TEXT,
          "referralSource" TEXT,
          "status" TEXT NOT NULL DEFAULT 'SUBMITTED',
          "aiBrief" TEXT,
          "aiScopeEstimate" TEXT,
          "aiTechStack" TEXT,
          "proposalUrl" TEXT,
          "proposalNotes" TEXT,
          "proposalSentAt" DATETIME,
          "clientUserId" TEXT,
          "ipAddress" TEXT,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create Quotation'
      );

      // 7. Appointment
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "Appointment" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "appointmentRef" TEXT NOT NULL,
          "clientName" TEXT NOT NULL,
          "email" TEXT NOT NULL,
          "phone" TEXT NOT NULL,
          "companyName" TEXT,
          "serviceInterest" TEXT,
          "clientTimezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata',
          "scheduledDate" TEXT NOT NULL,
          "slotIndex" INTEGER NOT NULL,
          "istTimeSlot" TEXT NOT NULL,
          "clientTimeSlot" TEXT NOT NULL,
          "status" TEXT NOT NULL DEFAULT 'BOOKED',
          "meetingLink" TEXT,
          "adminNotes" TEXT,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create Appointment'
      );

      // 8. AppointmentReminderLog
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "AppointmentReminderLog" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "appointmentId" TEXT NOT NULL,
          "reminderType" TEXT NOT NULL,
          "recipientEmail" TEXT NOT NULL,
          "scheduledDate" TEXT NOT NULL,
          "slotIndex" INTEGER NOT NULL,
          "status" TEXT NOT NULL DEFAULT 'SENT',
          "messageId" TEXT,
          "errorMessage" TEXT,
          "attemptCount" INTEGER NOT NULL DEFAULT 1,
          "leaseExpiresAt" DATETIME,
          "sentAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create AppointmentReminderLog'
      );

      // 9. Project
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "Project" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "projectCode" TEXT NOT NULL,
          "title" TEXT NOT NULL,
          "description" TEXT NOT NULL,
          "serviceCategory" TEXT NOT NULL,
          "department" TEXT NOT NULL DEFAULT 'DEVELOPER',
          "status" TEXT NOT NULL DEFAULT 'ONBOARDING',
          "progressPct" INTEGER NOT NULL DEFAULT 0,
          "budget" REAL,
          "currency" TEXT NOT NULL DEFAULT 'INR',
          "sprintLabel" TEXT,
          "buildStatus" TEXT,
          "stagingUrl" TEXT,
          "productionUrl" TEXT,
          "docsUrl" TEXT,
          "clientUpdateNote" TEXT,
          "warrantyStatus" TEXT,
          "ndaRequired" BOOLEAN NOT NULL DEFAULT 0,
          "ndaSigned" BOOLEAN NOT NULL DEFAULT 0,
          "ndaSignerName" TEXT,
          "ndaSignerTitle" TEXT,
          "ndaSignerCompany" TEXT,
          "ndaSignedAt" DATETIME,
          "ndaHash" TEXT,
          "clientUserId" TEXT NOT NULL,
          "quotationId" TEXT,
          "startDate" DATETIME,
          "targetDeliveryDate" DATETIME,
          "deliveredAt" DATETIME,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create Project'
      );

      // 10. Milestone
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "Milestone" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "projectId" TEXT NOT NULL,
          "title" TEXT NOT NULL,
          "description" TEXT,
          "orderIndex" INTEGER NOT NULL DEFAULT 1,
          "isCompleted" BOOLEAN NOT NULL DEFAULT 0,
          "dueDate" DATETIME,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create Milestone'
      );

      // 11. Task
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "Task" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "projectId" TEXT NOT NULL,
          "milestoneId" TEXT,
          "title" TEXT NOT NULL,
          "description" TEXT NOT NULL,
          "department" TEXT NOT NULL DEFAULT 'DEVELOPER',
          "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
          "status" TEXT NOT NULL DEFAULT 'TODO',
          "escalationLevel" TEXT NOT NULL DEFAULT 'JUNIOR',
          "assignedStaffId" TEXT,
          "currentReviewerId" TEXT,
          "dueDate" DATETIME,
          "completedAt" DATETIME,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create Task'
      );

      // 12. TaskEscalationLog
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "TaskEscalationLog" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "taskId" TEXT NOT NULL,
          "fromLevel" TEXT NOT NULL,
          "toLevel" TEXT NOT NULL,
          "fromStaffId" TEXT,
          "toStaffId" TEXT,
          "action" TEXT NOT NULL,
          "comment" TEXT,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create TaskEscalationLog'
      );

      // 13. SupportTicket
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "SupportTicket" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "ticketRef" TEXT NOT NULL,
          "title" TEXT NOT NULL,
          "category" TEXT NOT NULL DEFAULT 'GENERAL',
          "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
          "status" TEXT NOT NULL DEFAULT 'OPEN',
          "clientUserId" TEXT NOT NULL,
          "projectId" TEXT,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create SupportTicket'
      );

      // 14. TicketMessage
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "TicketMessage" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "ticketId" TEXT NOT NULL,
          "senderUserId" TEXT NOT NULL,
          "isStaff" BOOLEAN NOT NULL DEFAULT 0,
          "message" TEXT NOT NULL,
          "aiDraftReply" TEXT,
          "attachment" TEXT,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create TicketMessage'
      );

      // 15. PromoPopup
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "PromoPopup" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "title" TEXT NOT NULL,
          "subtitle" TEXT,
          "badgeText" TEXT,
          "bulletList" TEXT,
          "ctaText" TEXT NOT NULL DEFAULT 'Claim Offer',
          "ctaLink" TEXT NOT NULL DEFAULT '#quote',
          "bannerImage" TEXT,
          "startDate" DATETIME,
          "endDate" DATETIME,
          "isActive" BOOLEAN NOT NULL DEFAULT 1,
          "createdById" TEXT,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create PromoPopup'
      );

      // 16. SeoPage
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "SeoPage" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "slug" TEXT NOT NULL,
          "path" TEXT NOT NULL,
          "pageTitle" TEXT NOT NULL,
          "metaDescription" TEXT NOT NULL,
          "canonicalUrl" TEXT NOT NULL,
          "ogTitle" TEXT,
          "ogDescription" TEXT,
          "ogImage" TEXT,
          "twitterCard" TEXT NOT NULL DEFAULT 'summary_large_image',
          "keywords" TEXT,
          "schemaType" TEXT NOT NULL DEFAULT 'Service',
          "isDynamicLocation" BOOLEAN NOT NULL DEFAULT 0,
          "serviceCategory" TEXT,
          "locationName" TEXT,
          "locationState" TEXT,
          "locationCountry" TEXT DEFAULT 'India',
          "h1Title" TEXT,
          "localizedContent" TEXT,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create SeoPage'
      );

      // 17. NewsletterSubscriber
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "NewsletterSubscriber" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "email" TEXT NOT NULL,
          "source" TEXT NOT NULL DEFAULT 'footer',
          "isActive" BOOLEAN NOT NULL DEFAULT 1,
          "ipAddress" TEXT,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create NewsletterSubscriber'
      );

      // 18. ActivityLog
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "ActivityLog" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "userId" TEXT,
          "action" TEXT NOT NULL,
          "description" TEXT,
          "ipAddress" TEXT,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create ActivityLog'
      );

      // 19. ServicePricing
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "ServicePricing" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "serviceSlug" TEXT NOT NULL,
          "serviceName" TEXT NOT NULL,
          "startingPriceUsd" INTEGER NOT NULL DEFAULT 1499,
          "startingPriceInr" INTEGER NOT NULL DEFAULT 125000,
          "billingModel" TEXT NOT NULL DEFAULT 'One-time / Milestone',
          "priceNote" TEXT DEFAULT 'Estimated basic tier; final scope tailored per enterprise architecture',
          "includedFeatures" TEXT,
          "deliveryTimeline" TEXT DEFAULT '3-6 Weeks',
          "badgeText" TEXT DEFAULT 'Enterprise Grade',
          "isActive" BOOLEAN NOT NULL DEFAULT 1,
          "updatedByEmail" TEXT,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create ServicePricing'
      );

      // 20. ChatMessage
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "ChatMessage" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "senderId" TEXT NOT NULL,
          "senderName" TEXT NOT NULL,
          "senderRole" TEXT NOT NULL,
          "department" TEXT,
          "channel" TEXT NOT NULL DEFAULT 'general',
          "message" TEXT NOT NULL,
          "attachment" TEXT,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create ChatMessage'
      );

      // 21. CustomerLead
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "CustomerLead" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "fullName" TEXT NOT NULL,
          "mobile" TEXT NOT NULL,
          "normalizedMobile" TEXT NOT NULL,
          "email" TEXT,
          "companyName" TEXT,
          "requirements" TEXT,
          "interestedServices" TEXT,
          "customerType" TEXT NOT NULL DEFAULT 'PROSPECT',
          "leadStatus" TEXT NOT NULL DEFAULT 'NEW',
          "source" TEXT NOT NULL DEFAULT 'AI_ASSISTANT',
          "firstInteractionAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "lastInteractionAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "consentGiven" BOOLEAN NOT NULL DEFAULT 0,
          "consentTimestamp" DATETIME,
          "marketingConsent" BOOLEAN NOT NULL DEFAULT 0,
          "marketingConsentAt" DATETIME,
          "assignedStaffId" TEXT,
          "followUpStatus" TEXT NOT NULL DEFAULT 'PENDING',
          "followUpDate" DATETIME,
          "internalNotes" TEXT,
          "customerPreferences" TEXT,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create CustomerLead'
      );

      // 22. CustomerMemory
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "CustomerMemory" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "customerLeadId" TEXT NOT NULL,
          "category" TEXT NOT NULL DEFAULT 'GENERAL',
          "key" TEXT NOT NULL,
          "value" TEXT NOT NULL,
          "source" TEXT NOT NULL DEFAULT 'CONVERSATION',
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create CustomerMemory'
      );

      // 23. AiVisitorSession
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "AiVisitorSession" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "sessionId" TEXT NOT NULL,
          "userId" TEXT,
          "customerLeadId" TEXT,
          "onboardingStep" TEXT NOT NULL DEFAULT 'INITIAL',
          "consentGiven" BOOLEAN NOT NULL DEFAULT 0,
          "marketingConsent" BOOLEAN NOT NULL DEFAULT 0,
          "title" TEXT,
          "visitorIp" TEXT,
          "visitorName" TEXT,
          "visitorEmail" TEXT,
          "visitorPhone" TEXT,
          "serviceInterest" TEXT,
          "budgetRange" TEXT,
          "language" TEXT NOT NULL DEFAULT 'en',
          "leadCaptured" BOOLEAN NOT NULL DEFAULT 0,
          "summary" TEXT,
          "qualityRating" TEXT,
          "qualityNotes" TEXT,
          "isArchived" BOOLEAN NOT NULL DEFAULT 0,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create AiVisitorSession'
      );

      // 24. AiVisitorMessage
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "AiVisitorMessage" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "sessionId" TEXT NOT NULL,
          "role" TEXT NOT NULL,
          "content" TEXT NOT NULL,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create AiVisitorMessage'
      );

      // 25. UserMemory
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "UserMemory" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "sessionId" TEXT NOT NULL,
          "userId" TEXT,
          "category" TEXT NOT NULL DEFAULT 'GENERAL',
          "key" TEXT NOT NULL,
          "value" TEXT NOT NULL,
          "source" TEXT NOT NULL DEFAULT 'USER_EXPLICIT',
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create UserMemory'
      );

      // 26. WorkflowExecution
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "WorkflowExecution" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "workflowId" TEXT NOT NULL,
          "workflowName" TEXT NOT NULL,
          "triggerType" TEXT NOT NULL,
          "status" TEXT NOT NULL DEFAULT 'SUCCESS',
          "payloadJson" TEXT,
          "resultJson" TEXT,
          "errorMessage" TEXT,
          "durationMs" INTEGER,
          "retryCount" INTEGER NOT NULL DEFAULT 0,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create WorkflowExecution'
      );

      // 27. KnowledgeBaseItem
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "KnowledgeBaseItem" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "category" TEXT NOT NULL,
          "title" TEXT NOT NULL,
          "content" TEXT NOT NULL,
          "tags" TEXT,
          "isActive" BOOLEAN NOT NULL DEFAULT 1,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create KnowledgeBaseItem'
      );

      // 28. Invoice
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "Invoice" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "invoiceRef" TEXT NOT NULL,
          "clientUserId" TEXT NOT NULL,
          "projectId" TEXT,
          "description" TEXT NOT NULL,
          "amount" REAL NOT NULL,
          "currency" TEXT NOT NULL DEFAULT 'INR',
          "status" TEXT NOT NULL DEFAULT 'UNPAID',
          "dueDate" DATETIME,
          "paidAt" DATETIME,
          "paymentRail" TEXT,
          "transactionRef" TEXT,
          "notes" TEXT,
          "createdByEmail" TEXT,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create Invoice'
      );

      // 16. BlogPost
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "BlogPost" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "title" TEXT NOT NULL,
          "slug" TEXT NOT NULL,
          "excerpt" TEXT NOT NULL,
          "bannerImage" TEXT,
          "bannerAlt" TEXT,
          "content" TEXT NOT NULL,
          "category" TEXT NOT NULL DEFAULT 'AI & Agents',
          "tags" TEXT NOT NULL DEFAULT '[]',
          "readTime" INTEGER NOT NULL DEFAULT 5,
          "status" TEXT NOT NULL DEFAULT 'DRAFT',
          "views" INTEGER NOT NULL DEFAULT 0,
          "publishedAt" DATETIME,
          "authorName" TEXT NOT NULL DEFAULT 'Sanjeev Kumar',
          "authorRole" TEXT NOT NULL DEFAULT 'Founder & Principal Architect, SapCod',
          "authorBio" TEXT,
          "authorImage" TEXT,
          "authorLinkedIn" TEXT,
          "metaTitle" TEXT,
          "metaDescription" TEXT,
          "keywords" TEXT,
          "canonicalUrl" TEXT,
          "ogImage" TEXT,
          "noIndex" BOOLEAN NOT NULL DEFAULT false,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create BlogPost'
      );

      // Repair any drifted legacy columns on pre-existing DBs
      await repairLegacyBaselineDrift();

      // Create all unique and lookup indexes safely
      const indexSqls = [
        `CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "StaffProfile_userId_key" ON "StaffProfile"("userId");`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "ClientProfile_userId_key" ON "ClientProfile"("userId");`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "Quotation_quoteRef_key" ON "Quotation"("quoteRef");`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "Appointment_appointmentRef_key" ON "Appointment"("appointmentRef");`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "Appointment_scheduledDate_slotIndex_key" ON "Appointment"("scheduledDate", "slotIndex");`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "AppointmentReminderLog_appointmentId_reminderType_scheduledDate_slotIndex_key" ON "AppointmentReminderLog"("appointmentId", "reminderType", "scheduledDate", "slotIndex");`,
        `CREATE INDEX IF NOT EXISTS "AppointmentReminderLog_appointmentId_reminderType_idx" ON "AppointmentReminderLog"("appointmentId", "reminderType");`,
        `CREATE INDEX IF NOT EXISTS "AppointmentReminderLog_sentAt_idx" ON "AppointmentReminderLog"("sentAt");`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "Project_projectCode_key" ON "Project"("projectCode");`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "Project_quotationId_key" ON "Project"("quotationId");`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "Invoice_invoiceRef_key" ON "Invoice"("invoiceRef");`,
        `CREATE INDEX IF NOT EXISTS "Invoice_clientUserId_idx" ON "Invoice"("clientUserId");`,
        `CREATE INDEX IF NOT EXISTS "Invoice_projectId_idx" ON "Invoice"("projectId");`,
        `CREATE INDEX IF NOT EXISTS "Invoice_status_idx" ON "Invoice"("status");`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "SupportTicket_ticketRef_key" ON "SupportTicket"("ticketRef");`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "SeoPage_slug_key" ON "SeoPage"("slug");`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "SeoPage_path_key" ON "SeoPage"("path");`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "NewsletterSubscriber_email_key" ON "NewsletterSubscriber"("email");`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "ServicePricing_serviceSlug_key" ON "ServicePricing"("serviceSlug");`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "AiVisitorSession_sessionId_key" ON "AiVisitorSession"("sessionId");`,
        `CREATE INDEX IF NOT EXISTS "AiVisitorSession_userId_idx" ON "AiVisitorSession"("userId");`,
        `CREATE INDEX IF NOT EXISTS "AiVisitorSession_customerLeadId_idx" ON "AiVisitorSession"("customerLeadId");`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "UserMemory_sessionId_key_key" ON "UserMemory"("sessionId", "key");`,
        `CREATE INDEX IF NOT EXISTS "UserMemory_sessionId_idx" ON "UserMemory"("sessionId");`,
        `CREATE INDEX IF NOT EXISTS "UserMemory_userId_idx" ON "UserMemory"("userId");`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "CustomerLead_normalizedMobile_key" ON "CustomerLead"("normalizedMobile");`,
        `CREATE INDEX IF NOT EXISTS "CustomerLead_normalizedMobile_idx" ON "CustomerLead"("normalizedMobile");`,
        `CREATE INDEX IF NOT EXISTS "CustomerLead_email_idx" ON "CustomerLead"("email");`,
        `CREATE INDEX IF NOT EXISTS "CustomerLead_leadStatus_idx" ON "CustomerLead"("leadStatus");`,
        `CREATE INDEX IF NOT EXISTS "CustomerLead_createdAt_idx" ON "CustomerLead"("createdAt");`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "CustomerMemory_customerLeadId_key_key" ON "CustomerMemory"("customerLeadId", "key");`,
        `CREATE INDEX IF NOT EXISTS "CustomerMemory_customerLeadId_idx" ON "CustomerMemory"("customerLeadId");`,
        `CREATE UNIQUE INDEX IF NOT EXISTS "BlogPost_slug_key" ON "BlogPost"("slug");`,
        `CREATE INDEX IF NOT EXISTS "BlogPost_status_idx" ON "BlogPost"("status");`,
        `CREATE INDEX IF NOT EXISTS "BlogPost_category_idx" ON "BlogPost"("category");`,
        `CREATE INDEX IF NOT EXISTS "BlogPost_publishedAt_idx" ON "BlogPost"("publishedAt");`,
      ];
      for (const sql of indexSqls) {
        await safeExecute(sql, 'Index setup');
      }

      await safeExecute('PRAGMA foreign_keys = ON;', 'Re-enable Foreign Keys');

      // Seed essential admin/staff login accounts if missing (never dummy leads/orders)
      try {
        const adminCountRows: any = await prisma.$queryRawUnsafe(
          `SELECT COUNT(*) as cnt FROM "User" WHERE "role" IN ('SUPER_ADMIN','MANAGER','STAFF');`
        );
        const adminCount = Number(adminCountRows?.[0]?.cnt || 0);
        if (adminCount === 0) {
          const defaultAdminHash = await bcrypt.hash('Admin@123', 10);
          const coreStaffSeed = [
            {
              id: 'core-superadmin-id',
              email: 'superadmin@sapcod.com',
              fullName: 'SapCod Super Administrator',
              role: 'SUPER_ADMIN',
              phone: '+91 90000 00001',
              profileId: 'prof-superadmin-id',
              dept: 'MANAGEMENT',
              level: 'MANAGER_ADMIN',
              desig: 'Chief Technology Officer / Super Admin',
            },
            {
              id: 'core-admin-id',
              email: 'admin@sapcod.com',
              fullName: 'SapCod Lead Administrator',
              role: 'SUPER_ADMIN',
              phone: '+91 90000 00000',
              profileId: 'prof-admin-id',
              dept: 'MANAGEMENT',
              level: 'MANAGER_ADMIN',
              desig: 'Chief Administrator',
            },
            {
              id: 'core-manager-id',
              email: 'manager@sapcod.com',
              fullName: 'SapCod Operations Manager',
              role: 'MANAGER',
              phone: '+91 90000 00002',
              profileId: 'prof-manager-id',
              dept: 'MANAGEMENT',
              level: 'MANAGER_ADMIN',
              desig: 'Engineering & Operations Manager',
            },
            {
              id: 'core-sales-id',
              email: 'sales@sapcod.com',
              fullName: 'Vikram Mehta (Sales Lead)',
              role: 'STAFF',
              phone: '',
              profileId: 'prof-sales-id',
              dept: 'SALES',
              level: 'DEPT_LEAD',
              desig: 'Head of Solutions & Sales',
            },
            {
              id: 'core-devlead-id',
              email: 'devlead@sapcod.com',
              fullName: 'Ananya Sharma (Senior Dev)',
              role: 'STAFF',
              phone: '',
              profileId: 'prof-devlead-id',
              dept: 'DEVELOPER',
              level: 'SENIOR_QA',
              desig: 'Senior Full-Stack Architect',
            },
            {
              id: 'core-dev-id',
              email: 'developer@sapcod.com',
              fullName: 'Rohan Verma (Core Dev)',
              role: 'STAFF',
              phone: '+91 90000 00003',
              profileId: 'prof-dev-id',
              dept: 'DEVELOPER',
              level: 'JUNIOR',
              desig: 'Full-Stack Software Engineer',
            },
            {
              id: 'core-ai-id',
              email: 'ai@sapcod.com',
              fullName: 'Dr. Arjun Nair (AI/Quant)',
              role: 'STAFF',
              phone: '',
              profileId: 'prof-ai-id',
              dept: 'AI_TRADING',
              level: 'DEPT_LEAD',
              desig: 'Lead AI & Algorithmic Trading Engineer',
            },
            {
              id: 'core-support-id',
              email: 'support@sapcod.com',
              fullName: 'Pooja Iyer (Support Lead)',
              role: 'STAFF',
              phone: '',
              profileId: 'prof-support-id',
              dept: 'SUPPORT',
              level: 'DEPT_LEAD',
              desig: 'Client Success & Support Specialist',
            },
          ];

          for (const u of coreStaffSeed) {
            await safeExecute(
              `INSERT OR IGNORE INTO "User" ("id","email","passwordHash","fullName","role","phone","isActive","createdAt","updatedAt")
               VALUES ('${u.id}','${u.email}','${defaultAdminHash}','${u.fullName.replace(/'/g, "''")}','${u.role}',${u.phone ? `'${u.phone}'` : 'NULL'},1,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);`,
              `Seed User ${u.email}`
            );
            await safeExecute(
              `INSERT OR IGNORE INTO "StaffProfile" ("id","userId","department","escalationLevel","designation","maxActiveTasks","createdAt","updatedAt")
               VALUES ('${u.profileId}','${u.id}','${u.dept}','${u.level}','${u.desig.replace(/'/g, "''")}',5,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);`,
              `Seed StaffProfile ${u.email}`
            );
          }
        }
      } catch (seedErr) {
        console.warn('[Core DB Bootstrap] User check/seed warning:', seedErr);
      }

      // Ensure Partner & Affiliate tables exist
      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "Partner" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "fullName" TEXT NOT NULL,
          "email" TEXT NOT NULL,
          "phone" TEXT,
          "companyName" TEXT,
          "website" TEXT,
          "passwordHash" TEXT NOT NULL,
          "partnerCode" TEXT NOT NULL,
          "status" TEXT NOT NULL DEFAULT 'ACTIVE',
          "commissionRate" REAL NOT NULL DEFAULT 15,
          "payoutMethod" TEXT NOT NULL DEFAULT 'UPI',
          "payoutDetails" TEXT,
          "totalEarnings" REAL NOT NULL DEFAULT 0,
          "pendingPayout" REAL NOT NULL DEFAULT 0,
          "paidOut" REAL NOT NULL DEFAULT 0,
          "lastLogin" DATETIME,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create Partner'
      );
      await safeExecute(`CREATE UNIQUE INDEX IF NOT EXISTS "Partner_email_key" ON "Partner"("email");`, 'Partner email idx');
      await safeExecute(`CREATE UNIQUE INDEX IF NOT EXISTS "Partner_partnerCode_key" ON "Partner"("partnerCode");`, 'Partner code idx');

      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "PartnerEvent" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "partnerId" TEXT NOT NULL,
          "eventType" TEXT NOT NULL,
          "sourceUrl" TEXT,
          "landingPage" TEXT,
          "ipAddress" TEXT,
          "userAgent" TEXT,
          "deviceType" TEXT,
          "browser" TEXT,
          "os" TEXT,
          "country" TEXT,
          "campaignTag" TEXT,
          "materialId" TEXT,
          "conversionAmount" REAL NOT NULL DEFAULT 0,
          "commissionAmount" REAL NOT NULL DEFAULT 0,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE CASCADE ON UPDATE CASCADE
        );`,
        'Create PartnerEvent'
      );

      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "PartnerPromoMaterial" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "title" TEXT NOT NULL,
          "description" TEXT,
          "category" TEXT NOT NULL DEFAULT 'General',
          "sizeLabel" TEXT NOT NULL DEFAULT '1200x628',
          "imageUrl" TEXT NOT NULL,
          "targetPath" TEXT NOT NULL DEFAULT '/',
          "ctaText" TEXT NOT NULL DEFAULT 'Explore SapCod',
          "isActive" INTEGER NOT NULL DEFAULT 1,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        );`,
        'Create PartnerPromoMaterial'
      );

      await safeExecute(
        `CREATE TABLE IF NOT EXISTS "PartnerPayout" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "partnerId" TEXT NOT NULL,
          "amount" REAL NOT NULL,
          "status" TEXT NOT NULL DEFAULT 'REQUESTED',
          "method" TEXT NOT NULL DEFAULT 'UPI',
          "payoutDetails" TEXT,
          "referenceNote" TEXT,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE CASCADE ON UPDATE CASCADE
        );`,
        'Create PartnerPayout'
      );

      isCoreBootstrapped = true;
      return true;
    } catch (err: any) {
      console.error('[Core DB Bootstrap] Failed:', err?.message || err);
      return false;
    } finally {
      bootstrapPromise = null;
    }
  })();

  return bootstrapPromise;
}
