# 5. Troubleshooting and Recovery

Scope: known ways the app can fail, with symptoms, likely causes and fixes. Covers worker failures, OpenCV.js initialization problems, Wasm memory leaks, blocked IndexedDB upgrades, and recovery with Chrome DevTools.

Labels: ✅ Verified (docs) · 🔎 Verified (source) · 🧮 Derived · ⚠️ Assumption. See the [README](README.md#evidence-labels-used-in-every-file).

## Sources

| Source | URL |
|---|---|
| Chrome DevTools: View and change IndexedDB data | <https://developer.chrome.com/docs/devtools/storage/indexeddb> (read from the archived [source repo](https://github.com/GoogleChrome/developer.chrome.com)) |
| Chrome DevTools: Fix memory problems | <https://developer.chrome.com/docs/devtools/memory-problems> (same source repo) |
| MDN Using Web Workers, `Worker()`, `importScripts()`, `error`/`messageerror` | see [02 Sources](02-webassembly-web-workers.md#sources) |
| MDN Using IndexedDB, `blocked`, `versionchange`, `deleteDatabase()` | see [03 Sources](03-indexeddb.md#sources) |
| MDN Storage quotas and eviction criteria | <https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria> |
| OpenCV.js Using OpenCV.js / Basic Ops | see [01 Sources](01-opencv-js.md#sources) |
| Emscripten Embind memory management | <https://emscripten.org/docs/porting/connecting_cpp_and_javascript/embind.html#memory-management> |

---

## 5.1 Worker failures

| Symptom | Likely cause | Evidence | Fix / prevention |
|---|---|---|---|
| `new Worker()` throws `SecurityError` | Worker URL not same-origin (for example a CDN URL) | ✅ MDN `Worker()`: thrown "if the same-origin policy is violated" | Serve `cv-worker.js` from the same Netlify site |
| `new Worker()` throws `NetworkError` | Worker script served with the wrong MIME type (for example HTML from a fallback) | ✅ MDN: "Thrown if the MIME type of the worker script is incorrect" | Check the path. Check `content-type` in DevTools → Network (see [04 §4.4](04-netlify-deployment.md#44-mime-types)) |
| `importScripts` throws `TypeError` | Worker created with `{ type: 'module' }` | ✅ MDN: `importScripts` "cannot be used in module workers" | Use a **classic** worker |
| `importScripts` throws `NetworkError`, worker stops | Wrong path to `opencv-4.13.0.js`, or a 404 | ✅ MDN: "If the script can't be loaded, `NETWORK_ERROR` is thrown, and subsequent code will not be executed." | Wrap in `try/catch` and post `init-error` to the UI. Note that paths in `importScripts` resolve relative to the **worker** script |
| Worker `error` event in the UI | Uncaught exception in the worker | ✅ MDN: `error` "fires when an error occurs in the worker" | Always attach `worker.onerror`. Show "Vision engine crashed, restart?" and recreate the worker |
| `messageerror` event | Posted data can't be deserialized | ✅ MDN | Post only plain objects, typed arrays and `ArrayBuffer`s. Never post `cv.Mat` objects |
| Main thread sees an empty `ArrayBuffer` after `postMessage` | The buffer was **transferred** | ✅ MDN: "the original ArrayBuffer is cleared and no longer usable" | Expected. Keep your own copy if the UI needs it, or re-read it from the canvas |
| Result arrives with length-0 data | `mat.data` view detached by heap growth | ✅ MDN `Memory.grow()` "Detaches the previous buffer"; 🧮 Derived | Copy `mat.data` right before posting (see [02 §2.2](02-webassembly-web-workers.md#22-how-this-specific-build-loads-its-webassembly)) |
| UI freezes during processing | OpenCV called on the main thread | 🧮 Derived | Move all `cv.*` calls to the worker |

**Recovery strategy (design):** the UI keeps one `worker` reference and a `status` of `loading`, `ready` or `failed`. On `error` or `init-error`, it shows a retry button. The button calls `worker.terminate()`, creates a new worker, and replays `set-image` if an image is loaded.

## 5.2 OpenCV.js initialization problems

| Symptom | Likely cause | Evidence | Fix |
|---|---|---|---|
| `cv.Mat is not a constructor` / `cv.cvtColor is undefined` | Code ran before the runtime was ready | ✅ OpenCV docs use `Module.onRuntimeInitialized` | Accept jobs only after the worker posts `ready`, and queue them before that |
| "Ready" never fires | `Module` defined **after** `importScripts` | 🔎 The build reads the global `Module` when the script runs | Define `self.Module = { onRuntimeInitialized }` **before** `importScripts` |
| Page hangs on `await cv` | Awaiting the legacy thenable `Module` | 🔎 `Module.then` returns `Module`; ⚠️ the infinite loop is an assumption based on known Emscripten behaviour | Don't `await cv`. Use `onRuntimeInitialized` |
| `cv.imread` throws `document is not defined` in the worker | `imread`/`imshow` use the DOM | 🔎 `helpers.js` calls `document.getElementById`/`createElement` | Use `cv.matFromImageData` in the worker (see [01 §1.5](01-opencv-js.md#15-function-reference-for-the-pipeline)) |
| `SyntaxError: Unexpected token '<'` while loading OpenCV | HTML (a 404 or fallback page) served at the script URL | 🧮 Derived | Fix the path. No SPA catch-all redirect is needed |
| Load is very slow the first time | ~10.5 MB download plus compile | 🔎 File size | Start the worker early. Long-cache the versioned file ([04 §4.5](04-netlify-deployment.md#45-caching)) |
| CSP error mentioning `wasm-unsafe-eval` | CSP blocks Wasm compilation | ⚠️ Assumption | Add `'wasm-unsafe-eval'` or don't ship a CSP in the MVP |
| Wrong colors (red appears blue, hues shifted by 120) | `BGR2HSV` used on RGB data | ✅ RGBA order documented; 🧮 Derived | Use `RGBA2RGB` → `RGB2HSV`. Add the [reference table](01-opencv-js.md#hsv-reference-table-derived) as tests |
| `cvtColor` throws with a number as the error | Wrong channel count (for example RGBA passed to `RGB2HSV`) or an empty Mat | ✅ OpenCV docs: "a large number of errors in OpenCV.js code are caused by invalid data type" | Log `mat.type()`/`mat.channels()`. ⚠️ Exceptions may come through as numeric pointers, and turning them into messages depends on the build. Test in the build phase |

## 5.3 Memory leaks (Wasm heap)

**Why it happens:**
- ✅ OpenCV: "You have to call delete method of cv.Mat to free memory allocated in Emscripten's heap."
- ✅ Emscripten: objects made from JS *and* objects returned from C++ "must be explicitly deleted".
- 🧮 Garbage collection does not free them. A slider that runs 60 times a second without `delete()` can leak tens of MB per second on large images.
- 🔎 The heap starts at 128 MiB and can grow to a hard limit of **1 GiB**. Past that, allocation fails.

**Symptoms:** processing gets slower over time, the tab's memory keeps climbing, and the worker eventually throws or `onerror` fires (out of memory).

**Detection:**
1. 🧮 In the worker, log `cv.HEAPU8.length` (the heap size) after each job. It should level off after warm-up. Steady growth means a leak. 🔎 `cv.HEAPU8` is exposed in this build (`knowledge/opencv-js-expert/examples/03-mat-cleanup-heap`), and a 1600×1200 × 200-job soak stayed flat at 134,217,728 B (`tests/worker.test.mjs` W10).
2. ✅ **Chrome Task Manager** (Shift+Esc, or ⋮ → More tools → Task manager): "a realtime monitor that tells you how much memory a page is currently using". Watch the tab's or worker's memory while moving a slider.
3. ✅ **DevTools → Memory → Allocation sampling:** "If there is a worker on the page, you can select that as the profiling target using the dropdown menu next to the **Start** button."
4. ⚠️ JS heap snapshots show JS wrapper objects, not the C++ data inside the Wasm memory. Leaked Mats show up as a large, growing `ArrayBuffer`/`WebAssembly.Memory` rather than as many objects.

**Prevention:** the `try…finally` rule in [02 §2.6](02-webassembly-web-workers.md#26-cvmat-lifetime-and-cleanup), downscaling uploads ([01 §1.7](01-opencv-js.md#17-image-size-and-memory)), and reusing the cached `hsv` Mat.

**Recovery:** terminate and recreate the worker. That frees the whole Wasm heap, and the image is re-sent.

## 5.4 IndexedDB: blocked upgrades and other errors

| Symptom | Cause | Evidence | Fix |
|---|---|---|---|
| `open()` never succeeds; `onblocked` fires | Another tab (older app version) holds a connection | ✅ MDN: "an `onblocked` event is fired until they are closed or reloaded" | Every connection sets `db.onversionchange = () => db.close()`. Show "Close other tabs of this app" in `onblocked` |
| `VersionError` | Old cached page opens with a lower version than the database has | ✅ MDN: "listen for `VersionError` errors" | Ask the user to reload. Keep `index.html` revalidating ([04 §4.5](04-netlify-deployment.md#45-caching)) |
| `TransactionInactiveError` | `await` on non-IndexedDB work inside a transaction, so it auto-committed | ✅ MDN: auto-commit when no requests are pending; 🧮 Derived | Prepare the record first, then open the transaction |
| `QuotaExceededError` on save | Origin over quota | ✅ MDN | Show a message and offer to delete old experiments. Show `navigator.storage.estimate()` |
| `NotFoundError` on `transaction('experiments')` | Store not created (upgrade skipped or failed) | 🧮 Derived from the schema rules | Bump the version with a migration that creates the missing store, or reset |
| Saved experiments disappeared | Eviction, private mode, user cleared data, or Safari's 7-day rule | ✅ MDN eviction criteria | Expected. The UI says data is local and not guaranteed |
| `deleteDatabase` hangs | Open connections in other tabs, or this tab didn't `close()` | ✅ MDN `blocked`; 🧮 Derived | Close our own connection first. The `onversionchange` handler in other tabs lets it continue |
| DB unexpectedly closed | Browser shutdown, disk removed, or permissions lost | ✅ MDN: transactions "aborted with an `AbortError`"; `IDBDatabase.onclose` | Reopen lazily on the next operation |

## 5.5 Image and upload problems

| Symptom | Cause | Fix |
|---|---|---|
| Huge photo makes the worker crash or lag | Large Mats (🧮 about 250 MB per pass at 12 MP) | Downscale before sending ([01 §1.7](01-opencv-js.md#17-image-size-and-memory)) |
| Photo appears rotated | ⚠️ EXIF orientation handling differs by decode path | Test `createImageBitmap(file, { imageOrientation: 'from-image' })` vs `<img>`. Assumption, verify in the build phase |
| Non-image or unsupported file (for example HEIC on some browsers) | The browser can't decode it | Check `file.type`, catch decode errors, show "Unsupported image" |
| Isolated image looks black instead of transparent | Displayed `RGB` output, or alpha not zeroed | Run `bitwise_and` on RGBA with a zero-initialised `dst` ([01 §1.5](01-opencv-js.md#15-function-reference-for-the-pipeline)) |
| Coverage shows 0% for a red object | Hue wrap-around | Use two ranges + `bitwise_or` ([01 §1.4](01-opencv-js.md#hue-wrap-around-for-red-derived)) |
| Coverage shows 0% for white/gray | Hue is 0 for grays; a hue rule can't select them | Use a low-S (whites/grays) or low-V (darks) rule. This is a teaching point |

## 5.6 Chrome DevTools recovery playbook

✅ Steps verified from the Chrome DevTools IndexedDB page (archived source; button labels in newer Chrome may differ slightly):

**Inspect saved experiments**
1. Open DevTools → **Application** panel → expand **IndexedDB**.
2. Click the database (`pixels-to-vision`) "to see its origin and version number".
3. Click the `experiments` object store to see key-value pairs, and click a value to expand it.
4. "IndexedDB values in the Application panel do not update in real-time. Click **Refresh**." Stale views are a common source of confusion while testing.

**Edit data:** "IndexedDB keys and values are not editable from the Application panel". Use a DevTools **Snippet** or the Console instead.

**Delete data**
- One record: select the row, then press **Delete** or click **Delete Selected**.
- All records: **Clear object store**.
- The whole database: select it, then **Delete database**. This is the fix for a broken or blocked schema during development.
- Everything for the site: open the **Clear storage** (Storage) pane, make sure **IndexedDB** is checked, and click **Clear site data**.

**Worker and network checks**
- ⚠️ DevTools **Sources** panel → **Threads**/worker list shows the worker, where you can set breakpoints. **Console** context dropdown → select the worker to run `cv.HEAPU8.length` in it. This is common DevTools behaviour but was not verified in this research.
- DevTools **Network**: check `opencv-4.13.0.js` and `cv-worker.js` for status, `content-type`, `content-encoding` and `cache-control`. Tick **Disable cache** to simulate a first visit.
- ✅ **Chrome Task Manager** for live memory per tab (§5.3).

**Last-resort reset for a student:** the in-app **Reset all data** button ([03 §3.7](03-indexeddb.md#37-reset-application-data)), or DevTools → Application → **Clear site data**, then reload.

## 5.7 Pre-release smoke test (proposed)

1. Fresh profile: the app loads, the worker posts `ready`, and the UI stays responsive during load.
2. Steps 1–4: the reference colors match [01 table](01-opencv-js.md#hsv-reference-table-derived).
3. Step 5: upload a 12 MP JPEG. It is downscaled, the mask, isolated image and coverage all appear, and sliders respond smoothly.
4. Move a slider for 30 s. The heap size (`cv.HEAPU8.length`) stays flat.
5. Save, reload, restore. The image and thresholds come back with the same coverage. Delete works.
6. Open two tabs, deploy a schema bump, and confirm the `onblocked`/`onversionchange` messages.
7. Reset all data, then confirm the database is gone in DevTools → Application → IndexedDB.
