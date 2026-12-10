// V2 (guided learning) DOM helpers shared by app.test.mjs, app-v2.test.mjs and compat.test.mjs. Dev-only.
// The app opens on an Introduction view (#intro-start). Guided mode is the default in every stage; Free exploration is a radio.
// Walking the lesson uses real interactions (the unlock rules of ux-flow 5.5). Progress is never stored, so every reload walks again.
import assert from 'node:assert/strict';
import { collectConsoleErrors } from './lib.mjs';

export const ACTION_TIMEOUT = Number(process.env.QA_ACTION_TIMEOUT_MS ?? 10_000);   // Playwright default is 30 s: one bad selector must not cost 30 s per test
export const TEST_TIMEOUT = Number(process.env.QA_TEST_TIMEOUT_MS ?? 90_000);
export const SHOTS_V2 = process.env.QA_SHOTS_V2 ?? '/tmp/claude-0/s/787359972862/scratchpad/quinn-v2/shots';

export const VIS = (page) => page.locator('section.step:not([hidden])');
export const slider = (page, label) => VIS(page).getByLabel(label, { exact: true });
export const num = (s) => Number(String(s).replace(/,/g, ''));
export const fmt = (n) => n.toLocaleString('en-US');
export const nextFrame = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

/** New isolated context (own IndexedDB) with error and external-request collectors. `start: true` also presses "Start with step 1". */
export function makeOpen(env, opened) {
  return async function open(opts = {}, { path: p = '/', wait = true, start = true } = {}) {
    const context = await env.browser.newContext({ viewport: { width: 1280, height: 800 }, ...opts });
    context.setDefaultTimeout(ACTION_TIMEOUT);
    const page = await context.newPage();
    const errors = collectConsoleErrors(page);
    const external = [];
    context.on('request', (r) => { const u = r.url(); if (!u.startsWith(env.server.url) && !u.startsWith('blob:') && !u.startsWith('data:')) external.push(u); });
    opened.push(context);
    await page.goto(env.server.url + p);
    if (wait) await page.waitForFunction(() => document.documentElement.dataset.engine === 'ready', null, { timeout: 30_000 });
    if (wait && start && p === '/') await startLab(page);
    return { context, page, errors, external, close: () => context.close() };
  };
}

export async function startLab(page) {
  await page.locator('#intro-start').click();
  await page.locator('#step1-heading').waitFor();
}

/** Switch the visible stage to 'free' or 'guided' through its radio group. */
export async function setMode(page, mode) {
  const name = mode === 'free' ? 'Free exploration' : 'Guided experiments';
  await VIS(page).getByRole('radio', { name }).check();
  await page.waitForFunction((m) => document.querySelector('section.step:not([hidden])').classList.contains('is-free') === (m === 'free'), mode);
}

export const nextLocked = async (page) => (await page.locator('#next-btn').getAttribute('aria-disabled')) === 'true';
export async function clickNext(page) {
  await page.waitForFunction(() => document.querySelector('#next-btn')?.getAttribute('aria-disabled') !== 'true', null, { timeout: 10_000 });
  await page.locator('#next-btn').click();
}
/** Answer a Check in the visible stage by its copy key and choice letter. */
export const answer = (page, key, letter) => VIS(page).locator(`[data-check="${key}"] button[data-letter="${letter}"]`).click();

/**
 * Walk the lesson with real interactions until stage `n` is open. Each stage is left by finishing its first experiment
 * (the unlock rule B of ux-flow 5.5), except stage 4 which uses its prediction (rule A) because E1 completes only on the answer.
 * `free: true` switches the destination stage to Free exploration.
 */
export async function reachStep(page, n, { free = false } = {}) {
  if (await page.locator('#intro-start').isVisible()) await startLab(page);
  const current = async () => Number((await page.locator('section.step:not([hidden])').first().getAttribute('id')).slice(5));
  const unlockers = {
    1: async () => { await slider(page, 'Blue (B)').fill('255'); },
    2: async () => { await page.locator('#step-2 [data-example="pink"]').click(); await page.locator('#step-2 [data-example="darkred"]').click(); },
    3: async () => { await slider(page, 'Hue (H)').fill('0'); await slider(page, 'Hue (H)').fill('150'); },
    4: async () => { await answer(page, 'step4.check.1', 'a'); },
  };
  let c = await current();
  if (c > n) { await page.locator('#stepper .step-btn').nth(n - 1).click(); c = n; }
  while (c < n) {
    if (await nextLocked(page)) {
      if (await VIS(page).evaluate((e) => e.classList.contains('is-free'))) await setMode(page, 'guided');
      await unlockers[c]();
    }
    await clickNext(page);
    c += 1;
    await page.locator(`#step-${c} h2`).waitFor({ state: 'visible' });
  }
  await VIS(page).locator('h2').first().waitFor();
  const isFree = await VIS(page).evaluate((e) => e.classList.contains('is-free'));
  if (free !== isFree) await setMode(page, free ? 'free' : 'guided');
}
export const FREE = { free: true };

