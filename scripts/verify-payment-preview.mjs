// Optional, one-time HTTP smoke test against the marked Preview database.
import { spawn } from 'node:child_process';
import { createDecipheriv, randomBytes } from 'node:crypto';
import { createServer } from 'node:net';
import { Client } from 'pg';
import { hasPaymentEncryptionKey, paymentDatabaseUrl, verifyPaymentTestDatabase, PAYMENT_TEST_BRANCH } from '../lib/payments/sandbox-environment.ts';

const requested = process.env.AREES_PAYMENT_HTTP_SMOKE;
let stage = 'configuration';
let child, client, cookie, adminId, attempted = false;
const credentials = { apiToken: 'sandbox-smoke-' + randomBytes(24).toString('hex'), notificationToken: 'sandbox-smoke-' + randomBytes(24).toString('hex') };
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

function decrypt(envelope) {
  const [version, iv, tag, data, extra] = envelope.split('.');
  if (version !== 'v1' || !iv || !tag || !data || extra) throw Error();
  const cipher = createDecipheriv('aes-256-gcm', Buffer.from(process.env.AREES_PAYMENT_CREDENTIALS_KEY, 'base64'), Buffer.from(iv, 'base64url'));
  cipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([cipher.update(Buffer.from(data, 'base64url')), cipher.final()]).toString('utf8');
}

async function freePort() {
  const server = createServer();
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

async function run() {
  if (!requested) return;
  if (requested !== 'run-once' || process.env.VERCEL_ENV !== 'preview' ||
      process.env.VERCEL_GIT_COMMIT_REF !== PAYMENT_TEST_BRANCH ||
      !/^arees-payment-test-[0-9a-f-]{36}$/i.test(process.env.AREES_PAYMENT_TEST_DATABASE_ID || '') ||
      !hasPaymentEncryptionKey() || !process.env.AREES_PAYMENT_TEST_ADMIN_PASSWORD) throw Error();
  const url = paymentDatabaseUrl();
  await verifyPaymentTestDatabase();
  client = new Client({ connectionString: url, connectionTimeoutMillis: 10000 });
  await client.connect();
  stage = 'existing configuration check';
  const existing = await client.query('SELECT 1 FROM "KsaPaymentProviderConfig" WHERE "provider"=$1', ['tamara']);
  if (existing.rowCount) throw Error();
  const admin = await client.query('SELECT "id" FROM "User" WHERE "email"=$1 AND "role"=\'SUPER_ADMIN\' AND "status"=\'ACTIVE\'', ['payment-sandbox-admin@example.test']);
  if (admin.rowCount !== 1) throw Error();
  adminId = admin.rows[0].id;
  const port = await freePort();
  const base = 'http://127.0.0.1:' + port;
  child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)], {
    env: { ...process.env, NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1' }, stdio: 'ignore',
  });
  let ready = false;
  stage = 'local HTTP startup';
  for (let i = 0; i < 90; i++) {
    if (child.exitCode !== null) break;
    try {
      const res = await fetch(base + '/api/admin/ksa-payment-providers');
      if (res.status === 403) { ready = true; break; }
    } catch {}
    await pause(500);
  }
  if (!ready) throw Error();
  const json = async (path, method = 'GET', body, authenticated = true) => {
    const response = await fetch(base + path, { method, headers: {
      ...(authenticated && cookie ? { cookie } : {}),
      ...(body ? { 'content-type': 'application/json' } : {}),
    }, ...(body ? { body: JSON.stringify(body) } : {}), redirect: 'manual' });
    return [response, await response.json()];
  };
  stage = 'administrator login';
  const [login, identity] = await json('/api/auth/login', 'POST', {
    identifier: 'payment-sandbox-admin@example.test', password: process.env.AREES_PAYMENT_TEST_ADMIN_PASSWORD, portal: 'admin',
  }, false);
  if (login.status !== 200 || identity.data?.user?.id !== adminId || identity.data?.user?.role !== 'SUPER_ADMIN') throw Error();
  cookie = login.headers.getSetCookie().map(x => x.split(';')[0]).find(x => x.startsWith('arees_loop_session='));
  if (!cookie) throw Error();
  stage = 'authorized storage readiness';
  const [status, config] = await json('/api/admin/ksa-payment-providers');
  if (status.status !== 200 || config.ready !== true) throw Error();
  stage = 'authenticated admin page';
  const page = await fetch(base + '/admin/settings/payment-methods', { headers: { cookie }, redirect: 'manual' });
  if (page.status !== 200 || !(await page.text()).includes('تمارا')) throw Error();
  stage = 'create-only encrypted save';
  attempted = true;
  const [save, saved] = await json('/api/admin/ksa-payment-providers', 'PUT', {
    provider: 'tamara', credentials, enabled: false, createOnly: true,
  });
  if (save.status !== 200 || saved.saved !== true || saved.enabled !== false) throw Error();
  const [duplicate] = await json('/api/admin/ksa-payment-providers', 'PUT', {
    provider: 'tamara', credentials, enabled: false, createOnly: true,
  });
  if (duplicate.status !== 409) throw Error();
  stage = 'redacted read and decryption';
  const [read, metadata] = await json('/api/admin/ksa-payment-providers');
  if (read.status !== 200 || Object.values(credentials).some(value => JSON.stringify(metadata).includes(value))) throw Error();
  const row = (await client.query('SELECT "encryptedCredentials","enabled","updatedById" FROM "KsaPaymentProviderConfig" WHERE "provider"=$1', ['tamara'])).rows[0];
  if (!row || row.enabled || row.updatedById !== adminId ||
      Object.entries(credentials).some(([key, value]) => decrypt(row.encryptedCredentials[key]) !== value)) throw Error();
}

try {
  await run();
  if (requested) console.log('Payment Preview HTTP login, admin page, encrypted save, duplicate protection and redaction verified.');
} catch {
  console.error('Payment Preview HTTP verification failed at ' + stage + '.');
  process.exitCode = 1;
} finally {
  // Remove only the exact synthetic record created by this run. Preserve any concurrent update.
  if (attempted && client && adminId) {
    try {
      const row = (await client.query('SELECT "encryptedCredentials","enabled","updatedById" FROM "KsaPaymentProviderConfig" WHERE "provider"=$1', ['tamara'])).rows[0];
      if (row && !row.enabled && row.updatedById === adminId &&
          Object.entries(credentials).every(([key, value]) => row.encryptedCredentials[key] && decrypt(row.encryptedCredentials[key]) === value)) {
        await client.query('DELETE FROM "KsaPaymentProviderConfig" WHERE "provider"=$1 AND "updatedById"=$2 AND "enabled"=false AND "encryptedCredentials"=$3::jsonb',
          ['tamara', adminId, JSON.stringify(row.encryptedCredentials)]);
      } else if (row) {
        console.error('Synthetic cleanup skipped because the configuration changed.');
        process.exitCode = 1;
      }
    } catch {
      console.error('Synthetic cleanup could not be verified.');
      process.exitCode = 1;
    }
  }
  if (cookie && child) await fetch('http://127.0.0.1:' + child.spawnargs[child.spawnargs.length - 1] + '/api/auth/logout', {
    method: 'POST', headers: { cookie },
  }).catch(() => {});
  if (child) child.kill('SIGTERM');
  if (client) await client.end().catch(() => {});
}
