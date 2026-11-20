-- AlterTable
ALTER TABLE "User" ADD COLUMN "clerkId" TEXT NOT NULL,
ADD COLUMN "firstName" TEXT,
ADD COLUMN "imageUrl" TEXT,
ADD COLUMN "lastName" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "User_clerkId_key" ON "User"("clerkId");
