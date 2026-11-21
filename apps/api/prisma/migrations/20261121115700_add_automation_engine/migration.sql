-- CreateEnum
CREATE TYPE "PostTargetType" AS ENUM ('ALL_POSTS', 'SPECIFIC_POSTS');

-- CreateEnum
CREATE TYPE "KeywordMatchType" AS ENUM ('EXACT', 'CONTAINS_WORD', 'CONTAINS_SUBSTRING', 'ANY_COMMENT');

-- CreateEnum
CREATE TYPE "ExecutionStatus" AS ENUM ('ELIGIBLE', 'SKIPPED', 'SUCCESS', 'FAILED');

-- CreateTable
CREATE TABLE "InstagramAccount" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "instagramId" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "profilePictureUrl" TEXT,
    "accessTokenEncrypted" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InstagramAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AutomationRule" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "instagramAccountId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "targetType" "PostTargetType" NOT NULL DEFAULT 'ALL_POSTS',
    "targetPostIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "matchType" "KeywordMatchType" NOT NULL DEFAULT 'CONTAINS_WORD',
    "keywords" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "excludeKeywords" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "caseSensitive" BOOLEAN NOT NULL DEFAULT false,
    "userCooldownMinutes" INTEGER,
    "dmMessageTemplate" TEXT NOT NULL,
    "publicReplyTemplate" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AutomationRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AutomationExecution" (
    "id" TEXT NOT NULL,
    "automationRuleId" TEXT NOT NULL,
    "instagramAccountId" TEXT,
    "commentId" TEXT NOT NULL,
    "commenterId" TEXT NOT NULL,
    "status" "ExecutionStatus" NOT NULL DEFAULT 'ELIGIBLE',
    "skipReason" TEXT,
    "executedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AutomationExecution_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "InstagramAccount_instagramId_key" ON "InstagramAccount"("instagramId");

-- CreateIndex
CREATE INDEX "InstagramAccount_userId_idx" ON "InstagramAccount"("userId");

-- CreateIndex
CREATE INDEX "AutomationRule_instagramAccountId_isActive_idx" ON "AutomationRule"("instagramAccountId", "isActive");

-- CreateIndex
CREATE INDEX "AutomationRule_userId_idx" ON "AutomationRule"("userId");

-- CreateIndex
CREATE INDEX "AutomationExecution_automationRuleId_commenterId_executedAt_idx" ON "AutomationExecution"("automationRuleId", "commenterId", "executedAt");

-- CreateIndex
CREATE INDEX "AutomationExecution_commenterId_executedAt_idx" ON "AutomationExecution"("commenterId", "executedAt");

-- CreateIndex
CREATE UNIQUE INDEX "AutomationExecution_automationRuleId_commentId_key" ON "AutomationExecution"("automationRuleId", "commentId");

-- AddForeignKey
ALTER TABLE "InstagramAccount" ADD CONSTRAINT "InstagramAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AutomationRule" ADD CONSTRAINT "AutomationRule_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AutomationRule" ADD CONSTRAINT "AutomationRule_instagramAccountId_fkey" FOREIGN KEY ("instagramAccountId") REFERENCES "InstagramAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AutomationExecution" ADD CONSTRAINT "AutomationExecution_automationRuleId_fkey" FOREIGN KEY ("automationRuleId") REFERENCES "AutomationRule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AutomationExecution" ADD CONSTRAINT "AutomationExecution_instagramAccountId_fkey" FOREIGN KEY ("instagramAccountId") REFERENCES "InstagramAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;
