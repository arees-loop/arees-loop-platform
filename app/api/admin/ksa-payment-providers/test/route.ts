import { isActivePaymentAdmin } from "@/lib/payments/payment-admin-authorization";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/session";
import { isPaymentSandbox } from "@/lib/payments/sandbox-environment";
import { tamaraCredentials } from "@/lib/payments/tamara-sandbox-service";
import { tamaraRequest } from "@/lib/payments/tamara-sandbox";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
export async function POST() {
  if (!isPaymentSandbox()) return reply({ error: "SANDBOX_ONLY" }, 403);
  const session = await getCurrentSession();
  if (!session || !isActivePaymentAdmin(session.user)) return reply({ error: "FORBIDDEN" }, 403);
  try {
    const credentials = await tamaraCredentials();
    // Tamara's published sandbox test number. This endpoint does not create an order.
    const response = await tamaraRequest(credentials.apiToken, "/pre-checkout/v1/eligibility", "POST", {
      order: { total_amount: { amount: 7500, currency: "SAR" } }, customer: { phone_number: "966501234567" },
    });
    if (typeof response.is_eligible !== "boolean") throw Error();
    return reply({ connected: true, eligible: response.is_eligible, notificationTokenVerified: false });
  } catch { return reply({ connected: false, error: "SANDBOX_CONNECTION_UNCONFIRMED" }, 503); }
}
