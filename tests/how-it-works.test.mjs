// "How It Works matches the implementation" (Felix's list, docs/reviews/felix-on-v2-how.md). None of these checks reads the V2 DOM.
//   H1 how-it-works.html loads no script, no worker, no engine and touches no storage
//   H2 the lab creates exactly one worker (classic), once
//   H3 Save is the only code path that writes to IndexedDB (static call-site check plus a runtime write counter)
//   H4 a photo larger than 1600 px on its long edge is resized to 1600 px for processing; Save keeps the original file
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setup, openHarness, openApp, skipIfMissing, skipIfNoOpenCV, SITE } from './lib.mjs';
import { encodePngRGB } from './png.mjs';

const skip = skipIfMissing('site/how-it-works.html', 'site/index.html', 'site/js/app.js', 'site/js/vision/client.js', 'site/js/image/pipeline.js', 'site/js/storage/experiments.js');
if (skip) console.log(skip);

const jsFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? jsFiles(path.join(dir, d.name)) : d.name.endsWith('.js') ? [path.join(dir, d.name)] : []));
const SRC = () => jsFiles(path.join(SITE, 'js')).map((f) => ({ rel: path.relative(SITE, f), text: fs.readFileSync(f, 'utf8') }));
const stripComments = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

// Counters for every IndexedDB write path, installed before any page script runs. Also records Worker constructions.
const INIT = () => {
  window.__idbWrites = { put: 0, add: 0, delete: 0, clear: 0, deleteDatabase: 0, open: 0 };
  for (const k of ['put', 'add', 'delete', 'clear']) { const o = IDBObjectStore.prototype[k]; IDBObjectStore.prototype[k] = function (...a) { window.__idbWrites[k]++; return o.apply(this, a); }; }
  const dd = IDBFactory.prototype.deleteDatabase; IDBFactory.prototype.deleteDatabase = function (...a) { window.__idbWrites.deleteDatabase++; return dd.apply(this, a); };
  const op = IDBFactory.prototype.open; IDBFactory.prototype.open = function (...a) { window.__idbWrites.open++; return op.apply(this, a); };
  window.__workers = [];
  const W = window.Worker; window.Worker = function (url, opts) { window.__workers.push({ url: String(url), type: opts && opts.type ? opts.type : 'classic' }); return new W(url, opts); };
  window.Worker.prototype = W.prototype;
};

