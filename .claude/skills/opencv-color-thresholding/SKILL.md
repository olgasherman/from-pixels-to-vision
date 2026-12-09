---
name: opencv-color-thresholding
description: OpenCV.js 4.13.0 color science for this app. Covers RGBA vs BGR channel order, RGB to HSV conversion, OpenCV HSV ranges (H 0-179), inRange masks, red hue wrap-around, isolating colors with bitwise_and and coverage with countNonZero. Use for any color conversion, threshold, mask or explanation of the math.
user-invocable: false
---

# OpenCV.js color conversion and HSV thresholding

Research: `docs/01-opencv-js.md` (all sections).

## Non-negotiable rules
1. **Browser pixels are RGBA** (`CV_8UC4`). ✅ `cv.imread` and `cv.matFromImageData` return RGBA, not BGR.
2. To **show BGR** (learning step 1), convert explicitly: `cv.cvtColor(rgba, bgr, cv.COLOR_RGBA2BGR)`.
3. For HSV, use `COLOR_RGBA2RGB` → `COLOR_RGB2HSV`. **Never** apply `COLOR_BGR2HSV` to RGB data: red becomes blue and H shifts by 120.
4. **8-bit HSV ranges: H 0–179 (half-degrees), S 0–255, V 0–255.** ✅ Show degrees (H×2) and percentages (S, V ÷ 255 × 100) next to the OpenCV values.
5. Do not use the `*_HSV_FULL` codes.
6. **Grays have no hue** (H = 0 when R = G = B). Because H = 0, a red hue range with S min 0 **also selects** white, gray and black (🔎 Iris M2). Separate them with saturation: whites and grays have low S, darks have low V. At S 0 with full V the color is **white**, not gray (🔎 Iris M1: `hsvToColor([15,0,255])` → 255,255,255; `[15,0,128]` → 128,128,128).
7. **Red wraps around** (≈0–10 and ≈170–179). Build two `inRange` masks and combine them with `cv.bitwise_or`. A single range with `lowH > highH` selects nothing.

## Pipeline (step 5)
```text
rgba = cv.matFromImageData({width,height,data})      // CV_8UC4
cvtColor(rgba, rgb, COLOR_RGBA2RGB); cvtColor(rgb, hsv, COLOR_RGB2HSV)
inRange(hsv, lowMat, highMat, mask)                  // mask CV_8UC1, 255 = selected
[wrap] inRange(hsv, low2, high2, mask2); bitwise_or(mask, mask2, mask)
isolated = cv.Mat.zeros(rows, cols, CV_8UC4); bitwise_and(rgba, rgba, isolated, mask)
coverage% = countNonZero(mask) / (rows*cols) * 100
```
- ✅ Bounds are full-size Mats: `new cv.Mat(rows, cols, hsv.type(), [h, s, v, 0])`. Reuse them while the image size stays the same. 🔎 `cv.Scalar` bounds throw a `BindingError` in 4.13.0 (run, Iris and Felix; `docs/01 §1.5`): never pass `Scalar` to `inRange`. Pattern: `site/js/worker/processing.js`.
- Unselected pixels in `isolated` have alpha 0. Show it over a checkerboard.
- Cache `hsv` between slider moves. Each move only redoes `inRange`, `bitwise_and` and `countNonZero`.
- Steps 1–4 use the same functions on a **1×1 Mat** (a single pixel).

## Reference colors (test fixtures, 🧮 derived from the formula, ⚠️ confirm at runtime)
| Color | RGB | BGR | HSV (OpenCV) |
|---|---|---|---|
| Red | 255,0,0 | 0,0,255 | 0,255,255 |
| Orange | 255,128,0 | 0,128,255 | ≈15,255,255 |
| Yellow | 255,255,0 | 0,255,255 | 30,255,255 |
| Green | 0,255,0 | 0,255,0 | 60,255,255 |
| Cyan | 0,255,255 | 255,255,0 | 90,255,255 |
| Blue | 0,0,255 | 255,0,0 | 120,255,255 |
| Magenta | 255,0,255 | 255,0,255 | 150,255,255 |
| White / Gray / Black | 255 / 128 / 0 ×3 | same | 0,0,255 / 0,0,128 / 0,0,0 |

## Explaining it to students
- Say "OpenCV stores hue in half-degrees so it fits in one byte (0–255)". That is accurate, and simpler than the formula.
- A mask pixel is **255 (selected) or 0 (not selected)**. Coverage is the share of 255s.
- In step 4, keep the pixel fixed and change only the rule, so students see that thresholding is a yes/no test applied to every pixel.
