# 1. OpenCV.js for Color Representation and HSV Thresholding

Scope: the OpenCV.js functions the five learning steps need. That means loading an image, converting color spaces, HSV thresholding, building a mask, isolating the selected colors and computing coverage. Also covered: library initialization, channel order and HSV value ranges.

Labels: ✅ Verified (docs) · 🔎 Verified (source) · 🧮 Derived · ⚠️ Assumption. See the [README](README.md#evidence-labels-used-in-every-file).

## Sources

| Source | URL | Read from |
|---|---|---|
| OpenCV.js tutorials root (4.13.0) | <https://docs.opencv.org/4.13.0/d5/d10/tutorial_js_root.html> | [`doc/js_tutorials/js_tutorials.markdown@4.13.0`](https://github.com/opencv/opencv/blob/4.13.0/doc/js_tutorials/js_tutorials.markdown) |
| Using OpenCV.js | <https://docs.opencv.org/4.13.0/d0/d84/tutorial_js_usage.html> | [`js_setup/js_usage/js_usage.markdown`](https://github.com/opencv/opencv/blob/4.13.0/doc/js_tutorials/js_setup/js_usage/js_usage.markdown) |
| Getting Started with Images | <https://docs.opencv.org/4.13.0/df/d24/tutorial_js_image_display.html> | [`js_gui/js_image_display/js_image_display.markdown`](https://github.com/opencv/opencv/blob/4.13.0/doc/js_tutorials/js_gui/js_image_display/js_image_display.markdown) |
| Basic Operations on Images | <https://docs.opencv.org/4.13.0/de/d06/tutorial_js_basic_ops.html> | [`js_core/js_basic_ops/js_basic_ops.markdown`](https://github.com/opencv/opencv/blob/4.13.0/doc/js_tutorials/js_core/js_basic_ops/js_basic_ops.markdown) |
| Changing Colorspaces | <https://docs.opencv.org/4.13.0/db/d64/tutorial_js_colorspaces.html> | [`js_imgproc/js_colorspaces/js_colorspaces.markdown`](https://github.com/opencv/opencv/blob/4.13.0/doc/js_tutorials/js_imgproc/js_colorspaces/js_colorspaces.markdown) |
| Arithmetic Operations (bitwise) | <https://docs.opencv.org/4.13.0/dd/d4d/tutorial_js_image_arithmetics.html> | [`js_core/js_image_arithmetics/js_image_arithmetics.markdown`](https://github.com/opencv/opencv/blob/4.13.0/doc/js_tutorials/js_core/js_image_arithmetics/js_image_arithmetics.markdown) |
| Color conversions (RGB ↔ HSV formula) | <https://docs.opencv.org/4.13.0/de/d25/imgproc_color_conversions.html> | [`modules/imgproc/doc/colors.markdown`](https://github.com/opencv/opencv/blob/4.13.0/modules/imgproc/doc/colors.markdown) |
| inRange live example | (iframe in the Changing Colorspaces tutorial) | [`js_assets/js_colorspaces_inRange.html`](https://github.com/opencv/opencv/blob/4.13.0/doc/js_tutorials/js_assets/js_colorspaces_inRange.html) |
| JS helper functions (`imread`, `imshow`, `matFromImageData`) | n/a | [`modules/js/src/helpers.js`](https://github.com/opencv/opencv/blob/4.13.0/modules/js/src/helpers.js) |
| Functions exported to JS | n/a | [`platforms/js/opencv_js.config.py`](https://github.com/opencv/opencv/blob/4.13.0/platforms/js/opencv_js.config.py) |
| Build flags (memory, single file) | n/a | [`modules/js/CMakeLists.txt`](https://github.com/opencv/opencv/blob/4.13.0/modules/js/CMakeLists.txt), [`platforms/js/build_js.py`](https://github.com/opencv/opencv/blob/4.13.0/platforms/js/build_js.py) |
| Official prebuilt `opencv.js` | <https://docs.opencv.org/4.13.0/opencv.js> | `js/bin/opencv.js` inside [`opencv-4.13.0-docs.zip`](https://github.com/opencv/opencv/releases/tag/4.13.0) |
| Emscripten Embind memory management | <https://emscripten.org/docs/porting/connecting_cpp_and_javascript/embind.html#memory-management> | [`embind.rst`](https://github.com/emscripten-core/emscripten/blob/main/site/source/docs/porting/connecting_cpp_and_javascript/embind.rst) |

---

## 1.1 Getting the library

- ✅ **Verified (docs):** "You can get a copy of `opencv.js` from `opencv-{VERSION_NUMBER}-docs.zip` in each release, or simply download the prebuilt script from the online documentations at `https://docs.opencv.org/{VERSION_NUMBER}/opencv.js`" (Using OpenCV.js).
- 🔎 **Verified (source):** the 4.13.0 build in the release archive is **one file of 10,964,323 bytes (about 10.5 MiB)**. SHA-256: `63366510248adf3a7eddf3e793dd825404efb7df3749f4d6f8557c7fa4ca8aa0`. Gzip level 9 brings it to about **3.54 MB** (3,543,358 bytes).
- 🔎 **Verified (source):** the WebAssembly binary is **embedded in the JS file** as a `data:application/octet-stream;base64,...` URI. This comes from the default `-s SINGLE_FILE=1` in `build_js.py`, which is off only with `--disable_single_file`. **There is no separate `.wasm` file to serve**, which matters for [Netlify MIME types](04-netlify-deployment.md).
- 🔎 **Verified (source):** the file is a UMD wrapper with explicit branches for AMD, CommonJS/Node, `window`, and **Web Worker** (`typeof importScripts === 'function'` → `root.cv = factory()`). It can be loaded with `importScripts()` in a classic worker.
- ⚠️ **Assumption:** the `opencv.js` served at `docs.opencv.org/4.13.0/opencv.js` is the same bytes as the file in the release zip. The zip holds two identical-size copies (`doc/doxygen/html/opencv.js` and `js/bin/opencv.js`). **Recommendation:** self-host the copy from the release zip and record its SHA-256. Do not hot-link docs.opencv.org.

## 1.2 Initialization (knowing when `cv` is ready)

- ✅ **Verified (docs):** the tutorial page registers an Emscripten callback before loading the script:

  ```js
  var Module = {
    // https://emscripten.org/docs/api_reference/module.html#Module.onRuntimeInitialized
    onRuntimeInitialized() { document.getElementById('status').innerHTML = 'OpenCV.js is ready.'; }
  };
  ```
  ```html
  <script async src="opencv.js" type="text/javascript"></script>
  ```
- ✅ **Verified (docs):** the tutorial also says "The promise-typed `cv` object should be unwrap with `await` operator" and uses `cv = (cv instanceof Promise) ? await cv : cv;`.
- 🔎 **Verified (source):** in the **4.13.0 prebuilt file**, the factory ends with `if (typeof Module === 'undefined') Module = {}; return cv(Module);`. So:
  1. A global `Module` object defined **before** the script loads is used as the module, and its `onRuntimeInitialized` is called. OpenCV wraps it to keep your callback and then patch `Mat.clone`.
  2. The value returned is the Emscripten `Module` object, **not a native `Promise`**. It has a legacy `Module["then"] = function(func){ ... func(Module) ... return Module }`.
- ⚠️ **Assumption, test first:** `cv instanceof Promise` is therefore `false` for this build, and the tutorial's `await` branch is skipped. Do **not** `await cv` directly either. Its `then` passes back an object that itself has `then`, and older Emscripten builds are known to make `await` loop forever on that pattern.
- **Recommendation:** rely only on `Module.onRuntimeInitialized` (inside the worker, see [02](02-webassembly-web-workers.md#24-loading-opencvjs-once-in-a-worker)). Treat "ready" as a message the worker posts to the UI.

## 1.3 Channel order: what "BGR" means in a browser

- ✅ **Verified (docs):** "Because canvas only support 8-bit RGBA image with continuous storage, the cv.Mat type is cv.CV_8UC4. It is different from native OpenCV because images returned and shown by the native **imread** and **imshow** have the channels stored in BGR order." (Getting Started with Images)
- ✅ **Verified (docs):** `cv.imread(imageSource)` returns a "mat with channels stored in RGBA order".
- 🔎 **Verified (source):** `cv.matFromImageData(imageData)` creates `new cv.Mat(h, w, cv.CV_8UC4)` and copies `imageData.data` into it, so the result is RGBA.

**What this means for teaching steps 1–2.** Native (Python/C++) OpenCV stores BGR. In the browser, everything starts as **RGBA**. To show students real BGR numbers, convert explicitly:

```js
cv.cvtColor(rgba, bgr, cv.COLOR_RGBA2BGR);   // 4 → 3 channels, R and B swapped, alpha dropped
```

🧮 **Derived:** the classic bug is passing RGB data to a `BGR2…` code. OpenCV then reads R as B, so **red is treated as blue** and the hue moves by 120 (pure red gives H = 120 instead of 0). The app should use `COLOR_RGB2HSV` on RGB data, or `COLOR_BGR2HSV` on BGR data, and never mix them. This mistake is also worth showing on purpose as a teaching moment.

## 1.4 HSV numerical ranges

- ✅ **Verified (docs), color conversions page, "RGB ↔ HSV":** R, G, B are scaled to 0–1, V = max(R,G,B), S = (V − min)/V, and H (0–360°) comes from whichever channel is the maximum. Then: "8-bit images: V ← 255V, S ← 255S, H ← H/2 (to fit to 0 to 255)".
- 🧮 **Derived:** for `CV_8U` images, **H ∈ [0, 179], S ∈ [0, 255], V ∈ [0, 255]**. Hue is stored as half-degrees.
- ✅ **Verified (docs):** "32-bit images: H, S, and V are left as is", so float images use H 0–360 and S, V 0–1.
- ✅ **Verified (docs):** the color conversions page also lists `COLOR_BGR2HSV_FULL`/`COLOR_RGB2HSV_FULL`. ⚠️ **Assumption:** these scale H to 0–255 for 8-bit images, as in native OpenCV. **Recommendation:** do not use them. Students will compare with tutorials and online pickers that use 0–179 or 0–360.

**Teaching implication for step 3:** the UI should show both the OpenCV value (H 0–179) and the familiar degree value (H × 2), because color pickers on the web use 0–360° and 0–100%.

### HSV reference table (Derived)

🧮 Computed by hand from the documented formula. These have not been run. Use them as **test cases** in the build phase. Values are 8-bit OpenCV (H 0–179).

| Color | RGB | BGR | HSV (OpenCV 8-bit) | Hue in degrees |
|---|---|---|---|---|
| Red | 255, 0, 0 | 0, 0, 255 | 0, 255, 255 | 0° |
| Orange | 255, 128, 0 | 0, 128, 255 | ≈15, 255, 255 | ≈30° |
| Yellow | 255, 255, 0 | 0, 255, 255 | 30, 255, 255 | 60° |
| Green | 0, 255, 0 | 0, 255, 0 | 60, 255, 255 | 120° |
| Cyan | 0, 255, 255 | 255, 255, 0 | 90, 255, 255 | 180° |
| Blue | 0, 0, 255 | 255, 0, 0 | 120, 255, 255 | 240° |
| Magenta | 255, 0, 255 | 255, 0, 255 | 150, 255, 255 | 300° |
| Dark red | 128, 0, 0 | 0, 0, 128 | 0, 255, 128 | 0° |
| Pink | 255, 128, 128 | 128, 128, 255 | 0, ≈127, 255 | 0° |
| White | 255, 255, 255 | 255, 255, 255 | 0, 0, 255 | undefined (H = 0) |
| Gray | 128, 128, 128 | 128, 128, 128 | 0, 0, 128 | undefined (H = 0) |
| Black | 0, 0, 0 | 0, 0, 0 | 0, 0, 0 | undefined (H = 0) |

✅ The docs say H = 0 "if R = G = B". This is a good teaching point: grays have **no meaningful hue**, so a hue-only rule cannot select white, gray or black. A low-S rule (whites/grays) or a low-V rule (darks) is needed.

~~⚠️ Assumption~~ → 🔎 **Verified (run, Step 7, Chromium):** orange is exactly 15, 255, 255 and pink is 0, **127**, 255; all 12 rows match (`knowledge/opencv-js-expert/examples/01-pixel-bgr-hsv`). Original note: the exact rounding for ≈ values (for example orange H = 15 and pink S = 127 or 128) must be checked at runtime.

### Hue wrap-around for red (Derived)

🧮 Red sits at both ends of the hue circle (H ≈ 0–10 **and** ≈ 170–179). One `inRange` with `lowH > highH` selects nothing. Selecting red needs **two masks combined with `cv.bitwise_or`**. ✅ `bitwise_or` is in the exported function list (`opencv_js.config.py`). The UI can either handle wrap-around for the student or show it as an explicit teaching moment in step 4. Decide this in design.

## 1.5 Function reference for the pipeline

🔎 All of these appear in the 4.13.0 export list (`opencv_js.config.py`): `cvtColor`, `inRange`, `bitwise_and`, `bitwise_or`, `bitwise_not`, `countNonZero`.

| Purpose | Function | Notes |
|---|---|---|
| Image → Mat (main thread) | `cv.imread(imgOrCanvas)` | ✅ Returns RGBA `CV_8UC4`. 🔎 Uses `document.getElementById`/`document.createElement('canvas')`, so it **does not work in a Web Worker**. |
| Pixels → Mat (worker-safe) | `cv.matFromImageData(imageData)` | 🔎 Needs only `.width`, `.height` and `.data`, so a plain object with a `Uint8ClampedArray` works. ⚠️ Assumption: a plain object (not a real `ImageData`) is accepted, which the source suggests. |
| Mat → canvas (main thread) | `cv.imshow(canvas, mat)` | ✅ 8-bit is shown as is. 🔎 DOM-dependent, so not usable in a worker. In a worker, send `mat.data` back and use `new ImageData(...)` + `putImageData` on the main thread. |
| RGBA → RGB / BGR | `cv.cvtColor(src, dst, cv.COLOR_RGBA2RGB)` / `COLOR_RGBA2BGR` | ✅ `cvtColor(src, dst, code, dstCn = 0)` |
| RGB → HSV | `cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV)` | ✅ 3-channel input. ⚠️ Feeding 4-channel RGBA straight to `RGB2HSV` is expected to throw, so drop alpha first. |
| Threshold → mask | `cv.inRange(src, lowerb, upperb, dst)` | ✅ "inclusive lower boundary Mat of the same size as src" … "output image of the same size as src and cv.CV_8U type". The mask is 255 for selected pixels and 0 for the rest. |
| Isolate selected colors | `cv.bitwise_and(src, src, dst, mask)` | ✅ Bitwise ops are "highly useful while extracting any part of the image". ⚠️ Assumption: unselected pixels of a newly created `dst` become 0. **Recommendation:** start `dst` with `cv.Mat.zeros(rows, cols, type)` so it is predictable. With RGBA input, unselected pixels then have alpha 0 and show as transparent, which can be shown over a checkerboard. |
| Coverage | `cv.countNonZero(mask)` | Coverage % = `countNonZero(mask) / (mask.rows * mask.cols) * 100`. |

### Threshold bounds in JS (verified pattern)

✅ The official `inRange` example builds full-size bound Mats:

```js
let low  = new cv.Mat(src.rows, src.cols, src.type(), [0, 0, 0, 0]);
let high = new cv.Mat(src.rows, src.cols, src.type(), [150, 150, 150, 255]);
cv.inRange(src, low, high, dst);
src.delete(); dst.delete(); low.delete(); high.delete();
```

For a 3-channel HSV Mat, use `hsv.type()` (`CV_8UC3`) and `[h, s, v, 0]`. ~~⚠️ Assumption: `cv.Scalar`/arrays may also work as bounds~~ → 🔎 **Verified (run, Foundations; Iris and Felix):** passing `cv.Scalar` bounds to `cv.inRange` **throws a `BindingError`** in OpenCV.js 4.13.0. Bounds must be full-size Mats. `site/js/worker/processing.js` (`thresholdImage`) uses exactly this pattern: `new cv.Mat(rows, cols, hsv.type(), [h, s, v, 0])` for both bounds. (Relayed by the orchestrator; Theo confirmed the pattern in `processing.js` but did not re-run the failing call.) Full-size bound Mats cost memory (2 × w × h × 3 bytes), so reuse them across slider moves if the image size has not changed.

## 1.6 Reference pipeline for step 5 (design sketch, not implementation)

```text
RGBA pixels (from upload) ─matFromImageData→ rgba (CV_8UC4)
rgba ─cvtColor RGBA2RGB→ rgb (CV_8UC3) ─cvtColor RGB2HSV→ hsv (CV_8UC3)
hsv + [lowH,lowS,lowV] + [highH,highS,highV] ─inRange→ mask (CV_8UC1)
   (if red wrap: inRange twice + bitwise_or)
rgba AND rgba with mask ─bitwise_and→ isolated (CV_8UC4, alpha 0 where unselected)
coverage = countNonZero(mask) / (rows*cols)
return: mask pixels, isolated pixels, coverage → main thread
delete: rgba, rgb, hsv, low, high, mask, isolated (in finally)
```

For steps 1–4, the same functions run on a **1×1 or small swatch Mat**, so results are instant and easy to explain.

## 1.7 Image size and memory

- 🔎 **Verified (source):** `CMakeLists.txt` links with `-s TOTAL_MEMORY=128MB -s WASM_MEM_MAX=1GB -s ALLOW_MEMORY_GROWTH=1`. The prebuilt file contains `TOTAL_MEMORY=Module["TOTAL_MEMORY"]||134217728` and a maximum of `1073741824`. The heap **starts at 128 MiB and can grow to 1 GiB**.
- 🧮 **Derived:** a 12-megapixel phone photo (4000×3000) needs about 48 MB (RGBA) + 36 MB (RGB) + 36 MB (HSV) + 72 MB (two bound Mats) + 12 MB (mask) + 48 MB (isolated), roughly **250 MB per pass**, before leaks.
- **Recommendation (⚠️ value to tune):** downscale uploads to a maximum long edge of about 1280–1600 px before processing. Keep the original Blob for saving. This keeps each pass in the tens of MB and keeps slider feedback fast.

## 1.8 Memory cleanup (summary; details in [02](02-webassembly-web-workers.md#26-cvmat-lifetime-and-cleanup))

- ✅ **Verified (docs):** "You have to call delete method of cv.Mat to free memory allocated in Emscripten's heap." Also: "Don't forget to delete cv.Mat, cv.MatVector and cnt (the Mat you get from MatVector) when you don't want to use them any more."
- ✅ **Verified (Emscripten docs):** "The `try` … `finally` JavaScript construct can be used to guarantee C++ object handles are deleted for all code paths, regardless of early returns or errors thrown."
- 🔎 **Verified (run, Step 7):** in Chromium, `cv.Mat.prototype[Symbol.dispose]` is **not** set after initialization, even though `Symbol.dispose` exists (`knowledge/opencv-js-expert/examples/03-mat-cleanup-heap`). The 4.13.0 source only assigns it when `cv.Mat` already exists at that point in the script, which it does not before the runtime initializes. **Do not use `using` declarations; use `try…finally`.** (This corrects the Step 4 claim that the build "sets" it.)

## 1.9 Open questions for the build phase

1. Confirm the readiness behaviour (§1.2) in Chrome, Firefox and Safari.
2. Confirm the reference HSV table (§1.4) at runtime and add it as an automated test.
3. Decide whether step 4 teaches red wrap-around explicitly.
4. Decide the downscale limit (§1.7) after timing real photos.
