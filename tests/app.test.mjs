// End-to-end regression tests of the built app (site/) in Chromium, PORTED TO V3 (decisions D1-D9). Plan: tests/TEST-PLAN.md.
// Each V1 assertion keeps its intent. Where the V1 premise is gone (locks, unlock gates, per-sample presets, the wide result strip) the test
// checks the V3 equivalent instead. Every such change is marked "V3 intent:" next to the test.
// Synthetic fixtures only (tests/png.mjs, tests/fixtures/hsv-reference.json). Screenshots go to the session scratchpad, never into the repo.
import { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setup, skipIfMissing, skipIfNoOpenCV, REPO_ROOT } from './lib.mjs';
import { encodePngRGB, BANDS } from './png.mjs';
import { t } from '../site/js/steps/copy.js';
import {
  test, SHOTS, VIS, slider, num, fmt, nextFrame, engineReady, L, go, setLimits, setSaved, meter, expectSelected, quiesce, totalOf, FRUIT, AUTUMN, expectSample,
  pickSample, upload, setRule, dbInfo, workerOf, heapBytes, wide, culprits, makeOpen,
} from './v3-lib.mjs';

const skip = skipIfMissing('site/index.html', 'site/js/app.js', 'site/js/steps/step5.js', 'site/samples/fruit-table.png') || skipIfNoOpenCV();
if (skip) console.log(skip);

fs.mkdirSync(SHOTS, { recursive: true });
const REF = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'tests/fixtures/hsv-reference.json'), 'utf8'));
const bandsPng = encodePngRGB(BANDS.W, BANDS.H, BANDS.pixelAt);                 // 200x100: 25% green (H60), 40% orange (H15), 35% white
const shot = (page, name, opts = {}) => page.screenshot({ path: path.join(SHOTS, name), ...opts });
const BANDS_TOTAL = BANDS.W * BANDS.H;
const BANDS_GREEN = 5000;                                                        // the V3 default rule (H 45-75) selects only the green band

