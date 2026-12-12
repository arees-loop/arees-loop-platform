-- Schema-only migration. Do not execute until Arees Travel KSA database isolation is verified.
CREATE TABLE "KsaPaymentProviderConfig" (
  "provider" TEXT NOT NULL,
  "encryptedCredentials" JSONB NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "updatedById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "KsaPaymentProviderConfig_pkey" PRIMARY KEY ("provider")
);
