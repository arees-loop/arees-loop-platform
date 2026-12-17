import { isActivePaymentAdmin } from "@/lib/payments/payment-admin-authorization";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/session";
import { isPaymentSandbox, verifyPaymentTestDatabase } from "@/lib/payments/sandbox-environment";
import { readPaymentRules } from "@/lib/payments/stored-policy";
import { validPaymentRules } from "@/lib/payment-method-policy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
async function authorized() {
  if (!isPaymentSandbox()) return false;
  const session = await getCurrentSession();
  return isActivePaymentAdmin(session?.user) ? session : false;
}
export async function GET() {
  const session = await authorized();
  if (!session) return reply({ error: "FORBIDDEN" }, 403);
  try { await verifyPaymentTestDatabase(); return reply({ rules: await readPaymentRules() }); }
  catch { return reply({ error: "POLICY_UNAVAILABLE" }, 503); }
}
export async function PUT(req: NextRequest) {
  const session = await authorized();
  if (!session) return reply({ error: "FORBIDDEN" }, 403);
  const body = await req.json().catch(() => null);
  if (!validPaymentRules(body?.rules)) return reply({ error: "INVALID_RULES" }, 400);
  try {
    await verifyPaymentTestDatabase();
    await prisma.ksaPaymentPolicyConfig.upsert({
      where: { id: "default" },
      create: { id: "default", rules: body.rules, updatedById: session.user.id },
      update: { rules: body.rules, updatedById: session.user.id },
    });
    return reply({ saved: true });
  } catch { return reply({ error: "POLICY_UNAVAILABLE" }, 503); }
}
