-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

-- CreateTable
CREATE TABLE "admin_users" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'ADMIN',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

-- CreateTable
CREATE TABLE "clients" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "registrationId" TEXT NOT NULL,
    "userId" TEXT,
    "fullName" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "address" TEXT,
    "clientCategory" TEXT NOT NULL DEFAULT 'Individual',
    "registrationSource" TEXT NOT NULL DEFAULT 'SELF_WEBSITE',
    "status" TEXT NOT NULL DEFAULT 'NEW_REGISTRATION',
    "blockedReason" TEXT,
    "rejectedReason" TEXT,
    "isDraft" BOOLEAN NOT NULL DEFAULT false,
    "panEncrypted" TEXT,
    "panHash" TEXT,
    "panMasked" TEXT,
    "dobEncrypted" TEXT,
    "contactVerifiedAt" DATETIME,
    "packageConfirmedAt" DATETIME,
    "panVerified" BOOLEAN NOT NULL DEFAULT false,
    "panVerifiedAt" DATETIME,
    "kycCompleted" BOOLEAN NOT NULL DEFAULT false,
    "kycCompletedAt" DATETIME,
    "agreementSigned" BOOLEAN NOT NULL DEFAULT false,
    "agreementSignedAt" DATETIME,
    "activatedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME,
    CONSTRAINT "clients_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "client_registrations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clientId" TEXT NOT NULL,
    "selectedPackageId" TEXT,
    "packageNameInput" TEXT NOT NULL,
    "preferredDuration" TEXT NOT NULL,
    "addressInput" TEXT,
    "source" TEXT NOT NULL DEFAULT 'SELF_WEBSITE',
    "reviewDecision" TEXT NOT NULL DEFAULT 'PENDING',
    "reviewNotes" TEXT,
    "reviewedByAdminId" TEXT,
    "reviewedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "client_registrations_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "client_registrations_selectedPackageId_fkey" FOREIGN KEY ("selectedPackageId") REFERENCES "packages" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "client_registrations_reviewedByAdminId_fkey" FOREIGN KEY ("reviewedByAdminId") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "packages" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "segment" TEXT NOT NULL,
    "durationLabel" TEXT NOT NULL,
    "durationDays" INTEGER NOT NULL,
    "baseFee" REAL NOT NULL,
    "gstRate" REAL NOT NULL DEFAULT 18.0,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "subscriptions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clientId" TEXT NOT NULL,
    "packageId" TEXT,
    "packageName" TEXT NOT NULL,
    "segment" TEXT NOT NULL,
    "durationLabel" TEXT NOT NULL,
    "commencementDate" DATETIME,
    "endDate" DATETIME,
    "agreedFee" REAL NOT NULL DEFAULT 0,
    "gstAmount" REAL NOT NULL DEFAULT 0,
    "totalPayable" REAL NOT NULL DEFAULT 0,
    "deliveryChannel" TEXT NOT NULL DEFAULT 'TELEGRAM',
    "deliveryContact" TEXT,
    "isDraft" BOOLEAN NOT NULL DEFAULT false,
    "approvedByAdminId" TEXT,
    "approvedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "subscriptions_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "subscriptions_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "packages" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "subscriptions_approvedByAdminId_fkey" FOREIGN KEY ("approvedByAdminId") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "payments" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clientId" TEXT NOT NULL,
    "subscriptionId" TEXT,
    "amountPaid" REAL NOT NULL DEFAULT 0,
    "remainingAmount" REAL NOT NULL DEFAULT 0,
    "paymentStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "paymentDate" DATETIME,
    "paymentMode" TEXT,
    "transactionReference" TEXT,
    "notes" TEXT,
    "recordedByAdminId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "payments_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "payments_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "subscriptions" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "payments_recordedByAdminId_fkey" FOREIGN KEY ("recordedByAdminId") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "onboarding_tokens" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clientId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "revokedAt" DATETIME,
    "revokeReason" TEXT,
    "usedCount" INTEGER NOT NULL DEFAULT 0,
    "lastUsedAt" DATETIME,
    "resendCount" INTEGER NOT NULL DEFAULT 0,
    "lastResentAt" DATETIME,
    "createdByAdminId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "onboarding_tokens_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "onboarding_tokens_createdByAdminId_fkey" FOREIGN KEY ("createdByAdminId") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "client_verifications" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clientId" TEXT NOT NULL,
    "tokenId" TEXT NOT NULL,
    "mobileMatched" BOOLEAN NOT NULL DEFAULT false,
    "emailMatched" BOOLEAN NOT NULL DEFAULT false,
    "otpRequired" BOOLEAN NOT NULL DEFAULT false,
    "mobileOtpHash" TEXT,
    "emailOtpHash" TEXT,
    "otpExpiresAt" DATETIME,
    "mobileOtpVerified" BOOLEAN NOT NULL DEFAULT false,
    "emailOtpVerified" BOOLEAN NOT NULL DEFAULT false,
    "failedAttempts" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" DATETIME,
    "sessionTokenHash" TEXT,
    "verifiedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "client_verifications_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "client_verifications_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "onboarding_tokens" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "pan_documents" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clientId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "originalFileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "scanStatus" TEXT NOT NULL DEFAULT 'CLEAN',
    "ocrStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "ocrProvider" TEXT,
    "ocrConfidence" REAL,
    "extractedPanMasked" TEXT,
    "extractedName" TEXT,
    "extractedDob" TEXT,
    "confirmedPanMasked" TEXT,
    "confirmedName" TEXT,
    "confirmedDob" TEXT,
    "manualCorrectionFlag" BOOLEAN NOT NULL DEFAULT false,
    "flaggedForReview" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "pan_documents_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "pan_verification_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clientId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "providerRef" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "panMatch" BOOLEAN NOT NULL DEFAULT false,
    "dobMatch" BOOLEAN NOT NULL DEFAULT false,
    "nameMatchScore" REAL,
    "failureReason" TEXT,
    "responseMetaJson" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pan_verification_logs_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "kyc_records" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clientId" TEXT NOT NULL,
    "panVerificationStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "kraProvider" TEXT,
    "kraStatus" TEXT,
    "kraReference" TEXT,
    "kraCheckedAt" DATETIME,
    "isExistingKycAcceptable" BOOLEAN NOT NULL DEFAULT false,
    "newKycRequired" BOOLEAN NOT NULL DEFAULT false,
    "newKycMethod" TEXT,
    "newKycStatus" TEXT NOT NULL DEFAULT 'NOT_STARTED',
    "newKycReference" TEXT,
    "currentStep" TEXT,
    "completedStepsJson" TEXT,
    "failureReason" TEXT,
    "completedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "kyc_records_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "kyc_provider_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kycRecordId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "providerRef" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "rawStatusCode" TEXT,
    "failureReason" TEXT,
    "payloadMetaJson" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "kyc_provider_logs_kycRecordId_fkey" FOREIGN KEY ("kycRecordId") REFERENCES "kyc_records" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "kyc_provider_logs_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "agreement_templates" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "sha256Checksum" TEXT NOT NULL,
    "pageCount" INTEGER NOT NULL DEFAULT 12,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "agreements" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "agreementCode" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "currentVersion" INTEGER NOT NULL DEFAULT 1,
    "agreementDate" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING_GENERATION',
    "raSignatureAuthorized" BOOLEAN NOT NULL DEFAULT false,
    "raSignedByAdminId" TEXT,
    "raSignedAt" DATETIME,
    "dataHash" TEXT,
    "needsAdminReview" BOOLEAN NOT NULL DEFAULT false,
    "failureReason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "agreements_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "agreements_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "agreement_templates" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "agreements_raSignedByAdminId_fkey" FOREIGN KEY ("raSignedByAdminId") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "agreement_versions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "agreementId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "unsignedStorageKey" TEXT NOT NULL,
    "signedStorageKey" TEXT,
    "unsignedSha256" TEXT NOT NULL,
    "signedSha256" TEXT,
    "acceptancePassed" BOOLEAN NOT NULL DEFAULT false,
    "acceptanceReportJson" TEXT NOT NULL,
    "overflowWarningsJson" TEXT,
    "dataSnapshotJson" TEXT NOT NULL,
    "generatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "agreement_versions_agreementId_fkey" FOREIGN KEY ("agreementId") REFERENCES "agreements" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "agreement_signing_requests" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "agreementId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'DIGIO',
    "mode" TEXT NOT NULL DEFAULT 'SANDBOX',
    "digioDocumentId" TEXT,
    "signerName" TEXT NOT NULL,
    "signerEmail" TEXT NOT NULL,
    "signerMobile" TEXT NOT NULL,
    "signingUrl" TEXT,
    "status" TEXT NOT NULL DEFAULT 'CREATED',
    "idempotencyKey" TEXT NOT NULL,
    "expiresAt" DATETIME,
    "completedAt" DATETIME,
    "failureReason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "agreement_signing_requests_agreementId_fkey" FOREIGN KEY ("agreementId") REFERENCES "agreements" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "agreement_signing_events" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "signingRequestId" TEXT,
    "agreementId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "detailsJson" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "agreement_signing_events_signingRequestId_fkey" FOREIGN KEY ("signingRequestId") REFERENCES "agreement_signing_requests" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "agreement_signing_events_agreementId_fkey" FOREIGN KEY ("agreementId") REFERENCES "agreements" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clientId" TEXT,
    "channel" TEXT NOT NULL,
    "templateKey" TEXT NOT NULL,
    "recipient" TEXT NOT NULL,
    "subject" TEXT,
    "bodyPreview" TEXT NOT NULL,
    "attachmentStorageKey" TEXT,
    "status" TEXT NOT NULL DEFAULT 'QUEUED',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "notifications_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "notification_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "notificationId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "providerRef" TEXT,
    "deliveryStatus" TEXT NOT NULL,
    "failureReason" TEXT,
    "responseMetaJson" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notification_logs_notificationId_fkey" FOREIGN KEY ("notificationId") REFERENCES "notifications" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "actorType" TEXT NOT NULL,
    "actorId" TEXT,
    "actorEmail" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "clientId" TEXT,
    "detailsJson" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_logs_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "system_settings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "valueJson" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'GENERAL',
    "description" TEXT,
    "updatedByAdminId" TEXT,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "system_settings_updatedByAdminId_fkey" FOREIGN KEY ("updatedByAdminId") REFERENCES "admin_users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "webhook_events" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "provider" TEXT NOT NULL,
    "eventId" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "signatureValid" BOOLEAN NOT NULL DEFAULT false,
    "payloadJson" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RECEIVED',
    "errorMessage" TEXT,
    "processedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_mobile_key" ON "users"("mobile");

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_email_key" ON "admin_users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "clients_registrationId_key" ON "clients"("registrationId");

