# Web Workers: loading OpenCV once, messaging and failure modes

Reference note for `webassembly-expert`.

## Sources
| Source | Official URL | How it was read |
|---|---|---|
| MDN Using Web Workers | <https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers> | mdn/content source |
| MDN `Worker()` constructor | <https://developer.mozilla.org/en-US/docs/Web/API/Worker/Worker> | mdn/content |
| MDN `importScripts()` | <https://developer.mozilla.org/en-US/docs/Web/API/WorkerGlobalScope/importScripts> | mdn/content |
| MDN `DedicatedWorkerGlobalScope.postMessage()` | <https://developer.mozilla.org/en-US/docs/Web/API/DedicatedWorkerGlobalScope/postMessage> | mdn/content |
| MDN Transferable objects | <https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects> | mdn/content |
| MDN `Worker.terminate()` | <https://developer.mozilla.org/en-US/docs/Web/API/Worker/terminate> | mdn/content |
| MDN JavaScript modules (module workers) | <https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules> | mdn/content |
| Emscripten `Module` | <https://emscripten.org/docs/api_reference/module.html> | GitHub `module.rst` |
| Project research | `docs/02` §2.3–2.5, §2.7; `docs/05` §5.1–5.2 | repository |

## Classic worker, not module worker
- ✅ MDN Modules: a module can be used as a worker with `type: "module"`.
- ✅ MDN `importScripts()` exists only in classic workers. 🔎 run (`../examples/02-load-opencv-once`): in a module worker, `importScripts` throws **TypeError**. → `new Worker('js/worker/cv-worker.js')` with **no** `type`.
- ✅ MDN Using Web Workers: "If the script can't be loaded, `NETWORK_ERROR` is thrown". 🔎 run: a wrong path gives `NetworkError`. The worker catches it and posts `init-error`.

## Loading once
```js
// cv-worker.js (classic)
self.Module = { onRuntimeInitialized() { ready = true; self.postMessage({ type: 'ready' }); flushQueue(); } };
try { importScripts('../../vendor/opencv-4.13.0.js'); }
catch (err) { self.postMessage({ type: 'init-error', message: String(err) }); }
```
- 🔎 run: `onRuntimeInitialized` fired **once**; init took about 350 ms locally; a job sent **before** ready was queued and answered after.
- 🔎 run: `cv` is a thenable, not a `Promise`, and `await cv` was still pending after 3 s. Never `await cv`.
- 🔎 run: `cv.imread` fails in a worker (there is no DOM). Pixels arrive as `ArrayBuffer`s.

## Messages
- ✅ MDN `postMessage`: the transfer list moves objects "to the main thread … Unlike the data parameter transferred objects are no longer usable in the worker thread … (Where possible … zero-copy)".
- 🔎 run (`../examples/03-wasm-mime-and-transfer`): a plain post **copies** (the sender keeps its bytes); a transfer **detaches** the sender's buffer (`byteLength` 0); posting a function throws `DataCloneError`.
- Protocol shape used in the examples (the real contract is written in Foundations): requests `{ type, jobId, ... }`; replies `{ type: 'result' | 'error', jobId, ... }`; lifecycle `{ type: 'ready' | 'init-error' }`.
- Latest-wins: the UI tags requests with increasing `jobId`s and ignores older results (`frontend-engineer` example 02).

## Recovery
- ✅ MDN `terminate()`: it "immediately terminates the Worker … it is stopped at once". Use it to recover from a stuck or out-of-memory worker, then create a new worker (OpenCV loads again; it is cached by the browser).
- Listen for `error` and `messageerror` on the Worker object as well as `init-error` (`docs/05 §5.1`).
