import { readFileSync, writeFileSync } from "node:fs";
const original = globalThis.fetch;
const file = process.env.AREES_MOCK_STATE_FILE;
globalThis.fetch = async (input, options = {}) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (new URL(url).hostname.endsWith("tamara.co") && !url.startsWith("https://api-sandbox.tamara.co/")) throw Error("Live Tamara blocked in tests");
  if (!url.startsWith("https://api-sandbox.tamara.co/")) return original(input, options);
  const path = new URL(url).pathname;
  const json = value => new Response(JSON.stringify(value), { status: 200, headers: { "content-type": "application/json" } });
  if (path === "/pre-checkout/v1/eligibility") return json({ is_eligible: true });
  if (path === "/checkout") {
    const body = JSON.parse(options.body);
    const state = { order_id: "11111111-1111-4111-8111-111111111111", order_reference_id: body.order_reference_id, total_amount: body.total_amount, status: "new", authoriseCalls: 0 };
    writeFileSync(file, JSON.stringify(state));
    return json({ order_id: state.order_id, checkout_id: "test-checkout", checkout_url: "https://checkout.tamara.co/test" });
  }
  const state = JSON.parse(readFileSync(file, "utf8"));
  if (path.endsWith("/authorise")) {
    state.status = "authorised"; state.authoriseCalls++;
    writeFileSync(file, JSON.stringify(state));
    return json({ order_id: state.order_id, status: state.status });
  }
  if (path === "/orders/" + state.order_id) return json(state);
  return new Response("Unexpected mock request", { status: 500 });
};
