// Version 2 engine regressions: the numbers the guided lesson prints, checked through the REAL worker (client.js -> cv-worker.js ->
// processing.js -> OpenCV.js 4.13.0). Expected values come from Iris's runs: docs/reviews/iris-v2-numbers.md (sections 1-5),
// docs/reviews/iris-on-v2-copy.md (I2-04, I2-14) and felix-on-v2-how.md (SVG-2). No V2 DOM is used: only the worker contract.
// Stage 5 samples are loaded the way the app loads them: fetch('/samples/...') -> prepareImage() -> set-image.
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, openHarness, skipIfMissing, skipIfNoOpenCV } from './lib.mjs';

const skip = skipIfMissing('site/js/vision/client.js', 'site/js/worker/cv-worker.js', 'site/js/worker/processing.js', 'site/js/image/pipeline.js',
  'site/samples/fruit-table.png', 'site/samples/autumn-garden.png') || skipIfNoOpenCV();
if (skip) console.log(skip);

// [name, rgb, bgr, hsv]   (iris-v2-numbers.md section 1, 2.1, 2.2, 2.3)
const STAGE2 = [
  ['intro orange', [255, 128, 0], [0, 128, 255], [15, 255, 255]],
  ['pure red', [255, 0, 0], [0, 0, 255], [0, 255, 255]],
  ['pink', [255, 128, 128], [128, 128, 255], [0, 127, 255]],
  ['dark red', [128, 0, 0], [0, 0, 128], [0, 255, 128]],
  ['muted dark red', [128, 64, 64], [64, 64, 128], [0, 128, 128]],
  ['light pink', [255, 200, 200], [200, 200, 255], [0, 55, 255]],
  ['soft pink', [255, 180, 180], [180, 180, 255], [0, 75, 255]],
  ['gray-red (dusty rose)', [160, 100, 100], [100, 100, 160], [0, 96, 160]],
  ['maroon', [90, 30, 30], [30, 30, 90], [0, 170, 90]],
  ['medium red', [200, 0, 0], [0, 0, 200], [0, 255, 200]],
  ['lit red apple', [220, 40, 40], [40, 40, 220], [0, 209, 220]],
  ['shaded apple, warm bounce', [120, 30, 20], [20, 30, 120], [3, 213, 120]],
  ['shaded apple, warmer', [140, 45, 30], [30, 45, 140], [4, 200, 140]],
  ['shaded apple, cool tint (red wraps to H 176)', [110, 30, 40], [40, 30, 110], [176, 185, 110]],
  ['pipeline.svg ellipse #1fa84a (Felix SVG-2)', [0x1f, 0xa8, 0x4a], [0x4a, 0xa8, 0x1f], [69, 208, 168]],
  ['illustration N, pale beige (I2-14)', [232, 219, 199], [199, 219, 232], [18, 36, 232]],
  ['S 60 swatch, red at V 128', [128, 98, 98], [98, 98, 128], [0, 60, 128]],
  ['formula example from 3.7', [200, 50, 100], [100, 50, 200], [170, 191, 200]],
];
// stage 3 experiment 1: H sweep at S 255, V 255 -> rgb (section 3.1)
const HUE = [[0, [255, 0, 0]], [15, [255, 128, 0]], [30, [255, 255, 0]], [45, [127, 255, 0]], [60, [0, 255, 0]], [90, [0, 255, 255]], [105, [0, 127, 255]],
  [120, [0, 0, 255]], [135, [128, 0, 255]], [150, [255, 0, 255]], [165, [255, 0, 127]], [175, [255, 0, 42]], [179, [255, 0, 8]]];
