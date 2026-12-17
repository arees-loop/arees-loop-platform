import { isActivePaymentAdmin } from "@/lib/payments/payment-admin-authorization";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/session";
import { isPaymentSandbox } from "@/lib/payments/sandbox-environment";
import { tamaraCredentials, reconcileTamara } from "@/lib/payments/tamara-sandbox-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
export async function POST(req: NextRequest) {
  if (!isPaymentSandbox()) return reply({ error: "SANDBOX_ONLY" }, 403);
  const session = await getCurrentSession();
  if (!session || !isActivePaymentAdmin(session.user)) return reply({ error: "FORBIDDEN" }, 403);
  const body = await req.json().catch(() => null);
  if (typeof body?.reference !== "string") return reply({ error: "INVALID_REFERENCE" }, 400);
  try {
    const attempt = await prisma.tamaraSandboxAttempt.findFirst({ where: { orderReference: body.reference, userId: session.user.id } });
    if (!attempt?.providerOrderId) return reply({ error: "NOT_FOUND" }, 404);
    const credentials = await tamaraCredentials();
    return reply({ status: await reconcileTamara(attempt.providerOrderId, credentials.apiToken) });
  } catch { return reply({ error: "STATUS_UNCONFIRMED" }, 503); }
}
