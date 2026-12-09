# 2. WebAssembly and Web Workers

Scope: how OpenCV.js runs as WebAssembly, how to load it **once** in a Web Worker, how to move pixels between the UI and the worker without freezing the page, and how to manage `cv.Mat` memory.

Labels: ✅ Verified (docs) · 🔎 Verified (source) · 🧮 Derived · ⚠️ Assumption. See the [README](README.md#evidence-labels-used-in-every-file).

## Sources

| Source | URL | Read from |
|---|---|---|
| WebAssembly home | <https://webassembly.org/> | [WebAssembly/website `index.md`](https://github.com/WebAssembly/website/blob/main/index.md) |
| MDN WebAssembly | <https://developer.mozilla.org/en-US/docs/WebAssembly> | [mdn/content](https://github.com/mdn/content/tree/main/files/en-us/webassembly) |
| MDN Loading and running Wasm | <https://developer.mozilla.org/en-US/docs/WebAssembly/Guides/Loading_and_running> | mdn/content |
| MDN `WebAssembly.instantiateStreaming()` | <https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/instantiateStreaming_static> | mdn/content |
| MDN `WebAssembly.Memory` | <https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/Memory> | mdn/content |
| MDN Web Workers API | <https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API> | mdn/content |
| MDN Using Web Workers | <https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers> | mdn/content |
| MDN Transferable objects | <https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects> | mdn/content |
| MDN `Worker()` constructor | <https://developer.mozilla.org/en-US/docs/Web/API/Worker/Worker> | mdn/content |
| MDN `importScripts()` | <https://developer.mozilla.org/en-US/docs/Web/API/WorkerGlobalScope/importScripts> | mdn/content |
| MDN Worker `error` / `messageerror` events | <https://developer.mozilla.org/en-US/docs/Web/API/Worker/error_event>, <https://developer.mozilla.org/en-US/docs/Web/API/Worker/messageerror_event> | mdn/content |
| MDN OffscreenCanvas | <https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas> | mdn/content |
| Emscripten Embind memory management | <https://emscripten.org/docs/porting/connecting_cpp_and_javascript/embind.html#memory-management> | [emscripten `embind.rst`](https://github.com/emscripten-core/emscripten/blob/main/site/source/docs/porting/connecting_cpp_and_javascript/embind.rst) |
| OpenCV.js usage and build | see [01 Sources](01-opencv-js.md#sources) | OpenCV 4.13.0 |

---

## 2.1 What WebAssembly is (for the project write-up)

- ✅ **Verified (webassembly.org):** "WebAssembly (abbreviated *Wasm*) is a binary instruction format for a stack-based virtual machine. Wasm is designed as a portable compilation target for programming languages."
- ✅ **Verified (webassembly.org):** "WebAssembly describes a memory-safe, sandboxed execution environment … When embedded in the web, WebAssembly will enforce the same-origin and permissions security policies of the browser."
- ✅ **Verified (webassembly.org):** "WebAssembly modules will be able to call into and out of the JavaScript context and access browser functionality through the same Web APIs accessible from JavaScript."
- ✅ **Verified (OpenCV docs, `js_setup`):** OpenCV.js is built with Emscripten, which compiles C++ to WebAssembly. The build script builds the WebAssembly version by default.

**Why it fits this project:** OpenCV's C++ code runs in the browser sandbox at close to native speed, on the student's own device. No image is uploaded anywhere, which supports the "no backend, no external AI" rule.

## 2.2 How this specific build loads its WebAssembly

- 🔎 **Verified (source):** the 4.13.0 `opencv.js` is a **single-file** build (`SINGLE_FILE=1`), with the Wasm binary inlined as base64. It is compiled when the script runs, so **no `.wasm` network request is made**.
- ✅ **Verified (MDN, `instantiateStreaming`):** "If the response has an incorrect MIME type (instead of `application/wasm`), the promise rejects with a TypeError." 🧮 **Derived:** this rule matters only if the team switches to a split build (`--disable_single_file`) that fetches a separate `.wasm`. With the single-file build, only the `.js` MIME type matters.
- 🔎 **Verified (source):** the heap starts at **128 MiB** (`TOTAL_MEMORY=134217728`), grows when needed (`ALLOW_MEMORY_GROWTH=1`), and is capped at **1 GiB**.
- ✅ **Verified (MDN, `WebAssembly.Memory`):** `Memory.prototype.grow()` "Increases the size of the memory instance by a specified number of WebAssembly pages (each one is 64KiB in size). **Detaches the previous `buffer`**."
  - 🧮 **Derived, important:** `mat.data` is a typed-array **view into the Wasm heap**. If any later OpenCV call grows the heap, older views can become detached (length 0). **Rule:** copy `mat.data` (for example `new Uint8ClampedArray(mat.data)` or `mat.data.slice()`) right before posting it out of the worker, after the last OpenCV call. Never keep `mat.data` references across calls.

## 2.3 Web Worker fundamentals that apply

- ✅ **Verified (MDN, `Worker()`):** the worker script URL "must be same-origin with the caller's document, or a `blob:` or `data:` URL". The `type` option "can be `classic` or `module`. The default is `classic`."
- ✅ **Verified (MDN, `Worker()` exceptions):** a `NetworkError` is thrown "if the MIME type of the worker script is incorrect. It *should* always be `text/javascript`." A `SecurityError` is thrown "if … the same-origin policy is violated".
- ✅ **Verified (MDN, `importScripts`):** it "synchronously imports one or more scripts into the scope of a classic worker". It "cannot be used in module workers" and throws `TypeError` there.
- ✅ **Verified (MDN, Using Web Workers):** "If the script can't be loaded, `NETWORK_ERROR` is thrown, and subsequent code will not be executed." `importScripts()` "does not return until all the scripts have been loaded and executed."
- ✅ **Verified (MDN):** "When a message is passed between the main thread and worker, it is copied or 'transferred' (moved), not shared."
- ✅ **Verified (MDN, Transferable objects):** the transferable list includes `ArrayBuffer`, `ImageBitmap` and `OffscreenCanvas`. When an `ArrayBuffer` is transferred, "the original ArrayBuffer is cleared and no longer usable".
- ✅ **Verified (MDN):** `OffscreenCanvas` and `IndexedDB` are both marked available in workers.
- ✅ **Verified (MDN):** the Worker `error` event "fires when an error occurs in the worker". The `messageerror` event fires "when it receives a message that can't be deserialized."

**Decision (from the above):** use a **classic worker** (`new Worker('cv-worker.js')`, served from the same origin) and call `importScripts('opencv.js')`. A module worker would need an ES-module build, and the prebuilt UMD file is not one.

## 2.4 Loading OpenCV.js once in a worker

Design pattern (a sketch for the build phase, not final code):

```js
// cv-worker.js  (classic worker)
self.Module = {
  onRuntimeInitialized() { self.postMessage({ type: 'ready' }); }
};
try {
  importScripts('/vendor/opencv-4.13.0.js');      // same-origin, self-hosted
} catch (err) {
  self.postMessage({ type: 'init-error', message: String(err) });
}
self.onmessage = (e) => { /* queue jobs until 'ready', then process */ };
```

- 🔎 **Verified (source):** a global `Module` defined before the script runs is picked up (`if (typeof Module === 'undefined') Module = {}; return cv(Module);`), and its `onRuntimeInitialized` is called. In a classic worker, `self.Module` is that global.
- 🔎 **Verified (source):** the worker branch of the UMD wrapper assigns `root.cv`, so `cv` becomes a worker global.
- ⚠️ **Assumption:** initialization (base64 decode plus Wasm compile of about 10 MB) takes on the order of **one to a few seconds** on student laptops. Measure it in the build phase and show a "Loading the vision engine…" state.
- **Load once:** create the worker **once**, when the app starts, and keep it for the whole session. Each new worker downloads, if not cached, and **recompiles** the library. Do not call `terminate()` between experiments. Call it only to recover from a fatal error (see [05](05-troubleshooting.md)).
- **Start early:** because the steps teach one concept at a time, start the worker while the student reads step 1. OpenCV is then ready by the time it is needed.

## 2.5 Messaging protocol (proposed)

| Direction | Message | Payload | Transfer |
|---|---|---|---|
| worker → UI | `ready` | none | none |
| worker → UI | `init-error` | message | none |
| UI → worker | `convert-pixel` (steps 1–3) | `{r,g,b}` | none (tiny) |
| UI → worker | `threshold-pixel` (step 4) | `{hsv, lower, upper}` | none |
| UI → worker | `set-image` (step 5) | `{width, height, buffer}` (RGBA) | `[buffer]` |
| UI → worker | `threshold-image` (step 5) | `{jobId, lower, upper}` | none |
| worker → UI | `result` | `{jobId, maskBuffer, isolatedBuffer, coverage, width, height}` | `[maskBuffer, isolatedBuffer]` |
| worker → UI | `error` | `{jobId, message}` | none |

- 🧮 **Derived:** send the image **once** (`set-image`). The worker keeps the `hsv` Mat between slider moves, so each slider change only runs `inRange` + `bitwise_and` + `countNonZero`. That is cheaper than redoing the color conversion each time. The cached `hsv` Mat must be deleted when a new image arrives.
- 🧮 **Derived, debounce and latest-wins:** slider input fires many events. Tag each job with `jobId`. The UI drops results whose `jobId` is older than the latest it sent, and throttles sends, for example to `requestAnimationFrame`.
- ⚠️ **Assumption:** to get RGBA pixels on the main thread, draw the uploaded image to a canvas sized to the downscaled size and call `getImageData`. Another option is `createImageBitmap` → transfer the bitmap → draw to an `OffscreenCanvas` in the worker → `getImageData`. Both are standard. Pick one after testing Safari support for `OffscreenCanvas` 2D.

## 2.6 `cv.Mat` lifetime and cleanup

- ✅ **Verified (OpenCV docs):** "You have to call delete method of cv.Mat to free memory allocated in Emscripten's heap."
- ✅ **Verified (OpenCV docs):** "Don't forget to delete cv.Mat, cv.MatVector and cnt (the Mat you get from MatVector) when you don't want to use them any more."
- ✅ **Verified (Emscripten docs):** "Both C++ objects constructed from the JavaScript side as well as those returned from C++ methods must be explicitly deleted." It also recommends `try … finally` "to guarantee C++ object handles are deleted for all code paths, regardless of early returns or errors thrown."
- 🔎 **Verified (run, Step 7):** in Chromium, `cv.Mat.prototype[Symbol.dispose]` is **not** set after initialization, even though `Symbol.dispose` exists (`knowledge/opencv-js-expert/examples/03-mat-cleanup-heap`). The 4.13.0 source only assigns it when `cv.Mat` already exists at that point in the script, which it does not before the runtime initializes. **Do not use `using` declarations; use `try…finally`.** (This corrects the Step 4 claim that the build "sets" it.)

**Rules for the team:**

1. Every `new cv.Mat()`, `cv.matFromImageData()`, `cv.Mat.zeros()` and `mat.clone()` is matched by exactly one `.delete()`.
2. Per-job temporary Mats go in `try { … } finally { m1.delete(); m2.delete(); … }`.
3. Long-lived Mats are limited to the current `hsv` image, and optionally the reusable bound Mats and RGBA. Own them in one place and delete them on `set-image` and on reset.
4. Copy `mat.data` before posting (see §2.2), then delete the Mat.
5. JavaScript garbage collection **does not** free Wasm heap memory. A JS `Mat` wrapper going out of scope leaks its C++ memory.

🔎 **Verified (run, Quinn; `tests/worker.test.mjs` W10, `tests/report.md`):** the earlier ⚠️ assumption that this discipline keeps the heap stable on realistic workloads is confirmed. At 1600×1200, 200 `threshold-image` jobs through the real worker left the Wasm heap flat at 134,217,728 B (128 MiB), measured with the worker `stats` message after a 20-job warm-up.

## 2.7 Keeping the UI responsive

- ✅ **Verified (MDN):** workers run scripts in a background thread, separate from the main thread that runs the UI.
- 🧮 **Derived:** all `cv.*` calls happen inside the worker. The main thread only reads the file, scales and draws, sends and receives messages, and paints the results with `putImageData`.
- ✅ **Verified (OpenCV `js_setup`):** a threaded build exists (`--threads`), but "the threads optimization only works in browser" with WebAssembly threads support. 🧮 **Derived:** threads need `SharedArrayBuffer`, and that needs cross-origin isolation headers (COOP/COEP). The **prebuilt build is single-threaded** (`USE_PTHREADS=0` unless `--threads`), so these headers are **not** needed. **Out of scope.**

## 2.8 Open questions

1. Measure init time and per-slider latency on a typical laptop and a Chromebook.
2. Choose the canvas vs `OffscreenCanvas` path for decoding (§2.5) after testing in Safari.
3. Confirm that `Module.onRuntimeInitialized` fires exactly once in the worker (§2.4).
