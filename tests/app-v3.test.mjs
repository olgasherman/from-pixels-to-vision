// Focused V3 tests (spec s13 acceptance criteria, decisions D1-D10): navigation, no unexpected scrolling, header, stages 1-5, How It Works,
// responsive/keyboard/themes. Expected strings come from site/js/steps/copy.js BY KEY where possible, so copy edits do not break behavior tests.
import { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { setup, skipIfMissing, skipIfNoOpenCV, REPO_ROOT } from './lib.mjs';
import { encodePngRGB, BANDS } from './png.mjs';
import { t } from '../site/js/steps/copy.js';
import {
  test, VIS, slider, nextFrame, engineReady, L, go, setLimits, setSaved, meter, expectSelected, FRUIT, AUTUMN, expectSample,
  pickSample, upload, setRule, wide, culprits, makeOpen, fmt,
} from './v3-lib.mjs';

const skip = skipIfMissing('site/index.html', 'site/js/app.js', 'site/js/steps/step5.js') || skipIfNoOpenCV();
if (skip) console.log(skip);
const bandsPng = encodePngRGB(BANDS.W, BANDS.H, BANDS.pixelAt);
const bg = (loc) => loc.evaluate((e) => getComputedStyle(e).backgroundColor);
const txt = (loc) => loc.evaluate((e) => e.textContent.replace(/\s+/g, ' ').trim());
const hsvRead = (page) => page.$$eval('#step-2 .hsv-value', (els) => els.map((e) => Number(e.textContent)));
const waitHsv = (page, want) => page.waitForFunction((w) => [...document.querySelectorAll('#step-2 .hsv-value')].map((e) => e.textContent).join() === w, want.join());
const bgrLine = (page) => page.locator('#step-3 .readout-l');
const waitBgr = (page, want) => page.waitForFunction((w) => document.querySelector('#step-3 .readout-l').textContent.trim() === w, `BGR = (${want.join(', ')})`);
const scrollY = (page) => page.evaluate(() => Math.round(window.scrollY));
/** A DOM click does not scroll by itself, so any scroll change afterwards was caused by the app. */
const domClick = (loc) => loc.evaluate((e) => e.click());

describe('V3 behavior (browser)', { skip }, () => {
  let env; const opened = [];
  before(async () => { env = await setup(); });
  after(async () => { await env?.teardown(); });
  const open = makeOpen(() => env, opened);

  // ================================================================== navigation (D1)
  test('NAV1 all five stage buttons work from ANY stage; nothing is locked or aria-disabled; focus goes to the stage heading; exactly one h1 is visible', async () => {
    const { page, close } = await open();
    const bad = [];
    for (const from of [1, 2, 3, 4, 5]) {
      for (const to of [1, 2, 3, 4, 5]) {
        await go(page, from);
        await page.locator(`#stepper [data-step="${to}"]`).click();
        await page.locator(`#step${to}-heading`).waitFor({ state: 'visible' });
        const s = await page.evaluate(() => ({
          vis: [...document.querySelectorAll('section.step:not([hidden])')].map((x) => x.id), focus: document.activeElement.id,
          h1: [...document.querySelectorAll('h1')].filter((h) => h.getClientRects().length).length,
          cur: [...document.querySelectorAll('#stepper .step-btn')].map((b) => b.getAttribute('aria-current')),
          locked: [...document.querySelectorAll('#stepper .step-btn')].filter((b) => b.disabled || b.hasAttribute('aria-disabled') || /locked/i.test(b.getAttribute('aria-label'))).length,
        }));
        if (s.vis.join() !== `step-${to}` || s.focus !== `step${to}-heading` || s.h1 !== 1 || s.cur.filter((c) => c === 'step').length !== 1 || s.cur[to - 1] !== 'step' || s.locked) bad.push(`${from}->${to}: ${JSON.stringify(s)}`);
      }
    }
    assert.deepEqual(bad, [], bad.join('\n'));
    await close();
  });

  test('NAV2 Back and Next walk the stages; Back is absent on stage 1, Next on stage 5; neither is ever disabled', async () => {
    const { page, close } = await open();
    assert.equal(await page.locator('#back-btn').count(), 0);
    for (let n = 1; n < 5; n++) {
      const next = page.locator('#next-btn');
      assert.equal(await next.isDisabled(), false); assert.equal(await next.getAttribute('aria-disabled'), null);
      await next.click(); await page.locator(`#step${n + 1}-heading`).waitFor({ state: 'visible' });
      assert.equal(await page.evaluate(() => document.activeElement.id), `step${n + 1}-heading`);
    }
    assert.equal(await page.locator('#next-btn').count(), 0, 'no Next on the last stage');
    for (let n = 5; n > 1; n--) {
      assert.equal(await page.locator('#back-btn').isDisabled(), false);
      await page.locator('#back-btn').click(); await page.locator(`#step${n - 1}-heading`).waitFor({ state: 'visible' });
    }
    assert.equal(await page.locator('#back-btn').count(), 0, 'back on stage 1: no Back');
    await close();
  });

  test('NAV3 done marks appear after a change but never gate; the stage number stays visible with the mark; jumping straight to stage 5 untouched works', async () => {
    const { page, close } = await open();
    await go(page, 5);                                                              // nothing done yet
    await expectSample(page, FRUIT);
    assert.equal(await page.locator('#stepper .step-btn.is-done').count() <= 1, true);
    await go(page, 1);
    assert.equal(await page.locator('#stepper [data-step="1"]').evaluate((b) => b.classList.contains('is-done')), false, 'no mark before a change');
    await slider(page, L.b).fill('10');
    const b1 = page.locator('#stepper [data-step="1"]');
    assert.equal(await b1.evaluate((b) => b.classList.contains('is-done')), true, 'mark after a change');
    assert.equal(await b1.locator('.step-num').innerText(), '1', 'the number stays visible next to the mark');
    assert.equal(await b1.locator('.icon').count(), 1, 'a check icon is drawn');
    assert.match(await b1.getAttribute('aria-label'), /done/, 'and spoken');
    await go(page, 3);                                                              // moving on with 2, 3, 4 untouched is fine
    assert.equal(await page.locator('#stepper .step-btn[disabled], #stepper [aria-disabled]').count(), 0);
    await close();
  });

  // ================================================================== no unexpected scrolling
  for (const vp of [{ w: 1366, h: 768 }, { w: 390, h: 844 }]) {
    test(`SCR1 ${vp.w}x${vp.h}: opening every disclosure, presets, experiments, Show/Reset buttons and Save never change scrollY`, async () => {
      const { page, close } = await open({ viewport: { width: vp.w, height: vp.h } });
      const bad = [];
      const settle = async () => { await page.waitForTimeout(250); };
      const probe = async (label, fn, pos = 0) => {
        await page.evaluate((y) => scrollTo(0, Math.min(y, document.documentElement.scrollHeight - innerHeight)), pos); await page.waitForTimeout(120); await nextFrame(page);
        const y0 = await scrollY(page);
        await fn(); await settle();
        const y1 = await scrollY(page);
        const maxY = await page.evaluate(() => Math.round(document.documentElement.scrollHeight - innerHeight));
        if (y0 !== y1 && !(y1 >= maxY - 1 && y1 < y0)) bad.push(`${label}: scrollY ${y0} -> ${y1}`);
      };
      const toggleAll = async (stage) => {
        const n = await page.locator(`#step-${stage} details > summary`).count();
        for (let i = 0; i < n; i++) {
          const sum = page.locator(`#step-${stage} details > summary`).nth(i);
          const name = (await sum.textContent()).trim().slice(0, 30);
          if (!(await sum.evaluate((e) => e.getClientRects().length))) continue;
          for (const pos of [0, 120]) {
            if (await sum.evaluate((e) => e.parentElement.open)) await domClick(sum);
            await probe(`stage ${stage} open "${name}" at scroll ${pos}`, () => domClick(sum), pos);
            await probe(`stage ${stage} close "${name}" at scroll ${pos}`, () => domClick(sum), pos);
          }
        }
      };
      await go(page, 1); await toggleAll(1);
      await go(page, 2);
      for (const p of ['red', 'pink']) await probe(`stage 2 preset ${p}`, () => domClick(page.locator(`#step-2 [data-preset="${p}"]`)));
      await toggleAll(2);
      await go(page, 3);
      const showAll = page.getByRole('button', { name: t('step3.showAll') });
      if (await showAll.count()) await probe('stage 3 Show all', () => domClick(showAll));
      await probe('stage 3 reset', () => domClick(page.getByRole('button', { name: t('step3.reset') })));
      await page.locator('#step-3 details > summary', { hasText: t('step3.q.sat50') }).evaluate((e) => { e.parentElement.open = true; });
      await probe('stage 3 Set H 60, V 128', () => domClick(page.getByRole('button', { name: t('step3.sat50.set') })));
      await toggleAll(3);
      await go(page, 4);
      await probe('stage 4 Reset rule', () => domClick(page.locator('#s4-reset')));
      await probe('stage 4 slider move', () => slider(page, 'Min hue').evaluate((el) => { el.value = '65'; el.dispatchEvent(new Event('input', { bubbles: true })); }));
      await toggleAll(4);
      await go(page, 5); await expectSample(page, FRUIT);
      await probe('stage 5 Reset rule', () => domClick(page.locator('#s5-reset')));
      for (const n of [1, 2]) {
        await setLimits(page, false);
        await page.evaluate(() => document.querySelectorAll('#step-5 details.q').forEach((d) => { d.open = true; }));
        await probe(`stage 5 experiment ${n}`, () => domClick(page.locator(`#step-5 [data-experiment="${n}"]`)));
      }
      await probe('stage 5 pick Autumn garden', () => domClick(page.locator(`#step-5 button[data-sample="${AUTUMN.file}"]`)));
      await expectSample(page, { ...AUTUMN, selected: (await meter(page)).selected, pct: (await meter(page)).pctNum });
      await probe('stage 5 Save', async () => { await domClick(page.getByRole('button', { name: 'Save experiment' })); await page.locator('#step-5 .saved-item').waitFor({ state: 'attached' }); });
      await probe('stage 5 Save (mid-page)', async () => { await domClick(page.getByRole('button', { name: 'Save experiment' })); await page.waitForFunction(() => document.querySelectorAll('#step-5 .saved-item').length === 2); }, 150);
      await toggleAll(5);
      assert.deepEqual(bad, [], bad.join('\n'));
      await close();
    });
  }

  // ================================================================== header
  for (const p of ['/', '/how-it-works.html', '/resources.html']) {
    test(`HDR1 ${p}: logo, name "${t('app.title')}", subtitle "${t('app.subtitle')}" and the three links`, async () => {
      const { page, close } = await open({}, { path: p, wait: p === '/' });
      const hdr = page.locator('header.site-header');
      const logo = hdr.locator('img.brand-logo');
      await logo.waitFor();
      assert.equal(await logo.evaluate((i) => i.complete && i.naturalWidth > 0), true, 'logo image loads');
      assert.match(await logo.getAttribute('src'), /logo-v3\.svg$/);
      assert.equal(await logo.getAttribute('alt'), '', 'decorative: the name is beside it');
      assert.equal(await txt(hdr.locator('.brand-name')), 'From Pixels to Vision');
      assert.equal(await txt(hdr.locator('.brand-sub')), 'From numbers to color');
      assert.deepEqual(await hdr.locator('nav a').allInnerTexts(), ['Lab', 'How It Works', 'Resources']);
      const box = await hdr.boundingBox();
      assert.ok(box.height >= 56, `header is "larger" than V1 (${box.height}px)`);
      assert.notEqual(await hdr.evaluate((e) => getComputedStyle(e).position), 'sticky', 'header does not stick');
      assert.equal(await hdr.evaluate((e) => getComputedStyle(e).position), 'static');
      await close();
    });
  }

  test('HDR2 the logo has no text, numbers or labels (SVG source has no <text>); the lab page has no second page title', async () => {
    const svg = fs.readFileSync(path.join(REPO_ROOT, 'site/img/logo-v3.svg'), 'utf8');
    assert.doesNotMatch(svg, /<text[\s>]/i, 'no <text> element in the logo');
    const { page, close } = await open();
    const body = await page.evaluate(() => document.body.innerText);
    assert.doesNotMatch(body, /Seeing color in numbers/i, 'V1 tagline block removed');
    assert.equal((body.match(/From Pixels to Vision/g) || []).length, 1, 'the name appears once, in the header, and nowhere else on the lab page');
    assert.equal(await page.locator('main h1').count(), 1, 'main has only the stage heading as h1');
    assert.equal(await page.locator('header h1, .brand h1').count(), 0, 'the app name is not a heading');
    await close();
  });

  test('HDR3 Resources content below the header is byte-identical to V1 (785ce62)', async () => {
    const v1 = execFileSync('git', ['show', '785ce62:site/resources.html'], { cwd: REPO_ROOT, maxBuffer: 16 * 1024 * 1024 }).toString('utf8');
    const now = fs.readFileSync(path.join(REPO_ROOT, 'site/resources.html'), 'utf8');
    const main = (s) => s.match(/<main[^>]*>[\s\S]*<\/main>/)[0];
    assert.equal(main(now), main(v1), '<main> of resources.html differs from V1');
    const foot = (s) => (s.match(/<footer[\s\S]*<\/footer>/) || [''])[0];
    assert.equal(foot(now), foot(v1), 'footer differs from V1');
  });

  // ================================================================== stage 1
  test('S1 stage 1 starts interactive with no HSV; B255 G0 R0 reads "BGR = (255, 0, 0)" on a blue swatch; RGBA (0, 0, 255, 255) sits inside the closed disclosure', async () => {
    const { page, close } = await open();
    assert.equal(await page.locator('#step-1').isVisible(), true, 'stage 1 is the first thing (no intro page)');
    assert.equal(await page.locator('#step-1 input[type=range]:enabled').count(), 3);
    assert.equal(await page.locator('#step-1 .hsv-rows, #step-1 .hsv-value').count(), 0, 'no HSV on stage 1');
    assert.equal(await page.locator('#step-1 .swatch').evaluate((e) => e.classList.contains('is-pending')), false, 'not waiting for the engine');
    await slider(page, L.b).fill('255'); await slider(page, L.g).fill('0'); await slider(page, L.r).fill('0');
    assert.equal(await txt(page.locator('#step-1 .readout-l')), 'BGR = (255, 0, 0)');
    assert.equal(await bg(page.locator('#step-1 .swatch')), 'rgb(0, 0, 255)', 'BGR (255,0,0) is BLUE on screen');
    const rgba = page.locator('#step-1 .rgba-line');
    assert.equal(await rgba.evaluate((e) => e.closest('details.q') !== null && !e.closest('details').open), true, 'the RGBA line is inside a closed disclosure');
    assert.match(await rgba.textContent(), /\(0, 0, 255, 255\)/);
    assert.deepEqual(await page.$$eval('#step-1 details.q > summary', (s) => s.map((x) => x.textContent.trim())), [t('step1.q.bgr'), t('step1.q.rgba')]);
    assert.equal(await txt(page.locator('#step-1 .try-it-text')), t('step1.try'));
    await close();
  });

  // ================================================================== stage 2
  test('S2 stage 2: pure red = HSV 0/255/255, pink = 0/127/255; BGR sliders stay editable; presets move the sliders', async () => {
    const { page, close } = await open();
    await go(page, 2);
    await page.locator('#step-2 [data-preset="red"]').click(); await waitHsv(page, [0, 255, 255]);
    assert.deepEqual([await slider(page, L.b).inputValue(), await slider(page, L.g).inputValue(), await slider(page, L.r).inputValue()], ['0', '0', '255']);
    await page.locator('#step-2 [data-preset="pink"]').click(); await waitHsv(page, [0, 127, 255]);
    assert.deepEqual([await slider(page, L.b).inputValue(), await slider(page, L.g).inputValue(), await slider(page, L.r).inputValue()], ['128', '128', '255']);
    assert.equal(await page.locator('#step-2 input[type=range]:enabled').count(), 3, 'sliders stay enabled');
    await slider(page, L.g).fill('0');
    await page.waitForFunction(() => document.querySelectorAll('#step-2 .hsv-value')[1].textContent !== '127');
    assert.equal(await txt(page.locator('#step-2 .try-it-text')), t('step2.try'));
    for (const k of ['h', 's', 'v']) assert.ok((await txt(page.locator('#step-2 .hsv-rows'))).includes(t(`step2.${k}.range`)), `range ${t(`step2.${k}.range`)} is shown`);
    assert.equal(await page.locator('#step-2 details.q', { hasText: t('step2.q.hue') }).count(), 1, '0-179 explanation is an optional question');
    await close();
  });

  // ================================================================== stage 3
  test('S3 stage 3: starts H 60 S 255 V 192 = BGR (0,192,0); S 0 = (192,192,192); V 0 = (0,0,0); the 50 % set-up gives (128,128,128) at S 0; Reset restores', async () => {
    const { page, close } = await open();
    await go(page, 3);
    await waitBgr(page, [0, 192, 0]);
    assert.deepEqual([await slider(page, L.h).inputValue(), await slider(page, L.s).inputValue(), await slider(page, L.v).inputValue()], ['60', '255', '192']);
    assert.equal(await page.locator('#step-3 input[type=range]:visible').count(), 3, 'all three sliders are visible on arrival (D10)');
    assert.equal(await bg(page.locator('#step-3 .swatch')), 'rgb(0, 192, 0)');
    await slider(page, L.s).fill('0'); await waitBgr(page, [192, 192, 192]);
    assert.equal(await bg(page.locator('#step-3 .swatch')), 'rgb(192, 192, 192)', 'gray, not white');
    await slider(page, L.s).fill('255'); await slider(page, L.v).fill('0'); await waitBgr(page, [0, 0, 0]);
    assert.equal(await bg(page.locator('#step-3 .swatch')), 'rgb(0, 0, 0)');
    await page.getByRole('button', { name: t('step3.reset') }).click(); await waitBgr(page, [0, 192, 0]);
    assert.deepEqual([await slider(page, L.h).inputValue(), await slider(page, L.s).inputValue(), await slider(page, L.v).inputValue()], ['60', '255', '192'], 'Reset restores the start values');
    // the optional experiment
    const exp = page.locator('#step-3 details.q', { hasText: t('step3.q.sat50') });
    assert.equal(await exp.evaluate((d) => d.open), false, 'collapsed');
    await exp.locator('summary').click();
    await exp.getByRole('button', { name: t('step3.sat50.set') }).click();
    await waitBgr(page, [0, 128, 0]);
    assert.deepEqual([await slider(page, L.h).inputValue(), await slider(page, L.v).inputValue()], ['60', '128']);
    await slider(page, L.s).fill('128'); await waitBgr(page, [64, 128, 64]);
    await slider(page, L.s).fill('0'); await waitBgr(page, [128, 128, 128]);
    assert.equal(await bg(page.locator('#step-3 .swatch')), 'rgb(128, 128, 128)');
    assert.doesNotMatch(await page.locator('#step-3').innerText(), /S 0 gives white|zero Saturation the color is white/i, 'copy never says S 0 gives white here');
    await page.getByRole('button', { name: t('step3.reset') }).click(); await waitBgr(page, [0, 192, 0]);
    await close();
  });

  // ================================================================== stage 4
  test('S4a stage 4: the pixel is fixed (60 / 255 / 192); the mask is 255 at 45-75, 0 at min 65, 255 again at 45; the rectangle flips white/black', async () => {
    const { page, close } = await open({ viewport: { width: 1366, height: 768 } });
    await go(page, 4);
    const pixelText = () => txt(page.locator('#step-4 .panel--data'));
    const swatchColor = () => bg(page.locator('#step-4 .panel--data .swatch'));
    const rect = page.locator('#step-4 .mask-rect');
    const mask = async (v) => { await page.waitForFunction((w) => { const r = document.querySelector('#step-4 .mask-rect'); return r.className.includes(`mask-rect--${w}`); }, v); };
    await mask(255);
    const p0 = await pixelText(); const c0 = await swatchColor();
    assert.match(p0, /60/); assert.match(p0, /255/); assert.match(p0, /192/);
    assert.equal(c0, 'rgb(0, 192, 0)');
    assert.equal(await bg(rect), 'rgb(255, 255, 255)');
    assert.equal(await txt(rect.locator('.mask-num')), '255', 'the number is inside the rectangle');
    assert.match(await txt(page.locator('#step-4 .panel--result')), new RegExp(t('step4.mask.yes').split(' · ')[1]));
    assert.equal(await txt(page.locator('#step-4 .mask-caption')), t('step4.mask.caption'));
    await slider(page, 'Min hue').fill('65'); await mask(0);
    assert.equal(await bg(rect), 'rgb(0, 0, 0)');
    assert.equal(await txt(rect.locator('.mask-num')), '0');
    assert.match(await txt(page.locator('#step-4 .panel--result')), new RegExp(t('step4.mask.no').split(' · ')[1]));
    assert.match(await txt(page.locator('#step-4 .mask-reason')), /60/);
    await slider(page, 'Min hue').fill('45'); await mask(255);
    assert.equal(await bg(rect), 'rgb(255, 255, 255)');
    assert.equal(await pixelText(), p0, 'the pixel text never changes'); assert.equal(await swatchColor(), c0, 'the pixel color never changes');
    assert.equal(await page.locator('#step-4 .panel--data input').count(), 0, 'the pixel has no control (fixed hue is not a slider)');
    await close();
  });

  test('S4b stage 4: Max Value 150 gives 0 and names Value; wrap 170-10 gives 0 with the wrap indication; Reset rule restores 45-75', async () => {
    const { page, close } = await open();
    await go(page, 4);
    const mask = async (v) => { await page.waitForFunction((w) => document.querySelector('#step-4 .mask-rect').className.includes(`mask-rect--${w}`), v); };
    await mask(255);
    await setLimits(page, true);
    await slider(page, 'Max value').fill('150'); await mask(0);
    assert.match(await txt(page.locator('#step-4 .mask-reason')), /value/i, 'the reason names Value');
    assert.match(await txt(page.locator('#step-4 .mask-reason')), /192/); assert.match(await txt(page.locator('#step-4 .mask-reason')), /150/);
    await page.locator('#s4-reset').click(); await mask(255);
    assert.deepEqual([await slider(page, 'Min hue').inputValue(), await slider(page, 'Max hue').inputValue(), await slider(page, 'Max value').inputValue()], ['45', '75', '255']);
    await slider(page, 'Min hue').fill('170'); await slider(page, 'Max hue').fill('10'); await mask(0);
    assert.match(await txt(page.locator('#step-4 .rule-note:not([hidden])').first()), /Wrap is on/);
    assert.match(await txt(page.locator('#step-4 .mask-reason')), /170/);
    assert.equal(await page.getByText(t('rule.q.wrap')).count() >= 1, true, 'the wrap question exists');
    await close();
  });

  test('S4c stage 4: the range indicator is aria-hidden, not focusable, not an input and not clickable; its text twin says the accepted hues', async () => {
    const { page, close } = await open({ viewport: { width: 1366, height: 768 } });
    await go(page, 4);
    const info = await page.evaluate(() => {
      const strip = document.querySelector('#step-4 .range-strip--hue'); const b = strip.getBoundingClientRect();
      const all = [strip, ...strip.querySelectorAll('*')];
      const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return {
        ariaHidden: strip.getAttribute('aria-hidden'), role: strip.getAttribute('role'), tabindex: strip.getAttribute('tabindex'),
        inputs: strip.querySelectorAll('input, button, a, [tabindex]').length, anyFocusable: all.some((e) => e.tabIndex >= 0),
        pe: getComputedStyle(strip).pointerEvents, hitInsideStrip: !!hit && strip.contains(hit), hitTag: hit?.tagName, tag: strip.tagName,
      };
    });
    assert.equal(info.ariaHidden, 'true'); assert.equal(info.role, null); assert.equal(info.tabindex, null);
    assert.equal(info.inputs, 0); assert.equal(info.anyFocusable, false); assert.equal(info.tag === 'INPUT', false);
    assert.equal(info.pe, 'none'); assert.equal(info.hitInsideStrip, false, 'a click on it reaches nothing of its own');
    assert.equal(await txt(page.locator('#step-4 .range-caption')), t('step4.rule.accepts', { min: 45, max: 75 }));
    const before = await slider(page, 'Min hue').inputValue();
    const b = await page.locator('#step-4 .range-strip--hue').boundingBox();
    await page.mouse.click(b.x + b.width * 0.9, b.y + b.height / 2);
    assert.equal(await slider(page, 'Min hue').inputValue(), before, 'clicking the indicator changes nothing');
    await close();
  });

  test('S4d stage 4 at 1366x768: the pixel, rule and mask cards are fully inside the viewport together (no scrolling to see all three)', async () => {
    const { page, close } = await open({ viewport: { width: 1366, height: 768 } });
    await go(page, 4);
    await page.waitForFunction(() => document.querySelector('#step-4 .mask-reason')?.textContent.length > 0);
    const cards = await page.$$eval('#step-4 .cards--3 > .card', (cs) => cs.map((c) => { const b = c.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right) }; }));
    assert.equal(cards.length, 3);
    for (const [i, c] of cards.entries()) assert.ok(c.top >= 0 && c.bottom <= 768, `card ${i + 1} spans ${c.top}-${c.bottom}, viewport 768`);
    assert.ok(cards[0].right <= cards[1].left + 1 && cards[1].right <= cards[2].left + 1, 'three columns side by side');
    assert.equal(await scrollY(page), 0);
    await close();
  });

  // ================================================================== stage 5
  test('S5a stage 5: Fruit table auto-loads on first entry (107,449 of 960,000 = 11.2 %); Autumn garden keeps the rule (375,615 = 39.1 %); the rule is H 45-75, S/V 0-255', async () => {
    const { page, close } = await open();
    await go(page, 5);
    await expectSample(page, FRUIT);
    assert.equal(await page.locator('#step-5 button[data-sample="fruit-table.png"]').getAttribute('aria-pressed'), 'true');
    await setLimits(page, true);
    const rule = async () => (await page.$$eval('#step-5 input[type=range]', (xs) => xs.map((x) => Number(x.value))));
    assert.deepEqual(await rule(), [45, 75, 0, 255, 0, 255]);
    await pickSample(page, AUTUMN.file); await expectSample(page, AUTUMN);
    assert.deepEqual(await rule(), [45, 75, 0, 255, 0, 255], 'switching pictures keeps the rule (D7)');
    await go(page, 1); await go(page, 5);
    await expectSample(page, AUTUMN);                                              // leaving and returning keeps picture and rule, no reload of the Fruit table
    await close();
  });

  test('S5b stage 5 optional experiments: min Saturation 60 = 65,671; min Value 150 = 63,816 (Fruit table only); the experiment sets the whole rule', async () => {
    const { page, close } = await open();
    await go(page, 5); await expectSample(page, FRUIT);
    await page.evaluate(() => document.querySelectorAll('#step-5 details.q').forEach((d) => { d.open = true; }));
    await page.locator('#step-5 [data-experiment="1"]').click();
    await expectSelected(page, 65_671, 960_000);
    await page.locator('#step-5 [data-experiment="2"]').click();
    await expectSelected(page, 63_816, 960_000);
    await page.locator('#step-5 [data-experiment="1"]').click();
    await expectSelected(page, 65_671, 960_000);                                   // no order to follow, no reset needed between them
    await page.locator('#s5-reset').click();
    await expectSample(page, FRUIT);
    await pickSample(page, AUTUMN.file); await expectSample(page, AUTUMN);
    assert.equal(await page.locator('#step-5 [data-experiment]').first().isVisible(), false, 'the experiments are written for the Fruit table and hide on another picture');
    await close();
  });

  test('S5c stage 5 at 1366x768: Original, Mask and Isolated sit side by side at equal sizes; the hue sliders and the coverage figure are visible without scrolling', async () => {
    const { page, close } = await open({ viewport: { width: 1366, height: 768 } });
    await go(page, 5); await expectSample(page, FRUIT);
    const g = await page.evaluate(() => {
      const r = (e) => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), bottom: Math.round(b.bottom) }; };
      const panels = [...document.querySelectorAll('#step-5 .panel--picture')].map(r);
      const frames = [...document.querySelectorAll('#step-5 .panel--picture .canvas-frame')].map(r);
      return { panels, frames, minHue: r(document.querySelector('#step-5 [id^="s5-h-min"][type=range]')), maxHue: r(document.querySelector('#step-5 [id^="s5-h-max"][type=range]')), pct: r(document.querySelector('#step-5 .meter-headline')), count: r(document.querySelector('#step-5 .meter-count')), save: r(document.querySelector('#step-5 .save-form button')), vh: innerHeight };
    });
    assert.equal(g.panels.length, 3);
    assert.ok(g.panels.every((p) => p.y === g.panels[0].y), `same top: ${JSON.stringify(g.panels)}`);
    assert.ok(g.panels[0].x + g.panels[0].w <= g.panels[1].x + 1 && g.panels[1].x + g.panels[1].w <= g.panels[2].x + 1, 'left to right');
    assert.ok(g.panels.every((p) => Math.abs(p.w - g.panels[0].w) <= 2), `equal panel widths ${g.panels.map((p) => p.w)}`);
    assert.ok(g.frames.every((f) => Math.abs(f.w - g.frames[0].w) <= 2 && Math.abs(f.h - g.frames[0].h) <= 2), `equal image sizes ${JSON.stringify(g.frames.map((f) => [f.w, f.h]))}`);
    for (const k of ['minHue', 'maxHue', 'pct', 'count']) assert.ok(g[k].bottom <= g.vh && g[k].y >= 0, `${k} must be visible without scrolling: ${JSON.stringify(g[k])}`);
    console.log(`# S5c Save button bottom ${g.save.bottom} of ${g.vh}`);
    assert.equal(await scrollY(page), 0);
    await close();
  });

  test('S5c2 stage 5 at 1366x768: the Save button is on the first screen too (visual-system V3.9)', async () => {
    const { page, close } = await open({ viewport: { width: 1366, height: 768 } });
    await go(page, 5); await expectSample(page, FRUIT);
    const b = await page.locator('#step-5 .save-form button').boundingBox();
    assert.ok(b.y + b.height <= 768, `Save bottom ${Math.round(b.y + b.height)} > 768`);
    await close();
  });

  test('S5g 1366x650 (a real laptop viewport): stage 4 cards and stage 5 hue sliders, coverage and the three pictures at a comparable size', async () => {
    const { page, close } = await open({ viewport: { width: 1366, height: 650 } });
    await go(page, 4);
    await page.waitForFunction(() => document.querySelector('#step-4 .mask-reason')?.textContent.length > 0);
    const cards = await page.$$eval('#step-4 .cards--3 > .card', (cs) => cs.map((c) => Math.round(c.getBoundingClientRect().bottom)));
    console.log(`# S5g stage 4 card bottoms at 650: ${cards}`);
    const bad = [];
    if (cards.some((b) => b > 650)) bad.push(`stage 4 cards end at ${cards} (> 650)`);
    await go(page, 5); await expectSample(page, FRUIT);
    const g = await page.evaluate(() => { const r = (e) => { const b = e.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), bottom: Math.round(b.bottom) }; }; return { frames: [...document.querySelectorAll('#step-5 .panel--picture .canvas-frame')].map(r), minHue: r(document.querySelector('#step-5 [id^="s5-h-min"][type=range]')), maxHue: r(document.querySelector('#step-5 [id^="s5-h-max"][type=range]')), pct: r(document.querySelector('#step-5 .meter-headline')) }; });
    console.log(`# S5g stage 5 at 650: ${JSON.stringify(g)}`);
    if (g.frames.some((f) => f.h < 120 || f.w < 120)) bad.push(`pictures too small to compare: ${JSON.stringify(g.frames)}`);
    if (!g.frames.every((f) => Math.abs(f.w - g.frames[0].w) <= 2 && Math.abs(f.h - g.frames[0].h) <= 2)) bad.push('pictures differ in size');
    for (const k of ['minHue', 'maxHue', 'pct']) if (g[k].bottom > 650) bad.push(`${k} below the fold (bottom ${g[k].bottom})`);
    assert.deepEqual(bad, [], bad.join('\n'));
    await close();
  });

  test('S5d stage 5: Save works immediately (no lesson step), Restore, Delete and Reset all work', async () => {
    const { page, close } = await open();
    await go(page, 5);                                                              // straight from stage 1, nothing else touched
    await expectSample(page, FRUIT);
    await page.locator('#s5-name').fill('Direct'); await page.getByRole('button', { name: 'Save experiment' }).click();
    await page.locator('#step-5 .saved-item').waitFor({ state: 'attached' });
    await setSaved(page, true);
    assert.match(await page.locator('#step-5 .saved-item').innerText(), /Direct/);
    await pickSample(page, AUTUMN.file); await expectSample(page, AUTUMN);
    await page.getByRole('button', { name: 'Restore Direct' }).click();
    await expectSample(page, FRUIT);
    await page.getByRole('button', { name: 'Delete Direct' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
    await page.getByText(t('list.empty')).waitFor();
    for (const n of ['A', 'B']) { await page.locator('#s5-name').fill(n); await page.getByRole('button', { name: 'Save experiment' }).click(); await page.waitForFunction((k) => document.querySelectorAll('#step-5 .saved-item').length === k, n === 'A' ? 1 : 2); }
    await page.getByRole('button', { name: t('list.reset') }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: t('dialog.reset.confirm') }).click();
    await page.getByText(t('list.empty')).waitFor();
    assert.equal(await page.evaluate(async () => (await indexedDB.databases()).some((d) => d.name === 'pixels-to-vision')), false);
    await close();
  });

  test('S5e stage 5: an upload processes and keeps the current rule', async () => {
    const { page, close } = await open();
    await go(page, 5); await expectSample(page, FRUIT);
    await upload(page, bandsPng, 'bands.png');
    await expectSelected(page, 5000, 20000);
    assert.equal(await page.locator('#step-5 button[data-source="upload"]').getAttribute('aria-pressed'), 'true');
    await close();
  });

  test('S5f a restored experiment is not overwritten by the auto-load (restore wins the race against a slow Fruit table)', async () => {
    const { context, page, close } = await open();
    await go(page, 5); await expectSample(page, FRUIT);
    await upload(page, bandsPng, 'bands.png'); await expectSelected(page, 5000, 20000);
    await page.locator('#s5-name').fill('Bands keeper'); await page.getByRole('button', { name: 'Save experiment' }).click();
    await page.locator('#step-5 .saved-item').waitFor({ state: 'attached' });
    // a fresh load of the app, with the Fruit table held back so the restore happens first
    let release; const gate = new Promise((r) => { release = r; });
    await context.route('**/samples/fruit-table.png', async (route) => { await gate; await route.continue(); });
    await page.reload(); await engineReady(page);
    await page.locator('#stepper [data-step="5"]').click();
    await page.locator('#step-5 .saved-item').waitFor({ state: 'attached' });
    await setSaved(page, true);
    await page.getByRole('button', { name: 'Restore Bands keeper' }).click();
    await expectSelected(page, 5000, 20000);
    release();
    await page.waitForTimeout(1500);                                                // observation window: a late Fruit table must not replace the restored picture
    assert.equal((await meter(page)).total, 20000, 'still the restored picture');
    assert.equal(await page.locator('#s5-name').inputValue(), 'Bands keeper');
    assert.match(await page.locator('#step-5 .panel--picture canvas').first().getAttribute('aria-label'), /200 by 100/);
    await close();
  });

  // ================================================================== How It Works
  test('HOW1 How It Works: no script; Story A has the four reds (all Hue 0) with the required sentences and pipeline.svg; Story B has architecture.svg', async () => {
    const { page, close } = await open({}, { path: '/how-it-works.html', wait: false });
    assert.equal(await page.locator('script').count(), 0, 'no script element');
    assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').filter((r) => r.name.endsWith('.js')).length), 0, 'no JavaScript requested');
    const rows = await page.$$eval('.hue-table tbody tr', (trs) => trs.map((tr) => [...tr.children].map((c) => c.textContent.trim())));
    assert.equal(rows.length, 4);
    const want = [['Pure red', '0, 0, 255', '0', '255', '255'], ['Pink', '128, 128, 255', '0', '127', '255'], ['Dark red', '0, 0, 128', '0', '255', '128'], ['Muted dark red', '64, 64, 128', '0', '128', '128']];
    assert.deepEqual(rows, want, 'four reds, BGR and HSV exactly as measured by Iris (docs/reviews/iris-v3-numbers.md)');
    assert.ok(rows.every((r) => r[2] === '0'), 'all four have Hue 0');
    const text = await page.locator('main').innerText();
    assert.ok(text.includes(t('how.a.same')), 'required sentence: all four colors have the same Hue');
    assert.ok(text.includes(t('how.a.other')), 'required sentence: a mask can also be created using BGR, RGB, grayscale...');
    assert.match(t('how.a.same'), /^Notice that all four colors have the same Hue/); assert.match(t('how.a.other'), /^A mask can also be created using BGR, RGB, grayscale intensity, or other criteria/);
    const imgs = await page.$$eval('main img', (is) => is.map((i) => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0, alt: i.alt })));
    const pipe = imgs.find((i) => /pipeline\.svg$/.test(i.src)); const arch = imgs.find((i) => /architecture\.svg$/.test(i.src));
    assert.ok(pipe && pipe.ok, 'pipeline.svg loads'); assert.ok(arch && arch.ok, 'architecture.svg loads');
    assert.match(pipe.alt, /Original image.*Convert to HSV.*Apply your rule.*Binary mask.*Isolate and count/);
    assert.match(arch.alt, /Netlify.*Web Worker.*OpenCV\.js.*WebAssembly.*IndexedDB/s);
    const a = await page.locator('#story-a').evaluate((h) => h.closest('section').querySelectorAll('img').length);
    const b = await page.locator('#story-b').evaluate((h) => h.closest('section').querySelectorAll('img').length);
    assert.deepEqual([a, b], [1, 1], 'pipeline in A, architecture in B');
    assert.equal(await page.locator('#story-a').evaluate((h) => h.closest('section').querySelector('img').src.endsWith('pipeline.svg')), true);
    await close();
  });

  test('HOW2 How It Works layout: the diagram is beside its text at 1366 and stacked below it at 390; no horizontal scroll at 320, 390, 1366', async () => {
    const bad = [];
    for (const [w, h] of [[1366, 768], [390, 844], [320, 640]]) {
      const { page, close } = await open({ viewport: { width: w, height: h } }, { path: '/how-it-works.html', wait: false });
      await wide(page, `${w}px`, bad);
      const rows = await page.$$eval('.how-row', (rs) => rs.map((r) => { const tx = r.querySelector('.how-text').getBoundingClientRect(); const fg = r.querySelector('.how-fig').getBoundingClientRect(); return { tx: [tx.left, tx.right, tx.top, tx.bottom].map(Math.round), fg: [fg.left, fg.right, fg.top, fg.bottom].map(Math.round) }; }));
      for (const [i, r] of rows.entries()) {
        const beside = r.fg[0] >= r.tx[1] - 1 && r.fg[2] < r.tx[3];
        const stacked = r.fg[2] >= r.tx[3] - 1;
        if (w >= 1024 && !beside) bad.push(`${w}px row ${i + 1}: figure not beside the text ${JSON.stringify(r)}`);
        if (w <= 400 && !stacked) bad.push(`${w}px row ${i + 1}: figure not stacked below the text ${JSON.stringify(r)}`);
      }
      await close();
    }
    assert.deepEqual(bad, [], bad.join('\n'));
  });

  test('HOW3 How It Works at 390 px: the four-reds table fits its card without an inner horizontal scroll (no independent scrolling panels)', async () => {
    const { page, close } = await open({ viewport: { width: 390, height: 844 } }, { path: '/how-it-works.html', wait: false });
    const w = await page.locator('.hue-table-wrap').evaluate((e) => ({ sw: e.scrollWidth, cw: e.clientWidth }));
    assert.ok(w.sw <= w.cw + 1, `table wrapper scrolls sideways: scrollWidth ${w.sw} > clientWidth ${w.cw}`);
    await close();
  });

  // ================================================================== responsive, keyboard, themes
  for (const w of [320, 390, 1366]) {
    test(`RESP1 ${w}px: no horizontal overflow on the three pages and on every stage; 44 px targets for buttons, links, fields and sliders`, async () => {
      const { page, close } = await open({ viewport: { width: w, height: w === 1366 ? 768 : 800 }, hasTouch: w < 600 });
      const bad = [];
      for (const n of [1, 2, 3, 4, 5]) {
        await go(page, n); if (n === 5) await expectSample(page, FRUIT);
        await wide(page, `${w} stage ${n}`, bad);
        const small = await page.evaluate(() => [...document.querySelectorAll('button, a, input:not([type=hidden]), summary')].filter((e) => e.getClientRects().length && !e.closest('.skip-link') && !e.closest('details:not([open])') || (e.tagName === 'SUMMARY' && e.getClientRects().length)).filter((e) => !e.closest('.sr-only')).map((e) => ({ n: `${e.tagName.toLowerCase()} ${(e.getAttribute('aria-label') || e.textContent || e.id).trim().slice(0, 20)}`, h: Math.round(e.getBoundingClientRect().height), w: Math.round(e.getBoundingClientRect().width) })).filter((x) => x.h < 44 || x.w < 44 && !/number|text/.test(x.n)));
        if (small.length) bad.push(`${w} stage ${n}: under 44 px: ${JSON.stringify(small)}`);
      }
      for (const p of ['/how-it-works.html', '/resources.html']) { await page.goto(env.server.url + p); await wide(page, `${w} ${p}`, bad); }
      assert.deepEqual(bad, [], bad.join('\n'));
      await close();
    });
  }

  test('KBD1 Tab order: skip link, brand, three nav links, five stage buttons, Back, Next, then the stage content; focus is visible on stage buttons, summaries and sliders', async () => {
    const { page, close } = await open({ viewport: { width: 1366, height: 768 } });
    await go(page, 4);
    await page.evaluate(() => { window.scrollTo(0, 0); document.querySelector('.skip-link').focus(); });
    const seq = [];
    for (let i = 0; i < 16; i++) {
      await page.keyboard.press('Tab');
      seq.push(await page.evaluate(() => { const e = document.activeElement; const c = getComputedStyle(e); return { id: e.id, step: e.dataset?.step, cls: e.className?.toString().slice(0, 30), text: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 28), tag: e.tagName, ring: (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0) || c.boxShadow !== 'none' }; }));
    }
    const names = seq.map((s) => s.text);
    assert.match(names[0], /From Pixels to Vision/); assert.deepEqual(names.slice(1, 4), ['Lab', 'How It Works', 'Resources']);
    assert.deepEqual(seq.slice(4, 9).map((s) => s.step), ['1', '2', '3', '4', '5'], 'five stage buttons in order');
    assert.equal(seq[9].id, 'back-btn'); assert.equal(seq[10].id, 'next-btn');
    assert.ok(seq.slice(11).some((s) => s.tag === 'INPUT'), 'content (sliders) follows');
    const noRing = seq.filter((s) => !s.ring).map((s) => `${s.tag} ${s.text}`);
    assert.deepEqual(noRing, [], 'every focused control shows a ring');
    // a summary and the limits disclosure are keyboard operable
    const sum = page.locator('#step-4 summary', { hasText: t('step4.rule.more') });
    await sum.focus();
    assert.equal(await sum.evaluate((e) => { const c = getComputedStyle(e); return c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0; }), true, 'summary focus ring');
    await page.keyboard.press('Enter');
    assert.equal(await sum.evaluate((e) => e.parentElement.open), true, 'Enter opens the disclosure');
    await page.keyboard.press('Space');
    assert.equal(await sum.evaluate((e) => e.parentElement.open), false, 'Space closes it');
    await close();
  });

  test('THEME1 dark, forced colors, reduced motion: the current stage is still distinguishable, the mask rectangle is white/black, no motion', async () => {
    const bad = [];
    for (const [name, opts] of [['dark', { colorScheme: 'dark' }], ['forced-colors', { forcedColors: 'active' }], ['reduced-motion', { reducedMotion: 'reduce' }]]) {
      const { page, close } = await open({ viewport: { width: 1366, height: 768 }, ...opts });
      await go(page, 4);
      await page.waitForFunction(() => document.querySelector('#step-4 .mask-rect').className.includes('--255'));
      const cur = await page.locator('#stepper .is-current').evaluate((e) => { const c = getComputedStyle(e); const o = getComputedStyle(document.querySelector('#stepper .step-btn:not(.is-current)')); return { bg: c.backgroundColor, ob: o.backgroundColor, outline: c.outlineStyle, weight: c.fontWeight, ow: o.fontWeight }; });
      if (cur.bg === cur.ob && cur.outline === 'none' && cur.weight === cur.ow) bad.push(`${name}: current stage button looks like the others ${JSON.stringify(cur)}`);
      await page.waitForTimeout(150);                                               // reduced-motion sets a 10 microsecond transition on everything: let it end
      if ((await bg(page.locator('#step-4 .mask-rect'))) !== 'rgb(255, 255, 255)') bad.push(`${name}: mask rectangle not white`);
      await slider(page, 'Min hue').fill('65');
      await page.waitForFunction(() => document.querySelector('#step-4 .mask-rect').className.includes('--0'));
      await page.waitForTimeout(150);
      if ((await bg(page.locator('#step-4 .mask-rect'))) !== 'rgb(0, 0, 0)') bad.push(`${name}: mask rectangle not black`);
      const logoOk = await page.locator('img.brand-logo').evaluate((i) => i.complete && i.naturalWidth > 0);
      if (!logoOk) bad.push(`${name}: logo not loaded`);
      if (name === 'reduced-motion') {
        const d = await page.evaluate(() => Math.max(0, ...[...document.querySelectorAll('.mask-rect, .step-btn, .btn, .q > summary, .site-nav a')].flatMap((e) => { const c = getComputedStyle(e); return [...c.transitionDuration.split(','), ...c.animationDuration.split(',')].map(parseFloat); })));
        if (d > 0.011) bad.push(`reduced-motion: ${d}s transition`);
      }
      await close();
    }
    assert.deepEqual(bad, [], bad.join('\n'));
  });
});
