# Color spaces: RGBA, BGR, HSV and OpenCV's 8-bit ranges

Reference note for `opencv-js-expert`.

## Sources
| Source | Official URL | How it was read |
|---|---|---|
| Color conversions (formulas) | <https://docs.opencv.org/4.13.0/de/d25/imgproc_color_conversions.html> | GitHub source [`modules/imgproc/doc/colors.markdown@4.13.0`](https://github.com/opencv/opencv/blob/4.13.0/modules/imgproc/doc/colors.markdown) |
| Changing Colorspaces (JS tutorial) | <https://docs.opencv.org/4.13.0/db/d64/tutorial_js_colorspaces.html> | GitHub source `js_colorspaces.markdown@4.13.0` |
| Getting Started with Images (`imread` returns RGBA) | <https://docs.opencv.org/4.13.0/df/d24/tutorial_js_image_display.html> | GitHub source |
| MDN `getImageData()` / `ImageData()` | <https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/getImageData>, <https://developer.mozilla.org/en-US/docs/Web/API/ImageData/ImageData> | mdn/content source |
| Project research | `docs/01-opencv-js.md` §1.3–1.4 | repository |

## Channel order
- ✅ MDN `ImageData`: the default format is `"rgba-unorm8"`, "RGBA with 8 bit per component … using a `Uint8ClampedArray`". **Browser pixels are R, G, B, A.**
- ✅ OpenCV's C++ convention is BGR, and `cv.imread` in OpenCV.js returns RGBA (`docs/01 §1.3`).
- To **show** BGR for step 1: `cv.cvtColor(rgba, bgr, cv.COLOR_RGBA2BGR)`.
- To get HSV: `RGBA2RGB`, then `RGB2HSV`. 🔎 run: `BGR2HSV` applied to RGB data turns red (255, 0, 0) into **H = 120**, which is blue (example 01). That is the classic bug.

## HSV in 8-bit OpenCV
- ✅ colors.markdown, RGB↔HSV: V = max(R,G,B); S = (V − min)/V (0 if V = 0); H in degrees from the max channel. "8-bit images: V ← 255V, S ← 255S, H ← H/2 (to fit to 0 to 255)".

| Channel | OpenCV 8-bit range | Human unit | Convert for display |
|---|---|---|---|
| H | **0–179** | 0–358° | degrees = H × 2 |
| S | 0–255 | 0–100 % | % = S / 255 × 100 |
| V | 0–255 | 0–100 % | % = V / 255 × 100 |

## Verified reference table (🔎 run in Chromium, `../examples/01-pixel-bgr-hsv`)
| Name | RGB | BGR | HSV |
|---|---|---|---|
| red | 255,0,0 | 0,0,255 | 0,255,255 |
| orange | 255,128,0 | 0,128,255 | **15**,255,255 |
| yellow | 255,255,0 | 0,255,255 | 30,255,255 |
| green | 0,255,0 | 0,255,0 | 60,255,255 |
| cyan | 0,255,255 | 255,255,0 | 90,255,255 |
| blue | 0,0,255 | 255,0,0 | 120,255,255 |
| magenta | 255,0,255 | 255,0,255 | 150,255,255 |
| dark red | 128,0,0 | 0,0,128 | 0,255,128 |
| pink | 255,128,128 | 128,128,255 | 0,**127**,255 |
| white | 255,255,255 | 255,255,255 | 0,0,255 |
| gray | 128,128,128 | 128,128,128 | 0,0,128 |
| black | 0,0,0 | 0,0,0 | 0,0,0 |

## Teaching facts that must stay accurate
- **Red wraps around**: hues near 0 and near 179 are both red. One range misses half of the reds (🔎 example 02: 40 % with one range, 50 % with two).
- **Grays, white and black have no meaningful hue.** OpenCV reports H = 0, the same as red, so hue alone can't tell them apart from red: a red hue range with S min 0 **selects** white, gray and black too (🔎 Iris M2, `docs/reviews/iris-on-wren-copy.md`). Saturation separates them (🔎 example 02: low S selects the 20 % gray).
- At S 0 with full V the color is **white**, not gray; gray needs a lower V (🔎 Iris M1: `hsvToColor([15,0,255])` → 255,255,255, `[15,0,128]` → 128,128,128).
- HSV in OpenCV is **not** the same scale as CSS `hsl()`, which uses 0–360 and percentages, and HSL ≠ HSV. Label units everywhere.
