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
  maxTotalSar?: number;
};
export type PaymentContext = { totalSar: number; serviceCodes: string[]; productIds: string[] };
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
  const matches = rules.filter(rule => rule.enabled && rule.method === method &&
    (!rule.serviceCodes?.length || rule.serviceCodes.some(code => context.serviceCodes.includes(code))) &&
    (!rule.productIds?.length || rule.productIds.some(id => context.productIds.includes(id))) &&
    (rule.minTotalSar === undefined || context.totalSar >= rule.minTotalSar) &&
    (rule.maxTotalSar === undefined || context.totalSar <= rule.maxTotalSar));
  if (matches.some(rule => rule.action === "hide")) return { visible: false, reason: "blocked_by_rule" };
  if (matches.some(rule => rule.action === "show")) return { visible: true, reason: "allowed_by_rule" };
  return { visible: true, reason: "provider_available" };
}
