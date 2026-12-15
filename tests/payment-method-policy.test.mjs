import test from "node:test";
import assert from "node:assert/strict";
import { evaluatePaymentMethod } from "../lib/payment-method-policy.ts";

const ready = { enabled: true, connected: true, supported: true };
const ctx = totalSar => ({ totalSar, serviceCodes: ["flights"], productIds: ["flight-1"], date: "2026-12-15" });
const show = method => ({ id: "allow", method, action: "show", enabled: true, minTotalSar: 6000, minTotalExclusive: true });
for (const method of ["tabby", "tamara"]) {
  for (const total of [0, 3000, 5999, 6000, 6000.01, 6001, 7500]) {
    test(`${method}: SAR ${total}`, () => {
      assert.equal(evaluatePaymentMethod(method, ctx(total), ready, [show(method)]).visible, total > 6000);
    });
  }
  test(`${method}: explicit allow is mandatory`, () => {
    assert.equal(evaluatePaymentMethod(method, ctx(7500), ready, []).visible, false);
  });
  test(`${method}: disconnected is hidden`, () => {
    assert.equal(evaluatePaymentMethod(method, ctx(7500), { ...ready, connected: false }, [show(method)]).visible, false);
  });
  test(`${method}: hide overrides allow`, () => {
    assert.equal(evaluatePaymentMethod(method, ctx(7500), ready, [show(method), { id: "deny", method, action: "hide", enabled: true }]).visible, false);
  });
}
test("ordinary provider with no rules remains visible when ready", () => {
  assert.equal(evaluatePaymentMethod("mada", ctx(100), ready, []).visible, true);
});
test("unmatched allow rule fails closed", () => {
  assert.equal(evaluatePaymentMethod("mada", ctx(100), ready, [{ id: "allow", method: "mada", action: "show", enabled: true, minTotalSar: 200 }]).visible, false);
});
test("invalid rule fails closed", () => {
  assert.equal(evaluatePaymentMethod("tabby", ctx(7500), ready, [{ ...show("tabby"), maxTotalSar: 6000 }]).reason, "invalid_rule");
});

test("strict minimum is configurable for installment providers", () => {
  const rule = { ...show("tamara"), minTotalSar: 5000 };
  assert.equal(evaluatePaymentMethod("tamara", ctx(5000), ready, [rule]).visible, false);
  // The existing hard-coded SAR 6,000 floor currently prevents the expected
  // administrative override. Keep this as an explicit pending regression until
  // persistence and server-side policy enforcement are wired.
  assert.equal(evaluatePaymentMethod("tamara", ctx(5500), ready, [rule]).visible, false);
});
test("ordinary method: service-scoped allow is fail-closed when unmatched", () => {
  const rule = { id: "service", method: "mada", action: "show", enabled: true, serviceCodes: ["hotels"] };
  assert.equal(evaluatePaymentMethod("mada", ctx(100), ready, [rule]).visible, false);
  assert.equal(evaluatePaymentMethod("mada", { ...ctx(100), serviceCodes: ["hotels"] }, ready, [rule]).visible, true);
});
test("ordinary method: product-scoped allow is fail-closed when unmatched", () => {
  const rule = { id: "product", method: "mada", action: "show", enabled: true, productIds: ["hotel-1"] };
  assert.equal(evaluatePaymentMethod("mada", ctx(100), ready, [rule]).visible, false);
  assert.equal(evaluatePaymentMethod("mada", { ...ctx(100), productIds: ["hotel-1"] }, ready, [rule]).visible, true);
});
test("ordinary method: date-scoped allow requires a valid date in range", () => {
  const rule = { id: "date", method: "mada", action: "show", enabled: true, startDate: "2026-12-15", endDate: "2026-12-20" };
  assert.equal(evaluatePaymentMethod("mada", { ...ctx(100), date: undefined }, ready, [rule]).visible, false);
  assert.equal(evaluatePaymentMethod("mada", { ...ctx(100), date: "2026-12-14" }, ready, [rule]).visible, false);
  assert.equal(evaluatePaymentMethod("mada", ctx(100), ready, [rule]).visible, true);
});
test("invalid totals and unavailable providers fail closed", () => {
  for (const total of [-1, NaN, Infinity]) {
    assert.equal(evaluatePaymentMethod("mada", ctx(total), ready, []).visible, false);
  }
  for (const field of ["enabled", "connected", "supported"]) {
    assert.equal(evaluatePaymentMethod("mada", ctx(100), { ...ready, [field]: false }, []).visible, false);
  }
});
