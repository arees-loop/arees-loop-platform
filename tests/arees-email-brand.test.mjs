import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (/^\.{1,2}\/arees-email-brand$/.test(specifier)) {
      return nextResolve(specifier + ".ts", context);
    }
    return nextResolve(specifier, context);
  },
});

const { AREES_EMAIL_LOGO_URL, areesEmailFrom } = await import("../lib/arees-email-brand.ts");
const { sendVerificationEmail } = await import("../lib/email.ts");
const { sendCartAdminMail } = await import("../lib/cart-order-workflow.ts");
const { sendHotelInquiryNotification } = await import("../lib/hotel-email.ts");
const { sendTransportInquiryNotification } = await import("../lib/transport-email.ts");
const { sendEmail } = await import("../lib/notifications/email.ts");
hooks.deregister();

test("sender branding preserves the given mailbox", () => {
  assert.equal(areesEmailFrom("Old brand <owner@example.test>"), "أريس للسفر والسياحة <owner@example.test>");
  assert.equal(areesEmailFrom("owner@example.test"), "أريس للسفر والسياحة <owner@example.test>");
});

test("verification and request mail carry the new identity without rerouting", async (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(new URL(url).origin, "https://api.resend.com");
    calls.push(JSON.parse(options.body));
    return Response.json({ id: "fixture" });
  });
  process.env.RESEND_API_KEY = "re_fixture";
  process.env.EMAIL_FROM = "Old brand <orders@example.test>";
  process.env.RESEND_FROM_EMAIL = "Old brand <shared@example.test>";
  process.env.AREES_ADMIN_EMAILS = "admin@example.test";

  await sendVerificationEmail({ to: "customer@example.test", code: "904815", expiresAt: new Date("2026-12-19T10:30:00Z") });
  await sendCartAdminMail({ reference: "C-TEST", name: "Fixture", amountSar: 1, title: "Fixture", type: "RECEIPT" });
  await sendHotelInquiryNotification({ reference: "H-TEST", customerName: "Fixture", customerEmail: null, countryCode: "966", phone: "000", destination: "Fixture", hotelName: null, checkInDate: "2027-01-01", checkOutDate: "2027-01-02", rooms: 1, adults: 1, children: 0, notes: null });
  await sendTransportInquiryNotification({ reference: "T-TEST", kind: "FERRY", customerName: "Fixture", customerEmail: null, countryCode: "966", phone: "000", whatsappCountryCode: null, whatsappPhone: null, origin: "Fixture", destination: "Fixture", travelDate: new Date("2027-01-01"), adults: 1, children: 0, infants: 0, notes: null });
  assert.ok((await sendEmail({ to: "partner@example.test", subject: "إشعار من أريس", html: "<p>Fixture</p>", replyTo: "reply@example.test" })).sent);

  assert.equal(calls.length, 5);
  assert.match(calls[0].html, /904815/);
  assert.deepEqual(calls.map(({ to }) => to[0]), ["customer@example.test", "admin@example.test", "admin@example.test", "admin@example.test", "partner@example.test"]);
  for (const [index, message] of calls.entries()) {
    assert.ok(message.html.includes(AREES_EMAIL_LOGO_URL));
    assert.ok(message.html.includes("أريس للسفر والسياحة"));
    assert.doesNotMatch(message.subject + message.html, /arees loop/i);
    assert.equal(message.from, "أريس للسفر والسياحة <" + (index === 4 ? "shared" : "orders") + "@example.test>");
  }
  assert.equal(calls[4].reply_to, "reply@example.test");
});
