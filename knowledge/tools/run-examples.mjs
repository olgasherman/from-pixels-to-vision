#!/usr/bin/env node
// Runs every *tested* knowledge example and writes knowledge/test-results.md.
//
// Usage (from the repo root):
//   OPENCV_JS=/path/to/opencv-4.13.0.js node knowledge/tools/run-examples.mjs
//
// OPENCV_JS defaults to site/vendor/opencv-4.13.0.js (vendored in the Foundations phase).
// The file must be the official 4.13.0 build (SHA-256 63366510…8aa0, see docs/01 §1.1).
//
// Browser examples are pages that set window.__example = { done, pass, checks:[{name, pass, detail}] }.
// Node / Python / shell examples pass when they exit with code 0.
// Playwright and Chromium must already be installed (they are in the project's cloud dev environment).

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const KNOWLEDGE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = path.resolve(KNOWLEDGE, '..');
const OPENCV_JS = process.env.OPENCV_JS || path.join(REPO, 'site/vendor/opencv-4.13.0.js');
const OPENCV_SHA256 = '63366510248adf3a7eddf3e793dd825404efb7df3749f4d6f8557c7fa4ca8aa0';

// Manifest of runnable examples. Anything not listed here is documentation and is labelled UNTESTED in its file.
const EXAMPLES = [
  { agent: 'opencv-js-expert', kind: 'browser', path: 'opencv-js-expert/examples/01-pixel-bgr-hsv/index.html' },
  { agent: 'opencv-js-expert', kind: 'browser', path: 'opencv-js-expert/examples/02-threshold-mask-coverage/index.html' },
  { agent: 'opencv-js-expert', kind: 'browser', path: 'opencv-js-expert/examples/03-mat-cleanup-heap/index.html' },
  { agent: 'webassembly-expert', kind: 'node', path: 'webassembly-expert/examples/01-wasm-module-basics.mjs' },
  { agent: 'webassembly-expert', kind: 'browser', path: 'webassembly-expert/examples/02-load-opencv-once/index.html' },
  { agent: 'webassembly-expert', kind: 'browser', path: 'webassembly-expert/examples/03-wasm-mime-and-transfer/index.html' },
  { agent: 'indexeddb-expert', kind: 'browser', path: 'indexeddb-expert/examples/01-save-list-restore/index.html' },
  { agent: 'indexeddb-expert', kind: 'browser', path: 'indexeddb-expert/examples/02-blocked-upgrade/index.html' },
  { agent: 'indexeddb-expert', kind: 'browser', path: 'indexeddb-expert/examples/03-reset-and-quota/index.html' },
  { agent: 'frontend-engineer', kind: 'browser', path: 'frontend-engineer/examples/01-downscale-and-paint/index.html' },
  { agent: 'frontend-engineer', kind: 'node', path: 'frontend-engineer/examples/02-latest-wins-throttle.mjs' },
  { agent: 'frontend-engineer', kind: 'browser', path: 'frontend-engineer/examples/03-accessible-slider/index.html' },
  { agent: 'qa-test-engineer', kind: 'node', path: 'qa-test-engineer/examples/01-wait-for-engine-and-fixtures.mjs', needsServer: true },
  { agent: 'qa-test-engineer', kind: 'node', path: 'qa-test-engineer/examples/02-synthetic-png-fixture.mjs', needsServer: true },
  { agent: 'qa-test-engineer', kind: 'node', path: 'qa-test-engineer/examples/03-keyboard-walkthrough.mjs', needsServer: true },
  { agent: 'netlify-deployment-engineer', kind: 'python', path: 'netlify-deployment-engineer/examples/01-check-netlify-toml.py' },
  { agent: 'netlify-deployment-engineer', kind: 'shell', path: 'netlify-deployment-engineer/examples/02-verify-vendor-checksum.sh', args: () => [OPENCV_JS] },
  { agent: 'netlify-deployment-engineer', kind: 'shell', path: 'netlify-deployment-engineer/examples/03-check-headers.sh', needsServer: true, args: (base) => [base] },
  { agent: 'ui-designer-apple-liquid-glass', kind: 'browser', path: 'ui-designer-apple-liquid-glass/examples/01-glass-control-layer/index.html' },
  { agent: 'ui-designer-apple-liquid-glass', kind: 'python', path: 'ui-designer-apple-liquid-glass/examples/02-contrast-check.py' },
  { agent: 'ux-designer-apple-hig', kind: 'node', path: 'ux-designer-apple-hig/examples/03-step-unlock-model.mjs' },
  { agent: 'meta-agent', kind: 'shell', path: 'meta-agent/examples/01-validate-team-and-cli-limits.sh' },
  { agent: 'meta-agent', kind: 'shell', path: 'meta-agent/examples/02-validator-catches-broken-reference.sh' },
];

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml', '.md': 'text/markdown; charset=utf-8',
};

