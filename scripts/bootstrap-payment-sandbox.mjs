// One-time initialization of a verified, empty Preview database only.
import { spawnSync } from 'node:child_process';
import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { compare, hash } from 'bcryptjs';
import { Client } from 'pg';

const branch = 'fix/payment-policy-strict-threshold-20261215';
const requested = process.env.AREES_PAYMENT_BOOTSTRAP;
let stage = 'configuration';

function encryptionKey() {
  const value = process.env.AREES_PAYMENT_CREDENTIALS_KEY || '';
  const key = Buffer.from(value, 'base64');
  if (key.length !== 32 || key.toString('base64') !== value) throw Error();
  return key;
}

// Exercise an encrypted write and read without retaining the synthetic record.
async function verifyEncryptedStorage(client, key) {
  const value = randomBytes(32).toString('base64url');
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  const envelope = ['v1', iv.toString('base64url'), cipher.getAuthTag().toString('base64url'), ciphertext.toString('base64url')].join('.');
  const provider = '__sandbox_probe_' + randomUUID();
  await client.query('SAVEPOINT payment_probe');
  try {
    await client.query('INSERT INTO "KsaPaymentProviderConfig" ("provider","encryptedCredentials","enabled","updatedAt") VALUES ($1,$2::jsonb,false,now())',
      [provider, JSON.stringify({ probe: envelope })]);
    const result = await client.query('SELECT "encryptedCredentials","enabled" FROM "KsaPaymentProviderConfig" WHERE "provider"=$1', [provider]);
    if (result.rowCount !== 1 || result.rows[0].enabled !== false) throw Error();
    const [version, nonce, tag, data] = result.rows[0].encryptedCredentials.probe.split('.');
    if (version !== 'v1') throw Error();
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(nonce, 'base64url'));
    decipher.setAuthTag(Buffer.from(tag, 'base64url'));
    const restored = Buffer.concat([decipher.update(Buffer.from(data, 'base64url')), decipher.final()]).toString('utf8');
    if (restored !== value) throw Error();
  } finally {
    await client.query('ROLLBACK TO SAVEPOINT payment_probe');
    await client.query('RELEASE SAVEPOINT payment_probe');
  }
}

// This account exists only in the independently marked test database.
async function ensureTestAdministrator(client, password) {
  const email = 'payment-sandbox-admin@example.test';
  const existing = await client.query('SELECT "passwordHash","role","status" FROM "User" WHERE "email"=$1', [email]);
  if (existing.rowCount) {
    if (existing.rows[0].role !== 'SUPER_ADMIN' || existing.rows[0].status !== 'ACTIVE' ||
        !await compare(password, existing.rows[0].passwordHash)) throw Error();
    return;
  }
  const passwordHash = await hash(password, 12);
  await client.query('INSERT INTO "User" ("id","email","phone","passwordHash","firstName","lastName","role","status","updatedAt") VALUES ($1,$2,$3,$4,$5,$6,$7,$8,now())',
    [randomUUID(), email, '966501234567', passwordHash, 'Payment', 'Sandbox', 'SUPER_ADMIN', 'ACTIVE']);
}

function identity(value) {
  const url = new URL(value);
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || !url.pathname.slice(1)) throw Error();
  const host = url.hostname.toLowerCase().replace(/^pooled\.db\.prisma\.io$/, 'db.prisma.io');
  // Prisma Postgres routes separate resources through a shared host and database name.
  // The resource-specific username is part of that routing identity.
  const tenant = host === 'db.prisma.io' ? decodeURIComponent(url.username) : '';
  if (host === 'db.prisma.io' && !tenant) throw Error();
  return [host, url.port || '5432', decodeURIComponent(url.pathname), tenant].join('|');
}

