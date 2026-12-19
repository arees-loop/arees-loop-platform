import test from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { isPaymentSandbox, paymentDatabaseUrl, hasPaymentEncryptionKey, paymentStorageConfiguration } from "../lib/payments/sandbox-environment.ts";
import { isActivePaymentAdmin } from "../lib/payments/payment-admin-authorization.ts";
import { defaultPaymentRules, validPaymentRules, evaluatePaymentMethod, paymentServiceCodes } from "../lib/payment-method-policy.ts";
import { verifyTamaraToken, matchesTamaraOrder, tamaraCheckoutUrl, tamaraRequest } from "../lib/payments/tamara-sandbox.ts";

const prod = "postgresql://u:p@db.example/platform";
const local = "postgresql://u:p@127.0.0.1:55439/payment_test";
test("preview refuses to fall back to the platform database", () => {
  const env = { VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "fix/payment-policy-strict-threshold-20261215", DATABASE_URL: prod };
  assert.equal(isPaymentSandbox(env), true);
  assert.throws(() => paymentDatabaseUrl(env));
  assert.throws(() => paymentDatabaseUrl({ ...env, AREES_PAYMENT_TEST_DATABASE_URL: prod, AREES_PAYMENT_TEST_DATABASE_ID: "test" }));
  assert.equal(paymentDatabaseUrl({ ...env, AREES_PAYMENT_TEST_DATABASE_URL: local, AREES_PAYMENT_TEST_DATABASE_ID: "test" }), local);
  assert.throws(() => paymentDatabaseUrl({ ...env, VERCEL_ENV: "production", AREES_PAYMENT_ENVIRONMENT: "sandbox", AREES_PAYMENT_TEST_DATABASE_URL: local, AREES_PAYMENT_TEST_DATABASE_ID: "test" }));
});
test("distinguishes Prisma Postgres tenants but rejects pooled aliases of the same tenant", () => {
  const env = { VERCEL_ENV: "preview", AREES_PAYMENT_ENVIRONMENT: "sandbox",
    DATABASE_URL: "postgres://tenant1:password@db.prisma.io/postgres", AREES_PAYMENT_TEST_DATABASE_ID: "test" };
  assert.equal(paymentDatabaseUrl({ ...env, AREES_PAYMENT_TEST_DATABASE_URL: "postgres://tenant2:password@db.prisma.io/postgres" }),
    "postgres://tenant2:password@db.prisma.io/postgres");
  assert.throws(() => paymentDatabaseUrl({ ...env, AREES_PAYMENT_TEST_DATABASE_URL: "postgres://tenant1:other@pooled.db.prisma.io/postgres" }));
});
test("requires a canonical 32-byte encryption key", () => {
  assert.equal(hasPaymentEncryptionKey({}), false);
  assert.equal(hasPaymentEncryptionKey({ AREES_PAYMENT_CREDENTIALS_KEY: randomBytes(32).toString("base64") }), true);
  assert.equal(hasPaymentEncryptionKey({ AREES_PAYMENT_CREDENTIALS_KEY: "bad" }), false);
});
test("reports missing isolated storage without disclosing credentials", () => {
  const env = { VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "fix/payment-policy-strict-threshold-20261215", DATABASE_URL: prod, AREES_PAYMENT_CREDENTIALS_KEY: randomBytes(32).toString("base64") };
  assert.equal(paymentStorageConfiguration({}), "SANDBOX_REQUIRED");
  assert.equal(paymentStorageConfiguration({ ...env, AREES_PAYMENT_CREDENTIALS_KEY: "bad" }), "ENCRYPTION_KEY_REQUIRED");
  assert.equal(paymentStorageConfiguration(env), "TEST_DATABASE_REQUIRED");
  assert.equal(paymentStorageConfiguration({ ...env, AREES_PAYMENT_TEST_DATABASE_URL: prod, AREES_PAYMENT_TEST_DATABASE_ID: "test" }), "TEST_DATABASE_REQUIRED");
  assert.equal(paymentStorageConfiguration({ ...env, AREES_PAYMENT_TEST_DATABASE_URL: local, AREES_PAYMENT_TEST_DATABASE_ID: "test" }), "CONFIGURED");
});
test("bootstrap refuses production and shared databases before connecting", () => {
  const run = env => spawnSync(process.execPath, ["scripts/bootstrap-payment-sandbox.mjs"], { env, encoding: "utf8" });
  assert.equal(run({}).status, 0);
  const env = { VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "fix/payment-policy-strict-threshold-20261215",
    AREES_PAYMENT_BOOTSTRAP: "initialize-empty-test-database", AREES_PAYMENT_TEST_DATABASE_ID: "arees-payment-test-00000000-0000-0000-0000-000000000000",
    AREES_PAYMENT_CREDENTIALS_KEY: randomBytes(32).toString("base64"), AREES_PAYMENT_TEST_ADMIN_PASSWORD: randomBytes(32).toString("base64url"),
    DATABASE_URL: prod, AREES_PAYMENT_TEST_DATABASE_URL: local };
  for (const overrides of [{ VERCEL_ENV: "production" }, { VERCEL_GIT_COMMIT_REF: "main" }, { AREES_PAYMENT_TEST_DATABASE_URL: prod }]) {
    const result = run({ ...env, ...overrides });
    assert.equal(result.status, 1);
    assert.ok(!result.stderr.includes(prod) && !result.stderr.includes(local));
  }
});
test("only active super admins can manage credentials", () => {
  for (const u of [null, { status: "ACTIVE", role: "ADMIN" }, { status: "SUSPENDED", role: "SUPER_ADMIN" }]) assert.equal(isActivePaymentAdmin(u), false);
  assert.equal(isActivePaymentAdmin({ status: "ACTIVE", role: "SUPER_ADMIN" }), true);
});
test("strict defaults and editable thresholds", () => {
  const rules = defaultPaymentRules();
  assert.equal(validPaymentRules(rules), true);
  const ready = { enabled: true, connected: true, supported: true };
  for (const method of ["tamara", "tabby"]) {
    for (const n of [5999, 6000, 6000.01, 7500]) {
      assert.equal(evaluatePaymentMethod(method, { totalSar: n, serviceCodes: [], productIds: [] }, ready, rules).visible, n > 6000);
    }
  }
  const changed = rules.map(r => ({ ...r, minTotalSar: 5000 }));
  assert.equal(evaluatePaymentMethod("tamara", { totalSar: 5500, serviceCodes: [], productIds: [] }, ready, changed).visible, true);
  assert.equal(validPaymentRules([{ ...rules[0], minTotalSar: -1 }]), false);
  assert.equal(validPaymentRules([rules[0], rules[0]]), false);
  assert.equal(validPaymentRules([{ ...rules[0], minTotalSar: 1.001 }]), false);
});
function jwt(secret, payload, alg = "HS256") {
  const h = Buffer.from(JSON.stringify({ alg })).toString("base64url");
  const p = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return [h, p, createHmac("sha256", secret).update(h + "." + p).digest("base64url")].join(".");
}
test("rejects invalid, expired, unsigned and algorithm-confused notifications", () => {
  const claims = { iss: "Tamara", exp: 2000 };
  const token = jwt("test-only", claims);
  assert.equal(verifyTamaraToken(token, "test-only", 1000000), true);
  assert.equal(verifyTamaraToken(token, "wrong", 1000000), false);
  assert.equal(verifyTamaraToken(token, "test-only", 2000000), false);
  assert.equal(verifyTamaraToken(jwt("test-only", claims, "none"), "test-only", 1000000), false);
  assert.equal(verifyTamaraToken(jwt("test-only", { ...claims, nbf: 1500 }), "test-only", 1000000), false);
});
test("verifies remote reference, order, amount and currency", () => {
  const order = { order_id: "id", order_reference_id: "ref", total_amount: { amount: 6000.01, currency: "SAR" } };
  const expected = { orderId: "id", reference: "ref", amountMinor: 600001 };
  assert.equal(matchesTamaraOrder(order, expected), true);
  for (const bad of [{ ...order, order_id: "other" }, { ...order, order_reference_id: "other" }, { ...order, total_amount: { amount: 6000, currency: "SAR" } }, { ...order, total_amount: { amount: 6000.01, currency: "USD" } }]) {
    assert.equal(matchesTamaraOrder(bad, expected), false);
  }
});
test("sandbox client cannot address production or follow arbitrary redirects", async () => {
  let calls = 0;
  const mock = async (url, options) => {
    calls++;
    assert.equal(url, "https://api-sandbox.tamara.co/checkout");
    assert.equal(options.redirect, "error");
    return new Response(JSON.stringify({ status: "new" }), { status: 200 });
  };
  assert.deepEqual(await tamaraRequest("fake", "/checkout", "POST", {}, mock), { status: "new" });
  await assert.rejects(() => tamaraRequest("fake", "https://api.tamara.co/checkout", "POST", {}, mock));
  assert.equal(calls, 1);
  assert.equal(tamaraCheckoutUrl("https://tamara.co.evil.test/x"), null);
  assert.equal(tamaraCheckoutUrl("http://checkout.tamara.co/x"), null);
  assert.ok(tamaraCheckoutUrl("https://checkout.tamara.co/x"));
});

test("service category aliases match stored policy codes", () => {
  assert.deepEqual(paymentServiceCodes("HOTEL"), ["hotels"]);
  assert.deepEqual(paymentServiceCodes("FLIGHT", "International"), ["flights", "international"]);
  assert.deepEqual(paymentServiceCodes("FERRY", "ferries"), ["ferries"]);
});
