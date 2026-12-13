import test from 'node:test';
import assert from 'node:assert/strict';
import { stat } from 'node:fs/promises';
import sharp from 'sharp';

const icons = ['tabby.webp', 'mispay.webp', 'madfu.webp', 'emkan.webp', 'tamara.svg'];
const exactDimensions = new Map([
  ['mispay.webp', [117, 36]],
  ['madfu.webp', [662, 256]],
]);

test('payment provider logos are local, valid, and bounded in size', async () => {
  for (const name of icons) {
    const path = `public/payment-icons/${name}`;
    const [file, metadata] = await Promise.all([stat(path), sharp(path).metadata()]);
    assert.ok(file.size > 0 && file.size <= 250_000, `${name} has an unexpected file size`);
    assert.ok(metadata.width > 0 && metadata.height > 0, `${name} has invalid dimensions`);
    assert.equal(metadata.format, name.endsWith('.svg') ? 'svg' : 'webp');
    const dimensions = exactDimensions.get(name);
    if (dimensions) {
      assert.deepEqual([metadata.width, metadata.height], dimensions, `${name} must keep its supplied dimensions`);
    }
  }
});

test('MADFU and MIS Pay use shared local assets and stable identifiers', async () => {
  const { readFile } = await import('node:fs/promises');
  const [logos, policy, admin] = await Promise.all([
    readFile('lib/payment-provider-logos.ts', 'utf8'),
    readFile('lib/payment-method-policy.ts', 'utf8'),
    readFile('app/admin/(secure)/settings/payment-methods/page.tsx', 'utf8'),
  ]);
  assert.match(logos, /madfu:\s*\{\s*src:\s*"\/payment-icons\/madfu\.webp",\s*alt:\s*"MADFU – مدفوع"/);
  assert.match(logos, /madafooat:\s*\{\s*src:\s*"\/payment-icons\/madfu\.webp"/);
  assert.match(logos, /mispay:\s*\{\s*src:\s*"\/payment-icons\/mispay\.webp",\s*alt:\s*"MIS Pay – ميس باي"/);
  assert.match(policy, /"madafooat"/);
  assert.match(admin, /id:"madfu",name:"MADFU – مدفوع"/);
  assert.match(admin, /id:"mispay",name:"MIS Pay – ميس باي"/);
});
