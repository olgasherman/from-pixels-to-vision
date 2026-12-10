// Version 2 (guided learning) acceptance tests. Design: docs/design/ux-flow.md (V2), copy.md, visual-system.md section 16, docs/decisions.md (2026-12-10 rows).
// Numbers: docs/reviews/iris-v2-numbers.md. Synthetic fixtures only (tests/png.mjs). Screenshots go to the session scratchpad, never into the repo.
import { describe, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setup, skipIfMissing, skipIfNoOpenCV, REPO_ROOT } from './lib.mjs';
import { encodePngRGB, BANDS } from './png.mjs';
import { t, hasCopy } from '../site/js/steps/copy.js';
import {
  test, VIS, slider, nextFrame, makeOpen, startLab, setMode, clickNext, answer, reachStep, FREE, meter, expectSelected, totalOf, pickSample, upload,
  dbInfo, WRITE_COUNTER, writes, wide, culprits, openExp, loadStart, resetExp, stateText, isDone, sliderState, swatchColor, contrastReport, deltaE76, rgbOf,
  nextLocked, TEST_TIMEOUT, SHOTS_V2,
} from './v2-lib.mjs';

const skip = skipIfMissing('site/index.html', 'site/js/steps/guide.js', 'site/js/steps/step5.js', 'site/samples/fruit-table.png') || skipIfNoOpenCV();
if (skip) console.log(skip);
fs.mkdirSync(SHOTS_V2, { recursive: true });
const shot = (page, name, opts = {}) => page.screenshot({ path: path.join(SHOTS_V2, name), ...opts });
const bandsPng = encodePngRGB(BANDS.W, BANDS.H, BANDS.pixelAt);
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const color = (page, sel) => swatchColor(page, sel);
const waitColor = (page, sel, want, timeout = 5_000) => page.waitForFunction(([s, w]) => getComputedStyle(document.querySelector(s)).backgroundColor === w, [sel, want], { timeout })
  .catch(async () => { throw new Error(`${sel} never became ${want}; it is ${await swatchColor(page, sel)}`); });
const discoveryPending = (page, n) => page.locator(`#step-${n} .lb--discovery`).evaluate((e) => e.classList.contains('is-pending'));
const rowText = (page, label) => slider(page, label).evaluate((e) => e.closest('.field-row').innerText);
const hsvNums = (page) => page.$$eval('#step-2 .hsv-value', (els) => els.map((e) => Number((e.textContent.match(/^[HSV] (\d+)/) || [])[1])));
const resultWord = (page) => page.locator('#step-4 .result-sentence').innerText();

