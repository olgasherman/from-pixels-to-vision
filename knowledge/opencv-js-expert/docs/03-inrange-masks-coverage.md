# Thresholding: `inRange`, binary masks, isolation and coverage

Reference note for `opencv-js-expert`.

## Sources
| Source | Official URL | How it was read |
|---|---|---|
| Changing Colorspaces → Object tracking / `inRange` | <https://docs.opencv.org/4.13.0/db/d64/tutorial_js_colorspaces.html> | GitHub source `js_colorspaces.markdown@4.13.0` |
| Official live `inRange` example | (iframe in that tutorial) | GitHub source [`js_colorspaces_inRange.html`](https://github.com/opencv/opencv/blob/4.13.0/doc/js_tutorials/js_assets/js_colorspaces_inRange.html) |
| Arithmetic operations (bitwise with mask) | <https://docs.opencv.org/4.13.0/dd/d4d/tutorial_js_image_arithmetics.html> | GitHub source |
| Functions exported to JS | n/a | [`opencv_js.config.py@4.13.0`](https://github.com/opencv/opencv/blob/4.13.0/platforms/js/opencv_js.config.py) |
| Project research | `docs/01-opencv-js.md` §1.5–1.6 | repository |

## `cv.inRange(src, lowerb, upperb, dst)`
- ✅ Tutorial parameters: `lowerb` is the "**inclusive** lower boundary Mat of the same size as src", `upperb` the inclusive upper one, and `dst` is the "output image of the same size as src and `cv.CV_8U` type".
- A pixel is **255** if **every** channel lies within `[lower, upper]`, otherwise **0**. That is the rule taught in step 4.
- 🔎 run (example 02): full-size bound Mats, `new cv.Mat(rows, cols, hsv.type(), [h, s, v, 0])`, work. That is the pattern of the official live example and of `site/js/worker/processing.js`. 🔎 run (Foundations, Iris and Felix): `cv.Scalar` bounds **throw a `BindingError`** in OpenCV.js 4.13.0, so bounds must be full-size Mats (corrects the earlier "not tested" note; see `docs/01 §1.5`). Plain arrays are not used by the app.
- 🔎 run: `lowH > highH` selects **nothing** (0 %). It does not wrap. Wrap-around needs two calls.
- 🔎 run: the mask contains only 0 and 255, with type `CV_8UC1`.

## Red wrap-around
```js
cv.inRange(hsv, lo1, hi1, mask);     // e.g. H 0–10
cv.inRange(hsv, lo2, hi2, mask2);    // e.g. H 170–179
cv.bitwise_or(mask, mask2, mask);    // union
```

## Isolating the selected colors (the third panel in step 5)
- Start from **zeros** so that unselected pixels are transparent black: `isolated = cv.Mat.zeros(rows, cols, cv.CV_8UC4)`.
- Then `cv.bitwise_and(rgba, rgba, isolated, mask)`. Only pixels where the mask ≠ 0 are written.
- 🔎 run: unselected pixels come out as `0,0,0,0` (alpha 0), so the page background shows through. That is a design choice for Sable: on a checkerboard or neutral panel, "not selected" reads clearly.

## Coverage
- `selected = cv.countNonZero(mask)`; `coverage % = selected / (rows × cols) × 100`.
- 🔎 run: on the 100×100 fixture, blue 30.0 %, red with wrap 50.0 %, gray by low S 20.0 % (exact).
- 🧮 Coverage is computed on the **downscaled** image. Downscaling with interpolation blends edge pixels, so coverage can differ slightly from the full-size image. Report one decimal and say "about".

## Performance pattern (step 5)
- Cache the `rgba` and `hsv` Mats once per image (`set-image`). Each slider change then runs only `inRange` + `bitwise_and` + `countNonZero`.
- Create the bound Mats and the per-job outputs inside `try` and delete them in `finally`. Delete the cached Mats when a new image arrives.
