# V3 numbers, verified on the real engine (Iris, opencv-js-expert)

Branch `refinement-v3` (working tree = V1 `785ce62`), 2026-12-11.

## Method (applies to every 🔎 below)
- **Engine path:** `site/js/vision/client.js` → `site/js/worker/cv-worker.js` → `site/js/worker/processing.js` → `site/vendor/opencv-4.13.0.js`.
  - SHA-256 `63366510…8aa0`, the official 4.13.0 build.
  - Runs in headless Chromium (preinstalled Playwright) through the `tests/lib.mjs` harness (`setup` + `openHarness`). This is the same harness as `tests/worker.test.mjs`.
- **Messages used:**
  - `convert-pixel` (RGB → BGR and HSV, via `RGBA2BGR` and `RGBA2RGB` → `RGB2HSV`);
  - `hsv-to-color` (`HSV2RGB`);
  - `threshold-pixel`;
  - `set-image` and `threshold-image` (`inRange`, with two passes plus `bitwise_or` on hue wrap, then `bitwise_and` and `countNonZero`).
- **Samples:** loaded the way the app loads them: `fetch('/samples/…')` → `prepareImage()` (`site/js/image/pipeline.js`) → `set-image`.
- **Browser RGBA:** a 1×1 canvas `fillRect` + `getImageData` on the main thread. This step makes no `cv` call.
- **Script and raw data:**
  - script: `/tmp/claude-0/s/787359972862/scratchpad/iris-v3/verify-v3.mjs`;
  - raw output: `/tmp/claude-0/s/787359972862/scratchpad/iris-v3/out/results.json`;
  - mask PNGs: `/tmp/claude-0/s/787359972862/scratchpad/iris-v3/out/*.png`.
- **Run result:** no console errors, page errors or HTTP failures.
- **Engine files match V2:** `git diff education-v2 HEAD` shows no differences in `site/js/worker`, `site/js/vision`, `site/js/image`, `site/samples` or `site/vendor`. Even so, every number below was **re-run** on this branch.
- **Units:**
  - OpenCV 8-bit HSV: **H 0–179** (half-degrees; degrees = H × 2), **S and V 0–255**.
  - V1 shows S and V as % = round(value ÷ 255 × 100) (`percent255` in `site/js/steps/copy.js`).
  - The coverage percentage has one decimal (`formatPct1`).

---

## Stage 1: one pixel, three numbers

| What | Value | Label |
|---|---|---|
| BGR (255, 0, 0) on screen | **blue**: RGB (0, 0, 255) | 🔎 `convert-pixel` [0,0,255] → bgr [255,0,0] |
| Browser RGBA for that pixel | **(0, 0, 255, 255)**: R 0, G 0, B 255, Alpha 255 = fully opaque | 🔎 canvas `getImageData` |
| HSV (not shown in stage 1, for reference) | (120, 255, 255) = 240°, 100 %, 100 % | 🔎 `convert-pixel` |

Same color, three orders: **BGR (255, 0, 0)**, **RGB (0, 0, 255)** and **RGBA (0, 0, 255, 255)**.

## Stage 2: same color, two encodings

| Preset | BGR | RGB | HSV (OpenCV) | Display units | Label |
|---|---|---|---|---|---|
| Pure red | 0, 0, 255 | 255, 0, 0 | **0, 255, 255** | 0°, 100 %, 100 % | 🔎 `convert-pixel` |
| Pink | 128, 128, 255 | 255, 128, 128 | **0, 127, 255** | 0°, 50 %, 100 % | 🔎 `convert-pixel` |

**Discovery sentence:** confirmed. 🔎 (from the two rows above)
- In BGR, Blue and Green change (0 → 128). Red stays 255. "Two BGR components change" is correct.
- In HSV:
  - Hue stays 0;
  - Value stays 255;
  - only Saturation changes (255 → 127).
- "Both colors belong to the same color family" is correct: H 0 in both.

