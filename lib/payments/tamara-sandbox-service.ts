import { prisma } from "@/lib/prisma";
import { decryptPaymentSecret } from "@/lib/payments/provider-secrets";
import { isPaymentSandbox, verifyPaymentTestDatabase } from "@/lib/payments/sandbox-environment";
import { readPaymentRules } from "@/lib/payments/stored-policy";
import { evaluatePaymentMethod, paymentServiceCodes } from "@/lib/payment-method-policy";
import { isTamaraOrderId, matchesTamaraOrder, tamaraRequest } from "@/lib/payments/tamara-sandbox";

const record = (v: unknown): Record<string, unknown> => v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {};
export async function tamaraCredentials() {
  if (!isPaymentSandbox()) throw Error("Sandbox unavailable");
  await verifyPaymentTestDatabase();
  const config = await prisma.ksaPaymentProviderConfig.findUnique({ where: { provider: "tamara" } });
  if (!config || config.enabled) throw Error("Sandbox credentials unavailable");
  const values = record(config.encryptedCredentials);
  if (typeof values.apiToken !== "string" || typeof values.notificationToken !== "string") throw Error("Incomplete credentials");
  return { apiToken: decryptPaymentSecret(values.apiToken), notificationToken: decryptPaymentSecret(values.notificationToken) };
}

export async function sandboxOrder(reference: string, userId: string) {
  if (!/^CART-[0-9a-f-]{36}$/i.test(reference)) throw Error("Invalid reference");
  const row = await prisma.auditLog.findFirst({
    where: { entityType: "CART_BANK_CHECKOUT", entityId: reference, action: "CART_BANK_CREATED", userId },
    select: { afterData: true },
  });
  if (!row) throw Error("Order not found");
  const data = record(row.afterData);
  const amount = Number(data.amountSar);
  const amountMinor = Math.round(amount * 100);
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0 || Math.abs(amount * 100 - amountMinor) > 0.00001 || !Array.isArray(data.rows)) throw Error("Invalid order amount");
  const rows = data.rows.map(record);
  if (!rows.length || rows.some(r => !["SERVICE", "DRIVING_LICENSE"].includes(String(r.itemType)) || typeof r.serviceId !== "string" || typeof r.title !== "string" ||
    typeof r.quantity !== "number" || !Number.isInteger(r.quantity) || r.quantity < 1 || typeof r.unitPriceSar !== "number")) throw Error("Invalid order lines");
  const grossMinor = rows.reduce((n, r) => n + Math.round(Number(r.unitPriceSar) * 100) * Number(r.quantity), 0);
  const discountMinor = Math.round(Number(data.discount || 0) * 100);
  if (!Number.isSafeInteger(grossMinor) || discountMinor < 0 || grossMinor - discountMinor !== amountMinor) throw Error("Order totals do not match");
  const services = await prisma.service.findMany({ where: { id: { in: rows.map(r => String(r.serviceId)) } }, select: { id: true, category: true, subCategory: true } });
  if (services.length !== rows.filter(r => r.itemType === "SERVICE").length) throw Error("Order services unavailable");
  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const rules = await readPaymentRules();
  const context = { totalSar: amountMinor / 100, serviceCodes: services.flatMap(s => paymentServiceCodes(s.category, s.subCategory)), productIds: rows.map(r => String(r.serviceId)), date };
  const eligibility = evaluatePaymentMethod("tamara", context, { enabled: true, connected: true, supported: true }, rules);
  return { reference, amountMinor, rows, discountMinor, eligibility };
}

/** Re-read the provider record because Tamara's JWT may only sign token claims. */
export async function reconcileTamara(orderId: string, token: string, expectedReference?: string) {
  if (!isTamaraOrderId(orderId)) throw Error("Invalid order");
  const attempt = await prisma.tamaraSandboxAttempt.findUnique({ where: { providerOrderId: orderId } });
  if (!attempt || (expectedReference !== undefined && attempt.orderReference !== expectedReference)) throw Error("Unknown sandbox order");
  const remote = await tamaraRequest(token, "/orders/" + orderId, "GET");
  if (!matchesTamaraOrder(remote, { reference: attempt.orderReference, orderId, amountMinor: attempt.amountMinor })) throw Error("Order verification failed");
  let status = String(remote.status || "").toLowerCase();
  if (status === "approved") {
    // Only one worker may request authorisation. An uncertain response is reconciled by a later read.
    const claim = await prisma.tamaraSandboxAttempt.updateMany({
      where: { id: attempt.id, status: { in: ["REDIRECT_READY", "PENDING"] } }, data: { status: "AUTHORISING" },
    });
    if (claim.count === 1) {
      await tamaraRequest(token, "/orders/" + orderId + "/authorise", "POST");
      const updated = await tamaraRequest(token, "/orders/" + orderId, "GET");
      if (!matchesTamaraOrder(updated, { reference: attempt.orderReference, orderId, amountMinor: attempt.amountMinor })) throw Error("Order verification failed");
      status = String(updated.status || "").toLowerCase();
    }
  }
  const mapped: Record<string, string> = {
    new: "PENDING", approved: "AUTHORISING", authorised: "AUTHORISED", authorized: "AUTHORISED",
    fully_captured: "CAPTURED", partially_captured: "PARTIALLY_CAPTURED",
    canceled: "CANCELED", cancelled: "CANCELED", declined: "DECLINED", expired: "EXPIRED",
    fully_refunded: "REFUNDED", partially_refunded: "PARTIALLY_REFUNDED",
  };
  const next = mapped[status];
  if (!next) throw Error("Unknown provider status");
  // Never downgrade a completed state on a delayed notification.
  const allowed: Record<string, string[]> = {
    PENDING: ["REDIRECT_READY", "PENDING"],
    AUTHORISING: ["AUTHORISING"],
    AUTHORISED: ["REDIRECT_READY", "PENDING", "AUTHORISING", "AUTHORISED"],
    CAPTURED: ["REDIRECT_READY", "PENDING", "AUTHORISING", "AUTHORISED", "PARTIALLY_CAPTURED", "CAPTURED"],
    PARTIALLY_CAPTURED: ["AUTHORISED", "PARTIALLY_CAPTURED"],
    CANCELED: ["REDIRECT_READY", "PENDING", "AUTHORISING", "AUTHORISED", "CANCELED"],
    DECLINED: ["REDIRECT_READY", "PENDING", "AUTHORISING", "DECLINED"],
    EXPIRED: ["REDIRECT_READY", "PENDING", "AUTHORISING", "EXPIRED"],
    REFUNDED: ["AUTHORISED", "CAPTURED", "PARTIALLY_CAPTURED", "PARTIALLY_REFUNDED", "REFUNDED"],
    PARTIALLY_REFUNDED: ["CAPTURED", "PARTIALLY_CAPTURED", "PARTIALLY_REFUNDED"],
  };
  await prisma.tamaraSandboxAttempt.updateMany({ where: { id: attempt.id, status: { in: allowed[next] } }, data: { status: next } });
  return (await prisma.tamaraSandboxAttempt.findUniqueOrThrow({ where: { id: attempt.id }, select: { status: true } })).status;
}
