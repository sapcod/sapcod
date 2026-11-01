-- AlterTable
ALTER TABLE "AiVisitorSession" ADD COLUMN "userId" TEXT;
ALTER TABLE "AiVisitorSession" ADD COLUMN "title" TEXT;
ALTER TABLE "AiVisitorSession" ADD COLUMN "isArchived" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "UserMemory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "userId" TEXT,
    "category" TEXT NOT NULL DEFAULT 'GENERAL',
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'USER_EXPLICIT',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "UserMemory_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "AiVisitorSession" ("sessionId") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "UserMemory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "AiVisitorSession_userId_idx" ON "AiVisitorSession"("userId");

-- CreateIndex
CREATE INDEX "UserMemory_sessionId_idx" ON "UserMemory"("sessionId");

-- CreateIndex
CREATE INDEX "UserMemory_userId_idx" ON "UserMemory"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "UserMemory_sessionId_key_key" ON "UserMemory"("sessionId", "key");