Notes on these values:
- The pink's Saturation is **127**, not 128. The formula gives (255 − 128) ÷ 255 × 255 = 127 exactly. 🧮 The screen shows 50 %.
- The wireframe's "H 0, S 127, V 255" is the pink. ✓

## Stage 3: build a color with HSV (`hsv-to-color`)

### Starting values and the main TRY IT (H 60, V 192)
| HSV | Display units | BGR | RGB | Label |
|---|---|---|---|---|
| **60, 255, 192** (start) | 120°, 100 %, 75 % | **0, 192, 0** ✓ wireframe | 0, 192, 0 | 🔎 |
| 60, **128**, 192 | 120°, 50 %, 75 % | **96, 192, 96** | 96, 192, 96 | 🔎 |
| 60, **0**, 192 | 120°, 0 %, 75 % | **192, 192, 192** (light **gray**) | 192, 192, 192 | 🔎 |

### Value toward zero (H 60, S 255)
| V | BGR | Label |
|---|---|---|
| 192 | 0, 192, 0 | 🔎 |
| 128 | 0, 128, 0 | 🔎 |
| 64 | 0, 64, 0 | 🔎 |
| 1 | 0, 1, 0 | 🔎 |
| **0** | **0, 0, 0** (black) | 🔎 |

- V 0 gives (0, 0, 0) for **every** H 0–179 at S 0, 128 and 255. 🔎 All 540 combinations were checked.
- The green component equals V at every step. This shows V = max(B, G, R).

### Optional experiment "Saturation at 50 % brightness" (H 60, V 128)
| HSV | Display units | BGR | Label |
|---|---|---|---|
| 60, 255, 128 | 120°, 100 %, 50 % | **0, 128, 0** | 🔎 |
| 60, 128, 128 | 120°, 50 %, 50 % | **64, 128, 64** | 🔎 |
| 60, 0, 128 | 120°, 0 %, 50 % | **128, 128, 128** (gray) | 🔎 |

- "Gray rather than white" is **confirmed**. At S 0, all three components equal V, which is 128.
- At S 0, every H 0–179 gives (128, 128, 128) at V 128 and (192, 192, 192) at V 192. 🔎 Both were checked for all 180 hues.

> ⚠️ **Accuracy flag for Wren (copy).** The **main** TRY IT (V 192) already ends at gray **(192, 192, 192)**, not white. Rules for the copy:
> - Copy for the main experiment must never say "S 0 gives white".
> - The optional experiment's real lesson is "**at S 0 the gray's brightness equals V**": V 192 gives a light gray, V 128 a medium gray, and V 255 white.
>
> Suggested discovery: "At zero Saturation the color is gray (128, 128, 128), darker than the gray you saw at Value 192, because Value is only 128." Only S 0 together with V 255 gives white (V2 🔎, `iris-v2-numbers.md` §3.2).

### Hue sweep at S 255, V 192 (for the slider gradient and copy)
| H | 0 | 15 | 30 | 45 | 60 | 75 | 90 | 120 | 150 | 179 |
|---|---|---|---|---|---|---|---|---|---|---|
| BGR | 0,0,192 | 0,96,192 | 0,192,192 | 0,192,96 | 0,192,0 | 96,192,0 | 192,192,0 | 192,0,0 | 192,0,192 | 6,0,192 |

All values: 🔎 `hsv-to-color`.

## Stage 4: one pixel, one rule

### The fixed pixel
| Encoding | Value | Label |
|---|---|---|
| HSV | **60, 255, 192** (120°, 100 %, 75 %) | input |
| BGR | **0, 192, 0** | 🔎 `hsv-to-color` |
| RGB | **0, 192, 0** | 🔎 `hsv-to-color` |
| Browser RGBA | 0, 192, 0, 255 | 🔎 canvas |
| Round trip HSV → BGR → HSV | **60, 255, 192, exactly** | 🔎 `hsv-to-color`, then `convert-pixel` |
| From BGR (0, 192, 0) directly | HSV 60, 255, 192 | 🔎 `convert-pixel` (the V1 stage 4 path) |

