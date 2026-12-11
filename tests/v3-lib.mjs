// V3 DOM helpers shared by app.test.mjs, app-v3.test.mjs and compat.test.mjs. Dev-only.
// V3 has no locks: every stage is one click on its button (`#stepper [data-step="n"]`). Stage 1 is the first thing on the Lab page (no intro).
// Per-TEST timeouts (not on describe(): a describe timeout caps the whole file and runs the teardown, see tests/run-all.mjs) so a missing
// selector fails in seconds, not after Playwright's 30 s default on every assertion.
import assert from 'node:assert/strict';
import { test as nodeTest } from 'node:test';
import { collectConsoleErrors } from './lib.mjs';

export const ACTION_TIMEOUT = Number(process.env.QA_ACTION_TIMEOUT_MS ?? 10_000);
export const TEST_TIMEOUT = Number(process.env.QA_TEST_TIMEOUT_MS ?? 90_000);
export const test = (name, a, b) => (typeof a === 'function' ? nodeTest(name, { timeout: TEST_TIMEOUT }, a) : nodeTest(name, { timeout: TEST_TIMEOUT, ...a }, b));
export const SHOTS = process.env.QA_SHOTS ?? '/tmp/claude-0/s/787359972862/scratchpad/quinn-v3/shots';

export const VIS = (page) => page.locator('section.step:not([hidden])');
export const slider = (page, label) => VIS(page).getByLabel(label, { exact: true });
export const num = (s) => Number(String(s).replace(/,/g, ''));
export const fmt = (n) => n.toLocaleString('en-US');
export const nextFrame = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
export const engineReady = (page, timeout = 30_000) => page.waitForFunction(() => document.documentElement.dataset.engine === 'ready', null, { timeout });

/** Full slider labels in V3 (stage 3 uses the long names; stages 4 and 5 use "Min hue", "Max saturation", ...). */
export const L = { b: 'Blue (B)', g: 'Green (G)', r: 'Red (R)', h: 'Hue (color family)', s: 'Saturation (vivid or muted)', v: 'Value (brightness)' };

/** Open a stage with its button. Replaces V1's reachStep unlock walk: nothing is locked in V3. Waits for the stage heading. */
export async function go(page, n) {
  await page.locator(`#stepper [data-step="${n}"]`).click();
  await page.locator(`#step${n}-heading`).waitFor({ state: 'visible' });
  if (n === 5) await page.locator('#step-5 .work-area, #step-5 .empty-msg:not([hidden])').first().waitFor({ state: 'visible' }).catch(() => {});
}

/** Open (or close) the "Optional Saturation and Value limits" disclosure of the visible stage by setting the native `open` property (no scrolling). */
export const setLimits = (page, open = true) => page.evaluate((o) => { const d = document.querySelector('section.step:not([hidden]) details.q--limits'); if (d) d.open = o; }, open);
/** Open (or close) the Saved experiments disclosure on stage 5. */
export const setSaved = (page, open = true) => page.evaluate((o) => { document.querySelector('#step-5 details.saved-disclosure').open = o; }, open);

