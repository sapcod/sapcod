-- AlterTable
ALTER TABLE "AiVisitorSession" ADD COLUMN "customerLeadId" TEXT;
ALTER TABLE "AiVisitorSession" ADD COLUMN "onboardingStep" TEXT NOT NULL DEFAULT 'INITIAL';
ALTER TABLE "AiVisitorSession" ADD COLUMN "consentGiven" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "AiVisitorSession" ADD COLUMN "marketingConsent" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "CustomerLead" (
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
    "consentGiven" BOOLEAN NOT NULL DEFAULT false,
    "consentTimestamp" DATETIME,
    "marketingConsent" BOOLEAN NOT NULL DEFAULT false,
    "marketingConsentAt" DATETIME,
    "assignedStaffId" TEXT,
    "followUpStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "followUpDate" DATETIME,
    "internalNotes" TEXT,
    "customerPreferences" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CustomerLead_assignedStaffId_fkey" FOREIGN KEY ("assignedStaffId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CustomerMemory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerLeadId" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'GENERAL',
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'CONVERSATION',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CustomerMemory_customerLeadId_fkey" FOREIGN KEY ("customerLeadId") REFERENCES "CustomerLead" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "AiVisitorSession_customerLeadId_idx" ON "AiVisitorSession"("customerLeadId");

-- CreateIndex
CREATE UNIQUE INDEX "CustomerLead_normalizedMobile_key" ON "CustomerLead"("normalizedMobile");

-- CreateIndex
CREATE INDEX "CustomerLead_normalizedMobile_idx" ON "CustomerLead"("normalizedMobile");

-- CreateIndex
CREATE INDEX "CustomerLead_email_idx" ON "CustomerLead"("email");

-- CreateIndex
CREATE INDEX "CustomerLead_leadStatus_idx" ON "CustomerLead"("leadStatus");

-- CreateIndex
CREATE INDEX "CustomerLead_createdAt_idx" ON "CustomerLead"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "CustomerMemory_customerLeadId_key_key" ON "CustomerMemory"("customerLeadId", "key");

-- CreateIndex
CREATE INDEX "CustomerMemory_customerLeadId_idx" ON "CustomerMemory"("customerLeadId");

