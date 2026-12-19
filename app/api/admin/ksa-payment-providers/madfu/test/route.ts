import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/session";
import { isActivePaymentAdmin } from "@/lib/payments/payment-admin-authorization";
import { decryptPaymentSecret } from "@/lib/payments/provider-secrets";
import { isPaymentSandbox, verifyPaymentTestDatabase } from "@/lib/payments/sandbox-environment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const endpoint = "https://api.staging.madfu.com.sa/merchants/token/init";
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

/** Admin-only staging authentication probe. Never creates a payment or exposes tokens. */
export async function POST() {
  if (!isPaymentSandbox() || process.env.VERCEL_ENV !== "preview") return reply({ error: "SANDBOX_ONLY" }, 403);
  const session = await getCurrentSession();
  if (!session || !isActivePaymentAdmin(session.user)) return reply({ error: "FORBIDDEN" }, 403);
  try { await verifyPaymentTestDatabase(); }
  catch { return reply({ error: "TEST_DATABASE_NOT_VERIFIED" }, 503); }
  const config = await prisma.ksaPaymentProviderConfig.findUnique({ where: { provider: "madfu" }, select: { encryptedCredentials: true } }).catch(() => null);
  const stored = (config?.encryptedCredentials ?? {}) as Record<string, unknown>;
  const names = ["apiKey", "appCode", "authorization", "platformTypeId"] as const;
  if (names.some(name => typeof stored[name] !== "string")) return reply({ error: "STAGING_CREDENTIALS_REQUIRED" }, 409);
  try {
    const credentials = Object.fromEntries(names.map(name => [name, decryptPaymentSecret(stored[name] as string)]));
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        cache: "no-store",
        redirect: "error",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          APIKey: credentials.apiKey,
          AppCode: credentials.appCode,
          PlatformTypeId: credentials.platformTypeId,
          Authorization: credentials.authorization,
        },
        body: JSON.stringify({ uuid: randomUUID(), systemInfo: "web" }),
      });
    } finally { clearTimeout(timeout); }
    // Do not return provider response bodies: they may contain access tokens or account details.
    return reply({ connected: response.ok, upstreamStatus: response.status }, response.ok ? 200 : 502);
  } catch {
    return reply({ connected: false, error: "STAGING_CONNECTION_UNCONFIRMED" }, 503);
  }
}
