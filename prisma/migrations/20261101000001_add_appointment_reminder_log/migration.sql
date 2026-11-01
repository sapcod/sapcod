-- CreateTable
CREATE TABLE "AppointmentReminderLog" (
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
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AppointmentReminderLog_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "Appointment" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "AppointmentReminderLog_appointmentId_reminderType_idx" ON "AppointmentReminderLog"("appointmentId", "reminderType");

-- CreateIndex
CREATE INDEX "AppointmentReminderLog_sentAt_idx" ON "AppointmentReminderLog"("sentAt");

-- CreateIndex
CREATE UNIQUE INDEX "AppointmentReminderLog_appointmentId_reminderType_scheduledDate_slotIndex_key" ON "AppointmentReminderLog"("appointmentId", "reminderType", "scheduledDate", "slotIndex");

