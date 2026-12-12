import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import manifest from "../app/manifest.ts";
import config from "../next.config.ts";

test("installed Arees Travel keeps its identity and launches in the current origin", async () => {
  const app = manifest();
  const origin = "https://www.areestravel-ksa.com";
  assert.equal(new URL(app.id, origin).href, origin + "/");
  assert.equal(app.scope, "/");
  assert.equal(app.display, "standalone");
  assert.deepEqual(await config.rewrites(), [{ source: app.start_url, destination: "/" }]);
  for (const base of [origin, "https://preview.example"]) {
    assert.equal(new URL(app.start_url, base).origin, base);
  }
  for (const { src } of app.icons) {
    assert.match(src, /^\/icons\/arees-company-app-icon-\d+\.png$/);
    await readFile(new URL("../public" + src, import.meta.url));
  }
});

test("Travel splash uses only the current logo, without the old background or progress bar", async () => {
  const splash = await readFile(new URL("../app/components/InitialSplash.tsx", import.meta.url), "utf8");
  assert.match(splash, /bg-white/);
  assert.match(splash, /arees-company-app-icon-192\.png/);
  assert.doesNotMatch(splash, /Arees Loop|arees-loop|progress|bg-\[radial/i);
});