The pixel can be defined either as HSV (60, 255, 192) or as BGR (0, 192, 0). Both give identical values.

### Rule results
For every rule below:
- `threshold-pixel` gave the result shown, with inclusive bounds;
- **OpenCV `inRange`** on a 1×1 image of this pixel (`set-image` + `threshold-image`) gave the **same** mask value in all 15 cases. 🔎

| Step | Rule (min → max) | H 60 | S 255 | V 192 | Mask |
|---|---|---|---|---|---|
| Start | H 45–75, S 0–255, V 0–255 | pass | pass | pass | **255** |
| TRY IT: min H 65 | H 65–75, S 0–255, V 0–255 | **fail** (60 < 65) | pass | pass | **0** |
| TRY IT: back to 45 | H 45–75, S 0–255, V 0–255 | pass | pass | pass | **255** |
| S/V limit example | H 45–75, S 0–255, V 0–**150** | pass | pass | **fail** (192 > 150) | **0** |
| Hue wrap | min H **170**, max H **10** (covers 170–179 and 0–10) | **fail** | pass | pass | **0** |

Boundary facts for the feedback copy (all 🔎, bounds are inclusive):
- **Hue:** min H 60 → 255; min H 61 → 0; max H 60 → 255; max H 59 → 0.
- **Value:** max V 192 → 255; max V 191 → 0. Min V 193 → 0.
- **Saturation:** max S 254 → 0, because this pixel's S is 255. Min S 100 → 255.
- **Wrap that contains 60:** min H 50, max H 40 (covers 50–179 and 0–40) → 255.

Range in degrees: H 45–75 = 90°–150°. Min H 65 = 130°.

## Stage 5: from one pixel to a picture

Both samples load at **1200 × 800 = 960,000 pixels**. They are not resized (`resized: false`), so the counts are exact and reproducible. Every mask contains only the values 0 and 255. 🔎

### Headline numbers
| Sample | Rule | Selected | Total | % (1 dp) | Label |
|---|---|---|---|---|---|
| Fruit table | **V3 default** H 45–75, S 0–255, V 0–255 | **107,449** | 960,000 | **11.2 %** | 🔎 |
| Fruit table | **V1 preset** H 45–75, S 100–255, V 40–255 | **64,833** | 960,000 | **6.8 %** | 🔎 |
| Autumn garden | **V3 default** H 45–75, S 0–255, V 0–255 | **375,615** | 960,000 | **39.1 %** | 🔎 |
| Autumn garden | V1 fruit preset H 45–75, S 100–255, V 40–255 | **375,390** | 960,000 | **39.1 %** | 🔎 |
| Autumn garden | V1 garden preset H 10–20, S 150–255, V 150–255 (only if Leo keeps per-sample presets) | 181,583 | 960,000 | 18.9 % | 🔎 |

Agreement with earlier measurements:
- 107,449 matches V2's measurement.
- The V1 fruit preset is 6.7534 %, which shows as **6.8 %** at one decimal. V2's note wrote it with two decimals as 6.75 %.

### Fruit table: which pixels are selected (V3 default rule)
Regions use the scene geometry from `tools/generate-samples.mjs` (`labels.mjs`). Region edges are approximate (🧮). The counts are 🔎.

| Region | Selected / region pixels |
|---|---|
| Green fruit | 55,238 / 55,290 (99.9 %) |
| Leaves | 10,277 / 10,331 (99.5 %) |
| Gray wall | **35,497** / 361,956 (9.8 %), a fine speckle |
| White plate | **6,237** / 39,025 (16.0 %), a fine speckle |
| Table | 200 / 350,646 (0.1 %) |
| Oranges, red apples | 0 |

