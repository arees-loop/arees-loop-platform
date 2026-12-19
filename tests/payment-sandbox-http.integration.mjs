// Run only against a fresh, explicitly marked local test database and a local Next build.
import { Client } from "pg";
import { readFile, writeFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { randomBytes, randomUUID, createHash, createHmac } from "node:crypto";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { verifyPaymentTestDatabase } from "../lib/payments/sandbox-environment.ts";

const url = process.env.AREES_PAYMENT_TEST_DATABASE_URL;
const marker = process.env.AREES_PAYMENT_TEST_DATABASE_ID;
if (!url || !marker?.startsWith("local-test-") || !["localhost", "127.0.0.1"].includes(new URL(url).hostname)) {
  throw Error("A fresh local database and local-test- marker are required");
}
const env = { ...process.env, AREES_PAYMENT_ENVIRONMENT: "sandbox" };
delete env.DATABASE_URL;
delete env.VERCEL_ENV;
delete env.VERCEL_GIT_COMMIT_REF;
await verifyPaymentTestDatabase(env);
const client = new Client({ connectionString: url });
const dir = await mkdtemp(join(tmpdir(), "arees-payment-http-"));
const stateFile = join(dir, "tamara.json");
let child, logs = "";
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
try {
  await client.connect();
  for (const table of ["User", "KsaPaymentProviderConfig", "KsaPaymentPolicyConfig", "TamaraSandboxAttempt"]) {
    const result = await client.query('SELECT count(*)::int AS n FROM "' + table + '"');
    if (result.rows[0].n !== 0) throw Error("Test requires an empty local database");
  }
  const adminId = randomUUID(), customerId = randomUUID(), partnerId = randomUUID(), serviceId = randomUUID();
  const adminToken = randomBytes(24).toString("hex"), customerToken = randomBytes(24).toString("hex");
  const hash = s => createHash("sha256").update(s).digest("hex");
  await client.query('INSERT INTO "User" ("id","email","phone","passwordHash","firstName","lastName","role","status","updatedAt") VALUES ($1,$2,$3,$4,$5,$6,$7,$8,now())',
    [adminId,"admin@example.test","966501234567","unused","Test","Admin","SUPER_ADMIN","ACTIVE"]);
  await client.query('INSERT INTO "User" ("id","email","passwordHash","role","status","updatedAt") VALUES ($1,$2,$3,$4,$5,now())',
    [customerId,"customer@example.test","unused","CUSTOMER","ACTIVE"]);
  for (const [id, token] of [[adminId,adminToken],[customerId,customerToken]]) {
    await client.query('INSERT INTO "Session" ("id","userId","tokenHash","expiresAt") VALUES ($1,$2,$3,now()+interval \'1 hour\')', [randomUUID(),id,hash(token)]);
  }
  await client.query('INSERT INTO "Partner" ("id","legalNameAr","updatedAt") VALUES ($1,$2,now())',[partnerId,"اختبار"]);
  await client.query('INSERT INTO "Service" ("id","partnerId","nameAr","category","basePrice","finalPrice","status","updatedAt") VALUES ($1,$2,$3,$4,7500,7500,\'PUBLISHED\',now())',
    [serviceId,partnerId,"خدمة اختبار","flights"]);
  const refs = [];
  for (const amount of [5999,6000,6000.01,7500]) {
    const reference = "CART-" + randomUUID(); refs.push(reference);
    const data = { amountSar: amount, discount: 0, rows: [{ itemType: "SERVICE", serviceId, title: "خدمة اختبار", quantity: 1, unitPriceSar: amount }] };
    await client.query('INSERT INTO "AuditLog" ("id","userId","entityType","entityId","action","afterData") VALUES ($1,$2,$3,$4,$5,$6)',
      [randomUUID(),adminId,"CART_BANK_CHECKOUT",reference,"CART_BANK_CREATED",JSON.stringify(data)]);
  }
  const childEnv = { ...env, AREES_PAYMENT_CREDENTIALS_KEY: randomBytes(32).toString("base64"),
    AREES_PAYMENT_SANDBOX_ORIGIN: "https://sandbox.example.test", AREES_MOCK_STATE_FILE: stateFile,
    NEXT_TELEMETRY_DISABLED: "1", NODE_OPTIONS: "--import=" + pathToFileURL(resolve("tests/fixtures/tamara-sandbox-mock.mjs")).href };
  const port = process.env.AREES_TEST_HTTP_PORT || "55441";
  child = spawn("./node_modules/.bin/next", ["start","-H","127.0.0.1","-p",port], { env: childEnv, stdio: ["ignore","pipe","pipe"] });
  child.stdout.on("data", v => { logs += v; }); child.stderr.on("data", v => { logs += v; });
  const base = "http://127.0.0.1:" + port;
  let up = false;
  for (let i = 0; i < 60; i++) {
    if (child.exitCode !== null) break;
    if (/Ready in/i.test(logs)) { up = true; break; }
    await pause(500);
  }
  if (!up) throw Error("Local Next server did not start");
  async function request(path, method = "GET", body, token = adminToken, headers = {}) {
    const r = await fetch(base + path, { method, headers: {
      ...(token ? { cookie: "arees_loop_session=" + token } : {}),
      ...(body ? { "content-type": "application/json" } : {}), ...headers,
    }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const raw = await r.text();
    let parsed;
    try { parsed = JSON.parse(raw); }
    catch { throw Error(`Expected JSON from ${method} ${path.split("?")[0]} (HTTP ${r.status})`); }
    return [r.status, parsed];
  }
  const notification = "synthetic-notification-token";
  assert.equal((await request("/api/admin/ksa-payment-providers","GET",undefined,null))[0],403);
  assert.equal((await request("/api/admin/ksa-payment-providers","GET",undefined,customerToken))[0],403);
  const fakeCredentials = {provider:"tamara",credentials:{apiToken:"synthetic-api-token",notificationToken:notification},enabled:false,createOnly:true};
  assert.equal((await request("/api/admin/ksa-payment-providers","PUT",fakeCredentials))[0],200);
  assert.equal((await request("/api/admin/ksa-payment-providers","PUT",fakeCredentials))[0],409);
  const config = await request("/api/admin/ksa-payment-providers");
  assert.equal(config[0],200);
  assert.ok(!JSON.stringify(config).includes("synthetic-api-token") && !JSON.stringify(config).includes(notification));
  assert.equal((await request("/api/admin/ksa-payment-providers/test","POST"))[1].connected,true);
  const cart = { items: [{ serviceId, quantity: 1 }], couponCode: "", total: 999999 };
  for (const amount of [5999, 6000, 6000.01, 7500]) {
    await client.query('UPDATE "Service" SET "finalPrice"=$1 WHERE "id"=$2', [amount, serviceId]);
    const info = await request("/api/payments/installments", "POST", cart);
    assert.equal(info[0], 200);
    assert.equal(info[1].tamara, amount > 6000);
    assert.equal(info[1].tabby, amount > 6000);
  }
  const rules = (await request("/api/admin/payment-policy"))[1].rules;
  const changed = rules.map(r => r.method === "tamara" ? { ...r, minTotalSar: 5000 } : r);
  assert.equal((await request("/api/admin/payment-policy", "PUT", { rules: changed }, customerToken))[0], 403);
  assert.equal((await request("/api/admin/payment-policy", "PUT", { rules: changed }))[0], 200);
  await client.query('UPDATE "Service" SET "finalPrice"=5500 WHERE "id"=$1', [serviceId]);
  const adjusted = (await request("/api/payments/installments", "POST", cart))[1];
  assert.equal(adjusted.tamara, true); assert.equal(adjusted.tabby, false);
  assert.equal((await request("/api/admin/payment-policy", "PUT", { rules }))[0], 200);
  await client.query('UPDATE "Service" SET "finalPrice"=7500 WHERE "id"=$1', [serviceId]);
  for (let i = 0; i < refs.length; i++) {
    const result = await request("/api/payments/installments?reference=" + refs[i]);
    assert.equal(result[1].tamaraSandboxTestAvailable, i >= 2);
    if (i < 2) assert.equal((await request("/api/payments/tamara/session","POST",{reference:refs[i],amountSar:99999}))[0],409);
  }
  const start = await request("/api/payments/tamara/session","POST",{reference:refs[3],amountSar:1});
  assert.equal(start[0],201);
  assert.equal((await request("/api/payments/tamara/session","POST",{reference:refs[3]}))[1].checkoutUrl,start[1].checkoutUrl);
  const state = JSON.parse(await readFile(stateFile,"utf8"));
  assert.equal(state.total_amount.amount,7500);
  state.status = "approved"; await writeFile(stateFile,JSON.stringify(state));
  const enc = v => Buffer.from(JSON.stringify(v)).toString("base64url");
  const unsigned = enc({alg:"HS256"}) + "." + enc({iss:"Tamara",exp:Math.floor(Date.now()/1000)+300});
  const jwt = unsigned + "." + createHmac("sha256",notification).update(unsigned).digest("base64url");
  const event = {order_id:state.order_id,order_reference_id:refs[3],event_type:"order_approved"};
  assert.equal((await request("/api/payments/tamara/webhook","POST",event,null,{authorization:"Bearer invalid"}))[0],401);
  for (let i = 0; i < 2; i++) assert.equal((await request("/api/payments/tamara/webhook","POST",event,null,{authorization:"Bearer " + jwt}))[0],200);
  const authorized = JSON.parse(await readFile(stateFile,"utf8"));
  assert.equal(authorized.authoriseCalls,1);
  assert.equal((await request("/api/payments/tamara/status","POST",{reference:refs[3]}))[1].status,"AUTHORISED");
  authorized.status = "fully_refunded"; await writeFile(stateFile,JSON.stringify(authorized));
  assert.equal((await request("/api/payments/tamara/webhook","POST",event,null,{authorization:"Bearer " + jwt}))[0],200);
  assert.equal((await request("/api/payments/tamara/status","POST",{reference:refs[3]}))[1].status,"REFUNDED");
  console.log("PASS isolated HTTP authorization, encrypted save, policy boundaries, mock checkout, signature, idempotency and refund");
} finally {
  if (child) child.kill("SIGTERM");
  await client.end().catch(() => {});
  await rm(dir, { recursive: true, force: true });
}
