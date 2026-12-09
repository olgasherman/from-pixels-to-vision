# Worker protocol v1 (interface note)

Owner: `webassembly-expert` (Felix). Changes need Felix's approval (`worker-messaging` skill).
Code: [`site/js/worker/cv-worker.js`](../../site/js/worker/cv-worker.js) (classic worker), [`site/js/vision/client.js`](../../site/js/vision/client.js) (ES module).
Research: `docs/02-webassembly-web-workers.md §2.2–2.7`, `docs/05-troubleshooting.md §5.1–5.3`.

This note refines the contract pinned in the build brief without breaking it. It adds `clear-image`, a `code` field on errors, `fatal` errors and `protocol` on `ready`.

## 1. The frontend uses only the client
```js
import { createVisionClient } from './vision/client.js';
const vision = createVisionClient();           // once, at app start (step 1); never per step
vision.onStatus((status, detail) => { … });    // 'loading' | 'ready' | 'recovering' | 'failed' | 'terminated'
vision.onError((err) => { … });                // VisionError { code, message, fatal }
```
The UI never calls `postMessage` and never touches `cv`. Calls made before `ready` are fine, because the worker queues them.

| Client call | Step | Resolves with | Latest-wins channel |
|---|---|---|---|
| `vision.ready` | all | `{ ms }`, the worker init time. Rejects with `VisionError('init-error')` | none |
| `vision.convertPixel([r,g,b], { channel? })` | 1–2, 4 | `{ rgb, bgr:[b,g,r], hsv:[h,s,v] }` or `null` | `convert-pixel` by default. Pass `{ channel }` to isolate a one-off caller; step 4 uses `convertPixel(PIXEL_RGB, { channel: 'step4-pixel' })` |
| `vision.hsvToColor([h,s,v])` | 3 | `{ hsv, rgb, bgr }` or `null` | `hsv-to-color` |
| `vision.thresholdPixel(hsv, lower, upper)` | 4 | `{ checks:{h,s,v}, pass, maskValue:255\|0 }` or `null` | `threshold-pixel` |
| `vision.setImage(imageData)` | 5 | `{ width, height }` | none (always answered) |
| `vision.threshold(lower, upper)` | 5 | `{ mask:Uint8Array, isolated:Uint8ClampedArray, width, height, selected, total, coverage }` or `null` | `threshold-image` |
| `vision.clearImage()` | reset / leave 5 | `{}` | none |
| `vision.stats()` | QA | `{ heapBytes, hasImage }` | none |
| `vision.restart()` | retry button | the new `ready` promise; also resets the automatic-recovery budget | none |
| `vision.terminate()` | shutdown | nothing | none |
| `vision.request(type, payload, transfer?)` | low level | the raw `result` message | none |
| `vision.latest(channel, type, payload, transfer?)` | low level | the raw `result` message or `null` | `channel` |

Units: H 0–179, S and V 0–255 (OpenCV 8-bit). `coverage` is a **percent, 0–100** (`selected / total × 100`, from `processing.js`). `mask` has 1 byte per pixel (0 or 255). `isolated` is RGBA, with unselected pixels set to `0,0,0,0`. Expanding the mask to RGBA for `putImageData` is the frontend's job (`canvas-image-pipeline` skill).

**`null` means "superseded, draw nothing".** Always write `const r = await vision.threshold(lo, hi); if (!r) return;`.

## 2. Messages on the wire
Every request is `{ type, jobId, ...payload }`. `jobId` is a positive integer that increases on every request, and the client assigns it.

| Direction | `type` | Payload | Transfer list | Reply |
|---|---|---|---|---|
| UI → worker | `convert-pixel` | `{ rgb:[r,g,b] }` | none | `result { kind, rgb, bgr, hsv }` |
| UI → worker | `hsv-to-color` | `{ hsv:[h,s,v] }` | none | `result { kind, hsv, rgb, bgr }` |
| UI → worker | `threshold-pixel` | `{ hsv, lower, upper }` | none | `result { kind, checks, pass, maskValue }` |
| UI → worker | `set-image` | `{ width, height, buffer }` (RGBA, `width*height*4` bytes) | `[buffer]` | `result { kind, width, height }` |
| UI → worker | `threshold-image` | `{ lower:[h,s,v], upper:[h,s,v] }` | none | `result { kind, maskBuffer, isolatedBuffer, width, height, selected, total, coverage }` |
| UI → worker | `clear-image` | `{}` | none | `result { kind }` |
| UI → worker | `stats` | `{}` | none | `result { kind, heapBytes, hasImage }` |
| worker → UI | `ready` | `{ ms, protocol:1 }` | none | sent once per worker |
| worker → UI | `init-error` | `{ message, protocol:1 }` | none | sent once, instead of `ready` |
| worker → UI | `result` | `{ jobId, kind:<request type>, … }` | `[maskBuffer, isolatedBuffer]` for `threshold-image` | none |
| worker → UI | `error` | `{ jobId, code, message, fatal? }` | none | none |

Hue wrap (team decision): bounds are inclusive. If `lower[0] > upper[0]`, H matches when `H >= lower[0] OR H <= upper[0]`. For S and V, min > max selects nothing. This is implemented in `processing.js` (Iris); the worker passes the bounds through unchanged.

