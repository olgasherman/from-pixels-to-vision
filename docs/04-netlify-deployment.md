# 4. Netlify Deployment (Static Site with OpenCV.js and WebAssembly)

Scope: hosting the app as **static files only** (HTML, CSS, JS and the OpenCV.js file) on Netlify, with no functions, no backend and no authentication. This file covers file sizes, MIME types and caching configuration.

Labels: ✅ Verified (docs) · 🔎 Verified (source) · 🧮 Derived · ⚠️ Assumption. See the [README](README.md#evidence-labels-used-in-every-file).

## Sources

Netlify facts were read through Netlify's official agent documentation service (Netlify MCP "coding context": `netlify-config`, `netlify-caching`, `netlify-deploy`). It summarises docs.netlify.com and links to the pages below. docs.netlify.com itself could not be opened from the research environment.

| Source | URL |
|---|---|
| File-based configuration (`netlify.toml`) | <https://docs.netlify.com/build/configure-builds/file-based-configuration/> |
| Custom headers (`_headers`, `[[headers]]`) | <https://docs.netlify.com/manage/routing/headers/> |
| Caching overview | <https://docs.netlify.com/build/caching/caching-overview/> |
| Create deploys (Git, CLI, drag and drop) | <https://docs.netlify.com/deploy/create-deploys/> |
| `netlify.toml` JSON schema | <https://open-api.netlify.com/netlify.schema.json> |
| MDN Common MIME types | <https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/MIME_types/Common_types> |
| MDN `Worker()` (script MIME) | <https://developer.mozilla.org/en-US/docs/Web/API/Worker/Worker> |
| MDN `instantiateStreaming()` (wasm MIME) | <https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/instantiateStreaming_static> |
| OpenCV 4.13.0 release | <https://github.com/opencv/opencv/releases/tag/4.13.0> |

---

## 4.1 What gets deployed

🧮 **Derived** from the architecture in files 01–03:

```text
publish dir (e.g. site/ or dist/)
├── index.html
├── css/…
├── js/app.js, js/storage.js, …     (main thread)
├── js/cv-worker.js                  (classic worker)
├── vendor/opencv-4.13.0.js          (official prebuilt, ~10.5 MiB, single file)
├── _headers                         (optional, or use netlify.toml)
└── (no .wasm file: it is embedded in opencv-4.13.0.js)
```

- ✅ **Verified (Netlify):** a deploy is "a versioned, **atomic** snapshot: Netlify uploads only changed files and switches the live site only after all files land." The ~10 MB library is uploaded once and reused on later deploys while it is unchanged.
- ✅ **Verified (Netlify):** deploy methods include **Git continuous deployment** (a push to the production branch, often `main`, triggers a deploy), the **CLI** (`netlify deploy`, `netlify deploy --prod`) and **drag and drop** (<https://app.netlify.com/drop>). "Manual deploys (`netlify deploy`) do **not** run a build command."
- **Recommendation:** use Git CD from this repository with **no build command** and only a `publish` directory. This keeps the site a pure static deploy and keeps deploys reproducible.

## 4.2 `netlify.toml` (proposed, not yet committed)

```toml
"$schema" = "https://open-api.netlify.com/netlify.schema.json"

[build]
  publish = "site"          # folder containing index.html; no command needed

# Long-lived caching for the versioned OpenCV file (filename contains the version)
[[headers]]
  for = "/vendor/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"

# Worker script: let it revalidate so fixes ship immediately
[[headers]]
  for = "/js/*"
  [headers.values]
    Cache-Control = "public, max-age=0, must-revalidate"
```

- ✅ **Verified (Netlify):** config lives in `netlify.toml` at the repo root. Alternatively, `_headers` (a plain-text file) goes in the **publish directory**. "`netlify.toml` values take precedence over the Netlify UI."
- ✅ **Verified (Netlify):** the `"$schema"` line is recommended for editor validation, and "Netlify ignores the key at build/deploy".
- ✅ **Verified (Netlify):** "Headers in `_headers`/`netlify.toml` are **global**, NOT scoped to branch/context."
- ✅ **Verified (Netlify):** server-set header names are ignored, "including `Content-Length`, `Content-Encoding`, `Location` …, `Set-Cookie`, and `Server`."
- ✅ **Verified (Netlify):** "Basic auth headers are **Pro/Enterprise only**." Not needed, because the app has no authentication.
- No redirects are needed: there is no client-side router.

## 4.3 File size

- 🔎 **Verified (source):** official `opencv.js` 4.13.0 is **10,964,323 bytes** (≈10.5 MiB) and **3,543,358 bytes gzipped** (level 9, measured locally).
- ✅ **Verified (Netlify):** "Files per directory: 54,000. Any directory over this in the publish dir fails the deploy. No limit on total files per deploy." This is irrelevant here because the app has a few dozen files.
- ⚠️ **Assumption:** Netlify accepts a single ~11 MB static file. The research did not find an authoritative per-file size limit, and 11 MB is far below commonly reported limits. Confirm it on the first deploy.
- ⚠️ **Assumption:** Netlify's CDN compresses JavaScript in transit (gzip/Brotli), so students download about 3–3.5 MB, not 10.5 MB. Confirm with DevTools → Network → `opencv-4.13.0.js` → response header `content-encoding`. `Content-Encoding` is set by the server and cannot be set in `_headers`, as noted above.
- 🧮 **Derived:** first load is dominated by OpenCV.js. Start loading the worker during step 1 (see [02 §2.4](02-webassembly-web-workers.md#24-loading-opencvjs-once-in-a-worker)) so students do not wait at step 5.
- **Not recommended:** a custom minimal OpenCV build (fewer modules, smaller file). It would cut the size a lot, but it needs an Emscripten toolchain and is unnecessary scope for the course.

## 4.4 MIME types

| File | Required / expected type | Evidence | Matters because |
|---|---|---|---|
| `*.js` (app, worker, `opencv.js`) | `text/javascript` | ✅ MDN `Worker()`: worker script MIME "*should* always be `text/javascript`"; a wrong MIME throws `NetworkError` | The worker and `importScripts` will fail to load otherwise |
| `*.wasm` (only if a split build is used) | `application/wasm` | ✅ MDN: `instantiateStreaming` "rejects with a TypeError" on the wrong MIME; ✅ MDN Common types: `.wasm` → `application/wasm` | **Not relevant** with the single-file build (🔎 no `.wasm` request is made) |

- ⚠️ **Assumption:** Netlify serves `.js` as `text/javascript` (or `application/javascript`) and `.wasm` as `application/wasm` automatically, based on file extension. The research could not confirm this from Netlify docs. **Verify** after the first deploy, for example in DevTools → Network → Headers, or with `curl -I`. If `.wasm` is ever added and served incorrectly, force it:
  ```toml
  [[headers]]
    for = "/*.wasm"
    [headers.values]
      Content-Type = "application/wasm"
  ```
- 🧮 **Derived:** **Do not rename** `opencv.js` to a non-`.js` extension, and do not serve it from a path that falls back to `index.html`. A 200 HTML response would be parsed as JS and fail confusingly (see [05](05-troubleshooting.md)).

## 4.5 Caching

- ✅ **Verified (Netlify, caching):** for static files, Netlify's **CDN** keeps assets "fresh for up to a year. A shorter `max-age` is ignored. They change only on a new deploy or manual purge." The default is `Netlify-CDN-Cache-Control: public, s-maxage=31536000, must-revalidate`. A new deploy invalidates the CDN cache automatically.
- ✅ **Verified (Netlify, caching):** the default **browser-facing** `Cache-Control` listed is `public, max-age=0, must-revalidate`. ⚠️ **Assumption:** the docs summary lists this as the default for dynamic responses. It is widely understood to apply to static files as well, meaning the browser revalidates with an ETag on each visit (a fast `304`). **Verify** in DevTools.
- 🧮 **Derived recommendation:**
  - **Versioned vendor file** (`/vendor/opencv-4.13.0.js`): `Cache-Control: public, max-age=31536000, immutable`. The browser then skips even the revalidation request on repeat visits. This is safe **only because the version is in the filename**. Upgrading OpenCV means adding a new file name.
  - **App files** (`index.html`, `js/*`, `css/*`): keep the default revalidation, so a new deploy is seen immediately and the HTML and worker never mismatch.
- ✅ **Verified (Netlify):** "basic-auth on ANY page disables caching for the ENTIRE site". Another reason not to add password protection.
- ⚠️ **Out of scope / optional:** a Service Worker for offline use. It would make OpenCV available offline, but it adds a cache-invalidation problem. Not required by the brief.

## 4.6 Headers we do NOT need

- 🧮 **Derived:** **COOP/COEP** (`Cross-Origin-Opener-Policy`, `Cross-Origin-Embedder-Policy`) are only needed for `SharedArrayBuffer`, which only the **threaded** OpenCV build uses. The prebuilt single-threaded build does not need them (see [02 §2.7](02-webassembly-web-workers.md#27-keeping-the-ui-responsive)).
- ⚠️ **Optional hardening:** a Content-Security-Policy. If one is added, compiling the embedded Wasm needs `script-src 'self' 'wasm-unsafe-eval'`, and the worker needs `worker-src 'self'`. This is an **assumption** from general CSP knowledge, not verified in this research. Test it before shipping a CSP, or leave CSP out of the MVP.

## 4.7 Deployment checklist (build phase)

1. `opencv-4.13.0.js` in `/vendor/`, SHA-256 matching [01 §1.1](01-opencv-js.md#11-getting-the-library).
2. `netlify.toml` with `publish` and the headers in §4.2.
3. After deploy, check in DevTools → Network:
   - `opencv-4.13.0.js`: status 200, `content-type` JavaScript, `content-encoding` br or gzip, `cache-control` immutable.
   - `cv-worker.js`: status 200, JavaScript MIME.
4. Reload: `opencv` comes from the disk/memory cache, with no network transfer.
5. Lighthouse or Performance check: the main thread is not blocked during OpenCV init, because it happens in the worker.
6. Optional: add `.netlify` to `.gitignore` if the site is linked with the CLI. ✅ Netlify: "Every linking path writes `.netlify/state.json`, which must not be committed."