/** Meter of stage 5: "N of M pixels" and "P %". */
export async function meter(page) {
  const count = await page.locator('#step-5 .meter-count').innerText();
  const pct = (await page.locator('#step-5 .meter-headline').innerText()).replace(/\s+/g, ' ').trim();   // "11.2 % selected" (the % may be its own span)
  const m = count.match(/([\d,]+) of ([\d,]+) pixels/);
  return { count, pct, selected: m ? num(m[1]) : NaN, total: m ? num(m[2]) : NaN, pctNum: parseFloat(pct) };
}
export async function expectSelected(page, selected, total) {
  const want = `${fmt(selected)} of ${fmt(total)} pixels`;
  try { await page.waitForFunction((w) => document.querySelector('#step-5 .meter-count')?.textContent === w, want, { timeout: 15_000 }); } catch {
    assert.fail(`meter never showed "${want}"; it shows ${JSON.stringify(await meter(page))}`);
  }
  await page.waitForFunction(() => document.querySelector('#step-5 .panel--meter')?.getAttribute('aria-busy') === 'false');
  await nextFrame(page);
  const m = await meter(page);
  assert.equal(m.selected, selected, `settled meter: ${JSON.stringify(m)}`);
  return m;
}
/** Idle detector for the meter: "Updating" only appears after 150 ms, so also require 250 ms without any text change. */
export const quiesce = (page) => page.evaluate(() => new Promise((resolve) => {
  const el = document.querySelector('#step-5 .meter-count'); let timer;
  const done = () => { mo.disconnect(); resolve(); };
  const arm = () => { clearTimeout(timer); timer = setTimeout(() => (document.querySelector('#step-5 .panel--meter').getAttribute('aria-busy') === 'false' ? done() : arm()), 250); };
  const mo = new MutationObserver(arm); mo.observe(el, { childList: true, characterData: true, subtree: true }); arm();
}));
export async function totalOf(page) {
  await page.waitForFunction(() => /[\d,]+ of [\d,]+ pixels/.test(document.querySelector('#step-5 .meter-count')?.textContent || ''), null, { timeout: 15_000 });
  return (await meter(page)).total;
}
/** Verified V3 counts (Iris, docs/reviews/iris-v3-numbers.md; re-measured by Quinn on the real engine). Rule H 45-75, S 0-255, V 0-255. */
export const FRUIT = { file: 'fruit-table.png', selected: 107_449, total: 960_000, pct: 11.2 };
export const AUTUMN = { file: 'autumn-garden.png', selected: 375_615, total: 960_000, pct: 39.1 };
export async function expectSample(page, sample) {
  const m = await expectSelected(page, sample.selected, sample.total);
  assert.equal(m.pctNum, sample.pct, `${sample.file}: ${m.pct}`);
  return m;
}
export async function pickSample(page, file) { await page.locator(`#step-5 button[data-sample="${file}"]`).click(); await page.locator('#step-5 .work-area').waitFor({ state: 'visible' }); }
export const upload = (page, buffer, name = 'fixture.png', mimeType = 'image/png') => page.setInputFiles('#s5-file', { name, mimeType, buffer });
/** Set min/max of H, S, V on stage 5 (or 4). Opens the S/V disclosure through its native property (never by clicking, so nothing scrolls). */
export async function setRule(page, lower, upper) {
  await setLimits(page, true);
  const names = ['hue', 'saturation', 'value'];
  for (let i = 0; i < 3; i++) { await slider(page, `Min ${names[i]}`).fill(String(lower[i])); await slider(page, `Max ${names[i]}`).fill(String(upper[i])); }
}
export const dbInfo = (page) => page.evaluate(async () => {
  const names = (await indexedDB.databases()).map((d) => d.name);
  if (!names.includes('pixels-to-vision')) return { exists: false, count: 0 };
  const db = await new Promise((res, rej) => { const r = indexedDB.open('pixels-to-vision'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const count = await new Promise((res) => { const q = db.transaction('experiments').objectStore('experiments').count(); q.onsuccess = () => res(q.result); });
  db.close();
  return { exists: true, count };
});
export const workerOf = (page) => page.workers().find((w) => /cv-worker/.test(w.url()));
/** Reuse the worker's own `stats` message (worker-protocol.md): call its onmessage and capture the reply. */
export const heapBytes = (page) => workerOf(page).evaluate(() => new Promise((res) => {
  const orig = self.postMessage; const id = 2147483000;
  self.postMessage = function (m, ...rest) { if (m && m.type === 'result' && m.jobId === id) { self.postMessage = orig; res(m.heapBytes); return; } return orig.call(self, m, ...rest); };
  self.onmessage({ data: { type: 'stats', jobId: id } });
}));
export const overflow = (page) => page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, iw: innerWidth, bodySw: document.body.scrollWidth }));
export async function wide(page, label, out) { const o = await overflow(page); if (o.sw > o.iw || o.bodySw > o.iw) out.push(`${label}: scrollWidth ${o.sw}/${o.bodySw} > innerWidth ${o.iw}`); }
/** Elements that stick out past the right edge (diagnostic for failure messages). */
export const culprits = (page) => page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && e.getClientRects().length && !e.closest('.sr-only')).slice(0, 4).map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]}`));

/** New isolated context (own IndexedDB) with error and external-request collectors. */
export function makeOpen(getEnv, opened) {   // getEnv: () => env, because the env only exists after the suite's before() hook
  return async function open(opts = {}, { path: p = '/', wait = true, init = null } = {}) {
    const env = getEnv();
    const context = await env.browser.newContext({ viewport: { width: 1280, height: 800 }, ...opts });
    context.setDefaultTimeout(ACTION_TIMEOUT);
    if (init) await context.addInitScript(init);
    const page = await context.newPage();
    const errors = collectConsoleErrors(page);
    const external = [];
    context.on('request', (r) => { const u = r.url(); if (!u.startsWith(env.server.url) && !u.startsWith('blob:') && !u.startsWith('data:')) external.push(u); });
    opened.push(context);
    await page.goto(env.server.url + p);
    if (wait) await engineReady(page);
    return { context, page, errors, external, close: () => context.close() };
  };
}
