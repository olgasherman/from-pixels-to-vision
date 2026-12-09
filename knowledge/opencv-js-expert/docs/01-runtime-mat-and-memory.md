# OpenCV.js runtime, `cv.Mat` and memory

Reference note for `opencv-js-expert`. Labels follow the `evidence-based-docs` skill: ✅ official docs, 🔎 source read or code run, 🧮 derived, ⚠️ assumption.

## Sources
| Source | Official URL | How it was read |
|---|---|---|
| Using OpenCV.js (4.13.0) | <https://docs.opencv.org/4.13.0/d0/d84/tutorial_js_usage.html> | GitHub source [`js_usage.markdown@4.13.0`](https://github.com/opencv/opencv/blob/4.13.0/doc/js_tutorials/js_setup/js_usage/js_usage.markdown); docs.opencv.org was blocked from this environment |
| Basic Operations on Images | <https://docs.opencv.org/4.13.0/de/d06/tutorial_js_basic_ops.html> | GitHub source `js_basic_ops.markdown@4.13.0` |
| Emscripten `Module` object | <https://emscripten.org/docs/api_reference/module.html> | GitHub source [`module.rst`](https://github.com/emscripten-core/emscripten/blob/main/site/source/docs/api_reference/module.rst) |
| Embind memory management | <https://emscripten.org/docs/porting/connecting_cpp_and_javascript/embind.html#memory-management> | GitHub source `embind.rst` |
| The prebuilt `opencv.js` 4.13.0 | <https://docs.opencv.org/4.13.0/opencv.js> | The file itself (SHA-256 `63366510…8aa0`), run in headless Chromium |
| Project research | `docs/01-opencv-js.md` §1.1–1.2, §1.7–1.8; `docs/02-webassembly-web-workers.md` §2.6 | repository |

## Loading
- ✅ Using OpenCV.js: the prebuilt script can be downloaded from `https://docs.opencv.org/{VERSION}/opencv.js`.
- 🔎 The 4.13.0 file is a **single file with the WebAssembly embedded** as base64. It makes no `.wasm` request (`docs/02 §2.2`). It is 10,964,323 bytes.
- ✅ Emscripten `module.rst`: `Module.onRuntimeInitialized` is called when the runtime is fully initialized. Define it on `self.Module` **before** `importScripts()`.
- 🔎 run (`webassembly-expert` example 02): it fires **once**, after about 350 ms on a local server. The global `cv` is a *thenable*, not a `Promise`, and `await cv` never settles. **Use `onRuntimeInitialized`, never `await cv`.**

## `cv.Mat` essentials
| Need | Call | Notes |
|---|---|---|
| Empty Mat to receive output | `new cv.Mat()` | Functions allocate it |
| Sized, typed Mat | `new cv.Mat(rows, cols, cv.CV_8UC4)` | Browser pixels are 4 channels × 8-bit (RGBA) |
| Filled with a value | `new cv.Mat(rows, cols, type, [v0, v1, v2, v3])` or `cv.Mat.zeros(rows, cols, type)` | 🔎 the scalar-array constructor works (examples 02 and 03) |
| From canvas pixels | `cv.matFromImageData(imageData)` or `mat.data.set(rgbaBytes)` | 🔎 `matFromImageData` is in `helpers.js`; it needs an `ImageData`-like `{width, height, data}` |
| Read pixels | `mat.data` (`Uint8Array` view into the Wasm heap) | **A view, not a copy.** Copy it before posting or before the heap can grow |
| Type check | `mat.type() === cv.CV_8UC1` | Masks are `CV_8UC1` |

## Memory rules
- ✅ Embind: objects created from JS must be freed explicitly with `.delete()`. There is no garbage collection of the C++ object.
- 🔎 Build flags: the heap starts at **128 MiB** (`TOTAL_MEMORY=134217728`) and can grow to **1 GiB** (`docs/01 §1.7`). 🔎 run: `cv.HEAPU8.length === 134217728` after init (example 03).
- 🔎 run (example 03): with `delete()` in `finally`, the heap stays flat over repeated 512×512 jobs, including jobs that throw. Without it, the heap grows. 🔎 run (Quinn, `tests/worker.test.mjs` W10, `tests/report.md`): the real worker at 1600×1200 over 200 threshold jobs kept the heap flat at 134,217,728 B.
- 🔎 run (Step 7 correction): `cv.Mat.prototype[Symbol.dispose]` is **not** set at runtime, so `using` declarations do not free Mats. Use `try…finally`.
- 🔎 MDN `Memory.grow()`: "Every call to `grow` will detach any references to the old `buffer`." So a saved `mat.data` view can become empty after a later allocation. **Copy, then post.**

## Pattern
```js
let src = null, dst = null;
try {
  src = new cv.Mat(h, w, cv.CV_8UC4); src.data.set(rgba);
  dst = new cv.Mat(); cv.cvtColor(src, dst, cv.COLOR_RGBA2BGR);
  return new Uint8Array(dst.data);           // copy out of the Wasm heap
} finally {
  if (src) src.delete(); if (dst) dst.delete();
}
```
Tested in `../examples/01-pixel-bgr-hsv/worker.js` and `../examples/03-mat-cleanup-heap/worker.js`.
