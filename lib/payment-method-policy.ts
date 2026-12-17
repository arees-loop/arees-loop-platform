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

/** Default commercial policy, editable by a super administrator in the test environment. */
export function defaultPaymentRules(): PaymentRule[] {
  return (["tamara", "tabby"] as const).map(method => ({
    id: "default-" + method, method, action: "show", enabled: true,
    minTotalSar: 6000, minTotalExclusive: true,
  }));
}

export function validPaymentRules(value: unknown): value is PaymentRule[] {
  if (!Array.isArray(value) || value.length > 200) return false;
  const methods: PaymentMethodId[] = ["mada","visa","mastercard","apple_pay","stc_pay","bank_transfer","neoleap","tabby","tamara","madafooat","mispay","emkan"];
  const ids = new Set<string>();
  const money = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 1000000 && Math.abs(n * 100 - Math.round(n * 100)) < 0.00001;
  const list = (v: unknown) => v === undefined || (Array.isArray(v) && v.length <= 100 && v.every(x => typeof x === "string" && x.length > 0 && x.length <= 120));
  return value.every(r => {
    if (!r || typeof r !== "object" || typeof r.id !== "string" || !r.id || r.id.length > 120 || ids.has(r.id)) return false;
    ids.add(r.id);
    return methods.includes(r.method) && ["show","hide"].includes(r.action) && typeof r.enabled === "boolean" &&
      list(r.serviceCodes) && list(r.productIds) &&
      (r.minTotalSar === undefined || money(r.minTotalSar)) && (r.maxTotalSar === undefined || money(r.maxTotalSar)) &&
      (r.minTotalExclusive === undefined || typeof r.minTotalExclusive === "boolean") &&
      !(r.minTotalSar !== undefined && r.maxTotalSar !== undefined && (r.minTotalSar > r.maxTotalSar || (r.minTotalExclusive && r.minTotalSar === r.maxTotalSar))) &&
      (r.startDate === undefined || (typeof r.startDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.startDate))) &&
      (r.endDate === undefined || (typeof r.endDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.endDate))) &&
      !(r.startDate && r.endDate && r.startDate > r.endDate);
  });
}

/** Normalize stored service categories for policy comparisons. */
export function paymentServiceCodes(category: string, subCategory?: string | null): string[] {
  const aliases: Record<string, string> = {
    flight: "flights", flights: "flights", hotel: "hotels", hotels: "hotels",
    ferry: "ferries", ferries: "ferries", visa: "visas", visas: "visas",
    global_tour: "global_tours", global_tours: "global_tours",
    local_tour: "local_tours", local_tours: "local_tours",
  };
  const codes = [category, subCategory].filter((v): v is string => typeof v === "string" && !!v)
    .map(v => v.trim().toLowerCase().replace(/[ -]+/g, "_")).filter(Boolean);
  return [...new Set(codes.map(code => aliases[code] ?? code))];
}
