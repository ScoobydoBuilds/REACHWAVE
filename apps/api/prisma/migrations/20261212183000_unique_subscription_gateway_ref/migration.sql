-- Deduplicate any pre-existing non-unique admin/coupon gatewayRef strings before adding unique index
WITH ranked AS (
  SELECT "id", "gatewayRef",
         ROW_NUMBER() OVER (PARTITION BY "gatewayRef" ORDER BY "createdAt" ASC, "id" ASC) AS rn
  FROM "Subscription"
  WHERE "gatewayRef" IS NOT NULL
)
UPDATE "Subscription" s
SET "gatewayRef" = s."gatewayRef" || ':' || s."id"
FROM ranked r
WHERE s."id" = r."id" AND r.rn > 1;

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_gatewayRef_key" ON "Subscription"("gatewayRef");
