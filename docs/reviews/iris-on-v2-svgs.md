# Iris on the V2 SVGs (docs/design/assets/)

Reviewer: Iris (`opencv-js-expert`). Branch: `education-v2`. Scope: the colour-science numbers in `identity.svg`, `identity-narrow.svg`, `color-models.svg`, `pipeline.svg` and `architecture.svg`.

**Verdict: PASS, with no visible mismatches.** Every drawn colour, mask cell and printed H/S/V label agrees with the real engine. There is one wrong value in a hidden source comment (`identity.svg`, cell r2c2) plus four ±1 comment roundings. One optional nit is in `color-models.svg`.

## How it was checked
- 🔎 run: `/tmp/claude-0/s/787359972862/scratchpad/iris-v2/svgs/check-svgs.mjs` runs headless Chromium with the real engine: `site/js/vision/client.js` → `cv-worker.js` → `processing.js` → `site/vendor/opencv-4.13.0.js`. It uses the same harness as `tests/worker.test.mjs`.
- The script reads each 30 px cell `fill` straight from the SVG markup and converts it with `convert-pixel` (RGBA→RGB→HSV). It then applies the rule with `threshold-pixel`: lower `[8,100,0]`, upper `[22,255,255]`, inclusive, OpenCV H 0–179. The result is compared with the white/black cells of the drawn mask.
- For `pipeline.svg`, the script rasterizes the whole SVG at 1× and 4×. It sends panel 1 (the photo) through `set-image` + `threshold-image`, then compares the engine mask with drawn panel 4 and with isolated panel 5. Raw output: `/tmp/claude-0/s/787359972862/scratchpad/iris-v2/svgs/out.json`.

## 1. identity.svg and identity-narrow.svg
🔎 run. Engine HSV per cell and the mask result (E = engine, D = drawn):

| Cell | Hex | Engine HSV | E | D | Cell | Hex | Engine HSV | E | D |
|---|---|---|---|---|---|---|---|---|---|
| r0c0 (C) | #00dc00 | 60,255,220 | 0 | 0 | r2c3 | #be5622 | 10,**209**,190 | 255 | 255 |
| r0c1 | #e6d817 | 28,**229**,230 | 0 | 0 | r2c4 | #5280dc | 110,160,220 | 0 | 0 |
| r0c2 | #f06e18 | 12,230,240 | 255 | 255 | r3c0 | #8c8c8c | 0,0,140 | 0 | 0 |
| r0c3 (A) | #ff8000 | 15,255,255 | 255 | 255 | r3c1 | #f0d134 | 25,200,240 | 0 | 0 |
| r0c4 | #1dc6d2 | 92,220,210 | 0 | 0 | r3c2 | #e66b00 | 14,255,230 | 255 | 255 |
| r1c0 | #d71515 | 0,230,215 | 0 | 0 | r3c3 | #faa84a | 16,180,250 | 255 | 255 |
| r1c1 | #dc7752 | 8,160,220 | 255 | 255 | r3c4 | #29a5be | 95,200,190 | 0 | 0 |
| r1c2 | #c8890c | 20,240,200 | 255 | 255 | r4c0 | #f5f5f5 | 0,0,245 | 0 | 0 |
| r1c3 | #e69e32 | 18,200,230 | 255 | 255 | r4c1 | #c81c38 | 175,**219**,200 | 0 | 0 |
| r1c4 | #1c1cc8 | 120,**219**,200 | 0 | 0 | r4c2 | #32a01c | 55,210,160 | 0 | 0 |
| r2c0 | #43c800 | 50,255,200 | 0 | 0 | r4c3 (B) | #ffe1c3 | 15,60,255 | 0 | 0 |
| r2c1 | #ebc96a | 22,140,235 | 255 | 255 | r4c4 | #464646 | 0,0,70 | 0 | 0 |
| r2c2 | #c81cc8 | 150,**219**,200 | 0 | 0 | | | | | |

