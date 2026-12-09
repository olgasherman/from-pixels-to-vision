# WebAssembly modules, instances and memory

Reference note for `webassembly-expert`.

## Sources
| Source | Official URL | How it was read |
|---|---|---|
| MDN WebAssembly concepts | <https://developer.mozilla.org/en-US/docs/WebAssembly/Guides/Concepts> | mdn/content GitHub source |
| MDN `WebAssembly.Module` | <https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/Module> | mdn/content |
| MDN `WebAssembly.instantiate()` | <https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/instantiate_static> | mdn/content |
| MDN `WebAssembly.Memory.prototype.grow()` | <https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/Memory/grow> | mdn/content |
| MDN `instantiateStreaming()` | <https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/instantiateStreaming_static> | mdn/content |
| Project research | `docs/02-webassembly-web-workers.md` §2.1–2.2, §2.6 | repository |

## Concepts
- ✅ MDN Concepts: WebAssembly is "a low-level assembly-like language with a compact binary format that runs with near-native performance", and a compilation target for C++ (which is how OpenCV reaches the browser).
- ✅ MDN `Module`: a `WebAssembly.Module` "contains stateless WebAssembly code that has already been compiled by the browser". It can be "shared with Workers, and instantiated multiple times".
- An **Instance** is a Module plus its state (memory, tables, globals). Its functions appear on `instance.exports`.
- A **Memory** is a resizable `ArrayBuffer` measured in 64 KiB pages. JS reads it through typed-array views; Emscripten calls them `HEAPU8` and so on.

## Memory growth detaches views
- ✅ MDN `grow()`: "Every call to `grow` will detach any references to the old `buffer`, even for `grow(0)`!"
- 🔎 run (`../examples/01-wasm-module-basics.mjs`, Node): after `grow(1)` the old `Uint8Array` has length 0. Growing past `maximum` throws `RangeError`.
- 🧮 For OpenCV.js: any allocation can grow the heap, so a `mat.data` view taken earlier can silently become empty. **Copy before posting** (`new Uint8Array(mat.data)`).

## Loading APIs and MIME
- ✅ MDN `instantiateStreaming()`: it requires the response to be served with `Content-Type: application/wasm`, otherwise it rejects with a `TypeError`.
- 🔎 run (`../examples/03-wasm-mime-and-transfer`, Chromium): with `application/octet-stream` the error was "Incorrect response MIME type. Expected 'application/wasm'". `WebAssembly.instantiate(await res.arrayBuffer())` still works as a fallback.
- 🔎 The OpenCV.js 4.13.0 single-file build **embeds** its Wasm as base64, so no `.wasm` file is fetched and the Wasm MIME rule does not apply to it. The `.js` file must be served as `text/javascript` (see `02-workers-and-loading.md`).

## What this agent owns in the app
- `site/js/worker/cv-worker.js`: loads OpenCV once and dispatches messages.
- `site/js/vision/client.js`: a promise-based client with `jobId`s.
- Heap monitoring: `cv.HEAPU8.length` before and after jobs (`opencv-js-expert` example 03).
- 🔎 run (Quinn, `tests/worker.test.mjs` W10, `tests/report.md`): at 1600×1200, 200 threshold jobs through the real worker left the heap flat at 134,217,728 B (read with the worker `stats` message). This confirms the earlier ⚠️ "soak still to do".
