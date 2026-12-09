// Module-level tests: vision/client.js + worker/cv-worker.js + worker/processing.js against the pinned contracts.
// Skips (with a message) while any of the three files or OpenCV is missing.
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setup, openHarness, skipIfMissing, skipIfNoOpenCV, REPO_ROOT } from './lib.mjs';
import { encodePngRGB, BANDS, countWhere } from './png.mjs';

const skip = skipIfMissing('site/js/vision/client.js', 'site/js/worker/cv-worker.js', 'site/js/worker/processing.js') || skipIfNoOpenCV();
if (skip) console.log(skip);

// Mirror of the skill table (docs/01 HSV reference). Always used; hsv-reference.json (Iris) is used additionally when present.
const INLINE = [
  ['red', [255, 0, 0], [0, 255, 255], 0], ['orange', [255, 128, 0], [15, 255, 255], 1], ['yellow', [255, 255, 0], [30, 255, 255], 0],
  ['green', [0, 255, 0], [60, 255, 255], 0], ['cyan', [0, 255, 255], [90, 255, 255], 0], ['blue', [0, 0, 255], [120, 255, 255], 0],
  ['magenta', [255, 0, 255], [150, 255, 255], 0], ['white', [255, 255, 255], [0, 0, 255], 0], ['gray', [128, 128, 128], [0, 0, 128], 0], ['black', [0, 0, 0], [0, 0, 0], 0],
].map(([name, rgb, hsv, tol]) => ({ name, rgb, hsv, tol }));

