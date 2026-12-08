---
name: netlify-static-deploy
description: Deploying this app to Netlify as a pure static site. Covers netlify.toml with a publish dir and no build, cache headers for the versioned OpenCV.js file, MIME and compression checks, Git continuous deployment from main, and post-deploy verification. Use when configuring, deploying or verifying the hosted site.
user-invocable: false
---

# Netlify static deployment

Research: `docs/04-netlify-deployment.md` (all sections). Owner: `netlify-deployment-engineer`.

## Configuration (proposal from research §4.2)
```toml
"$schema" = "https://open-api.netlify.com/netlify.schema.json"
[build]
  publish = "site"            # no build command

[[headers]]
  for = "/vendor/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"   # safe: version is in the filename

[[headers]]
  for = "/js/*"
  [headers.values]
    Cache-Control = "public, max-age=0, must-revalidate"
```
- ✅ `netlify.toml` lives at the repo root and overrides UI settings. Headers are **global**, not per context.
- ✅ Server-set headers (`Content-Length`, `Content-Encoding`, …) cannot be set.
- **Do not add:**
  - redirects or an SPA fallback (it would hide 404s as HTML);
  - functions;
  - password or basic auth (✅ it disables caching for the whole site);
  - COOP/COEP headers (single-threaded build);
  - a CSP, unless tested with `'wasm-unsafe-eval'`.

## Deploy
- ✅ Git continuous deployment from `main`. Deploys are atomic and upload only changed files. Use Deploy Previews for review.
- Vendor `site/vendor/opencv-4.13.0.js` once and check its SHA-256: `63366510248adf3a7eddf3e793dd825404efb7df3749f4d6f8557c7fa4ca8aa0`.
- A manual `netlify deploy --prod` on a site with Git deployment is overwritten by the next push. Avoid it.
- If the site is linked with the CLI, add `.netlify` to `.gitignore`.

## Post-deploy verification (record the results)
1. `opencv-4.13.0.js`: status 200, JavaScript `content-type`, `content-encoding` br/gzip, `cache-control` immutable, transfer size ≈3–3.5 MB.
2. `js/worker/cv-worker.js`: status 200, JavaScript `content-type`.
3. A reload serves OpenCV from the browser cache.
4. The engine reaches `ready` on the live URL. Hand the URL to `qa-test-engineer` for the smoke test.
5. Update the ⚠️ items in `docs/04` (MIME defaults, compression, per-file size) with what you observed.
