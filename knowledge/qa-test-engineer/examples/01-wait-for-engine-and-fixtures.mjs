// QA example 01: wait for the OpenCV worker to be ready, then check reference HSV fixtures.
// Patterns: browser-testing-playwright skill; Playwright docs "Evaluating JavaScript" (page.evaluate).
// Run via knowledge/tools/run-examples.mjs (it sets EXAMPLES_BASE_URL and serves /vendor/opencv-4.13.0.js).
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.EXAMPLES_BASE_URL;
if (!BASE) { console.log('FAIL EXAMPLES_BASE_URL is not set (run through run-examples.mjs)'); process.exit(1); }

let failures = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail !== '' ? ` (${detail})` : ''}`); if (!ok) failures++; };

// Fixture table: input RGB → expected OpenCV 8-bit HSV, with a per-entry tolerance (docs/01 §1.4, verified in opencv example 01).
const FIXTURES = [
  { name: 'red', rgb: [255, 0, 0], hsv: [0, 255, 255], tol: 0 },
  { name: 'green', rgb: [0, 255, 0], hsv: [60, 255, 255], tol: 0 },
  { name: 'blue', rgb: [0, 0, 255], hsv: [120, 255, 255], tol: 0 },
  { name: 'orange', rgb: [255, 128, 0], hsv: [15, 255, 255], tol: 1 },
  { name: 'pink', rgb: [255, 128, 128], hsv: [0, 127, 255], tol: 1 },
  { name: 'gray', rgb: [128, 128, 128], hsv: [0, 0, 128], tol: 0 },
];

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${BASE}/qa-test-engineer/examples/blank.html`);

  // 1. Start the worker in the page and expose readiness as a page flag.
  await page.evaluate(() => {
    window.__engine = { state: 'loading' };
    const w = new Worker('/opencv-js-expert/examples/01-pixel-bgr-hsv/worker.js');
    const t0 = performance.now();
    w.addEventListener('message', (e) => {
      if (e.data.type === 'ready') window.__engine = { state: 'ready', ms: Math.round(performance.now() - t0) };
      if (e.data.type === 'init-error') window.__engine = { state: 'error', message: e.data.message };
    });
    window.__worker = w;
  });
  // 2. Wait on the app's own readiness signal — never a fixed sleep. Generous timeout: an 11 MB file on a slow network.
  await page.waitForFunction(() => window.__engine.state !== 'loading', null, { timeout: 30_000 });
  const engine = await page.evaluate(() => window.__engine);
  check('engine reaches ready (not init-error)', engine.state === 'ready', engine.ms !== undefined ? `${engine.ms} ms` : engine.message);

  // 3. Run every fixture through the worker and compare in Node.
  const results = await page.evaluate((fixtures) => Promise.all(fixtures.map((f, i) => new Promise((resolve) => {
    const jobId = 1000 + i;
    const onMsg = (e) => { if (e.data.jobId === jobId) { window.__worker.removeEventListener('message', onMsg); resolve(e.data); } };
    window.__worker.addEventListener('message', onMsg);
    window.__worker.postMessage({ jobId, r: f.rgb[0], g: f.rgb[1], b: f.rgb[2] });
  }))), FIXTURES);
  FIXTURES.forEach((f, i) => {
    const got = results[i].hsv;
    const ok = got.every((v, k) => Math.abs(v - f.hsv[k]) <= f.tol);
    check(`fixture ${f.name}: RGB ${f.rgb} → HSV ${f.hsv}`, ok, `got ${got}`);
  });
  check('no uncaught page errors', errors.length === 0, errors.join(' | '));
} finally {
  await browser.close();
}
process.exit(failures ? 1 : 0);
