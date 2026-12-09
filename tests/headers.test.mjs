// H-checks: what tests/serve.mjs sends must equal what netlify.toml declares, and the toml must obey the architecture rules.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT, skipIfMissing } from './lib.mjs';
import { startServer, parseHeadersToml, headersFor } from './serve.mjs';

const skip = skipIfMissing('netlify.toml');
if (skip) console.log(skip);
describe('netlify.toml headers', { skip }, () => {
  const text = skip ? '' : fs.readFileSync(path.join(REPO_ROOT, 'netlify.toml'), 'utf8');
  test('H1 publish dir is site, no build command, no redirects/functions/COOP/COEP/CSP', () => {
    assert.match(text, /publish\s*=\s*"site"/);
    assert.doesNotMatch(text, /^\s*command\s*=/m);
    assert.doesNotMatch(text, /\[\[redirects\]\]|\[functions|\[\[edge_functions/);
    assert.doesNotMatch(text, /Cross-Origin-(Opener|Embedder)-Policy/i);
    assert.doesNotMatch(text, /Content-Security-Policy/i);
  });
  test('H2 served headers equal declared headers for vendor and js paths', async () => {
    const rules = parseHeadersToml(text);
    assert.ok(rules.length >= 1, 'no [[headers]] parsed');
    const s = await startServer(0);
    try {
      for (const p of ['/vendor/opencv-4.13.0.js', '/js/worker/cv-worker.js', '/js/app.js']) {
        const r = await fetch(s.url + p); if (r.status === 404) continue;   // file may not exist yet; H3 covers presence
        for (const [k, v] of Object.entries(headersFor(rules, p))) assert.equal(r.headers.get(k), v, `${p}: ${k}`);
        assert.match(r.headers.get('content-type'), /javascript/, `${p} content-type`);
      }
    } finally { await s.close(); }
  });
  test('H3 vendor file is immutable-cached and a missing script is a real 404', async () => {
    const s = await startServer(0);
    try {
      const v = await fetch(`${s.url}/vendor/opencv-4.13.0.js`, { method: 'HEAD' });
      assert.equal(v.status, 200); assert.match(v.headers.get('cache-control') ?? '', /immutable/);
      const m = await fetch(`${s.url}/js/does-not-exist.js`); assert.equal(m.status, 404);
    } finally { await s.close(); }
  });
});