// experiment 2: S sweep at H 60, V 255 (3.2); experiment 3: V sweep at H 60, S 255 (3.3); experiment 4: S sweep at H 60, V 128 (3.4)
const SAT_V255 = [[255, [0, 255, 0]], [192, [63, 255, 63]], [128, [127, 255, 127]], [64, [191, 255, 191]], [30, [225, 255, 225]], [0, [255, 255, 255]]];
const VAL_S255 = [[255, [0, 255, 0]], [192, [0, 192, 0]], [128, [0, 128, 0]], [64, [0, 64, 0]], [30, [0, 30, 0]], [0, [0, 0, 0]]];
const SAT_V128 = [[255, [0, 128, 0]], [192, [32, 128, 32]], [128, [64, 128, 64]], [64, [96, 128, 96]], [30, [113, 128, 113]], [0, [128, 128, 128]]];
// experiment 5, second half: S 60 at V 128 (3.6), H 0 / 60 / 120
const S60_V128 = [[0, [128, 98, 98]], [60, [98, 128, 98]], [120, [98, 98, 128]]];
const S30_V128 = [[0, [128, 113, 113]], [60, [113, 128, 113]], [120, [113, 113, 128]]];

// stage 4: fixed orange pixel, inclusive bounds (section 4). [label, lower, upper, maskValue, {h,s,v}]
const PIXEL = [15, 255, 255];
const STAGE4 = [
  ['E1 step 1: H 0-30', [0, 0, 0], [30, 255, 255], 255, { h: true, s: true, v: true }],
  ['E1 step 2: min H 20', [20, 0, 0], [30, 255, 255], 0, { h: false, s: true, v: true }],
  ['E1 step 3: back to min H 0', [0, 0, 0], [30, 255, 255], 255, { h: true, s: true, v: true }],
  ['E1 step 4: max V 200', [0, 0, 0], [30, 255, 200], 0, { h: true, s: true, v: false }],
  ['boundary: min H 15 is inclusive', [15, 0, 0], [30, 255, 255], 255, { h: true, s: true, v: true }],
  ['boundary: min H 16 excludes', [16, 0, 0], [30, 255, 255], 0, { h: false, s: true, v: true }],
  ['boundary: max V 254 excludes', [0, 0, 0], [30, 255, 254], 0, { h: true, s: true, v: false }],
  ['boundary: max V 255 passes', [0, 0, 0], [30, 255, 255], 255, { h: true, s: true, v: true }],
];

// stage 5 (fruit table 1200 x 800 = 960,000 px, not downscaled). [label, lower, upper, selected, pct one decimal]
const TOTAL = 960000;
const FRUIT = [
  ['a start: H 45-75', [45, 0, 0], [75, 255, 255], 107449, '11.2', 11.19],
  ['b hue only: H 10-20', [10, 0, 0], [20, 255, 255], 485869, '50.6', 50.61],
  ['c min S 60 (hue restored)', [45, 60, 0], [75, 255, 255], 65671, '6.8', 6.84],
  ['d min V 150 (hue restored)', [45, 0, 150], [75, 255, 255], 63816, '6.6', 6.65],
  ['I2-04 no reset: H 10-20 then min S 60 (wrong start)', [10, 60, 0], [20, 255, 255], 63177, '6.6', 6.58],
  ['I2-04 no reset: H 10-20 then min V 150 (wrong start)', [10, 0, 150], [20, 255, 255], 475028, '49.5', 49.48],
  ['bonus: H 10-20, min S 100', [10, 100, 0], [20, 255, 255], 62912, '6.6', 6.55],
  ['free preset: H 45-75, S 100-255, V 40-255', [45, 100, 40], [75, 255, 255], 64833, '6.8', 6.75],
];
const AUTUMN = [['free preset: H 10-20, S 150-255, V 150-255', [10, 150, 150], [20, 255, 255], 181583, '18.9', 18.92]];
const ILLUSTRATION = { rule: { lower: [10, 100, 100], upper: [20, 255, 255] },
  cells: [['O', [255, 128, 0], 255], ['R', [255, 0, 0], 0], ['G', [0, 255, 0], 0], ['B', [0, 0, 255], 0], ['N', [232, 219, 199], 0]] };

