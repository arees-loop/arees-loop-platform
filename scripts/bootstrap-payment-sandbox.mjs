// One-time initialization of a verified, empty Preview database only.
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { Client } from 'pg';

const branch = 'fix/payment-policy-strict-threshold-20261215';
const requested = process.env.AREES_PAYMENT_BOOTSTRAP;

function identity(value) {
  const url = new URL(value);
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || !url.pathname.slice(1)) throw Error();
  return [url.hostname.toLowerCase(), url.port || '5432', decodeURIComponent(url.pathname)].join('|');
}

async function initialize() {
  if (!requested) return;
  const url = process.env.AREES_PAYMENT_TEST_DATABASE_URL;
  const platform = process.env.DATABASE_URL;
  const marker = process.env.AREES_PAYMENT_TEST_DATABASE_ID;
  if (requested !== 'initialize-empty-test-database' || process.env.VERCEL_ENV !== 'preview' ||
      process.env.VERCEL_GIT_COMMIT_REF !== branch || !url || !platform ||
      !/^arees-payment-test-[0-9a-f-]{36}$/i.test(marker || '') || identity(url) === identity(platform)) throw Error();

  const client = new Client({ connectionString: url, connectionTimeoutMillis: 10000 });
  client.on('error', () => {});
  try {
    await client.connect();
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(726183492)');
    const markerTable = await client.query(`SELECT to_regclass('public."AreesPaymentTestEnvironment"') AS name`);
    if (markerTable.rows[0].name) {
      const existing = await client.query('SELECT "id" FROM "AreesPaymentTestEnvironment"');
      const tables = await client.query(`SELECT to_regclass('public."KsaPaymentProviderConfig"') AS provider,
        to_regclass('public."KsaPaymentPolicyConfig"') AS policy, to_regclass('public."TamaraSandboxAttempt"') AS attempts`);
      if (existing.rows.length !== 1 || existing.rows[0].id !== marker || Object.values(tables.rows[0]).some(v => !v)) throw Error();
      await client.query('COMMIT');
      console.log('Payment sandbox schema already verified.');
      return;
    }
    const objects = await client.query(`SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%'
      UNION ALL SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
      WHERE t.typtype = 'e' AND n.nspname NOT IN ('pg_catalog','information_schema') LIMIT 1`);
    if (objects.rowCount) throw Error();
    const diff = spawnSync(process.execPath, [resolve('node_modules/prisma/build/index.js'), 'migrate', 'diff',
      '--from-empty', '--to-schema', 'prisma/schema.prisma', '--script'], {
      env: { ...process.env, DATABASE_URL: url }, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024,
    });
    if (diff.status !== 0 || !diff.stdout) throw Error();
    const statements = diff.stdout.replace(/^--.*$/gm, '').split(';').map(s => s.trim()).filter(Boolean);
    if (!statements.length || statements.some(s => !/^(CREATE (?:SCHEMA|TYPE|TABLE|(?:UNIQUE )?INDEX|SEQUENCE)\b|ALTER TABLE\b[\s\S]*?\bADD CONSTRAINT\b)/i.test(s))) throw Error();
    await client.query(diff.stdout);
    await client.query('CREATE TABLE "AreesPaymentTestEnvironment" ("id" TEXT PRIMARY KEY)');
    await client.query('INSERT INTO "AreesPaymentTestEnvironment" ("id") VALUES ($1)', [marker]);
    await client.query('COMMIT');
    console.log('Empty isolated payment sandbox initialized.');
  } catch {
    await client.query('ROLLBACK').catch(() => {});
    throw Error();
  } finally { await client.end().catch(() => {}); }
}

try { await initialize(); }
catch {
  console.error('Payment sandbox initialization refused or failed. Check isolated configuration and database state.');
  process.exitCode = 1;
}
