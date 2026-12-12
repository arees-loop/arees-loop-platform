import test from 'node:test';
import assert from 'node:assert/strict';
import { decryptPaymentSecret, encryptPaymentSecret } from '../lib/payments/provider-secrets.ts';

const originalKey = process.env.AREES_PAYMENT_CREDENTIALS_KEY;
const testKey = Buffer.alloc(32, 7).toString('base64');

test.beforeEach(() => { process.env.AREES_PAYMENT_CREDENTIALS_KEY = testKey; });
test.after(() => {
  if (originalKey === undefined) delete process.env.AREES_PAYMENT_CREDENTIALS_KEY;
  else process.env.AREES_PAYMENT_CREDENTIALS_KEY = originalKey;
});

test('encrypts and decrypts credentials using AES-256-GCM', () => {
  const secret = 'sandbox-secret-for-unit-test';
  const encrypted = encryptPaymentSecret(secret);
  assert.match(encrypted, /^v1\./);
  assert.notEqual(encrypted, secret);
  assert.equal(decryptPaymentSecret(encrypted), secret);
});

test('uses a fresh nonce for every encryption', () => {
  const first = encryptPaymentSecret('same-value');
  const second = encryptPaymentSecret('same-value');
  assert.notEqual(first, second);
  assert.equal(decryptPaymentSecret(first), 'same-value');
  assert.equal(decryptPaymentSecret(second), 'same-value');
});

test('rejects tampered credentials', () => {
  const encrypted = encryptPaymentSecret('tamper-check');
  const [version, nonce, tag, payload] = encrypted.split('.');
  const replacement = payload.endsWith('A') ? 'B' : 'A';
  assert.throws(() => decryptPaymentSecret([version, nonce, tag, payload.slice(0, -1) + replacement].join('.')));
});

test('fails closed without a valid 32-byte key', () => {
  delete process.env.AREES_PAYMENT_CREDENTIALS_KEY;
  assert.throws(() => encryptPaymentSecret('secret'), /not configured/);
  process.env.AREES_PAYMENT_CREDENTIALS_KEY = Buffer.alloc(16).toString('base64');
  assert.throws(() => encryptPaymentSecret('secret'), /32 bytes/);
});
