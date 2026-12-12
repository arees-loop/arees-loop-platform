import test from 'node:test';
import assert from 'node:assert/strict';
import { stat } from 'node:fs/promises';
import sharp from 'sharp';

const icons = ['tabby.webp', 'mispay.webp', 'madfu.webp', 'emkan.webp', 'tamara.svg'];

test('payment provider logos are local, valid, and bounded in size', async () => {
  for (const name of icons) {
    const path = `public/payment-icons/${name}`;
    const [file, metadata] = await Promise.all([stat(path), sharp(path).metadata()]);
    assert.ok(file.size > 0 && file.size <= 250_000, `${name} has an unexpected file size`);
    assert.ok(metadata.width > 0 && metadata.height > 0, `${name} has invalid dimensions`);
    assert.equal(metadata.format, name.endsWith('.svg') ? 'svg' : 'webp');
  }
});
