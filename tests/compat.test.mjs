// V1 -> V2 storage compatibility (Nora's recipes A and B, docs/reviews/nora-on-v2.md section 5).
// Recipe A: seed three V1-shape records with the REAL V1 module (git show 785ce62:site/js/storage/experiments.js, loaded from a blob URL),
//           then use the CURRENT site/js/storage/experiments.js for list / get / restore data / delete / re-save / reset.
// Recipe B: serve a real V1 build (git archive 785ce62) on port P, save a record through the V1 UI in a PERSISTENT context, stop it,
//           serve the current site on the same port P with the same profile, and read the record back.
// Recipes A and B use no V2 DOM. The V2-UI checks (S1-S6, A1-A9, B4) are written against the built UI (describe blocks 'through the V2 UI').
import { describe, before, after, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { setup, openHarness, skipIfMissing, skipIfNoOpenCV, collectConsoleErrors, REPO_ROOT, startServer } from './lib.mjs';
import { encodePngRGB, countWhere } from './png.mjs';
import { test, reachStep, finishAllGuided, setMode, slider, openExp, resetExp, dbInfo, WRITE_COUNTER, writes, expectSelected, meter, nextFrame, isDone, TEST_TIMEOUT } from './v2-lib.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const V1_COMMIT = '785ce62';
const SCRATCH = '/tmp/claude-0/s/787359972862/scratchpad/quinn-v2';
const git = (...args) => execFileSync('git', args, { cwd: REPO_ROOT, maxBuffer: 64 * 1024 * 1024 });

let v1Source = null; let gitSkip = false;
try { v1Source = git('show', `${V1_COMMIT}:site/js/storage/experiments.js`).toString('utf8'); } catch (e) { gitSkip = `SKIP: git show ${V1_COMMIT} failed (${String(e.message).split('\n')[0]})`; }
const skip = gitSkip || skipIfMissing('site/js/storage/experiments.js', 'site/samples/fruit-table.png', 'site/samples/autumn-garden.png');
if (skip) console.log(skip);

const V1_KEYS = ['appVersion', 'coverage', 'createdAt', 'height', 'id', 'image', 'imageName', 'imageType', 'name', 'schemaVersion', 'selected', 'thresholds', 'total', 'width'];
const LIST_KEYS = ['coverage', 'createdAt', 'height', 'id', 'imageName', 'name', 'selected', 'thresholds', 'total', 'width'];

// synthetic red-wrap picture: 200 x 100, H 0 (x<60), H 175 (60..119), blue (rest). Rule H170-10 selects 120/200 columns = 60 %.
const RED_W = 200, RED_H = 100;
const redPixel = (x) => (x < 60 ? [255, 0, 0] : x < 120 ? [255, 0, 21] : [0, 0, 255]);
const redPng = encodePngRGB(RED_W, RED_H, redPixel);
const redSelected = countWhere(RED_W, RED_H, redPixel, (p) => p[0] === 255);
const fruitFile = path.join(REPO_ROOT, 'site/samples/fruit-table.png');
const autumnFile = path.join(REPO_ROOT, 'site/samples/autumn-garden.png');

// name, bytes, file name, size, thresholds, coverage, selected, total   (measured values: iris-v2-numbers.md 5.2; autumn measured by Quinn on the real engine)
const SEEDS = [
  { name: 'V1 fruit greens', bytes: () => fs.readFileSync(fruitFile), imageName: 'fruit-table.png', width: 1200, height: 800, lower: [45, 0, 0], upper: [75, 255, 255], coverage: 11.19, selected: 107449, total: 960000 },
  { name: 'V1 red wrap', bytes: () => redPng, imageName: 'my-red.png', width: RED_W, height: RED_H, lower: [170, 100, 100], upper: [10, 255, 255], coverage: (redSelected / (RED_W * RED_H)) * 100, selected: redSelected, total: RED_W * RED_H },
  { name: 'V1 upload no name', bytes: () => fs.readFileSync(autumnFile), imageName: '', width: 1200, height: 800, lower: [10, 50, 50], upper: [25, 255, 255], coverage: 25.75, selected: 247200, total: 960000 },
];

describe('V1 -> V2 storage compatibility, recipe A (seed with the V1 module)', { skip }, () => {
  let env; const ids = [];
  const ev = (fn, arg) => env.page.evaluate(fn, arg);
  const dbInfo = () => ev(async () => {
    const dbs = (await indexedDB.databases()).filter((d) => d.name === 'pixels-to-vision');
    return dbs.map((d) => ({ name: d.name, version: d.version }));
  });
  /** Read every raw record straight from IndexedDB (no module), Blob reduced to size/type. */
  const rawRecords = () => ev(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('pixels-to-vision', 1); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onupgradeneeded = () => rej(new Error('unexpected upgrade')); });
    const recs = await new Promise((res) => { const q = db.transaction('experiments').objectStore('experiments').getAll(); q.onsuccess = () => res(q.result); });
    const meta = { store: db.objectStoreNames[0], keyPath: db.transaction('experiments').objectStore('experiments').keyPath, indexes: [...db.transaction('experiments').objectStore('experiments').indexNames], idxUnique: db.transaction('experiments').objectStore('experiments').index('createdAt').unique, version: db.version };
    db.close();
    return { meta, recs: recs.map((r) => ({ ...r, image: { size: r.image.size, type: r.image.type, isBlob: r.image instanceof Blob } })) };
  });
  const loadV1 = () => ev(async (src) => { window.__v1 = await import(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); }, v1Source);   // call again after any page reload

  before(async () => {
    env = await setup(); await openHarness(env.page, env.server.url);
    // clean slate through the CURRENT module, then load the V1 module as a second instance from its git source
    await ev(async () => { const m = await import('/js/storage/experiments.js'); await m.resetAppData(); });
    await loadV1();
    for (const s of SEEDS) {
      const id = await ev(async ({ b64, s }) => {
        const image = new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], s.imageName || 'x.png', { type: 'image/png' });
        return window.__v1.saveExperiment({ name: s.name, image, imageName: s.imageName, width: s.width, height: s.height, thresholds: { lower: s.lower, upper: s.upper }, coverage: s.coverage, selected: s.selected, total: s.total });
      }, { b64: s.bytes().toString('base64'), s: { ...s, bytes: undefined } });
      ids.push(id);
      await new Promise((r) => setTimeout(r, 15));
    }
  });
  after(async () => { await env?.teardown(); });

  test('K0 version guard (S8): site/js/storage is unchanged since V1 (git diff empty), DB_VERSION and SCHEMA_VERSION are still 1', async () => {
    let diff = '';
    try { git('diff', '--quiet', V1_COMMIT, '--', 'site/js/storage'); } catch (e) { diff = git('diff', '--stat', V1_COMMIT, '--', 'site/js/storage').toString(); }
    assert.equal(diff, '', `site/js/storage changed since ${V1_COMMIT}; Nora must review:\n${diff}`);
    const v = await ev(async () => { const m = await import('/js/storage/experiments.js'); return { db: m.DB_VERSION, schema: m.SCHEMA_VERSION, app: m.APP_VERSION, name: m.DB_NAME, store: m.STORE, v1: { db: window.__v1.DB_VERSION, schema: window.__v1.SCHEMA_VERSION } }; });
    assert.deepEqual(v, { db: 1, schema: 1, app: '1.0.0', name: 'pixels-to-vision', store: 'experiments', v1: { db: 1, schema: 1 } });
  });

  test('K1 the seed itself: database v1, store experiments (keyPath id, index createdAt non-unique), every record has exactly the 14 V1 keys', async () => {
    assert.deepEqual(await dbInfo(), [{ name: 'pixels-to-vision', version: 1 }]);
    const { meta, recs } = await rawRecords();
    assert.deepEqual({ store: meta.store, keyPath: meta.keyPath, indexes: meta.indexes, idxUnique: meta.idxUnique, version: meta.version }, { store: 'experiments', keyPath: 'id', indexes: ['createdAt'], idxUnique: false, version: 1 });
    assert.equal(recs.length, 3);
    for (const r of recs) {
      assert.deepEqual(Object.keys(r).sort(), V1_KEYS, `${r.name}: key set`);
      assert.equal(r.schemaVersion, 1); assert.equal(r.appVersion, '1.0.0'); assert.ok(r.image.isBlob); assert.deepEqual(Object.keys(r.thresholds).sort(), ['lower', 'upper'], 'no wrapRed key');
    }
  });

  test('K2 list order and fields: newest first, 10 light fields, no Blob, values as seeded (current module)', async () => {
    const list = await ev(async () => (await import('/js/storage/experiments.js')).listExperiments());
    assert.deepEqual(list.map((e) => e.name), ['V1 upload no name', 'V1 red wrap', 'V1 fruit greens']);
    assert.deepEqual(list.map((e) => e.id), [...ids].reverse());
    assert.ok(list[0].createdAt > list[1].createdAt && list[1].createdAt > list[2].createdAt, 'createdAt strictly decreasing');
    for (const e of list) assert.deepEqual(Object.keys(e).sort(), LIST_KEYS, `${e.name}: list fields`);
    const byName = Object.fromEntries(list.map((e) => [e.name, e]));
    for (const s of SEEDS) {
      const e = byName[s.name];
      assert.deepEqual(e.thresholds, { lower: s.lower, upper: s.upper }, `${s.name}: thresholds`);
      assert.equal(e.coverage, s.coverage); assert.equal(e.selected, s.selected); assert.equal(e.total, s.total);
      assert.equal(e.imageName, s.imageName); assert.deepEqual([e.width, e.height], [s.width, s.height]);
    }
    assert.equal(byName['V1 upload no name'].imageName, '', 'the empty file name survives');
    assert.ok(byName['V1 red wrap'].thresholds.lower[0] > byName['V1 red wrap'].thresholds.upper[0], 'red wrap stays encoded as lower.h > upper.h');
  });

  test('K3 getExperiment (restore data): the original Blob is byte-identical, decodes at its size, thresholds and counts round-trip', async () => {
    for (const [i, s] of SEEDS.entries()) {
      const bytes = s.bytes();
      const r = await ev(async (id) => {
        const rec = await (await import('/js/storage/experiments.js')).getExperiment(id);
        const bmp = await createImageBitmap(rec.image);
        const buf = new Uint8Array(await rec.image.arrayBuffer());
        let h = 0; for (let k = 0; k < buf.length; k++) h = (h * 31 + buf[k]) >>> 0;
        return { keys: Object.keys(rec).sort(), isBlob: rec.image instanceof Blob, size: rec.image.size, type: rec.image.type, hash: h, w: bmp.width, h: bmp.height, thresholds: rec.thresholds, coverage: rec.coverage, selected: rec.selected, total: rec.total, name: rec.name, imageType: rec.imageType };
      }, ids[i]);
      let hash = 0; for (let k = 0; k < bytes.length; k++) hash = (hash * 31 + bytes[k]) >>> 0;
      assert.deepEqual(r.keys, V1_KEYS, `${s.name}: full record keys`);
      assert.equal(r.isBlob, true); assert.equal(r.size, bytes.length, `${s.name}: size`); assert.equal(r.hash, hash, `${s.name}: bytes identical`);
      assert.equal(r.type, 'image/png'); assert.equal(r.imageType, 'image/png'); assert.deepEqual([r.w, r.h], [s.width, s.height]);
      assert.deepEqual(r.thresholds, { lower: s.lower, upper: s.upper }); assert.equal(r.coverage, s.coverage); assert.equal(r.name, s.name);
    }
  });

  test('K3b restore recomputes the stored coverage: decode -> prepareImage -> worker -> record thresholds gives the saved selected count (all three records)', { skip: skipIfNoOpenCV() }, async () => {
    const got = await ev(async (idList) => {
      const m = await import('/js/storage/experiments.js'); const { prepareImage } = await import('/js/image/pipeline.js'); const { createVisionClient } = await import('/js/vision/client.js');
      const c = createVisionClient(); const out = [];
      try {
        await c.ready;
        for (const id of idList) {
          const rec = await m.getExperiment(id); const p = await prepareImage(rec.image); const buf = p.imageData.data.buffer;
          await c.request('set-image', { width: p.width, height: p.height, buffer: buf }, [buf]);
          const o = await c.request('threshold-image', { lower: rec.thresholds.lower, upper: rec.thresholds.upper }); const x = o.result ?? o;
          out.push({ selected: x.selected, total: x.total, coverage: x.coverage, resized: p.resized });
        }
      } finally { c.terminate(); }
      return out;
    }, ids);
    SEEDS.forEach((s, i) => {
      assert.equal(got[i].selected, s.selected, `${s.name}: recomputed selected`); assert.equal(got[i].total, s.total, `${s.name}: total`);
      assert.equal(got[i].resized, false); assert.ok(Math.abs(got[i].coverage - s.coverage) < 0.005, `${s.name}: coverage ${got[i].coverage} vs ${s.coverage}`);
    });
  });

  test('K4 delete removes exactly that record; the others are untouched; the list survives a reload', async () => {
    const before = await rawRecords();
    await ev(async (id) => (await import('/js/storage/experiments.js')).deleteExperiment(id), ids[1]);
    await env.page.reload(); await loadV1();
    const list = await ev(async () => (await import('/js/storage/experiments.js')).listExperiments());
    assert.deepEqual(list.map((e) => e.name), ['V1 upload no name', 'V1 fruit greens']);
    const after = await rawRecords();
    for (const keep of [ids[0], ids[2]]) {
      const a = before.recs.find((r) => r.id === keep); const b = after.recs.find((r) => r.id === keep);
      assert.deepEqual(b, a, `record ${keep} must be unchanged`);
    }
    assert.deepEqual(await dbInfo(), [{ name: 'pixels-to-vision', version: 1 }], 'still version 1');
  });

  let resaveId;
  test('K5 re-save after restore (S/A7): a new record with the same 14 keys, schemaVersion 1, appVersion 1.0.0; seeded records unchanged; newest first', async () => {
    const before = await rawRecords();
    resaveId = await ev(async (id) => {
      const m = await import('/js/storage/experiments.js'); const rec = await m.getExperiment(id);
      return m.saveExperiment({ name: 'V2 resave', image: rec.image, imageName: rec.imageName, width: rec.width, height: rec.height, thresholds: rec.thresholds, coverage: rec.coverage, selected: rec.selected, total: rec.total });
    }, ids[0]);
    assert.ok(!ids.includes(resaveId));
    const after = await rawRecords();
    assert.equal(after.recs.length, 3);
    const mine = after.recs.find((r) => r.id === resaveId);
    assert.deepEqual(Object.keys(mine).sort(), V1_KEYS); assert.equal(mine.schemaVersion, 1); assert.equal(mine.appVersion, '1.0.0');
    assert.equal(mine.image.size, before.recs.find((r) => r.id === ids[0]).image.size, 'the restored Blob is re-saved as is');
    for (const keep of [ids[0], ids[2]]) assert.deepEqual(after.recs.find((r) => r.id === keep), before.recs.find((r) => r.id === keep), 'seeded record unchanged');
    const list = await ev(async () => (await import('/js/storage/experiments.js')).listExperiments());
    assert.deepEqual(list.map((e) => e.name), ['V2 resave', 'V1 upload no name', 'V1 fruit greens']);
  });

  test('K6 backward direction (rollback safety): the V1 module lists and restores the record saved by the current module', async () => {
    const r = await ev(async (id) => {
      const list = await window.__v1.listExperiments(); const rec = await window.__v1.getExperiment(id); const bmp = await createImageBitmap(rec.image);
      return { names: list.map((e) => e.name), w: bmp.width, h: bmp.height, name: rec.name };
    }, resaveId);
    assert.deepEqual(r.names, ['V2 resave', 'V1 upload no name', 'V1 fruit greens']); assert.deepEqual([r.w, r.h, r.name], [1200, 800, 'V2 resave']);
  });

  test('K7 the database never left version 1 during any of the above (no upgrade, no second database)', async () => {
    assert.deepEqual(await dbInfo(), [{ name: 'pixels-to-vision', version: 1 }]);
    assert.deepEqual((await ev(async () => (await indexedDB.databases()).map((d) => d.name))), ['pixels-to-vision']);
  });

  test('K8 Reset app data: deletes the database even while the V1 module holds a connection (not blocked), list is empty, a later save recreates v1', async () => {
    await ev(async () => { await window.__v1.listExperiments(); });   // V1 instance keeps its own connection open
    const r = await ev(async () => {
      const m = await import('/js/storage/experiments.js');
      await Promise.race([m.resetAppData(), new Promise((_, rej) => setTimeout(() => rej(new Error('resetAppData blocked')), 5000))]);
      return { names: (await indexedDB.databases()).map((d) => d.name), list: await m.listExperiments() };
    });
    assert.deepEqual(r.list, []);
    assert.ok(!r.names.includes('pixels-to-vision') || r.list.length === 0);
    await ev(async () => { const m = await import('/js/storage/experiments.js'); await m.resetAppData(); });
    assert.deepEqual(await dbInfo(), [], 'no pixels-to-vision database after reset');
    const id = await ev(async () => (await import('/js/storage/experiments.js')).saveExperiment({ name: 'After reset', image: new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }), imageName: 'a.png', width: 1, height: 1, thresholds: { lower: [0, 0, 0], upper: [1, 1, 1] }, coverage: 0, selected: 0, total: 1 }));
    assert.ok(id); assert.deepEqual(await dbInfo(), [{ name: 'pixels-to-vision', version: 1 }], 'recreated at version 1');
  });

  test('K9 no console or page errors', () => { assert.deepEqual(env.consoleErrors, []); });

  // S1-S6 and A1-A9 through the built V2 UI are in the next describe block (they need the app, not the harness page).
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Recipe B: a real V1 build and the current site on ONE origin (same port), one persistent profile.
describe('V1 -> V2 storage compatibility, recipe B (real V1 build, then the current site, same origin and profile)', { skip: skip || skipIfNoOpenCV() }, () => {
  const ROOT = path.join(SCRATCH, 'v1site'); const PROFILE = path.join(SCRATCH, 'profile-b');
  let port; let saved;
  const launch = () => chromium.launchPersistentContext(PROFILE, { viewport: { width: 1280, height: 800 } });
  const SL = (page, label) => page.locator('section.step:not([hidden])').getByLabel(label, { exact: true });
  const SLV = (page, label) => SL(page, label).inputValue();

  before(async () => {
    fs.rmSync(ROOT, { recursive: true, force: true }); fs.rmSync(PROFILE, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
    const tar = git('archive', V1_COMMIT, 'site');                               // read-only export, never a checkout
    execFileSync('tar', ['-x', '-C', ROOT], { input: tar });
    const probe = await startServer(0, { root: path.join(ROOT, 'site') }); port = Number(new URL(probe.url).port); await probe.close();
  });
  after(() => { fs.rmSync(PROFILE, { recursive: true, force: true }); });

  test('B1 V1 build on port P: reach step 5 through the V1 UI, pick Fruit table, set H 45-75, press Save', async () => {
    const server = await startServer(port, { root: path.join(ROOT, 'site') });
    const ctx = await launch(); const page = await ctx.newPage(); const errors = collectConsoleErrors(page);
    try {
      assert.ok(fs.existsSync(path.join(ROOT, 'site/js/steps/step5.js')) && !fs.existsSync(path.join(ROOT, 'site/js/steps/intro.js')), 'this really is the V1 tree');
      await page.goto(server.url + '/');
      await page.waitForFunction(() => document.documentElement.dataset.engine === 'ready', null, { timeout: 30_000 });
      const next = async () => { await page.locator('#next-btn').waitFor({ timeout: 10_000 }); await page.locator('#next-btn').click(); };
      await SL(page, 'Blue (B)').fill('255'); await next();
      await SL(page, 'Green (G)').fill('0'); await SL(page, 'Blue (B)').fill('0'); await SL(page, 'Red (R)').fill('255'); await next();
      await SL(page, 'Hue (H)').fill('20'); await SL(page, 'Saturation (S)').fill('200'); await SL(page, 'Value (V)').fill('220'); await next();
      await SL(page, 'Max hue').fill('10'); await next();
      await page.locator('#step-5 button[data-sample="fruit-table.png"]').click(); await page.locator('#step-5 .work-area').waitFor({ state: 'visible' });
      await SL(page, 'Min hue').fill('45'); await SL(page, 'Max hue').fill('75');
      await SL(page, 'Min saturation').fill('0'); await SL(page, 'Min value').fill('0');
      await page.waitForFunction(() => document.querySelector('#step-5 .panel--meter .readout-m')?.textContent === 'Selected: 107,449 of 960,000 pixels', null, { timeout: 15_000 });
      await page.locator('#s5-name').fill('Real V1'); await page.getByRole('button', { name: 'Save experiment' }).click();
      await page.locator('#step-5 .saved-item').waitFor();
      assert.match(await page.locator('#step-5 .saved-item').innerText(), /Real V1/);
      saved = await page.evaluate(async () => (await indexedDB.databases()).filter((d) => d.name === 'pixels-to-vision'));
      assert.deepEqual(saved, [{ name: 'pixels-to-vision', version: 1 }]);
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); await server.close(); }
  });

  test('B2 the CURRENT site on the same origin and profile lists the V1 record, restores its data and recomputes 107,449 px; still version 1; V1 module reads the same record', async () => {
    const server = await startServer(port);                                       // current site/ on the same port P
    assert.equal(Number(new URL(server.url).port), port, 'same origin');
    const ctx = await launch(); const page = await ctx.newPage(); const errors = collectConsoleErrors(page);
    try {
      await page.goto(`${server.url}/__qa/blank.html`);
      const r = await page.evaluate(async (v1src) => {
        const m = await import('/js/storage/experiments.js'); const { prepareImage } = await import('/js/image/pipeline.js'); const { createVisionClient } = await import('/js/vision/client.js');
        const list = await m.listExperiments(); const rec = await m.getExperiment(list[0].id);
        const v1 = await import(URL.createObjectURL(new Blob([v1src], { type: 'text/javascript' })));
        const c = createVisionClient(); let again;
        try {
          await c.ready; const p = await prepareImage(rec.image); const buf = p.imageData.data.buffer;
          await c.request('set-image', { width: p.width, height: p.height, buffer: buf }, [buf]);
          const o = await c.request('threshold-image', { lower: rec.thresholds.lower, upper: rec.thresholds.upper }); again = o.result ?? o;
        } finally { c.terminate(); }
        return { names: list.map((e) => e.name), light: Object.keys(list[0]).sort(), keys: Object.keys(rec).sort(), thresholds: rec.thresholds, coverage: rec.coverage, selected: rec.selected, total: rec.total, type: rec.image.type, imageName: rec.imageName,
          recomputed: { selected: again.selected, total: again.total, coverage: again.coverage }, dbs: (await indexedDB.databases()).filter((d) => d.name === 'pixels-to-vision'), v1Names: (await v1.listExperiments()).map((e) => e.name) };
      }, v1Source);
      assert.deepEqual(r.names, ['Real V1']); assert.deepEqual(r.light, LIST_KEYS); assert.deepEqual(r.keys, V1_KEYS);
      assert.deepEqual(r.thresholds, { lower: [45, 0, 0], upper: [75, 255, 255] });
      assert.deepEqual([r.selected, r.total, r.type, r.imageName], [107449, 960000, 'image/png', 'fruit-table.png']);
      assert.ok(Math.abs(r.coverage - 11.19) < 0.01, `stored coverage ${r.coverage}`);
      assert.deepEqual(r.recomputed.selected, 107449); assert.equal(r.recomputed.total, 960000);
      assert.deepEqual(r.dbs, [{ name: 'pixels-to-vision', version: 1 }]); assert.deepEqual(r.v1Names, ['Real V1']);
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); await server.close(); }
  });

  test('B3 the persistent profile really kept IndexedDB between the two servers (confirms the ⚠️ in nora-on-v2.md: B depends on it)', () => {
    assert.deepEqual(saved, [{ name: 'pixels-to-vision', version: 1 }]);   // B2 would have listed nothing otherwise
  });

  test('B4 the built V2 app on the same origin lists "Real V1" in the Saved list (guided stage 5, no banner) and Restore switches to Free exploration with H 45-75 and 107,449 px', async () => {
    const server = await startServer(port);
    const ctx = await launch(); const page = await ctx.newPage(); const errors = collectConsoleErrors(page);
    ctx.setDefaultTimeout(10_000);
    try {
      await page.goto(server.url + '/');
      await page.waitForFunction(() => document.documentElement.dataset.engine === 'ready', null, { timeout: 30_000 });
      await reachStep(page, 5);
      await page.locator('#step-5 .saved-item').waitFor();
      assert.match(await page.locator('#step-5 .saved-item').innerText(), /Real V1/);
      assert.equal(await page.locator('#step-5 .panel--saved .strip').count(), 0, 'no banner while listing a V1 record (A1)');
      await page.getByRole('button', { name: 'Restore Real V1' }).click();
      await page.waitForFunction(() => document.querySelector('#step-5').classList.contains('is-free'));
      await page.waitForFunction(() => document.querySelector('#step-5 .panel--meter .readout-m')?.textContent === 'Selected: 107,449 of 960,000 pixels', null, { timeout: 15_000 });
      assert.deepEqual([await SLV(page, 'Min hue'), await SLV(page, 'Max hue')], ['45', '75']);
      assert.deepEqual(await page.evaluate(async () => (await indexedDB.databases()).filter((d) => d.name === 'pixels-to-vision')), [{ name: 'pixels-to-vision', version: 1 }]);
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); await server.close(); }
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
// S1-S6 and A1-A9 (docs/reviews/nora-on-v2.md section 5.2 and 5.4) through the BUILT V2 UI. The same three seeded V1 records, then only the UI.
describe('V1 -> V2 storage compatibility through the V2 UI (S1-S6, A1-A9)', { skip: skip || skipIfNoOpenCV() }, () => {
  let env; let ctx; let seeded = [];
  const UI_TIMEOUT = 10_000;
  const rawRecords = (page) => page.evaluate(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('pixels-to-vision'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const recs = await new Promise((res) => { const q = db.transaction('experiments').objectStore('experiments').getAll(); q.onsuccess = () => res(q.result); });
    const version = db.version; db.close();
    return { version, recs: recs.map((r) => ({ id: r.id, name: r.name, createdAt: r.createdAt, coverage: r.coverage, thresholds: r.thresholds, size: r.image.size, keys: Object.keys(r).sort(), schemaVersion: r.schemaVersion, appVersion: r.appVersion })).sort((a, b) => a.createdAt - b.createdAt) };
  });
  /** Fresh database with the three V1-shape records, written by the V1 module (git 785ce62) from the blank harness page. */
  async function seed() {
    const h = await ctx.newPage();
    await h.goto(`${env.server.url}/__qa/blank.html`);
    await h.evaluate(async () => { const m = await import('/js/storage/experiments.js'); await m.resetAppData(); });
    await h.evaluate(async (src) => { window.__v1 = await import(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); }, v1Source);
    for (const sd of SEEDS) {
      await h.evaluate(async ({ b64, s }) => {
        const image = new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], s.imageName || 'x.png', { type: 'image/png' });
        return window.__v1.saveExperiment({ name: s.name, image, imageName: s.imageName, width: s.width, height: s.height, thresholds: { lower: s.lower, upper: s.upper }, coverage: s.coverage, selected: s.selected, total: s.total });
      }, { b64: sd.bytes().toString('base64'), s: { ...sd, bytes: undefined } });
      await new Promise((r) => setTimeout(r, 15));
    }
    seeded = (await rawRecords(h)).recs;
    await h.close();
  }
  /** Open the app in the seeded browser context; guided stage 5 unless `to` says otherwise. */
  async function app({ to = 5, writeCounter = false, viewport } = {}) {
    const page = await ctx.newPage(); if (viewport) await page.setViewportSize(viewport);
    page.setDefaultTimeout(UI_TIMEOUT);
    const errors = collectConsoleErrors(page);
    if (writeCounter) await page.addInitScript(WRITE_COUNTER);
    await page.goto(env.server.url + '/');
    await page.waitForFunction(() => document.documentElement.dataset.engine === 'ready', null, { timeout: 30_000 });
    if (to) await reachStep(page, to);
    return { page, errors };
  }
  before(async () => { env = await setup(); ctx = env.context; });
  after(async () => { await env?.teardown(); });
  beforeEach(async () => { await seed(); });
  afterEach(async () => { for (const pg of ctx.pages()) await pg.close().catch(() => {}); });                  // a failing test must not leak pages that hold IndexedDB connections open

  test('S1 no autosave: finish every guided experiment in stages 1-5 incl. Reset this experiment and the Check questions: still 3 records, nothing changed, no put/add/delete/clear/deleteDatabase', async () => {
    const { page, errors } = await app({ to: 1, writeCounter: true });
    await finishAllGuided(page);
    for (let i = 0; i < 3; i++) assert.equal(await isDone(page, 5, i), true, `stage 5 experiment ${i + 1} done`);
    assert.deepEqual(await writes(page), [], 'no storage write call at all');
    const after = await rawRecords(page);
    assert.equal(after.version, 1); assert.deepEqual(after.recs, seeded, 'the three records are untouched');
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('S2 Reset this experiment and Reset these controls make zero storage writes in every stage (only the read-only open and list on entering stage 5)', async () => {
    const { page, errors } = await app({ to: 1, writeCounter: true });
    const resets = async (n) => { await resetExp(page); await setMode(page, 'free'); await page.locator('#step-' + n).getByRole('button', { name: 'Reset these controls', exact: true }).click(); await setMode(page, 'guided'); };
    await resets(1); await reachStep(page, 2); await resets(2); await reachStep(page, 3); await resets(3); await reachStep(page, 4); await resets(4); await reachStep(page, 5);
    await expectSelected(page, 107449, 960000); await resets(5);
    await expectSelected(page, 107449, 960000);
    assert.deepEqual(await writes(page), []);
    assert.equal((await dbInfo(page)).count, 3);
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('S3 Reset app data is separate: Cancel changes nothing and returns focus to the opener; confirm calls deleteDatabase exactly once and leaves the picture and rule on screen', async () => {
    const { page, errors } = await app({ writeCounter: true });
    await setMode(page, 'free');
    await slider(page, 'Min hue').fill('10'); await slider(page, 'Max hue').fill('20'); await expectSelected(page, 485869, 960000);
    const reset = page.getByRole('button', { name: /^Reset app data/ });
    await reset.click(); const dlg = page.getByRole('alertdialog'); await dlg.waitFor();
    assert.match(await dlg.innerText(), /All 3 saved experiments and their pictures will be removed/);
    await dlg.getByRole('button', { name: 'Cancel' }).click(); await dlg.waitFor({ state: 'detached' });
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Reset app data: delete all saved experiments', 'focus returns to the opener');
    assert.equal((await dbInfo(page)).count, 3); assert.deepEqual(await writes(page), []);
    await reset.click(); await dlg.waitFor(); await dlg.getByRole('button', { name: 'Reset data' }).click();
    await page.getByText('No saved experiments yet').waitFor();
    assert.deepEqual(await writes(page), ['IDBFactory.deleteDatabase'], 'deleteDatabase exactly once');
    assert.equal((await dbInfo(page)).exists, false);
    assert.match((await meter(page)).count, /485,869 of 960,000/, 'the picture and rule on screen are unchanged');
    assert.equal(await slider(page, 'Max hue').inputValue(), '20');
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('S4 guided stage 5 has no Save button, name field or upload control in the DOM view or Tab order; Free exploration shows them', async () => {
    const { page } = await app();
    const shown = () => page.evaluate(() => Object.fromEntries([['upload', '#s5-file'], ['upload button', '#step-5 .panel--source'], ['name', '#s5-name'], ['save', '#step-5 .panel--save']].map(([k, sel]) => { const e = document.querySelector(sel); return [k, !!e && e.getClientRects().length > 0 && !e.closest('[hidden]')]; })));
    const hidden = await shown(); assert.ok(Object.values(hidden).every((v) => !v), `visible while guided: ${JSON.stringify(hidden)}`);
    assert.equal(await page.getByRole('button', { name: 'Save experiment' }).isVisible(), false);
    await page.evaluate(() => document.querySelector('#step-5 h2').focus());
    const tabbed = new Set();
    for (let i = 0; i < 60; i++) { await page.keyboard.press('Tab'); tabbed.add(await page.evaluate(() => `${document.activeElement.id}|${document.activeElement.textContent.trim().slice(0, 30)}`)); }
    assert.ok(![...tabbed].some((x) => /s5-name|s5-file|Save experiment|Upload/.test(x)), `Tab reached ${[...tabbed].filter((x) => /s5-name|s5-file|Save|Upload/.test(x))}`);
    await setMode(page, 'free');
    const free = await shown(); assert.ok(free['name'] && free['save'] && free['upload button'], `visible in Free: ${JSON.stringify(free)}`);
    assert.equal(await page.getByRole('button', { name: 'Save experiment' }).isVisible(), true);
    await page.close();
  });

  test('S5 restore from guided stage 5 (via the Saved experiments link) switches to Free first, values are editable, and no experiment is marked Done by the restore', async () => {
    const { page } = await app();
    await expectSelected(page, 107449, 960000);
    await page.getByRole('link', { name: 'Saved experiments' }).click();
    assert.equal(await page.evaluate(() => document.activeElement.id), 's5-saved', 'the link jumps to the saved list');
    await page.getByRole('button', { name: 'Restore V1 red wrap' }).click();
    await page.waitForFunction(() => document.querySelector('#step-5').classList.contains('is-free'));
    await expectSelected(page, redSelected, RED_W * RED_H);
    assert.equal(await slider(page, 'Min hue').inputValue(), '170'); assert.equal(await slider(page, 'Max hue').inputValue(), '10');
    assert.equal((await slider(page, 'Min hue').isEnabled()) && (await slider(page, 'Max saturation').isEnabled()), true, 'values are editable');
    assert.equal(await page.getByRole('radio', { name: 'Free exploration' }).isChecked(), true);
    for (let i = 0; i < 3; i++) assert.equal(await isDone(page, 5, i), false, `experiment ${i + 1} is not Done after a restore`);
    await page.getByRole('button', { name: 'Restore V1 fruit greens' }).click();                         // the restore that equals the guided E1 start values still does not count
    await expectSelected(page, 107449, 960000);
    for (let i = 0; i < 3; i++) assert.equal(await isDone(page, 5, i), false);
    await page.close();
  });

  test('S6a two tabs: Reset app data in tab B is not blocked; tab A closes its connection (its list refreshes to empty) and a later Save in A recreates an empty v1 database', async () => {
    const A = await app(); await A.page.locator('#step-5 .saved-item').first().waitFor();
    const B = await app(); await setMode(B.page, 'free'); await B.page.locator('#step-5 .saved-item').first().waitFor();
    await B.page.getByRole('button', { name: /^Reset app data/ }).click(); await B.page.getByRole('alertdialog').getByRole('button', { name: 'Reset data' }).click();
    await B.page.getByText('No saved experiments yet').waitFor({ timeout: 8_000 });
    assert.equal(await B.page.locator('#step-5 .panel--saved .strip--warn').count(), 0, 'tab B: no resetBlocked banner');
    { const d = await dbInfo(B.page); assert.ok(!d.exists || d.count === 0, 'the old records are gone (a refreshed list may re-create an empty v1 database)'); }
    await A.page.bringToFront();
    await A.page.getByText('No saved experiments yet').waitFor({ timeout: 8_000 });                // tab A re-listed after its connection closed (versionchange)
    await setMode(A.page, 'free'); await A.page.locator('#step-5 button[data-sample="fruit-table.png"]').click(); await A.page.locator('#step-5 .work-area').waitFor({ state: 'visible' });
    await A.page.locator('#s5-name').fill('After tab B reset'); await A.page.getByRole('button', { name: 'Save experiment' }).click(); await A.page.locator('#step-5 .saved-item').waitFor();
    const r = await rawRecords(A.page); assert.equal(r.version, 1); assert.deepEqual(r.recs.map((x) => x.name), ['After tab B reset']);
    assert.deepEqual([A.errors.filter((e) => !/Failed to load resource/.test(e)), B.errors.filter((e) => !/Failed to load resource/.test(e))], [[], []]);
  });

  test('S6b two tabs: after Reset app data in tab B, tab A keeps showing the version banner ("This lesson changed in another tab. Reload this page to keep saving.") with its Reload button', async () => {
    const A = await app(); await A.page.locator('#step-5 .saved-item').first().waitFor();
    const B = await app(); await setMode(B.page, 'free'); await B.page.locator('#step-5 .saved-item').first().waitFor();
    await B.page.getByRole('button', { name: /^Reset app data/ }).click(); await B.page.getByRole('alertdialog').getByRole('button', { name: 'Reset data' }).click();
    await B.page.getByText('No saved experiments yet').waitFor({ timeout: 8_000 });
    await A.page.bringToFront(); await A.page.getByText('No saved experiments yet').waitFor({ timeout: 8_000 });
    await A.page.waitForTimeout(1_000);                                                            // observation window: a banner that is shown and removed at once is not a banner
    const banner = A.page.locator('#step-5 .panel--saved .strip');
    assert.equal(await banner.count(), 1, 'the version banner is still on screen after the list refreshed');
    assert.match(await banner.first().innerText(), /This lesson changed in another tab\. Reload this page to keep saving\./);
    await A.page.getByRole('button', { name: 'Reload' }).click();
    await A.page.waitForFunction(() => document.documentElement.dataset.engine === 'ready'); await A.page.locator('#intro-start').waitFor();
  });

  test('A1-A3 the V2 UI lists the three V1 records newest first with date, "% selected", "n of total pixels", "H a-b · S c-d · V e-f" and "(wraps)"; no banner; DB stays v1', async () => {
    const { page, errors } = await app();
    await page.locator('#step-5 .saved-item').first().waitFor();
    assert.equal(await page.locator('#step-5 .panel--saved .strip').count(), 0, 'A1 no banner');
    assert.deepEqual((await dbInfo(page)), { exists: true, count: 3 });
    assert.equal((await rawRecords(page)).version, 1);
    const items = await page.$$eval('#step-5 .saved-item', (is) => is.map((i) => i.innerText.replace(/\s+/g, ' ')));
    assert.equal(items.length, 3);
    assert.match(items[0], /V1 upload no name/); assert.match(items[1], /V1 red wrap/); assert.match(items[2], /V1 fruit greens/);
    assert.match(items[2], /11\.2 % selected/); assert.match(items[2], /107,449 of 960,000 pixels/); assert.match(items[2], /H 45–75 · S 0–255 · V 0–255/);
    assert.match(items[1], /H 170–10 · S 100–255 · V 100–255 \(wraps\)/); assert.doesNotMatch(items[0] + items[2], /\(wraps\)/);
    assert.match(items[0], /H 10–25 · S 50–255 · V 50–255/); assert.match(items[0], /247,200 of 960,000 pixels/);
    for (const i of items) assert.match(i, /\d{4}|\d{1,2}, \d/, 'a date is shown');
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('A3-A5 Restore "V1 fruit greens" (Free, H 45-75, 107,449 of 960,000, restore.done) and "V1 red wrap" (wraps); restoring changes nothing in storage', async () => {
    const { page, errors } = await app({ writeCounter: true });
    await page.getByRole('button', { name: 'Restore V1 fruit greens' }).click();
    await page.waitForFunction(() => document.querySelector('#step-5').classList.contains('is-free'));
    const m = await expectSelected(page, 107449, 960000); assert.match(m.pct, /^11\.2 %/);
    assert.deepEqual([await slider(page, 'Min hue').inputValue(), await slider(page, 'Max hue').inputValue(), await slider(page, 'Min saturation').inputValue(), await slider(page, 'Max value').inputValue()], ['45', '75', '0', '255']);
    assert.match(await page.locator('#toast').innerText(), /Restored "V1 fruit greens"\./);
    assert.match(await page.locator('#step-5 .panel--picture canvas').first().getAttribute('aria-label'), /1200 by 800/);
    await page.getByRole('button', { name: 'Restore V1 red wrap' }).click();
    await expectSelected(page, redSelected, RED_W * RED_H);
    assert.match(await page.locator('#step-5 .range-group .rule-note:not([hidden])').first().innerText(), /Wrap is on/);
    const after = await rawRecords(page); assert.deepEqual(after.recs, seeded, 'A5 every record unchanged');
    assert.deepEqual(await writes(page), []);
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('A6 Delete "V1 red wrap": the dialog opens on Cancel, Cancel keeps it, confirm removes exactly that record, and the list still shows 2 after a reload', async () => {
    const { page } = await app();
    await page.getByRole('button', { name: 'Delete V1 red wrap' }).click(); const dlg = page.getByRole('alertdialog'); await dlg.waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Cancel', 'initial focus on Cancel');
    await dlg.getByRole('button', { name: 'Cancel' }).click(); await dlg.waitFor({ state: 'detached' });
    assert.equal(await page.locator('#step-5 .saved-item').count(), 3);
    await page.getByRole('button', { name: 'Delete V1 red wrap' }).click(); await dlg.waitFor(); await dlg.getByRole('button', { name: 'Delete' }).click();
    await page.waitForFunction(() => document.querySelectorAll('#step-5 .saved-item').length === 2);
    const r = await rawRecords(page); assert.deepEqual(r.recs.map((x) => x.name), ['V1 fruit greens', 'V1 upload no name']);
    assert.deepEqual(r.recs.map((x) => x.id), seeded.filter((x) => x.name !== 'V1 red wrap').map((x) => x.id));
    await page.reload(); await page.waitForFunction(() => document.documentElement.dataset.engine === 'ready'); await reachStep(page, 5);
    await page.waitForFunction(() => document.querySelectorAll('#step-5 .saved-item').length === 2);
    await page.close();
  });

  test('A7 Save in V2 after a restore: a new record with the same 14 keys, schemaVersion 1, appVersion 1.0.0; seeded records unchanged; list shows 3 -> 4 newest first', async () => {
    const { page } = await app();
    await page.getByRole('button', { name: 'Restore V1 fruit greens' }).click(); await expectSelected(page, 107449, 960000);
    await page.locator('#s5-name').fill('V2 resave'); await page.getByRole('button', { name: 'Save experiment' }).click();
    await page.waitForFunction(() => document.querySelectorAll('#step-5 .saved-item').length === 4);
    const r = await rawRecords(page);
    const fresh = r.recs.find((x) => x.name === 'V2 resave');
    assert.ok(fresh && !seeded.some((x) => x.id === fresh.id), 'a new id'); assert.deepEqual(fresh.keys, V1_KEYS); assert.equal(fresh.schemaVersion, 1); assert.equal(fresh.appVersion, '1.0.0');
    for (const sd of seeded) assert.deepEqual(r.recs.find((x) => x.id === sd.id), sd, `${sd.name} unchanged`);
    assert.equal((await page.$$eval('#step-5 .saved-name', (e) => e[0].firstChild.textContent)), 'V2 resave', 'newest first');
    assert.equal(r.version, 1);
    // A8 backward direction: the V1 module reads the V2-saved record
    const h = await ctx.newPage(); await h.goto(`${env.server.url}/__qa/blank.html`);
    const back = await h.evaluate(async (src) => { const v1 = await import(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); const list = await v1.listExperiments(); const rec = await v1.getExperiment(list[0].id); const bmp = await createImageBitmap(rec.image); return { name: list[0].name, n: list.length, w: bmp.width, h: bmp.height }; }, v1Source);
    assert.deepEqual(back, { name: 'V2 resave', n: 4, w: 1200, h: 800 }, 'A8 the V1 module lists and decodes the V2 record');
    await h.close(); await page.close();
  });

  test('A9 Reset app data: the dialog says "All 3 saved experiments", after confirm there is no pixels-to-vision database, the list is empty and the Reset button is hidden', async () => {
    const { page } = await app();
    await setMode(page, 'free');
    await page.getByRole('button', { name: /^Reset app data/ }).click(); const dlg = page.getByRole('alertdialog'); await dlg.waitFor();
    assert.match(await dlg.innerText(), /All 3 saved experiments and their pictures will be removed/);
    await dlg.getByRole('button', { name: 'Reset data' }).click(); await page.getByText('No saved experiments yet').waitFor();
    assert.equal((await dbInfo(page)).exists, false); assert.equal(await page.getByRole('button', { name: /^Reset app data/ }).isVisible(), false);
    await page.close();
  });
});