describe('V2 engine numbers (Iris) through the real worker', { skip }, () => {
  let env;
  before(async () => {
    env = await setup(); await openHarness(env.page, env.server.url);
    await env.page.evaluate(async () => {
      const { createVisionClient } = await import('/js/vision/client.js');
      window.__c = createVisionClient();
      window.__pick = (r) => {
        const o = r && r.result !== undefined ? r.result : r;
        if (o && o.maskBuffer && !o.mask) { o.mask = new Uint8Array(o.maskBuffer); o.isolated = new Uint8ClampedArray(o.isolatedBuffer); }
        return o;
      };
      await window.__c.ready;
    });
  });
  after(async () => { await env?.teardown(); });
  const ev = (fn, arg) => env.page.evaluate(fn, arg);

  test('N1 stage 2 and intro: BGR and HSV of every example the lesson prints (exact, no tolerance)', async () => {
    const got = await ev(async (rows) => Promise.all(rows.map(async (r) => window.__pick(await window.__c.request('convert-pixel', { rgb: r[1] })))), STAGE2);
    STAGE2.forEach(([name, , bgr, hsv], i) => {
      assert.deepEqual(got[i].bgr, bgr, `${name}: BGR`);
      assert.deepEqual(got[i].hsv, hsv, `${name}: HSV`);
    });
  });

  test('N2 stage 2 discovery: red, pink, dark red, muted dark red all have H 0 while the BGR numbers differ', async () => {
    const rows = STAGE2.filter((r) => ['pure red', 'pink', 'dark red', 'muted dark red', 'light pink', 'gray-red (dusty rose)', 'maroon'].includes(r[0]));
    assert.equal(rows.length, 7);
    assert.ok(rows.every((r) => r[3][0] === 0), 'every example keeps H 0');
    assert.equal(new Set(rows.map((r) => r[2].join())).size, 7, 'all BGR triples differ');
    // I2-08: BGR "numbers all moved" is false for some pairs; pin the facts so the copy cannot overclaim again
    const red = STAGE2.find((r) => r[0] === 'pure red')[2]; const pink = STAGE2.find((r) => r[0] === 'pink')[2];
    assert.equal(red[2], pink[2], 'pure red to pink keeps the R channel at 255');
  });

  test('N3 stage 3 hsv-to-color: hue sweep, S sweep at V 255, V sweep at S 255, S sweep at V 128 (rgb and bgr)', async () => {
    const jobs = [
      ...HUE.map(([h, rgb]) => ({ hsv: [h, 255, 255], rgb })), ...SAT_V255.map(([s, rgb]) => ({ hsv: [60, s, 255], rgb })),
      ...VAL_S255.map(([v, rgb]) => ({ hsv: [60, 255, v], rgb })), ...SAT_V128.map(([s, rgb]) => ({ hsv: [60, s, 128], rgb })),
      ...S60_V128.map(([h, rgb]) => ({ hsv: [h, 60, 128], rgb })), ...S30_V128.map(([h, rgb]) => ({ hsv: [h, 30, 128], rgb })),
    ];
    const got = await ev(async (js) => Promise.all(js.map(async (j) => window.__pick(await window.__c.request('hsv-to-color', { hsv: j.hsv })))), jobs);
    jobs.forEach((j, i) => {
      assert.deepEqual(got[i].rgb, j.rgb, `hsv ${j.hsv}: rgb`);
      assert.deepEqual(got[i].bgr, [...j.rgb].reverse(), `hsv ${j.hsv}: bgr is rgb reversed`);
    });
  });

  test('N4 stage 3: S 0 gives white at V 255, gray at V 128, black at V 0, for EVERY hue 0-179 (hue means nothing at S 0)', async () => {
    const r = await ev(async () => {
      const bad = [];
      for (let h = 0; h < 180; h++) {
        for (const [v, want] of [[255, 255], [128, 128], [0, 0]]) {
          const o = window.__pick(await window.__c.request('hsv-to-color', { hsv: [h, 0, v] }));
          if (!o.rgb.every((c) => c === want)) bad.push(`H${h} V${v}: ${o.rgb}`);
        }
      }
      return bad;
    });
    assert.deepEqual(r, []);
  });

  test('N5 stage 3 E5 (S 60 vs S 30): at V 128 the channel spread is 30 (S 60) and 15 (S 30) for every hue', async () => {
    const r = await ev(async () => {
      const out = {};
      for (const s of [30, 60]) {
        const spreads = new Set();
        for (let h = 0; h < 180; h += 3) { const { rgb } = window.__pick(await window.__c.request('hsv-to-color', { hsv: [h, s, 128] })); spreads.add(Math.max(...rgb) - Math.min(...rgb)); }
        out[s] = [...spreads];
      }
      return out;
    });
    assert.deepEqual(r[60], [30]); assert.deepEqual(r[30], [15]);
  });

  test('N6 stage 4: fixed pixel BGR 0,128,255 = HSV 15,255,255; threshold-pixel gives 255, 0, 255, 0 for E1 steps 1-4, plus inclusive boundaries', async () => {
    const px = await ev(async () => window.__pick(await window.__c.request('convert-pixel', { rgb: [255, 128, 0] })));
    assert.deepEqual(px.bgr, [0, 128, 255]); assert.deepEqual(px.hsv, PIXEL);
    const got = await ev(async ({ rows, hsv }) => Promise.all(rows.map(async (r) => window.__pick(await window.__c.request('threshold-pixel', { hsv, lower: r[1], upper: r[2] })))), { rows: STAGE4, hsv: PIXEL });
    STAGE4.forEach(([label, , , mask, checks], i) => {
      assert.equal(got[i].maskValue, mask, `${label}: mask value`);
      assert.equal(got[i].pass, mask === 255, `${label}: pass flag`);
      assert.deepEqual(got[i].checks, checks, `${label}: per-channel checks`);
    });
    assert.deepEqual(STAGE4.slice(0, 4).map((r) => r[3]), [255, 0, 255, 0], 'the four E1 steps read 255, 0, 255, 0');
  });

  test('N7 stage 4: S and V are always tested (0-255 passes everything), so a hidden limit still decides (I2-02)', async () => {
    const r = await ev(async () => {
      const run = async (lower, upper) => window.__pick(await window.__c.request('threshold-pixel', { hsv: [15, 255, 255], lower, upper }));
      return { open: await run([0, 0, 0], [30, 255, 255]), hiddenMaxS: await run([0, 0, 0], [30, 200, 255]) };
    });
    assert.equal(r.open.maskValue, 255); assert.equal(r.hiddenMaxS.maskValue, 0); assert.equal(r.hiddenMaxS.checks.s, false);
  });

  /** Load a sample like the app: fetch -> prepareImage (resize if > 1600) -> set-image. Returns the processed size. */
  const loadSample = (file) => ev(async (f) => {
    const { prepareImage } = await import('/js/image/pipeline.js');
    const blob = await (await fetch(`/samples/${f}`)).blob();
    const p = await prepareImage(blob);
    const buf = p.imageData.data.buffer;
    await window.__c.request('set-image', { width: p.width, height: p.height, buffer: buf }, [buf]);
    return { width: p.width, height: p.height, resized: p.resized };
  }, file);
  const run = (lower, upper) => ev(async (a) => { const o = window.__pick(await window.__c.request('threshold-image', a)); return { selected: o.selected, total: o.total, coverage: o.coverage, vals: [...new Set(o.mask)].sort((x, y) => x - y), badIso: (() => { let bad = 0; for (let i = 0; i < o.mask.length; i++) if ((o.mask[i] === 255) !== (o.isolated[i * 4 + 3] === 255)) bad++; return bad; })() }; }, { lower, upper });
  const oneDecimal = (n) => (Math.round(n * 10) / 10).toFixed(1);

  test('N8 stage 5 Fruit table: 107,449 / 485,869 / 65,671 / 63,816 of 960,000 px (and the displayed one-decimal percentages 11.2 / 50.6 / 6.8 / 6.6)', async () => {
    const size = await loadSample('fruit-table.png');
    assert.deepEqual(size, { width: 1200, height: 800, resized: false }, 'the guided numbers are exact only if the sample is not downscaled (Felix FLOW-2)');
    for (const [label, lower, upper, selected, pct1, pct2] of FRUIT) {
      const r = await run(lower, upper);
      assert.equal(r.total, TOTAL, `${label}: total`);
      assert.equal(r.selected, selected, `${label}: selected pixels`);
      assert.ok(Math.abs(r.coverage - pct2) < 0.005, `${label}: coverage ${r.coverage} vs ${pct2}`);
      assert.equal(oneDecimal(r.coverage), pct1, `${label}: displayed one-decimal percent`);
      assert.deepEqual(r.vals, [0, 255], `${label}: mask is binary`); assert.equal(r.badIso, 0, `${label}: isolated alpha matches mask`);
    }
  });

  test('N9 stage 5 guided pairs: c and d have similar coverage (6.8 vs 6.6) but are different pixel sets (compare masks, not percentages)', async () => {
    await loadSample('fruit-table.png');
    const masks = await ev(async () => {
      const m = async (lower, upper) => window.__pick(await window.__c.request('threshold-image', { lower, upper })).mask;
      const c = await m([45, 60, 0], [75, 255, 255]); const d = await m([45, 0, 150], [75, 255, 255]);
      let both = 0, onlyC = 0, onlyD = 0; for (let i = 0; i < c.length; i++) { if (c[i] && d[i]) both++; else if (c[i]) onlyC++; else if (d[i]) onlyD++; }
      return { both, onlyC, onlyD };
    });
    assert.ok(masks.onlyC > 1000 && masks.onlyD > 1000, `masks must differ: ${JSON.stringify(masks)}`);
  });

  test('N10 stage 5 Autumn garden free preset: 181,583 px (18.9 %)', async () => {
    const size = await loadSample('autumn-garden.png'); assert.deepEqual(size, { width: 1200, height: 800, resized: false });
    for (const [label, lower, upper, selected, pct1] of AUTUMN) {
      const r = await run(lower, upper); assert.equal(r.selected, selected, label); assert.equal(oneDecimal(r.coverage), pct1, label);
    }
  });

  test('N11 stage 5 repeatability: the same rule on the same picture twice gives identical counts (the guided numbers are not flaky)', async () => {
    await loadSample('fruit-table.png');
    const a = await run([45, 0, 0], [75, 255, 255]); const b = await run([45, 0, 0], [75, 255, 255]);
    assert.deepEqual(a, b);
  });

  test('N12 introduction illustration: rule H 10-20, S 100-255, V 100-255 selects only the orange cell (pale beige fails on saturation)', async () => {
    const got = await ev(async ({ cells, rule }) => Promise.all(cells.map(async ([, rgb]) => {
      const { hsv } = window.__pick(await window.__c.request('convert-pixel', { rgb }));
      return window.__pick(await window.__c.request('threshold-pixel', { hsv, lower: rule.lower, upper: rule.upper }));
    })), ILLUSTRATION);
    ILLUSTRATION.cells.forEach(([name, , mask], i) => assert.equal(got[i].maskValue, mask, `cell ${name}`));
    const n = got[4]; assert.deepEqual(n.checks, { h: true, s: false, v: true }, 'N: hue passes, saturation fails');
  });

  test('N13 no console or page errors', () => { assert.deepEqual(env.consoleErrors, []); });
});
