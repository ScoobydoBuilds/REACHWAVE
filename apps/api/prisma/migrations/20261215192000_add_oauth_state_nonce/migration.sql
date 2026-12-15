-- CreateTable
CREATE TABLE IF NOT EXISTS "OAuthStateNonce" (
    "nonce" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OAuthStateNonce_pkey" PRIMARY KEY ("nonce")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "OAuthStateNonce_expiresAt_idx" ON "OAuthStateNonce"("expiresAt");

-- Enable Row Level Security
ALTER TABLE "OAuthStateNonce" ENABLE ROW LEVEL SECURITY;
