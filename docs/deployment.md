# Deployment: From Pixels to Vision

Owner: `netlify-deployment-engineer` (Dex). Research: `docs/04-netlify-deployment.md`.
Labels: ✅ verified (docs) · 🔎 verified (run) · 🧮 derived · ⚠️ assumption.

Status: `netlify.toml` and `site/vendor/opencv-4.13.0.js` are in the repository. **No deploy has been made.** Live header checks are pending the user's first deploy.

## 1. What is deployed

- Publish folder: `site/`. There is no build step and no command.
- `netlify.toml` at the repo root sets `publish = "site"` and the headers. Netlify reads it at deploy time.
- The vendored file `site/vendor/opencv-4.13.0.js` is committed unchanged.
  - Size: 10,964,323 bytes. SHA-256: `63366510248adf3a7eddf3e793dd825404efb7df3749f4d6f8557c7fa4ca8aa0`. 🔎 (checksum script, 5/5 pass)
  - Re-check before any commit: `bash knowledge/netlify-deployment-engineer/examples/02-verify-vendor-checksum.sh site/vendor/opencv-4.13.0.js`
- There is no `.wasm` file. The Wasm is embedded as base64 in the JS file. 🔎

## 2. How to deploy (recommended: Git continuous deployment)

Deploys run from `main` through Netlify's Git integration. ✅ (`docs/04 §4.1`)

