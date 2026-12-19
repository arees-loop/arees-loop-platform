import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const hook = registerHooks({
  resolve(s, c, next) {
    return next(s === "./arees-order-alert" ? s + ".ts" : s, c);
  },
});
const { sendTransportInquiryNotification } = await import("../lib/transport-email.ts");
const { sendCartAdminMail } = await import("../lib/cart-order-workflow.ts");
hook.deregister();

test("masked order notification preserves original routing and isolates failures", async (t) => {
  Object.assign(process.env, { RESEND_API_KEY: "re_fixture",
    EMAIL_FROM: "Arees <no-reply@areesloop.com>", AREES_ORDER_ALERT_EMAIL: "private@example.test",
    AREES_ADMIN_EMAILS: "admin@areesloop.com" });
  const calls = [];
  let failAt = 0;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(new URL(url).origin, "https://api.resend.com");
    calls.push({ headers: new Headers(options.headers), body: JSON.parse(options.body) });
    if (calls.length === failAt) throw new Error("Fixture failure");
    return Response.json({ id: "fixture" });
  });
  t.mock.method(console, "warn", () => {});
  const quote = { reference: "SEA-12345678", kind: "FERRY", customerName: "PRIVATE-NAME",
    customerEmail: "private-customer@example.test", countryCode: "966", phone: "098",
    whatsappCountryCode: null, whatsappPhone: null, origin: "Fixture", destination: "Fixture",
    travelDate: new Date("2027-01-01"), adults: 1, children: 0, infants: 0, notes: "PRIVATE-NOTE" };
  await sendTransportInquiryNotification(quote);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0].body.to, ["admin@areesloop.com"]);
  assert.match(calls[0].body.html, /PRIVATE-NAME/);
  assert.deepEqual(calls[1].body, { from: "Arees <no-reply@areesloop.com>", to: ["private@example.test"],
    subject: "[AREES-ORDER-NOTICE] FERRY SEA-12345678", text: "رقم الطلب: SEA-12345678\nنوع الطلب: باخرة" });
  assert.equal(calls[1].headers.get("Idempotency-Key"), "arees-order-notice/FERRY/SEA-12345678");
  failAt = 3;
  await assert.rejects(sendTransportInquiryNotification(quote));
  assert.equal(calls.length, 3);
  failAt = 5;
  await sendTransportInquiryNotification(quote);
  assert.equal(calls.length, 5);
  process.env.AREES_ADMIN_EMAILS = "other@example.test";
  await sendTransportInquiryNotification(quote);
  assert.equal(calls.length, 6);
  process.env.AREES_ADMIN_EMAILS = "admin@areesloop.com";
  await sendCartAdminMail({ reference: "CART-12345678-1234-1234-1234-123456789abc",
    name: "Fixture", title: "Fixture", amountSar: 1, type: "MESSAGE" });
  assert.equal(calls.length, 7);
});
