// Unit tests for tests/serve.mjs itself (no browser). Always runnable.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startServer, parseHeadersToml, headersFor } from './serve.mjs';

const TOML = `
[build]
  publish = "site"   # comment
[[headers]]
  for = "/vendor/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"
[[headers]]
  for = "/js/*"
  [headers.values]
    Cache-Control = "public, max-age=0, must-revalidate"
`;
test('S1 TOML-subset parser reads [[headers]] blocks and ignores other tables', () => {
  const rules = parseHeadersToml(TOML);
  assert.equal(rules.length, 2);
  assert.deepEqual(rules[0], { for: '/vendor/*', values: { 'Cache-Control': 'public, max-age=31536000, immutable' } });
});
test('S2 splat matching: /vendor/* matches files below it, not /js/*', () => {
  const rules = parseHeadersToml(TOML);
  assert.match(headersFor(rules, '/vendor/opencv-4.13.0.js')['Cache-Control'], /immutable/);
  assert.match(headersFor(rules, '/js/worker/cv-worker.js')['Cache-Control'], /must-revalidate/);
  assert.deepEqual(headersFor(rules, '/index.html'), {});
});
test('S3 server: MIME types, headers, 404 (never an HTML fallback), traversal blocked', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-serve-'));
  fs.mkdirSync(path.join(dir, 'site/js'), { recursive: true }); fs.mkdirSync(path.join(dir, 'site/vendor'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'site/index.html'), '<h1>hi</h1>'); fs.writeFileSync(path.join(dir, 'site/js/a.js'), '1');
  fs.writeFileSync(path.join(dir, 'site/vendor/x.wasm'), '\0asm'); fs.writeFileSync(path.join(dir, 'netlify.toml'), TOML);
  const s = await startServer(0, { root: path.join(dir, 'site'), tomlPath: path.join(dir, 'netlify.toml'), opencv: '/nonexistent' });
  try {
    let r = await fetch(`${s.url}/`); assert.equal(r.status, 200); assert.match(r.headers.get('content-type'), /text\/html/);
    r = await fetch(`${s.url}/js/a.js`); assert.match(r.headers.get('content-type'), /^text\/javascript/); assert.match(r.headers.get('cache-control'), /must-revalidate/);
    r = await fetch(`${s.url}/vendor/x.wasm`); assert.equal(r.headers.get('content-type'), 'application/wasm'); assert.match(r.headers.get('cache-control'), /immutable/);
    r = await fetch(`${s.url}/js/missing.js`); assert.equal(r.status, 404); assert.doesNotMatch(r.headers.get('content-type'), /html/);
    r = await fetch(`${s.url}/vendor/opencv-4.13.0.js`); assert.equal(r.status, 404, 'no fallback file => 404');
    r = await fetch(`${s.url}/%2e%2e/netlify.toml`); assert.notEqual(r.status, 200);
  } finally { await s.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});
test('S4 OPENCV_JS fallback is served at /vendor/opencv-4.13.0.js when site/vendor lacks it', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-serve-')); fs.mkdirSync(path.join(dir, 'site'));
  fs.writeFileSync(path.join(dir, 'fake.js'), '/*fake*/');
  const s = await startServer(0, { root: path.join(dir, 'site'), tomlPath: '/nonexistent', opencv: path.join(dir, 'fake.js') });
  try { const r = await fetch(`${s.url}/vendor/opencv-4.13.0.js`); assert.equal(r.status, 200); assert.equal(await r.text(), '/*fake*/'); }
  finally { await s.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});