async function initialize() {
  if (!requested) return;
  const url = process.env.AREES_PAYMENT_TEST_DATABASE_URL;
  const platform = process.env.DATABASE_URL;
  const marker = process.env.AREES_PAYMENT_TEST_DATABASE_ID;
  stage = 'encryption key configuration';
  const key = encryptionKey();
  stage = 'test administrator configuration';
  const password = process.env.AREES_PAYMENT_TEST_ADMIN_PASSWORD || '';
  if (!/^[A-Za-z0-9_-]{43,}$/.test(password)) throw Error();
  stage = 'Preview branch and marker configuration';
  if (requested !== 'initialize-empty-test-database' || process.env.VERCEL_ENV !== 'preview' ||
      process.env.VERCEL_GIT_COMMIT_REF !== branch ||
      !/^arees-payment-test-[0-9a-f-]{36}$/i.test(marker || '')) throw Error();
  stage = 'test database URL missing';
  if (!url) throw Error();
  stage = 'platform database URL missing';
  if (!platform) throw Error();
  stage = 'test database URL format';
  const testIdentity = identity(url);
  stage = 'platform database URL format';
  const platformIdentity = identity(platform);
  stage = 'database isolation comparison';
  if (testIdentity === platformIdentity) throw Error();

  const client = new Client({ connectionString: url, connectionTimeoutMillis: 10000 });
  client.on('error', () => {});
  try {
    stage = 'database connection';
    await client.connect();
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(726183492)');
    const markerTable = await client.query(`SELECT to_regclass('public."AreesPaymentTestEnvironment"') AS name`);
    if (markerTable.rows[0].name) {
      stage = 'existing schema verification';
      const existing = await client.query('SELECT "id" FROM "AreesPaymentTestEnvironment"');
      const tables = await client.query(`SELECT to_regclass('public."KsaPaymentProviderConfig"') AS provider,
        to_regclass('public."KsaPaymentPolicyConfig"') AS policy, to_regclass('public."TamaraSandboxAttempt"') AS attempts`);
      if (existing.rows.length !== 1 || existing.rows[0].id !== marker || Object.values(tables.rows[0]).some(v => !v)) throw Error();
      stage = 'encrypted storage verification';
      await verifyEncryptedStorage(client, key);
      stage = 'test administrator verification';
      await ensureTestAdministrator(client, password);
      await client.query('COMMIT');
      console.log('Payment sandbox schema, encrypted storage and test administrator verified.');
      return;
    }
    stage = 'empty database verification';
    const objects = await client.query(`SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%'
      UNION ALL SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
      WHERE t.typtype = 'e' AND n.nspname NOT IN ('pg_catalog','information_schema') LIMIT 1`);
    if (objects.rowCount) {
      // Report only object counts and kinds, never connection details or user data.
      const inventory = await client.query(`SELECT
        CASE WHEN n.nspname = 'public' THEN 'public' ELSE 'other' END AS scope,
        c.relkind AS kind, count(*)::int AS count
        FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%'
        GROUP BY 1, 2 ORDER BY 1, 2`);
      const enums = await client.query(`SELECT count(*)::int AS count FROM pg_type t
        JOIN pg_namespace n ON n.oid = t.typnamespace WHERE t.typtype = 'e'
        AND n.nspname NOT IN ('pg_catalog','information_schema')`);
      const views = await client.query(`SELECT n.nspname AS schema, c.relname AS name FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relkind = 'v'
        AND n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%'
        ORDER BY 1,2 LIMIT 5`);
      console.error('Nonempty database inventory: ' + JSON.stringify({ objects: inventory.rows, enums: enums.rows[0].count, views: views.rows }));
      throw Error();
    }
    stage = 'schema generation';
    const diff = spawnSync(process.execPath, [resolve('node_modules/prisma/build/index.js'), 'migrate', 'diff',
      '--from-empty', '--to-schema', 'prisma/schema.prisma', '--script'], {
      env: { ...process.env, DATABASE_URL: url }, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024,
    });
    if (diff.status !== 0 || !diff.stdout) throw Error();
    const statements = diff.stdout.replace(/^--.*$/gm, '').split(';').map(s => s.trim()).filter(Boolean);
    if (!statements.length || statements.some(s => !/^(CREATE (?:SCHEMA|TYPE|TABLE|(?:UNIQUE )?INDEX|SEQUENCE)\b|ALTER TABLE\b[\s\S]*?\bADD CONSTRAINT\b)/i.test(s))) throw Error();
    stage = 'schema initialization';
    await client.query(diff.stdout);
    await client.query('CREATE TABLE "AreesPaymentTestEnvironment" ("id" TEXT PRIMARY KEY)');
    await client.query('INSERT INTO "AreesPaymentTestEnvironment" ("id") VALUES ($1)', [marker]);
    stage = 'encrypted storage verification';
    await verifyEncryptedStorage(client, key);
    stage = 'test administrator initialization';
    await ensureTestAdministrator(client, password);
    stage = 'transaction commit';
    await client.query('COMMIT');
    console.log('Empty isolated payment sandbox initialized; encrypted storage and test administrator verified.');
  } catch {
    await client.query('ROLLBACK').catch(() => {});
    throw Error();
  } finally { await client.end().catch(() => {}); }
}

try { await initialize(); }
catch {
  console.error('Payment sandbox initialization refused or failed at ' + stage + '.');
  process.exitCode = 1;
}