### Does the default rule pick up unwanted pixels?
**Yes, on Fruit table.**
- 41,934 of the 107,449 selected pixels (**39 %** of the selection, 4.4 % of the picture) lie on the gray wall, the white plate and the table. They are not green objects.
- **Why:**
  - Those surfaces are almost gray, so their Saturation is near 0, and at S ≈ 0 hue is effectively random (stage 3: "grays have no meaningful hue").
  - A tiny amount of pixel noise decides which channel is largest, so some of these pixels land in H 45–75.
  - Raising min S to 30 already removes every wall pixel (65,756 px, 6.8 %). So all of the wall speckle has S < 30. 🔎
- This answers **"Why are unwanted pixels sometimes selected?"**. Suggested copy: "Nearly gray pixels have almost no color, so their hue is unreliable. Some of them land inside your hue range. Raise the minimum Saturation to remove them."

**Autumn garden is clean with the default rule.**
- Grass: 275,296 / 277,558 (99.2 %).
- Green bushes: 100,059 / 100,151 (99.9 %).
- Unwanted: only 260 px in total (sky 21, fence 231, trunk 8, about 0.03 % of the picture).
- Orange or yellow trees and leaves: 0. 🔎

### Optional guided experiments
Each experiment starts from the default rule and changes **one** thing.

| # | Change | Selected | % | What happens | Label |
|---|---|---|---|---|---|
| A | Fruit table: raise **min S to 60** | **65,671** | **6.8 %** | The speckle on the wall and plate disappears: wall 35,497 → 0, plate 6,237 → 3. The green fruit stays whole (55,238, 99.9 %). | 🔎 |
| B | Fruit table: raise **min V to 150** (S back to 0) | **63,816** | **6.6 %** | The shaded half of each green fruit disappears: 55,238 → 18,609 (33.7 % remain). The leaves keep 34.3 %. **The wall speckle stays** (35,497), because the wall is bright. | 🔎 |
| C | **Switch to Autumn garden** (same default rule) | **375,615** | **39.1 %** | The grass and green bushes are selected with almost no unwanted pixels (260 px). | 🔎 |

Optional alternative: on Fruit table, set **min H to 65**, which echoes stage 4.
- Result: **15,254 px, 1.6 %**.
- The leaves drop to 0, and only 27.6 % of the green fruit remains.
- 🔎

Notes for the copy:
- **A and B have almost the same % (6.8 vs 6.6) but remove completely different pixels.** Tell students to compare the masks, not only the numbers. Coverage counts pixels; it does not say which pixels.
- On the garden, **min V 150** is drastic: 13,452 px, 1.4 %. The grass is dark (only 4.0 % of it remains). Do not use it as a "small tweak" example. 🔎
- On the garden, min S 60 changes almost nothing: 375,586 px, 39.1 %. 🔎

## How It Works: four shades of red

| Name | BGR | RGB | HSV (OpenCV) | Display units | Label |
|---|---|---|---|---|---|
| Pure red | 0, 0, 255 | 255, 0, 0 | **0, 255, 255** | 0°, 100 %, 100 % | 🔎 |
| Pink | 128, 128, 255 | 255, 128, 128 | **0, 127, 255** | 0°, 50 %, 100 % | 🔎 |
| Dark red | 0, 0, 128 | 128, 0, 0 | **0, 255, 128** | 0°, 100 %, 50 % | 🔎 |
| Muted dark red | 64, 64, 128 | 128, 64, 64 | **0, 128, 128** | 0°, 50 %, 50 % | 🔎 |

All four come from `convert-pixel`.
- "All four colors have the same Hue": confirmed, H = 0 for all four.
- The pink's S is **127** and the muted dark red's S is **128**. This is rounding: 127 exactly, and 127.5 rounded to 128 (🧮). Write "about half". Do not write "the same Saturation".
- The table is consistent with stage 2: the same pure red and pink values.