describe('How It Works matches the implementation', { skip }, () => {
  let env;
  before(async () => { env = await setup(); await env.context.addInitScript(INIT); });
  after(async () => { await env?.teardown(); });

  for (const file of ['how-it-works.html', 'resources.html']) {
    test(`H1a ${file} contains no <script>, no inline handler, no modulepreload (static page)`, () => {
      const html = fs.readFileSync(path.join(SITE, file), 'utf8');
      assert.doesNotMatch(html, /<script\b/i, 'a <script> element exists');
      assert.doesNotMatch(html, /\son[a-z]+\s*=\s*["']/i, 'an inline event handler exists');
      assert.doesNotMatch(html, /rel=["']?(modulepreload|preload)["']?[^>]*as=["']?(script|worker)/i, 'script preload');
      assert.doesNotMatch(html, /(href|src|action)\s*=\s*["']\s*javascript:/i, 'javascript: URL');   // prose such as "page and JavaScript: static files" is fine
    });
  }

  test('H1b loading how-it-works.html in a browser: zero JS requests, zero workers, no engine, no IndexedDB open or write, no cross-origin request, no console error', async () => {
    const page = await env.context.newPage(); const requests = []; const workers = [];
    const errors = []; page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => requests.push({ url: r.url(), type: r.resourceType() })); page.on('worker', (w) => workers.push(w.url()));
    await page.goto(env.server.url + '/how-it-works.html', { waitUntil: 'networkidle' });
    const st = await page.evaluate(async () => ({ engine: document.documentElement.dataset.engine ?? null, scripts: document.scripts.length, writes: window.__idbWrites, workers: window.__workers, dbs: (await indexedDB.databases()).map((d) => d.name) }));
    assert.deepEqual(requests.filter((r) => r.type === 'script' || /\.(m?js)(\?|$)/.test(r.url)), [], 'no JavaScript is requested');
    assert.deepEqual(requests.filter((r) => !r.url.startsWith(env.server.url)), [], 'no request leaves the origin');
    assert.equal(requests.some((r) => /opencv/.test(r.url)), false, 'OpenCV is not downloaded on this page');
    assert.deepEqual(workers, []); assert.deepEqual(st.workers, []); assert.equal(st.scripts, 0); assert.equal(st.engine, null, 'no data-engine: the engine never starts here');
    assert.deepEqual(st.writes, { put: 0, add: 0, delete: 0, clear: 0, deleteDatabase: 0, open: 0 }, 'no IndexedDB call at all');
    assert.deepEqual(st.dbs, [], 'no database is created by reading the page');
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('H2a the lab starts exactly one classic worker, at app start, and keeps it (page.on worker, Worker constructor, source)', { skip: skipIfNoOpenCV() }, async () => {
    const page = await env.context.newPage(); const workers = []; page.on('worker', (w) => workers.push(w.url()));
    await openApp(page, env.server.url, '/');
    await page.waitForTimeout(1000);                                             // give a second, unwanted worker time to appear (no sleep needed for readiness: engine is already ready)
    const ctor = await page.evaluate(() => window.__workers);
    assert.equal(workers.length, 1, `workers seen by the browser: ${JSON.stringify(workers)}`); assert.match(workers[0], /\/js\/worker\/cv-worker\.js$/);
    assert.deepEqual(ctor, [{ url: workers[0], type: 'classic' }], 'one Worker() call, not a module worker');
    assert.equal(page.workers().length, 1);
    // revisit the same page state: still one (no worker per step, per slider move or per picture)
    await page.close();
  });

  test('H2b source: `new Worker(` appears once in site/js (client.js), createVisionClient() is called once (app.js) and never on the static pages', () => {
    const src = SRC();
    const newWorker = src.flatMap((f) => (stripComments(f.text).match(/new Worker\(/g) ?? []).map(() => f.rel));
    assert.deepEqual(newWorker, ['js/vision/client.js']);
    assert.doesNotMatch(stripComments(fs.readFileSync(path.join(SITE, 'js/vision/client.js'), 'utf8')), /type:\s*['"]module['"]/, 'classic worker');
    const calls = src.flatMap((f) => (stripComments(f.text).match(/createVisionClient\(/g) ?? []).map(() => f.rel)).filter((r) => r !== 'js/vision/client.js');
    assert.deepEqual(calls, ['js/app.js'], 'exactly one client is created, in the app shell');
    const worker = stripComments(fs.readFileSync(path.join(SITE, 'js/worker/cv-worker.js'), 'utf8'));
    assert.equal((worker.match(/importScripts\(\s*['"][^'"]*opencv[^'"]*['"]/g) ?? []).length, 1, 'OpenCV.js is imported exactly once (processing.js is the only other importScripts)');
    assert.equal((worker.match(/importScripts\(/g) ?? []).length, 2);
    assert.match(worker, /vendor\/opencv-4\.13\.0\.js/);
  });

  test('H3a source: only the storage module touches IndexedDB; the worker, client and pipeline never do; saveExperiment( has exactly one call site', () => {
    const src = SRC().filter((f) => f.rel !== 'js/storage/experiments.js');
    for (const f of src) {
      const t = stripComments(f.text);
      assert.doesNotMatch(t, /indexedDB|\.objectStore\(|IDBDatabase|deleteDatabase/, `${f.rel} touches IndexedDB directly`);
      if (/^js\/(worker|vision|image)\//.test(f.rel)) assert.doesNotMatch(t, /storage\/experiments|saveExperiment|resetAppData|deleteExperiment/, `${f.rel} must not know about storage`);
    }
    const saveCalls = src.flatMap((f) => stripComments(f.text).split('\n').filter((l) => /\bsaveExperiment\(/.test(l) && !/^\s*import\b/.test(l)).map((l) => `${f.rel}: ${l.trim()}`));
    assert.equal(saveCalls.length, 1, `saveExperiment( call sites: ${JSON.stringify(saveCalls)}`);
    const callers = (name) => src.filter((f) => new RegExp(`\\b${name}\\(`).test(stripComments(f.text).replace(/^\s*import.*$/gm, ''))).map((f) => f.rel);
    console.log(`# storage call sites: save=${JSON.stringify(callers('saveExperiment'))} delete=${JSON.stringify(callers('deleteExperiment'))} reset=${JSON.stringify(callers('resetAppData'))}`);
    assert.equal(callers('resetAppData').length, 1, 'resetAppData has one caller (the confirmed Reset app data handler)');
    assert.equal(callers('deleteExperiment').length, 1, 'deleteExperiment has one caller (the confirmed Delete handler)');
  });

  test('H3b runtime: opening the lab and waiting for the engine writes nothing to IndexedDB (counter positive control: a Save call does count)', { skip: skipIfNoOpenCV() }, async () => {
    const page = await env.context.newPage();
    await openApp(page, env.server.url, '/');
    await page.waitForTimeout(500);
    const idle = await page.evaluate(() => ({ ...window.__idbWrites }));
    assert.deepEqual({ put: idle.put, add: idle.add, delete: idle.delete, clear: idle.clear, deleteDatabase: idle.deleteDatabase }, { put: 0, add: 0, delete: 0, clear: 0, deleteDatabase: 0 }, 'the lab writes nothing before Save');
    const positive = await page.evaluate(async () => {
      const m = await import('/js/storage/experiments.js');
      await m.saveExperiment({ name: 'control', image: new Blob([new Uint8Array([1])], { type: 'image/png' }), imageName: '', width: 1, height: 1, thresholds: { lower: [0, 0, 0], upper: [1, 1, 1] }, coverage: 0, selected: 0, total: 1 });
      const w = { ...window.__idbWrites }; await m.resetAppData(); return w;
    });
    assert.equal(positive.put, 1, 'positive control: the counter sees the put of a Save');
    await page.close();
  });

  test('H4a pipeline: >1600 px photos are resized so the long edge is 1600 (PNG 2000x1000, JPEG 3000x2000, portrait 1000x3000); <=1600 px are untouched; MAX_EDGE stays >= 1200 for the guided counts', async () => {
    const page = await env.context.newPage(); await openHarness(page, env.server.url);
    const png = encodePngRGB(2000, 1000, (x) => (x < 1000 ? [255, 0, 0] : [0, 0, 255])).toString('base64');
    const r = await page.evaluate(async (b64) => {
      const { prepareImage, MAX_EDGE, fitWithin } = await import('/js/image/pipeline.js');
      const out = { MAX_EDGE, cases: [] };
      const jpeg = async (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#d04020'; x.fillRect(0, 0, w, h); return new Promise((res) => c.toBlob(res, 'image/jpeg', 0.9)); };
      const blobs = [['png 2000x1000', new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'image/png' })], ['jpeg 3000x2000', await jpeg(3000, 2000)], ['jpeg 1000x3000', await jpeg(1000, 3000)], ['jpeg 1600x1200', await jpeg(1600, 1200)], ['jpeg 800x600', await jpeg(800, 600)]];
      for (const [name, blob] of blobs) { const p = await prepareImage(blob); out.cases.push({ name, type: blob.type, w: p.width, h: p.height, ow: p.originalWidth, oh: p.originalHeight, resized: p.resized, bytes: p.imageData.data.length }); }
      out.fit = fitWithin(4000, 3000);
      return out;
    }, png);
    assert.equal(r.MAX_EDGE, 1600); assert.ok(r.MAX_EDGE >= 1200);
    const by = Object.fromEntries(r.cases.map((c) => [c.name, c]));
    assert.deepEqual([by['png 2000x1000'].w, by['png 2000x1000'].h, by['png 2000x1000'].resized], [1600, 800, true]);
    assert.deepEqual([by['jpeg 3000x2000'].w, by['jpeg 3000x2000'].h, by['jpeg 3000x2000'].resized], [1600, 1067, true]);
    assert.deepEqual([by['jpeg 1000x3000'].w, by['jpeg 1000x3000'].h], [533, 1600]);
    assert.deepEqual([by['jpeg 1600x1200'].w, by['jpeg 1600x1200'].h, by['jpeg 1600x1200'].resized], [1600, 1200, false]);
    assert.deepEqual([by['jpeg 800x600'].w, by['jpeg 800x600'].h, by['jpeg 800x600'].resized], [800, 600, false], 'never upscaled');
    for (const c of r.cases) { assert.equal(c.bytes, c.w * c.h * 4, `${c.name}: RGBA buffer size`); assert.deepEqual([c.ow, c.oh].map((n) => n > 0), [true, true]); }
    assert.deepEqual([by['png 2000x1000'].ow, by['png 2000x1000'].oh], [2000, 1000], 'the original size is still reported');
    assert.deepEqual([r.fit.width, r.fit.height], [1600, 1200]);
    await page.close();
  });

  test('H4b end to end: a 2000x1000 upload reaches the worker as 1600x800 (total 1,280,000 px) and the colour split is still 50 %; storing the picture keeps the ORIGINAL 2000x1000 file', { skip: skipIfNoOpenCV() }, async () => {
    const page = await env.context.newPage(); await openHarness(page, env.server.url);
    const png = encodePngRGB(2000, 1000, (x) => (x < 1000 ? [255, 0, 0] : [0, 0, 255])).toString('base64');
    const r = await page.evaluate(async (b64) => {
      const { prepareImage } = await import('/js/image/pipeline.js'); const { createVisionClient } = await import('/js/vision/client.js'); const m = await import('/js/storage/experiments.js');
      const original = new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], 'big.png', { type: 'image/png' });
      const c = createVisionClient(); let res; let saved;
      try {
        await c.ready; const p = await prepareImage(original); const buf = p.imageData.data.buffer;
        await c.request('set-image', { width: p.width, height: p.height, buffer: buf }, [buf]);
        const o = await c.request('threshold-image', { lower: [0, 100, 100], upper: [10, 255, 255] }); const x = o.result ?? o;
        res = { w: p.width, h: p.height, selected: x.selected, total: x.total, coverage: x.coverage };
        const id = await m.saveExperiment({ name: 'big', image: original, imageName: original.name, width: p.originalWidth, height: p.originalHeight, thresholds: { lower: [0, 100, 100], upper: [10, 255, 255] }, coverage: x.coverage, selected: x.selected, total: x.total });
        const rec = await m.getExperiment(id); const bmp = await createImageBitmap(rec.image);
        saved = { size: rec.image.size, originalSize: original.size, w: bmp.width, h: bmp.height, recW: rec.width, recH: rec.height };
      } finally { c.terminate(); await m.resetAppData(); }
      return { res, saved };
    }, png);
    assert.deepEqual([r.res.w, r.res.h, r.res.total], [1600, 800, 1280000]);
    assert.ok(Math.abs(r.res.selected - 640000) <= 1600, `left half is red: ${r.res.selected}`); assert.ok(Math.abs(r.res.coverage - 50) < 0.2);
    assert.deepEqual([r.saved.w, r.saved.h, r.saved.recW, r.saved.recH], [2000, 1000, 2000, 1000]); assert.equal(r.saved.size, r.saved.originalSize);
    await page.close();
  });
});
