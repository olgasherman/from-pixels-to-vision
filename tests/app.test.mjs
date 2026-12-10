// End-to-end tests of the built app (site/) in Chromium. Plan: tests/TEST-PLAN.md (N7, N8, I2-I5, R, M2-M3, P7-P8, A1-A6, V1-V2, C1).
// Synthetic fixtures only (tests/png.mjs, tests/fixtures/hsv-reference.json). Screenshots go to the session scratchpad, never into the repo.
import { describe, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setup, collectConsoleErrors, skipIfMissing, skipIfNoOpenCV, REPO_ROOT } from './lib.mjs';
import { encodePngRGB, BANDS } from './png.mjs';

const skip = skipIfMissing('site/index.html', 'site/js/app.js', 'site/js/steps/step5.js', 'site/samples/fruit-table.png') || skipIfNoOpenCV();
if (skip) console.log(skip);

const SHOTS = process.env.QA_SHOTS ?? '/tmp/claude-0/s/787359972862/scratchpad/quinn';
fs.mkdirSync(SHOTS, { recursive: true });
const REF = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'tests/fixtures/hsv-reference.json'), 'utf8'));
const bandsPng = encodePngRGB(BANDS.W, BANDS.H, BANDS.pixelAt);                 // 200x100: 25% green, 40% orange, 35% white
// Built-in sample coverage at their starting rules. UPDATE HERE ONLY when Leo regenerates the samples.
// 'current' = commit c108de8 (OBSOLETE, kept for history; the shipped samples are after-review, so after-review is the default). 'after-review' = Iris's review (Autumn garden new yellow palette, Fruit table H 45-75 S 100-255 V 40-255).
// Default set is after-review (Autumn pinned at 181,583 observed 2026-12-09). sel: null means "only the percent is pinned" (count not yet known).
const SAMPLE_SETS = {
  current: { fruit: { file: 'fruit-table.png', sel: 65501, pct: 6.8 }, autumn: { file: 'autumn-garden.png', sel: 209736, pct: 21.8 } },
  'after-review': { fruit: { file: 'fruit-table.png', sel: 64833, pct: 6.8 }, autumn: { file: 'autumn-garden.png', sel: 181583, pct: 18.9 } },
};
const S = SAMPLE_SETS[process.env.QA_SAMPLE_SET ?? 'after-review'];

// ------------------------------------------------------------------ helpers (V2 DOM: tests/v2-lib.mjs)
import {
  test, VIS, slider, num, fmt, nextFrame, makeOpen, startLab, setMode, clickNext, answer, reachStep, FREE, meter, expectSelected, quiesce, totalOf,
  pickSample, upload, setRule, dbInfo, workerOf, heapBytes, overflow, wide, culprits, TEST_TIMEOUT,
} from './v2-lib.mjs';
const shot = (page, name, opts = {}) => page.screenshot({ path: path.join(SHOTS, name), ...opts });
async function expectSample(page, sample, total) {
  if (sample.sel !== null) { const m = await expectSelected(page, sample.sel, total); assert.equal(m.pctNum, sample.pct, `${sample.file}: ${m.pct}`); return m; }
  const want = `${sample.pct.toFixed(1)} %`;
  try { await page.waitForFunction((w) => document.querySelector('#step-5 .readout-xl')?.textContent.startsWith(w), want, { timeout: 15_000 }); } catch { assert.fail(`${sample.file}: meter never showed ${want}; it shows ${JSON.stringify(await meter(page))}`); }
  await page.waitForFunction(() => document.querySelector('#step-5 .panel--meter')?.getAttribute('aria-busy') === 'false');
  await nextFrame(page);
  return meter(page);
}

