import { prisma } from "@/lib/prisma";
import { calculateCartTotals } from "@/lib/cart-pricing";
import { readPaymentRules } from "@/lib/payments/stored-policy";
import { evaluatePaymentMethod, paymentServiceCodes } from "@/lib/payment-method-policy";
import { isActivePaymentAdmin } from "@/lib/payments/payment-admin-authorization";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/session";
import { isPaymentSandbox } from "@/lib/payments/sandbox-environment";
import { sandboxOrder, tamaraCredentials } from "@/lib/payments/tamara-sandbox-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
export async function GET(req: NextRequest) {
  const hidden = { tamaraSandboxTestAvailable: false };
  if (!isPaymentSandbox()) return reply(hidden);
  const session = await getCurrentSession();
  if (!session || !isActivePaymentAdmin(session.user) || !/@example\.test$/i.test(session.user.email)) return reply(hidden);
  try {
    const order = await sandboxOrder(req.nextUrl.searchParams.get("reference") || "", session.user.id);
    await tamaraCredentials();
    return reply({ tamaraSandboxTestAvailable: order.eligibility.visible });
  } catch { return reply(hidden); }
}

/** Informational eligibility is calculated from server-side prices. It never enables a provider. */
export async function POST(req: NextRequest) {
  if (!isPaymentSandbox()) return reply({ tamara: false, tabby: false });
  const session = await getCurrentSession();
  if (!session || session.user.status !== "ACTIVE") return reply({ tamara: false, tabby: false }, 401);
  try {
    const body = await req.json();
    const pricing = await calculateCartTotals(body.items, body.couponCode, session.user.id);
    const ids = pricing.rows.filter(r => r.itemType === "SERVICE").map(r => r.serviceId);
    const services = await prisma.service.findMany({ where: { id: { in: ids } }, select: { category: true, subCategory: true } });
    if (services.length !== ids.length) return reply({ tamara: false, tabby: false }, 409);
    const rules = await readPaymentRules();
    const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const context = { totalSar: pricing.amountSar, serviceCodes: services.flatMap(s => paymentServiceCodes(s.category, s.subCategory)), productIds: ids, date };
    const info = (method: "tamara" | "tabby") => evaluatePaymentMethod(method, context, { enabled: true, connected: true, supported: true }, rules).visible;
    return reply({ tamara: info("tamara"), tabby: info("tabby") });
  } catch { return reply({ tamara: false, tabby: false }, 503); }
}
