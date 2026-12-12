import test from "node:test";
import assert from "node:assert/strict";
import { evaluatePaymentMethod } from "../lib/payment-method-policy.ts";

const ctx = { totalSar: 500, serviceCodes: ["flights"], productIds: ["flight-1"], date: "2026-12-12" };
const ready = { enabled: true, connected: true, supported: true };
const rule = (overrides = {}) => ({ id: "r1", method: "tabby", action: "hide", enabled: true, ...overrides });

test("disconnected and disabled providers never display", () => {
  for (const field of ["enabled", "connected", "supported"]) {
    assert.equal(evaluatePaymentMethod("tabby", ctx, { ...ready, [field]: false }, [rule({action:"show"})]).visible, false);
  }
});
test("service and product restrictions target matching orders", () => {
  assert.equal(evaluatePaymentMethod("tabby", ctx, ready, [rule({ serviceCodes:["flights"], productIds:["flight-1"] })]).visible, false);
  assert.equal(evaluatePaymentMethod("tabby", ctx, ready, [rule({ serviceCodes:["hotels"] })]).visible, true);
});
test("hide overrides show", () => {
  assert.equal(evaluatePaymentMethod("tabby", ctx, ready, [rule({action:"show"}), rule({id:"r2"})]).reason, "blocked_by_rule");
});
test("date and amount bounds are inclusive", () => {
  const restriction = rule({startDate:"2026-12-12",endDate:"2026-12-12",minTotalSar:500,maxTotalSar:500});
  assert.equal(evaluatePaymentMethod("tabby", ctx, ready, [restriction]).visible, false);
  assert.equal(evaluatePaymentMethod("tabby", {...ctx,date:"2026-12-13"}, ready, [restriction]).visible, true);
  assert.equal(evaluatePaymentMethod("tabby", {...ctx,date:undefined}, ready, [restriction]).reason, "missing_or_invalid_date");
});
test("invalid totals and malformed rules fail closed", () => {
  assert.equal(evaluatePaymentMethod("tabby", {...ctx,totalSar:NaN}, ready, []).visible, false);
  assert.equal(evaluatePaymentMethod("tabby", ctx, ready, [rule({minTotalSar:900,maxTotalSar:100})]).reason, "invalid_rule");
});