- Mask: **25 of 25 cells match**, and **9 of 25 are selected** (36 %), in both files.
- Boundary cells behave as intended. r1c1 is at H 8 and r2c1 at H 22: both are selected, because `inRange` is inclusive. r3c1 at H 25 is not selected. B (r4c3) has the right hue but fails on S 60 < 100. The grays and white (H 0, S 0) fail on both hue and saturation.
- Printed labels: A `H 15 S 255 V 255`, B `H 15 S 60 V 255` and C `H 60 S 255 V 220` equal the engine values. The A/B/C markers sit over the correct cells (r0c3, r4c3, r0c0) in both the pixel grid and the mask grid, in both files.
- `identity-narrow.svg`: the 25 hex values (the script checked the order) and the mask are identical to the wide file. The labels and the rule text are identical. The hex table in its comment matches the drawn cells.

### Fixes (comment only, nothing visible changes)
In the `identity.svg` header comment ("Intended HSV of each cell"):
| Cell | Comment says | Engine | Fix |
|---|---|---|---|
| r2c2 | `H150 S200 V200 => #c81cc8` | 150,**219**,200 | **Change the comment to `S219`**, or change the hex to `#c82bc8` if S 200 is wanted (🧮 min = 200 − 200·200/255 ≈ 43 = 0x2b; ⚠️ re-run the script to confirm). The mask result is the same either way, because H 150 fails. |
| r0c1 | S230 | 229 | `S229` |
| r1c4 | S220 | 219 | `S219` |
| r2c3 | S210 | 209 | `S209` |
| r4c1 | S220 | 219 | `S219` |
The comment claims "each hue was re-derived from the hex (within 1)". That holds for every H. For S it holds everywhere except r2c2 (off by 19).

## 2. color-models.svg
🔎 run: `convert-pixel [255,128,0]` → BGR **0,128,255**, HSV **15,255,255**. RGB 255,128,0 = `#ff8000`. RGBA 255,128,0,255 is correct, and "OpenCV: H 0–179" is correct. All four panels are correct, so the "PLACEHOLDER NUMBERS, Iris to confirm" note can be removed.
- Optional nit: the lower half of the RGBA swatch uses `fill-opacity="0.5"` but is captioned "A 128". 🧮 0.5 × 255 = 127.5, while A 128 = 128/255 ≈ 0.502. For an exact match, use `fill-opacity="0.502"`. It is visually identical, so this is not a blocker.

## 3. pipeline.svg
🔎 run, scene colours:
| Shape | Hex | Engine HSV | Rule result |
|---|---|---|---|
| Orange circle | #ff8000 | 15,255,255 | 255 (selected) |
| Green ellipse | #1fa84a | 69,208,168 | 0 (hue) |
| Blue rectangle | #2a5bd7 | 111,205,215 | 0 (hue) |
| Gray background | #cfcfcf | 0,0,207 | 0 (hue and saturation) |
- Panel 2 (`H 15 S 255 V 255`) equals the circle's engine HSV. The comment's "about H 69" and "about H 111" are correct.
- 🔎 run, mask: on the rasterized photo panel, the engine mask agrees with drawn panel 4 on **99.95 %** of pixels inside the frame at 4×. The remainder is anti-aliased circle edge. The 2 px gray frame stroke was excluded because it is decoration, not image. The isolated panel 5 keeps only orange where the engine mask is 255 (99.9 % agreement).
- Coverage: 🧮 π·18²/(96·64) = **16.57 %**. 🔎 Engine `countNonZero` on the rasterized photo gives 16.86 % at 1× (1036 / 6144 px; anti-aliased edges count) and 16.59 % at 4×. The bar fill is 20/120 = **16.67 %**. **"About 17 %" is confirmed.**
- No number contradicts the drawing. "RGBA → RGB → HSV" and "white 255, black 0" match the engine pipeline.

## 4. architecture.svg
The only colour-science text is "convert, threshold, mask" and "image data + rule". Both are accurate. It uses neutral colours only, and nothing needs fixing.

## Not a defect (for Sable's awareness)
- The "Vision" eye's iris is `#00dc00`, the colour of pixel C, which the rule does **not** select. The figure states no number about it, so nothing contradicts. If anyone reads the eye as "what was seen", a reader could expect orange. This is an art decision for Sable and Wren, not a correctness issue.
