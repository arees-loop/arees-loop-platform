-- Additive schema-only migration for the EXISTING shared Arees platform database. Requires explicit production migration approval and a verified backup. No data is deleted.
CREATE TABLE "KsaPaymentProviderConfig" (
  "provider" TEXT NOT NULL,
  "encryptedCredentials" JSONB NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "updatedById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "KsaPaymentProviderConfig_pkey" PRIMARY KEY ("provider")
);