## 3. Transfer and memory rules
- `set-image` **transfers** the RGBA buffer. Afterwards the caller's `ImageData.data.buffer` is empty (byteLength 0) 🔎. The client first keeps a **private copy** so it can replay the image after a recovery. The copy becomes the replayed image only after the worker accepts `set-image`. If the worker crashes while loading a new image, recovery replays the **previous** image, which is still what the UI shows (the UI commits its state only when `setImage` resolves). If `set-image` fails with a non-fatal worker error (`bad-request`, `opencv`, `internal`), the client replays nothing, because the worker has already dropped its image. Pass `setImage(img, { transfer:false })` if the UI must keep drawing from the same `ImageData`. Otherwise redraw from the canvas or the original Blob.
- `threshold-image` results transfer two fresh buffers that `processing.js` copies out of the Wasm heap. The worker double-checks that each buffer is a standalone `ArrayBuffer` (not a heap view) before transferring it, and copies it if not.
- Post only plain objects, arrays, typed arrays and `ArrayBuffer`s. Never post `cv.Mat` objects.
- The worker owns exactly one `state` object. `processing.js` keeps the current image's `rgba` and `hsv` Mats in it. They are freed on the next `set-image`, on `clear-image`, and when the worker is terminated (terminating frees the whole heap).
- Send the image **once**. Slider moves send only the bounds.

## 4. Latest-wins semantics
- Each convenience call uses its own **channel**, so different channels never supersede each other.
- A channel has **at most one job in flight**. A call made while one is in flight is queued; a newer call replaces the queued one, and the replaced call resolves `null`.
- When the in-flight job returns, it resolves with its result only if no newer call exists on that channel. Otherwise it resolves `null` and the queued (newest) call is sent.
- Errors follow the same rule. A superseded call that fails resolves `null`; only the newest call rejects.
- `setImage` supersedes any `threshold()` still queued or in flight for the old image, which resolves `null`.
- The worker queue therefore never grows during slider drags. Throttling input to one call per animation frame (`worker-messaging` rule 4) is still recommended on the UI side, but it is not required for correctness.

## 5. Errors
`VisionError` has `code`, `message`, `jobId` and `fatal`.

| `code` | When | Fatal | What the UI shows |
|---|---|---|---|
| `init-error` | `importScripts` failed (wrong path, 404, HTML served as JS); `processing.js` missing; runtime did not initialize within 20 s after the scripts loaded (worker timer); whole load took more than 90 s (client timer); worker `error` before `ready` | yes | "The vision engine could not load." plus a Retry button that calls `vision.restart()` |
| `bad-request` | Invalid payload (not `[n,n,n]`, H > 179, wrong buffer size) | no | a bug: log it |
| `no-image` | `threshold-image` before any `set-image` | no | ignore, or ask for a photo |
| `unknown-type` | Unknown `type` | no | a bug: log it |
| `opencv` | OpenCV threw a C++ exception. This build reports it as a numeric pointer and has no `exceptionFromPtr` 🔎 | no | "Something went wrong processing this image." |
| `internal` | Any other JS exception in the worker | no | same as above |
| `fatal` | Emscripten abort (for example out of memory past the 1 GiB cap) or a `WebAssembly.RuntimeError` | yes | client auto-recovers (below) |
| `crashed` | Worker `error` event after `ready` | yes | client auto-recovers |
| `restarted` | A pending call was dropped by `restart()` or a recovery | no | ignore; the UI re-sends on the next input |
| `messageerror` | A message could not be deserialized (reported through `onError` only) | no | log it |
| `terminated` / `unavailable` | Call after `terminate()` or after `failed` | no | show the failed state |

Jobs queued before `ready` are answered with `error { code:'init-error' }` if init fails, so no promise hangs 🔎.

## 6. Recovery: terminate + recreate
1. A `fatal` error or a worker `error` event after `ready` → every pending call rejects (`crashed`/`fatal`), and `onError` fires.
2. If `autoRecover` is on (the default) and fewer than `maxRecoveries` (default 2) have happened, the client calls `worker.terminate()`, creates a new classic worker, and **replays the current image** (`set-image` with a fresh copy) before any other job. FIFO order guarantees that. Status: `recovering` → `ready`.
3. After that, the status is `failed`. The UI offers Retry, which calls `vision.restart()`. Manual restarts are not counted, and each one resets the automatic-recovery budget to `maxRecoveries` again.
4. Terminating frees the whole Wasm heap. OpenCV is fetched again (from the HTTP cache) and recompiled. That took ≈ 385 ms in the run below.

## 7. Measured (🔎 Chromium 158.0.8127.88 headless, Linux container, local server, 3 runs)
| Metric | Result |
|---|---|
| Worker init (`ready.ms`, worker start → ready) | 356–365 ms |
| `convert-pixel` round trip | 0.08–0.09 ms mean (50 calls) |
| `set-image` 1600×1200 (transfer + `matFromImageData` + 2 × `cvtColor`) | 32–48 ms |
| `threshold-image` 1600×1200 round trip, including 7.7 MB + 1.9 MB result transfer | mean 26–28 ms, p95 33–38 ms, max 39–61 ms |
| `cv.HEAPU8.length` over 200 `threshold-image` jobs on 1600×1200 | 134,217,728 B (128 MiB) at start, at job 10 and at job 200; never changed |
| Heap over 10 repeated `set-image` calls | 128 MiB → 128 MiB |
| Recovery (crash → `ready` with the image replayed) | ≈ 380–385 ms |

⚠️ These numbers come from a fast container, not a student laptop or Chromebook (`docs/02 §2.8` Q1). QA should repeat init and latency on real hardware and on Safari and Firefox.
