import { createHmac, timingSafeEqual } from "node:crypto";

export const TAMARA_SANDBOX = "https://api-sandbox.tamara.co";
export const isTamaraOrderId = (v: unknown): v is string => typeof v === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

export function verifyTamaraToken(token: string, secret: string, now = Date.now()): boolean {
  try {
    if (!secret || token.length > 8192) return false;
    const parts = token.split(".");
    if (parts.length !== 3 || parts.some(p => !/^[A-Za-z0-9_-]+$/.test(p))) return false;
    const header = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    if (header.alg !== "HS256" || payload.iss !== "Tamara" || typeof payload.exp !== "number" ||
        !Number.isFinite(payload.exp) || payload.exp <= now / 1000 ||
        (payload.nbf !== undefined && (typeof payload.nbf !== "number" || payload.nbf > now / 1000))) return false;
    const expected = createHmac("sha256", secret).update(parts[0] + "." + parts[1]).digest();
    const actual = Buffer.from(parts[2], "base64url");
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch { return false; }
}

export function tamaraCheckoutUrl(value: unknown): string | null {
  try {
    if (typeof value !== "string") return null;
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password &&
      (url.hostname === "tamara.co" || url.hostname.endsWith(".tamara.co")) ? url.href : null;
  } catch { return null; }
}

export function matchesTamaraOrder(data: Record<string, unknown>, expected: { reference: string; orderId: string; amountMinor: number }): boolean {
  const amount = data.total_amount as { amount?: unknown; currency?: unknown } | null;
  return data.order_id === expected.orderId && data.order_reference_id === expected.reference &&
    !!amount && amount.currency === "SAR" && typeof amount.amount === "number" &&
    Number.isSafeInteger(expected.amountMinor) && Math.abs(amount.amount * 100 - expected.amountMinor) < 0.00001;
}

export async function tamaraRequest(token: string, path: string, method: "GET" | "POST", body?: unknown, fetcher: typeof fetch = fetch): Promise<Record<string, unknown>> {
  if (!token || !/^\/(?:checkout|pre-checkout\/v1\/eligibility|orders\/[0-9a-f-]{36}(?:\/authorise)?)$/i.test(path)) throw Error("Invalid sandbox request");
  const response = await fetcher(TAMARA_SANDBOX + path, {
    method, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(12000),
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) throw Error("Tamara sandbox request failed");
  const data: unknown = await response.json();
  if (!data || typeof data !== "object" || Array.isArray(data)) throw Error("Invalid Tamara response");
  return data as Record<string, unknown>;
}
