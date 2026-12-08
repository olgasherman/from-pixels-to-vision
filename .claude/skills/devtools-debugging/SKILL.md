---
name: devtools-debugging
description: Chrome DevTools procedures for this app. Covers the Application panel for IndexedDB inspection and reset, the Network panel for MIME/caching/compression checks, Memory and Task Manager for Wasm heap growth, and debugging the Web Worker. Use when diagnosing a bug, verifying storage, headers or memory, or guiding recovery.
user-invocable: false
---

# Chrome DevTools debugging

Research: `docs/05-troubleshooting.md` (all sections). Official pages: <https://developer.chrome.com/docs/devtools/storage/indexeddb>, <https://developer.chrome.com/docs/devtools/memory-problems>.

## IndexedDB (Application panel) ✅
- **Application → IndexedDB → `pixels-to-vision`** shows the origin and **version**. Open `experiments` to see records and expand a value.
- Data **does not update live**. Click **Refresh** before concluding anything.
- Values are not editable in the panel. Use the Console or a Snippet.
- Delete a row (**Delete Selected**), clear the store (**Clear object store**), or **Delete database**.
- Reset everything: **Clear storage / Storage → Clear site data**, with IndexedDB checked.
- For a blocked upgrade, close other tabs of the site, or delete the database in DevTools during development.

## Network panel
- Tick **Disable cache** to simulate a first visit. Untick it to confirm repeat-visit caching.
- For `opencv-4.13.0.js` and `cv-worker.js`, check: status 200, `content-type` JavaScript, `content-encoding` br/gzip, `cache-control` as configured.
- HTML served at a JS URL (fallback or 404) shows up here before the confusing `SyntaxError`.

## Memory
- ✅ **Chrome Task Manager** (Shift+Esc): live memory per tab and worker.
- ✅ **Memory → Allocation sampling**: pick the **worker** in the target dropdown next to Start.
- 🧮 Wasm leaks show up as a growing `WebAssembly.Memory` / `ArrayBuffer`, not as many JS objects. Confirm with `cv.HEAPU8.length` logged in the worker.

## Worker
- ⚠️ Sources panel → Threads shows the worker for breakpoints. The Console's context dropdown runs code inside the worker (common DevTools behaviour, not verified in the research).
- Look for `importScripts` errors and init errors in the worker's console context.

## Report format
Always say what you clicked or ran, what you saw (header values, record counts, heap numbers) and in which browser version. Use the `evidence-based-docs` labels.
