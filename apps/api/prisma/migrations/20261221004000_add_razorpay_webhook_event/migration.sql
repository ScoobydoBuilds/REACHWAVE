-- CreateTable
CREATE TABLE IF NOT EXISTS "RazorpayWebhookEvent" (
    "eventId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "gatewayRef" TEXT,
    "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RazorpayWebhookEvent_pkey" PRIMARY KEY ("eventId")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "RazorpayWebhookEvent_gatewayRef_idx" ON "RazorpayWebhookEvent"("gatewayRef");

-- Enable Row Level Security
ALTER TABLE "RazorpayWebhookEvent" ENABLE ROW LEVEL SECURITY;