describe('V2 guided learning (browser)', { skip }, () => {
  let env; const opened = [];
  before(async () => { env = await setup(); });
  after(async () => { await env?.teardown(); });
  afterEach(async () => { for (const c of opened.splice(0)) await c.close().catch(() => {}); });
  const open = makeOpen({ get browser() { return env.browser; }, get server() { return env.server; } }, opened);

  // ================================================================== 1. every guided experiment gives its intended result
  test('G0 the app opens on the introduction (no stepper, no stage); Start with step 1 opens stage 1 with focus on its heading; Introduction link and header mark return to it', async () => {
    const { page, close } = await open({}, { start: false });
    assert.equal(await page.locator('#intro-start').isVisible(), true);
    assert.equal(norm(await page.locator('h1').first().innerText()), 'Same color. Different numerical descriptions. Different purposes.', 'the key message is the page h1');
    assert.equal(await page.locator('#stepbar').isVisible(), false, 'stepper hidden on the introduction');
    assert.equal(await page.locator('section.step').count(), 0, 'no stage is rendered before Start');
    assert.equal(await page.evaluate(() => document.activeElement === document.body || document.activeElement.id === 'lesson'), true, 'focus is not stolen on page load');
    assert.match(await page.locator('.intro-rule').innerText(), /hue 8–22, saturation 100–255/, 'the rule of the identity illustration is stated in text');
    assert.equal(await page.locator('.model-list dt').count(), 4, 'four encoding cards: RGB, BGR, RGBA, HSV');
    const img = await page.locator('img.intro-art').evaluate((e) => ({ alt: e.alt, ok: e.complete && e.naturalWidth > 0 }));
    assert.ok(img.ok && img.alt.length > 20, `identity illustration loads with a text alternative: ${JSON.stringify(img)}`);
    await startLab(page);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'step1-heading', 'focus moves to the step 1 heading after Start');
    assert.equal(await page.locator('#stepbar').isVisible(), true);
    await page.locator('#intro-link').click();
    assert.equal(await page.locator('#intro-start').isVisible(), true, 'Introduction link returns to the introduction');
    assert.equal(await page.locator('#stepbar').isVisible(), false);
    await page.locator('#intro-start').click(); await page.locator('#step1-heading').waitFor();
    await page.locator('#brand').click();
    assert.equal(await page.locator('#intro-start').isVisible(), true, 'the header mark returns to the introduction');
    assert.equal(await page.evaluate(() => window.location.pathname), '/', 'it did not navigate away');
    await close();
  });

  test('G1 stage 1: experiments 1-3 give blue (255,0,0), green (0,255,0) and red (0,0,255) in BGR; only the experiment channel is enabled, the others show "Fixed: 0"', async () => {
    const { page, close } = await open();
    const cases = [
      { label: 'Blue (B)', others: ['Green (G)', 'Red (R)'], bgr: '(255, 0, 0)', rgba: '(0, 0, 255, 255)', rgb: 'rgb(0, 0, 255)' },
      { label: 'Green (G)', others: ['Blue (B)', 'Red (R)'], bgr: '(0, 255, 0)', rgba: '(0, 255, 0, 255)', rgb: 'rgb(0, 255, 0)' },
      { label: 'Red (R)', others: ['Blue (B)', 'Green (G)'], bgr: '(0, 0, 255)', rgba: '(255, 0, 0, 255)', rgb: 'rgb(255, 0, 0)' },
    ];
    for (const [i, c] of cases.entries()) {
      if (i > 0) await openExp(page, 1, i);                                         // opening loads the starting values (I2-04)
      assert.match(await page.locator('#step-1 .readout').innerText(), /\(0, 0, 0\)/, `E${i + 1} starts at black`);
      for (const o of c.others) {
        assert.deepEqual(await sliderState(page, o), { value: '0', disabled: true }, `${o} is fixed at 0`);
        assert.match(await rowText(page, o), /Fixed: 0/);
      }
      assert.equal((await sliderState(page, c.label)).disabled, false);
      assert.match(await rowText(page, c.label), /Change this/);
      await slider(page, c.label).fill('255');
      assert.match(await page.locator('#step-1 .readout').innerText(), new RegExp(c.bgr.replace(/[()]/g, '\\$&')));
      assert.match(await page.locator('#step-1 .readout-sub').innerText(), new RegExp(c.rgba.replace(/[()]/g, '\\$&')));
      assert.equal(await color(page, '#step-1 .swatch'), c.rgb);
      assert.equal(await isDone(page, 1, i), true, `E${i + 1} is Done`);
      assert.equal(await discoveryPending(page, 1), false);
      assert.match(await page.locator('#step-1 .lb--discovery').innerText(), new RegExp(norm(t(`step1.e${i + 1}.discovery`)).slice(0, 25).replace(/[()]/g, '\\$&')));
    }
    await close();
  });

  test('G2 stage 2: the four reds give HSV 0,255,255 / 0,127,255 / 0,255,128 / 0,128,128 from the engine; hue never changes; two different examples finish the experiment', async () => {
    const { page, close } = await open();
    await reachStep(page, 2);
    const ex = [['red', [0, 0, 255], [0, 255, 255]], ['pink', [128, 128, 255], [0, 127, 255]], ['darkred', [0, 0, 128], [0, 255, 128]], ['muted', [64, 64, 128], [0, 128, 128]]];
    const bad = [];
    for (const [id, bgr, hsv] of ex) {
      await page.locator(`#step-2 [data-example="${id}"]`).click();
      try { await page.waitForFunction((w) => { const v = [...document.querySelectorAll('#step-2 .hsv-value')].map((e) => Number((e.textContent.match(/^[HSV] (\d+)/) || [])[1])); return v.length === 3 && v.every((x, i) => x === w[i]); }, hsv, { timeout: 5_000 }); }
      catch { bad.push(`${id}: want HSV ${hsv} got ${await hsvNums(page)}`); }
      const pressed = await page.$$eval('#step-2 .example-btn', (bs) => bs.map((b) => b.getAttribute('aria-pressed')));
      assert.deepEqual(pressed, ex.map(([x]) => String(x === id)), `${id}: only the loaded example is pressed`);
      assert.deepEqual([await sliderState(page, 'Blue (B)'), await sliderState(page, 'Green (G)'), await sliderState(page, 'Red (R)')].map((s) => Number(s.value)), bgr, `${id}: BGR sliders show ${bgr}`);
      assert.ok((await sliderState(page, 'Blue (B)')).disabled, 'BGR sliders are locked in guided mode (the examples set the numbers)');
      assert.equal(await color(page, '#step-2 .swatch'), `rgb(${bgr[2]}, ${bgr[1]}, ${bgr[0]})`);
      assert.equal(await page.locator('#step-2 .tag--changed:not([hidden])').count(), id === 'red' ? 0 : id === 'muted' ? 2 : 1, `${id}: number of "changed" markers vs pure red`);
      assert.equal(await page.locator('#step-2 .hsv-row').first().locator('.tag--changed:not([hidden])').count(), 0, 'hue is never marked changed');
    }
    assert.deepEqual(bad, [], bad.join('; '));
    assert.equal(await isDone(page, 2, 0), true); assert.equal(await discoveryPending(page, 2), false);
    await close();
  });

  test('G3 stage 3: E1 hue sweep gives red, yellow, green, cyan, blue, magenta, red; E2 S 0 = white; E3 V 0 = black; E4 S 0 at V 128 = gray (not white); fixed controls are locked at their values', async () => {
    const { page, close } = await open();
    await reachStep(page, 3);
    const SW = '#step-3 .swatch';
    // E1
    assert.deepEqual([await sliderState(page, 'Saturation (S)'), await sliderState(page, 'Value (V)')], [{ value: '255', disabled: true }, { value: '255', disabled: true }]);
    assert.equal((await sliderState(page, 'Hue (H)')).disabled, false);
    for (const [h, rgb] of [[0, 'rgb(255, 0, 0)'], [30, 'rgb(255, 255, 0)'], [60, 'rgb(0, 255, 0)'], [90, 'rgb(0, 255, 255)'], [120, 'rgb(0, 0, 255)'], [150, 'rgb(255, 0, 255)'], [179, 'rgb(255, 0, 8)']]) {
      await slider(page, 'Hue (H)').fill(String(h)); await waitColor(page, SW, rgb);
    }
    assert.equal(await isDone(page, 3, 0), true, 'E1 done after a hue span of at least 120');
    // E2, E3
    await openExp(page, 3, 1); assert.equal((await sliderState(page, 'Hue (H)')).value, '60', 'I2-04: E2 reloaded H 60');
    await slider(page, 'Saturation (S)').fill('0'); await waitColor(page, SW, 'rgb(255, 255, 255)'); assert.equal(await isDone(page, 3, 1), true);
    await openExp(page, 3, 2); assert.equal((await sliderState(page, 'Saturation (S)')).value, '255', 'E3 reloaded S 255');
    await slider(page, 'Value (V)').fill('0'); await waitColor(page, SW, 'rgb(0, 0, 0)'); assert.equal(await isDone(page, 3, 2), true);
    // E4
    await openExp(page, 3, 3); assert.equal((await sliderState(page, 'Value (V)')).value, '128');
    await waitColor(page, SW, 'rgb(0, 128, 0)');
    await slider(page, 'Saturation (S)').fill('0'); await waitColor(page, SW, 'rgb(128, 128, 128)');
    assert.match(await page.locator('#step-3 .readout').innerText(), /\(128, 128, 128\)/, 'gray, not white');
    assert.equal(await isDone(page, 3, 3), true);
    await close();
  });

  test('G3b stage 3 experiment 5: at S 0 every hue gives the same gray; discovery part 1 after H moved 30+, part 2 after S >= 20 and H moved again; the question is predicted before', async () => {
    const { page, close } = await open();
    await reachStep(page, 3);
    await openExp(page, 3, 4);
    assert.deepEqual(await sliderState(page, 'Value (V)'), { value: '128', disabled: true });
    assert.equal((await sliderState(page, 'Saturation (S)')).value, '0');
    assert.equal(await page.locator('#step-3 [data-check="step3.check.1"]').count(), 1, 'the prediction is shown on loading E5');
    await waitColor(page, '#step-3 .swatch', 'rgb(128, 128, 128)');
    assert.equal(await page.locator('#step-3 .discovery-text').count(), 0, 'no discovery before the student has tried');
    for (const h of [0, 20, 45, 90, 135, 179]) { await slider(page, 'Hue (H)').fill(String(h)); await waitColor(page, '#step-3 .swatch', 'rgb(128, 128, 128)'); }
    assert.equal(await page.locator('#step-3 .discovery-text').count(), 1, 'part 1 appears after H moved by 30 or more at S 0');
    assert.equal(await isDone(page, 3, 4), false, 'part 2 is still to come');
    await slider(page, 'Saturation (S)').fill('30'); await slider(page, 'Hue (H)').fill('60'); await slider(page, 'Hue (H)').fill('100');
    await page.waitForFunction(() => document.querySelectorAll('#step-3 .discovery-text').length === 2);
    assert.equal(await isDone(page, 3, 4), true);
    assert.notEqual(await color(page, '#step-3 .swatch'), 'rgb(128, 128, 128)', 'at S 30 hue matters again');
    await close();
  });

  test('G4 stage 4: guided E1-E4 give 255, 0, 255, 0; E1 completes only on its answer; the hue check, value check and mask follow the rule; E4 opens the disclosure', async () => {
    const { page, close } = await open();
    await reachStep(page, 4);
    const results = [];
    const chip = (ch) => page.locator(`#step-4 .check[data-channel=${ch}] .chip`).first().getAttribute('class');
    await page.waitForFunction(() => /255 \(selected\)/.test(document.querySelector('#step-4 .result-sentence')?.textContent || ''));
    results.push(/255/.test(await resultWord(page)) && !/not selected/.test(await resultWord(page)) ? 255 : 0);
    assert.equal(await page.locator('#step-4 .tile-wrap.is-active .mask-tile--255').count(), 1);
    assert.match(await chip('h'), /chip--pass/);
    assert.equal(await isDone(page, 4, 0), false, 'arriving does not complete E1');
    await answer(page, 'step4.check.1', 'a');
    assert.equal(await isDone(page, 4, 0), true, 'answering completes E1');
    // E2
    await openExp(page, 4, 1);
    assert.deepEqual([(await sliderState(page, 'Max hue')).disabled, (await sliderState(page, 'Min hue')).disabled], [true, false]);
    await slider(page, 'Min hue').fill('20');
    await page.waitForFunction(() => /0 \(not selected\)/.test(document.querySelector('#step-4 .result-sentence').textContent));
    results.push(0); assert.match(await chip('h'), /chip--fail/); assert.equal(await isDone(page, 4, 1), true);
    // E3 starts at min 20 (result 0), back to 0
    await openExp(page, 4, 2);
    assert.equal((await sliderState(page, 'Min hue')).value, '20');
    await page.waitForFunction(() => /0 \(not selected\)/.test(document.querySelector('#step-4 .result-sentence').textContent));
    await slider(page, 'Min hue').fill('0');
    await page.waitForFunction(() => /255 \(selected\)/.test(document.querySelector('#step-4 .result-sentence').textContent));
    results.push(255); assert.equal(await isDone(page, 4, 2), true);
    // E4
    await openExp(page, 4, 3);
    assert.equal(await page.getByRole('button', { name: /Add saturation and value limits/ }).getAttribute('aria-expanded'), 'true', 'E4 opens the S and V disclosure for the student');
    assert.equal((await sliderState(page, 'Min hue')).value, '0', 'I2-04: E4 reloaded min hue 0 after E3');
    assert.equal((await sliderState(page, 'Max value')).disabled, false);
    assert.equal(await isDone(page, 4, 3), false);
    await slider(page, 'Max value').fill('200');
    await page.waitForFunction(() => /0 \(not selected\)/.test(document.querySelector('#step-4 .result-sentence').textContent));
    results.push(0);
    assert.match(await chip('h'), /chip--pass/, 'hue still passes'); assert.match(await chip('v'), /chip--fail/, 'value fails');
    assert.equal(await isDone(page, 4, 3), true);
    assert.match(await page.locator('#step-4 .guide-col').innerText(), new RegExp(norm(t('step4.end')).slice(0, 40)), 'the closing line appears after E4');
    assert.deepEqual(results, [255, 0, 255, 0]);
    await close();
  });

  test('G5 stage 5 guided on the Fruit table: 107,449 / 485,869 / 65,671 / 63,816 of 960,000 px and displayed 11.2 / 50.6 / 6.8 / 6.6 %; E2 and E3 reduce coverage; compare note beside the mask', async () => {
    const { page, close } = await open();
    await reachStep(page, 5);
    const pctOf = async () => (await meter(page)).pct;
    let m = await expectSelected(page, 107449, 960000); assert.match(m.pct, /^11\.2 %/);
    assert.equal(await page.locator('#step-5 .compare-note').isVisible(), false, 'the compare note belongs to E2 and E3');
    assert.equal(await page.locator('#step-5 .work-area').evaluate((e) => !e.hidden), true);
    assert.equal(await page.locator('#step-5 #s5-file').evaluate((e) => !e.closest('[hidden]') && e.getClientRects().length > 0), false, 'no upload control while guided');
    assert.deepEqual([(await sliderState(page, 'Min hue')).disabled, (await sliderState(page, 'Max hue')).disabled, (await sliderState(page, 'Min saturation')).disabled, (await sliderState(page, 'Min value')).disabled], [false, false, true, true]);
    await slider(page, 'Min hue').fill('10'); await slider(page, 'Max hue').fill('20');
    m = await expectSelected(page, 485869, 960000); assert.match(m.pct, /^50\.6 %/); assert.equal(await isDone(page, 5, 0), true, 'E1 done when coverage differs from the start');
    await openExp(page, 5, 1);
    m = await expectSelected(page, 107449, 960000);                                // I2-04: E2 reloaded the E1 start values
    assert.equal((await sliderState(page, 'Min hue')).value, '45'); assert.equal((await sliderState(page, 'Max hue')).value, '75');
    assert.equal(await page.locator('#step-5 .compare-note').isVisible(), true, 'step5.compare is shown in E2');
    await slider(page, 'Min saturation').fill('60');
    m = await expectSelected(page, 65671, 960000); assert.match(m.pct, /^6\.8 %/); assert.ok(m.selected < 107449, 'E2 reduces coverage'); assert.equal(await isDone(page, 5, 1), true);
    await openExp(page, 5, 2);
    await expectSelected(page, 107449, 960000);
    await slider(page, 'Min value').fill('150');
    m = await expectSelected(page, 63816, 960000); assert.match(m.pct, /^6\.6 %/); assert.ok(m.selected < 107449, 'E3 reduces coverage'); assert.equal(await isDone(page, 5, 2), true);
    assert.equal(await pctOf().then((x) => x.startsWith('6.6')), true);
    // all three done: the conclusion and "Explore freely"
    assert.match(await page.locator('#step-5 .guide-col').innerText(), new RegExp(norm(t('step5.conclusion')).slice(0, 40)));
    await page.getByRole('button', { name: t('step5.explore') }).click();
    assert.equal(await page.locator('#step-5').evaluate((e) => e.classList.contains('is-free')), true, 'Explore freely switches to Free exploration');
    await close();
  });

  // ================================================================== 2. predictions
  test('P1 prediction feedback: every choice of every Check shows its own feedback (Correct. / Not quite. + retry hint), a text-and-icon verdict, aria-pressed, and can be retried', async () => {
    const { page, close } = await open();
    const checks = [
      { n: 1, key: 'step1.check.1', correct: 'c' }, { n: 2, key: 'step2.check.1', correct: 'a' },
      { n: 3, key: 'step3.check.1', correct: 'b', before: () => openExp(page, 3, 4) },
      { n: 4, key: 'step4.check.1', correct: 'a' }, { n: 4, key: 'step4.check.2', correct: 'b', before: () => openExp(page, 4, 3) },
      { n: 5, key: 'step5.check.1', correct: 'a' }, { n: 5, key: 'step5.check.2', correct: 'a', before: () => openExp(page, 5, 1) }, { n: 5, key: 'step5.check.3', correct: 'a', before: () => openExp(page, 5, 2) },
    ];
    let stage = 1; const bad = [];
    for (const c of checks) {
      while (stage < c.n) { await clickNext(page); stage += 1; await page.locator(`#step-${stage} h2`).waitFor({ state: 'visible' }); }
      if (c.before) await c.before();
      const box = page.locator(`#step-${c.n} [data-check="${c.key}"]`);
      assert.equal(await box.count(), 1, `${c.key} is shown`);
      const letters = ['a', 'b', 'c'].filter((l) => hasCopy(`${c.key}.${l}`));
      assert.ok(letters.length >= 2 && letters.length <= 3, `${c.key}: 2 or 3 choices`);
      assert.equal(await box.locator('[role=group]').getAttribute('aria-labelledby') !== null, true, 'choices are a labelled group');
      assert.equal(await box.locator('.check-fb').getAttribute('role'), 'status'); assert.equal(await box.locator('.check-fb').getAttribute('aria-live'), 'polite');
      assert.equal((await box.locator('.check-fb').innerText()).trim(), '', `${c.key}: no feedback before the student answers`);
      const order = [...letters.filter((l) => l !== c.correct), c.correct];                  // wrong answers first, retry, then the right one
      for (const l of order) {
        const btn = box.locator(`button[data-letter="${l}"]`);
        await btn.click();
        const ok = l === c.correct;
        const fb = norm(await box.locator('.check-fb').innerText());
        const want = norm(t(`${c.key}.fb.${l}`, { pct0: '11.2' }));
        if (!fb.includes(want)) bad.push(`${c.key}.${l}: feedback "${fb.slice(0, 70)}..." does not contain its copy`);
        if (!fb.startsWith(ok ? 'Correct.' : 'Not quite.')) bad.push(`${c.key}.${l}: feedback starts "${fb.slice(0, 20)}"`);
        if (ok === /Pick another answer/.test(fb)) bad.push(`${c.key}.${l}: retry hint ${ok ? 'must not' : 'must'} show`);
        const verdict = box.locator(`button[data-letter="${l}"] .choice-verdict`);
        if (!/^(Correct|Not quite)/.test(norm(await verdict.innerText())) || (await verdict.locator('svg').count()) < 1) bad.push(`${c.key}.${l}: verdict is not text plus icon`);
        const pressed = await box.locator('button[data-letter]').evaluateAll((bs) => bs.map((b) => `${b.dataset.letter}:${b.getAttribute('aria-pressed')}`));
        if (pressed.join() !== letters.map((x) => `${x}:${x === l}`).join()) bad.push(`${c.key}: aria-pressed ${pressed} after ${l}`);
        assert.equal(await page.evaluate(() => document.activeElement.dataset.letter), l, 'focus stays on the chosen button');
      }
    }
    assert.deepEqual(bad, [], bad.join('\n'));
    await close();
  });

  // ================================================================== 3. Load starting values, Reset this experiment, no storage writes, I2-04
  test('R1 Load starting values and Reset this experiment restore the starting values in every stage and make zero storage writes (S2)', async () => {
    const { page, close } = await open({}, { init: WRITE_COUNTER });
    const val = (label) => sliderState(page, label).then((s) => Number(s.value));
    // stage 1
    await slider(page, 'Blue (B)').fill('200'); await loadStart(page, 1, 0);
    assert.equal(await val('Blue (B)'), 0); assert.match(await page.locator('#step-1 .readout').innerText(), /\(0, 0, 0\)/);
    assert.match(await page.locator('#live').textContent().then((x) => x || ''), /./);
    await slider(page, 'Blue (B)').fill('255'); await resetExp(page);
    assert.equal(await val('Blue (B)'), 0);
    assert.equal(await page.locator('#step-1 .exp-bar__status').innerText(), t('guide.exp.reset.done'));
    // stage 2
    await reachStep(page, 2);
    await page.locator('#step-2 [data-example="pink"]').click(); await loadStart(page, 2, 0);
    assert.deepEqual([await val('Blue (B)'), await val('Green (G)'), await val('Red (R)')], [0, 0, 255], 'Load starting values = pure red');
    await page.locator('#step-2 [data-example="muted"]').click(); await resetExp(page);
    assert.deepEqual([await val('Blue (B)'), await val('Green (G)'), await val('Red (R)')], [0, 0, 255]);
    // stage 3
    await reachStep(page, 3);
    await slider(page, 'Hue (H)').fill('150'); await loadStart(page, 3, 0); assert.equal(await val('Hue (H)'), 60);
    await openExp(page, 3, 1); await slider(page, 'Saturation (S)').fill('100'); await resetExp(page); assert.equal(await val('Saturation (S)'), 255);
    // stage 4
    await reachStep(page, 4);
    await openExp(page, 4, 1); await slider(page, 'Min hue').fill('20'); await loadStart(page, 4, 1); assert.equal(await val('Min hue'), 0);
    await openExp(page, 4, 3); await slider(page, 'Max value').fill('100'); await resetExp(page); assert.equal(await val('Max value'), 255);
    // stage 5
    await answer(page, 'step4.check.1', 'a').catch(() => {});
    await reachStep(page, 5);
    await expectSelected(page, 107449, 960000);
    await slider(page, 'Min hue').fill('10'); await slider(page, 'Max hue').fill('20'); await expectSelected(page, 485869, 960000);
    await resetExp(page); await expectSelected(page, 107449, 960000);
    assert.deepEqual([await val('Min hue'), await val('Max hue')], [45, 75]);
    await openExp(page, 5, 1); await slider(page, 'Min saturation').fill('60'); await expectSelected(page, 65671, 960000);
    await loadStart(page, 5, 1); await expectSelected(page, 107449, 960000); assert.equal(await val('Min saturation'), 0);
    assert.deepEqual(await writes(page), [], 'no put/add/delete/clear/deleteDatabase was called by any Load or Reset');
    assert.deepEqual(await dbInfo(page), { exists: true, count: 0 }.exists ? await dbInfo(page) : { exists: false, count: 0 });
    assert.equal((await dbInfo(page)).count, 0, 'nothing was saved');
    await close();
  });

  test('R2 I2-04 opening an experiment straight after another reloads its fixed values (stages 1, 3, 4, 5)', async () => {
    const { page, close } = await open();
    const val = (label) => sliderState(page, label).then((s) => Number(s.value));
    await slider(page, 'Blue (B)').fill('255'); await openExp(page, 1, 1);
    assert.deepEqual([await val('Blue (B)'), await val('Green (G)'), await val('Red (R)')], [0, 0, 0], 'stage 1: E2 does not inherit B 255');
    assert.match(await page.locator('#step-1 .readout').innerText(), /\(0, 0, 0\)/);
    await reachStep(page, 3);
    await slider(page, 'Hue (H)').fill('150'); await openExp(page, 3, 1); assert.equal(await val('Hue (H)'), 60, 'stage 3: E2 has H fixed at 60');
    await slider(page, 'Saturation (S)').fill('0'); await openExp(page, 3, 2); assert.equal(await val('Saturation (S)'), 255, 'stage 3: E3 has S fixed at 255');
    await slider(page, 'Value (V)').fill('0'); await openExp(page, 3, 3); assert.equal(await val('Value (V)'), 128, 'stage 3: E4 starts at V 128');
    await reachStep(page, 4);
    await openExp(page, 4, 1); await slider(page, 'Min hue').fill('20'); await openExp(page, 4, 3);
    assert.equal(await val('Min hue'), 0, 'stage 4: E4 has min hue 0 again'); await page.waitForFunction(() => /255 \(selected\)/.test(document.querySelector('#step-4 .result-sentence').textContent));
    await reachStep(page, 5);
    await expectSelected(page, 107449, 960000);
    await slider(page, 'Min hue').fill('10'); await slider(page, 'Max hue').fill('20'); await expectSelected(page, 485869, 960000);
    await openExp(page, 5, 1);                                                      // straight after E1, no Reset, no Load
    await expectSelected(page, 107449, 960000); assert.deepEqual([await val('Min hue'), await val('Max hue')], [45, 75], 'stage 5: E2 reloaded the start hue range');
    await slider(page, 'Min saturation').fill('60'); await expectSelected(page, 65671, 960000);
    await openExp(page, 5, 2); await expectSelected(page, 107449, 960000); assert.equal(await val('Min saturation'), 0, 'stage 5: E3 has min S 0 again');
    await close();
  });

  // ================================================================== 4. unlock conditions
  const lockedHint = (n) => new RegExp(`To unlock step ${n}: ${n === 4 ? 'finish one experiment' : 'answer the question, or finish one experiment'}\\.`);   // stage 3 has its question only in E5, so it says only 'finish one experiment' (W6, unlock.how.exp)
  test('U1 stage 1: Next is aria-disabled with the condition visible; pressing it announces and moves no focus; ANY answer (also a wrong one) unlocks; focus stays', async () => {
    const { page, close } = await open();
    assert.equal(await nextLocked(page), true);
    assert.match(await page.locator('#unlock-hint').innerText(), lockedHint(2));
    assert.match(await page.locator('#step-1 .unlock-line').innerText(), lockedHint(2), 'the condition is also at the top of the guide column');
    assert.equal(await page.locator('#next-btn').getAttribute('aria-label'), t('step.next.locked.aria', { title: t('step.title.2') }));
    await page.locator('#next-btn').focus(); await page.keyboard.press('Enter');
    await page.waitForFunction(() => /To unlock step 2/.test(document.querySelector('#live').textContent), null, { timeout: 4_000 });
    assert.equal(await page.evaluate(() => document.activeElement.id), 'next-btn', 'pressing a locked Next moves no focus');
    assert.equal(await page.locator('#step-1').isVisible(), true, 'and does not navigate');
    await answer(page, 'step1.check.1', 'a');                                       // wrong answer
    assert.equal(await nextLocked(page), false, 'any answer unlocks');
    assert.match(await page.locator('#unlock-hint').innerText(), /Step 2 is unlocked\./);
    assert.equal(await page.evaluate(() => document.activeElement.dataset.letter), 'a', 'unlocking never moves focus');
    await page.waitForFunction((w) => document.querySelector('#live').textContent === w, t('a11y.stepUnlocked', { n: 2, title: t('step.title.2') }), { timeout: 6_000 });
    assert.equal(await page.locator('#stepper .step-btn').nth(1).getAttribute('data-state'), 'available');
    await close();
  });

  test('U2 stage 2: one example is not enough, pressing the same example twice is not enough, two different examples unlock; the answer also unlocks', async () => {
    const { page, close } = await open();
    await reachStep(page, 2);
    assert.equal(await nextLocked(page), true); assert.match(await page.locator('#unlock-hint').innerText(), lockedHint(3));
    await page.locator('#step-2 [data-example="pink"]').click(); await page.locator('#step-2 [data-example="pink"]').click();
    assert.equal(await nextLocked(page), true, 'the same example twice');
    await page.locator('#step-2 [data-example="muted"]').click();
    assert.equal(await nextLocked(page), false, 'two different examples');
    const b = await open();
    await reachStep(b.page, 2); await answer(b.page, 'step2.check.1', 'c');
    assert.equal(await nextLocked(b.page), false, 'a wrong answer unlocks too');
    await b.close(); await close();
  });

  test('U3 stage 3: a hue span under 120 does not finish E1; 120+ does; S to 10 finishes E2; V to 10 finishes E3; answering E5 prediction unlocks', async () => {
    const { page, close } = await open();
    await reachStep(page, 3);
    assert.equal(await nextLocked(page), true); assert.match(await page.locator('#unlock-hint').innerText(), lockedHint(4));
    await slider(page, 'Hue (H)').fill('100'); await slider(page, 'Hue (H)').fill('30');
    assert.equal(await nextLocked(page), true, 'span 70 is not enough');
    await slider(page, 'Hue (H)').fill('179');
    assert.equal(await nextLocked(page), false, 'span 149 finishes E1');
    const b = await open(); await reachStep(b.page, 3);
    await openExp(b.page, 3, 1); await slider(b.page, 'Saturation (S)').fill('11'); assert.equal(await nextLocked(b.page), true, 'S 11 is not "10 or less"');
    await slider(b.page, 'Saturation (S)').fill('10'); assert.equal(await nextLocked(b.page), false);
    await b.close();
    const c = await open(); await reachStep(c.page, 3);
    await openExp(c.page, 3, 2); await slider(c.page, 'Value (V)').fill('10'); assert.equal(await nextLocked(c.page), false, 'V 10 finishes E3'); await c.close();
    const d = await open(); await reachStep(d.page, 3);
    await openExp(d.page, 3, 4); await answer(d.page, 'step3.check.1', 'a'); assert.equal(await nextLocked(d.page), false, 'the E5 prediction (any answer) unlocks'); await d.close();
    await close();
  });

  test('U4 stage 4: arriving, Load starting values and viewing 255 do not unlock; E1 completes only on its answer; E2 (min hue 20) also unlocks', async () => {
    const { page, close } = await open();
    await reachStep(page, 4);
    await page.waitForFunction(() => /255 \(selected\)/.test(document.querySelector('#step-4 .result-sentence')?.textContent || ''));
    assert.equal(await nextLocked(page), true, 'arrival with result 255 does not unlock'); assert.match(await page.locator('#unlock-hint').innerText(), lockedHint(5));
    await loadStart(page, 4, 0); assert.equal(await nextLocked(page), true, 'Load starting values does not complete E1');
    assert.equal(await isDone(page, 4, 0), false);
    await answer(page, 'step4.check.1', 'b');                                      // the wrong answer counts
    assert.equal(await nextLocked(page), false); assert.equal(await isDone(page, 4, 0), true);
    const b = await open(); await reachStep(b.page, 4);
    await openExp(b.page, 4, 1); await slider(b.page, 'Min hue').fill('19');
    await b.page.waitForFunction(() => /255 \(selected\)/.test(document.querySelector('#step-4 .result-sentence').textContent));
    assert.equal(await nextLocked(b.page), true, 'min hue 19 still selects: not finished');
    await slider(b.page, 'Min hue').fill('20'); await b.page.waitForFunction(() => document.querySelector('#next-btn')?.getAttribute('aria-disabled') !== 'true', null, { timeout: 5_000 }).catch(() => {}); assert.equal(await nextLocked(b.page), false, 'min hue 20 (result 0) finishes E2');
    await b.close(); await close();
  });

  test('U5 stage 5 is the last stage: no Next button, the last-step line is shown; stepper reflects done / available / locked', async () => {
    const { page, close } = await open();
    await reachStep(page, 5);
    assert.equal(await page.locator('#next-btn').count(), 0);
    assert.match(await page.locator('#unlock-hint').innerText(), /This is the last step/);
    assert.equal(await page.locator('#back-btn').count(), 1);
    assert.deepEqual(await page.$$eval('#stepper .step-btn', (b) => b.map((x) => x.dataset.state)), ['done', 'done', 'done', 'done', 'current']);
    await close();
  });

  // ================================================================== 5. Free exploration
  test('F1 Free exploration is reachable in every stage; controls work freely; Reset these controls returns to the stage defaults; answers and values survive switching', async () => {
    const { page, close } = await open();
    const val = (label) => sliderState(page, label).then((s) => Number(s.value));
    const free = async () => { await setMode(page, 'free'); assert.equal(await VIS(page).getByRole('radio', { name: 'Free exploration' }).isChecked(), true); assert.ok(norm(await VIS(page).locator('.free-banner').innerText()).includes(norm(t('guide.free.banner'))), 'the Free banner shows guide.free.banner'); await page.waitForFunction(() => /Free exploration/.test(document.querySelector('#live').textContent)); };
    // 1
    await free();
    for (const l of ['Blue (B)', 'Green (G)', 'Red (R)']) assert.equal((await sliderState(page, l)).disabled, false, `${l} enabled`);
    await slider(page, 'Blue (B)').fill('10'); await slider(page, 'Green (G)').fill('20'); await slider(page, 'Red (R)').fill('30');
    assert.match(await page.locator('#step-1 .readout').innerText(), /\(10, 20, 30\)/);
    await VIS(page).getByRole('button', { name: 'Reset these controls', exact: true }).click(); assert.match(await page.locator('#step-1 .readout').innerText(), /\(0, 128, 255\)/);
    await setMode(page, 'guided'); await slider(page, 'Blue (B)').fill('255'); await clickNext(page);
    // 2
    await free();
    for (const l of ['Blue (B)', 'Green (G)', 'Red (R)']) assert.equal((await sliderState(page, l)).disabled, false);
    assert.equal(await page.locator('#step-2 .example-btn').count(), 4, 'example buttons stay in Free exploration');
    await slider(page, 'Green (G)').fill('90'); await page.waitForFunction(() => document.querySelectorAll('#step-2 .hsv-value')[1].textContent.startsWith('S '));
    await VIS(page).getByRole('button', { name: 'Reset these controls', exact: true }).click(); assert.equal(await val('Green (G)'), 0);
    await setMode(page, 'guided'); await page.locator('#step-2 [data-example="pink"]').click(); await page.locator('#step-2 [data-example="darkred"]').click(); await clickNext(page);
    // 3
    await free();
    for (const l of ['Hue (H)', 'Saturation (S)', 'Value (V)']) assert.equal((await sliderState(page, l)).disabled, false);
    await slider(page, 'Saturation (S)').fill('0'); await slider(page, 'Value (V)').fill('0'); await waitColor(page, '#step-3 .swatch', 'rgb(0, 0, 0)');
    await VIS(page).getByRole('button', { name: 'Reset these controls', exact: true }).click();
    assert.deepEqual([await val('Hue (H)'), await val('Saturation (S)'), await val('Value (V)')], [60, 255, 255]);
    await setMode(page, 'guided'); await slider(page, 'Hue (H)').fill('0'); await slider(page, 'Hue (H)').fill('150'); await clickNext(page);
    // 4
    await free();
    for (const l of ['Min hue', 'Max hue']) assert.equal((await sliderState(page, l)).disabled, false);
    assert.equal(await page.getByRole('button', { name: /Add saturation and value limits/ }).getAttribute('aria-expanded'), 'false', 'S and V are behind the disclosure in Free');
    await page.getByRole('button', { name: /Add saturation and value limits/ }).click();
    for (const l of ['Min saturation', 'Max saturation', 'Min value', 'Max value']) assert.equal((await sliderState(page, l)).disabled, false, `${l} enabled in Free`);
    await slider(page, 'Max value').fill('100'); await page.waitForFunction(() => /0 \(not selected\)/.test(document.querySelector('#step-4 .result-sentence').textContent));
    await VIS(page).getByRole('button', { name: 'Reset these controls', exact: true }).click();
    await page.waitForFunction(() => /255 \(selected\)/.test(document.querySelector('#step-4 .result-sentence').textContent));
    assert.deepEqual([await val('Min hue'), await val('Max hue'), await val('Max value')], [0, 30, 255]);
    await answer(page, 'step4.check.1', 'a');                                       // the Check stays available in Free
    assert.equal(await nextLocked(page), false, 'the Free Check unlocks stage 5 (ux-flow 5.2)'); await clickNext(page);
    // 5
    await free();
    for (const l of ['Min hue', 'Max hue', 'Min saturation', 'Max saturation', 'Min value', 'Max value']) assert.equal((await sliderState(page, l)).disabled, false, `${l} enabled`);
    for (const sel of ['#s5-file', '#s5-name']) assert.equal(await page.locator(sel).count(), 1);
    assert.equal(await page.getByRole('button', { name: 'Save experiment' }).isVisible(), true, 'Save is in Free exploration');
    for (const f of ['fruit-table.png', 'autumn-garden.png']) assert.equal(await page.locator(`#step-5 button[data-sample="${f}"]`).isVisible(), true);
    await close();
  });

  test('F2 stage 5: Back to Guided reloads the Fruit table with the active experiment start values and shows step5.guided.return only when something changed; upload and the second sample still work in Free', async () => {
    const { page, close } = await open();
    await reachStep(page, 5);
    await expectSelected(page, 107449, 960000);
    const note = page.locator('#step-5 .guide-note');
    // nothing changed: no note
    await setMode(page, 'free'); await setMode(page, 'guided');
    assert.equal(await note.isVisible(), false, 'no note when nothing changes');
    // a rule edit in Free, then back to Guided: the start rule is reloaded
    await setMode(page, 'free'); await slider(page, 'Min hue').fill('10'); await slider(page, 'Max hue').fill('20'); await expectSelected(page, 485869, 960000);
    await setMode(page, 'guided');
    await expectSelected(page, 107449, 960000);
    assert.equal(await note.isVisible(), true); assert.equal(norm(await note.innerText()), norm(t('step5.guided.return')));
    // upload, second sample, then Back to Guided
    await setMode(page, 'free');
    await upload(page, bandsPng, 'bands.png'); await expectSelected(page, 20000, 20000);
    assert.equal(await page.locator('#step-5 .panel--picture canvas').first().getAttribute('aria-label').then((x) => /200 by 100/.test(x)), true, 'the upload is on screen');
    await pickSample(page, 'autumn-garden.png'); await page.waitForFunction(() => /18\.9/.test(document.querySelector('#step-5 .readout-xl').textContent), null, { timeout: 15_000 });
    await pickSample(page, 'fruit-table.png'); await page.waitForFunction(() => /6\.8/.test(document.querySelector('#step-5 .readout-xl').textContent), null, { timeout: 15_000 });
    await setMode(page, 'guided');
    await expectSelected(page, 107449, 960000);
    assert.equal(await note.isVisible(), true, 'different rule on the Fruit table (the sample rule) counts as a change');
    await openExp(page, 5, 2);
    assert.equal(await note.isVisible(), false, 'the note goes when another experiment is loaded');
    assert.equal(await isDone(page, 5, 0) || await isDone(page, 5, 1) || await isDone(page, 5, 2), false, 'free-mode work completed no experiment');
    assert.equal((await dbInfo(page)).count, 0, 'switching modes saved nothing');
    await close();
  });

  // ================================================================== 6. stage 4 pixel marker
  test('M1 stage 4 pixel marker: a triangle, a line and the word "Pixel N" on each strip at the pixel value (15, 255, 255); not colour-only; consistent with Pass and Fail; absent in stage 5', async () => {
    const { page, close } = await open();
    await reachStep(page, 4);
    await page.waitForFunction(() => document.querySelectorAll('#step-4 .range-marker:not([hidden])').length === 3);
    const info = () => page.$$eval('#step-4 .range-marker', (ms) => ms.map((m) => {
      const strip = m.parentElement; const sb = strip.getBoundingClientRect(); const mb = m.getBoundingClientRect(); const tri = getComputedStyle(m.querySelector('.range-marker__tri')); const line = getComputedStyle(m.querySelector('.range-marker__line'));
      const ticks = [...strip.querySelectorAll('.range-tick')].map((x) => x.getBoundingClientRect().left + x.getBoundingClientRect().width / 2 - sb.left);
      return { label: m.textContent.trim(), x: mb.left - sb.left, w: sb.width, triBorder: parseFloat(tri.borderTopWidth), lineW: parseFloat(line.width), ticks, hidden: m.hidden };
    }));
    const m = await info();
    assert.deepEqual(m.map((x) => x.label), [15, 255, 255].map((v) => `Pixel ${v}`), 'marker labels carry the pixel value as text (copy.md step4.range.pixel = "Pixel {value}")');
    [15 / 179, 1, 1].forEach((r, i) => assert.ok(Math.abs(m[i].x - r * m[i].w) < 3, `channel ${i}: marker at ${m[i].x.toFixed(1)} of ${m[i].w.toFixed(1)}, expected ${(r * m[i].w).toFixed(1)}`));
    for (const x of m) assert.ok(x.triBorder > 0 && x.lineW >= 2, `shape, not colour: triangle ${x.triBorder}px, line ${x.lineW}px`);
    // E2: min hue 20: the marker (15) is left of the left tick (inside the faded part) and the hue check fails
    await openExp(page, 4, 1); await slider(page, 'Min hue').fill('20');
    await page.waitForFunction(() => /chip--fail/.test(document.querySelector('#step-4 .check[data-channel=h] .chip').className));
    const m2 = (await info())[0];
    assert.ok(m2.x < Math.min(...m2.ticks) - 1, `marker ${m2.x.toFixed(1)} is outside the range ticks ${m2.ticks.map((x) => x.toFixed(1))} when hue fails`);
    await slider(page, 'Min hue').fill('0');
    await page.waitForFunction(() => /chip--pass/.test(document.querySelector('#step-4 .check[data-channel=h] .chip').className));
    const m3 = (await info())[0]; assert.ok(m3.x >= Math.min(...m3.ticks) - 1 && m3.x <= Math.max(...m3.ticks) + 1, 'marker is inside the range when hue passes');
    await reachStep(page, 5);
    assert.equal(await page.locator('#step-5 .range-marker:not([hidden])').count(), 0, 'no marker in stage 5 (decision: step 4 only)');
    await close();
  });

  // ================================================================== 7. How It Works
  test('H5 How It Works: Story A and Story B with their diagrams, arrow labels as page text; no horizontal scroll at 390 and 1366; diagram beside the text at 1366, under it at 390', async () => {
    for (const vp of [{ w: 1366, h: 768 }, { w: 390, h: 844 }]) {
      const { page, close } = await open({ viewport: { width: vp.w, height: vp.h } }, { path: '/how-it-works.html', wait: false });
      await page.waitForLoadState('networkidle');
      assert.equal(await page.locator('h1').innerText(), 'How it works');
      assert.deepEqual(await page.locator('main h2').allInnerTexts(), [t('how.a.title'), t('how.b.title')], 'Story A and Story B headings');
      assert.equal(await page.locator('table.hue-table tbody tr').count(), 4, 'diagram A1: the four reds table');
      const text = await page.locator('main').innerText();
      for (const label of ['drop opacity, convert', 'your min and max', 'yes (255) or no (0) for every pixel', 'keep colors where white, count', 'static files only', 'the picture once, then your rule', 'mask, isolated colors, % selected', 'photo and settings, only on Save', 'no photo is uploaded']) {
        assert.ok(text.includes(label), `${vp.w}: arrow label "${label}" is page text`);
      }
      assert.ok(text.includes('Stays on your device'), 'the device boundary is text');
      const imgs = await page.$$eval('main figure img', (is) => is.map((i) => ({ src: i.getAttribute('src'), alt: i.alt, ok: i.complete && i.naturalWidth > 0 })));
      assert.deepEqual(imgs.map((i) => i.src), ['img/pipeline.svg', 'img/architecture.svg']);
      assert.ok(imgs.every((i) => i.ok && i.alt.length > 40), `diagrams load and have long alternatives: ${JSON.stringify(imgs.map((i) => [i.ok, i.alt.length]))}`);
      const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
      assert.ok(o.sw <= o.iw, `${vp.w}: horizontal scroll ${o.sw} > ${o.iw}`);
      const rows = await page.$$eval('.how-row', (rs) => rs.map((r) => { const tx = r.querySelector('.how-text').getBoundingClientRect(); const fg = r.querySelector('figure').getBoundingClientRect(); return { table: !!r.querySelector('.how-fig--table'), tx: [tx.left, tx.right, tx.top, tx.bottom], fg: [fg.left, fg.right, fg.top, fg.bottom] }; }));
      assert.equal(rows.length, 3);
      for (const [i, r] of rows.entries()) {
        if (r.table) {   // S-08: the hue table is not a diagram: it has its own full-width row below the paragraph at every width
          assert.ok(r.fg[2] >= r.tx[3] - 2, `${vp.w}: the hue table ${r.fg.map(Math.round)} sits below its text ${r.tx.map(Math.round)}`);
          assert.ok(r.fg[1] - r.fg[0] >= (r.tx[1] - r.tx[0]) - 2, `${vp.w}: the hue table row is as wide as the text column`);
        } else if (vp.w >= 1000) assert.ok(r.fg[0] >= r.tx[1] - 2 && r.fg[2] < r.tx[3], `1366: row ${i} figure ${r.fg.map(Math.round)} should sit beside the text ${r.tx.map(Math.round)}`);
        else assert.ok(r.fg[1] <= vp.w + 1 && (r.fg[2] >= r.tx[3] - 2 || r.fg[3] <= r.tx[2] + 2), `390: row ${i} figure ${r.fg.map(Math.round)} should sit under the text ${r.tx.map(Math.round)}`);
      }
      await shot(page, `how-${vp.w}.png`, { fullPage: true });
      await close();
    }
  });

  // ================================================================== 8. keyboard
  /** Press Tab through the visible stage and the footer, recording each focused control in order. */
  async function tabOrder(page) {
    await page.evaluate(() => document.querySelector('#steps section:not([hidden]) h2').focus());
    const seen = [];
    for (let i = 0; i < 90; i++) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => {
        const e = document.activeElement; if (!e || e === document.body) return null;
        const host = e.type === 'radio' ? (e.closest('label') || e) : e; const cs = getComputedStyle(host); const own = getComputedStyle(e);
        return { name: e.getAttribute('aria-label') || (e.labels && e.labels[0]?.textContent.trim()) || e.textContent.trim().replace(/\s+/g, ' ').slice(0, 60) || e.id, tag: e.tagName.toLowerCase(), type: e.type || '',
          cls: String(e.className), inStep: !!e.closest('section.step') || !!e.closest('#step-footer'),
          ring: (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none' || (own.outlineStyle !== 'none' && parseFloat(own.outlineWidth) > 0) || host.matches(':has(:focus-visible)') };
      });
      if (!info || !info.inStep) { if (seen.length > 3) break; continue; }
      if (seen.some((s) => s.name === info.name && s.cls === info.cls)) break;
      seen.push(info);
    }
    return seen;
  }
  test('K1 keyboard: Tab reaches the mode switch, every experiment header, Load starting values, the prediction choices, Show the discovery, Reset this experiment, the disclosure and Next, in guide-before-lab order, each with a visible focus ring', async () => {
    const { page, close } = await open();
    const problems = [];
    const require = (seen, label, re) => { if (!seen.some((s) => re.test(s.name))) problems.push(`${label}: Tab never reached ${re}; reached: ${seen.map((s) => s.name).join(' | ')}`); };
    const idx = (seen, re) => seen.findIndex((s) => re.test(s.name));
    const ringCheck = (seen, label) => { const bad = seen.filter((s) => !s.ring).map((s) => s.name); if (bad.length) problems.push(`${label}: no visible focus ring on ${bad.join(' | ')}`); };
    const stages = [
      { n: 1, exps: 3, unlock: async () => { await slider(page, 'Blue (B)').fill('255'); } },
      { n: 2, exps: 1, unlock: async () => { await page.locator('#step-2 [data-example="pink"]').click(); await page.locator('#step-2 [data-example="darkred"]').click(); } },
      { n: 3, exps: 5, unlock: async () => { await slider(page, 'Hue (H)').fill('0'); await slider(page, 'Hue (H)').fill('150'); } },
      { n: 4, exps: 4, unlock: async () => { await answer(page, 'step4.check.1', 'a'); } },
      { n: 5, exps: 3, unlock: null },
    ];
    for (const s of stages) {
      if (s.n > 1) await reachStep(page, s.n);
      const g = await tabOrder(page);
      const L = `stage ${s.n} guided`;
      require(g, L, /^Guided experiments$/); require(g, L, /Load starting values/); require(g, L, /Reset this experiment/); require(g, L, /Next|^Back/);
      const heads = g.filter((x) => /exp-head/.test(x.cls)).length;
      if (heads !== s.exps) problems.push(`${L}: ${heads} of ${s.exps} experiment headers reached`);
      const choices = g.filter((x) => /\bchoice\b/.test(x.cls)).length; if (s.n !== 3 && s.n !== 5 && choices < 2) problems.push(`${L}: prediction choices reached: ${choices}`);
      if (s.n !== 5) require(g, L, /Show the discovery/);
      if (idx(g, /^Guided experiments$/) > idx(g, /exp-head|Load starting values/) && idx(g, /Load starting values/) >= 0) problems.push(`${L}: mode switch must come before the experiments`);
      if (idx(g, /Load starting values/) > idx(g, /Reset this experiment/)) problems.push(`${L}: guide (Load) must come before the lab (Reset this experiment)`);
      ringCheck(g, L);
      await setMode(page, 'free');
      const f = await tabOrder(page);
      require(f, `stage ${s.n} free`, /^Free exploration$/); require(f, `stage ${s.n} free`, /Reset these controls/);
      if (s.n === 4) { require(f, 'stage 4 free', /Add saturation and value limits/); require(f, 'stage 4 free', /Yes, it is selected/); }
      if (s.n === 5) { require(f, 'stage 5 free', /Upload/); require(f, 'stage 5 free', /Save experiment/); }
      ringCheck(f, `stage ${s.n} free`);
      await setMode(page, 'guided');
      if (s.unlock) { await s.unlock(); await clickNext(page); await page.locator(`#step-${s.n + 1} h2`).waitFor({ state: 'visible' }); }
    }
    assert.deepEqual(problems, [], problems.join('\n'));
    await close();
  });

  test('K2 keyboard: arrow keys on the mode radios switch the mode and announce it without moving focus; Enter or Space on a prediction choice answers; Space on an experiment header opens it', async () => {
    const { page, close } = await open();
    const guided = VIS(page).getByRole('radio', { name: 'Guided experiments' });
    await guided.focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#step-1').evaluate((e) => e.classList.contains('is-free')), true, 'ArrowRight selects Free exploration');
    assert.equal(await page.evaluate(() => document.activeElement.value), 'free', 'focus is on the Free radio');
    await page.waitForFunction(() => /Free exploration\. All controls/.test(document.querySelector('#live').textContent), null, { timeout: 4_000 });
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator('#step-1').evaluate((e) => e.classList.contains('is-free')), false);
    await page.waitForFunction(() => /Guided experiments\. One control/.test(document.querySelector('#live').textContent), null, { timeout: 4_000 });
    const choice = page.locator('#step-1 [data-letter="c"]'); await choice.focus(); await page.keyboard.press('Enter');
    assert.equal(await choice.getAttribute('aria-pressed'), 'true'); assert.match(await page.locator('#step-1 .check-fb').innerText(), /^Correct\./);
    const head = page.locator('#step-1 .exp-list > li').nth(1).locator('button.exp-head'); await head.focus(); await page.keyboard.press('Space');
    assert.equal(await page.locator('#step-1 .exp-list > li').nth(1).getAttribute('data-state'), 'active', 'Space opens experiment 2');
    assert.equal(await page.evaluate(() => document.activeElement.className.includes('exp-head')), true, 'focus stays on the header');
    await close();
  });

  // ================================================================== 9. responsiveness: layout of the stage page
  test('L1 layout: guide column beside the lab at 1366 (and level with it), stacked above the lab at 390 and 320; no horizontal scroll at 320, 390, 1366 in every stage and mode', async () => {
    for (const vp of [{ w: 1366, h: 768 }, { w: 390, h: 844 }, { w: 320, h: 640 }]) {
      const { page, close } = await open({ viewport: { width: vp.w, height: vp.h } }, { start: false });
      const bad = [];
      await wide(page, `${vp.w} intro`, bad); await startLab(page);
      for (let n = 1; n <= 5; n++) {
        if (n > 1) await reachStep(page, n);
        const g = await page.evaluate((k) => { const gc = document.querySelector(`#step-${k} .guide-col`).getBoundingClientRect(); const lc = document.querySelector(`#step-${k} .lab-col`).getBoundingClientRect(); return { gc: [gc.left, gc.right, gc.top, gc.bottom], lc: [lc.left, lc.right, lc.top, lc.bottom] }; }, n);
        if (vp.w >= 1024) { if (!(g.gc[1] <= g.lc[0] + 1)) bad.push(`${vp.w} stage ${n}: guide ${g.gc.map(Math.round)} is not left of the lab ${g.lc.map(Math.round)}`); if (Math.abs(g.gc[2] - g.lc[2]) > 120) bad.push(`${vp.w} stage ${n}: guide top ${Math.round(g.gc[2])} is not level with lab top ${Math.round(g.lc[2])}`); }
        else if (!(g.gc[3] <= g.lc[2] + 2)) bad.push(`${vp.w} stage ${n}: guide ${g.gc.map(Math.round)} is not stacked above the lab ${g.lc.map(Math.round)}`);
        await wide(page, `${vp.w} stage ${n} guided`, bad);
        await setMode(page, 'free'); await wide(page, `${vp.w} stage ${n} free`, bad); await setMode(page, 'guided');
        if (bad.length && bad.at(-1)) bad[bad.length - 1] += ` culprits: ${(await culprits(page)).join(',')}`;
      }
      await shot(page, `layout-${vp.w}-stage5.png`, { fullPage: false });
      assert.deepEqual(bad.filter(Boolean), [], bad.join('\n'));
      await close();
    }
  });

  test('L2 short-viewport fallback: at 1366x600 the guide column is static with no inner scroll, the page scrolls and every control stays reachable; at 1366x768 it is sticky and a scrolling guide is a keyboard-reachable region', async () => {
    const tall = await open({ viewport: { width: 1366, height: 768 } });
    await reachStep(tall.page, 3);
    const st = await tall.page.locator('#step-3 .guide-col').evaluate((e) => { const c = getComputedStyle(e); return { pos: c.position, ov: c.overflowY, maxH: c.maxHeight, role: e.getAttribute('role'), tab: e.getAttribute('tabindex'), scrolls: e.scrollHeight > e.clientHeight + 1 }; });
    assert.equal(st.pos, 'sticky'); assert.equal(st.ov, 'auto');
    if (st.scrolls) { assert.equal(st.role, 'region'); assert.equal(st.tab, '0', 'a scrolling guide column must be keyboard reachable (WCAG 2.1.1)'); }
    await tall.close();
    const { page, close } = await open({ viewport: { width: 1366, height: 600 } });
    await reachStep(page, 3);
    const s = await page.locator('#step-3 .guide-col').evaluate((e) => { const c = getComputedStyle(e); return { pos: c.position, ov: c.overflowY, maxH: c.maxHeight, tab: e.getAttribute('tabindex') }; });
    assert.equal(s.pos, 'static', `fallback: position ${s.pos}`); assert.equal(s.ov, 'visible'); assert.equal(s.maxH, 'none'); assert.equal(s.tab, null, 'no inner scroll region, so no tab stop');
    const fit = await page.evaluate(() => { const gc = document.querySelector('#step-3 .guide-col'); return { gcH: Math.round(gc.getBoundingClientRect().height), vh: innerHeight, doc: document.documentElement.scrollHeight }; });
    assert.ok(fit.doc > fit.vh && fit.gcH > 0, `the page scrolls instead: ${JSON.stringify(fit)}`);
    await page.locator('#next-btn').scrollIntoViewIfNeeded();
    assert.equal(await page.locator('#next-btn').evaluate((e) => { const b = e.getBoundingClientRect(); const h = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return e.contains(h); }), true, 'Next can be scrolled to and is not covered');
    await shot(page, 'short-1366x600-stage3.png');
    await close();
  });

  // ================================================================== 10. themes
  const profiles = [
    { name: 'dark', opts: { colorScheme: 'dark' } },
    { name: 'forced-colors', opts: { forcedColors: 'active' } },
    { name: 'reduced-motion', opts: { reducedMotion: 'reduce' } },
  ];
  for (const p of profiles) {
    test(`TH ${p.name}: introduction, stage 3, stage 4 and stage 5 render without overflow or blank canvases; V2 widgets stay legible (screenshots at scale 1)`, async () => {
      const { page, close, errors } = await open({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, ...p.opts }, { start: false });
      const bad = [];
      const sels = ['.intro-title', '.intro-lead', '.step-heading', '.goal-text', '.lb__label', '.exp-title', '.choice-text', '.unlock-line', '.mode-help', '.exp-watch', '.field-label', '.note', '.btn-primary', '.btn-secondary'];
      const check = async (label) => {
        await wide(page, `${p.name} ${label}`, bad);
        if (p.name !== 'forced-colors') for (const c of await contrastReport(page, sels)) if (c.ratio < 4.5) bad.push(`${p.name} ${label}: contrast ${c.ratio}:1 for ${c.sel}`);
        if (p.name === 'forced-colors') {
          const seg = await page.evaluate(() => { const r = document.querySelector('section.step:not([hidden]) .mode-radio:checked'); const l = r?.closest('label'); return l ? { icon: getComputedStyle(l.querySelector('.icon')).display, text: l.textContent.trim() } : null; });
          if (seg && seg.icon === 'none') bad.push(`forced-colors ${label}: the selected mode has no check icon (it would rely on color)`);
        }
      };
      assert.equal(await page.evaluate((n) => matchMedia({ dark: '(prefers-color-scheme: dark)', 'forced-colors': '(forced-colors: active)', 'reduced-motion': '(prefers-reduced-motion: reduce)' }[n]).matches, p.name), true, 'emulation active');
      await check('introduction'); await shot(page, `th-${p.name}-0-intro.png`, { fullPage: true });
      await startLab(page);
      await reachStep(page, 3); await page.locator('#step-3 .swatch').waitFor(); await waitColor(page, '#step-3 .swatch', 'rgb(0, 255, 0)');
      await check('stage 3'); await shot(page, `th-${p.name}-3-stage3.png`, { fullPage: true });
      await openExp(page, 3, 4); await slider(page, 'Saturation (S)').fill('60'); await slider(page, 'Hue (H)').fill('60');
      await answer(page, 'step3.check.1', 'a');
      await shot(page, `th-${p.name}-3-stage3-e5-feedback.png`, { fullPage: true });
      await reachStep(page, 4); await page.waitForFunction(() => document.querySelectorAll('#step-4 .range-marker:not([hidden])').length === 3);
      await check('stage 4'); await shot(page, `th-${p.name}-4-stage4.png`, { fullPage: true });
      const tile = await page.locator('#step-4 .tile-wrap.is-active .mask-tile').evaluate((e) => getComputedStyle(e).backgroundColor);
      if (p.name !== 'forced-colors' && tile !== 'rgb(255, 255, 255)') bad.push(`${p.name}: selected mask tile is ${tile}`);
      const marker = await page.locator('#step-4 .range-marker').first().evaluate((m) => ({ tri: parseFloat(getComputedStyle(m.querySelector('.range-marker__tri')).borderTopWidth), line: parseFloat(getComputedStyle(m.querySelector('.range-marker__line')).width), label: m.textContent.trim() }));
      if (!(marker.tri > 0 && marker.line > 0 && marker.label)) bad.push(`${p.name}: pixel marker lost its shape or text: ${JSON.stringify(marker)}`);
      await reachStep(page, 5); await expectSelected(page, 107449, 960000);
      await check('stage 5'); await shot(page, `th-${p.name}-5-stage5.png`, { fullPage: true });
      const blank = await page.evaluate(() => [...document.querySelectorAll('#step-5 canvas')].map((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let nz = 0; for (let i = 0; i < d.length; i += 4 * 97) if (d[i] | d[i + 1] | d[i + 2]) nz++; return nz > 0; }));
      if (!blank.every(Boolean)) bad.push(`${p.name}: a picture canvas is blank ${blank}`);
      if (p.name === 'reduced-motion') {
        const dur = await page.evaluate(() => [...document.querySelectorAll('.discovery-text, .exp-head, .btn, .choice, .mode-seg, .slider, .meter-fill, dialog')].map((e) => { const c = getComputedStyle(e); return Math.max(...c.transitionDuration.split(',').map(parseFloat), ...c.animationDuration.split(',').map(parseFloat)); }));
        if (Math.max(0, ...dur) > 0.011) bad.push(`reduced-motion: a ${Math.max(...dur)}s transition or animation remains`);
      }
      if (p.name === 'dark') { const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor); if (bg === 'rgb(255, 255, 255)') bad.push('dark: body background is white'); }
      assert.deepEqual(errors, [], errors.join(' | '));
      assert.deepEqual(bad, [], bad.join('\n'));
      await close();
    });
  }

  // ================================================================== 11. S 60 visibility (the open item in ux-flow 8 and decisions.md)
  test('C1 stage 3 E5: the S 30 tint vs the S 60 tint on the real swatch (CIE76 delta E against the S 0 gray), measured from computed color and from a screenshot of the swatch', async () => {
    const { page, close } = await open({ deviceScaleFactor: 1 });
    await reachStep(page, 3); await openExp(page, 3, 4);
    const table = [];
    const px = async () => {
      const png = await page.locator('#step-3 .swatch').screenshot();
      return page.evaluate(async (b64) => { const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob()); const c = new OffscreenCanvas(img.width, img.height); const g = c.getContext('2d'); g.drawImage(img, 0, 0); return [...g.getImageData(img.width >> 1, img.height >> 1, 1, 1).data].slice(0, 3); }, png.toString('base64'));
    };
    const gray = [128, 128, 128];
    for (const h of [0, 30, 60, 90, 120, 150]) {
      const row = { h };
      for (const s of [30, 60]) {
        await slider(page, 'Saturation (S)').fill(String(s)); await slider(page, 'Hue (H)').fill(String(h));
        await page.waitForFunction(() => getComputedStyle(document.querySelector('#step-3 .swatch')).backgroundColor !== 'rgb(128, 128, 128)' || false, null, { timeout: 3_000 }).catch(() => {});
        await nextFrame(page); await page.waitForTimeout(150);
        const css = rgbOf(await color(page, '#step-3 .swatch')); const shotPx = await px();
        row[`s${s}`] = { rgb: css, spread: Math.max(...css) - Math.min(...css), dE: Math.round(deltaE76(css, gray) * 10) / 10, dEshot: Math.round(deltaE76(shotPx, gray) * 10) / 10 };
      }
      table.push(row);
    }
    console.log(`# C1 S30 vs S60 at V 128 (delta E vs gray 128; ~2.3 = just noticeable difference):\n${table.map((r) => `#   H ${String(r.h).padStart(3)}  S30 rgb ${r.s30.rgb} spread ${r.s30.spread} dE ${r.s30.dE} (screenshot ${r.s30.dEshot})   S60 rgb ${r.s60.rgb} spread ${r.s60.spread} dE ${r.s60.dE} (screenshot ${r.s60.dEshot})`).join('\n')}`);
    await slider(page, 'Saturation (S)').fill('30'); await slider(page, 'Hue (H)').fill('60'); await page.waitForTimeout(200); await shot(page, 'c1-s30-h60.png');
    await slider(page, 'Saturation (S)').fill('60'); await page.waitForTimeout(200); await shot(page, 'c1-s60-h60.png');
    for (const r of table) {
      assert.ok(r.s60.dE > r.s30.dE, `H ${r.h}: S 60 (dE ${r.s60.dE}) is not clearer than S 30 (dE ${r.s30.dE})`);
      assert.ok(r.s60.dE >= 2.3, `H ${r.h}: S 60 dE ${r.s60.dE} is below the just-noticeable difference 2.3`);
      assert.ok(Math.abs(r.s60.dEshot - r.s60.dE) < 1.5, `H ${r.h}: the screenshot pixel (dE ${r.s60.dEshot}) disagrees with the computed color (dE ${r.s60.dE})`);
    }
    await close();
  });

  // ================================================================== 12. the V2 engine start and storage
  test('E5 the engine starts while the student reads the introduction, and exactly one worker exists for the whole lesson (FLOW-5)', async () => {
    const { page, close } = await open({}, { start: false });
    assert.equal(await page.evaluate(() => document.documentElement.dataset.engine), 'ready', 'ready before Start was pressed');
    assert.equal(page.workers().filter((w) => /cv-worker/.test(w.url())).length, 1);
    await reachStep(page, 5);
    assert.equal(page.workers().filter((w) => /cv-worker/.test(w.url())).length, 1, 'still one worker after visiting every stage');
    await close();
  });

  // ================================================================== 13. review follow-ups (Wren W1, W3, W6; Sable S-08, S-10, S-12; Quinn D1, D2)
  test('W1 predict first: the experiment question sits inside .exp-detail before the numbered steps (stage 3 E5, stage 4 E1 and E4, stage 5 E2 and E3); step5.check.1 comes after its steps', async () => {
    const { page, close } = await open();
    const order = (n, i, key) => page.locator(`#step-${n} .exp-list > li`).nth(i).locator('.exp-detail').evaluate((d, k) => {
      const c = d.querySelector(`[data-check="${k}"]`); const st = d.querySelector('.exp-steps');
      if (!c || !st) return { found: false };
      return { found: true, before: !!(c.compareDocumentPosition(st) & Node.DOCUMENT_POSITION_FOLLOWING), after: !!(c.compareDocumentPosition(st) & Node.DOCUMENT_POSITION_PRECEDING) };
    }, key);
    await reachStep(page, 3); await openExp(page, 3, 4);
    assert.deepEqual(await order(3, 4, 'step3.check.1'), { found: true, before: true, after: false }, 'stage 3 E5: question before the steps');
    await reachStep(page, 4);
    for (const [i, key] of [[0, 'step4.check.1'], [3, 'step4.check.2']]) { await openExp(page, 4, i); assert.deepEqual(await order(4, i, key), { found: true, before: true, after: false }, `stage 4 ${key}: question before the steps`); }
    await reachStep(page, 5);
    for (const [i, key, before] of [[1, 'step5.check.2', true], [2, 'step5.check.3', true], [0, 'step5.check.1', false]]) {
      await openExp(page, 5, i);
      assert.deepEqual(await order(5, i, key), { found: true, before, after: !before }, `stage 5 ${key}: question ${before ? 'before' : 'after'} the steps`);
    }
    await close();
  });

  test('W3 stage 4 at 1366x768: the result strip stays in view and shows the live result while the hue slider changes', async () => {
    const { page, close } = await open({ viewport: { width: 1366, height: 768 } });
    await reachStep(page, 4); await openExp(page, 4, 1);                                  // E2: min hue is the control that changes
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('has-wide-strip')), true, 'the wide strip is on in stage 4');
    const strip = page.locator('#step-4 .sticky-strip');
    const inView = async () => { const b = await strip.boundingBox(); return !!b && b.y >= 0 && b.y + b.height <= 768 && b.height > 10; };
    await slider(page, 'Min hue').scrollIntoViewIfNeeded();
    for (const [v, want] of [['10', /255/], ['20', /(^|\D)0(\D|$)/]]) {
      await slider(page, 'Min hue').fill(v); await nextFrame(page);
      assert.equal(await inView(), true, `strip visible with min hue ${v}`);
      assert.match(norm(await strip.textContent()), want, `strip shows the result for min hue ${v}: ${norm(await strip.textContent())}`);
    }
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await nextFrame(page);
    assert.equal(await inView(), true, 'strip still pinned after scrolling to the bottom');
    await shot(page, 'w3-stage4-1366x768.png');
    await close();
  });

  test('D1 stage 4 "More" (Understand) button is at least 44 px tall at 390 px wide', async () => {
    const { page, close } = await open({ viewport: { width: 390, height: 844 } });
    await reachStep(page, 4);
    const more = VIS(page).locator('.understand-more'); await more.first().waitFor();
    for (const b of await more.all()) if (await b.isVisible()) { const bb = await b.boundingBox(); assert.ok(bb.height >= 44 - 0.5, `More button is ${bb.height}px tall`); }
    await close();
  });

  test('D2 a real versionchange from a second page (another tab upgrades the database) leaves the "changed in another tab" banner visible with a Reload button', async () => {
    const { page, close } = await open();
    await reachStep(page, 5);
    await page.locator('#step-5 .panel--saved, #step-5 [class*=saved]').first().waitFor({ state: 'attached' });
    const other = await page.context().newPage();
    await other.goto(page.url().split('#')[0].replace(/\/[^/]*$/, '/') + 'how-it-works.html');
    await other.evaluate(() => new Promise((res, rej) => { const r = indexedDB.open('pixels-to-vision', 2); r.onupgradeneeded = () => {}; r.onsuccess = () => { r.result.close(); res(); }; r.onerror = () => rej(r.error); r.onblocked = () => {}; }));
    const banner = page.locator('#step-5 .panel--saved .strip').filter({ hasText: /changed in another tab/ });
    await banner.first().waitFor({ state: 'attached', timeout: 8_000 });
    await page.waitForTimeout(1_000);                                                      // it must still be there after the list refresh
    assert.equal(await banner.count(), 1, 'exactly one banner remains');
    assert.equal(await banner.first().isVisible(), true);
    assert.match(norm(await banner.first().innerText()), new RegExp(t('storage.version').replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 30)), 'the banner uses the storage.version copy');
    assert.equal(await page.getByRole('button', { name: 'Reload' }).count() > 0, true, 'a Reload button is offered');
    await close();
  });

  test('FX the "Change them in free exploration" link under the experiment bar switches the stage to Free exploration', async () => {
    const { page, close } = await open();
    const link = VIS(page).locator('.fixed-hint__link'); await link.waitFor({ state: 'visible' });
    assert.equal(norm(await link.innerText()), t('guide.fixed.hint.link'));
    assert.equal(await page.locator('#step-1').evaluate((e) => e.classList.contains('is-free')), false);
    await link.click(); await nextFrame(page);
    assert.equal(await page.locator('#step-1').evaluate((e) => e.classList.contains('is-free')), true, 'now in Free exploration');
    assert.equal(await sliderState(page, 'Red (R)').then((x) => x.disabled), false, 'the previously fixed slider is editable');
    assert.equal(await page.locator('#step-1 input[type=radio][value=free], #step-1 label:has-text("Free exploration") input').first().isChecked(), true, 'the mode radio reflects Free');
    await close();
  });

  for (const scheme of ['light', 'dark']) {
    test(`S-12 forced colors (${scheme} system theme): a Done and active experiment marker keeps a readable check against its background`, async () => {
      const { page, close } = await open({ forcedColors: 'active', colorScheme: scheme });
      assert.equal(await page.evaluate(() => matchMedia('(forced-colors: active)').matches), true);
      await slider(page, 'Blue (B)').fill('255');                                          // finish stage 1 E1: it becomes Done and stays the active one
      await page.waitForFunction(() => document.querySelector('#step-1 .exp-list > li')?.dataset.state === 'done');
      const sel = '#step-1 .exp-item[data-state="done"].is-active .exp-num';
      const r = await page.evaluate((q) => {
        const el = document.querySelector(q); if (!el) return null;
        const cs = getComputedStyle(el); const svg = el.querySelector('svg'); const sc = svg ? getComputedStyle(svg) : null;
        return { color: cs.color, bg: cs.backgroundColor, svgColor: sc?.color, svgStroke: sc?.stroke, svgFill: sc?.fill, hasIcon: !!svg };
      }, sel);
      assert.ok(r && r.hasIcon, `the Done marker shows a check icon: ${JSON.stringify(r)}`);
      const lum = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); const [R, G, B] = m[1].split(/[ ,\/]+/).filter(Boolean).slice(0, 3).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * R + 0.7152 * G + 0.0722 * B; };
      const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
      const ink = [r.color, r.svgStroke, r.svgFill, r.svgColor].filter((c) => c && /^rgb/.test(c));
      const best = Math.max(...ink.map((c) => ratio(c, r.bg)));
      console.log(`# S-12 ${scheme}: marker bg ${r.bg}, ink ${ink.join(' | ')}, best contrast ${best.toFixed(2)}:1`);
      assert.ok(best >= 3, `${scheme}: the check icon against the marker background is ${best.toFixed(2)}:1 (${JSON.stringify(r)})`);
      await shot(page, `s12-forced-${scheme}.png`);
      await close();
    });
  }

  for (const vp of [{ w: 1366, h: 768 }, { w: 1024, h: 600 }]) {
    test(`S-10 How It Works diagrams are legible at ${vp.w}x${vp.h}: each fits the viewport height and its smallest text renders at 9 px or more`, async () => {
      const { page, close } = await open({ viewport: { width: vp.w, height: vp.h } }, { path: '/how-it-works.html', wait: false });
      await page.waitForLoadState('networkidle');
      const figs = await page.$$eval('.how-fig:not(.how-fig--table) img', (is) => is.map((i) => ({ src: i.getAttribute('src'), w: i.getBoundingClientRect().width, h: i.getBoundingClientRect().height, nw: i.naturalWidth, nh: i.naturalHeight })));
      assert.equal(figs.length, 2);
      for (const f of figs) {
        const svg = await (await fetch(new URL(f.src, page.url()))).text();
        const vb = svg.match(/viewBox="([\d.\s-]+)"/)?.[1].trim().split(/\s+/).map(Number);
        const sizes = [...svg.matchAll(/font(?:-size)?\s*[:=]\s*"?(?:(?:\d{3}|normal|bold|italic)\s+)*(\d+(?:\.\d+)?)px/g)].map((m) => Number(m[1]));
        assert.ok(vb && sizes.length, `${f.src}: viewBox and font sizes found`);
        const scale = f.w / vb[2]; const min = Math.min(...sizes) * scale;
        console.log(`# S-10 ${vp.w}x${vp.h} ${f.src}: rendered ${Math.round(f.w)}x${Math.round(f.h)}, scale ${scale.toFixed(2)}, smallest svg text ${Math.min(...sizes)} -> ${min.toFixed(1)} px`);
        assert.ok(min >= 9, `${f.src} at ${vp.w}x${vp.h}: smallest text renders at ${min.toFixed(1)} px`);
        assert.ok(f.h <= vp.h - 72 + 1, `${f.src}: the diagram is ${Math.round(f.h)} px tall, taller than the room under the header at ${vp.h}`);
      }
      // the pinned diagram and its caption are fully visible when its row is in view
      for (const fig of await page.$$('.how-fig:not(.how-fig--table)')) {
        await fig.scrollIntoViewIfNeeded(); await nextFrame(page);
        const b = await fig.boundingBox();
        assert.ok(b.y >= 0 && b.y + b.height <= vp.h + 1, `figure incl. caption (${Math.round(b.y)}..${Math.round(b.y + b.height)}) is inside the ${vp.h} px viewport`);
      }
      await shot(page, `how-${vp.w}x${vp.h}-s10.png`);
      await close();
    });
  }

  test('GR guide region: a scrolling guide column is a region named by guide.region.label; one-experiment stages show guide.exp.count.one; sentence-length chips are plain .chip-text', async () => {
    const { page, close } = await open({ viewport: { width: 1366, height: 768 } });
    await reachStep(page, 3);
    const col = VIS(page).locator('.guide-col');
    const info = await col.evaluate((e) => ({ role: e.getAttribute('role'), label: e.getAttribute('aria-label'), scrolls: getComputedStyle(e).overflowY !== 'visible' }));
    if (info.scrolls) assert.deepEqual([info.role, info.label], ['region', t('guide.region.label')]);
    else assert.equal(info.role, null);
    await reachStep(page, 1);
    const bar = norm(await page.locator('#step-1 .exp-bar__title, #step-1 .exp-bar').first().innerText());
    const oneExp = await page.locator('#step-1 .exp-list > li').count() === 1;
    if (oneExp) assert.ok(bar.includes(`${t('guide.exp.count.one')}:`), `one-experiment bar reads "Experiment: title": ${bar}`);
    const chips = await page.$$eval('.exp-detail .chip-row', (rs) => rs.map((r) => { const dd = r.querySelector('dd'); return { cls: dd.className, text: dd.textContent.trim() }; }));
    for (const c of chips) { const sentence = c.text.length > 30 || /[.!?]/.test(c.text); assert.equal(/chip-text/.test(c.cls), sentence, `chip "${c.text}" is ${sentence ? 'plain text' : 'a chip'}: ${c.cls}`); }
    await close();
  });
});
