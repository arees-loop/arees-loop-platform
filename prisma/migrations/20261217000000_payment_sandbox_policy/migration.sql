-- Additive schema only. Apply to an independently verified test database.
CREATE TABLE "KsaPaymentPolicyConfig" (
  "id" TEXT NOT NULL,
  "rules" JSONB NOT NULL,
  "updatedById" TEXT,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "KsaPaymentPolicyConfig_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "TamaraSandboxAttempt" (
  "id" TEXT NOT NULL,
  "orderReference" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "amountMinor" INTEGER NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'SAR',
  "providerOrderId" TEXT,
  "checkoutId" TEXT,
  "checkoutUrl" TEXT,
  "status" TEXT NOT NULL DEFAULT 'INITIATING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "TamaraSandboxAttempt_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "TamaraSandboxAttempt_orderReference_key" ON "TamaraSandboxAttempt"("orderReference");
CREATE UNIQUE INDEX "TamaraSandboxAttempt_providerOrderId_key" ON "TamaraSandboxAttempt"("providerOrderId");
CREATE INDEX "TamaraSandboxAttempt_userId_createdAt_idx" ON "TamaraSandboxAttempt"("userId","createdAt");