// ---------------------------------------------------------------- stage 5 meter helpers
export const meter = async (page) => {
  const count = await page.locator('#step-5 .panel--meter .readout-m').innerText();
  const pct = await page.locator('#step-5 .readout-xl').innerText();
  const m = count.match(/Selected: ([\d,]+) of ([\d,]+) pixels/);
  return { count, pct, selected: m ? num(m[1]) : NaN, total: m ? num(m[2]) : NaN, pctNum: parseFloat(pct) };
};
/** Wait until the meter shows `selected` pixels (string with separators), then until the worker is idle. */
export async function expectSelected(page, selected, total) {
  const want = `Selected: ${fmt(selected)} of ${fmt(total)} pixels`;
  try { await page.waitForFunction((w) => document.querySelector('#step-5 .panel--meter .readout-m')?.textContent === w, want, { timeout: 15_000 }); } catch {
    assert.fail(`meter never showed "${want}"; it shows ${JSON.stringify(await meter(page))}`);
  }
  await page.waitForFunction(() => document.querySelector('#step-5 .panel--meter')?.getAttribute('aria-busy') === 'false');
  await nextFrame(page);
  const m = await meter(page);
  assert.equal(m.selected, selected, `settled meter: ${JSON.stringify(m)}`);
  return m;
}
/** Idle detector for the meter: the "Updating" flag only appears after 150 ms, so also require 250 ms without any text change. */
export const quiesce = (page) => page.evaluate(() => new Promise((resolve) => {
  const el = document.querySelector('#step-5 .panel--meter .readout-m'); let timer;
  const done = () => { mo.disconnect(); resolve(); };
  const arm = () => { clearTimeout(timer); timer = setTimeout(() => (document.querySelector('#step-5 .panel--meter').getAttribute('aria-busy') === 'false' ? done() : arm()), 250); };
  const mo = new MutationObserver(arm); mo.observe(el, { childList: true, characterData: true, subtree: true }); arm();
}));
export async function totalOf(page) {
  await page.waitForFunction(() => /Selected: [\d,]+ of [\d,]+ pixels/.test(document.querySelector('#step-5 .panel--meter .readout-m')?.textContent || ''), null, { timeout: 15_000 });
  return (await meter(page)).total;
}
export async function pickSample(page, file) { await page.locator(`#step-5 button[data-sample="${file}"]`).click(); await page.locator('#step-5 .work-area').waitFor({ state: 'visible' }); }
export async function upload(page, buffer, name = 'fixture.png', mimeType = 'image/png') { await page.setInputFiles('#s5-file', { name, mimeType, buffer }); }
export async function setRule(page, lower, upper) {
  const names = ['hue', 'saturation', 'value'];
  for (let i = 0; i < 3; i++) { await slider(page, `Min ${names[i]}`).fill(String(lower[i])); await slider(page, `Max ${names[i]}`).fill(String(upper[i])); }
}

// ---------------------------------------------------------------- storage and worker probes
export const dbInfo = (page) => page.evaluate(async () => {
  const names = (await indexedDB.databases()).map((d) => d.name);
  if (!names.includes('pixels-to-vision')) return { exists: false, count: 0 };
  const db = await new Promise((res, rej) => { const r = indexedDB.open('pixels-to-vision'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const count = await new Promise((res) => { const q = db.transaction('experiments').objectStore('experiments').count(); q.onsuccess = () => res(q.result); });
  db.close();
  return { exists: true, count };
});
/** Count every storage WRITE (put/add/delete/clear, deleteDatabase). Reads (open, getAll, count) are not counted. Install before page scripts run. */
export const WRITE_COUNTER = () => {
  window.__idbWrites = [];
  for (const [C, ms] of [[IDBObjectStore, ['put', 'add', 'delete', 'clear']], [IDBFactory, ['deleteDatabase']]]) {
    for (const m of ms) { const o = C.prototype[m]; C.prototype[m] = function (...a) { window.__idbWrites.push(`${C.name}.${m}`); return o.apply(this, a); }; }
  }
};
export const writes = (page) => page.evaluate(() => window.__idbWrites);
export const workerOf = (page) => page.workers().find((w) => /cv-worker/.test(w.url()));
/** Reuse the worker's own `stats` message (worker-protocol.md): call its onmessage and capture the reply. */
export const heapBytes = (page) => workerOf(page).evaluate(() => new Promise((res) => {
  const orig = self.postMessage; const id = 2147483000;
  self.postMessage = function (m, ...rest) { if (m && m.type === 'result' && m.jobId === id) { self.postMessage = orig; res(m.heapBytes); return; } return orig.call(self, m, ...rest); };
  self.onmessage({ data: { type: 'stats', jobId: id } });
}));

// ---------------------------------------------------------------- generic probes
export const overflow = (page) => page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, iw: innerWidth, bodySw: document.body.scrollWidth }));
export async function wide(page, label, out) { const o = await overflow(page); if (o.sw > o.iw || o.bodySw > o.iw) out.push(`${label}: scrollWidth ${o.sw}/${o.bodySw} > innerWidth ${o.iw}`); }
/** Which elements stick out past the right edge (diagnostic for the failure message). */
export const culprits = (page) => page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && e.getClientRects().length && !e.closest('.sr-only')).slice(0, 4).map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]}`));
export const stateText = (page, n, i) => page.locator(`#step-${n} .exp-list > li`).nth(i).innerText();
/** Open experiment i (1-based n) by its head button, the way a student does. */
export const openExp = async (page, n, i) => { await page.locator(`#step-${n} .exp-list > li`).nth(i).locator('button.exp-head').click(); };
/** Press "Load starting values" of experiment i (it must be the expanded one). */
export const loadStart = (page, n, i) => page.locator(`#step-${n} .exp-list > li`).nth(i).locator('button.exp-load').click();
export const resetExp = (page) => VIS(page).getByRole('button', { name: 'Reset this experiment', exact: true }).click();
export const isDone = async (page, n, i) => (await page.locator(`#step-${n} .exp-list > li`).nth(i).getAttribute('data-state')) === 'done';
export const sliderState = (page, label) => slider(page, label).evaluate((e) => ({ value: e.value, disabled: e.disabled }));
export const swatchColor = (page, sel) => page.locator(sel).evaluate((e) => getComputedStyle(e).backgroundColor);
