-- CreateTable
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
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AcquisitionUser_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "AcquisitionTeam" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "AcquisitionTeam" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "managerId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AcquisitionTeam_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "AcquisitionUser" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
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
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AcquisitionLead_assignedUserId_fkey" FOREIGN KEY ("assignedUserId") REFERENCES "AcquisitionUser" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "AcquisitionLead_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "AcquisitionTeam" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "AcquisitionLead_customerLeadId_fkey" FOREIGN KEY ("customerLeadId") REFERENCES "CustomerLead" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "AcquisitionLeadActivity" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "leadId" TEXT NOT NULL,
    "userId" TEXT,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "metadata" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AcquisitionLeadActivity_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "AcquisitionLead" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AcquisitionLeadActivity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "AcquisitionUser" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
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
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AcquisitionFollowUp_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "AcquisitionLead" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AcquisitionFollowUp_userId_fkey" FOREIGN KEY ("userId") REFERENCES "AcquisitionUser" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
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
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AcquisitionTask_assignedUserId_fkey" FOREIGN KEY ("assignedUserId") REFERENCES "AcquisitionUser" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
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
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AcquisitionProposal_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "AcquisitionLead" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "AcquisitionProposal_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "AcquisitionUser" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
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

-- CreateTable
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

-- CreateTable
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
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AcquisitionDailyActivity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "AcquisitionUser" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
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
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AcquisitionPlan_assignedUserId_fkey" FOREIGN KEY ("assignedUserId") REFERENCES "AcquisitionUser" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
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
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AcquisitionOnboarding_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "AcquisitionLead" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "AcquisitionAuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT,
    "userEmail" TEXT,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT,
    "details" TEXT,
    "ipAddress" TEXT,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AcquisitionAuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "AcquisitionUser" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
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

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionUser_username_key" ON "AcquisitionUser"("username");
CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionUser_email_key" ON "AcquisitionUser"("email");
CREATE INDEX IF NOT EXISTS "AcquisitionUser_username_idx" ON "AcquisitionUser"("username");
CREATE INDEX IF NOT EXISTS "AcquisitionUser_email_idx" ON "AcquisitionUser"("email");
CREATE INDEX IF NOT EXISTS "AcquisitionUser_role_idx" ON "AcquisitionUser"("role");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionLead_leadCustomId_key" ON "AcquisitionLead"("leadCustomId");
CREATE INDEX IF NOT EXISTS "AcquisitionLead_leadCustomId_idx" ON "AcquisitionLead"("leadCustomId");
CREATE INDEX IF NOT EXISTS "AcquisitionLead_status_idx" ON "AcquisitionLead"("status");
CREATE INDEX IF NOT EXISTS "AcquisitionLead_assignedUserId_idx" ON "AcquisitionLead"("assignedUserId");
CREATE INDEX IF NOT EXISTS "AcquisitionLead_createdAt_idx" ON "AcquisitionLead"("createdAt");
CREATE INDEX IF NOT EXISTS "AcquisitionLead_nextFollowUp_idx" ON "AcquisitionLead"("nextFollowUp");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AcquisitionLeadActivity_leadId_idx" ON "AcquisitionLeadActivity"("leadId");
CREATE INDEX IF NOT EXISTS "AcquisitionLeadActivity_userId_idx" ON "AcquisitionLeadActivity"("userId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AcquisitionFollowUp_leadId_idx" ON "AcquisitionFollowUp"("leadId");
CREATE INDEX IF NOT EXISTS "AcquisitionFollowUp_userId_idx" ON "AcquisitionFollowUp"("userId");
CREATE INDEX IF NOT EXISTS "AcquisitionFollowUp_scheduledDate_idx" ON "AcquisitionFollowUp"("scheduledDate");
CREATE INDEX IF NOT EXISTS "AcquisitionFollowUp_status_idx" ON "AcquisitionFollowUp"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AcquisitionTask_assignedUserId_idx" ON "AcquisitionTask"("assignedUserId");
CREATE INDEX IF NOT EXISTS "AcquisitionTask_status_idx" ON "AcquisitionTask"("status");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionProposal_proposalCustomId_key" ON "AcquisitionProposal"("proposalCustomId");
CREATE INDEX IF NOT EXISTS "AcquisitionProposal_proposalCustomId_idx" ON "AcquisitionProposal"("proposalCustomId");
CREATE INDEX IF NOT EXISTS "AcquisitionProposal_leadId_idx" ON "AcquisitionProposal"("leadId");
CREATE INDEX IF NOT EXISTS "AcquisitionProposal_status_idx" ON "AcquisitionProposal"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AcquisitionTemplate_category_idx" ON "AcquisitionTemplate"("category");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionBudget_category_month_year_key" ON "AcquisitionBudget"("category", "month", "year");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionDailyActivity_userId_date_key" ON "AcquisitionDailyActivity"("userId", "date");
CREATE INDEX IF NOT EXISTS "AcquisitionDailyActivity_userId_idx" ON "AcquisitionDailyActivity"("userId");
CREATE INDEX IF NOT EXISTS "AcquisitionDailyActivity_date_idx" ON "AcquisitionDailyActivity"("date");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionPlan_day_key" ON "AcquisitionPlan"("day");
CREATE INDEX IF NOT EXISTS "AcquisitionPlan_day_idx" ON "AcquisitionPlan"("day");
CREATE INDEX IF NOT EXISTS "AcquisitionPlan_status_idx" ON "AcquisitionPlan"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AcquisitionOnboarding_leadId_idx" ON "AcquisitionOnboarding"("leadId");
CREATE INDEX IF NOT EXISTS "AcquisitionOnboarding_stage_idx" ON "AcquisitionOnboarding"("stage");
CREATE INDEX IF NOT EXISTS "AcquisitionOnboarding_stepOrder_idx" ON "AcquisitionOnboarding"("stepOrder");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AcquisitionAuditLog_userId_idx" ON "AcquisitionAuditLog"("userId");
CREATE INDEX IF NOT EXISTS "AcquisitionAuditLog_entity_idx" ON "AcquisitionAuditLog"("entity");
CREATE INDEX IF NOT EXISTS "AcquisitionAuditLog_action_idx" ON "AcquisitionAuditLog"("action");
CREATE INDEX IF NOT EXISTS "AcquisitionAuditLog_timestamp_idx" ON "AcquisitionAuditLog"("timestamp");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "AcquisitionService_slug_key" ON "AcquisitionService"("slug");
CREATE INDEX IF NOT EXISTS "AcquisitionService_category_idx" ON "AcquisitionService"("category");
CREATE INDEX IF NOT EXISTS "AcquisitionService_isActive_idx" ON "AcquisitionService"("isActive");
CREATE INDEX IF NOT EXISTS "AcquisitionService_order_idx" ON "AcquisitionService"("order");

