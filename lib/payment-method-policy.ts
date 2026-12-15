/**
 * Payment method visibility policy. Pure and fail-closed: this module never
 * authorizes or initiates a charge. Payment creation must re-evaluate policy
 * server-side against authoritative order totals and verified provider status.
 */
export type PaymentMethodId = "mada" | "visa" | "mastercard" | "apple_pay" | "stc_pay" | "bank_transfer" | "neoleap" | "tabby" | "tamara" | "madafooat" | "mispay" | "emkan";
export type PaymentRule = {
  id: string;
  method: PaymentMethodId;
  action: "hide" | "show";
  enabled: boolean;
  serviceCodes?: string[];
  productIds?: string[];
  minTotalSar?: number;
  /** When true, the minimum is strictly greater than, not inclusive. */
  minTotalExclusive?: boolean;
  maxTotalSar?: number;
  /** Inclusive ISO calendar dates, evaluated in the business timezone by caller. */
  startDate?: string;
  endDate?: string;
};
export type PaymentContext = { totalSar: number; serviceCodes: string[]; productIds: string[]; date?: string };
export type PaymentAvailability = { enabled: boolean; connected: boolean; supported: boolean };
export function evaluatePaymentMethod(
  method: PaymentMethodId,
  context: PaymentContext,
  availability: PaymentAvailability,
  rules: readonly PaymentRule[],
): { visible: boolean; reason: string } {
  if (!availability.enabled || !availability.connected || !availability.supported) {
    return { visible: false, reason: "provider_unavailable" };
  }
  if (!Number.isFinite(context.totalSar) || context.totalSar < 0) {
    return { visible: false, reason: "invalid_total" };
  }
  if (!Array.isArray(context.serviceCodes) || !Array.isArray(context.productIds)) {
    return { visible: false, reason: "invalid_context" };
  }
  if (rules.some(rule => rule.enabled && rule.method === method && (
    (rule.minTotalSar !== undefined && (!Number.isFinite(rule.minTotalSar) || rule.minTotalSar < 0)) ||
    (rule.maxTotalSar !== undefined && (!Number.isFinite(rule.maxTotalSar) || rule.maxTotalSar < 0)) ||
    (rule.minTotalSar !== undefined && rule.maxTotalSar !== undefined && (rule.minTotalSar > rule.maxTotalSar || (rule.minTotalExclusive === true && rule.minTotalSar === rule.maxTotalSar))) ||
    (rule.startDate !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(rule.startDate)) ||
    (rule.endDate !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(rule.endDate)) ||
    (rule.startDate !== undefined && rule.endDate !== undefined && rule.startDate > rule.endDate)
  ))) return { visible: false, reason: "invalid_rule" };
  if (rules.some(rule => rule.enabled && rule.method === method && (rule.startDate !== undefined || rule.endDate !== undefined)) &&
      (typeof context.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(context.date))) {
    return { visible: false, reason: "missing_or_invalid_date" };
  }
  // Commercial guardrail: installment methods are never eligible at or below SAR 6,000.
  // A rule cannot override this floor; provider readiness is checked above.
  if ((method === "tamara" || method === "tabby") && context.totalSar <= 6000) {
    return { visible: false, reason: "below_installment_threshold" };
  }
  const methodRules = rules.filter(rule => rule.enabled && rule.method === method);
  const matches = rules.filter(rule => rule.enabled && rule.method === method &&
    (!rule.serviceCodes?.length || rule.serviceCodes.some(code => context.serviceCodes.includes(code))) &&
    (!rule.productIds?.length || rule.productIds.some(id => context.productIds.includes(id))) &&
    (rule.minTotalSar === undefined || (rule.minTotalExclusive === true ? context.totalSar > rule.minTotalSar : context.totalSar >= rule.minTotalSar)) &&
    (rule.maxTotalSar === undefined || context.totalSar <= rule.maxTotalSar) &&
    (rule.startDate === undefined || (typeof context.date === "string" && context.date >= rule.startDate)) &&
    (rule.endDate === undefined || (typeof context.date === "string" && context.date <= rule.endDate)));
  if (matches.some(rule => rule.action === "hide")) return { visible: false, reason: "blocked_by_rule" };
  if (matches.some(rule => rule.action === "show")) return { visible: true, reason: "allowed_by_rule" };
  if (method === "tamara" || method === "tabby" || methodRules.some(rule => rule.action === "show")) {
    return { visible: false, reason: "no_matching_allow_rule" };
  }
  return { visible: true, reason: "provider_available" };
}