describe('app (browser)', { skip }, () => {
  let env; const opened = [];
  before(async () => { env = await setup(); });
  after(async () => { await env?.teardown(); });
  afterEach(async () => { for (const c of opened.splice(0)) await c.close().catch(() => {}); });
  const open = makeOpen(env_(() => env), opened);
  function env_(get) { return { get browser() { return get().browser; }, get server() { return get().server; } }; }

  // ================================================================== 1. engine, console, network
  test('E1 html[data-engine] goes from loading to ready', async () => {
    const context = await env.browser.newContext(); opened.push(context); context.setDefaultTimeout(10_000);
    await context.addInitScript(() => {
      window.__engineSeq = [];
      const rec = () => { const v = document.documentElement && document.documentElement.dataset.engine; if (v && window.__engineSeq.at(-1) !== v) window.__engineSeq.push(v); };
      new MutationObserver(rec).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-engine'] });
      document.addEventListener('DOMContentLoaded', rec);
    });
    const page = await context.newPage();
    await page.goto(env.server.url + '/');
    await page.waitForFunction(() => document.documentElement.dataset.engine === 'ready', null, { timeout: 30_000 });
    const seq = await page.evaluate(() => window.__engineSeq);
    assert.deepEqual(seq, ['loading', 'ready'], `observed ${JSON.stringify(seq)}`);
    await page.close();
  });

  for (const p of ['/', '/how-it-works.html', '/resources.html']) {
    test(`E2 ${p}: no console errors, page errors or HTTP >= 400; no requests to other origins; nav marks the current page`, async () => {
      const a = await open({}, { path: p, wait: p === '/' });
      await a.page.waitForLoadState('networkidle');
      if (p === '/') { await slider(a.page, 'Blue (B)').fill('200'); }
      assert.deepEqual(a.errors, [], a.errors.join(' | '));
      assert.deepEqual(a.external, [], `external requests: ${a.external.join(', ')}`);
      assert.equal(await a.page.locator('nav[aria-label="Main"] a[aria-current="page"]').count(), 1, 'exactly one aria-current link');
      assert.ok((await a.page.title()).length > 0);
      await a.close();
    });
  }

  test('E3 resources: external links open safely (rel noopener)', async () => {
    const a = await open({}, { path: '/resources.html', wait: false });
    const rels = await a.page.$$eval('a[target="_blank"]', (xs) => xs.map((x) => x.rel));
    assert.ok(rels.length >= 10, `only ${rels.length} external links`);
    assert.ok(rels.every((r) => r.includes('noopener')), rels.join(','));
    await a.close();
  });

  test('E4 whole lesson incl. Save and Restore makes no request to another origin and no console error', async () => {
    const a = await open();
    await reachStep(a.page, 5, FREE);
    await pickSample(a.page, 'fruit-table.png');
    await a.page.getByRole('button', { name: 'Save experiment' }).click();
    await a.page.locator('#step-5 .saved-item').waitFor();
    assert.deepEqual(a.external, [], a.external.join(', '));
    assert.deepEqual(a.errors, [], a.errors.join(' | '));
    await a.close();
  });

  // ================================================================== 2. steps 1-5 numbers
  test('N7a step 1: sliders and number fields sync both ways; RGBA line is the reverse of BGR (V2: guided starts black; Free + "Reset these controls" is the V1 orange)', async () => {
    const { page, close } = await open();
    const readout = page.locator('#step-1 .readout'); const rgba = page.locator('#step-1 .readout-sub');
    assert.match(await readout.innerText(), /\(0, 0, 0\)/, 'deliberate V2 change (ux-flow 6): guided stage 1 starts at black B 0, G 0, R 0');
    await setMode(page, 'free');
    await VIS(page).getByRole('button', { name: 'Reset these controls', exact: true }).click();
    assert.match(await readout.innerText(), /\(0, 128, 255\)/, 'Free exploration starts at orange (ux-flow 6)');
    assert.match(await rgba.innerText(), /Browser \(R, G, B, A\) = \(255, 128, 0, 255\)/);
    await slider(page, 'Blue (B)').fill('40');
    assert.equal(await page.getByLabel('Blue (B), exact value', { exact: true }).inputValue(), '40', 'slider -> field');
    await page.getByLabel('Green (G), exact value', { exact: true }).fill('77');
    assert.equal(await slider(page, 'Green (G)').inputValue(), '77', 'field -> slider');
    await page.getByLabel('Red (R), exact value', { exact: true }).fill('9');
    assert.match(await readout.innerText(), /\(40, 77, 9\)/);
    assert.match(await rgba.innerText(), /\(9, 77, 40, 255\)/, 'RGBA is reversed BGR');
    assert.equal(await page.locator('#step-1 .swatch').evaluate((e) => getComputedStyle(e).backgroundColor), 'rgb(9, 77, 40)', 'swatch is the exact RGBA color');
    await page.getByLabel('Green (G), exact value', { exact: true }).fill('999'); await page.getByLabel('Green (G), exact value', { exact: true }).press('Enter');
    assert.equal(await slider(page, 'Green (G)').inputValue(), '255', 'typed values clamp to 255');
    await close();
  });

  test('N7b step 2: HSV from the engine matches hsv-reference.json (all reference colors, red and orange first)', async () => {
    const { page, close } = await open();
    await reachStep(page, 2, FREE);
    await VIS(page).locator('#step2-heading').waitFor();
    const colors = [...REF.colors].sort((a, b) => (b.name === 'red') - (a.name === 'red') || (b.name === 'orange') - (a.name === 'orange'));
    const failures = [];
    for (const c of colors) {
      const [r, g, b] = c.rgb;
      await slider(page, 'Blue (B)').fill(String(b)); await slider(page, 'Green (G)').fill(String(g)); await slider(page, 'Red (R)').fill(String(r));
      const tol = c.tol ?? (['orange', 'pink'].includes(c.name) ? 1 : 0);
      const read = () => page.$$eval('#step-2 .hsv-value', (els) => els.map((e) => (e.textContent.match(/^[HSV] (\d+)/) || [])[1]).map(Number));
      let got = [];
      try {
        await page.waitForFunction(({ want, tol }) => {
          const v = [...document.querySelectorAll('#step-2 .hsv-value')].map((e) => Number((e.textContent.match(/^[HSV] (\d+)/) || [])[1]));
          return v.length === 3 && v.every((x, i) => Math.abs(x - want[i]) <= tol);
        }, { want: c.hsv, tol }, { timeout: 5_000 });
      } catch { /* reported below with the actual numbers */ }
      got = await read();
      if (!got.every((v, i) => Math.abs(v - c.hsv[i]) <= tol)) failures.push(`${c.name}: want ${c.hsv} got ${got}`);
      if (c.name === 'red' || c.name === 'orange') {
        const texts = await page.$$eval('#step-2 .hsv-value', (els) => els.map((e) => e.textContent));
        assert.match(texts[0], /^H \d+ \(0–179\) = \d+°$/); assert.match(texts[1], /^S \d+ \(0–255\) = \d+ %$/);
      }
    }
    assert.deepEqual(failures, [], failures.join('; '));
    await close();
  });

  test('N7c step 2: red to pink marks only S as changed (examples and sliders); the explanation is a Discovery that stays hidden until the student has acted (V2 replaces V1 .insight)', async () => {
    const { page, close } = await open();
    await reachStep(page, 2);
    const tags = () => page.$$eval('#step-2 .tag--changed', (e) => e.map((x) => !x.hidden));
    await page.waitForFunction(() => document.querySelector('#step-2 .hsv-value').textContent.startsWith('H 0 '));
    assert.equal(await page.locator('#step-2 .lb--discovery').evaluate((e) => e.classList.contains('is-pending')), true, 'no spoiler before the student acts (deliberate V2 change: .insight became the Discovery block, ux-flow 5.1)');
    await page.locator('#step-2 [data-example="pink"]').click();
    await page.waitForFunction(() => document.querySelectorAll('#step-2 .hsv-value')[1].textContent.startsWith('S 127'));
    assert.deepEqual(await tags(), [false, true, false], 'pink changes S only');
    assert.equal(await page.locator('#step-2 .lb--discovery').evaluate((e) => e.classList.contains('is-pending')), true, 'one example is not enough to reveal the discovery');
    await page.locator('#step-2 [data-example="darkred"]').click();
    await page.waitForFunction(() => document.querySelectorAll('#step-2 .hsv-value')[2].textContent.startsWith('V 128'));
    assert.deepEqual(await tags(), [false, false, true], 'dark red changes V only');
    assert.equal(await page.locator('#step-2 .lb--discovery').evaluate((e) => e.classList.contains('is-pending')), false, 'two examples reveal the discovery');
    // Free exploration: the same through the sliders
    await setMode(page, 'free');
    await slider(page, 'Blue (B)').fill('0'); await slider(page, 'Green (G)').fill('0'); await slider(page, 'Red (R)').fill('255');
    await page.waitForFunction(() => document.querySelector('#step-2 .hsv-value').textContent.startsWith('H 0 '));
    await slider(page, 'Blue (B)').fill('128'); await slider(page, 'Green (G)').fill('128');
    await page.waitForFunction(() => document.querySelectorAll('#step-2 .hsv-value')[1].textContent.startsWith('S 127'));
    assert.deepEqual(await tags(), [false, true, false]);
    await close();
  });

  test('N7d step 3: all three sliders are visible from the start (deliberate V2 change D8, no reveal chain); swatch and BGR come from the engine and match the reference', async () => {
    const { page, close } = await open();
    await reachStep(page, 3, FREE);
    assert.equal(await page.locator('#step-3 .reveal-row').count(), 0, 'the V1 reveal chain is gone (ux-flow 8, D8)');
    assert.equal(await page.locator('#step-3 input[type=range]:visible').count(), 3, 'H, S and V from the start');
    assert.equal(await page.locator('#step-3 .tag-new:visible').count(), 0, 'no "New" tag on rows (nothing is revealed one by one)');
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#step-3 .swatch')).backgroundColor === 'rgb(0, 255, 0)', null, { timeout: 5_000 });   // engine answer for H60 S255 V255 (the stage 3 start)
    assert.match(await page.locator('#step-3 .readout').innerText(), /\(0, 255, 0\)/, 'green: BGR 0,255,0');
    await slider(page, 'Hue (H)').fill('15');
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#step-3 .swatch')).backgroundColor === 'rgb(255, 128, 0)');   // the orange of stage 4
    assert.match(await page.locator('#step-3 .readout').innerText(), /\(0, 128, 255\)/, 'orange: BGR 0,128,255');
    await slider(page, 'Saturation (S)').fill('0');
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#step-3 .swatch')).backgroundColor === 'rgb(255, 255, 255)');
    assert.match(await page.locator('#step-3 .readout').innerText(), /\(255, 255, 255\)/, 'S 0 at V 255 is white');
    assert.equal(await page.locator('#next-btn').getAttribute('aria-disabled'), 'true', 'moving sliders in Free exploration is not an unlock (ux-flow 5.5, F6)');
    await slider(page, 'Value (V)').fill('128');
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#step-3 .swatch')).backgroundColor === 'rgb(128, 128, 128)');
    await answer(page, 'step3.check.1', 'b');
    await page.waitForFunction(() => document.querySelector('#next-btn').getAttribute('aria-disabled') !== 'true');
    // every hsvToColor reference case, through the sliders
    const bad = [];
    for (const c of REF.hsvToColorCases) {
      await slider(page, 'Hue (H)').fill(String(c.hsv[0])); await slider(page, 'Saturation (S)').fill(String(c.hsv[1])); await slider(page, 'Value (V)').fill(String(c.hsv[2]));
      const want = `rgb(${c.rgb.join(', ')})`;
      try { await page.waitForFunction((w) => getComputedStyle(document.querySelector('#step-3 .swatch')).backgroundColor === w, want, { timeout: 4_000 }); }
      catch { bad.push(`${c.hsv}: want ${want}`); continue; }
      const bgr = c.bgr.join(', ');
      if (!(await page.locator('#step-3 .readout').innerText()).includes(`(${bgr})`)) bad.push(`${c.hsv}: BGR readout not (${bgr})`);
    }
    assert.deepEqual(bad, []);
    await close();
  });

  test('N7e step 3: while the engine is still loading the swatch shows a placeholder, then the engine color', async (t) => {
    const context = await env.browser.newContext({ viewport: { width: 1280, height: 800 } }); opened.push(context); context.setDefaultTimeout(10_000);
    let release; const gate = new Promise((r) => { release = r; });
    await context.route('**/vendor/opencv-4.13.0.js', async (route) => { await gate; await route.continue(); });
    const page = await context.newPage();
    await page.goto(env.server.url + '/');
    await page.waitForTimeout(600);                                      // observation window: is the route held?
    if ((await page.evaluate(() => document.documentElement.dataset.engine)) !== 'loading') { release(); return t.skip('route interception does not reach the worker in this Chromium; cannot hold the engine'); }
    assert.equal(await page.evaluate(() => document.documentElement.dataset.engine), 'loading');
    await startLab(page);                                                // the intro needs no engine either
    await slider(page, 'Blue (B)').fill('255'); await clickNext(page);   // stage 1 works without the engine
    await page.locator('#step-2 [data-example="pink"]').click(); await page.locator('#step-2 [data-example="darkred"]').click();   // the examples work without it too
    await clickNext(page);
    assert.match(await page.locator('#engine-slot').innerText(), /Preparing the color engine/, 'loading strip in step 3');
    await setMode(page, 'free');
    await slider(page, 'Hue (H)').fill('60');
    assert.equal(await page.locator('#step-3 .swatch').evaluate((e) => e.classList.contains('is-pending')), true, 'swatch is pending, not painted by the page itself');
    assert.equal(await page.locator('#step-3 .slider').first().isDisabled(), false, 'sliders are never disabled while loading');
    release();
    await page.waitForFunction(() => document.documentElement.dataset.engine === 'ready', null, { timeout: 30_000 });
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#step-3 .swatch')).backgroundColor === 'rgb(0, 255, 0)');
    await page.close();
  });

  test('N7f step 4 (Free exploration): defaults H 0-30 with pixel H15 = 255; max hue 14 = 0; Pass/Fail only in Result', async () => {
    const { page, close } = await open();
    await reachStep(page, 4, FREE);
    await page.waitForFunction(() => document.querySelector('#step-4 .result-sentence')?.textContent.length > 0);
    assert.equal(await slider(page, 'Min hue').inputValue(), '0'); assert.equal(await slider(page, 'Max hue').inputValue(), '30');
    const pix = await page.locator('#step-4 .panel--data').innerText();
    assert.match(pix, /BGR \(0–255\): 0, 128, 255/); assert.match(pix, /H 15 \(0–179\), S 255 \(0–255\), V 255 \(0–255\)/);
    const result = page.locator('#step-4 .result-sentence');
    assert.match(await result.innerText(), /255 \(selected\)/);
    assert.equal(await page.locator('#step-4 .tile-wrap.is-active .mask-tile--255').count(), 1);
    assert.equal(await page.locator('#step-4 .check').count(), 3, 'three check lines, S and V collapsed');
    assert.equal(await slider(page, 'Min saturation').isVisible(), false, 'S and V behind the disclosure');
    assert.equal(await page.locator('#next-btn').getAttribute('aria-disabled'), 'true', 'deliberate V2 change (ux-flow 3, 5.5): Next is always visible and stays locked until a Check is answered or an experiment is finished');
    // Pass/Fail words appear in the Result panel and never in the Rule panel
    assert.match(await page.locator('#step-4 .panel--result').innerText(), /\bPass\b/);
    assert.doesNotMatch(await page.locator('#step-4 .panel--rule').innerText(), /\b(Pass|Fail)\b/);
    // inclusive bound: max 15 still selects, 14 does not
    await slider(page, 'Max hue').fill('15');
    await page.waitForFunction(() => /255 \(selected\)/.test(document.querySelector('#step-4 .result-sentence').textContent));
    await slider(page, 'Max hue').fill('14');
    await page.waitForFunction(() => /0 \(not selected\)/.test(document.querySelector('#step-4 .result-sentence').textContent));
    assert.equal(await page.locator('#step-4 .tile-wrap.is-active .mask-tile--0').count(), 1);
    assert.match(await page.locator('#step-4 .check[data-channel=h]').innerText(), /Hue: 15 is not in 0–14\. Fail\./);
    assert.doesNotMatch(await page.locator('#step-4 .panel--rule').innerText(), /\b(Pass|Fail)\b/, 'Fail also stays out of the Rule panel');
    assert.equal(await page.locator('#next-btn').getAttribute('aria-disabled'), 'true', 'seeing both 255 and 0 in Free exploration does not unlock step 5 (ux-flow 9: unlock = answer or finish an experiment)');
    // wrap wording
    await slider(page, 'Min hue').fill('170'); await slider(page, 'Max hue').fill('10');
    await page.waitForFunction(() => /not 170 or more, and not 10 or less\. Fail\./.test(document.querySelector('#step-4 .check[data-channel=h]').textContent));
    assert.match(await page.locator('#step-4 .rule-note').first().innerText(), /Wrap is on/);
    await slider(page, 'Min hue').fill('0'); await slider(page, 'Max hue').fill('30');
    // disclosure + min above max
    await page.getByRole('button', { name: /Add saturation and value limits/ }).click();
    assert.equal(await page.getByRole('button', { name: /Add saturation and value limits/ }).getAttribute('aria-expanded'), 'true');
    await slider(page, 'Min saturation').fill('200'); await slider(page, 'Max saturation').fill('100');
    await page.waitForFunction(() => /Fail/.test(document.querySelector('#step-4 .check[data-channel=s]').textContent));
    assert.match((await page.locator('#step-4 .rule-note:not([hidden])').allInnerTexts()).join(' '), /Min is above max/);
    await close();
  });

  test('N8a step 5 samples (Free exploration): Fruit table 6.8 % and Autumn garden 18.9 % at their start rules (after-review set); selected = round(pct x total)', async () => {
    const { page, close } = await open();
    await reachStep(page, 5, FREE);
    // deliberate V2 change (ux-flow 10): stage 5 opens with the Fruit table already loaded (guided), so there is no empty state to see first.
    await page.locator('#step-5 .work-area').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#step-5 .empty-msg').isVisible(), false, 'no empty-state message: a picture is already loaded');
    await expectSelected(page, 107449, 960000);
    for (const sample of [S.fruit, S.autumn]) {
      const { file, pct } = sample;
      await pickSample(page, file);
      const total = await totalOf(page);
      const m = await expectSample(page, sample, total);
      assert.equal(m.pctNum, pct, `${file}: displayed ${m.pct}`);
      // selected count must equal round(pct x total), where pct is the exact ratio shown to 1 decimal (so allow the 0.05 % display rounding)
      assert.ok(Math.abs(m.selected - (m.pctNum / 100) * m.total) <= 0.0005 * m.total, `${file}: ${m.selected} vs ${(m.pctNum / 100) * m.total}`);
      assert.equal(Math.round((m.selected / m.total) * 1000) / 10, m.pctNum, 'displayed percent is selected/total to one decimal');
      const sizes = await page.$$eval('#step-5 canvas', (cs) => cs.map((c) => `${c.width}x${c.height}`));
      assert.equal(new Set(sizes).size, 1, `three canvases share a size: ${sizes}`);
      assert.match(await page.locator('#step-5 .panel--picture').nth(1).locator('canvas').getAttribute('aria-label'), new RegExp(`^Mask: ${pct} % of pixels selected`));
      assert.match(await page.locator('#step-5 .panel--picture').nth(2).locator('canvas').getAttribute('aria-label'), new RegExp(`^Isolated colors: ${pct} % of pixels kept`));
    }
    await close();
  });

  test('N8b upload: PNG fixture gives the exact expected coverage (orange 40.0 %, 8,000 of 20,000); upload starts at 100.0 %', async () => {
    const { page, close } = await open();
    await reachStep(page, 5, FREE);
    await upload(page, bandsPng, 'bands.png');
    await expectSelected(page, BANDS.W * BANDS.H, BANDS.W * BANDS.H);
    assert.match(await page.locator('#step-5 .readout-xl').innerText(), /^100\.0 %/);
    assert.match(await page.locator('#step-5 .panel--meter').innerText(), /Every pixel is selected/);
    await setRule(page, [10, 200, 0], [20, 255, 255]);
    const m = await expectSelected(page, 8000, 20000);
    assert.equal(m.pctNum, 40.0);
    // computed from the same pixel function as the image
    let orange = 0; for (let y = 0; y < BANDS.H; y++) for (let x = 0; x < BANDS.W; x++) { const [r, g, b] = BANDS.pixelAt(x); if (r === 255 && g === 128 && b === 0) orange++; }
    assert.equal(m.selected, orange);
    // green and white bands
    await setRule(page, [50, 100, 100], [70, 255, 255]); await expectSelected(page, 5000, 20000);
    await setRule(page, [0, 0, 200], [179, 30, 255]); await expectSelected(page, 7000, 20000);
    await close();
  });

  test('N8c upload: hue wrap (red) and S/V min > max, using the reference image bands', async () => {
    const { page, close } = await open();
    await reachStep(page, 5, FREE);
    const S = REF.syntheticImage;
    const png = encodePngRGB(S.width, S.height, (x, y) => S.bands.find((b) => y >= b.rows[0] && y <= b.rows[1]).rgb);
    await upload(page, png, 'reference-bands.png');
    const total = S.width * S.height;
    await expectSelected(page, total, total);
    for (const c of S.cases) {
      await setRule(page, c.lower, c.upper);
      await expectSelected(page, Math.round((c.coverage / 100) * total), total);
    }
    // the wrap tip is visible and one range alone misses H 176
    const one = S.cases.find((c) => c.name === 'red one range'); const wrap = S.cases.find((c) => c.name === 'red wrap');
    assert.ok(wrap.coverage > one.coverage);
    await setRule(page, wrap.lower, wrap.upper);
    assert.match(await page.locator('#step-5 .range-group .rule-note:not([hidden])').first().innerText(), /Wrap is on: this selects hues from 170 to 179 and from 0 to 10/);
    // S min > max: nothing selected, warning shown, zero message
    await setRule(page, [0, 200, 0], [179, 100, 255]);
    await expectSelected(page, 0, total);
    assert.match(await page.locator('#step-5 .panel--rule .rule-note:not([hidden])').allInnerTexts().then((x) => x.join(' ')), /Min is above max/);
    assert.match(await page.locator('#step-5 .panel--meter').innerText(), /No pixels are selected/);
    await setRule(page, [0, 0, 200], [179, 255, 100]); await expectSelected(page, 0, total);     // V min > max
    await close();
  });

  // ================================================================== 3. one concept at a time
  test('I4 locked steps are aria-disabled and have no content; later controls stay hidden until their step (V2: Next always visible, unlock by answer or experiment)', async () => {
    const { page, close } = await open();
    const st = () => page.$$eval('#stepper .step-btn', (b) => b.map((x) => ({ state: x.dataset.state, ad: x.getAttribute('aria-disabled'), disabled: x.disabled, cur: x.getAttribute('aria-current'), label: x.getAttribute('aria-label') })));
    let s = await st();
    assert.deepEqual(s.map((x) => x.state), ['current', 'locked', 'locked', 'locked', 'locked']);
    assert.ok(s.slice(1).every((x) => x.ad === 'true' && x.disabled === false), 'locked = aria-disabled, still focusable (not the disabled attribute)');
    // deliberate V2 change (ux-flow 3, copy.md stepper.locked.aria): the locked name states the V2 unlock condition and names the previous step
    assert.equal(s[1].label, 'Step 2: Two encodings, locked. Answer the question or finish one experiment in step 1 to unlock it.', 'short visible label in the name (A9) plus the V2 unlock condition');
    assert.equal(s[0].label, 'Step 1: One pixel, current');
    assert.equal(s[0].cur, 'step');
    for (const n of [2, 3, 4, 5]) assert.equal(await page.locator(`#step-${n}`).count(), 0, `step ${n} content is not rendered while locked`);
    assert.equal(await page.locator('#s5-file').count(), 0, 'upload does not exist yet');
    assert.equal(await page.getByRole('button', { name: 'Save experiment' }).count(), 0, 'Save does not exist yet');
    // deliberate V2 change (ux-flow 3, D6): Next is always visible, aria-disabled while locked, with the condition printed above it
    assert.equal(await page.locator('#next-btn').getAttribute('aria-disabled'), 'true');
    assert.match(await page.locator('#unlock-hint').innerText(), /To unlock step 2: answer the question, or finish one experiment\./);
    await page.locator('#stepper .step-btn').nth(4).click({ force: true });                // pressing a locked step only announces
    assert.equal(await page.locator('#step-1').isVisible(), true);
    await page.waitForFunction(() => /To unlock step/i.test(document.querySelector('#live').textContent), null, { timeout: 3_000 });
    assert.equal(await page.locator('#back-btn').count(), 0, 'no Back on step 1');
    // unlock exactly one step at a time
    await slider(page, 'Blue (B)').fill('255');
    s = await st(); assert.deepEqual(s.map((x) => x.state), ['currentDone', 'available', 'locked', 'locked', 'locked']);
    await page.locator('#next-btn').click();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'step2-heading', 'focus moves to the new step heading');
    assert.equal(await page.locator('#step-1').isVisible(), false);
    await page.waitForFunction(() => /Step 2 of 5: Same color, two encodings\./.test(document.querySelector('#live').textContent), null, { timeout: 5_000 });
    assert.equal(await page.locator('#step-2 input[type=range]').count(), 3, 'step 2 adds no new slider: the same three (now locked in guided mode), plus the example buttons');
    await page.locator('#step-2 [data-example="pink"]').click(); await page.locator('#step-2 [data-example="darkred"]').click();
    await page.locator('#next-btn').click();
    assert.equal(await page.locator('#step-3 input[type=range]:visible').count(), 3, 'deliberate V2 change D8: step 3 shows all three rows at once');
    await page.locator('#stepper .step-btn').nth(0).click();                       // earlier steps stay revisitable
    assert.equal(await page.locator('#step-1').isVisible(), true);
    assert.equal(await page.locator('#stepper .step-btn').nth(3).getAttribute('aria-disabled'), 'true', 'step 4 still locked');
    await page.locator('#stepper .step-btn').nth(2).click();
    await slider(page, 'Hue (H)').fill('0'); await slider(page, 'Hue (H)').fill('150');
    await page.locator('#next-btn').click();
    assert.equal(await page.locator('#step-4 input[type=range]:visible').count(), 2, 'step 4 shows only Min and Max hue first');
    assert.equal(await page.locator('#s5-file').count(), 0, 'upload still absent in step 4');
    assert.equal(await page.getByRole('button', { name: 'Save experiment' }).count(), 0);
    await close();
  });

  // ================================================================== 4. persistence
  test('P8 save -> reload -> list -> restore recomputes the same coverage; nothing is saved automatically', async () => {
    const { page, close } = await open();
    await reachStep(page, 5, FREE);
    await upload(page, bandsPng, 'bands.png');
    await expectSelected(page, 20000, 20000);
    await setRule(page, [10, 200, 0], [20, 255, 255]);
    const before = await expectSelected(page, 8000, 20000);
    assert.equal((await dbInfo(page)).count, 0, 'P7: uploads and slider moves saved nothing');
    await page.locator('#s5-name').fill('Orange bands');
    await page.getByRole('button', { name: 'Save experiment' }).click();
    await page.locator('#step-5 .saved-item').waitFor();
    const item = await page.locator('#step-5 .saved-item').innerText();
    assert.match(item, /Orange bands/); assert.match(item, /Just saved/); assert.match(item, /8,000 of 20,000 pixels/); assert.match(item, /40\.0 % selected/); assert.match(item, /H 10–20 · S 200–255 · V 0–255/);
    assert.match(await page.locator('#toast').innerText(), /Saved "Orange bands" to this browser\./);
    const rec = await page.evaluate(async () => {
      const db = await new Promise((res) => { const r = indexedDB.open('pixels-to-vision'); r.onsuccess = () => res(r.result); });
      const rec = await new Promise((res) => { const q = db.transaction('experiments').objectStore('experiments').getAll(); q.onsuccess = () => res(q.result[0]); });
      db.close(); return { type: rec.imageType, size: rec.image.size, w: rec.width, h: rec.height, th: rec.thresholds, coverage: rec.coverage, hasMask: 'mask' in rec };
    });
    assert.equal(rec.size, bandsPng.length, 'original file stored as is'); assert.equal(rec.type, 'image/png');
    assert.deepEqual([rec.w, rec.h], [200, 100]); assert.equal(rec.coverage, 40); assert.equal(rec.hasMask, false);
    assert.deepEqual(rec.th.lower, [10, 200, 0]); assert.deepEqual(rec.th.upper, [20, 255, 255]);

    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.engine === 'ready');
    assert.equal(await page.locator('#intro-start').isVisible(), true, 'reload restarts at the introduction (deliberate V2 change, ux-flow 2.1)');
    assert.equal(await page.locator('#step-1').count(), 0, 'no stage is rendered before Start');
    await reachStep(page, 5);                                                        // guided: Restore must switch to Free by itself (Nora F1)
    await page.locator('#step-5 .saved-item').waitFor();
    assert.match(await page.locator('#step-5 .saved-item').innerText(), /Orange bands/);
    await page.locator('#step-5 .work-area').waitFor({ state: 'visible' });          // deliberate V2 change: guided stage 5 shows the Fruit table, not an empty state
    await expectSelected(page, 107449, 960000);
    await page.getByRole('button', { name: 'Restore Orange bands' }).click();
    await page.waitForFunction(() => document.querySelector('#step-5').classList.contains('is-free'));
    const after = await expectSelected(page, 8000, 20000);
    assert.equal(after.count, before.count); assert.equal(after.pct, before.pct, 'restored coverage equals the saved one');
    assert.equal(await page.locator('#s5-name').inputValue(), 'Orange bands');
    assert.equal(await slider(page, 'Min saturation').inputValue(), '200');
    assert.equal(await slider(page, 'Max hue').inputValue(), '20');
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Original', 'focus on the Original heading');
    assert.match(await page.locator('#toast').innerText(), /Restored "Orange bands"\./);
    await close();
  });

  test('P8b restore of a built-in sample gives exactly the same selected count as before saving', async () => {
    const { page, close } = await open();
    await reachStep(page, 5, FREE);
    await pickSample(page, 'autumn-garden.png');
    const first = await expectSample(page, S.autumn, await totalOf(page));
    await page.locator('#s5-name').fill('Autumn'); await page.getByRole('button', { name: 'Save experiment' }).click();
    await page.locator('#step-5 .saved-item').waitFor();
    await pickSample(page, 'fruit-table.png');
    await expectSample(page, S.fruit, first.total);                                // different picture on screen
    await page.getByRole('button', { name: 'Restore Autumn' }).click();
    const again = await expectSample(page, S.autumn, first.total);
    assert.equal(again.count, first.count); assert.equal(again.pct, first.pct);
    await close();
    function first_total(m) { return m.total; }
  });

  test('P9 Delete: confirm dialog, initial focus on Cancel, Enter on the initial focus does not delete, Escape cancels, Tab then Enter deletes', async () => {
    const { page, close } = await open();
    await reachStep(page, 5, FREE);
    await pickSample(page, 'fruit-table.png');
    for (const n of ['First', 'Second']) {
      await page.locator('#s5-name').fill(n); await page.getByRole('button', { name: 'Save experiment' }).click();
      await page.waitForFunction((k) => document.querySelectorAll('#step-5 .saved-item').length === k, n === 'First' ? 1 : 2);
    }
    assert.deepEqual(await page.$$eval('#step-5 .saved-name', (e) => e.map((x) => x.firstChild.textContent)), ['Second', 'First'], 'newest first');
    const opener = page.getByRole('button', { name: 'Delete First' });
    await opener.click();
    const dlg = page.getByRole('alertdialog'); await dlg.waitFor();
    assert.match(await dlg.getByRole('heading').innerText(), /Delete "First"\?/);
    assert.match(await dlg.innerText(), /This can't be undone/);
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Cancel', 'initial focus on Cancel');
    await page.keyboard.press('Enter');
    await dlg.waitFor({ state: 'detached' });
    assert.equal(await page.locator('#step-5 .saved-item').count(), 2, 'Enter on the initial focus did not delete');
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Delete First', 'focus returns to the opener');
    await opener.click(); await dlg.waitFor();
    await page.keyboard.press('Escape'); await dlg.waitFor({ state: 'detached' });
    assert.equal(await page.locator('#step-5 .saved-item').count(), 2, 'Escape cancels');
    await opener.click(); await dlg.waitFor();
    const order = [];
    for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); order.push(await page.evaluate(() => (document.activeElement.closest('dialog') ? document.activeElement.textContent : `outside:${document.activeElement.tagName}`))); }
    // Native modal: from the last button focus leaves the page (browser UI, activeElement = BODY) and comes back to the first. Nothing behind the dialog may take focus.
    assert.deepEqual(order, ['Delete', 'outside:BODY', 'Cancel', 'Delete'], `focus order Cancel > Delete and no page element behind the dialog is reachable: ${order}`);
    await page.keyboard.press('Enter');                                              // deliberately focused confirm: activates
    await dlg.waitFor({ state: 'detached' });
    await page.waitForFunction(() => document.querySelectorAll('#step-5 .saved-item').length === 1);
    assert.deepEqual(await page.$$eval('#step-5 .saved-name', (e) => e.map((x) => x.firstChild.textContent)), ['Second']);
    assert.match(await page.locator('#toast').innerText(), /Deleted "First"\./);
    // delete the last one: list shows the empty message, Reset is hidden
    await page.getByRole('button', { name: 'Delete Second' }).click(); await dlg.waitFor();
    await dlg.getByRole('button', { name: 'Delete' }).click();
    await page.getByText('No saved experiments yet').waitFor();
    assert.equal(await page.getByRole('button', { name: /^Reset app data/ }).isVisible(), false);
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Saved experiments', 'focus goes to the list heading when the list is empty');
    assert.equal((await dbInfo(page)).count, 0);
    await close();
  });

  test('P10 Reset app data: confirm dialog (count, Cancel first, Enter safe), database removed and not silently recreated; picture stays', async () => {
    const { page, close } = await open();
    await reachStep(page, 5, FREE);
    await pickSample(page, 'fruit-table.png');
    assert.equal(await page.getByRole('button', { name: /^Reset app data/ }).isVisible(), false, 'hidden while the list is empty');
    for (const n of ['One', 'Two']) { await page.locator('#s5-name').fill(n); await page.getByRole('button', { name: 'Save experiment' }).click(); await page.waitForFunction((k) => document.querySelectorAll('#step-5 .saved-item').length === k, n === 'One' ? 1 : 2); }
    assert.deepEqual(await dbInfo(page), { exists: true, count: 2 });
    const reset = page.getByRole('button', { name: /^Reset app data/ }); const dlg = page.getByRole('alertdialog');
    await reset.click(); await dlg.waitFor();
    assert.match(await dlg.innerText(), /All 2 saved experiments and their pictures will be removed/);
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Cancel');
    await page.keyboard.press('Enter'); await dlg.waitFor({ state: 'detached' });
    assert.equal((await dbInfo(page)).count, 2, 'Enter on the initial focus did not reset');
    await reset.click(); await dlg.waitFor(); await page.keyboard.press('Escape'); await dlg.waitFor({ state: 'detached' });
    assert.equal((await dbInfo(page)).count, 2, 'Escape cancels');
    await reset.click(); await dlg.waitFor();
    await dlg.getByRole('button', { name: 'Reset data' }).click();
    await page.getByText('No saved experiments yet').waitFor();
    assert.match(await page.locator('#toast').innerText(), /All saved experiments were deleted\./);
    assert.equal((await dbInfo(page)).exists, false, 'database is gone right after Reset');
    await page.waitForTimeout(1_000);                                                // observation window (no event to wait for): nothing may re-open or re-create the DB
    assert.equal((await dbInfo(page)).exists, false, 'database was not silently recreated');
    await page.locator('#stepper .step-btn').nth(0).click(); await page.locator('#stepper .step-btn').nth(4).click();
    await page.waitForTimeout(300);
    assert.equal((await dbInfo(page)).exists, false, 'revisiting step 5 does not recreate it');
    assert.equal(await page.locator('#step-5 .work-area').isVisible(), true, 'the picture on screen is untouched');
    // the next explicit Save works again (database recreated by that Save, with exactly that record)
    await page.locator('#s5-name').fill('After reset'); await page.getByRole('button', { name: 'Save experiment' }).click();
    await page.locator('#step-5 .saved-item').waitFor();
    assert.deepEqual(await dbInfo(page), { exists: true, count: 1 });
    await close();
  });

  // ================================================================== 5. keyboard
  /** Tab through the visible step; every visible focusable control must be reached and show a focus indicator. */
  async function tabAudit(page) {
    const expected = await page.evaluate(() => {
      const scope = [document.querySelector('#steps section:not([hidden])'), document.querySelector('#step-footer')];
      const out = [];
      scope.forEach((root) => root.querySelectorAll('a[href],button,input,select,textarea,[tabindex]').forEach((e) => {
        if (e.disabled || e.tabIndex < 0 || e.type === 'hidden' || e.hidden || (e.type === 'radio' && !e.checked) || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') return;
        e.dataset.qaIdx = String(out.length);
        out.push(`${e.tagName.toLowerCase()}${e.type ? `[${e.type}]` : ''}${e.getAttribute('aria-label') ? ` "${e.getAttribute('aria-label')}"` : e.id ? `#${e.id}` : ` "${(e.textContent || '').trim().slice(0, 30)}"`}`);
      }));
      return out;
    });
    await page.evaluate(() => document.querySelector('#steps section:not([hidden]) h2').focus());
    const reached = new Map();
    for (let i = 0; i < expected.length + 25; i++) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => { const e = document.activeElement; if (!e || e.dataset.qaIdx === undefined) return null; const c = getComputedStyle(e); return { idx: Number(e.dataset.qaIdx), outline: c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0, shadow: c.boxShadow !== 'none' }; });
      if (info && !reached.has(info.idx)) reached.set(info.idx, info);
    }
    const unreached = expected.filter((_, i) => !reached.has(i));
    const noFocusRing = [...reached.entries()].filter(([, v]) => !v.outline && !v.shadow).map(([i]) => expected[i]);
    return { expected, unreached, noFocusRing };
  }
  async function sliderAudit(page) {
    return page.evaluate(() => [...document.querySelectorAll('#steps section:not([hidden]) input[type=range]')].filter((e) => e.getClientRects().length).map((e) => ({
      name: (e.labels && e.labels[0]?.textContent) || e.getAttribute('aria-label') || '', vt: e.getAttribute('aria-valuetext') || '', value: e.value, min: e.min, max: e.max,
    })));
  }

  test('I2 keyboard: Tab reaches every control in stages 1-5 (Guided and Free), focus rings are visible, sliders have names and aria-valuetext', async () => {
    const { page, close } = await open();
    const problems = [];
    const audit = async (label) => {
      const a = await tabAudit(page); const sl = await sliderAudit(page);
      if (a.unreached.length) problems.push(`${label}: not reached by Tab: ${a.unreached.join(' | ')}`);
      if (a.noFocusRing.length) problems.push(`${label}: no visible focus ring: ${a.noFocusRing.join(' | ')}`);
      for (const s of sl) { if (!s.name) problems.push(`${label}: slider without a name`); if (!s.vt) problems.push(`${label}: ${s.name} has no aria-valuetext`); }
      assert.ok(a.expected.length >= 3, `${label}: found ${a.expected.length} controls`);
    };
    const both = async (n, extra) => { await audit(`stage ${n} guided`); await setMode(page, 'free'); if (extra) await extra(); await audit(`stage ${n} free`); await setMode(page, 'guided'); };
    await both(1);
    await slider(page, 'Blue (B)').fill('255'); await clickNext(page); await VIS(page).locator('#step2-heading').waitFor();
    await both(2);
    await page.locator('#step-2 [data-example="pink"]').click(); await page.locator('#step-2 [data-example="darkred"]').click(); await clickNext(page);
    await both(3);
    await slider(page, 'Hue (H)').fill('0'); await slider(page, 'Hue (H)').fill('150'); await clickNext(page);
    await both(4, async () => { await page.getByRole('button', { name: /Add saturation and value limits/ }).click(); });
    await answer(page, 'step4.check.1', 'a'); await clickNext(page);
    await expectSelected(page, 107449, 960000);
    await audit('stage 5 guided');
    await setMode(page, 'free');
    await audit('stage 5 free, Fruit table loaded');
    await pickSample(page, 'fruit-table.png');
    await page.locator('#s5-name').fill('Kbd'); await page.getByRole('button', { name: 'Save experiment' }).click(); await page.locator('#step-5 .saved-item').waitFor();
    await audit('stage 5 free with a saved item and Reset');                          // loaded, with a saved item and Reset
    assert.deepEqual(problems, [], problems.join('\n'));
    await close();
  });

  test('I2b keyboard: arrows, Page keys, Home and End move sliders and update aria-valuetext; typed exact values work', async () => {
    const { page, close } = await open();
    const b = slider(page, 'Blue (B)');
    await b.fill('100');
    await b.focus();
    const vt = () => b.getAttribute('aria-valuetext');
    const v0 = Number(await b.inputValue());
    await page.keyboard.press('ArrowRight'); assert.equal(Number(await b.inputValue()), v0 + 1); assert.equal(await vt(), `Blue ${v0 + 1}`);
    await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); assert.equal(Number(await b.inputValue()), v0 - 1);
    await page.keyboard.press('ArrowUp'); assert.equal(Number(await b.inputValue()), v0);
    await page.keyboard.press('PageUp'); const up = Number(await b.inputValue()) - v0; assert.ok(up > 1, `PageUp moved by ${up}`);
    await page.keyboard.press('End'); assert.equal(await b.inputValue(), '255'); assert.equal(await vt(), 'Blue 255');
    await page.keyboard.press('Home'); assert.equal(await b.inputValue(), '0'); assert.equal(await vt(), 'Blue 0');
    assert.equal(await page.locator('#next-btn').getAttribute('aria-disabled'), null, 'keyboard-only: End on Blue (B) = 255 finishes experiment 1 and unlocks Next');
    await page.keyboard.press('Tab');
    const soft = [];
    const afterSlider = await page.evaluate(() => document.activeElement.getAttribute('aria-label'));
    if (afterSlider !== 'Blue (B), exact value') soft.push(`ux-flow 7.1: after the Blue slider Tab goes to "${afterSlider}", expected its own number field "Blue (B), exact value" (the number field comes BEFORE the slider in the DOM)`);
    const num = page.getByLabel('Blue (B), exact value', { exact: true });
    await num.focus(); await page.keyboard.press('Control+A'); await page.keyboard.type('90'); await page.keyboard.press('Tab');
    assert.equal(await b.inputValue(), '90'); assert.equal(await vt(), 'Blue 90');
    // hue valuetext carries degrees and the rule sliders carry Minimum/Maximum
    await page.locator('#next-btn').click(); await page.locator('#step-2 [data-example="pink"]').click(); await page.locator('#step-2 [data-example="darkred"]').click(); await page.locator('#next-btn').click();
    const h = slider(page, 'Hue (H)'); await h.focus(); await page.keyboard.press('End');
    assert.equal(await h.getAttribute('aria-valuetext'), 'Hue 179, 358 degrees');
    await close();
    assert.deepEqual(soft, [], soft.join('\n'));
  });

  // ================================================================== 6. responsiveness
  for (const vp of [{ w: 390, h: 844 }, { w: 320, h: 640 }]) {
    test(`V1 ${vp.w}x${vp.h}: no horizontal scroll on the introduction, all pages and stages 1-5 (guided and Free); the result strip is visible in stages 3-5`, async () => {
      const { page, close } = await open({ viewport: { width: vp.w, height: vp.h } }, { start: false });
      const bad = [];
      const chk = async (label) => { await wide(page, label, bad); if (bad.length && bad.at(-1).startsWith(label)) bad[bad.length - 1] += ` culprits: ${(await culprits(page)).join(', ')}`; };
      const both = async (label, extra) => { await chk(`${label} guided`); await setMode(page, 'free'); await chk(`${label} free`); if (extra) await extra(); await setMode(page, 'guided'); };
      await chk('introduction'); await startLab(page);
      await both('stage 1');
      await slider(page, 'Blue (B)').fill('255'); await clickNext(page); await both('stage 2');
      await page.locator('#step-2 [data-example="pink"]').click(); await page.locator('#step-2 [data-example="darkred"]').click(); await clickNext(page);
      const stripVisible = async (label) => {
        const r = await page.locator('section.step:not([hidden]) .sticky-strip').boundingBox();
        const vis = await page.locator('section.step:not([hidden]) .sticky-strip').isVisible();
        await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight / 2));
        const r2 = await page.locator('section.step:not([hidden]) .sticky-strip').boundingBox();
        await page.evaluate(() => scrollTo(0, 0));
        const inView = (b) => b && b.y >= -1 && b.y < vp.h && b.height > 0;
        if (!vis || !inView(r2)) bad.push(`${label}: strip visible=${vis}, at top ${JSON.stringify(r)}, after scrolling to mid-page ${JSON.stringify(r2)}`);
        assert.ok(((await page.locator('section.step:not([hidden]) .sticky-strip').innerText()).trim().length > 0), `${label}: strip has text`);
      };
      await both('stage 3'); await stripVisible('stage 3');
      await slider(page, 'Hue (H)').fill('0'); await slider(page, 'Hue (H)').fill('150'); await clickNext(page);
      await page.waitForFunction(() => document.querySelector('#step-4 .result-sentence')?.textContent.length > 0);
      await both('stage 4', async () => { await page.getByRole('button', { name: /Add saturation and value limits/ }).click(); await chk('stage 4 disclosure open'); }); await stripVisible('stage 4');
      await answer(page, 'step4.check.1', 'a'); await clickNext(page);
      await expectSelected(page, 107449, 960000);
      await chk('stage 5 guided'); await stripVisible('stage 5 guided');
      assert.match(await page.locator('section.step:not([hidden]) .sticky-strip').innerText(), /11\.2 %/, 'stage 5 guided strip shows the live percent');
      await setMode(page, 'free');
      await pickSample(page, 'fruit-table.png'); await expectSample(page, S.fruit, await totalOf(page));
      await chk('stage 5 free loaded'); await stripVisible('stage 5');
      assert.match(await page.locator('section.step:not([hidden]) .sticky-strip').innerText(), /6\.8 %/, 'stage 5 strip shows the live percent');
      await shot(page, `v1-${vp.w}x${vp.h}-step5.png`, { fullPage: true });
      await page.locator('#s5-name').fill('Narrow'); await page.getByRole('button', { name: 'Save experiment' }).click(); await page.locator('#step-5 .saved-item').waitFor(); await chk('stage 5 with saved list');
      await page.getByRole('button', { name: 'Delete Narrow' }).click(); await page.getByRole('alertdialog').waitFor();
      const dlg = await page.getByRole('alertdialog').boundingBox();
      if (dlg.x < 0 || dlg.x + dlg.width > vp.w) bad.push(`dialog sticks out: ${JSON.stringify(dlg)}`);
      await page.keyboard.press('Escape');
      for (const p of ['/how-it-works.html', '/resources.html']) { await page.goto(env.server.url + p); await chk(p); }
      assert.deepEqual(bad, [], bad.join('\n'));
      await close();
    });
  }

  test('V2 at 390 px controls are at least 44 px tall (touch targets): introduction, stage 1 guided and Free, stage 4 guided (choices, disclosure)', async () => {
    const { page, close } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true }, { start: false });
    const measure = () => page.evaluate(() => [...document.querySelectorAll('button, input:not([type=hidden]), a')].filter((e) => e.getClientRects().length && !e.closest('.skip-link') && !e.disabled && !e.closest('[hidden]'))
      .map((e) => { const t = e.type === 'radio' ? e.closest('label') || e : e;             // a radio is operated through its label
        return { n: `${e.tagName.toLowerCase()}${e.type ? `[${e.type}]` : ''} ${(e.getAttribute('aria-label') || e.textContent || e.id || '').trim().slice(0, 28)}`, h: Math.round(t.getBoundingClientRect().height) }; }).filter((x) => x.h < 44));
    const small = { introduction: await measure() };
    await startLab(page); small['stage 1 guided'] = await measure();
    await setMode(page, 'free'); small['stage 1 free'] = await measure(); await setMode(page, 'guided');
    await reachStep(page, 4); small['stage 4 guided'] = await measure();
    const bad = Object.fromEntries(Object.entries(small).filter(([, v]) => v.length));
    assert.deepEqual(bad, {}, `controls under 44 px: ${JSON.stringify(bad)}`);
    await close();
  });

  test('R1 1366x768: step 5 live result strip shows the % at scrollY 0 and while scrolling; the meter beside the rule stays reachable (decisions.md meter fold)', async () => {
    const { page, close } = await open({ viewport: { width: 1366, height: 768 } });
    await reachStep(page, 5, FREE);
    await page.evaluate(() => scrollTo(0, 0));
    await pickSample(page, 'fruit-table.png'); const m0 = await expectSample(page, S.fruit, await totalOf(page));
    const probe = () => page.evaluate(() => {
      const strip = document.querySelector('#step-5 .sticky-strip'); const pctEl = strip?.querySelector('.strip-pct');
      const b = strip?.getBoundingClientRect(); const cs = strip && getComputedStyle(strip);
      return { scrollY: Math.round(scrollY), vh: innerHeight, shown: !!strip && !strip.hidden && cs.display !== 'none' && cs.visibility !== 'hidden', top: b && Math.round(b.top), bottom: b && Math.round(b.bottom), text: pctEl?.textContent.trim() ?? '', meterTop: Math.round(document.querySelector('#step-5 .panel--meter').getBoundingClientRect().top) };
    });
    const p0 = await probe();
    console.log(`# R1 at scrollY ${p0.scrollY}: ${JSON.stringify(p0)}`);
    await shot(page, 'r1-1366x768-step5-first-viewport.png');
    assert.equal(p0.scrollY, 0);
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('has-wide-strip')), true, 'html.has-wide-strip is set in step 5');
    assert.ok(p0.shown, 'result strip is not displayed at 1366 wide in step 5');
    assert.ok(p0.top >= 0 && p0.bottom <= p0.vh, `strip must be fully inside the viewport: top ${p0.top}, bottom ${p0.bottom}, viewport ${p0.vh}`);
    assert.ok(p0.text.includes(m0.pct.trim().split(' ')[0]), `strip shows "${p0.text}", meter shows "${m0.pct}"`);
    await page.mouse.move(683, 400); await page.mouse.wheel(0, 400);
    await page.waitForFunction(() => scrollY >= 300);
    await nextFrame(page);
    const p1 = await probe();
    console.log(`# R1 after scrolling: ${JSON.stringify(p1)}`);
    assert.ok(p1.scrollY >= 300, `page did not scroll (scrollY ${p1.scrollY})`);
    assert.ok(p1.shown && p1.top >= 0 && p1.bottom <= p1.vh, `strip left the viewport after scrolling: ${JSON.stringify(p1)}`);
    assert.ok(p1.text.includes(m0.pct.trim().split(' ')[0]), `strip text after scroll "${p1.text}"`);
    // the meter itself is reachable: scroll it into view and make sure nothing (e.g. the sticky strip) covers its readout
    await page.locator('#step-5 .readout-xl').scrollIntoViewIfNeeded();
    const reach = await page.evaluate(() => {
      const el = document.querySelector('#step-5 .readout-xl'); const b = el.getBoundingClientRect();
      const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return { inView: b.top >= 0 && b.bottom <= innerHeight, hitIsMeter: !!hit && !!hit.closest('#step-5 .panel--meter') };
    });
    assert.ok(reach.inView, `meter readout cannot be scrolled into the viewport: ${JSON.stringify(reach)}`);
    assert.ok(reach.hitIsMeter, 'meter readout is covered by another element (sticky strip or header)');
    await close();
  });

  for (const z of [{ name: '640x400 (1280x800 at 200% zoom)', opts: { viewport: { width: 640, height: 400 } } }, { name: '1280x800 at device scale 2', opts: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 } }]) {
    test(`V3 200% zoom, ${z.name}: no horizontal scroll, nothing clipped, all pages`, async () => {
      const { page, close } = await open(z.opts, { start: false });
      const bad = [];
      await wide(page, 'introduction', bad); await startLab(page); await wide(page, 'stage 1', bad);
      for (const n of [3, 4]) { await reachStep(page, n); await wide(page, `stage ${n} guided`, bad); await setMode(page, 'free'); await wide(page, `stage ${n} free`, bad); await setMode(page, 'guided'); }
      await reachStep(page, 5, FREE); await wide(page, 'stage 5 free', bad);
      await pickSample(page, 'fruit-table.png'); await expectSample(page, S.fruit, await totalOf(page)); await wide(page, 'step 5 loaded', bad);
      await page.locator('#s5-name').fill('Zoom'); await page.getByRole('button', { name: 'Save experiment' }).click(); await page.locator('#step-5 .saved-item').waitFor(); await wide(page, 'step 5 saved', bad);
      // numbers must not truncate: no .num element whose text overflows its box
      const clipped = await page.evaluate(() => [...document.querySelectorAll('.num, .readout, .readout-xl, .readout-m, .field-number')].filter((e) => e.getClientRects().length && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible').map((e) => e.className));
      if (clipped.length) bad.push(`clipped numbers: ${clipped.join(', ')}`);
      await shot(page, `v3-${z.opts.viewport.width}-${z.opts.deviceScaleFactor ?? 1}x-step5.png`, { fullPage: true });
      for (const p of ['/how-it-works.html', '/resources.html']) { await page.goto(env.server.url + p); await wide(page, p, bad); }
      assert.deepEqual(bad, [], bad.join('\n'));
      await close();
    });
  }

  // ================================================================== 7. themes and preferences
  const profiles = [
    { name: 'light', opts: {} },
    { name: 'dark', opts: { colorScheme: 'dark' } },
    { name: 'reduced-motion', opts: { reducedMotion: 'reduce' } },
    { name: 'forced-colors', opts: { forcedColors: 'active' } },
    { name: 'more-contrast-dark', opts: { contrast: 'more', colorScheme: 'dark' } },
  ];
  for (const p of profiles) {
    test(`T1 ${p.name}: renders steps 1, 4, 5 and the dialog (screenshots at scale 1), no overflow, checks for broken styles`, async () => {
      const { page, close, errors } = await open({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, ...p.opts });
      const bad = [];
      const contrast = () => page.evaluate(() => {
        const parse = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; };
        const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
        const L = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
        const bgOf = (el) => { const layers = []; for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.backgroundImage !== 'none') return null; const c = parse(cs.backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a === 1) break; } } let base = { r: 255, g: 255, b: 255 }; if (!layers.length || layers.at(-1).a < 1) { base = parse(getComputedStyle(document.body).backgroundColor) || base; } for (const l of layers.reverse()) base = { r: l.r * l.a + base.r * (1 - l.a), g: l.g * l.a + base.g * (1 - l.a), b: l.b * l.a + base.b * (1 - l.a) }; return base; };
        const out = [];
        for (const sel of ['.step-heading', '.lead', '.field-label', '.note', '.readout', '.prompt', '.btn-primary', '.btn-secondary', '.panel-title', '.site-nav a', '.goal-text', '.lb__label', '.exp-title', '.choice-text', '.unlock-line', '.mode-help', '.exp-watch']) {
          const el = [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length); if (!el) continue;
          const fg = parse(getComputedStyle(el).color); const bg = bgOf(el); if (!fg || !bg) continue;
          const [a, b] = [L(fg) + 0.05, L(bg) + 0.05]; out.push({ sel, ratio: Math.round((Math.max(a, b) / Math.min(a, b)) * 100) / 100 });
        }
        return out;
      });
      const checkPage = async (label) => {
        await wide(page, `${p.name} ${label}`, bad);
        if (p.name !== 'forced-colors') for (const c of await contrast()) if (c.ratio < 4.5) bad.push(`${p.name} ${label}: contrast ${c.ratio}:1 for ${c.sel}`);
      };
      await checkPage('step 1 guided'); await shot(page, `t1-${p.name}-1-step1.png`);
      await setMode(page, 'free'); await page.getByRole('button', { name: 'Reset these controls', exact: true }).click();     // V2: guided starts black, the V1 orange is Free's start
      await page.waitForFunction(() => getComputedStyle(document.querySelector('#step-1 .swatch')).backgroundColor === 'rgb(255, 128, 0)', null, { timeout: 5_000 }).catch(() => {});
      const sw = await page.locator('#step-1 .swatch').evaluate((e) => getComputedStyle(e).backgroundColor);
      if (sw !== 'rgb(255, 128, 0)') bad.push(`${p.name}: step 1 swatch painted ${sw}, expected the exact color rgb(255, 128, 0)`);
      await reachStep(page, 4);
      await page.waitForFunction(() => document.querySelector('#step-4 .result-sentence')?.textContent.length > 0);
      await checkPage('step 4'); await shot(page, `t1-${p.name}-2-step4.png`);
      const tile = await page.locator('#step-4 .tile-wrap.is-active .mask-tile').evaluate((e) => getComputedStyle(e).backgroundColor);
      if (tile !== 'rgb(255, 255, 255)') bad.push(`${p.name}: selected mask tile painted ${tile}, expected white`);
      await reachStep(page, 5, FREE);
      await pickSample(page, 'autumn-garden.png'); await expectSample(page, S.autumn, await totalOf(page));
      await checkPage('step 5'); await shot(page, `t1-${p.name}-3-step5.png`, { fullPage: true });
      const canvasPaint = await page.evaluate(() => [...document.querySelectorAll('#step-5 canvas')].map((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let nz = 0; for (let i = 0; i < d.length; i += 4 * 97) if (d[i] | d[i + 1] | d[i + 2]) nz++; return nz > 0; }));
      if (!canvasPaint.every(Boolean)) bad.push(`${p.name}: a picture canvas is blank ${canvasPaint}`);
      await page.locator('#s5-name').fill('Theme check'); await page.getByRole('button', { name: 'Save experiment' }).click(); await page.locator('#step-5 .saved-item').waitFor();
      await shot(page, `t1-${p.name}-4-saved-toast.png`);
      await page.getByRole('button', { name: 'Delete Theme check' }).click(); await page.getByRole('alertdialog').waitFor();
      await shot(page, `t1-${p.name}-5-dialog.png`);
      await page.keyboard.press('Escape');
      if (p.name === 'reduced-motion') {
        const dur = await page.evaluate(() => [...document.querySelectorAll('.btn, .slider, .meter-fill, .toast, dialog, .step-btn')].map((e) => { const c = getComputedStyle(e); return Math.max(...c.transitionDuration.split(',').map(parseFloat), ...c.animationDuration.split(',').map(parseFloat)); }));
        if (Math.max(...dur) > 0.011) bad.push(`reduced-motion: found a ${Math.max(...dur)}s transition or animation`);
      }
      if (p.name === 'forced-colors') {
        const fc = await page.evaluate(() => matchMedia('(forced-colors: active)').matches);
        if (!fc) bad.push('forced-colors emulation is not active');
      }
      if (p.name === 'dark') { const sch = await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches); if (!sch) bad.push('dark emulation not active'); const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor); if (bg === 'rgb(255, 255, 255)') bad.push(`dark: body background is still white (${bg})`); }
      assert.deepEqual(errors, [], errors.join(' | '));
      assert.deepEqual(bad, [], bad.join('\n'));
      await close();
    });
  }

  // ================================================================== 8. memory and latest-wins
  test('M3 100 rapid step-5 slider changes: worker heap stays flat; UI is latest-wins (no stale result painted); step 5 stays responsive', async () => {
    const { page, close, errors } = await open();
    await reachStep(page, 5, FREE);
    await pickSample(page, 'fruit-table.png');
    const total = await totalOf(page);
    await expectSample(page, S.fruit, total);
    const sweep = () => page.evaluate(async () => {
      const el = document.querySelector('#step-5 input[id^="s5-h-max-"][id$="-range"]');
      const seen = window.__m3seen = []; const mo = window.__m3mo = new MutationObserver(() => seen.push(document.querySelector('#step-5 .panel--meter .readout-m').textContent));
      mo.observe(document.querySelector('#step-5 .panel--meter .readout-m'), { childList: true, characterData: true, subtree: true });
      const tasks = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) tasks.push(Math.round(e.duration)); }).observe({ entryTypes: ['longtask'] });
      const t0 = performance.now();
      for (let i = 0; i < 100; i++) {
        el.value = String(36 + Math.round(i * 0.99)); el.dispatchEvent(new Event('input', { bubbles: true }));
        if (i % 5 === 0) await new Promise((r) => requestAnimationFrame(r)); else if (i % 2) await new Promise((r) => setTimeout(r, 0));
      }
      const elapsed = Math.round(performance.now() - t0);
      return { elapsed, finalValue: el.value, tasks };       // paints are read AFTER the worker settled (window.__m3seen): measured 2026-12-10, the V1 build also paints 0 times inside a 330 ms burst and once right after it
    });
    await sweep();                                                                    // warm-up (heap growth, if any, happens here)
    await quiesce(page);
    const heap0 = await heapBytes(page);
    for (let round = 0; round < 2; round++) {
      await slider(page, 'Max hue').fill('36'); await quiesce(page);
      const r = await sweep();
      await quiesce(page);
      r.seen = await page.evaluate(() => { window.__m3mo.disconnect(); return window.__m3seen; });
      const counts = r.seen.map((s) => num(s.match(/Selected: ([\d,]+)/)[1]));
      for (let i = 1; i < counts.length; i++) assert.ok(counts[i] >= counts[i - 1], `stale result painted: ${counts[i - 1]} then ${counts[i]} (position ${i}) while the max hue only increases`);
      // Legitimate: if the worker answers after the whole burst, only the final result is painted (counts.length === 1). The invariants are monotone order (above) and a final paint equal to the final rule (below).
      assert.ok(counts.length >= 1, 'the UI painted no result at all after 100 changes');
      assert.ok(counts.length < 100, `latest-wins: ${counts.length} paints for 100 changes`);
      const finalShown = (await meter(page)).selected;
      assert.equal(counts.at(-1), finalShown, 'last painted value is what stays on screen');
      // reference: the same final rule applied from a fresh state must show the same number
      await slider(page, 'Max hue').fill('40'); await quiesce(page);
      await slider(page, 'Max hue').fill(r.finalValue);
      await page.waitForFunction((w) => document.querySelector('#step-5 .panel--meter .readout-m').textContent.includes(w), fmt(finalShown), { timeout: 10_000 });
      console.log(`# M3 round ${round + 1}: 100 changes in ${r.elapsed} ms, ${counts.length} paints, final ${fmt(finalShown)}, longtasks ${JSON.stringify(r.tasks)}`);
      assert.ok(Math.max(0, ...r.tasks) < 250, `main-thread long task ${Math.max(...r.tasks)} ms during the sweep`);
    }
    const heap1 = await heapBytes(page);
    console.log(`# M3 worker heap: ${heap0} B after warm-up, ${heap1} B after 200 more rapid changes`);
    assert.ok(heap1 <= heap0, `worker heap grew ${heap0} -> ${heap1}`);
    assert.deepEqual(errors, [], errors.join(' | '));
    await close();
  });

  test('M2 choosing another picture 20 times keeps the worker heap flat', async () => {
    const { page, close } = await open();
    await reachStep(page, 5, FREE);
    await pickSample(page, 'fruit-table.png'); await expectSample(page, S.fruit, await totalOf(page));
    const total = await totalOf(page);
    const heap0 = await heapBytes(page);
    for (let i = 0; i < 10; i++) {
      await pickSample(page, 'autumn-garden.png'); await expectSample(page, S.autumn, total);
      await pickSample(page, 'fruit-table.png'); await expectSample(page, S.fruit, total);
    }
    const heap1 = await heapBytes(page);
    console.log(`# M2 worker heap: ${heap0} B -> ${heap1} B after 20 picture changes`);
    assert.ok(heap1 <= heap0, `heap grew ${heap0} -> ${heap1}`);
    await close();
  });

  // ================================================================== 9. Leo's open items
  test('T2 isolated-colors frame draws a checkerboard (computed backgroundImage has a conic-gradient)', async () => {
    const { page, close } = await open();
    await reachStep(page, 5, FREE);
    await pickSample(page, S.fruit.file); await expectSample(page, S.fruit, await totalOf(page));
    const bg = await page.locator('#step-5 .panel--picture').nth(2).locator('.canvas-frame').evaluate((e) => { const c = getComputedStyle(e); return { cls: e.className, image: c.backgroundImage, size: c.backgroundSize }; });
    assert.match(bg.image, /conic-gradient/, `isolated frame backgroundImage is "${bg.image}" (class ${bg.cls}); the checkerboard shorthand is overridden`);
    await close();
  });

  test('A9 stepper accessible names contain the visible short label (label in name, WCAG 2.5.3)', async () => {
    const { page, close } = await open();
    const check = async () => (await page.$$eval('#stepper .step-btn', (bs) => bs.map((b) => ({ label: b.querySelector('.step-label').textContent.trim(), name: b.getAttribute('aria-label') })))).filter((x) => !x.name.toLowerCase().includes(x.label.toLowerCase()));
    assert.deepEqual(await check(), [], 'locked state');
    await slider(page, 'Blue (B)').fill('255');
    assert.deepEqual(await check(), [], 'done / available states');
    await close();
  });

  test('P11 a blocked Reset shows storage.resetBlocked (no button) and finishes when the other tab closes', async () => {
    const { context, page, close } = await open();
    await reachStep(page, 5, FREE);
    await pickSample(page, S.fruit.file); await expectSample(page, S.fruit, await totalOf(page));
    await page.locator('#s5-name').fill('Blocked'); await page.getByRole('button', { name: 'Save experiment' }).click(); await page.locator('#step-5 .saved-item').waitFor();
    // a second page of the same origin holds a connection that ignores versionchange (an old tab)
    const other = await context.newPage(); await other.goto(env.server.url + '/__qa/blank.html');
    await other.evaluate(() => new Promise((res, rej) => { const r = indexedDB.open('pixels-to-vision'); r.onsuccess = () => { window.__held = r.result; res(); }; r.onerror = () => rej(r.error); }));
    await page.bringToFront();
    await page.getByRole('button', { name: /^Reset app data/ }).click(); await page.getByRole('alertdialog').getByRole('button', { name: 'Reset data' }).click();
    const banner = page.locator('#step-5 .panel--saved .strip');
    await banner.first().waitFor({ timeout: 10_000 });
    const text = await banner.first().innerText();
    assert.match(text, /Another tab with this lesson is open\. The reset will finish when you close it\./, `banner says: ${text}`);
    assert.equal(await banner.first().locator('button').count(), 0, 'no action button on the blocked-reset notice');
    assert.equal(await banner.first().getAttribute('role'), 'status');
    await other.close();                                                              // releases the held connection: the reset completes by itself
    await page.waitForFunction(() => /No saved experiments yet/.test(document.querySelector('#step-5 .list-body')?.textContent || ''), null, { timeout: 10_000 });
    assert.equal(await page.locator('#step-5 .panel--saved .strip').count(), 0, 'banner clears');
    await close();
  });

  test('U1 upload cap: 25 MB (matches copy.md); exactly 25 MB loads, one byte more shows the size error; wrong type is refused', async () => {
    const copy = fs.readFileSync(path.join(REPO_ROOT, 'docs/design/copy.md'), 'utf8');
    const proposed = Number(copy.match(/proposed (\d+)/)?.[1]);
    const { page, close, errors } = await open();
    const code = await page.evaluate(async () => (await import('/js/image/pipeline.js')).MAX_FILE_MB);
    assert.equal(code, proposed, `site cap ${code} MB vs copy.md "proposed ${proposed}"`);
    await reachStep(page, 5, FREE);
    const LIMIT = 25 * 1024 * 1024;
    const padded = (size) => Buffer.concat([bandsPng, Buffer.alloc(size - bandsPng.length)]);   // decoders ignore bytes after IEND
    await upload(page, padded(LIMIT + 1), 'too-big.png');
    const err = page.locator('#step-5 .panel--source .strip--fail');
    await err.waitFor();
    assert.match(await err.innerText(), /larger than 25 MB/);
    assert.match(await page.locator('#step-5 .panel--picture canvas').first().getAttribute('aria-label'), /fruit-table\.png/, 'nothing new loaded: the Fruit table (loaded when stage 5 opened, deliberate V2 change) is still the picture on screen');
    await upload(page, padded(LIMIT), 'exactly-25mb.png');
    await expectSelected(page, 20000, 20000);
    assert.equal(await err.count(), 0, 'the error clears when a valid picture loads');
    await upload(page, Buffer.from('hello'), 'notes.txt', 'text/plain');
    await err.waitFor(); assert.match(await err.innerText(), /isn't a JPG or PNG/);
    await upload(page, Buffer.from('not really a png'), 'broken.png');
    await page.waitForFunction(() => /couldn't be opened/.test(document.querySelector('#step-5 .panel--source .strip--fail')?.textContent || ''));
    assert.deepEqual(errors.filter((e) => !/Failed to load resource|\[step5\]|InvalidStateError|could not be decoded|source image/i.test(e)), [], errors.join(' | '));
    await close();
  });

  test('U2 a 2000x1000 PNG is downscaled to 1600 px long edge with a note; the original file is what Save stores', async () => {
    const { page, close } = await open();
    await reachStep(page, 5, FREE);
    const big = encodePngRGB(2000, 1000, (x) => (x < 1000 ? [255, 128, 0] : [0, 0, 255]));
    await upload(page, big, 'big.png');
    await page.waitForFunction(() => /1600 × 800/.test(document.querySelector('#step-5 .work-area')?.textContent || ''));
    await page.waitForFunction(() => [...document.querySelectorAll('#step-5 canvas')].every((c) => c.width === 1600 && c.height === 800));
    assert.deepEqual(await page.$$eval('#step-5 canvas', (cs) => cs.map((c) => `${c.width}x${c.height}`)), ['1600x800', '1600x800', '1600x800']);
    await setRule(page, [10, 200, 0], [20, 255, 255]);
    await page.waitForFunction(() => /^50\.0|^49\.9|^50\.1/.test(document.querySelector('#step-5 .readout-xl').textContent), null, { timeout: 10_000 });
    await page.getByRole('button', { name: 'Save experiment' }).click(); await page.locator('#step-5 .saved-item').waitFor();
    const rec = await page.evaluate(async () => { const db = await new Promise((res) => { const r = indexedDB.open('pixels-to-vision'); r.onsuccess = () => res(r.result); }); const rec = await new Promise((res) => { const q = db.transaction('experiments').objectStore('experiments').getAll(); q.onsuccess = () => res(q.result[0]); }); db.close(); return { size: rec.image.size, w: rec.width, h: rec.height, name: rec.name }; });
    assert.equal(rec.size, big.length, 'original file kept'); assert.deepEqual([rec.w, rec.h], [2000, 1000]); assert.equal(rec.name, 'Untitled experiment');
    await close();
  });

  test('U3 EXIF orientation: a JPEG tagged "rotate 90" is shown upright (100x200), the untagged control stays 200x100', async () => {
    const { page, close } = await open();
    const jpegB64 = await page.evaluate(async () => {
      const c = document.createElement('canvas'); c.width = 200; c.height = 100; const x = c.getContext('2d');
      x.fillStyle = '#ff0000'; x.fillRect(0, 0, 100, 100); x.fillStyle = '#0000ff'; x.fillRect(100, 0, 100, 100);
      const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.95));
      const b = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (const v of b) s += String.fromCharCode(v); return btoa(s);
    });
    const jpeg = Buffer.from(jpegB64, 'base64');
    assert.deepEqual([jpeg[0], jpeg[1]], [0xff, 0xd8], 'encoder gave a JPEG');
    const tiff = Buffer.from([0x4d, 0x4d, 0x00, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0, 0, 0]);   // big-endian, one entry: Orientation (0x0112) = 6
    const body = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]);
    const app1 = Buffer.concat([Buffer.from([0xff, 0xe1, (body.length + 2) >> 8, (body.length + 2) & 255]), body]);
    const rotated = Buffer.concat([jpeg.subarray(0, 2), app1, jpeg.subarray(2)]);
    await reachStep(page, 5, FREE);
    await upload(page, jpeg, 'plain.jpg', 'image/jpeg');
    await page.waitForFunction(() => /200 by 100/.test(document.querySelector('#step-5 .panel--picture canvas')?.getAttribute('aria-label') || ''));
    await upload(page, rotated, 'rotated.jpg', 'image/jpeg');
    try { await page.waitForFunction(() => /100 by 200/.test(document.querySelector('#step-5 .panel--picture canvas')?.getAttribute('aria-label') || ''), null, { timeout: 8_000 }); }
    catch { assert.fail(`rotated JPEG shown as: ${await page.locator('#step-5 .panel--picture canvas').first().getAttribute('aria-label')} (expected 100 by 200)`); }
    // red was the left half; rotated 90 clockwise it is the top half
    const px = await page.evaluate(() => { const c = document.querySelector('#step-5 .panel--picture canvas'); const x = c.getContext('2d'); const top = x.getImageData(50, 20, 1, 1).data; const bot = x.getImageData(50, 180, 1, 1).data; return [[...top], [...bot]]; });
    assert.ok(px[0][0] > 200 && px[0][2] < 60, `top should be red: ${px[0]}`); assert.ok(px[1][2] > 200 && px[1][0] < 60, `bottom should be blue: ${px[1]}`);
    await close();
  });

  test('U4 Retry / failure UI: if the engine file is missing the app shows the error strip, step 1 still works', async () => {
    const context = await env.browser.newContext(); opened.push(context); context.setDefaultTimeout(10_000);
    await context.route('**/vendor/opencv-4.13.0.js', (route) => route.fulfill({ status: 404, body: 'Not found' }));
    const page = await context.newPage();
    await page.goto(env.server.url + '/');
    await page.waitForFunction(() => document.documentElement.dataset.engine === 'error', null, { timeout: 30_000 });
    assert.equal(await page.locator('#intro-start').isVisible(), true, 'the introduction does not need the engine');
    assert.equal(await page.locator('#engine-retry').count(), 0, 'no error strip on the introduction (the strip belongs to the lab)');
    await startLab(page);
    await slider(page, 'Blue (B)').fill('255');
    assert.equal(await page.locator('#next-btn').getAttribute('aria-disabled'), null, 'step 1 works without the engine: the experiment still finishes and unlocks Next');
    await page.locator('#next-btn').click();
    await page.locator('#engine-retry').waitFor();
    assert.match(await page.locator('#engine-slot').innerText(), /The color engine couldn't start/);
    assert.match(await page.locator('#step-2 .hsv-value').first().innerText(), /Unavailable|…/);
    await context.unroute('**/vendor/opencv-4.13.0.js');
    await page.locator('#engine-retry').click();
    await page.waitForFunction(() => document.documentElement.dataset.engine === 'ready', null, { timeout: 30_000 });
    await page.waitForFunction(() => /^H \d+/.test(document.querySelector('#step-2 .hsv-value').textContent));
    await page.close();
  });

  // ================================================================== 10. review follow-ups (round 2)
  test('M1 a worker crash during a threshold recovers: data-engine goes loading then ready, the current image and rule are replayed, step 5 redraws the same result', async () => {
    const { page, close, errors } = await open();
    await reachStep(page, 5, FREE);
    await pickSample(page, 'fruit-table.png');
    const total = await totalOf(page);
    await expectSample(page, S.fruit, total);
    await slider(page, 'Max hue').fill('50'); await quiesce(page);
    const before = await meter(page);
    // Observe data-engine from the page so a quick recovery cannot be missed.
    await page.evaluate(() => { window.__engineSeq = [document.documentElement.dataset.engine]; new MutationObserver(() => { const v = document.documentElement.dataset.engine; if (window.__engineSeq.at(-1) !== v) window.__engineSeq.push(v); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-engine'] }); });
    // Crash without an app hook: an uncaught error inside the worker's own scope fires worker.onerror in the client (client.js startWorker).
    // It is thrown from a timer so it is reported as uncaught, in the middle of the next threshold job below.
    const w = workerOf(page);
    await w.evaluate(() => { setTimeout(() => { throw new Error('qa: forced worker crash'); }, 0); });
    await slider(page, 'Max hue').fill('51');            // a threshold request racing the crash
    await page.waitForFunction(() => window.__engineSeq.includes('loading') && window.__engineSeq.at(-1) === 'ready', null, { timeout: 30_000 });
    const seq = await page.evaluate(() => window.__engineSeq);
    console.log(`# M1 data-engine sequence: ${JSON.stringify(seq)}`);
    assert.ok(!seq.includes('error'), `recovery must not surface the error strip: ${JSON.stringify(seq)}`);
    // the replayed image + the CURRENT rule (51) must give the same count a fresh page gives for max hue 51
    await page.waitForFunction(() => document.querySelector('#step-5 .panel--meter')?.getAttribute('aria-busy') === 'false');
    await quiesce(page);
    const after = await meter(page);
    assert.equal(after.total, total, 'same picture after recovery');
    assert.ok(after.selected >= before.selected, `rule is 51 (>= the 50 count): ${before.selected} then ${after.selected}`);
    await slider(page, 'Max hue').fill('50'); await quiesce(page);
    assert.equal((await meter(page)).selected, before.selected, 'engine works after recovery: max hue 50 gives the pre-crash count again');
    assert.equal(await page.evaluate(() => document.querySelector('#engine-retry')), null, 'no Retry strip after a clean automatic recovery');
    assert.equal(errors.filter((e) => !/qa: forced worker crash|\[vision\]|crashed/i.test(e)).length, 0, errors.join(' | '));
    await close();
  });

  test('M3b the final paint of a rapid sweep matches a fresh run of the same rule (no stale result survives)', async () => {
    const { page, close } = await open();
    await reachStep(page, 5, FREE);
    await pickSample(page, 'fruit-table.png'); await expectSample(page, S.fruit, await totalOf(page));
    for (const v of ['60', '45', '75', '30', '50']) await slider(page, 'Max hue').evaluate((el, x) => { el.value = x; el.dispatchEvent(new Event('input', { bubbles: true })); }, v);
    await quiesce(page);
    const rapid = (await meter(page)).selected;
    await slider(page, 'Max hue').fill('90'); await quiesce(page);
    await slider(page, 'Max hue').fill('50'); await quiesce(page);
    assert.equal(rapid, (await meter(page)).selected, 'rapid 60,45,75,30,50 must end where a calm 50 ends');
    await close();
  });

  test('m3 Retry keeps focus: Tab to Retry, press it while the engine is still failing; focus stays on Retry (not lost to body)', async () => {
    const context = await env.browser.newContext(); opened.push(context); context.setDefaultTimeout(10_000);
    await context.route('**/vendor/opencv-4.13.0.js', (route) => route.fulfill({ status: 404, body: 'Not found' }));
    const page = await context.newPage();
    await page.goto(env.server.url + '/');
    await page.waitForFunction(() => document.documentElement.dataset.engine === 'error', null, { timeout: 30_000 });
    await startLab(page);
    await page.locator('#engine-retry').focus();
    await page.keyboard.press('Enter');
    const duringBusy = await page.evaluate(() => document.activeElement?.id);
    assert.equal(duringBusy, 'engine-retry', 'focus on Retry right after pressing it (strip is rebuilt while busy)');
    await page.waitForFunction(() => document.querySelector('#engine-retry') && document.querySelector('#engine-slot .strip')?.getAttribute('aria-busy') === 'false', null, { timeout: 30_000 });
    await nextFrame(page);
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'engine-retry', 'focus still on Retry after the retry failed again');
    // second case: the retry succeeds; focus moves to the heading of the current step (copy/UX intent), never body
    await context.unroute('**/vendor/opencv-4.13.0.js');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.documentElement.dataset.engine === 'ready', null, { timeout: 30_000 });
    const active = await page.evaluate(() => ({ id: document.activeElement?.id, tag: document.activeElement?.tagName }));
    assert.notEqual(active.tag, 'BODY', `focus fell to body after a successful retry: ${JSON.stringify(active)}`);
    await page.close();
  });

  test('V-B5 forced colors: meter fill is visible, the checkerboard and hue legends still render', async () => {
    const { page, close } = await open({ forcedColors: 'active' });
    assert.equal(await page.evaluate(() => matchMedia('(forced-colors: active)').matches), true, 'emulation active');
    await reachStep(page, 5, FREE);
    await pickSample(page, 'fruit-table.png'); await expectSample(page, S.fruit, await totalOf(page));
    const r = await page.evaluate(() => {
      const css = (sel, pseudo) => { const el = [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length); return el ? { el, cs: getComputedStyle(el, pseudo) } : null; };
      const alpha = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return c === 'transparent' ? 0 : 1; const p = m[1].split(/[ ,\/]+/).filter(Boolean); return p[3] === undefined ? 1 : Number(p[3]); };
      const out = {};
      const fill = css('#step-5 .panel--meter .meter-fill');
      out.fill = fill && { bg: fill.cs.backgroundColor, alpha: alpha(fill.cs.backgroundColor), w: Math.round(fill.el.getBoundingClientRect().width), h: Math.round(fill.el.getBoundingClientRect().height) };
      const track = fill && getComputedStyle(fill.el.parentElement);
      out.track = track && { bg: track.backgroundColor, border: track.borderTopColor + ' ' + track.borderTopWidth };
      const cb = css('#step-5 .canvas-frame.checkerboard, #step-5 .checkerboard');
      out.checker = cb && { img: cb.cs.backgroundImage.slice(0, 40), adjust: cb.cs.forcedColorAdjust };
      const strip = css('#step-5 .range-strip--hue');
      out.strip = strip && { img: strip.cs.backgroundImage.slice(0, 40), adjust: strip.cs.forcedColorAdjust };
      const sl = css('#step-5 .slider--hue');
      out.slider = sl && { adjust: sl.cs.forcedColorAdjust, track: getComputedStyle(sl.el, '::-webkit-slider-runnable-track').backgroundImage.slice(0, 40) };
      return out;
    });
    console.log(`# V-B5 forced-colors: ${JSON.stringify(r)}`);
    assert.ok(r.fill, 'meter fill exists'); assert.ok(r.fill.w > 0 && r.fill.h > 0, `meter fill has a size ${JSON.stringify(r.fill)}`);
    assert.ok(r.fill.alpha > 0, `meter fill has no background in forced colors: ${JSON.stringify(r.fill)}`);
    assert.notEqual(r.fill.bg, r.track.bg, `fill and track paint the same color, so the bar is invisible: ${JSON.stringify(r)}`);
    assert.ok(r.checker, 'a checkerboard frame exists in step 5'); assert.match(r.checker.img, /gradient/, 'checkerboard image survives'); assert.equal(r.checker.adjust, 'none');
    if (r.strip) { assert.match(r.strip.img, /gradient/, 'hue range strip gradient survives'); assert.equal(r.strip.adjust, 'none'); }
    assert.ok(r.strip || r.slider, 'a hue legend exists');
    if (r.slider) {
      assert.equal(r.slider.adjust, 'none');
      // getComputedStyle cannot read the slider-track pseudo element, so judge the rendered pixels: a colored legend has many distinct saturated colors along its track.
      const png = (await page.locator('#step-5 .slider--hue:visible').first().screenshot()).toString('base64');
      const sat = await page.evaluate(async (b64) => {
        const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
        const c = new OffscreenCanvas(img.width, img.height); const g = c.getContext('2d'); g.drawImage(img, 0, 0);
        const seen = new Set(); const y = Math.floor(img.height / 2);
        for (let x = 6; x < img.width - 6; x += 4) { const [R, G, B] = g.getImageData(x, y, 1, 1).data; if (Math.max(R, G, B) - Math.min(R, G, B) > 80) seen.add(`${R >> 5},${G >> 5},${B >> 5}`); }
        return seen.size;
      }, png);
      console.log(`# V-B5 hue slider track: ${sat} distinct saturated color bands`);
      assert.ok(sat >= 5, `hue slider track does not render as a color legend in forced colors (${sat} saturated bands)`);
    }
    await shot(page, 'vb5-forced-colors-step5.png', { fullPage: true });
    await close();
  });

  test('narrow step bar, dark theme, reduced transparency: the bar is opaque (no blur, solid background) and its text keeps contrast', async () => {
    const { context, page, close } = await open({ viewport: { width: 390, height: 800 }, colorScheme: 'dark' }, { wait: false });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }, { name: 'prefers-color-scheme', value: 'dark' }] });
    assert.equal(await page.evaluate(() => matchMedia('(prefers-reduced-transparency: reduce)').matches), true, 'reduced-transparency emulation active (CDP)');
    await page.waitForFunction(() => document.documentElement.dataset.engine === 'ready', null, { timeout: 30_000 });
    await startLab(page);
    await reachStep(page, 3);
    await page.evaluate(() => scrollTo(0, 300));
    const r = await page.evaluate(() => {
      const bar = document.querySelector('.stepbar'); const cs = getComputedStyle(bar); const b = bar.getBoundingClientRect();
      const note = document.querySelector('#stepper-narrow');
      const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
      const parse = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; };
      const L = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
      const bg = parse(cs.backgroundColor), fg = parse(getComputedStyle(note).color);
      const [x, y] = [L(fg) + 0.05, L(bg) + 0.05];
      return { backdrop: cs.backdropFilter || cs.webkitBackdropFilter, bg: cs.backgroundColor, alpha: bg.a, ratio: Math.round((Math.max(x, y) / Math.min(x, y)) * 100) / 100, top: Math.round(b.top), dark: matchMedia('(prefers-color-scheme: dark)').matches };
    });
    console.log(`# narrow dark reduced-transparency stepbar: ${JSON.stringify(r)}`);
    await shot(page, 'narrow-dark-reduced-transparency.png');
    assert.equal(r.dark, true);
    assert.ok(r.backdrop === 'none' || r.backdrop === '' || r.backdrop === undefined, `step bar still blurs behind itself: backdrop-filter ${r.backdrop}`);
    assert.equal(r.alpha, 1, `step bar background is translucent (${r.bg}) under reduced transparency`);
    assert.ok(r.ratio >= 4.5, `step label contrast ${r.ratio}:1 on the bar`);
    assert.equal(r.top, 0, 'bar is pinned at the top');
    await close();
  });
});
