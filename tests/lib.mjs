// Shared test helpers (dev-only). Playwright comes preinstalled: never run `playwright install`.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT, startServer } from './serve.mjs';
export { REPO_ROOT, startServer };
const { chromium } = createRequire(import.meta.url)('playwright');

export const SITE = path.join(REPO_ROOT, 'site');
export const exists = (rel) => fs.existsSync(path.join(REPO_ROOT, rel));
/** Returns a skip reason string if any repo-relative file is missing, else false (usable as node:test `skip`). */
export function skipIfMissing(...rels) {
  const missing = rels.filter((r) => !exists(r));
  return missing.length ? `SKIP: missing ${missing.join(', ')} (not written/integrated yet)` : false;
}
/** OpenCV must be reachable via site/vendor or the OPENCV_JS / scratchpad fallback in serve.mjs. */
export function skipIfNoOpenCV() {
  if (exists('site/vendor/opencv-4.13.0.js')) return false;
  const fb = process.env.OPENCV_JS ?? '/tmp/claude-0/s/787359972862/scratchpad/vendor/opencv-4.13.0.js';
  return fs.existsSync(fb) ? false : 'SKIP: OpenCV.js not found (site/vendor/opencv-4.13.0.js or OPENCV_JS)';
}

/** Start server + browser + page that records console errors and page errors. */
export async function setup({ viewport } = {}) {
  const server = await startServer(0);
  const browser = await chromium.launch();
  const context = await browser.newContext(viewport ? { viewport } : {});
  const page = await context.newPage();
  const consoleErrors = collectConsoleErrors(page);
  return { server, browser, context, page, consoleErrors, async teardown() { await browser.close(); await server.close(); } };
}

/** Array that fills with console.error text, uncaught page errors and failed (4xx/5xx) same-origin responses. */
export function collectConsoleErrors(page) {
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()}: ${r.url()}`); });
  return errors;
}

/** Open the app and wait for the engine signal <html data-engine="ready"> (Leo sets it). Fails fast on "error". */
export async function openApp(page, baseUrl, pathname = '/', { timeout = 30_000 } = {}) {
  await page.goto(baseUrl + pathname);
  await page.waitForFunction(() => ['ready', 'error'].includes(document.documentElement.dataset.engine), null, { timeout });
  const state = await page.evaluate(() => document.documentElement.dataset.engine);
  if (state !== 'ready') throw new Error(`engine state is "${state}", expected "ready"`);
}

/** Open the blank same-origin harness page (module tests import site modules from it). */
export async function openHarness(page, baseUrl) { await page.goto(`${baseUrl}/__qa/blank.html`); }