One-time setup in the Netlify UI (needs the user's approval, since it is an account action):

| Setting | Value |
|---|---|
| Branch to deploy | `main` |
| Base directory | (empty) |
| Build command | (empty) |
| Publish directory | `site` |
| Functions directory | (empty) |

`netlify.toml` overrides the UI values, so the UI and the file must agree. ✅ (`docs/04 §4.2`)

After that, each push to `main` deploys. Pull requests get Deploy Previews. ✅ (`docs/04 §4.1`)

Do not run a manual `--prod` deploy on a Git-linked site. The next push overwrites it. ✅ (`docs/04 §Deploy`)

### Alternative: CLI (only with the user's approval)

```bash
npm install -g netlify-cli        # or: npx netlify-cli ...
netlify login
netlify deploy --dir=site                 # draft deploy, returns a preview URL
netlify deploy --dir=site --prod          # production; only with the user's approval
```

- ✅ `netlify deploy` does not run a build command. (`docs/04 §4.1`)
- If the site is linked with the CLI, add `.netlify/` to `.gitignore`. Never commit `.netlify/`. ✅ (`docs/04 §4.7 item 6`)
- ⚠️ No `.gitignore` exists yet. The main session should add `.netlify/`.

## 3. Local preview

```bash
python3 -m http.server -d site 8080       # open http://localhost:8080/
```

- This serves the files only. It does **not** apply `netlify.toml` headers, so the cache and MIME checks in §5 cannot be run this way.
- To test the headers locally, use `npx netlify dev` (requires the Netlify CLI and a login). ⚠️ Assumption: `netlify dev` applies `[[headers]]`. Verify it with `03-check-headers.sh http://localhost:8888`.

## 4. Configuration summary (`netlify.toml`)

| Path | Header | Value |
|---|---|---|
| `/*` | `X-Content-Type-Options` | `nosniff` |
| `/*` | `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `/*` | `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |
| `/*.js`, `/*.mjs` | `Content-Type` | `text/javascript; charset=utf-8` |
| `/*.wasm` | `Content-Type` | `application/wasm` (defensive; no `.wasm` is deployed) |
| `/`, `/*.html` | `Cache-Control` | `public, max-age=0, must-revalidate` |
| `/vendor/*` | `Cache-Control` | `public, max-age=31536000, immutable` |
| `/js/*`, `/css/*` | `Cache-Control` | `public, max-age=0, must-revalidate` |
| `/samples/*` | `Cache-Control` | `public, max-age=86400` |

Deliberately absent: redirects or an SPA fallback, functions, password or basic auth, COOP/COEP, and a CSP. Reasons are in §7.

## 5. Post-deploy checks

### 5.1 Scripted (against the live URL)

```bash
bash knowledge/netlify-deployment-engineer/examples/03-check-headers.sh https://<site>.netlify.app
```

The script checks:
- `/vendor/opencv-4.13.0.js`: status 200, JavaScript `content-type`, `immutable` cache header.
- A worker-style script: `must-revalidate`, JavaScript `content-type`.
- A missing `/vendor/opencv-4.12.0.js`: 404, not an HTML fallback.
- On `https://` only: `content-encoding` is present (compression in transit).

### 5.2 DevTools (Network panel)

1. Tick **Disable cache**, then reload. This simulates a first visit.
2. For `opencv-4.13.0.js` and `js/worker/cv-worker.js`, record:
   - status 200;
   - `content-type` is JavaScript;
   - `content-encoding` is `br` or `gzip` (⚠️ not yet seen);
   - `cache-control` as in §4;
   - the transfer size column (⚠️ expected about 3–3.5 MB, the gzipped size, not 10.5 MB).
3. Untick **Disable cache** and reload. `opencv-4.13.0.js` should come from the memory or disk cache, with no network transfer. 🧮 (`docs/04 §4.7 item 4`)
4. The engine must reach `ready` on the live URL. Check the UI state and the worker console for `init-error`. A `SyntaxError: Unexpected token '<'` means HTML came back at a JS URL. (`docs/05 §5.2`)
5. Hand the live URL to `qa-test-engineer` for the smoke test.

Record every result with browser version and the exact values. Use the evidence labels.

## 6. Open assumptions (⚠️) to confirm on the first deploy

| # | Assumption | How to verify |
|---|---|---|
| A1 | Netlify accepts an ~11 MB single file | Deploy succeeds; no size error in the deploy log |
| A2 | Netlify compresses `.js` in transit (`br`/`gzip`) | `curl -sI -H 'Accept-Encoding: br, gzip' <url>/vendor/opencv-4.13.0.js`, or the DevTools size column |
| A3 | `Content-Type` set in `[[headers]]` overrides Netlify's default for `.js` | `03-check-headers.sh` on the live URL |
| A4 | `/*.html` and `/` match `index.html` | `curl -sI <url>/` shows `must-revalidate` |
| A5 | The `/samples/*` rule matches `site/samples/*` | Check the header on a sample image after the first deploy |
| A6 | `netlify dev` applies `[[headers]]` locally | See §3 |

Once confirmed, update `docs/04 §4.3–4.4` labels to 🔎 with the test used. This is the Dex task in the deploy phase.

## 7. Decisions and future ideas

- **No CSP in this release.** The Wasm needs `'wasm-unsafe-eval'` and the worker needs `worker-src 'self'`, but this has not been tested in Chromium on the built app. CLAUDE.md says no CSP unless tested. Future idea: ship `Content-Security-Policy-Report-Only` after Quinn's test, then enforce it.
- **No COOP/COEP.** The single-threaded build does not use `SharedArrayBuffer`. 🧮 (`docs/04 §4.6`)
- **No password protection.** Basic auth disables caching for the whole site. ✅ (`docs/04 §4.5`)
- **No redirects or functions.** A catch-all redirect would serve HTML for a missing `.js`, which causes `SyntaxError`s. ✅ (`docs/05 §5.2`)
- **Future:** a Service Worker for offline use. Out of scope. (`docs/04 §4.5`)

## 8. Checklist

- [ ] `site/vendor/opencv-4.13.0.js` checksum passes (`02-verify-vendor-checksum.sh`).
- [ ] `netlify.toml` lint passes (`01-check-netlify-toml.py`).
- [ ] `.netlify/` is in `.gitignore`.
- [ ] Netlify UI matches §2 (only with the user's approval).
- [ ] First deploy goes through Git from `main` (or a Deploy Preview).
- [ ] `03-check-headers.sh <live URL>` passes.
- [ ] DevTools checks in §5.2 recorded.
- [ ] Engine reaches `ready` on the live URL.
- [ ] `qa-test-engineer` smoke test done.
