// Dev-only zero-dependency static server for site/. Never deployed.
//   CLI:    node tests/serve.mjs [port]            (default 4173)
//   Module: const { url, close } = await startServer(port = 0, opts)
//
// Headers: the [[headers]] blocks of the repo's netlify.toml are applied through a tiny TOML-SUBSET
// parser (only `[[headers]]`, `for = "..."`, `[headers.values]`, `Key = "value"`, `#` comments).
// If netlify.toml does not exist yet, NO custom headers are sent (never a silent mirror).
// Netlify `for` patterns: exact path, or `*` as a splat (e.g. /vendor/*).
//
// OpenCV fallback: if site/vendor/opencv-4.13.0.js is missing, serve the file named by the env var
// OPENCV_JS (default: the session scratchpad copy, if it exists) at /vendor/opencv-4.13.0.js.
// Test-only extra: /__qa/* serves tests/harness/* (blank same-origin pages for module tests).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(HERE, '..');
const DEFAULT_OPENCV_FALLBACK = '/tmp/claude-0/s/787359972862/scratchpad/vendor/opencv-4.13.0.js';
const OPENCV_URL_PATH = '/vendor/opencv-4.13.0.js';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.wasm': 'application/wasm',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json',
};

/** Tiny TOML-subset parser: returns [{ for: '/vendor/*', values: { 'Cache-Control': '...' } }, ...]. */
export function parseHeadersToml(text) {
  const rules = [];
  let current = null; let inValues = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/(^|\s)#.*$/, '').trim();
    if (!line) continue;
    if (line === '[[headers]]') { current = { for: '', values: {} }; rules.push(current); inValues = false; continue; }
    if (line === '[headers.values]') { inValues = true; continue; }
    if (line.startsWith('[')) { current = null; inValues = false; continue; }   // any other table ends the block
    const m = line.match(/^("?)([^=]+?)\1\s*=\s*"((?:[^"\\]|\\.)*)"\s*$/);
    if (!m || !current) continue;
    if (inValues) current.values[m[2].trim()] = m[3]; else if (m[2].trim() === 'for') current.for = m[3];
  }
  return rules.filter((r) => r.for);
}

export function patternToRegExp(pattern) {
  const esc = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${esc}$`);
}

/** All matching rules apply in file order (later wins for the same header name). */
export function headersFor(rules, urlPath) {
  const out = {};
  for (const r of rules) if (patternToRegExp(r.for).test(urlPath)) Object.assign(out, r.values);
  return out;
}

export async function startServer(port = 0, opts = {}) {
  const root = path.resolve(opts.root ?? path.join(REPO_ROOT, 'site'));
  const tomlPath = opts.tomlPath ?? path.join(REPO_ROOT, 'netlify.toml');
  const rules = fs.existsSync(tomlPath) ? parseHeadersToml(fs.readFileSync(tomlPath, 'utf8')) : [];
  const harness = path.join(HERE, 'harness');
  const opencvFallback = opts.opencv ?? process.env.OPENCV_JS ?? DEFAULT_OPENCV_FALLBACK;

  const server = http.createServer((req, res) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end('Bad request'); return; }
    let file;
    if (pathname.startsWith('/__qa/')) file = path.join(harness, pathname.slice(6));
    else file = path.join(root, pathname);
    const base = pathname.startsWith('/__qa/') ? harness : root;
    if (file !== base && !file.startsWith(base + path.sep)) { res.writeHead(403).end('Forbidden'); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file) && pathname === OPENCV_URL_PATH && fs.existsSync(opencvFallback)) file = opencvFallback;
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');   // never an HTML fallback
      return;
    }
    const headers = { 'Content-Type': MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream', ...headersFor(rules, pathname) };
    res.writeHead(200, headers);
    if (req.method === 'HEAD') res.end(); else fs.createReadStream(file).pipe(res);
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
  const url = `http://127.0.0.1:${server.address().port}`;
  return { url, rules, close: () => new Promise((resolve) => { server.closeAllConnections?.(); server.close(() => resolve()); }) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { url, rules } = await startServer(Number(process.argv[2] ?? 4173));
  console.log(`Serving site/ at ${url} (${rules.length} header rule(s) from netlify.toml)`);
}