-- CreateIndex
CREATE INDEX "clients_mobile_idx" ON "clients"("mobile");

-- CreateIndex
CREATE INDEX "clients_email_idx" ON "clients"("email");

-- CreateIndex
CREATE INDEX "clients_status_idx" ON "clients"("status");

-- CreateIndex
CREATE INDEX "clients_createdAt_idx" ON "clients"("createdAt");

-- CreateIndex
CREATE INDEX "clients_panHash_idx" ON "clients"("panHash");

-- CreateIndex
CREATE INDEX "client_registrations_clientId_idx" ON "client_registrations"("clientId");

-- CreateIndex
CREATE INDEX "client_registrations_reviewDecision_idx" ON "client_registrations"("reviewDecision");

-- CreateIndex
CREATE UNIQUE INDEX "packages_code_key" ON "packages"("code");

-- CreateIndex
CREATE INDEX "subscriptions_clientId_idx" ON "subscriptions"("clientId");

-- CreateIndex
CREATE INDEX "payments_clientId_idx" ON "payments"("clientId");

-- CreateIndex
CREATE INDEX "payments_paymentStatus_idx" ON "payments"("paymentStatus");

-- CreateIndex
CREATE UNIQUE INDEX "onboarding_tokens_tokenHash_key" ON "onboarding_tokens"("tokenHash");

