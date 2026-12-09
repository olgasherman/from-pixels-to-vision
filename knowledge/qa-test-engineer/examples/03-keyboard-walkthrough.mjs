// QA example 03: keyboard-only walkthrough of an accessible slider (frontend example 03).
// Checks Tab focus, arrow/Home/End keys, aria-valuetext, a visible focus indicator and the
// accessibility tree. Playwright docs: page.keyboard, locator.focus; WAI-ARIA APG slider pattern.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.EXAMPLES_BASE_URL;
if (!BASE) { console.log('FAIL EXAMPLES_BASE_URL is not set (run through run-examples.mjs)'); process.exit(1); }

let failures = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail !== '' ? ` (${detail})` : ''}`); if (!ok) failures++; };

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(`${BASE}/frontend-engineer/examples/03-accessible-slider/index.html`);
  await page.waitForFunction(() => window.__example?.done);   // let the page's own checks finish (they reset hue to 0)

  await page.keyboard.press('Tab');
  const focused = await page.evaluate(() => document.activeElement?.id);
  check('first Tab focuses the hue slider', focused === 'hue', focused);

  const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  check('focused slider shows a visible focus indicator', outline !== 'none', `outline-style: ${outline}`);

  const read = () => page.evaluate(() => ({ value: document.getElementById('hue').value, text: document.getElementById('hue').getAttribute('aria-valuetext'), out: document.getElementById('hue-out').textContent }));
  await page.keyboard.press('ArrowRight');
  let s = await read();
  check('ArrowRight raises hue by 1 and updates aria-valuetext', s.value === '1' && s.text === 'Hue 1, 2 degrees', `${s.value} / ${s.text}`);
  await page.keyboard.press('End');
  s = await read();
  check('End jumps to the maximum (179)', s.value === '179' && s.out === '179 (358°)', `${s.value} / ${s.out}`);
  await page.keyboard.press('Home');
  s = await read();
  check('Home jumps to the minimum (0)', s.value === '0', s.value);
  for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowUp');
  s = await read();
  check('ArrowUp ×10 reaches 10 (keyboard parity with dragging)', s.value === '10' && s.text === 'Hue 10, 20 degrees', s.text);

  await page.keyboard.press('Tab');
  check('next Tab moves to the exact-value field', await page.evaluate(() => document.activeElement?.id) === 'hue-num');
  await page.keyboard.press('Control+A');
  await page.keyboard.type('90');
  await page.keyboard.press('Tab');     // 'change' fires on blur
  s = await read();
  check('typing an exact value updates the slider', s.value === '90' && s.text === 'Hue 90, 180 degrees', s.text);

  const snapshot = await page.locator('body').ariaSnapshot();
  check('accessibility tree exposes the slider with its name', /slider "Hue"/.test(snapshot), snapshot.split('\n').find((l) => l.includes('slider')) || 'no slider');
} finally {
  await browser.close();
}
process.exit(failures ? 1 : 0);
