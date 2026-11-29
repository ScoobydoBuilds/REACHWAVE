-- AlterTable
ALTER TABLE "AutomationExecution" ADD COLUMN "messageId" TEXT;

-- CreateIndex
CREATE INDEX "AutomationExecution_commentId_idx" ON "AutomationExecution"("commentId");

-- AlterTable
ALTER TABLE "InstagramAccount" ADD COLUMN "appScopedId" TEXT,
ADD COLUMN "tokenExpiresAt" TIMESTAMP(3),
ADD COLUMN "webhookSetupError" TEXT,
ADD COLUMN "webhookSubscribed" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "CommentReplyLock" (
    "commentId" TEXT NOT NULL,
    "instagramAccountId" TEXT,
    "ruleId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommentReplyLock_pkey" PRIMARY KEY ("commentId")
);

-- CreateIndex
CREATE INDEX "CommentReplyLock_instagramAccountId_idx" ON "CommentReplyLock"("instagramAccountId");