-- CreateIndex
CREATE INDEX "onboarding_tokens_clientId_idx" ON "onboarding_tokens"("clientId");

-- CreateIndex
CREATE INDEX "onboarding_tokens_expiresAt_idx" ON "onboarding_tokens"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "client_verifications_sessionTokenHash_key" ON "client_verifications"("sessionTokenHash");

-- CreateIndex
CREATE INDEX "client_verifications_clientId_idx" ON "client_verifications"("clientId");

-- CreateIndex
CREATE INDEX "client_verifications_tokenId_idx" ON "client_verifications"("tokenId");

-- CreateIndex
CREATE INDEX "pan_documents_clientId_idx" ON "pan_documents"("clientId");

-- CreateIndex
CREATE UNIQUE INDEX "pan_verification_logs_idempotencyKey_key" ON "pan_verification_logs"("idempotencyKey");

-- CreateIndex
CREATE INDEX "pan_verification_logs_clientId_idx" ON "pan_verification_logs"("clientId");

-- CreateIndex
CREATE INDEX "kyc_records_clientId_idx" ON "kyc_records"("clientId");

-- CreateIndex
CREATE INDEX "kyc_records_newKycStatus_idx" ON "kyc_records"("newKycStatus");

-- CreateIndex
CREATE UNIQUE INDEX "kyc_provider_logs_idempotencyKey_key" ON "kyc_provider_logs"("idempotencyKey");

