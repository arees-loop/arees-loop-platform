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
