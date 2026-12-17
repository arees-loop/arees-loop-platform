import { isActivePaymentAdmin } from "@/lib/payments/payment-admin-authorization";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/session";
import { isPaymentSandbox } from "@/lib/payments/sandbox-environment";
import { tamaraCredentials, sandboxOrder } from "@/lib/payments/tamara-sandbox-service";
import { isTamaraOrderId, tamaraCheckoutUrl, tamaraRequest } from "@/lib/payments/tamara-sandbox";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

function callbackOrigin() {
  if (process.env.VERCEL_ENV === "preview") {
    const host = process.env.VERCEL_URL;
    if (!host || !/^[a-z0-9][a-z0-9-]*\.vercel\.app$/i.test(host)) throw Error("Invalid preview origin");
    return "https://" + host;
  }
  const origin = process.env.AREES_PAYMENT_SANDBOX_ORIGIN;
  if (!origin) throw Error("Sandbox callback origin missing");
  const url = new URL(origin);
  if (url.protocol !== "https:" || url.origin !== origin || url.username || url.password) throw Error("Invalid sandbox origin");
  return origin;
}
const date = (d: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Riyadh", day: "2-digit", month: "2-digit", year: "numeric" }).format(d).replaceAll("/", "-");

export async function POST(req: NextRequest) {
  if (!isPaymentSandbox()) return reply({ error: "SANDBOX_ONLY" }, 403);
  const session = await getCurrentSession();
  if (!session || !isActivePaymentAdmin(session.user)) return reply({ error: "FORBIDDEN" }, 403);
  // Only synthetic test accounts may send checkout data to the external sandbox.
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user || !/@example\.test$/i.test(user.email) || !user.firstName || !user.lastName || !user.phone || !/^(?:\+?966|0)?501234567$/.test(user.phone)) return reply({ error: "SYNTHETIC_ACCOUNT_REQUIRED" }, 409);
  const body = await req.json().catch(() => null);
  const reference = typeof body?.reference === "string" ? body.reference : "";
  try {
    const credentials = await tamaraCredentials();
    const order = await sandboxOrder(reference, user.id);
    if (!order.eligibility.visible) return reply({ error: "PAYMENT_RULE_BLOCKED" }, 409);
    const manual = await prisma.auditLog.findFirst({ where: { entityType: "CART_BANK_CHECKOUT", entityId: reference,
      action: { in: ["CART_BANK_RECEIPT_SUBMITTED", "CART_BANK_VERIFIED", "CART_BANK_REJECTED"] } }, select: { id: true } });
    if (manual) return reply({ error: "BANK_TRANSFER_ALREADY_STARTED" }, 409);
    const origin = callbackOrigin();
    const previous = await prisma.tamaraSandboxAttempt.findUnique({ where: { orderReference: reference } });
    if (previous) return previous.status === "REDIRECT_READY" && previous.checkoutUrl
      ? reply({ checkoutUrl: previous.checkoutUrl, reference })
      : reply({ error: "ATTEMPT_EXISTS", status: previous.status }, 409);
    const precheck = await tamaraRequest(credentials.apiToken, "/pre-checkout/v1/eligibility", "POST", {
      order: { total_amount: { amount: order.amountMinor / 100, currency: "SAR" } },
      customer: { phone_number: user.phone },
    });
    if (precheck.is_eligible !== true) return reply({ error: "PROVIDER_NOT_ELIGIBLE" }, 409);
    try {
      await prisma.tamaraSandboxAttempt.create({ data: { orderReference: reference, userId: user.id, amountMinor: order.amountMinor } });
    } catch { return reply({ error: "ATTEMPT_EXISTS" }, 409); }
    const money = (amount: number) => ({ amount, currency: "SAR" });
    const callback = origin + "/cart?tamara=return&reference=" + encodeURIComponent(reference);
    // The test fixture may supply the travel risk assessment required by Tamara.
    // It is accepted only from a synthetic super-admin in the isolated sandbox.
    const suppliedRisk = body?.riskAssessment;
    const risk = suppliedRisk && typeof suppliedRisk === "object" && !Array.isArray(suppliedRisk) ? suppliedRisk : {};
    const payload = {
      order_reference_id: reference, order_number: reference, description: "Arees sandbox travel order",
      country_code: "SA", locale: "ar_SA", platform: "web", is_mobile: false,
      total_amount: money(order.amountMinor / 100), shipping_amount: money(0), tax_amount: money(0),
      ...(order.discountMinor ? { discount: { name: "Cart discount", amount: money(order.discountMinor / 100) } } : {}),
      consumer: { first_name: user.firstName, last_name: user.lastName, phone_number: user.phone, email: user.email },
      items: order.rows.map(r => ({
        reference_id: String(r.serviceId), type: "Digital", name: String(r.title).slice(0, 255),
        sku: String(r.serviceId).slice(0, 128), quantity: Number(r.quantity),
        unit_price: money(Number(r.unitPriceSar)), total_amount: money(Math.round(Number(r.unitPriceSar) * 100) * Number(r.quantity) / 100),
      })),
      merchant_url: { success: callback, failure: callback, cancel: callback },
      risk_assessment: {
        is_premium_customer: false, account_creation_date: date(user.createdAt),
        total_order_count: 0, date_first_paid: null, date_last_paid: null,
        ...(typeof risk.risk_score === "number" && Number.isInteger(risk.risk_score) ? { risk_score: risk.risk_score } : {}),
        ...(risk.flights_itinerary && typeof risk.flights_itinerary === "object" ? { flights_itinerary: risk.flights_itinerary } : {}),
        ...(risk.hotels_itinerary && typeof risk.hotels_itinerary === "object" ? { hotels_itinerary: risk.hotels_itinerary } : {}),
      },
    };
    try {
      const result = await tamaraRequest(credentials.apiToken, "/checkout", "POST", payload);
      const checkoutUrl = tamaraCheckoutUrl(result.checkout_url);
      if (!isTamaraOrderId(result.order_id) || typeof result.checkout_id !== "string" || !checkoutUrl) throw Error("Invalid checkout response");
      await prisma.tamaraSandboxAttempt.update({ where: { orderReference: reference }, data: {
        providerOrderId: result.order_id, checkoutId: result.checkout_id, checkoutUrl, status: "REDIRECT_READY",
      } });
      return reply({ reference, checkoutUrl }, 201);
    } catch {
      await prisma.tamaraSandboxAttempt.updateMany({ where: { orderReference: reference, status: "INITIATING" }, data: { status: "UNKNOWN" } });
      return reply({ error: "CHECKOUT_UNCONFIRMED" }, 503);
    }
  } catch { return reply({ error: "SANDBOX_UNAVAILABLE" }, 503); }
}