describe('app (browser)', { skip }, () => {
  let env; const opened = [];
  before(async () => { env = await setup(); });
  after(async () => { await env?.teardown(); });
  const open = makeOpen(() => env, opened);

  // ================================================================== 1. engine, console, network
  test('E1 html[data-engine] goes from loading to ready', async () => {
    const context = await env.browser.newContext(); opened.push(context);
    await context.addInitScript(() => {
      window.__engineSeq = [];
      const rec = () => { const v = document.documentElement && document.documentElement.dataset.engine; if (v && window.__engineSeq.at(-1) !== v) window.__engineSeq.push(v); };
      new MutationObserver(rec).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-engine'] });
      document.addEventListener('DOMContentLoaded', rec);
    });
    const page = await context.newPage();
    await page.goto(env.server.url + '/');
    await engineReady(page);
    const seq = await page.evaluate(() => window.__engineSeq);
    assert.deepEqual(seq, ['loading', 'ready'], `observed ${JSON.stringify(seq)}`);
    await page.close();
  });

  for (const p of ['/', '/how-it-works.html', '/resources.html']) {
    test(`E2 ${p}: no console errors, page errors or HTTP >= 400; no requests to other origins; nav marks the current page`, async () => {
      const a = await open({}, { path: p, wait: p === '/' });
      await a.page.waitForLoadState('networkidle');
      if (p === '/') { await slider(a.page, L.b).fill('200'); }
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
    for (const n of [2, 3, 4]) await go(a.page, n);
    await go(a.page, 5);
    await expectSample(a.page, FRUIT);                                                // V3: the Fruit table loads by itself on first entry
    await a.page.getByRole('button', { name: 'Save experiment' }).click();
    await a.page.locator('#step-5 .saved-item').waitFor({ state: 'attached' });
    await setSaved(a.page, true);
    await a.page.getByRole('button', { name: /^Restore / }).click();
    await a.page.locator('#toast').getByText(/Restored/).waitFor();
    assert.deepEqual(a.external, [], a.external.join(', '));
    assert.deepEqual(a.errors, [], a.errors.join(' | '));
    await a.close();
  });

  // ================================================================== 2. stages 1-5 numbers
  test('N7a stage 1: sliders and number fields sync both ways; the RGBA line (now inside its disclosure) is the reverse of BGR', async () => {
    const { page, close } = await open();
    const readout = page.locator('#step-1 .readout-l'); const rgba = page.locator('#step-1 .rgba-line');
    assert.equal((await readout.innerText()).trim(), 'BGR = (0, 128, 255)');
    assert.match(await rgba.textContent(), /Browser \(R, G, B, A\) = \(255, 128, 0, 255\)/);
    await slider(page, L.b).fill('40');
    assert.equal(await page.getByLabel('Blue (B), exact value', { exact: true }).inputValue(), '40', 'slider -> field');
    await page.getByLabel('Green (G), exact value', { exact: true }).fill('77');
    assert.equal(await slider(page, L.g).inputValue(), '77', 'field -> slider');
    await page.getByLabel('Red (R), exact value', { exact: true }).fill('9');
    assert.match(await readout.innerText(), /\(40, 77, 9\)/);
    assert.match(await rgba.textContent(), /\(9, 77, 40, 255\)/, 'RGBA is reversed BGR');
    assert.equal(await page.locator('#step-1 .swatch').evaluate((e) => getComputedStyle(e).backgroundColor), 'rgb(9, 77, 40)', 'swatch is the exact RGBA color');
    await page.getByLabel('Green (G), exact value', { exact: true }).fill('999'); await page.getByLabel('Green (G), exact value', { exact: true }).press('Enter');
    assert.equal(await slider(page, L.g).inputValue(), '255', 'typed values clamp to 255');
    await close();
  });

  test('N7b stage 2: HSV from the engine matches hsv-reference.json (all reference colors, red and orange first)', async () => {
    // V3 intent: V1 printed "H 15 (0-179) = 30 deg" in each row. V3 shows plain read-only numbers with FULL names (spec s6); the 0-179 explanation is an optional question.
    const { page, close } = await open();
    await go(page, 2);
    const colors = [...REF.colors].sort((a, b) => (b.name === 'red') - (a.name === 'red') || (b.name === 'orange') - (a.name === 'orange'));
    const failures = [];
    const read = () => page.$$eval('#step-2 .hsv-value', (els) => els.map((e) => Number(e.textContent)));
    for (const c of colors) {
      const [r, g, b] = c.rgb;
      await slider(page, L.b).fill(String(b)); await slider(page, L.g).fill(String(g)); await slider(page, L.r).fill(String(r));
      const tol = c.tol ?? (['orange', 'pink'].includes(c.name) ? 1 : 0);
      try {
        await page.waitForFunction(({ want, tol }) => {
          const v = [...document.querySelectorAll('#step-2 .hsv-value')].map((e) => Number(e.textContent));
          return v.length === 3 && v.every((x, i) => Math.abs(x - want[i]) <= tol);
        }, { want: c.hsv, tol }, { timeout: 5_000 });
      } catch { /* reported below with the actual numbers */ }
      const got = await read();
      if (!got.every((v, i) => Math.abs(v - c.hsv[i]) <= tol)) failures.push(`${c.name}: want ${c.hsv} got ${got}`);
    }
    assert.deepEqual(failures, [], failures.join('; '));
    const names = await page.$$eval('#step-2 .hsv-name', (e) => e.map((x) => x.textContent.replace(/\s+/g, ' ').trim()));
    for (const [i, k] of ['h', 's', 'v'].entries()) for (const part of [t(`step2.${k}`), t(`step2.${k}.range`), t(`step2.${k}.desc`)]) assert.ok(names[i].includes(part), `row ${i + 1} "${names[i]}" lacks "${part}" (full name, range, meaning)`);
    assert.equal(await page.locator('#step-2 .hsv-value').first().evaluate((e) => e.tagName), 'SPAN', 'HSV values are text, not form fields');
    assert.equal(await page.locator('#step-2 input[type=number]').count(), 3, 'the only number fields on stage 2 are the three BGR ones');
    await close();
  });

  test('N7c stage 2: red to pink changes only Saturation (255 to 127); Hue and Value stay; the discovery is never opened by the page', async () => {
    // V3 intent: V1 marked the changed number with a tag and revealed an insight panel. V3 has neither: the learner compares numbers by eye (TRY IT)
    // and "Show the discovery" is a closed native <details>.
    const { page, close } = await open();
    await go(page, 2);
    await slider(page, L.b).fill('0'); await slider(page, L.g).fill('0'); await slider(page, L.r).fill('255');
    await page.waitForFunction(() => [...document.querySelectorAll('#step-2 .hsv-value')].map((e) => e.textContent).join() === '0,255,255');
    const discovery = page.locator('#step-2 details.q', { hasText: 'Show the discovery' });
    assert.equal(await discovery.evaluate((d) => d.open), false, 'discovery closed before the comparison');
    await slider(page, L.b).fill('128'); await slider(page, L.g).fill('128');
    await page.waitForFunction(() => [...document.querySelectorAll('#step-2 .hsv-value')].map((e) => e.textContent).join() === '0,127,255');
    assert.equal(await discovery.evaluate((d) => d.open), false, 'the page does not open the answer by itself');
    assert.equal(await page.locator('#step-2 .tag--changed, #step-2 .insight').count(), 0, 'no changed tag or insight panel in V3');
    await discovery.locator('summary').click();
    assert.match(await discovery.innerText(), /only Saturation changes in HSV\. Hue and Value stay the same/);
    await close();
  });

  test('N7d stage 3: one slider at a time; swatch and BGR come from the engine and match the reference (incl. S 0 at V 255 = white)', async () => {
    // V3 intent: starts at H 60 S 255 V 192 (BGR 0,192,0), not orange; V1's one-at-a-time reveal is replaced by all three visible (D10); "not done before V moved / no Next" becomes "done mark appears, Next is always there".
    const { page, close } = await open();
    await go(page, 3);
    const rows = () => page.$$eval('#step-3 input[type=range]', (xs) => xs.map((x) => x.getClientRects().length > 0));
    const bgr = () => page.locator('#step-3 .readout-l').innerText();
    const swatch = (rgb) => page.waitForFunction((w) => getComputedStyle(document.querySelector('#step-3 .swatch')).backgroundColor === w, `rgb(${rgb.join(', ')})`, { timeout: 5_000 });
    assert.deepEqual(await rows(), [true, true, true], 'D10: all three sliders are visible on arrival (no reveal, no Show all button)');
    assert.equal(await page.getByRole('button', { name: 'Show all three sliders' }).count(), 0, 'no Show all button any more');
    await swatch([0, 192, 0]);
    assert.equal((await bgr()).trim(), 'BGR = (0, 192, 0)', 'start H60 S255 V192');
    assert.equal(await page.locator('#stepper [data-step="3"]').evaluate((b) => b.classList.contains('is-done')), false, 'no done mark before any change');
    await slider(page, L.h).fill('90');
    await swatch([0, 192, 192]);
    assert.match(await bgr(), /\(192, 192, 0\)/, 'H90 S255 V192: BGR (192, 192, 0), the cyan of Iris V3 hue sweep');
    await slider(page, L.s).fill('0');
    await swatch([192, 192, 192]);
    assert.match(await bgr(), /\(192, 192, 192\)/, 'S 0 at V 192 is a light gray, not white');
    assert.equal(await page.locator('#stepper [data-step="3"]').evaluate((b) => b.classList.contains('is-done')), true, 'done mark after the first change (ux-flow V3.2: any control, once)');
    assert.equal(await page.locator('#next-btn').count(), 1, 'Next is there from the start, done or not');
    await slider(page, L.v).fill('255');
    await swatch([255, 255, 255]);
    assert.match(await bgr(), /\(255, 255, 255\)/, 'S 0 at V 255 is white');
    await slider(page, L.v).fill('128');
    await swatch([128, 128, 128]);
    // every hsvToColor reference case, through the sliders
    const bad = [];
    for (const c of REF.hsvToColorCases) {
      await slider(page, L.h).fill(String(c.hsv[0])); await slider(page, L.s).fill(String(c.hsv[1])); await slider(page, L.v).fill(String(c.hsv[2]));
      const want = `rgb(${c.rgb.join(', ')})`;
      try { await page.waitForFunction((w) => getComputedStyle(document.querySelector('#step-3 .swatch')).backgroundColor === w, want, { timeout: 4_000 }); }
      catch { bad.push(`${c.hsv}: want ${want}`); continue; }
      if (!(await bgr()).includes(`(${c.bgr.join(', ')})`)) bad.push(`${c.hsv}: BGR readout not (${c.bgr.join(', ')})`);
    }
    assert.deepEqual(bad, []);
    await close();
  });

  test('N7e stage 3: while the engine is still loading the page does not paint a color of its own; the engine color arrives when it is ready', async (t) => {
    // V3 intent: V1 showed a pending swatch. V3 shows the Iris-measured start color at once (0,192,0) and must never invent a color for other sliders
    // itself, and must not keep showing a number that no longer matches the sliders.
    const context = await env.browser.newContext({ viewport: { width: 1280, height: 800 } }); opened.push(context);
    context.setDefaultTimeout(10_000);
    let release; const gate = new Promise((r) => { release = r; });
    await context.route('**/vendor/opencv-4.13.0.js', async (route) => { await gate; await route.continue(); });
    const page = await context.newPage();
    await page.goto(env.server.url + '/');
    await page.waitForTimeout(600);                                      // observation window: is the route held?
    if ((await page.evaluate(() => document.documentElement.dataset.engine)) !== 'loading') { release(); return t.skip('route interception does not reach the worker in this Chromium; cannot hold the engine'); }
    await slider(page, L.b).fill('255');                                 // stage 1 works without the engine
    assert.equal((await page.locator('#step-1 .readout-l').innerText()).trim(), 'BGR = (255, 0, 0)'.replace('255, 0, 0', '255, 128, 255'), 'stage 1 numbers are the slider values');
    await go(page, 3);
    assert.match(await page.locator('#engine-slot').innerText(), /Preparing the color engine/, 'loading strip in stage 3');
    await slider(page, L.h).fill('100');
    assert.equal(await page.locator('#step-3 .swatch').evaluate((e) => getComputedStyle(e).backgroundColor), 'rgb(0, 192, 0)', 'the page itself did not recolor the swatch (HSV to RGB happens only in the worker)');
    const line = (await page.locator('#step-3 .readout-l').innerText()).trim();
    assert.ok(!/\(0, 192, 0\)/.test(line), `BGR readout still says "${line}" for H 100 while the engine loads: a stale number next to moved sliders (V1 showed a placeholder)`);
    assert.equal(await page.locator('#step-3 .slider').first().isDisabled(), false, 'sliders are never disabled while loading');
    release();
    await engineReady(page);
    await page.waitForFunction(() => /\(0, 192, 0\)/.test(document.querySelector('#step-3 .readout-l').textContent) === false && /BGR = \(\d+, \d+, \d+\)/.test(document.querySelector('#step-3 .readout-l').textContent));
    await page.close();
  });

  test('N7f stage 4: pixel H60 inside H 45-75 = 255; min hue 65 = 0; inclusive bounds; Pass/Fail only in the Mask card and only with the S/V limits open', async () => {
    // V3 intent: V1 used an orange pixel and H 0-30; V3 uses the fixed green pixel (60, 255, 192) and H 45-75 (D4). The "Also limit..." button is now a native <details>;
    // the per-channel Pass/Fail lines exist only while it is open; "no Next until 255 and 0 were seen" is dropped (nothing is gated).
    const { page, close } = await open();
    await go(page, 4);
    await page.waitForFunction(() => document.querySelector('#step-4 .mask-reason')?.textContent.length > 0);
    assert.equal(await slider(page, 'Min hue').inputValue(), '45'); assert.equal(await slider(page, 'Max hue').inputValue(), '75');
    const pix = await page.locator('#step-4 .panel--data').innerText();
    assert.match(pix, /Hue = 60, Saturation = 255, Value = 192/); assert.match(pix, /This color does not change/);
    assert.equal(await page.locator('#step-4 .panel--data .swatch').evaluate((e) => getComputedStyle(e).backgroundColor), 'rgb(0, 192, 0)');
    const result = page.locator('#step-4 .panel--result'); const reason = page.locator('#step-4 .mask-reason');
    assert.match(await result.innerText(), /255[\s\S]*Matches your rule/);
    assert.equal(await page.locator('#step-4 .mask-rect--255').count(), 1);
    assert.equal(await page.locator('#step-4 .check:visible').count(), 0, 'per-channel lines stay hidden while S and V limits are closed');
    assert.equal(await slider(page, 'Min saturation').isVisible(), false, 'S and V behind the disclosure');
    assert.doesNotMatch(await page.locator('#step-4 .panel--rule').innerText(), /\b(Pass|Fail)\b/);
    // inclusive bound: min 60 still selects, 61 does not
    await slider(page, 'Min hue').fill('60');
    await page.waitForFunction(() => document.querySelector('#step-4 .mask-rect').className.includes('--255'));
    await slider(page, 'Min hue').fill('61');
    await page.waitForFunction(() => document.querySelector('#step-4 .mask-rect').className.includes('--0'));
    assert.equal(await page.locator('#step-4 .mask-rect--0').count(), 1);
    assert.match(await reason.innerText(), /Hue 60 is outside 61–75\./);
    await slider(page, 'Min hue').fill('45'); await slider(page, 'Max hue').fill('59');
    await page.waitForFunction(() => document.querySelector('#step-4 .mask-rect').className.includes('--0'));
    await slider(page, 'Max hue').fill('60');
    await page.waitForFunction(() => document.querySelector('#step-4 .mask-rect').className.includes('--255'));
    await slider(page, 'Max hue').fill('75');
    // Pass/Fail words appear in the Mask card (limits open) and never in the Rule card
    await page.locator('#step-4 summary', { hasText: 'Optional Saturation and Value limits' }).click();
    await page.waitForFunction(() => [...document.querySelectorAll('#step-4 .check')].filter((c) => c.getClientRects().length).length === 3);
    assert.equal(await page.locator('#step-4 .check:visible').count(), 3, 'three check lines once the limits are open');
    assert.match(await page.locator('#step-4 .panel--result').innerText(), /\bPass\b/);
    assert.doesNotMatch(await page.locator('#step-4 .panel--rule').innerText(), /\b(Pass|Fail)\b/);
    await slider(page, 'Min hue').fill('65');
    await page.waitForFunction(() => /Fail/.test(document.querySelector('#step-4 .check[data-channel=h]').textContent));
    assert.match(await page.locator('#step-4 .check[data-channel=h]').innerText(), /Hue: 60 is not in 65–75\. Fail\./);
    assert.doesNotMatch(await page.locator('#step-4 .panel--rule').innerText(), /\b(Pass|Fail)\b/, 'Fail also stays out of the Rule card');
    // wrap wording
    await slider(page, 'Min hue').fill('170'); await slider(page, 'Max hue').fill('10');
    await page.waitForFunction(() => /not 170 or more, and not 10 or less\. Fail\./.test(document.querySelector('#step-4 .check[data-channel=h]').textContent));
    assert.match(await page.locator('#step-4 .rule-note:not([hidden])').first().innerText(), /Wrap is on/);
    await slider(page, 'Min hue').fill('45'); await slider(page, 'Max hue').fill('75');
    // S min above max
    await slider(page, 'Min saturation').fill('200'); await slider(page, 'Max saturation').fill('100');
    await page.waitForFunction(() => /Fail/.test(document.querySelector('#step-4 .check[data-channel=s]').textContent));
    assert.match((await page.locator('#step-4 .rule-note:not([hidden])').allInnerTexts()).join(' '), /Min is above max/);
    assert.equal(await page.locator('#next-btn').count(), 1, 'Next never waited for any of this');
    await close();
  });

  test('N8a stage 5 samples: the Fruit table loads by itself (107,449 of 960,000 = 11.2 %); Autumn garden keeps the rule (375,615 = 39.1 %)', async () => {
    // V3 intent: V1 had per-sample presets and an empty state before the first pick. V3 auto-loads the Fruit table and ONE rule serves every picture (D5, D7).
    const { page, close } = await open();
    await go(page, 5);
    for (const sample of [FRUIT, AUTUMN]) {
      if (sample !== FRUIT) await pickSample(page, sample.file);
      const m = await expectSample(page, sample);
      assert.ok(Math.abs(m.selected - (m.pctNum / 100) * m.total) <= 0.0005 * m.total, `${sample.file}: ${m.selected} vs ${(m.pctNum / 100) * m.total}`);
      assert.equal(Math.round((m.selected / m.total) * 1000) / 10, m.pctNum, 'displayed percent is selected/total to one decimal');
      const sizes = await page.$$eval('#step-5 canvas', (cs) => cs.map((c) => `${c.width}x${c.height}`));
      assert.equal(new Set(sizes).size, 1, `three canvases share a size: ${sizes}`);
      assert.match(await page.locator('#step-5 .panel--picture').nth(1).locator('canvas').getAttribute('aria-label'), new RegExp(`^Mask: ${sample.pct} % of pixels match your rule`));
      assert.match(await page.locator('#step-5 .panel--picture').nth(2).locator('canvas').getAttribute('aria-label'), new RegExp(`^Isolated colors: ${sample.pct} % of pixels kept`));
      assert.deepEqual(await page.evaluate(() => [Number(document.querySelector('#step-5 [id^="s5-h-min"][type=range]').value), Number(document.querySelector('#step-5 [id^="s5-h-max"][type=range]').value)]), [45, 75], 'the rule is the same for both pictures');
    }
    await close();
  });

  test('N8a2 stage 5 empty state: if the sample cannot be fetched, the empty message shows and rule, pictures and Save stay hidden', async () => {
    // V3 intent: V1 tested the empty state before any pick. With auto-load the same state is reached only when the sample fails to load, so block it.
    const { context, page, close } = await open();
    await context.route('**/samples/*.png', (route) => route.abort());
    await go(page, 5);
    await page.locator('#step-5 .empty-msg').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#step-5 .empty-msg').innerText(), 'Choose a picture to begin.');
    assert.equal(await page.locator('#step-5 .work-area').isVisible(), false, 'rule/outputs/save hidden until a picture is loaded');
    assert.equal(await page.locator('#step-5 .strip--fail').count() >= 1, true, 'a calm error is shown');
    await context.unroute('**/samples/*.png');
    await page.locator('#step-5 button[data-sample="autumn-garden.png"]').click();
    await expectSample(page, AUTUMN);                                     // Autumn garden picked by hand still works; the empty message goes away
    assert.equal(await page.locator('#step-5 .empty-msg').isVisible(), false);
    await close();
  });

  test('N8b upload: PNG fixture keeps the current rule (green band 5,000 of 20,000 = 25.0 %); a custom rule gives the exact orange coverage (40.0 %)', async () => {
    // V3 intent: V1 uploads started at the full range (100.0 %, "Every pixel is selected"). V3 uploads keep the current rule (D7); the full-range message is checked by selecting H 0-179.
    const { page, close } = await open();
    await go(page, 5);
    await expectSample(page, FRUIT);
    await upload(page, bandsPng, 'bands.png');
    const m0 = await expectSelected(page, BANDS_GREEN, BANDS_TOTAL);
    assert.equal(m0.pctNum, 25.0);
    await setRule(page, [10, 200, 0], [20, 255, 255]);
    const m = await expectSelected(page, 8000, 20000);
    assert.equal(m.pctNum, 40.0);
    let orange = 0; for (let y = 0; y < BANDS.H; y++) for (let x = 0; x < BANDS.W; x++) { const [r, g, b] = BANDS.pixelAt(x); if (r === 255 && g === 128 && b === 0) orange++; }
    assert.equal(m.selected, orange, 'computed from the same pixel function as the image');
    await setRule(page, [50, 100, 100], [70, 255, 255]); await expectSelected(page, 5000, 20000);
    await setRule(page, [0, 0, 200], [179, 30, 255]); await expectSelected(page, 7000, 20000);
    await setRule(page, [0, 0, 0], [179, 255, 255]);
    await expectSelected(page, BANDS_TOTAL, BANDS_TOTAL);
    assert.match((await page.locator('#step-5 .panel--meter').innerText()).replace(/\s+/g, ' '), /^(100\.0 ?%)? ?(100\.0 % )?selected|100\.0/, 'shows 100.0');
    assert.match(await page.locator('#step-5 .panel--meter').innerText(), /Every pixel is selected/);
    await close();
  });

  test('N8c upload: hue wrap (red) and S/V min > max, using the reference image bands', async () => {
    const { page, close } = await open();
    await go(page, 5);
    const S = REF.syntheticImage;
    const png = encodePngRGB(S.width, S.height, (x, y) => S.bands.find((b) => y >= b.rows[0] && y <= b.rows[1]).rgb);
    await upload(page, png, 'reference-bands.png');
    const total = S.width * S.height;
    await page.waitForFunction((t) => new RegExp(`of ${t.toLocaleString('en-US')} pixels`).test(document.querySelector('#step-5 .meter-count')?.textContent || ''), total);
    for (const c of S.cases) {
      await setRule(page, c.lower, c.upper);
      await expectSelected(page, Math.round((c.coverage / 100) * total), total);
    }
    const one = S.cases.find((c) => c.name === 'red one range'); const wrap = S.cases.find((c) => c.name === 'red wrap');
    assert.ok(wrap.coverage > one.coverage);
    await setRule(page, wrap.lower, wrap.upper);
    assert.match(await page.locator('#step-5 .rule-note:not([hidden])').first().innerText(), /Wrap is on: this selects hues from 170 to 179 and from 0 to 10/);
    await setRule(page, [0, 200, 0], [179, 100, 255]);
    await expectSelected(page, 0, total);
    assert.match(await page.locator('#step-5 .rule-note:not([hidden])').allInnerTexts().then((x) => x.join(' ')), /Min is above max/);
    assert.match(await page.locator('#step-5 .panel--meter').innerText(), /No pixels are selected/);
    await setRule(page, [0, 0, 200], [179, 255, 100]); await expectSelected(page, 0, total);     // V min > max
    await close();
  });

  // ================================================================== 3. one concept at a time
  test('I4 later controls are absent until their stage is opened; stages add one idea at a time; Back is absent on stage 1; focus moves to the stage heading', async () => {
    // V3 intent: V1 asserted locked steps (aria-disabled, "Finish step 1 first", unlock one at a time). V3 has NO locks (D1): that half is replaced by
    // app-v3.test.mjs "all five stage buttons work from any stage". What stays: stages are built lazily, so later controls do not exist before their stage,
    // each stage adds only its own new control, and focus goes to the new heading.
    const { page, close } = await open();
    const st = () => page.$$eval('#stepper .step-btn', (b) => b.map((x) => ({ state: x.dataset.state, ad: x.getAttribute('aria-disabled'), disabled: x.disabled, cur: x.getAttribute('aria-current'), label: x.getAttribute('aria-label') })));
    let s = await st();
    assert.deepEqual(s.map((x) => x.state), ['current', 'available', 'available', 'available', 'available']);
    assert.ok(s.every((x) => x.ad === null && x.disabled === false), 'nothing is locked: no aria-disabled, no disabled attribute');
    assert.match(s[0].label, /^Stage 1[: ]+BGR, current$/); assert.equal(s[0].cur, 'step');
    for (const n of [2, 3, 4, 5]) assert.equal(await page.locator(`#step-${n}`).count(), 0, `stage ${n} content is not built before it is opened`);
    assert.equal(await page.locator('#s5-file').count(), 0, 'upload does not exist yet');
    assert.equal(await page.getByRole('button', { name: 'Save experiment' }).count(), 0, 'Save does not exist yet');
    assert.equal(await page.locator('#back-btn').count(), 0, 'no Back on stage 1');
    assert.equal(await page.locator('#next-btn').count(), 1, 'Next is there from the start');
    await page.locator('#next-btn').click();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'step2-heading', 'focus moves to the new stage heading');
    assert.equal(await page.locator('#step-1').isVisible(), false);
    await page.waitForFunction(() => /Stage 2 of 5: Same color, two encodings\./.test(document.querySelector('#live').textContent), null, { timeout: 3_000 });
    assert.equal(await page.locator('#step-2 input[type=range]').count(), 3, 'stage 2 adds no new slider: the same three');
    await page.locator('#next-btn').click();
    assert.equal(await page.locator('#step-3 input[type=range]:visible').count(), 3, 'D10: all three stage 3 sliders on arrival');
    await page.locator('#stepper [data-step="1"]').click();                       // earlier stages stay revisitable
    assert.equal(await page.locator('#step-1').isVisible(), true);
    await go(page, 4);
    assert.equal(await page.locator('#step-4 input[type=range]:visible').count(), 2, 'stage 4 shows only Min and Max hue first');
    assert.equal(await page.locator('#s5-file').count(), 0, 'upload still absent in stage 4');
    assert.equal(await page.getByRole('button', { name: 'Save experiment' }).count(), 0);
    await go(page, 5);
    assert.equal(await page.locator('#s5-file').count(), 1); assert.equal(await page.getByRole('button', { name: 'Save experiment' }).count(), 1);
    assert.equal(await page.locator('#next-btn').count(), 0, 'no Next on the last stage');
    await close();
  });

  // ================================================================== 4. persistence
  test('P8 save -> reload -> list -> restore recomputes the same coverage; nothing is saved automatically; the list stays closed after Save', async () => {
    const { page, close } = await open();
    await go(page, 5);
    await upload(page, bandsPng, 'bands.png');
    await expectSelected(page, BANDS_GREEN, BANDS_TOTAL);
    await setRule(page, [10, 200, 0], [20, 255, 255]);
    const before = await expectSelected(page, 8000, 20000);
    assert.equal((await dbInfo(page)).count, 0, 'P7: uploads and slider moves saved nothing');
    await page.locator('#s5-name').fill('Orange bands');
    await page.getByRole('button', { name: 'Save experiment' }).click();
    await page.locator('#step-5 .saved-item').waitFor({ state: 'attached' });
    assert.equal(await page.locator('#step-5 details.saved-disclosure').evaluate((d) => d.open), false, 'Save never opens the saved list');
    assert.match(await page.locator('#step-5 details.saved-disclosure > summary').innerText(), /Saved experiments \(1\)/, 'the summary count updates');
    await setSaved(page, true);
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
    await engineReady(page);
    assert.equal(await page.locator('#step-1').isVisible(), true, 'reload restarts at stage 1');
    await go(page, 5);
    await expectSample(page, FRUIT);                         // V3 intent: V1 asserted "no picture yet after reload"; V3 loads the Fruit table by itself
    await page.locator('#step-5 .saved-item').waitFor({ state: 'attached' });
    await setSaved(page, true);
    assert.match(await page.locator('#step-5 .saved-item').innerText(), /Orange bands/);
    await page.getByRole('button', { name: 'Restore Orange bands' }).click();
    const after = await expectSelected(page, 8000, 20000);
    assert.equal(after.count, before.count); assert.equal(after.pct, before.pct, 'restored coverage equals the saved one');
    assert.equal(await page.locator('#s5-name').inputValue(), 'Orange bands');
    await setLimits(page, true);
    assert.equal(await slider(page, 'Min saturation').inputValue(), '200');
    assert.equal(await slider(page, 'Max hue').inputValue(), '20');
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Original', 'focus on the Original heading');
    assert.match(await page.locator('#toast').innerText(), /Restored "Orange bands"\./);
    await close();
  });

  test('P8b restore of a built-in sample gives exactly the same selected count as before saving', async () => {
    const { page, close } = await open();
    await go(page, 5);
    await pickSample(page, AUTUMN.file);
    const first = await expectSample(page, AUTUMN);
    await page.locator('#s5-name').fill('Autumn'); await page.getByRole('button', { name: 'Save experiment' }).click();
    await page.locator('#step-5 .saved-item').waitFor({ state: 'attached' });
    await setSaved(page, true);
    await pickSample(page, FRUIT.file);
    await expectSample(page, FRUIT);                                // different picture on screen
    await page.getByRole('button', { name: 'Restore Autumn' }).click();
    const again = await expectSample(page, AUTUMN);
    assert.equal(again.count, first.count); assert.equal(again.pct, first.pct);
    await close();
  });

  test('P9 Delete: confirm dialog, initial focus on Cancel, Enter on the initial focus does not delete, Escape cancels, Tab then Enter deletes', async () => {
    const { page, close } = await open();
    await go(page, 5);
    await expectSample(page, FRUIT);
    for (const n of ['First', 'Second']) {
      await page.locator('#s5-name').fill(n); await page.getByRole('button', { name: 'Save experiment' }).click();
      await page.waitForFunction((k) => document.querySelectorAll('#step-5 .saved-item').length === k, n === 'First' ? 1 : 2);
    }
    await setSaved(page, true);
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
    await page.getByRole('button', { name: 'Delete Second' }).click(); await dlg.waitFor();
    await dlg.getByRole('button', { name: 'Delete' }).click();
    await page.getByText('No saved experiments yet').waitFor();
    assert.equal(await page.getByRole('button', { name: 'Reset app data…' }).isVisible(), false);
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Saved experiments', 'focus goes to the list heading when the list is empty');
    assert.equal((await dbInfo(page)).count, 0);
    await close();
  });

  test('P10 Reset app data: confirm dialog (count, Cancel first, Enter safe), database removed and not silently recreated; picture stays', async () => {
    const { page, close } = await open();
    await go(page, 5);
    await expectSample(page, FRUIT);
    await setSaved(page, true);
    assert.equal(await page.getByRole('button', { name: 'Reset app data…' }).isVisible(), false, 'hidden while the list is empty');
    for (const n of ['One', 'Two']) { await page.locator('#s5-name').fill(n); await page.getByRole('button', { name: 'Save experiment' }).click(); await page.waitForFunction((k) => document.querySelectorAll('#step-5 .saved-item').length === k, n === 'One' ? 1 : 2); }
    assert.deepEqual(await dbInfo(page), { exists: true, count: 2 });
    const reset = page.getByRole('button', { name: 'Reset app data…' }); const dlg = page.getByRole('alertdialog');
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
    await page.locator('#stepper [data-step="1"]').click(); await page.locator('#stepper [data-step="5"]').click();
    await page.waitForTimeout(300);
    assert.equal((await dbInfo(page)).exists, false, 'revisiting stage 5 does not recreate it');
    assert.equal(await page.locator('#step-5 .work-area').isVisible(), true, 'the picture on screen is untouched');
    await page.locator('#s5-name').fill('After reset'); await page.getByRole('button', { name: 'Save experiment' }).click();
    await page.locator('#step-5 .saved-item').waitFor({ state: 'attached' });
    assert.deepEqual(await dbInfo(page), { exists: true, count: 1 });
    await close();
  });

  // ================================================================== 5. keyboard
  /** Tab through the page from the skip link; every visible focusable control of the stage (stage buttons, Back/Next, content) must be reached and show a focus indicator. */
  async function tabAudit(page) {
    const expected = await page.evaluate(() => {
      const scope = [document.querySelector('#stepper'), document.querySelector('#step-footer'), document.querySelector('#steps section:not([hidden])')];
      const out = [];
      const hiddenByDetails = (e) => { const d = e.closest('details:not([open])'); return !!d && !(e.tagName === 'SUMMARY' && e.parentElement === d); };
      scope.forEach((root) => root.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]').forEach((e) => {
        if (e.disabled || e.tabIndex < 0 || e.type === 'hidden' || e.hidden || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden' || hiddenByDetails(e) || e.closest('.sr-only')) return;
        e.dataset.qaIdx = String(out.length);
        out.push(`${e.tagName.toLowerCase()}${e.type ? `[${e.type}]` : ''}${e.getAttribute('aria-label') ? ` "${e.getAttribute('aria-label')}"` : e.id ? `#${e.id}` : ` "${(e.textContent || '').trim().slice(0, 30)}"`}`);
      }));
      return out;
    });
    await page.evaluate(() => { window.scrollTo(0, 0); document.querySelector('.skip-link').focus(); });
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
    return page.evaluate(() => [...document.querySelectorAll('#steps section:not([hidden]) input[type=range]')].filter((e) => e.getClientRects().length && !e.closest('details:not([open])')).map((e) => ({
      name: (e.labels && e.labels[0]?.textContent) || e.getAttribute('aria-label') || '', vt: e.getAttribute('aria-valuetext') || '', value: e.value, min: e.min, max: e.max,
    })));
  }

  test('I2 keyboard: Tab reaches every control in stages 1-5, focus rings are visible, sliders have names and aria-valuetext', async () => {
    const { page, close } = await open();
    const problems = [];
    const audit = async (n, label = '') => {
      const a = await tabAudit(page); const sl = await sliderAudit(page);
      if (a.unreached.length) problems.push(`stage ${n}${label}: not reached by Tab: ${a.unreached.join(' | ')}`);
      if (a.noFocusRing.length) problems.push(`stage ${n}${label}: no visible focus ring: ${a.noFocusRing.join(' | ')}`);
      for (const s of sl) { if (!s.name) problems.push(`stage ${n}: slider without a name`); if (!s.vt) problems.push(`stage ${n}: ${s.name} has no aria-valuetext`); }
      assert.ok(a.expected.length >= 8, `stage ${n}: found ${a.expected.length} controls`);
    };
    await audit(1);
    await go(page, 2); await audit(2);
    await go(page, 3); await audit(3);
    await go(page, 4); await audit(4);
    await setLimits(page, true); await audit(4, ' (S/V limits open)');
    await go(page, 5); await expectSample(page, FRUIT); await audit(5);
    await page.locator('#s5-name').fill('Kbd'); await page.getByRole('button', { name: 'Save experiment' }).click(); await page.locator('#step-5 .saved-item').waitFor({ state: 'attached' });
    await setSaved(page, true); await setLimits(page, true); await audit(5, ' (list and limits open)');
    assert.deepEqual(problems, [], problems.join('\n'));
    await close();
  });

  test('I2b keyboard: arrows, Page keys, Home and End move sliders and update aria-valuetext; typed exact values work', async () => {
    const { page, close } = await open();
    const b = slider(page, L.b);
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
    // V3 intent: V1 said "keyboard-only changes unlock Next". Nothing unlocks in V3: Next is visible from the start, and the keyboard change marks stage 1 done.
    assert.equal(await page.locator('#next-btn').isVisible(), true, 'Next is always visible');
    assert.equal(await page.locator('#stepper [data-step="1"]').evaluate((e) => e.classList.contains('is-done')), true, 'a keyboard-only change earns the done mark');
    await page.keyboard.press('Tab');
    const soft = [];
    const afterSlider = await page.evaluate(() => document.activeElement.getAttribute('aria-label'));
    if (afterSlider !== 'Blue (B), exact value') soft.push(`ux-flow 7.1: after the Blue slider Tab goes to "${afterSlider}", expected its own number field "Blue (B), exact value"`);
    const numField = page.getByLabel('Blue (B), exact value', { exact: true });
    await numField.focus(); await page.keyboard.press('Control+A'); await page.keyboard.type('90'); await page.keyboard.press('Tab');
    assert.equal(await b.inputValue(), '90'); assert.equal(await vt(), 'Blue 90');
    await go(page, 3);
    const h = slider(page, L.h); await h.focus(); await page.keyboard.press('End');
    assert.equal(await h.getAttribute('aria-valuetext'), 'Hue 179, 358 degrees');
    await close();
    assert.deepEqual(soft, [], soft.join('\n'));
  });

  // ================================================================== 6. responsiveness
  for (const vp of [{ w: 390, h: 844 }, { w: 320, h: 640 }]) {
    test(`V1 ${vp.w}x${vp.h}: no horizontal scroll on all pages and stages 1-5; the result strip is visible on every stage`, async () => {
      // V3 intent: V1 showed the narrow strip on stages 3-5 only; V3 sets html.has-result-strip on every stage (app.js goTo), so all five are checked.
      const { page, close } = await open({ viewport: { width: vp.w, height: vp.h } });
      const bad = [];
      const chk = async (label) => { await wide(page, label, bad); if (bad.length && bad.at(-1).startsWith(label)) bad[bad.length - 1] += ` culprits: ${(await culprits(page)).join(', ')}`; };
      const stripVisible = async (label) => {
        const sel = 'section.step:not([hidden]) .sticky-strip';
        const r = await page.locator(sel).boundingBox();
        const vis = await page.locator(sel).isVisible();
        await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight / 2));
        const r2 = await page.locator(sel).boundingBox();
        await page.evaluate(() => scrollTo(0, 0));
        const inView = (b) => b && b.y >= -1 && b.y < vp.h && b.height > 0;
        if (!vis || !inView(r2)) bad.push(`${label}: strip visible=${vis}, at top ${JSON.stringify(r)}, after scrolling to mid-page ${JSON.stringify(r2)}`);
        assert.ok(((await page.locator(sel).innerText()).trim().length > 0), `${label}: strip has text`);
      };
      await chk('stage 1'); await stripVisible('stage 1');
      await go(page, 2); await chk('stage 2'); await stripVisible('stage 2');
      await go(page, 3); await chk('stage 3 all rows'); await stripVisible('stage 3');
      await go(page, 4); await page.waitForFunction(() => document.querySelector('#step-4 .mask-reason')?.textContent.length > 0);
      await chk('stage 4'); await stripVisible('stage 4');
      await setLimits(page, true); await chk('stage 4 limits open');
      await go(page, 5); await expectSample(page, FRUIT);
      await chk('stage 5 loaded'); await stripVisible('stage 5');
      assert.match(await page.locator('section.step:not([hidden]) .sticky-strip').innerText(), /11\.2\s*%/, 'stage 5 strip shows the live percent');
      await shot(page, `v1-${vp.w}x${vp.h}-stage5.png`, { fullPage: true });
      await page.locator('#s5-name').fill('Narrow'); await page.getByRole('button', { name: 'Save experiment' }).click(); await page.locator('#step-5 .saved-item').waitFor({ state: 'attached' });
      await setSaved(page, true); await chk('stage 5 with saved list');
      await page.getByRole('button', { name: 'Delete Narrow' }).click(); await page.getByRole('alertdialog').waitFor();
      const dlg = await page.getByRole('alertdialog').boundingBox();
      if (dlg.x < 0 || dlg.x + dlg.width > vp.w) bad.push(`dialog sticks out: ${JSON.stringify(dlg)}`);
      await page.keyboard.press('Escape');
      for (const p of ['/how-it-works.html', '/resources.html']) { await page.goto(env.server.url + p); await chk(p); }
      assert.deepEqual(bad, [], bad.join('\n'));
      await close();
    });
  }

  test('V2 at 390 px every control is at least 44 px tall on every stage (touch targets)', async () => {
    const { page, close } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true });
    const small = [];
    const scan = async (label) => small.push(...(await page.evaluate(() => [...document.querySelectorAll('button, input:not([type=hidden]), a, summary, select')]
      .filter((e) => e.getClientRects().length && !e.closest('.skip-link') && !e.closest('details:not([open])') || (e.tagName === 'SUMMARY' && e.getClientRects().length))
      .map((e) => ({ n: `${e.tagName.toLowerCase()}${e.type ? `[${e.type}]` : ''} ${(e.getAttribute('aria-label') || e.textContent || e.id || '').trim().slice(0, 24)}`, h: Math.round(e.getBoundingClientRect().height) }))
      .filter((x) => x.h < 44))).map((x) => `${label}: ${x.n} ${x.h}px`));
    await scan('stage 1');
    for (const n of [2, 3, 4]) { await go(page, n); await scan(`stage ${n}`); }
    await setLimits(page, true); await scan('stage 4 limits open');
    await go(page, 5); await expectSample(page, FRUIT); await scan('stage 5');
    await setSaved(page, true); await setLimits(page, true); await scan('stage 5 list and limits open');
    assert.deepEqual(small, [], `controls under 44 px: ${JSON.stringify(small)}`);
    await close();
  });

  test('R1 1366x768: stage 5 has no sticky strip; the coverage figure is on the first screen, stays reachable while scrolling and is not covered by anything', async () => {
    // V3 intent: V1 asserted a wide sticky result strip (html.has-wide-strip). V3 removed it (Leo's handoff): the coverage sits in the rule panel under the
    // pictures, so the invariants become "it is in the first viewport", "nothing sticky covers it" and "it can be scrolled into view".
    const { page, close } = await open({ viewport: { width: 1366, height: 768 } });
    await go(page, 5);
    await page.evaluate(() => scrollTo(0, 0));
    const m0 = await expectSample(page, FRUIT);
    const probe = () => page.evaluate(() => {
      const strip = document.querySelector('#step-5 .sticky-strip');
      const pctEl = document.querySelector('#step-5 .meter-headline'); const b = pctEl.getBoundingClientRect();
      const hit = document.elementFromPoint(b.left + 10, b.top + b.height / 2);
      return { scrollY: Math.round(scrollY), vh: innerHeight, stripShown: !!strip && getComputedStyle(strip).display !== 'none', top: Math.round(b.top), bottom: Math.round(b.bottom), hitIsMeter: !!hit && !!hit.closest('#step-5 .panel--meter') };
    });
    const p0 = await probe();
    console.log(`# R1 at scrollY ${p0.scrollY}: ${JSON.stringify(p0)}`);
    await shot(page, 'r1-1366x768-stage5-first-viewport.png');
    assert.equal(p0.scrollY, 0);
    assert.equal(p0.stripShown, false, 'no sticky result strip at 1366 wide');
    assert.ok(p0.top >= 0 && p0.bottom <= p0.vh, `the coverage figure must be inside the first viewport: top ${p0.top}, bottom ${p0.bottom}, viewport ${p0.vh}`);
    assert.ok(p0.hitIsMeter, 'the coverage figure is covered by another element');
    assert.match(m0.pct, /11\.2/);
    await page.mouse.move(683, 400); await page.mouse.wheel(0, 400);
    await page.waitForFunction(() => scrollY >= 300);
    await nextFrame(page);
    const p1 = await probe();
    assert.ok(p1.scrollY >= 300, `page did not scroll (scrollY ${p1.scrollY})`);
    await page.locator('#step-5 .meter-headline').scrollIntoViewIfNeeded();
    const p2 = await probe();
    assert.ok(p2.top >= 0 && p2.bottom <= p2.vh && p2.hitIsMeter, `the coverage figure cannot be scrolled into view or is covered: ${JSON.stringify(p2)}`);
    await close();
  });

  for (const z of [{ name: '640x400 (1280x800 at 200% zoom)', opts: { viewport: { width: 640, height: 400 } } }, { name: '1280x800 at device scale 2', opts: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 } }]) {
    test(`V3 200% zoom, ${z.name}: no horizontal scroll, nothing clipped, all pages`, async () => {
      const { page, close } = await open(z.opts);
      const bad = [];
      await wide(page, 'stage 1', bad);
      for (const n of [2, 3, 4]) { await go(page, n); await wide(page, `stage ${n}`, bad); }
      await go(page, 5); await expectSample(page, FRUIT); await wide(page, 'stage 5 loaded', bad);
      await page.locator('#s5-name').fill('Zoom'); await page.getByRole('button', { name: 'Save experiment' }).click(); await page.locator('#step-5 .saved-item').waitFor({ state: 'attached' });
      await setSaved(page, true); await setLimits(page, true); await wide(page, 'stage 5 saved, limits open', bad);
      const clipped = await page.evaluate(() => [...document.querySelectorAll('.num, .readout-l, .readout-xl, .readout-m, .field-number')].filter((e) => e.getClientRects().length && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible').map((e) => e.className));
      if (clipped.length) bad.push(`clipped numbers: ${clipped.join(', ')}`);
      await shot(page, `v3-${z.opts.viewport.width}-${z.opts.deviceScaleFactor ?? 1}x-stage5.png`, { fullPage: true });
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
    test(`T1 ${p.name}: renders stages 1, 4, 5 and the dialog (screenshots at scale 1), no overflow, checks for broken styles`, async () => {
      const { page, close, errors } = await open({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, ...p.opts });
      const bad = [];
      const contrast = () => page.evaluate(() => {
        const parse = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; };
        const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
        const L = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
        const bgOf = (el) => { const layers = []; for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.backgroundImage !== 'none') return null; const c = parse(cs.backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a === 1) break; } } let base = { r: 255, g: 255, b: 255 }; if (!layers.length || layers.at(-1).a < 1) { base = parse(getComputedStyle(document.body).backgroundColor) || base; } for (const l of layers.reverse()) base = { r: l.r * l.a + base.r * (1 - l.a), g: l.g * l.a + base.g * (1 - l.a), b: l.b * l.a + base.b * (1 - l.a) }; return base; };
        const out = [];
        for (const sel of ['.step-heading', '.lead', '.field-label', '.note', '.readout-l', '.try-it-label', '.try-it-text', '.q > summary', '.btn-primary', '.btn-secondary', '.panel-title', '.site-nav a', '.brand-sub', '.step-btn']) {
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
      await checkPage('stage 1'); await shot(page, `t1-${p.name}-1-stage1.png`);
      const sw = await page.locator('#step-1 .swatch').evaluate((e) => getComputedStyle(e).backgroundColor);
      if (sw !== 'rgb(255, 128, 0)') bad.push(`${p.name}: stage 1 swatch painted ${sw}, expected the exact color rgb(255, 128, 0)`);
      await go(page, 4);
      await page.waitForFunction(() => document.querySelector('#step-4 .mask-reason')?.textContent.length > 0);
      await checkPage('stage 4'); await shot(page, `t1-${p.name}-2-stage4.png`);
      await page.waitForTimeout(150);                                               // reduced-motion profile: a 10 microsecond transition must end first
      const tile = await page.locator('#step-4 .mask-rect').evaluate((e) => getComputedStyle(e).backgroundColor);
      if (tile !== 'rgb(255, 255, 255)') bad.push(`${p.name}: matching mask rectangle painted ${tile}, expected white`);
      await go(page, 5); await expectSample(page, FRUIT);
      await pickSample(page, AUTUMN.file); await expectSample(page, AUTUMN);
      await checkPage('stage 5'); await shot(page, `t1-${p.name}-3-stage5.png`, { fullPage: true });
      const canvasPaint = await page.evaluate(() => [...document.querySelectorAll('#step-5 canvas')].map((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let nz = 0; for (let i = 0; i < d.length; i += 4 * 97) if (d[i] | d[i + 1] | d[i + 2]) nz++; return nz > 0; }));
      if (!canvasPaint.every(Boolean)) bad.push(`${p.name}: a picture canvas is blank ${canvasPaint}`);
      await page.locator('#s5-name').fill('Theme check'); await page.getByRole('button', { name: 'Save experiment' }).click(); await page.locator('#step-5 .saved-item').waitFor({ state: 'attached' });
      await shot(page, `t1-${p.name}-4-saved-toast.png`);
      await setSaved(page, true);
      await page.getByRole('button', { name: 'Delete Theme check' }).click(); await page.getByRole('alertdialog').waitFor();
      await shot(page, `t1-${p.name}-5-dialog.png`);
      await page.keyboard.press('Escape');
      if (p.name === 'reduced-motion') {
        const dur = await page.evaluate(() => [...document.querySelectorAll('.btn, .slider, .meter-fill, .toast, dialog, .step-btn, .site-nav a')].map((e) => { const c = getComputedStyle(e); return Math.max(...c.transitionDuration.split(',').map(parseFloat), ...c.animationDuration.split(',').map(parseFloat)); }));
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
  test('M3 100 rapid stage-5 slider changes: worker heap stays flat; UI is latest-wins (no stale result painted); stage 5 stays responsive', async () => {
    const { page, close, errors } = await open();
    await go(page, 5);
    await expectSample(page, FRUIT);
    await slider(page, 'Min hue').fill('0'); await quiesce(page);                       // 0..max grows monotonically with max (with min 45, max < 45 would wrap)
    const sweep = () => page.evaluate(async () => {
      const el = document.querySelector('#step-5 input[id^="s5-h-max-"][id$="-range"]');
      const seen = []; const mo = new MutationObserver(() => seen.push(document.querySelector('#step-5 .meter-count').textContent));
      mo.observe(document.querySelector('#step-5 .meter-count'), { childList: true, characterData: true, subtree: true });
      const tasks = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) tasks.push(Math.round(e.duration)); }).observe({ entryTypes: ['longtask'] });
      const t0 = performance.now();
      for (let i = 0; i < 100; i++) {
        el.value = String(36 + Math.round(i * 0.99)); el.dispatchEvent(new Event('input', { bubbles: true }));
        if (i % 5 === 0) await new Promise((r) => requestAnimationFrame(r)); else if (i % 2) await new Promise((r) => setTimeout(r, 0));
      }
      const elapsed = Math.round(performance.now() - t0);
      return { seen, elapsed, finalValue: el.value, tasks };
    });
    await sweep();                                                                    // warm-up (heap growth, if any, happens here)
    await quiesce(page);
    const heap0 = await heapBytes(page);
    for (let round = 0; round < 2; round++) {
      await slider(page, 'Max hue').fill('36'); await quiesce(page);
      const r = await sweep();
      await quiesce(page);
      const counts = r.seen.map((s) => num(s.match(/^([\d,]+) of/)[1]));
      for (let i = 1; i < counts.length; i++) assert.ok(counts[i] >= counts[i - 1], `stale result painted: ${counts[i - 1]} then ${counts[i]} (position ${i}) while the max hue only increases`);
      assert.ok(counts.length >= 1, 'the UI painted no result at all after 100 changes');
      assert.ok(counts.length < 100, `latest-wins: ${counts.length} paints for 100 changes`);
      const finalShown = (await meter(page)).selected;
      assert.equal(counts.at(-1), finalShown, 'last painted value is what stays on screen');
      await slider(page, 'Max hue').fill('40'); await quiesce(page);
      await slider(page, 'Max hue').fill(r.finalValue);
      await page.waitForFunction((w) => document.querySelector('#step-5 .meter-count').textContent.includes(w), fmt(finalShown), { timeout: 10_000 });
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
    await go(page, 5);
    await expectSample(page, FRUIT);
    const heap0 = await heapBytes(page);
    for (let i = 0; i < 10; i++) {
      await pickSample(page, AUTUMN.file); await expectSample(page, AUTUMN);
      await pickSample(page, FRUIT.file); await expectSample(page, FRUIT);
    }
    const heap1 = await heapBytes(page);
    console.log(`# M2 worker heap: ${heap0} B -> ${heap1} B after 20 picture changes`);
    assert.ok(heap1 <= heap0, `heap grew ${heap0} -> ${heap1}`);
    await close();
  });

  // ================================================================== 9. Leo's open items
  test('T2 isolated-colors frame draws a checkerboard (computed backgroundImage has a conic-gradient)', async () => {
    const { page, close } = await open();
    await go(page, 5); await expectSample(page, FRUIT);
    const bg = await page.locator('#step-5 .panel--picture').nth(2).locator('.canvas-frame').evaluate((e) => { const c = getComputedStyle(e); return { cls: e.className, image: c.backgroundImage, size: c.backgroundSize }; });
    assert.match(bg.image, /conic-gradient/, `isolated frame backgroundImage is "${bg.image}" (class ${bg.cls}); the checkerboard shorthand is overridden`);
    await close();
  });

  test('A9 stage button accessible names contain their visible text, number and label (label in name, WCAG 2.5.3)', async () => {
    // V3 intent: V1 compared the name with the short label only. The V3 button SHOWS "1 BGR" (number + label), so the name must contain that exact text (Wren W-03).
    const { page, close } = await open();
    const check = async () => (await page.$$eval('#stepper .step-btn', (bs) => bs.map((b) => ({ visible: [...b.querySelectorAll('.step-num, .step-label')].map((x) => x.textContent.trim()).join(' '), name: b.getAttribute('aria-label') })))).filter((x) => !x.name.toLowerCase().includes(x.visible.toLowerCase()));
    assert.deepEqual(await check(), [], 'initial state');
    await slider(page, L.b).fill('255');
    assert.deepEqual(await check(), [], 'done / current-done states');
    await close();
  });

  test('P11 a blocked Reset shows storage.resetBlocked (no button) and finishes when the other tab closes', async () => {
    const { context, page, close } = await open();
    await go(page, 5); await expectSample(page, FRUIT);
    await page.locator('#s5-name').fill('Blocked'); await page.getByRole('button', { name: 'Save experiment' }).click(); await page.locator('#step-5 .saved-item').waitFor({ state: 'attached' });
    await setSaved(page, true);
    const other = await context.newPage(); await other.goto(env.server.url + '/__qa/blank.html');
    await other.evaluate(() => new Promise((res, rej) => { const r = indexedDB.open('pixels-to-vision'); r.onsuccess = () => { window.__held = r.result; res(); }; r.onerror = () => rej(r.error); }));
    await page.bringToFront();
    await page.getByRole('button', { name: 'Reset app data…' }).click(); await page.getByRole('alertdialog').getByRole('button', { name: 'Reset data' }).click();
    const banner = page.locator('#step-5 .panel--saved .strip');
    await banner.first().waitFor({ timeout: 10_000 });
    const text = await banner.first().innerText();
    assert.match(text, /Another tab with this lesson is open\. The reset will finish when you close it\./, `banner says: ${text}`);
    assert.equal(await banner.first().locator('button').count(), 0, 'no action button on the blocked-reset notice');
    assert.equal(await banner.first().getAttribute('role'), 'status');
    await other.close();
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
    await go(page, 5); await expectSample(page, FRUIT);
    const LIMIT = 25 * 1024 * 1024;
    const padded = (size) => Buffer.concat([bandsPng, Buffer.alloc(size - bandsPng.length)]);   // decoders ignore bytes after IEND
    await upload(page, padded(LIMIT + 1), 'too-big.png');
    const err = page.locator('#step-5 .strip--fail');
    await err.first().waitFor();
    assert.match(await err.first().innerText(), /larger than 25 MB/);
    // V3 intent: V1 asserted "nothing loaded". With the auto-loaded Fruit table, the equivalent is "the previous picture stays and is unchanged".
    assert.equal((await meter(page)).selected, FRUIT.selected, 'the rejected file did not replace the picture on screen');
    await upload(page, padded(LIMIT), 'exactly-25mb.png');
    await expectSelected(page, BANDS_GREEN, BANDS_TOTAL);
    assert.equal(await err.count(), 0, 'the error clears when a valid picture loads');
    await upload(page, Buffer.from('hello'), 'notes.txt', 'text/plain');
    await err.first().waitFor(); assert.match(await err.first().innerText(), /isn't a JPG or PNG/);
    await upload(page, Buffer.from('not really a png'), 'broken.png');
    await page.waitForFunction(() => /couldn't be opened/.test(document.querySelector('#step-5 .strip--fail')?.textContent || ''));
    assert.deepEqual(errors.filter((e) => !/Failed to load resource|\[step5\]|InvalidStateError|could not be decoded|source image/i.test(e)), [], errors.join(' | '));
    await close();
  });

  test('U2 a 2000x1000 PNG is downscaled to 1600 px long edge with a note; the original file is what Save stores', async () => {
    const { page, close } = await open();
    await go(page, 5);
    const big = encodePngRGB(2000, 1000, (x) => (x < 1000 ? [255, 128, 0] : [0, 0, 255]));
    await upload(page, big, 'big.png');
    await page.waitForFunction(() => /1600 × 800/.test(document.querySelector('#step-5 .work-area')?.textContent || ''));
    await page.waitForFunction(() => [...document.querySelectorAll('#step-5 canvas')].every((c) => c.width === 1600 && c.height === 800));
    assert.deepEqual(await page.$$eval('#step-5 canvas', (cs) => cs.map((c) => `${c.width}x${c.height}`)), ['1600x800', '1600x800', '1600x800']);
    await setRule(page, [10, 200, 0], [20, 255, 255]);
    await page.waitForFunction(() => /^50\.0|^49\.9|^50\.1/.test(document.querySelector('#step-5 .meter-headline').textContent.trim()), null, { timeout: 10_000 });
    await page.getByRole('button', { name: 'Save experiment' }).click(); await page.locator('#step-5 .saved-item').waitFor({ state: 'attached' });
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
    await go(page, 5);
    await upload(page, jpeg, 'plain.jpg', 'image/jpeg');
    await page.waitForFunction(() => /200 by 100/.test(document.querySelector('#step-5 .panel--picture canvas')?.getAttribute('aria-label') || ''));
    await upload(page, rotated, 'rotated.jpg', 'image/jpeg');
    try { await page.waitForFunction(() => /100 by 200/.test(document.querySelector('#step-5 .panel--picture canvas')?.getAttribute('aria-label') || ''), null, { timeout: 8_000 }); }
    catch { assert.fail(`rotated JPEG shown as: ${await page.locator('#step-5 .panel--picture canvas').first().getAttribute('aria-label')} (expected 100 by 200)`); }
    const px = await page.evaluate(() => { const c = document.querySelector('#step-5 .panel--picture canvas'); const x = c.getContext('2d'); const top = x.getImageData(50, 20, 1, 1).data; const bot = x.getImageData(50, 180, 1, 1).data; return [[...top], [...bot]]; });
    assert.ok(px[0][0] > 200 && px[0][2] < 60, `top should be red: ${px[0]}`); assert.ok(px[1][2] > 200 && px[1][0] < 60, `bottom should be blue: ${px[1]}`);
    await close();
  });

  test('U4 Retry / failure UI: if the engine file is missing the app shows the error strip, stage 1 still works, every stage stays reachable', async () => {
    const context = await env.browser.newContext(); opened.push(context); context.setDefaultTimeout(10_000);
    await context.route('**/vendor/opencv-4.13.0.js', (route) => route.fulfill({ status: 404, body: 'Not found' }));
    const page = await context.newPage();
    await page.goto(env.server.url + '/');
    await page.waitForFunction(() => document.documentElement.dataset.engine === 'error', null, { timeout: 30_000 });
    await slider(page, L.b).fill('255');
    assert.equal(await page.locator('#next-btn').isVisible(), true, 'stage 1 works without the engine');
    await page.locator('#next-btn').click();
    await page.locator('#engine-retry').waitFor();
    assert.match(await page.locator('#engine-slot').innerText(), /The color engine couldn't start/);
    assert.match(await page.locator('#step-2 .hsv-value').first().innerText(), /Unavailable|…/);
    for (const n of [3, 4]) { await go(page, n); assert.equal(await page.locator(`#step-${n}`).isVisible(), true, `stage ${n} still opens`); }
    await context.unroute('**/vendor/opencv-4.13.0.js');
    await page.locator('#engine-retry').click();
    await engineReady(page);
    await go(page, 2);
    await page.waitForFunction(() => /^\d+$/.test(document.querySelector('#step-2 .hsv-value').textContent));
    await page.close();
  });

  // ================================================================== 10. review follow-ups (round 2)
  test('M1 a worker crash during a threshold recovers: data-engine goes loading then ready, the current image and rule are replayed, stage 5 redraws the same result', async () => {
    const { page, close, errors } = await open();
    await go(page, 5);
    await expectSample(page, FRUIT);
    await slider(page, 'Max hue').fill('50'); await quiesce(page);
    const before = await meter(page);
    await page.evaluate(() => { window.__engineSeq = [document.documentElement.dataset.engine]; new MutationObserver(() => { const v = document.documentElement.dataset.engine; if (window.__engineSeq.at(-1) !== v) window.__engineSeq.push(v); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-engine'] }); });
    const w = workerOf(page);
    await w.evaluate(() => { setTimeout(() => { throw new Error('qa: forced worker crash'); }, 0); });
    await slider(page, 'Max hue').fill('51');            // a threshold request racing the crash
    await page.waitForFunction(() => window.__engineSeq.includes('loading') && window.__engineSeq.at(-1) === 'ready', null, { timeout: 30_000 });
    const seq = await page.evaluate(() => window.__engineSeq);
    console.log(`# M1 data-engine sequence: ${JSON.stringify(seq)}`);
    assert.ok(!seq.includes('error'), `recovery must not surface the error strip: ${JSON.stringify(seq)}`);
    await page.waitForFunction(() => document.querySelector('#step-5 .panel--meter')?.getAttribute('aria-busy') === 'false');
    await quiesce(page);
    const after = await meter(page);
    assert.equal(after.total, FRUIT.total, 'same picture after recovery');
    assert.ok(after.selected >= before.selected, `rule is 51 (>= the 50 count): ${before.selected} then ${after.selected}`);
    await slider(page, 'Max hue').fill('50'); await quiesce(page);
    assert.equal((await meter(page)).selected, before.selected, 'engine works after recovery: max hue 50 gives the pre-crash count again');
    assert.equal(await page.evaluate(() => document.querySelector('#engine-retry')), null, 'no Retry strip after a clean automatic recovery');
    assert.equal(errors.filter((e) => !/qa: forced worker crash|\[vision\]|crashed/i.test(e)).length, 0, errors.join(' | '));
    await close();
  });

  test('M3b the final paint of a rapid sweep matches a fresh run of the same rule (no stale result survives)', async () => {
    const { page, close } = await open();
    await go(page, 5); await expectSample(page, FRUIT);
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
    await page.locator('#engine-retry').focus();
    await page.keyboard.press('Enter');
    const duringBusy = await page.evaluate(() => document.activeElement?.id);
    assert.equal(duringBusy, 'engine-retry', 'focus on Retry right after pressing it (strip is rebuilt while busy)');
    await page.waitForFunction(() => document.querySelector('#engine-retry') && document.querySelector('#engine-slot .strip')?.getAttribute('aria-busy') === 'false', null, { timeout: 30_000 });
    await nextFrame(page);
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'engine-retry', 'focus still on Retry after the retry failed again');
    await context.unroute('**/vendor/opencv-4.13.0.js');
    await page.keyboard.press('Enter');
    await engineReady(page);
    const active = await page.evaluate(() => ({ id: document.activeElement?.id, tag: document.activeElement?.tagName }));
    assert.notEqual(active.tag, 'BODY', `focus fell to body after a successful retry: ${JSON.stringify(active)}`);
    await page.close();
  });

  test('V-B5 forced colors: the coverage bar fill is visible (narrow strip), the checkerboard and hue legends still render', async () => {
    // V3 intent: V1 asserted the fill of the meter bar inside the stage 5 panel. V3 has no bar there; the only meter bar is in the narrow result strip (<= 600 px), so the fill is measured at 390 px.
    const { page, close } = await open({ forcedColors: 'active' });
    assert.equal(await page.evaluate(() => matchMedia('(forced-colors: active)').matches), true, 'emulation active');
    await go(page, 5); await expectSample(page, FRUIT);
    const r = await page.evaluate(() => {
      const css = (sel, pseudo) => { const el = [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length); return el ? { el, cs: getComputedStyle(el, pseudo) } : null; };
      const out = {};
      const cb = css('#step-5 .canvas-frame.checkerboard, #step-5 .checkerboard');
      out.checker = cb && { img: cb.cs.backgroundImage.slice(0, 40), adjust: cb.cs.forcedColorAdjust };
      const strip = css('#step-5 .range-strip--hue');
      out.strip = strip && { img: strip.cs.backgroundImage.slice(0, 40), adjust: strip.cs.forcedColorAdjust };
      const sl = css('#step-5 .slider--hue');
      out.slider = sl && { adjust: sl.cs.forcedColorAdjust };
      return out;
    });
    console.log(`# V-B5 forced-colors: ${JSON.stringify(r)}`);
    assert.ok(r.checker, 'a checkerboard frame exists in stage 5'); assert.match(r.checker.img, /gradient/, 'checkerboard image survives'); assert.equal(r.checker.adjust, 'none');
    if (r.strip) { assert.match(r.strip.img, /gradient/, 'hue range strip gradient survives'); assert.equal(r.strip.adjust, 'none'); }
    assert.ok(r.strip || r.slider, 'a hue legend exists');
    if (r.slider) {
      assert.equal(r.slider.adjust, 'none');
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
    await page.setViewportSize({ width: 390, height: 800 });
    await nextFrame(page);
    const fill = await page.evaluate(() => {
      const el = [...document.querySelectorAll('#step-5 .sticky-strip .meter-fill')].find((e) => e.getClientRects().length);
      if (!el) return null;
      const cs = getComputedStyle(el); const track = getComputedStyle(el.parentElement); const b = el.getBoundingClientRect();
      const alpha = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return c === 'transparent' ? 0 : 1; const p = m[1].split(/[ ,\/]+/).filter(Boolean); return p[3] === undefined ? 1 : Number(p[3]); };
      return { bg: cs.backgroundColor, alpha: alpha(cs.backgroundColor), w: Math.round(b.width), h: Math.round(b.height), trackBg: track.backgroundColor };
    });
    console.log(`# V-B5 narrow strip fill: ${JSON.stringify(fill)}`);
    assert.ok(fill, 'the narrow result strip with its coverage bar exists at 390 px');
    assert.ok(fill.w > 0 && fill.h > 0, `bar fill has a size ${JSON.stringify(fill)} (11.2 % of the bar must paint)`);
    assert.ok(fill.alpha > 0, `bar fill has no background in forced colors: ${JSON.stringify(fill)}`);
    assert.notEqual(fill.bg, fill.trackBg, `fill and track paint the same color, so the bar is invisible: ${JSON.stringify(fill)}`);
    await shot(page, 'vb5-forced-colors-stage5.png', { fullPage: true });
    await close();
  });

  test('narrow chrome, dark theme, reduced transparency: the result strip and the toast are opaque (no blur, solid background) and keep contrast', async () => {
    // V3 intent: V1 tested the narrow step bar (.stepbar), which V3 removed. The V3 narrow chrome is the sticky result strip, and the toast is the only glass element.
    const { context, page, close } = await open({ viewport: { width: 390, height: 800 }, colorScheme: 'dark' }, { wait: false });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }, { name: 'prefers-color-scheme', value: 'dark' }] });
    assert.equal(await page.evaluate(() => matchMedia('(prefers-reduced-transparency: reduce)').matches), true, 'reduced-transparency emulation active (CDP)');
    await engineReady(page);
    await go(page, 3);
    await page.evaluate(() => scrollTo(0, 99999));                                  // as far as the page goes, so the sticky strip is really stuck
    await page.waitForTimeout(150);
    const probe = (sel, text) => page.evaluate(({ sel, text }) => {
      const bar = document.querySelector(sel); const cs = getComputedStyle(bar); const note = bar.querySelector(text) || bar; const b = bar.getBoundingClientRect();
      const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
      const parse = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; };
      const Lm = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
      const bg = parse(cs.backgroundColor), fg = parse(getComputedStyle(note).color);
      const [x, y] = [Lm(fg) + 0.05, Lm(bg) + 0.05];
      return { backdrop: cs.backdropFilter || cs.webkitBackdropFilter, bg: cs.backgroundColor, alpha: bg.a, ratio: Math.round((Math.max(x, y) / Math.min(x, y)) * 100) / 100, top: Math.round(b.top), dark: matchMedia('(prefers-color-scheme: dark)').matches };
    }, { sel, text });
    const r = await probe('#step-3 .sticky-strip', '.num');
    console.log(`# narrow dark reduced-transparency strip: ${JSON.stringify(r)}`);
    await shot(page, 'narrow-dark-reduced-transparency.png');
    assert.equal(r.dark, true);
    assert.ok(r.backdrop === 'none' || r.backdrop === '' || r.backdrop === undefined, `strip blurs behind itself: backdrop-filter ${r.backdrop}`);
    assert.equal(r.alpha, 1, `strip background is translucent (${r.bg}) under reduced transparency`);
    assert.ok(r.ratio >= 4.5, `strip text contrast ${r.ratio}:1`);
    assert.equal(r.top, 0, 'strip is pinned at the top');
    await go(page, 5); await expectSample(page, FRUIT);
    await page.getByRole('button', { name: 'Save experiment' }).click(); await page.locator('#toast').getByText(/Saved/).waitFor();
    const t = await probe('#toast', '.toast-text');
    console.log(`# narrow dark reduced-transparency toast: ${JSON.stringify(t)}`);
    assert.ok(t.backdrop === 'none' || t.backdrop === '' || t.backdrop === undefined, `toast still blurs under reduced transparency: ${t.backdrop}`);
    assert.equal(t.alpha, 1, `toast background is translucent (${t.bg}) under reduced transparency`);
    assert.ok(t.ratio >= 4.5, `toast text contrast ${t.ratio}:1`);
    await close();
  });
});