describe('worker + client + processing', { skip }, () => {
  let env;
  before(async () => {
    env = await setup(); await openHarness(env.page, env.server.url);
    await env.page.evaluate(async () => {
      const { createVisionClient } = await import('/js/vision/client.js');
      window.__t0 = performance.now();
      window.__c = createVisionClient();
      window.__pick = (r) => {   // tolerate {result:{...}} or flat results; wrap transferred buffers (cv-worker posts maskBuffer/isolatedBuffer)
        const o = r && r.result !== undefined ? r.result : r;
        if (o && o.maskBuffer && !o.mask) { o.mask = new Uint8Array(o.maskBuffer); o.isolated = new Uint8ClampedArray(o.isolatedBuffer); }
        return o;
      };
    });
  });
  after(async () => { await env?.teardown(); });
  const ev = (fn, arg) => env.page.evaluate(fn, arg);

  test('W1 client.ready resolves with an init time (engine starts once)', async () => {
    const r = await ev(async () => { const x = await window.__c.ready; return { ms: x.ms }; });
    assert.equal(typeof r.ms, 'number'); assert.ok(r.ms > 0 && r.ms < 30_000, `ms=${r.ms}`);
  });

  test('W2 requests made before ready are queued and answered', async () => {
    const r = await ev(async () => {
      const { createVisionClient } = await import('/js/vision/client.js');
      const c = createVisionClient(); const p = c.request('convert-pixel', { rgb: [255, 0, 0] });   // no await on ready
      const out = window.__pick(await p); c.terminate(); return out.hsv;
    });
    assert.deepEqual(r, [0, 255, 255]);
  });

  test('W3 convert-pixel: inline reference colors (RGB -> BGR and HSV)', async () => {
    const got = await ev(async (rows) => Promise.all(rows.map(async (f) => window.__pick(await window.__c.request('convert-pixel', { rgb: f.rgb })))), INLINE);
    INLINE.forEach((f, i) => {
      const bgr = [f.rgb[2], f.rgb[1], f.rgb[0]];
      assert.deepEqual(got[i].bgr, bgr, `${f.name} bgr`);
      f.hsv.forEach((v, k) => assert.ok(Math.abs(got[i].hsv[k] - v) <= f.tol, `${f.name} hsv[${k}] got ${got[i].hsv} expected ${f.hsv}`));
    });
  });

  const jsonPath = path.join(REPO_ROOT, 'tests/fixtures/hsv-reference.json');
  test('W4 convert-pixel: tests/fixtures/hsv-reference.json (Iris)', { skip: fs.existsSync(jsonPath) ? false : 'SKIP: tests/fixtures/hsv-reference.json not written yet' }, async () => {
    const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    const rows = (Array.isArray(raw) ? raw : raw.colors ?? raw.fixtures ?? raw.entries ?? []).filter((r) => r.rgb && r.hsv);
    assert.ok(rows.length >= 10, `expected >=10 usable rows with rgb+hsv, got ${rows.length} (schema mismatch? report to Iris)`);
    const got = await ev(async (rs) => Promise.all(rs.map(async (f) => window.__pick(await window.__c.request('convert-pixel', { rgb: f.rgb })))), rows);
    rows.forEach((f, i) => {
      const tol = f.tol ?? f.tolerance ?? 0;
      f.hsv.forEach((v, k) => assert.ok(Math.abs(got[i].hsv[k] - v) <= tol, `${f.name ?? f.rgb}: hsv got ${got[i].hsv} expected ${f.hsv} (+-${tol})`));
      if (f.bgr) assert.deepEqual(got[i].bgr, f.bgr, `${f.name ?? f.rgb} bgr`);
    });
  });

  test('W5 hsv-to-color round trips the pure hues (HSV -> RGB/BGR)', async () => {
    const got = await ev(async () => window.__pick(await window.__c.request('hsv-to-color', { hsv: [60, 255, 255] })));
    assert.deepEqual(got.rgb, [0, 255, 0]); assert.deepEqual(got.bgr, [0, 255, 0]);
  });

  test('W6 threshold-pixel: pass/fail per channel, 255 or 0, red wrap, S/V min>max selects nothing', async () => {
    const run = (hsv, lower, upper) => ev(async (a) => window.__pick(await window.__c.request('threshold-pixel', a)), { hsv, lower, upper });
    let r = await run([60, 200, 200], [50, 100, 100], [70, 255, 255]);
    assert.equal(r.pass, true); assert.equal(r.maskValue, 255); assert.deepEqual(r.checks, { h: true, s: true, v: true });
    r = await run([60, 200, 200], [70, 100, 100], [80, 255, 255]);
    assert.equal(r.pass, false); assert.equal(r.maskValue, 0); assert.equal(r.checks.h, false);
    for (const h of [0, 5, 175, 179]) assert.equal((await run([h, 255, 255], [170, 100, 100], [10, 255, 255])).maskValue, 255, `wrap H=${h}`);
    assert.equal((await run([90, 255, 255], [170, 100, 100], [10, 255, 255])).maskValue, 0, 'wrap excludes H=90');
    assert.equal((await run([60, 200, 200], [50, 250, 100], [70, 100, 255])).checks.s, false, 'S min>max selects nothing');
    assert.equal((await run([60, 100, 100], [60, 100, 100], [60, 100, 100])).maskValue, 255, 'bounds are inclusive');
  });

  test('W7 threshold-image on a synthetic PNG (decoded like an upload): exact coverage, binary mask, sizes', async () => {
    const { W, H, pixelAt } = BANDS; const png = encodePngRGB(W, H, pixelAt);
    const expected = {
      green: countWhere(W, H, pixelAt, (p) => p[0] === 0 && p[1] === 255), orange: countWhere(W, H, pixelAt, (p) => p[0] === 255 && p[1] === 128),
      white: countWhere(W, H, pixelAt, (p) => p[0] === 255 && p[1] === 255 && p[2] === 255),
    };
    const r = await ev(async ({ b64, W, H }) => {
      const bmp = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'image/png' }));
      const ctx = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d'); ctx.drawImage(bmp, 0, 0);
      const rgba = ctx.getImageData(0, 0, bmp.width, bmp.height).data;
      await window.__c.request('set-image', { width: W, height: H, buffer: rgba.buffer }, [rgba.buffer]);
      const sum = async (lower, upper) => {
        const o = window.__pick(await window.__c.request('threshold-image', { lower, upper }));
        const vals = [...new Set(o.mask)].sort((a, b) => a - b);
        // isolated: selected pixel keeps color+alpha 255, unselected has alpha 0
        let badIso = 0; for (let i = 0; i < o.mask.length; i++) { const a = o.isolated[i * 4 + 3]; if ((o.mask[i] === 255) !== (a === 255)) badIso++; }
        return { selected: o.selected, total: o.total, coverage: o.coverage, maskLen: o.mask.length, isoLen: o.isolated.length, vals, badIso };
      };
      return { green: await sum([50, 100, 100], [70, 255, 255]), orange: await sum([10, 100, 100], [20, 255, 255]), white: await sum([0, 0, 200], [179, 30, 255]), none: await sum([0, 0, 0], [0, 0, 0]) };
    }, { b64: png.toString('base64'), W, H });
    assert.equal(r.green.selected, expected.green); assert.equal(r.orange.selected, expected.orange); assert.equal(r.white.selected, expected.white);
    assert.ok(Math.abs(r.green.coverage - 25) < 0.5 && Math.abs(r.orange.coverage - 40) < 0.5 && Math.abs(r.white.coverage - 35) < 0.5, JSON.stringify([r.green.coverage, r.orange.coverage, r.white.coverage]));
    for (const k of ['green', 'orange', 'white']) {
      assert.equal(r[k].total, W * H); assert.equal(r[k].maskLen, W * H); assert.equal(r[k].isoLen, W * H * 4);
      assert.deepEqual(r[k].vals, [0, 255]); assert.equal(r[k].badIso, 0, `${k}: isolated alpha must match mask`);
    }
  });

  test('W8 hue wrap on an image: red at H=0 and H=175 are both selected by lower.h > upper.h', async () => {
    const r = await ev(async () => {
      // 4 pixels: H0 red, H175 (R=255,G=0,B=~21), blue, green. Built in RGBA directly.
      const px = [[255, 0, 0], [255, 0, 21], [0, 0, 255], [0, 255, 0]];
      const rgba = new Uint8ClampedArray(px.flatMap((p) => [...p, 255]));
      await window.__c.request('set-image', { width: 4, height: 1, buffer: rgba.buffer }, [rgba.buffer]);
      const o = window.__pick(await window.__c.request('threshold-image', { lower: [170, 100, 100], upper: [10, 255, 255] }));
      const one = window.__pick(await window.__c.request('threshold-image', { lower: [0, 100, 100], upper: [10, 255, 255] }));
      return { wrap: [...o.mask], single: [...one.mask], coverage: o.coverage };
    });
    assert.deepEqual(r.wrap, [255, 255, 0, 0]); assert.deepEqual(r.single, [255, 0, 0, 0]); assert.equal(r.coverage, 50);
  });

  test('W9 latest(): superseded requests on one channel resolve null, the newest resolves a result', async () => {
    const r = await ev(async () => {
      const outs = await Promise.all([1, 2, 3, 4, 5].map((h) => window.__c.latest('px', 'convert-pixel', { rgb: [h * 10, 0, 0] })));
      return outs.map((o) => (o === null ? null : window.__pick(o).rgb));
    });
    assert.equal(r[4]?.[0], 50, 'newest must resolve'); assert.ok(r.slice(0, 4).every((x) => x === null), `older must be null: ${JSON.stringify(r)}`);
  });

  test('W10 memory soak: 1600x1200, 200 threshold jobs, heap flat after warm-up (stats message)', async () => {
    const r = await ev(async () => {
      const W = 1600, H = 1200, rgba = new Uint8ClampedArray(W * H * 4);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; rgba[i] = (x * 255 / W) | 0; rgba[i + 1] = (y * 255 / H) | 0; rgba[i + 2] = ((x + y) * 255 / (W + H)) | 0; rgba[i + 3] = 255; }
      await window.__c.request('set-image', { width: W, height: H, buffer: rgba.buffer }, [rgba.buffer]);
      const heap = async () => window.__pick(await window.__c.stats()).heapBytes;
      const job = (i) => window.__c.request('threshold-image', { lower: [i % 90, 30, 30], upper: [90 + (i % 89), 255, 255] });
      for (let i = 0; i < 20; i++) await job(i);
      const warm = await heap();
      for (let i = 20; i < 200; i++) await job(i);
      return { warm, end: await heap() };
    });
    assert.ok(r.warm > 0, 'stats must report heapBytes');
    assert.ok(r.end <= r.warm, `heap grew after warm-up: ${r.warm} -> ${r.end} bytes`);
  });

  test('W11 responsiveness: main-thread frame gaps stay small while thresholding the 1600x1200 image', async () => {
    const r = await ev(async () => {
      let max = 0, last = performance.now(), run = true;
      const tick = (t) => { max = Math.max(max, t - last); last = t; if (run) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
      for (let i = 0; i < 30; i++) await window.__c.request('threshold-image', { lower: [i, 30, 30], upper: [100 + i, 255, 255] });
      run = false; return { maxGapMs: Math.round(max) };
    });
    // Budget is generous (headless CI); the point is "not blocked for seconds". Tighten after the first measured baseline.
    assert.ok(r.maxGapMs < 250, `max rAF gap ${r.maxGapMs} ms`);
  });

  test('W12 no console or page errors during the whole module run', () => { assert.deepEqual(env.consoleErrors, []); });
});