function startServer() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    let file;
    const headers = {};
    if (url.pathname === '/vendor/opencv-4.13.0.js') {
      file = OPENCV_JS;
      headers['Cache-Control'] = 'public, max-age=31536000, immutable'; // emulates the proposed netlify.toml
    } else {
      file = path.join(KNOWLEDGE, decodeURIComponent(url.pathname));
      if (!file.startsWith(KNOWLEDGE)) { res.writeHead(403).end(); return; }
      headers['Cache-Control'] = 'public, max-age=0, must-revalidate';
    }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { res.writeHead(404, { 'Content-Type': 'text/html' }).end('<h1>404</h1>'); return; }
    let type = MIME[path.extname(file)] || 'application/octet-stream';
    if (url.pathname.includes('/wrong-mime/')) type = 'application/octet-stream'; // for the MIME failure example
    res.writeHead(200, { 'Content-Type': type, ...headers });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

async function runBrowser(browser, base, ex) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const consoleErrors = [];
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  try {
    await page.goto(`${base}/${ex.path}`);
    await page.waitForFunction(() => window.__example && window.__example.done, null, { timeout: 90_000 });
    const result = await page.evaluate(() => window.__example);
    if (consoleErrors.length) result.checks.push({ name: 'no uncaught page errors', pass: false, detail: consoleErrors.join(' | ') });
    result.pass = result.checks.every((c) => c.pass);
    return result;
  } catch (e) {
    return { pass: false, checks: [{ name: 'page finished', pass: false, detail: String(e).split('\n')[0] }] };
  } finally {
    await context.close();
  }
}

// Async on purpose: this process also serves the pages, so a synchronous spawn would block the server
// and every child that opens a page (the QA and header examples) would time out.
function runProcess(cmd, args, env) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd: REPO, env: { ...process.env, ...env } });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    const timer = setTimeout(() => child.kill('SIGKILL'), 180_000);
    child.on('close', (status) => {
      clearTimeout(timer);
      const lines = out.trim().split('\n').filter(Boolean);
      const checks = lines.filter((l) => /^(PASS|FAIL)\b/.test(l)).map((l) => ({ name: l.replace(/^(PASS|FAIL)\s*/, ''), pass: l.startsWith('PASS') }));
      if (!checks.length || status !== 0 && checks.every((c) => c.pass)) checks.push({ name: 'exit code 0', pass: status === 0, detail: lines.slice(-3).join(' / ') });
      resolve({ pass: status === 0 && checks.every((c) => c.pass), checks });
    });
  });
}

const main = async () => {
  if (!fs.existsSync(OPENCV_JS)) { console.error(`OpenCV.js not found at ${OPENCV_JS}. Set OPENCV_JS.`); process.exit(2); }
  const actualSha = sha256(OPENCV_JS);
  if (actualSha !== OPENCV_SHA256) { console.error(`Unexpected OpenCV.js SHA-256 ${actualSha}`); process.exit(2); }

  const server = await startServer();
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const results = [];
  const only = process.env.ONLY; // optional substring filter, e.g. ONLY=opencv-js-expert
  for (const ex of EXAMPLES.filter((e) => !only || e.path.includes(only))) {
    let r;
    const file = path.join(KNOWLEDGE, ex.path);
    const env = { EXAMPLES_BASE_URL: base, OPENCV_JS };
    const extra = ex.args ? ex.args(base) : [];
    if (ex.kind === 'browser') r = await runBrowser(browser, base, ex);
    else if (ex.kind === 'node') r = await runProcess(process.execPath, [file, ...extra], env);
    else if (ex.kind === 'python') r = await runProcess('python3', ['-I', file, ...extra], env);
    else r = await runProcess('bash', [file, ...extra], env);
    results.push({ ...ex, ...r });
    console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${ex.path}`);
    for (const c of r.checks) if (!c.pass) console.log(`        ✗ ${c.name} ${c.detail ? '— ' + c.detail : ''}`);
  }
  const version = browser.version();
  await browser.close();
  server.close();

  const passed = results.filter((r) => r.pass).length;
  const lines = [
    '# Knowledge example test results',
    '',
    `Generated by \`knowledge/tools/run-examples.mjs\` on ${new Date().toISOString().slice(0, 10)}.`,
    `Environment: headless Chromium ${version}, Node ${process.version}, Python ${spawnSync('python3', ['--version'], { encoding: 'utf8' }).stdout.trim().split(' ')[1]}, official OpenCV.js 4.13.0 (SHA-256 verified).`,
    '',
    `**${passed} of ${results.length} runnable examples passed.** Examples not listed here are documentation-only and are marked UNTESTED in their own files.`,
    '',
    '| Agent | Example | Result | Checks |',
    '|---|---|---|---|',
    ...results.map((r) => `| \`${r.agent}\` | [${path.basename(path.dirname(r.path)) === 'examples' ? path.basename(r.path) : path.basename(path.dirname(r.path))}](${r.path}) | ${r.pass ? '✅ pass' : '❌ fail'} | ${r.checks.map((c) => `${c.pass ? '✓' : '✗'} ${c.name}${c.detail ? ` _(${String(c.detail).slice(0, 120)})_` : ''}`).join('<br>').replace(/\|/g, '\\|')} |`),
    '',
  ];
  fs.writeFileSync(path.join(KNOWLEDGE, 'test-results.md'), lines.join('\n'));
  console.log(`\n${passed}/${results.length} passed. Wrote knowledge/test-results.md`);
  process.exit(passed === results.length ? 0 : 1);
};

main();
