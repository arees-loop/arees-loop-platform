import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/app/generated/prisma/client";
import { isPaymentSandbox, paymentDatabaseUrl, verifyPaymentTestDatabase } from "@/lib/payments/sandbox-environment";

function createClient() {
  // Build-time imports can occur without a configured database. Queries remain
  // unavailable until configuration is supplied.
  let connectionString: string;
  try { connectionString = paymentDatabaseUrl(); }
  catch { connectionString = "postgresql://unconfigured:unconfigured@127.0.0.1:1/unconfigured"; }
  const sandbox = isPaymentSandbox();
  let verification: Promise<void> | undefined;
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString, max: 1, connectionTimeoutMillis: 10_000, idleTimeoutMillis: 5_000 }),
  }).$extends({
    query: {
      $allOperations: async ({ args, query }) => {
        if (sandbox) {
          // Retry verification after an outage, but never run a query before it succeeds.
          verification ??= verifyPaymentTestDatabase().catch(error => { verification = undefined; throw error; });
          await verification;
        }
        return query(args);
      },
    },
  });
}
type PlatformPrisma = ReturnType<typeof createClient>;
const globalForPrisma = globalThis as unknown as { prisma: PlatformPrisma | undefined };
export const prisma = globalForPrisma.prisma ?? createClient();
globalForPrisma.prisma = prisma;