-- CreateIndex
CREATE INDEX "kyc_provider_logs_kycRecordId_idx" ON "kyc_provider_logs"("kycRecordId");

-- CreateIndex
CREATE INDEX "kyc_provider_logs_clientId_idx" ON "kyc_provider_logs"("clientId");

-- CreateIndex
CREATE UNIQUE INDEX "agreement_templates_version_key" ON "agreement_templates"("version");

-- CreateIndex
CREATE UNIQUE INDEX "agreements_agreementCode_key" ON "agreements"("agreementCode");

-- CreateIndex
CREATE INDEX "agreements_clientId_idx" ON "agreements"("clientId");

-- CreateIndex
CREATE INDEX "agreements_status_idx" ON "agreements"("status");

-- CreateIndex
CREATE UNIQUE INDEX "agreement_versions_agreementId_versionNumber_key" ON "agreement_versions"("agreementId", "versionNumber");

-- CreateIndex
CREATE UNIQUE INDEX "agreement_signing_requests_digioDocumentId_key" ON "agreement_signing_requests"("digioDocumentId");

-- CreateIndex
CREATE UNIQUE INDEX "agreement_signing_requests_idempotencyKey_key" ON "agreement_signing_requests"("idempotencyKey");

-- CreateIndex
CREATE INDEX "agreement_signing_requests_agreementId_idx" ON "agreement_signing_requests"("agreementId");

-- CreateIndex
CREATE INDEX "agreement_signing_requests_status_idx" ON "agreement_signing_requests"("status");

-- CreateIndex
CREATE INDEX "agreement_signing_events_agreementId_idx" ON "agreement_signing_events"("agreementId");

-- CreateIndex
CREATE INDEX "notifications_clientId_idx" ON "notifications"("clientId");

-- CreateIndex
CREATE INDEX "notifications_channel_idx" ON "notifications"("channel");

-- CreateIndex
CREATE INDEX "notification_logs_notificationId_idx" ON "notification_logs"("notificationId");

-- CreateIndex
CREATE INDEX "audit_logs_clientId_idx" ON "audit_logs"("clientId");

-- CreateIndex
CREATE INDEX "audit_logs_entityType_entityId_idx" ON "audit_logs"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "audit_logs_createdAt_idx" ON "audit_logs"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "system_settings_key_key" ON "system_settings"("key");

-- CreateIndex
CREATE UNIQUE INDEX "webhook_events_idempotencyKey_key" ON "webhook_events"("idempotencyKey");

-- CreateIndex
CREATE INDEX "webhook_events_provider_idx" ON "webhook_events"("provider");
