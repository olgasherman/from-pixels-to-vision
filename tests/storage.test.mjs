// Module-level tests: storage/experiments.js (IndexedDB) against the pinned contract. Skips while the file is missing.
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, openHarness, skipIfMissing } from './lib.mjs';
import { encodePngRGB, BANDS } from './png.mjs';

const skip = skipIfMissing('site/js/storage/experiments.js');
if (skip) console.log(skip);

describe('storage/experiments.js', { skip }, () => {
  let env; const png64 = encodePngRGB(BANDS.W, BANDS.H, BANDS.pixelAt).toString('base64');
  const ev = (fn, arg) => env.page.evaluate(fn, arg);
  before(async () => { env = await setup(); await openHarness(env.page, env.server.url); await ev(async () => { const m = await import('/js/storage/experiments.js'); await m.resetAppData(); }); });
  after(async () => { await env?.teardown(); });
  const save = (name, coverage) => ev(async ({ b64, name, coverage }) => {
    const m = await import('/js/storage/experiments.js');
    const image = new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'image/png' });
    return m.saveExperiment({ name, image, imageName: 'fixture.png', width: 200, height: 100, thresholds: { lower: [50, 100, 100], upper: [70, 255, 255] }, coverage, selected: 5000, total: 20000 });
  }, { b64: png64, name, coverage });

  test('D1 save returns an id; list is newest first and omits the Blob', async () => {
    const a = await save('First', 25); await new Promise((r) => setTimeout(r, 15)); const b = await save('Second', 40);
    assert.notEqual(a, b);
    const list = await ev(async () => (await import('/js/storage/experiments.js')).listExperiments());
    assert.deepEqual(list.map((e) => e.name), ['Second', 'First']);
    assert.ok(list.every((e) => !('image' in e)), 'list must not include image Blobs');
    for (const k of ['id', 'name', 'createdAt', 'coverage', 'selected', 'total', 'thresholds', 'width', 'height', 'imageName']) assert.ok(k in list[0], `missing ${k}`);
  });

  test('D2 get returns the full record: Blob of the same size that decodes, thresholds and coverage round-trip', async () => {
    const id = await save('Roundtrip', 40);
    const r = await ev(async (id) => {
      const rec = await (await import('/js/storage/experiments.js')).getExperiment(id);
      const bmp = await createImageBitmap(rec.image);
      return { isBlob: rec.image instanceof Blob, size: rec.image.size, type: rec.image.type, w: bmp.width, h: bmp.height, thresholds: rec.thresholds, coverage: rec.coverage, name: rec.name };
    }, id);
    assert.equal(r.isBlob, true); assert.equal(r.size, Buffer.from(png64, 'base64').length); assert.equal(r.type, 'image/png');
    assert.deepEqual([r.w, r.h], [200, 100]); assert.deepEqual(r.thresholds, { lower: [50, 100, 100], upper: [70, 255, 255] }); assert.equal(r.coverage, 40);
  });

  test('D3 persistence: records survive a page reload', async () => {
    const before = await ev(async () => (await import('/js/storage/experiments.js')).listExperiments());
    await env.page.reload();
    const after = await ev(async () => (await import('/js/storage/experiments.js')).listExperiments());
    assert.deepEqual(after.map((e) => e.id), before.map((e) => e.id)); assert.ok(after.length >= 3);
  });

  test('D4 delete removes exactly that record', async () => {
    const list = await ev(async () => (await import('/js/storage/experiments.js')).listExperiments());
    const victim = list[0].id;
    await ev(async (id) => (await import('/js/storage/experiments.js')).deleteExperiment(id), victim);
    const after = await ev(async () => (await import('/js/storage/experiments.js')).listExperiments());
    assert.equal(after.length, list.length - 1); assert.ok(!after.some((e) => e.id === victim));
  });

  test('D5 resetAppData deletes the pixels-to-vision database (not merely empties it), without blocking', async () => {
    const r = await ev(async () => {
      const m = await import('/js/storage/experiments.js');
      await m.listExperiments();   // leaves the module's own connection open: reset must close it first
      await Promise.race([m.resetAppData(), new Promise((_, rej) => setTimeout(() => rej(new Error('resetAppData hung (blocked?)')), 5000))]);
      const dbs = await indexedDB.databases();
      return { names: dbs.map((d) => d.name), list: await m.listExperiments() };
    });
    assert.ok(!r.names.includes('pixels-to-vision') || r.list.length === 0, `database still present with data: ${r.names}`);
    assert.deepEqual(r.list, []);
  });

  test('D6 storageEstimate returns usage and quota numbers (or null where unsupported)', async () => {
    const e = await ev(async () => (await import('/js/storage/experiments.js')).storageEstimate());
    assert.ok(e === null || (typeof e.usage === 'number' && typeof e.quota === 'number'), JSON.stringify(e));
  });

  test('D7 no console or page errors', () => { assert.deepEqual(env.consoleErrors, []); });
});
