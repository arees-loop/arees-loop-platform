import type { Resend } from "resend";

const alerts = {
  FLIGHT: ["طيران", /^AIR-\d{8}$/],
  FERRY: ["باخرة", /^SEA-\d{8}$/],
  VISA: ["تأشيرة", /^VIS-\d{8}$/],
  DRIVING_LICENSE: ["رخصة قيادة دولية", /^LIC-\d{8}$/],
  HOTEL: ["فندق", /^HOT-\d{8}$/],
  CART_RECEIPT: ["إثبات تحويل للسلة", /^CART-[0-9a-f-]{36}$/],
} as const;

type OrderAlertKind = keyof typeof alerts;

/** Secondary admin notice. Never changes the delivery outcome of the full order. */
export async function sendAreesOrderAlert(
  client: Resend,
  from: string,
  originalRecipients: string[],
  kind: OrderAlertKind,
  reference: string,
): Promise<void> {
  const to = process.env.AREES_ORDER_ALERT_EMAIL?.trim();
  if (!originalRecipients.some((address) => address.toLowerCase() === "admin@areesloop.com")) return;
  const mailbox = from.trim().match(/<([^<>]+)>$/)?.[1]?.trim() ?? from.trim();
  if (mailbox.toLowerCase() !== "no-reply@areesloop.com") return;
  if (!to || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(to)) return;
  const [label, validReference] = alerts[kind];
  if (!validReference.test(reference)) return;
  try {
    const result = await client.emails.send({
      from,
      to: [to],
      subject: `[AREES-ORDER-NOTICE] ${kind} ${reference}`,
      text: `رقم الطلب: ${reference}\nنوع الطلب: ${label}`,
    }, { idempotencyKey: `arees-order-notice/${kind}/${reference}` });
    if (result.error) console.warn("Arees order notice was not accepted");
  } catch {
    console.warn("Arees order notice could not be sent");
  }
}
