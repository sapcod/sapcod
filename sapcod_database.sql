-- SapCod Enterprise MySQL Schema (phpMyAdmin Ready)
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `role` ENUM('CLIENT', 'STAFF', 'MANAGER', 'SUPER_ADMIN') NOT NULL DEFAULT 'CLIENT',
    `phone` VARCHAR(191) NULL,
    `avatar` VARCHAR(191) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `lastLogin` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `StaffProfile` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `department` ENUM('SALES', 'DEVELOPER', 'AI_TRADING', 'QA', 'MARKETING', 'SUPPORT', 'MANAGEMENT', 'HR', 'OPERATIONS', 'ACCOUNTS') NOT NULL DEFAULT 'DEVELOPER',
    `escalationLevel` ENUM('JUNIOR', 'SENIOR_QA', 'DEPT_LEAD', 'MANAGER_ADMIN') NOT NULL DEFAULT 'JUNIOR',
    `designation` VARCHAR(191) NOT NULL DEFAULT 'Software Specialist',
    `skills` VARCHAR(191) NULL,
    `maxActiveTasks` INTEGER NOT NULL DEFAULT 5,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `StaffProfile_userId_key`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ClientProfile` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `companyName` VARCHAR(191) NULL,
    `designation` VARCHAR(191) NULL,
    `companySize` VARCHAR(191) NULL,
    `industry` VARCHAR(191) NULL,
    `country` VARCHAR(191) NULL,
    `timezone` VARCHAR(191) NOT NULL DEFAULT 'Asia/Kolkata',
    `websiteUrl` VARCHAR(191) NULL,
    `billingAddress` VARCHAR(191) NULL,
    `billingCity` VARCHAR(191) NULL,
    `billingState` VARCHAR(191) NULL,
    `billingPincode` VARCHAR(191) NULL,
    `gstin` VARCHAR(191) NULL,
    `panNumber` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ClientProfile_userId_key`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ContactInquiry` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `subject` VARCHAR(191) NULL,
    `message` VARCHAR(191) NOT NULL,
    `serviceType` VARCHAR(191) NULL,
    `source` VARCHAR(191) NOT NULL DEFAULT 'contact_form',
    `status` ENUM('NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL_SENT', 'CONVERTED', 'REJECTED') NOT NULL DEFAULT 'NEW',
    `aiSummary` VARCHAR(191) NULL,
    `assignedToId` VARCHAR(191) NULL,
    `adminNotes` VARCHAR(191) NULL,
    `ipAddress` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CallbackRequest` (
    `id` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `phone` VARCHAR(191) NOT NULL,
    `preferredTime` VARCHAR(191) NULL,
    `timezone` VARCHAR(191) NOT NULL DEFAULT 'Asia/Kolkata',
    `requirement` VARCHAR(191) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `notes` VARCHAR(191) NULL,
    `ipAddress` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Quotation` (
    `id` VARCHAR(191) NOT NULL,
    `quoteRef` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `companyName` VARCHAR(191) NULL,
    `designation` VARCHAR(191) NULL,
    `companySize` VARCHAR(191) NULL,
    `industry` VARCHAR(191) NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `country` VARCHAR(191) NULL,
    `serviceCategory` VARCHAR(191) NOT NULL,
    `projectDetails` VARCHAR(191) NOT NULL,
    `budgetRange` VARCHAR(191) NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
    `timeline` VARCHAR(191) NULL,
    `referralSource` VARCHAR(191) NULL,
    `status` ENUM('SUBMITTED', 'AI_ANALYZED', 'QUALIFIED', 'PROPOSAL_SENT', 'APPROVED', 'REJECTED', 'ARCHIVED') NOT NULL DEFAULT 'SUBMITTED',
    `aiBrief` VARCHAR(191) NULL,
    `aiScopeEstimate` VARCHAR(191) NULL,
    `aiTechStack` VARCHAR(191) NULL,
    `proposalUrl` VARCHAR(191) NULL,
    `proposalNotes` VARCHAR(191) NULL,
    `clientProposalSummary` VARCHAR(191) NULL,
    `proposalSentAt` DATETIME(3) NULL,
    `clientUserId` VARCHAR(191) NULL,
    `ipAddress` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Quotation_quoteRef_key`(`quoteRef`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Appointment` (
    `id` VARCHAR(191) NOT NULL,
    `appointmentRef` VARCHAR(191) NOT NULL,
    `clientName` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `companyName` VARCHAR(191) NULL,
    `serviceInterest` VARCHAR(191) NULL,
    `clientTimezone` VARCHAR(191) NOT NULL DEFAULT 'Asia/Kolkata',
    `scheduledDate` VARCHAR(191) NOT NULL,
    `slotIndex` INTEGER NOT NULL,
    `istTimeSlot` VARCHAR(191) NOT NULL,
    `clientTimeSlot` VARCHAR(191) NOT NULL,
    `status` ENUM('BOOKED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED', 'NO_SHOW') NOT NULL DEFAULT 'BOOKED',
    `meetingLink` VARCHAR(191) NULL,
    `adminNotes` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Appointment_appointmentRef_key`(`appointmentRef`),
    UNIQUE INDEX `Appointment_scheduledDate_slotIndex_key`(`scheduledDate`, `slotIndex`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AppointmentReminderLog` (
    `id` VARCHAR(191) NOT NULL,
    `appointmentId` VARCHAR(191) NOT NULL,
    `reminderType` VARCHAR(191) NOT NULL,
    `recipientEmail` VARCHAR(191) NOT NULL,
    `scheduledDate` VARCHAR(191) NOT NULL,
    `slotIndex` INTEGER NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'SENT',
    `messageId` VARCHAR(191) NULL,
    `errorMessage` VARCHAR(191) NULL,
    `attemptCount` INTEGER NOT NULL DEFAULT 1,
    `leaseExpiresAt` DATETIME(3) NULL,
    `sentAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AppointmentReminderLog_appointmentId_reminderType_idx`(`appointmentId`, `reminderType`),
    INDEX `AppointmentReminderLog_sentAt_idx`(`sentAt`),
    UNIQUE INDEX `AppointmentReminderLog_appointmentId_reminderType_scheduledD_key`(`appointmentId`, `reminderType`, `scheduledDate`, `slotIndex`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Project` (
    `id` VARCHAR(191) NOT NULL,
    `projectCode` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` TEXT NOT NULL,
    `serviceCategory` VARCHAR(191) NOT NULL,
    `department` ENUM('SALES', 'DEVELOPER', 'AI_TRADING', 'QA', 'MARKETING', 'SUPPORT', 'MANAGEMENT', 'HR', 'OPERATIONS', 'ACCOUNTS') NOT NULL DEFAULT 'DEVELOPER',
    `status` ENUM('ONBOARDING', 'IN_PROGRESS', 'QA_REVIEW', 'MANAGER_REVIEW', 'DELIVERED', 'MAINTENANCE', 'ON_HOLD') NOT NULL DEFAULT 'ONBOARDING',
    `progressPct` INTEGER NOT NULL DEFAULT 0,
    `budget` DOUBLE NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
    `sprintLabel` VARCHAR(191) NULL,
    `buildStatus` VARCHAR(191) NULL,
    `stagingUrl` VARCHAR(191) NULL,
    `productionUrl` VARCHAR(191) NULL,
    `docsUrl` VARCHAR(191) NULL,
    `clientUpdateNote` VARCHAR(191) NULL,
    `warrantyStatus` VARCHAR(191) NULL,
    `ndaRequired` BOOLEAN NOT NULL DEFAULT false,
    `ndaSigned` BOOLEAN NOT NULL DEFAULT false,
    `ndaSignerName` VARCHAR(191) NULL,
    `ndaSignerTitle` VARCHAR(191) NULL,
    `ndaSignerCompany` VARCHAR(191) NULL,
    `ndaSignedAt` DATETIME(3) NULL,
    `ndaHash` VARCHAR(191) NULL,
    `clientUserId` VARCHAR(191) NOT NULL,
    `quotationId` VARCHAR(191) NULL,
    `startDate` DATETIME(3) NULL,
    `targetDeliveryDate` DATETIME(3) NULL,
    `deliveredAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Project_projectCode_key`(`projectCode`),
    UNIQUE INDEX `Project_quotationId_key`(`quotationId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Invoice` (
    `id` VARCHAR(191) NOT NULL,
    `invoiceRef` VARCHAR(191) NOT NULL,
    `clientUserId` VARCHAR(191) NOT NULL,
    `projectId` VARCHAR(191) NULL,
    `description` VARCHAR(191) NOT NULL,
    `amount` DOUBLE NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
    `status` ENUM('UNPAID', 'PAYMENT_SUBMITTED', 'PAID', 'FAILED', 'SCHEDULED', 'CANCELLED') NOT NULL DEFAULT 'UNPAID',
    `dueDate` DATETIME(3) NULL,
    `paidAt` DATETIME(3) NULL,
    `paymentRail` VARCHAR(191) NULL,
    `transactionRef` VARCHAR(191) NULL,
    `notes` TEXT NULL,
    `createdByEmail` VARCHAR(191) NULL,
    `verifiedByAdmin` BOOLEAN NOT NULL DEFAULT true,
    `verifiedAt` DATETIME(3) NULL,
    `verifiedByEmail` VARCHAR(191) NULL,
    `billingSnapshotJson` LONGTEXT NULL,
    `lineItemsJson` LONGTEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Invoice_invoiceRef_key`(`invoiceRef`),
    INDEX `Invoice_clientUserId_idx`(`clientUserId`),
    INDEX `Invoice_projectId_idx`(`projectId`),
    INDEX `Invoice_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Milestone` (
    `id` VARCHAR(191) NOT NULL,
    `projectId` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `orderIndex` INTEGER NOT NULL DEFAULT 1,
    `isCompleted` BOOLEAN NOT NULL DEFAULT false,
    `dueDate` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Task` (
    `id` VARCHAR(191) NOT NULL,
    `projectId` VARCHAR(191) NOT NULL,
    `milestoneId` VARCHAR(191) NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NOT NULL,
    `department` ENUM('SALES', 'DEVELOPER', 'AI_TRADING', 'QA', 'MARKETING', 'SUPPORT', 'MANAGEMENT', 'HR', 'OPERATIONS', 'ACCOUNTS') NOT NULL DEFAULT 'DEVELOPER',
    `priority` ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT') NOT NULL DEFAULT 'MEDIUM',
    `status` ENUM('TODO', 'IN_PROGRESS', 'SUBMITTED_FOR_REVIEW', 'APPROVED', 'CHANGES_REQUESTED', 'COMPLETED') NOT NULL DEFAULT 'TODO',
    `escalationLevel` ENUM('JUNIOR', 'SENIOR_QA', 'DEPT_LEAD', 'MANAGER_ADMIN') NOT NULL DEFAULT 'JUNIOR',
    `assignedStaffId` VARCHAR(191) NULL,
    `currentReviewerId` VARCHAR(191) NULL,
    `dueDate` DATETIME(3) NULL,
    `completedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TaskEscalationLog` (
    `id` VARCHAR(191) NOT NULL,
    `taskId` VARCHAR(191) NOT NULL,
    `fromLevel` ENUM('JUNIOR', 'SENIOR_QA', 'DEPT_LEAD', 'MANAGER_ADMIN') NOT NULL,
    `toLevel` ENUM('JUNIOR', 'SENIOR_QA', 'DEPT_LEAD', 'MANAGER_ADMIN') NOT NULL,
    `fromStaffId` VARCHAR(191) NULL,
    `toStaffId` VARCHAR(191) NULL,
    `action` VARCHAR(191) NOT NULL,
    `comment` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SupportTicket` (
    `id` VARCHAR(191) NOT NULL,
    `ticketRef` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `category` ENUM('BUG', 'FEATURE_REQUEST', 'AMC_MAINTENANCE', 'DEPLOYMENT', 'BILLING', 'GENERAL') NOT NULL DEFAULT 'GENERAL',
    `priority` ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT') NOT NULL DEFAULT 'MEDIUM',
    `status` ENUM('OPEN', 'IN_PROGRESS', 'WAITING_CLIENT', 'RESOLVED', 'CLOSED') NOT NULL DEFAULT 'OPEN',
    `clientUserId` VARCHAR(191) NOT NULL,
    `projectId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `SupportTicket_ticketRef_key`(`ticketRef`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TicketMessage` (
    `id` VARCHAR(191) NOT NULL,
    `ticketId` VARCHAR(191) NOT NULL,
    `senderUserId` VARCHAR(191) NOT NULL,
    `isStaff` BOOLEAN NOT NULL DEFAULT false,
    `message` VARCHAR(191) NOT NULL,
    `aiDraftReply` VARCHAR(191) NULL,
    `attachment` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PromoPopup` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `subtitle` VARCHAR(191) NULL,
    `badgeText` VARCHAR(191) NULL,
    `bulletList` VARCHAR(191) NULL,
    `ctaText` VARCHAR(191) NOT NULL DEFAULT 'Claim Offer',
    `ctaLink` VARCHAR(191) NOT NULL DEFAULT '#quote',
    `bannerImage` VARCHAR(191) NULL,
    `startDate` DATETIME(3) NULL,
    `endDate` DATETIME(3) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdById` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SeoPage` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `path` VARCHAR(191) NOT NULL,
    `pageTitle` VARCHAR(191) NOT NULL,
    `metaDescription` VARCHAR(191) NOT NULL,
    `canonicalUrl` VARCHAR(191) NOT NULL,
    `ogTitle` VARCHAR(191) NULL,
    `ogDescription` VARCHAR(191) NULL,
    `ogImage` VARCHAR(191) NULL,
    `twitterCard` VARCHAR(191) NOT NULL DEFAULT 'summary_large_image',
    `keywords` VARCHAR(191) NULL,
    `schemaType` VARCHAR(191) NOT NULL DEFAULT 'Service',
    `isDynamicLocation` BOOLEAN NOT NULL DEFAULT false,
    `serviceCategory` VARCHAR(191) NULL,
    `locationName` VARCHAR(191) NULL,
    `locationState` VARCHAR(191) NULL,
    `locationCountry` VARCHAR(191) NULL DEFAULT 'India',
    `h1Title` VARCHAR(191) NULL,
    `localizedContent` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `SeoPage_slug_key`(`slug`),
    UNIQUE INDEX `SeoPage_path_key`(`path`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `NewsletterSubscriber` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `source` VARCHAR(191) NOT NULL DEFAULT 'footer',
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `ipAddress` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `NewsletterSubscriber_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ActivityLog` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `action` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `ipAddress` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ServicePricing` (
    `id` VARCHAR(191) NOT NULL,
    `serviceSlug` VARCHAR(191) NOT NULL,
    `serviceName` VARCHAR(191) NOT NULL,
    `startingPriceUsd` INTEGER NOT NULL DEFAULT 1499,
    `startingPriceInr` INTEGER NOT NULL DEFAULT 125000,
    `billingModel` VARCHAR(191) NOT NULL DEFAULT 'One-time / Milestone',
    `priceNote` VARCHAR(191) NULL DEFAULT 'Estimated basic tier; final scope tailored per enterprise architecture',
    `includedFeatures` VARCHAR(191) NULL,
    `deliveryTimeline` VARCHAR(191) NULL DEFAULT '3-6 Weeks',
    `badgeText` VARCHAR(191) NULL DEFAULT 'Enterprise Grade',
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `updatedByEmail` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ServicePricing_serviceSlug_key`(`serviceSlug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ChatMessage` (
    `id` VARCHAR(191) NOT NULL,
    `senderId` VARCHAR(191) NOT NULL,
    `senderName` VARCHAR(191) NOT NULL,
    `senderRole` VARCHAR(191) NOT NULL,
    `department` VARCHAR(191) NULL,
    `channel` VARCHAR(191) NOT NULL DEFAULT 'general',
    `message` VARCHAR(191) NOT NULL,
    `attachment` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AiVisitorSession` (
    `id` VARCHAR(191) NOT NULL,
    `sessionId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `customerLeadId` VARCHAR(191) NULL,
    `onboardingStep` VARCHAR(191) NOT NULL DEFAULT 'INITIAL',
    `consentGiven` BOOLEAN NOT NULL DEFAULT false,
    `marketingConsent` BOOLEAN NOT NULL DEFAULT false,
    `title` VARCHAR(191) NULL,
    `visitorIp` VARCHAR(191) NULL,
    `visitorName` VARCHAR(191) NULL,
    `visitorEmail` VARCHAR(191) NULL,
    `visitorPhone` VARCHAR(191) NULL,
    `serviceInterest` VARCHAR(191) NULL,
    `budgetRange` VARCHAR(191) NULL,
    `language` VARCHAR(191) NOT NULL DEFAULT 'en',
    `leadCaptured` BOOLEAN NOT NULL DEFAULT false,
    `summary` VARCHAR(191) NULL,
    `qualityRating` VARCHAR(191) NULL,
    `qualityNotes` VARCHAR(191) NULL,
    `isArchived` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AiVisitorSession_sessionId_key`(`sessionId`),
    INDEX `AiVisitorSession_userId_idx`(`userId`),
    INDEX `AiVisitorSession_customerLeadId_idx`(`customerLeadId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AiVisitorMessage` (
    `id` VARCHAR(191) NOT NULL,
    `sessionId` VARCHAR(191) NOT NULL,
    `role` VARCHAR(191) NOT NULL,
    `content` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `UserMemory` (
    `id` VARCHAR(191) NOT NULL,
    `sessionId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `category` VARCHAR(191) NOT NULL DEFAULT 'GENERAL',
    `key` VARCHAR(191) NOT NULL,
    `value` VARCHAR(191) NOT NULL,
    `source` VARCHAR(191) NOT NULL DEFAULT 'USER_EXPLICIT',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `UserMemory_sessionId_idx`(`sessionId`),
    INDEX `UserMemory_userId_idx`(`userId`),
    UNIQUE INDEX `UserMemory_sessionId_key_key`(`sessionId`, `key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `WorkflowExecution` (
    `id` VARCHAR(191) NOT NULL,
    `workflowId` VARCHAR(191) NOT NULL,
    `workflowName` VARCHAR(191) NOT NULL,
    `triggerType` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'SUCCESS',
    `payloadJson` VARCHAR(191) NULL,
    `resultJson` VARCHAR(191) NULL,
    `errorMessage` VARCHAR(191) NULL,
    `durationMs` INTEGER NULL,
    `retryCount` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `KnowledgeBaseItem` (
    `id` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `content` VARCHAR(191) NOT NULL,
    `tags` VARCHAR(191) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CustomerLead` (
    `id` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `mobile` VARCHAR(191) NOT NULL,
    `normalizedMobile` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NULL,
    `companyName` VARCHAR(191) NULL,
    `requirements` VARCHAR(191) NULL,
    `interestedServices` VARCHAR(191) NULL,
    `customerType` VARCHAR(191) NOT NULL DEFAULT 'PROSPECT',
    `leadStatus` VARCHAR(191) NOT NULL DEFAULT 'NEW',
    `source` VARCHAR(191) NOT NULL DEFAULT 'AI_ASSISTANT',
    `firstInteractionAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lastInteractionAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `consentGiven` BOOLEAN NOT NULL DEFAULT false,
    `consentTimestamp` DATETIME(3) NULL,
    `marketingConsent` BOOLEAN NOT NULL DEFAULT false,
    `marketingConsentAt` DATETIME(3) NULL,
    `assignedStaffId` VARCHAR(191) NULL,
    `followUpStatus` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `followUpDate` DATETIME(3) NULL,
    `internalNotes` VARCHAR(191) NULL,
    `customerPreferences` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `CustomerLead_normalizedMobile_key`(`normalizedMobile`),
    INDEX `CustomerLead_normalizedMobile_idx`(`normalizedMobile`),
    INDEX `CustomerLead_email_idx`(`email`),
    INDEX `CustomerLead_leadStatus_idx`(`leadStatus`),
    INDEX `CustomerLead_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CustomerMemory` (
    `id` VARCHAR(191) NOT NULL,
    `customerLeadId` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL DEFAULT 'GENERAL',
    `key` VARCHAR(191) NOT NULL,
    `value` VARCHAR(191) NOT NULL,
    `source` VARCHAR(191) NOT NULL DEFAULT 'CONVERSATION',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `CustomerMemory_customerLeadId_idx`(`customerLeadId`),
    UNIQUE INDEX `CustomerMemory_customerLeadId_key_key`(`customerLeadId`, `key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AcquisitionUser` (
    `id` VARCHAR(191) NOT NULL,
    `username` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `role` ENUM('SUPER_ADMIN', 'ACQUISITION_ADMIN', 'SALES_MANAGER', 'SALES_EXECUTIVE', 'VIEWER') NOT NULL DEFAULT 'SALES_EXECUTIVE',
    `teamId` VARCHAR(191) NULL,
    `phone` VARCHAR(191) NULL,
    `avatar` VARCHAR(191) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `lastLogin` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AcquisitionUser_username_key`(`username`),
    UNIQUE INDEX `AcquisitionUser_email_key`(`email`),
    INDEX `AcquisitionUser_username_idx`(`username`),
    INDEX `AcquisitionUser_email_idx`(`email`),
    INDEX `AcquisitionUser_role_idx`(`role`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AcquisitionTeam` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `managerId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AcquisitionLead` (
    `id` VARCHAR(191) NOT NULL,
    `leadCustomId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `companyOrChannel` VARCHAR(191) NULL,
    `country` VARCHAR(191) NULL,
    `prospectType` VARCHAR(191) NULL,
    `serviceInterest` VARCHAR(191) NOT NULL,
    `source` VARCHAR(191) NOT NULL,
    `status` ENUM('NEW_LEAD', 'RESEARCHED', 'CONTACTED', 'FOLLOW_UP', 'INTERESTED', 'QUALIFIED', 'MEETING_SCHEDULED', 'PROPOSAL_SENT', 'NEGOTIATION', 'WON', 'LOST') NOT NULL DEFAULT 'NEW_LEAD',
    `profileUrl` VARCHAR(191) NULL,
    `email` VARCHAR(191) NULL,
    `phone` VARCHAR(191) NULL,
    `firstContacted` DATETIME(3) NULL,
    `lastContacted` DATETIME(3) NULL,
    `nextFollowUp` DATETIME(3) NULL,
    `estimatedBudget` DOUBLE NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
    `notes` VARCHAR(191) NULL,
    `painPoint` VARCHAR(191) NULL,
    `assignedUserId` VARCHAR(191) NULL,
    `teamId` VARCHAR(191) NULL,
    `customerLeadId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AcquisitionLead_leadCustomId_key`(`leadCustomId`),
    INDEX `AcquisitionLead_leadCustomId_idx`(`leadCustomId`),
    INDEX `AcquisitionLead_status_idx`(`status`),
    INDEX `AcquisitionLead_assignedUserId_idx`(`assignedUserId`),
    INDEX `AcquisitionLead_createdAt_idx`(`createdAt`),
    INDEX `AcquisitionLead_nextFollowUp_idx`(`nextFollowUp`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AcquisitionLeadActivity` (
    `id` VARCHAR(191) NOT NULL,
    `leadId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `type` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `metadata` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AcquisitionLeadActivity_leadId_idx`(`leadId`),
    INDEX `AcquisitionLeadActivity_userId_idx`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AcquisitionFollowUp` (
    `id` VARCHAR(191) NOT NULL,
    `leadId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `scheduledDate` DATETIME(3) NOT NULL,
    `dueDate` DATETIME(3) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `priority` VARCHAR(191) NOT NULL DEFAULT 'MEDIUM',
    `notes` VARCHAR(191) NULL,
    `completedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `AcquisitionFollowUp_leadId_idx`(`leadId`),
    INDEX `AcquisitionFollowUp_userId_idx`(`userId`),
    INDEX `AcquisitionFollowUp_scheduledDate_idx`(`scheduledDate`),
    INDEX `AcquisitionFollowUp_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AcquisitionTask` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `assignedUserId` VARCHAR(191) NULL,
    `priority` VARCHAR(191) NOT NULL DEFAULT 'MEDIUM',
    `dueDate` DATETIME(3) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'TODO',
    `category` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `AcquisitionTask_assignedUserId_idx`(`assignedUserId`),
    INDEX `AcquisitionTask_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AcquisitionProposal` (
    `id` VARCHAR(191) NOT NULL,
    `proposalCustomId` VARCHAR(191) NOT NULL,
    `leadId` VARCHAR(191) NULL,
    `authorId` VARCHAR(191) NULL,
    `clientOrCompany` VARCHAR(191) NOT NULL,
    `projectName` VARCHAR(191) NOT NULL,
    `service` VARCHAR(191) NOT NULL,
    `scopeSummary` VARCHAR(191) NOT NULL,
    `quotedAmount` DOUBLE NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
    `sentDate` DATETIME(3) NULL,
    `validUntil` DATETIME(3) NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'DRAFT',
    `nextFollowUp` DATETIME(3) NULL,
    `notes` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AcquisitionProposal_proposalCustomId_key`(`proposalCustomId`),
    INDEX `AcquisitionProposal_proposalCustomId_idx`(`proposalCustomId`),
    INDEX `AcquisitionProposal_leadId_idx`(`leadId`),
    INDEX `AcquisitionProposal_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AcquisitionTemplate` (
    `id` VARCHAR(191) NOT NULL,
    `useCase` VARCHAR(191) NOT NULL,
    `channel` VARCHAR(191) NOT NULL,
    `content` VARCHAR(191) NOT NULL,
    `personalizationReminder` VARCHAR(191) NULL,
    `category` VARCHAR(191) NOT NULL DEFAULT 'OUTREACH',
    `isDefault` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `AcquisitionTemplate_category_idx`(`category`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AcquisitionBudget` (
    `id` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `plannedAmount` DOUBLE NOT NULL,
    `actualAmount` DOUBLE NOT NULL DEFAULT 0,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'INR',
    `purpose` VARCHAR(191) NULL,
    `notes` VARCHAR(191) NULL,
    `month` INTEGER NOT NULL,
    `year` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AcquisitionBudget_category_month_year_key`(`category`, `month`, `year`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AcquisitionDailyActivity` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `date` VARCHAR(191) NOT NULL,
    `prospectsResearched` INTEGER NOT NULL DEFAULT 0,
    `personalizedMessages` INTEGER NOT NULL DEFAULT 0,
    `followUps` INTEGER NOT NULL DEFAULT 0,
    `replies` INTEGER NOT NULL DEFAULT 0,
    `qualifiedConversations` INTEGER NOT NULL DEFAULT 0,
    `callsMeetings` INTEGER NOT NULL DEFAULT 0,
    `proposalsSent` INTEGER NOT NULL DEFAULT 0,
    `demosContentTasks` INTEGER NOT NULL DEFAULT 0,
    `hoursSpent` DOUBLE NOT NULL DEFAULT 0,
    `learningNotes` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `AcquisitionDailyActivity_userId_idx`(`userId`),
    INDEX `AcquisitionDailyActivity_date_idx`(`date`),
    UNIQUE INDEX `AcquisitionDailyActivity_userId_date_key`(`userId`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AcquisitionPlan` (
    `id` VARCHAR(191) NOT NULL,
    `day` INTEGER NOT NULL,
    `phase` VARCHAR(191) NOT NULL,
    `action` VARCHAR(191) NOT NULL,
    `deliverable` VARCHAR(191) NOT NULL,
    `targetCheck` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'NOT_STARTED',
    `assignedUserId` VARCHAR(191) NULL,
    `completedDate` DATETIME(3) NULL,
    `notes` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AcquisitionPlan_day_key`(`day`),
    INDEX `AcquisitionPlan_day_idx`(`day`),
    INDEX `AcquisitionPlan_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AcquisitionOnboarding` (
    `id` VARCHAR(191) NOT NULL,
    `leadId` VARCHAR(191) NULL,
    `stepOrder` INTEGER NOT NULL,
    `stage` VARCHAR(191) NOT NULL,
    `questionOrChecklist` VARCHAR(191) NOT NULL,
    `clientAnswer` VARCHAR(191) NULL,
    `isDone` BOOLEAN NOT NULL DEFAULT false,
    `notes` VARCHAR(191) NULL,
    `assignedStaff` VARCHAR(191) NULL,
    `completedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `AcquisitionOnboarding_leadId_idx`(`leadId`),
    INDEX `AcquisitionOnboarding_stage_idx`(`stage`),
    INDEX `AcquisitionOnboarding_stepOrder_idx`(`stepOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AcquisitionAuditLog` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `userEmail` VARCHAR(191) NULL,
    `action` VARCHAR(191) NOT NULL,
    `entity` VARCHAR(191) NOT NULL,
    `entityId` VARCHAR(191) NULL,
    `details` VARCHAR(191) NULL,
    `ipAddress` VARCHAR(191) NULL,
    `timestamp` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AcquisitionAuditLog_userId_idx`(`userId`),
    INDEX `AcquisitionAuditLog_entity_idx`(`entity`),
    INDEX `AcquisitionAuditLog_action_idx`(`action`),
    INDEX `AcquisitionAuditLog_timestamp_idx`(`timestamp`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AcquisitionService` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL DEFAULT 'Core Software',
    `badge` VARCHAR(191) NULL,
    `description` VARCHAR(191) NOT NULL,
    `typicalPriceInr` DOUBLE NULL,
    `typicalPriceUsd` DOUBLE NULL,
    `typicalTimeline` VARCHAR(191) NULL,
    `targetAudience` VARCHAR(191) NULL,
    `deliverables` VARCHAR(191) NULL,
    `outreachAngle` VARCHAR(191) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `order` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AcquisitionService_slug_key`(`slug`),
    INDEX `AcquisitionService_category_idx`(`category`),
    INDEX `AcquisitionService_isActive_idx`(`isActive`),
    INDEX `AcquisitionService_order_idx`(`order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AcquisitionAutopilotCampaign` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `industry` VARCHAR(191) NOT NULL,
    `location` VARCHAR(191) NOT NULL,
    `serviceOffered` VARCHAR(191) NOT NULL DEFAULT 'Web Development & AI Automation',
    `status` VARCHAR(191) NOT NULL DEFAULT 'IDLE',
    `dailyLimit` INTEGER NOT NULL DEFAULT 20,
    `totalFound` INTEGER NOT NULL DEFAULT 0,
    `totalContacted` INTEGER NOT NULL DEFAULT 0,
    `totalReplies` INTEGER NOT NULL DEFAULT 0,
    `aiPitchTemplate` VARCHAR(191) NULL,
    `autoFollowUp` BOOLEAN NOT NULL DEFAULT true,
    `lastRunAt` DATETIME(3) NULL,
    `logs` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `AcquisitionAutopilotCampaign_status_idx`(`status`),
    INDEX `AcquisitionAutopilotCampaign_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Partner` (
    `id` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `companyName` VARCHAR(191) NULL,
    `website` VARCHAR(191) NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `partnerCode` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'ACTIVE',
    `commissionRate` DOUBLE NOT NULL DEFAULT 15,
    `payoutMethod` VARCHAR(191) NOT NULL DEFAULT 'UPI',
    `payoutDetails` VARCHAR(191) NULL,
    `totalEarnings` DOUBLE NOT NULL DEFAULT 0,
    `pendingPayout` DOUBLE NOT NULL DEFAULT 0,
    `paidOut` DOUBLE NOT NULL DEFAULT 0,
    `lastLogin` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Partner_email_key`(`email`),
    UNIQUE INDEX `Partner_partnerCode_key`(`partnerCode`),
    INDEX `Partner_partnerCode_idx`(`partnerCode`),
    INDEX `Partner_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PartnerEvent` (
    `id` VARCHAR(191) NOT NULL,
    `partnerId` VARCHAR(191) NOT NULL,
    `eventType` VARCHAR(191) NOT NULL,
    `sourceUrl` VARCHAR(191) NULL,
    `landingPage` VARCHAR(191) NULL,
    `ipAddress` VARCHAR(191) NULL,
    `userAgent` VARCHAR(191) NULL,
    `deviceType` VARCHAR(191) NULL,
    `browser` VARCHAR(191) NULL,
    `os` VARCHAR(191) NULL,
    `country` VARCHAR(191) NULL,
    `campaignTag` VARCHAR(191) NULL,
    `materialId` VARCHAR(191) NULL,
    `conversionAmount` DOUBLE NOT NULL DEFAULT 0,
    `commissionAmount` DOUBLE NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `PartnerEvent_partnerId_idx`(`partnerId`),
    INDEX `PartnerEvent_eventType_idx`(`eventType`),
    INDEX `PartnerEvent_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PartnerPromoMaterial` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `category` VARCHAR(191) NOT NULL DEFAULT 'General',
    `sizeLabel` VARCHAR(191) NOT NULL DEFAULT '1200x628',
    `imageUrl` VARCHAR(191) NOT NULL,
    `targetPath` VARCHAR(191) NOT NULL DEFAULT '/',
    `ctaText` VARCHAR(191) NOT NULL DEFAULT 'Explore SapCod',
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `PartnerPromoMaterial_isActive_idx`(`isActive`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PartnerPayout` (
    `id` VARCHAR(191) NOT NULL,
    `partnerId` VARCHAR(191) NOT NULL,
    `amount` DOUBLE NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'REQUESTED',
    `method` VARCHAR(191) NOT NULL DEFAULT 'UPI',
    `payoutDetails` VARCHAR(191) NULL,
    `referenceNote` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `PartnerPayout_partnerId_idx`(`partnerId`),
    INDEX `PartnerPayout_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BlogPost` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `excerpt` TEXT NOT NULL,
    `bannerImage` LONGTEXT NULL,
    `bannerAlt` VARCHAR(191) NULL,
    `content` LONGTEXT NOT NULL,
    `category` VARCHAR(191) NOT NULL DEFAULT 'AI & Agents',
    `tags` VARCHAR(191) NOT NULL DEFAULT '[]',
    `readTime` INTEGER NOT NULL DEFAULT 5,
    `status` VARCHAR(191) NOT NULL DEFAULT 'DRAFT',
    `views` INTEGER NOT NULL DEFAULT 0,
    `publishedAt` DATETIME(3) NULL,
    `authorName` VARCHAR(191) NOT NULL DEFAULT 'Sanjeev Kumar',
    `authorRole` VARCHAR(191) NOT NULL DEFAULT 'Founder & Principal Architect, SapCod',
    `authorBio` TEXT NULL,
    `authorImage` LONGTEXT NULL,
    `authorLinkedIn` VARCHAR(191) NULL,
    `metaTitle` VARCHAR(191) NULL,
    `metaDescription` TEXT NULL,
    `keywords` TEXT NULL,
    `canonicalUrl` VARCHAR(191) NULL,
    `ogImage` LONGTEXT NULL,
    `noIndex` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `BlogPost_slug_key`(`slug`),
    INDEX `BlogPost_status_idx`(`status`),
    INDEX `BlogPost_category_idx`(`category`),
    INDEX `BlogPost_publishedAt_idx`(`publishedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `StaffProfile` ADD CONSTRAINT `StaffProfile_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ClientProfile` ADD CONSTRAINT `ClientProfile_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ContactInquiry` ADD CONSTRAINT `ContactInquiry_assignedToId_fkey` FOREIGN KEY (`assignedToId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Quotation` ADD CONSTRAINT `Quotation_clientUserId_fkey` FOREIGN KEY (`clientUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AppointmentReminderLog` ADD CONSTRAINT `AppointmentReminderLog_appointmentId_fkey` FOREIGN KEY (`appointmentId`) REFERENCES `Appointment`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Project` ADD CONSTRAINT `Project_clientUserId_fkey` FOREIGN KEY (`clientUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Project` ADD CONSTRAINT `Project_quotationId_fkey` FOREIGN KEY (`quotationId`) REFERENCES `Quotation`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Invoice` ADD CONSTRAINT `Invoice_clientUserId_fkey` FOREIGN KEY (`clientUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Invoice` ADD CONSTRAINT `Invoice_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `Project`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Milestone` ADD CONSTRAINT `Milestone_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `Project`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Task` ADD CONSTRAINT `Task_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `Project`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Task` ADD CONSTRAINT `Task_milestoneId_fkey` FOREIGN KEY (`milestoneId`) REFERENCES `Milestone`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Task` ADD CONSTRAINT `Task_assignedStaffId_fkey` FOREIGN KEY (`assignedStaffId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Task` ADD CONSTRAINT `Task_currentReviewerId_fkey` FOREIGN KEY (`currentReviewerId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TaskEscalationLog` ADD CONSTRAINT `TaskEscalationLog_taskId_fkey` FOREIGN KEY (`taskId`) REFERENCES `Task`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TaskEscalationLog` ADD CONSTRAINT `TaskEscalationLog_fromStaffId_fkey` FOREIGN KEY (`fromStaffId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TaskEscalationLog` ADD CONSTRAINT `TaskEscalationLog_toStaffId_fkey` FOREIGN KEY (`toStaffId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SupportTicket` ADD CONSTRAINT `SupportTicket_clientUserId_fkey` FOREIGN KEY (`clientUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SupportTicket` ADD CONSTRAINT `SupportTicket_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `Project`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TicketMessage` ADD CONSTRAINT `TicketMessage_ticketId_fkey` FOREIGN KEY (`ticketId`) REFERENCES `SupportTicket`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TicketMessage` ADD CONSTRAINT `TicketMessage_senderUserId_fkey` FOREIGN KEY (`senderUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PromoPopup` ADD CONSTRAINT `PromoPopup_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ActivityLog` ADD CONSTRAINT `ActivityLog_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AiVisitorSession` ADD CONSTRAINT `AiVisitorSession_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AiVisitorSession` ADD CONSTRAINT `AiVisitorSession_customerLeadId_fkey` FOREIGN KEY (`customerLeadId`) REFERENCES `CustomerLead`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AiVisitorMessage` ADD CONSTRAINT `AiVisitorMessage_sessionId_fkey` FOREIGN KEY (`sessionId`) REFERENCES `AiVisitorSession`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `UserMemory` ADD CONSTRAINT `UserMemory_sessionId_fkey` FOREIGN KEY (`sessionId`) REFERENCES `AiVisitorSession`(`sessionId`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `UserMemory` ADD CONSTRAINT `UserMemory_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CustomerLead` ADD CONSTRAINT `CustomerLead_assignedStaffId_fkey` FOREIGN KEY (`assignedStaffId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CustomerMemory` ADD CONSTRAINT `CustomerMemory_customerLeadId_fkey` FOREIGN KEY (`customerLeadId`) REFERENCES `CustomerLead`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AcquisitionUser` ADD CONSTRAINT `AcquisitionUser_teamId_fkey` FOREIGN KEY (`teamId`) REFERENCES `AcquisitionTeam`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AcquisitionTeam` ADD CONSTRAINT `AcquisitionTeam_managerId_fkey` FOREIGN KEY (`managerId`) REFERENCES `AcquisitionUser`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AcquisitionLead` ADD CONSTRAINT `AcquisitionLead_assignedUserId_fkey` FOREIGN KEY (`assignedUserId`) REFERENCES `AcquisitionUser`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AcquisitionLead` ADD CONSTRAINT `AcquisitionLead_teamId_fkey` FOREIGN KEY (`teamId`) REFERENCES `AcquisitionTeam`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AcquisitionLead` ADD CONSTRAINT `AcquisitionLead_customerLeadId_fkey` FOREIGN KEY (`customerLeadId`) REFERENCES `CustomerLead`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AcquisitionLeadActivity` ADD CONSTRAINT `AcquisitionLeadActivity_leadId_fkey` FOREIGN KEY (`leadId`) REFERENCES `AcquisitionLead`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AcquisitionLeadActivity` ADD CONSTRAINT `AcquisitionLeadActivity_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `AcquisitionUser`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AcquisitionFollowUp` ADD CONSTRAINT `AcquisitionFollowUp_leadId_fkey` FOREIGN KEY (`leadId`) REFERENCES `AcquisitionLead`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AcquisitionFollowUp` ADD CONSTRAINT `AcquisitionFollowUp_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `AcquisitionUser`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AcquisitionTask` ADD CONSTRAINT `AcquisitionTask_assignedUserId_fkey` FOREIGN KEY (`assignedUserId`) REFERENCES `AcquisitionUser`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AcquisitionProposal` ADD CONSTRAINT `AcquisitionProposal_leadId_fkey` FOREIGN KEY (`leadId`) REFERENCES `AcquisitionLead`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AcquisitionProposal` ADD CONSTRAINT `AcquisitionProposal_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `AcquisitionUser`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AcquisitionDailyActivity` ADD CONSTRAINT `AcquisitionDailyActivity_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `AcquisitionUser`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AcquisitionPlan` ADD CONSTRAINT `AcquisitionPlan_assignedUserId_fkey` FOREIGN KEY (`assignedUserId`) REFERENCES `AcquisitionUser`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AcquisitionOnboarding` ADD CONSTRAINT `AcquisitionOnboarding_leadId_fkey` FOREIGN KEY (`leadId`) REFERENCES `AcquisitionLead`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AcquisitionAuditLog` ADD CONSTRAINT `AcquisitionAuditLog_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `AcquisitionUser`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PartnerEvent` ADD CONSTRAINT `PartnerEvent_partnerId_fkey` FOREIGN KEY (`partnerId`) REFERENCES `Partner`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PartnerPayout` ADD CONSTRAINT `PartnerPayout_partnerId_fkey` FOREIGN KEY (`partnerId`) REFERENCES `Partner`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;


SET FOREIGN_KEY_CHECKS = 1;
