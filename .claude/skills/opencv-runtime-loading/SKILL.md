---
name: opencv-runtime-loading
description: How the official single-file OpenCV.js 4.13.0 build (embedded WebAssembly) is vendored, served and initialized exactly once in a classic Web Worker. Covers Module.onRuntimeInitialized, importScripts, file size, MIME and init failure modes. Use when loading, serving, caching or debugging the start-up of OpenCV.js.
user-invocable: false
---

# Loading the OpenCV.js runtime

Research: `docs/01-opencv-js.md §1.1–1.2`, `docs/02-webassembly-web-workers.md §2.2–2.4`, `docs/04-netlify-deployment.md §4.3–4.5`.

## Facts about the file
- 🔎 Official `opencv.js` 4.13.0 is a **single file of 10,964,323 bytes**. SHA-256: `63366510248adf3a7eddf3e793dd825404efb7df3749f4d6f8557c7fa4ca8aa0`. It is about 3.5 MB gzipped.
- 🔎 The Wasm is **embedded as base64** (`SINGLE_FILE=1`). There is **no `.wasm` file** and no `application/wasm` requirement.
- 🔎 It is a UMD wrapper with a Web Worker branch, so `importScripts` works in a **classic** worker.
- Vendored path: `site/vendor/opencv-4.13.0.js`. The version is in the file name, which allows immutable caching.

## Initialization pattern
```js
// classic worker (NOT {type:'module'}: importScripts throws TypeError there)
self.Module = { onRuntimeInitialized() { self.postMessage({ type: 'ready' }); } };
try { importScripts('../vendor/opencv-4.13.0.js'); }   // path is relative to the WORKER file
catch (e) { self.postMessage({ type: 'init-error', message: String(e) }); }
```
- 🔎 Define `Module` **before** `importScripts`. The build reads the global `Module` when it runs.
- 🔎 `cv` is **not** a native Promise in this build; it is a legacy thenable. **Do not `await cv`**, because it may hang (⚠️).
- **Load once.** Create one worker when the app starts (during step 1) and keep it for the session. Terminate it only to recover from errors.
- ⚠️ Init takes about 1–3 s (unmeasured). The UI shows "Loading the vision engine…" until `ready`.

## Failure modes
| Symptom | Cause |
|---|---|
| `TypeError` from `importScripts` | The worker was created as a module worker |
| `NetworkError`, worker stops | Wrong path or 404. Paths resolve relative to the worker script |
| `SyntaxError: Unexpected token '<'` | HTML was served at the JS URL |
| `cv.Mat is not a constructor` | Used before `ready` |
| Never `ready` | `Module` defined after `importScripts` |
| CSP error mentioning `wasm-unsafe-eval` | A CSP blocks Wasm (⚠️). Allow `'wasm-unsafe-eval'` or ship no CSP |
