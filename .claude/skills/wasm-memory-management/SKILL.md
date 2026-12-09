---
name: wasm-memory-management
description: Rules for cv.Mat lifetime and WebAssembly heap safety in OpenCV.js. Covers delete() discipline, try/finally, detached mat.data views after heap growth, long-lived vs per-job Mats, and leak detection. Use whenever code creates, returns or frees a cv.Mat, or when diagnosing memory growth.
user-invocable: false
---

# cv.Mat and WebAssembly heap memory

Research: `docs/02-webassembly-web-workers.md §2.2, §2.6`, `docs/05-troubleshooting.md §5.3`, `docs/01-opencv-js.md §1.7`.

## Rules
1. ✅ **Every `cv.Mat` must be `.delete()`d.** That covers `new cv.Mat`, `matFromImageData`, `Mat.zeros`, `clone`, `MatVector`, and Mats taken out of a `MatVector`. JS garbage collection does **not** free Wasm memory.
2. ✅ Put per-job Mats in `try { … } finally { a.delete(); b.delete(); }`. Declare them as `null` before `try` and delete only if not null.
3. Long-lived Mats are limited to: the cached `hsv` of the current image, its RGBA source, and the reusable bound Mats. **One module owns them** and deletes them on a new image, on reset and on worker shutdown.
4. ✅ Heap growth **detaches** old buffers (`WebAssembly.Memory.grow`). `mat.data` is a view into the heap, so **copy it** (`new Uint8ClampedArray(mat.data)` or `.slice()`) right before posting, after the last `cv.*` call. Never store `mat.data` references.
5. Never post a `cv.Mat` through `postMessage`. Post copied pixel buffers instead.
6. 🔎 The heap starts at 128 MiB and can grow to a hard cap of 1 GiB. 🧮 A 12 MP image costs about 250 MB per pass, so **downscale uploads** (long edge ≈1280–1600 px, ⚠️ tune by measurement).

## Leak detection
- Log `cv.HEAPU8.length` after each job in development. It must level off after warm-up. 🔎 `cv.HEAPU8` is exposed in this build (`knowledge/opencv-js-expert/examples/03-mat-cleanup-heap`).
- Soak test (`qa-test-engineer` owns it): 🔎 verified. At 1600×1200, 200 threshold jobs left the heap flat at 134,217,728 B (`tests/worker.test.mjs` W10, `tests/report.md`). A 30 s slider drag in the real app (`tests/TEST-PLAN.md` M3) is still planned.
- Chrome Task Manager for live memory. In DevTools → Memory → Allocation sampling, choose the **worker** as the target.
- 🔎 (run, Step 7) `cv.Mat.prototype[Symbol.dispose]` is **not** set at runtime in this build (the source's assignment runs before `cv.Mat` exists). Never use `using`; always `try/finally`. See `knowledge/opencv-js-expert/examples/03-mat-cleanup-heap`.

## Recovery
On out-of-memory or repeated errors: `worker.terminate()`, create a new worker, re-send the current image. This frees the whole heap.
