import { Client } from "pg";

type Environment = Record<string, string | undefined>;
export const PAYMENT_TEST_BRANCH = "fix/payment-policy-strict-threshold-20261215";

function databaseIdentity(value: string): string {
  const url = new URL(value);
  if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname || !url.pathname.slice(1)) {
    throw new Error("Invalid PostgreSQL URL");
  }
  const host = url.hostname.toLowerCase().replace(/^pooled\.db\.prisma\.io$/, "db.prisma.io");
  // Prisma Postgres uses a resource-specific username to route its shared endpoint.
  const tenant = host === "db.prisma.io" ? decodeURIComponent(url.username) : "";
  if (host === "db.prisma.io" && !tenant) throw new Error("Invalid Prisma Postgres tenant");
  return [host, url.port || "5432", decodeURIComponent(url.pathname), tenant].join("|");
}

export function isPaymentSandbox(env: Environment = process.env): boolean {
  return env.AREES_PAYMENT_ENVIRONMENT === "sandbox" ||
    (env.VERCEL_ENV === "preview" && env.VERCEL_GIT_COMMIT_REF === PAYMENT_TEST_BRANCH);
}

/** Sandbox never falls back to DATABASE_URL, including in Preview. */
export function paymentDatabaseUrl(env: Environment = process.env): string {
  if (!isPaymentSandbox(env)) {
    if (!env.DATABASE_URL) throw new Error("Database is not configured");
    return env.DATABASE_URL;
  }
  if (env.VERCEL_ENV && env.VERCEL_ENV !== "preview") throw new Error("Sandbox requires Preview");
  if (!env.AREES_PAYMENT_TEST_DATABASE_URL || !env.AREES_PAYMENT_TEST_DATABASE_ID) {
    throw new Error("Isolated payment database is not configured");
  }
  const identity = databaseIdentity(env.AREES_PAYMENT_TEST_DATABASE_URL);
  if (env.DATABASE_URL && databaseIdentity(env.DATABASE_URL) === identity) {
    throw new Error("Payment test database must differ from the platform database");
  }
  return env.AREES_PAYMENT_TEST_DATABASE_URL;
}

export function hasPaymentEncryptionKey(env: Environment = process.env): boolean {
  const key = env.AREES_PAYMENT_CREDENTIALS_KEY;
  if (!key) return false;
  const bytes = Buffer.from(key, "base64");
  return bytes.length === 32 && bytes.toString("base64") === key;
}

/** Non-secret configuration status for the administrator interface. */
export function paymentStorageConfiguration(env: Environment = process.env):
  "SANDBOX_REQUIRED" | "ENCRYPTION_KEY_REQUIRED" | "TEST_DATABASE_REQUIRED" | "CONFIGURED" {
  if (!isPaymentSandbox(env)) return "SANDBOX_REQUIRED";
  if (!hasPaymentEncryptionKey(env)) return "ENCRYPTION_KEY_REQUIRED";
  try { paymentDatabaseUrl(env); }
  catch { return "TEST_DATABASE_REQUIRED"; }
  return "CONFIGURED";
}

/** An independently provisioned marker is required before any sandbox DB query. */
export async function verifyPaymentTestDatabase(env: Environment = process.env): Promise<void> {
  if (!isPaymentSandbox(env)) throw new Error("Payment sandbox is not enabled");
  const client = new Client({ connectionString: paymentDatabaseUrl(env), connectionTimeoutMillis: 5000 });
  try {
    await client.connect();
    const result = await client.query('SELECT "id" FROM "AreesPaymentTestEnvironment" WHERE "id" = $1', [env.AREES_PAYMENT_TEST_DATABASE_ID]);
    if (result.rowCount !== 1) throw new Error("Payment test database marker does not match");
  } finally {
    await client.end().catch(() => {});
  }
}
