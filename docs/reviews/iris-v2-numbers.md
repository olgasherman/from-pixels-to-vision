# V2 guided-learning numbers (Iris, opencv-js-expert)

All values below are **🔎 run** on our real build unless labelled otherwise: `site/js/vision/client.js` → `site/js/worker/cv-worker.js` → `site/js/worker/processing.js` → `site/vendor/opencv-4.13.0.js`, in headless Chromium, through the same harness as `tests/worker.test.mjs` (`tests/lib.mjs` `setup` + `openHarness`). Samples were loaded exactly as the app loads them: `fetch('/samples/…')` → `prepareImage()` from `site/js/image/pipeline.js` → `set-image`. No console errors.

- Script: `/tmp/claude-0/s/787359972862/scratchpad/iris-v2/verify-v2.mjs` (rules in `rules.json`, region labels in `labels.mjs`, colour-difference check in `deltaE.mjs`)
- Raw output: `/tmp/claude-0/s/787359972862/scratchpad/iris-v2/out/results.json`, plus mask PNGs in the same folder
- Units: OpenCV 8-bit HSV, **H 0–179** (half-degrees, degrees = H × 2), **S and V 0–255** (% = value ÷ 255 × 100). Swatch colours are given as RGB (what the screen shows) and BGR (what OpenCV prints).
- Wren and Leo: use the numbers verbatim. Where the brief said "about", the exact integer is given here and replaces it.

---

## 1. Introduction: one orange, four descriptions

| Encoding | Numbers |
|---|---|
| RGB | 255, 128, 0 |
| BGR | 0, 128, 255 |
| RGBA | 255, 128, 0, 255 (alpha 255 = fully opaque) |
| HSV (OpenCV) | 15, 255, 255 (30°, 100 %, 100 %) |

This is the same orange as the fixed Stage 4 pixel, so the introduction and Stage 4 match.

---

## 2. Stage 2: same colour, two encodings

### 2.1 The four brief examples (exact)

| Name | BGR | RGB | HSV | Brief said |
|---|---|---|---|---|
| Pure red | 0, 0, 255 | 255, 0, 0 | **0, 255, 255** | ✓ exact |
| Pink | 128, 128, 255 | 255, 128, 128 | **0, 127, 255** | "about (0,127,255)" → exactly 127 |
| Dark red | 0, 0, 128 | 128, 0, 0 | **0, 255, 128** | ✓ exact |
| Muted dark red | 64, 64, 128 | 128, 64, 64 | **0, 128, 128** | "about (0,128,128)" → exactly 128 |

Accuracy note for the copy: pink gives S **127** and muted dark red gives S **128**, although both are "half-way to gray". That is rounding: (255−128)/255×255 = 127 exactly, while (128−64)/128×255 = 127.5, which rounds to 128. Do not write that they have "the same" saturation; "about half" is accurate.

### 2.2 More examples where several BGR numbers change but H stays 0

| Name | BGR | RGB | HSV |
|---|---|---|---|
| Light pink | 200, 200, 255 | 255, 200, 200 | **0, 55, 255** |
| Soft pink | 180, 180, 255 | 255, 180, 180 | **0, 75, 255** |
| Gray-red (dusty rose) | 100, 100, 160 | 160, 100, 100 | **0, 96, 160** |
| Maroon | 30, 30, 90 | 90, 30, 30 | **0, 170, 90** |
| Medium red | 0, 0, 200 | 200, 0, 0 | **0, 255, 200** |

Recommended trio for the screen: **light pink (200,200,255)**, **gray-red (100,100,160)** and **maroon (30,30,90)**. All three BGR numbers differ between them, yet H is 0 in every case. Only S and V move.

Why H stays 0: whenever R is the largest component and G = B, the hue is exactly red (0). Changing the amount of gray mixed in moves S; changing the brightness moves V.

### 2.3 Real-world lighting caveat (shading shifts hue)

A red apple photographed in light and shade. Shade is not just "darker red": the light reflected from nearby surfaces tints it.

| Situation | BGR | RGB | HSV | Hue in degrees |
|---|---|---|---|---|
| Lit side | 40, 40, 220 | 220, 40, 40 | **0, 209, 220** | 0° |
| Shaded side, warm bounce light from a table | 20, 30, 120 | 120, 30, 20 | **3, 213, 120** | 6° |
| Shaded side, warmer | 30, 45, 140 | 140, 45, 30 | **4, 200, 140** | 8° |
| Shaded side, cool/bluish tint (optional tip) | 40, 30, 110 | 110, 30, 40 | **176, 185, 110** | 352° |

Use the first two rows for the main caveat: the lit side is H 0, the shaded side is H **3**, so a rule of "H exactly 0" would miss the shadow. A small hue *range* (for example H 0–10) fixes it.

The last row is an optional red wrap-around tip: a slight blue tint moves a red to H **176**, at the other end of the hue circle (352° is only 8° from 0°). That links to the existing wrap-around insight. Keep it optional (`one-concept-learning-flow` rule 5).

---

## 3. Stage 3: Hue, Saturation, Value (engine `hsv-to-color`)

### 3.1 Experiment 1: hue (start H 60, S 255, V 255; move only H)

| H | Degrees | RGB | BGR | Colour family |
|---|---|---|---|---|
| 0 | 0° | 255, 0, 0 | 0, 0, 255 | red |
| 15 | 30° | 255, 128, 0 | 0, 128, 255 | orange |
| 30 | 60° | 255, 255, 0 | 0, 255, 255 | yellow |
| 45 | 90° | 127, 255, 0 | 0, 255, 127 | yellow-green |
| **60 (start)** | 120° | **0, 255, 0** | 0, 255, 0 | green |
| 90 | 180° | 0, 255, 255 | 255, 255, 0 | cyan |
| 105 | 210° | 0, 127, 255 | 255, 127, 0 | azure |
| 120 | 240° | 0, 0, 255 | 255, 0, 0 | blue |
| 135 | 270° | 128, 0, 255 | 255, 0, 128 | violet |
| 150 | 300° | 255, 0, 255 | 255, 0, 255 | magenta |
| 165 | 330° | 255, 0, 127 | 127, 0, 255 | pink-red |
| 175 | 350° | 255, 0, 42 | 42, 0, 255 | red |
| **179** | 358° | **255, 0, 8** | 8, 0, 255 | red |

Sweep values asked for: 0, 30, 60, 90, 120, 150, 179 are all in the table.

**Circularity:** H 179 gives RGB (255, 0, 8) and H 0 gives (255, 0, 0). They differ by 8 in one channel, which is about 2° on the colour wheel. Hue is a circle: the slider's two ends are neighbours.

### 3.2 Experiment 2: saturation at full value (H 60, V 255; move only S)

| S | RGB (= BGR, G is the middle channel) |
|---|---|
| 255 | 0, 255, 0 |
| 192 | 63, 255, 63 |
| 128 | 127, 255, 127 |
| 64 | 191, 255, 191 |
| 30 | 225, 255, 225 |
| **0** | **255, 255, 255** (white) ✓ |

Confirmed: S 0 at V 255 gives **white (255, 255, 255)**. Checked for every H 0–179, not only H 60.

### 3.3 Experiment 3: value at full saturation (H 60, S 255; move only V)

| V | RGB |
|---|---|
| 255 | 0, 255, 0 |
| 192 | 0, 192, 0 |
| 128 | 0, 128, 0 |
| 64 | 0, 64, 0 |
| 30 | 0, 30, 0 |
| **0** | **0, 0, 0** (black) ✓ |

Confirmed: V 0 gives **black**. The green channel equals V at every step, which shows V = max(R,G,B) directly.

### 3.4 Experiment 4: saturation at half value (H 60, V 128; move only S)

| S | RGB |
|---|---|
| 255 | 0, 128, 0 |
| 192 | 32, 128, 32 |
| 128 | 64, 128, 64 |
| 64 | 96, 128, 96 |
| 30 | 113, 128, 113 |
| **0** | **128, 128, 128** (gray) ✓ |

Confirmed: green becomes **gray (128, 128, 128)**, not white. The largest component stays 128 the whole time; only the other two rise to meet it.

### 3.5 Experiment 5: the prediction (H swept at S 0, V 128)

- At S 0, V 128, **every H from 0 to 179** gives RGB **(128, 128, 128)**. All 180 values were checked; all three components are equal every time. Hue has no visible effect.
- Also checked for all 180 hues: S 0, V 255 → (255, 255, 255); S 0, V 0 → (0, 0, 0). At S 0, V alone decides black, gray or white.

### 3.6 Experiment 5, second half: is S 30 enough to see hue?

Swatches at V 128 (RGB):

| S | H 0 (red) | H 60 (green) | H 120 (blue) | Biggest minus smallest component |
|---|---|---|---|---|
| 30 | 128, 113, 113 | 113, 128, 113 | 113, 113, 128 | 15 |
| 40 | 128, 108, 108 | 108, 128, 108 | 108, 108, 128 | 20 |
| 50 | 128, 103, 103 | 103, 128, 103 | 103, 103, 128 | 25 |
| **60** | **128, 98, 98** | **98, 128, 98** | **98, 98, 128** | **30** |
| 80 | 128, 88, 88 | 88, 128, 88 | 88, 88, 128 | 40 |

Perceptual difference (🧮 derived: CIEDE2000 on the engine's sRGB outputs, `deltaE.mjs`; about 1–2 is a just-noticeable difference side by side):

| S | Swatch vs plain gray 128 | H 0 vs H 60 | H 0 vs H 120 |
|---|---|---|---|
| 30 | 8.8 – 10.9 | 19.8 | 9.3 |
| 60 | 16.0 – 17.5 | 34.1 | 16.3 |

**Verdict:** S 30 *is* visible, but only as a faint tint on a gray. The channels differ by just 15 out of 255, and a student watching one swatch change may read it as "still gray". **Recommend S 60** for the "hue matters again" moment: the channels differ by 30, and the colour difference from gray roughly doubles. The swatch reads clearly as a muted red, green or blue. Optional extra copy: "Even at S 30 you can just see a tint. Hue starts to matter as soon as S is above 0."

⚠️ Visibility also depends on the display and the surrounding UI. Quinn should confirm S 60 on screen (swatch on the neutral panel).

### 3.7 The formulas, in plain words (confirmed with `convert-pixel`)

- **V is the largest of R, G and B.** Example: RGB (128, 98, 98) → V 128. RGB (10, 20, 30) → V 30.
- **S = (V − smallest) ÷ V × 255**, rounded. It measures how far the colour is from a gray of the same brightness. Example: RGB (128, 98, 98): (128 − 98) ÷ 128 × 255 = 59.8 → **S 60** (engine: 0, 60, 128). RGB (200, 50, 100): 191.25 → **S 191** (engine: 170, 191, 200). When V = 0, S is 0.
- When all three components are equal, the smallest equals V, so S = 0 and hue is undefined (OpenCV reports H 0).

---

## 4. Stage 4: the rule (fixed orange pixel)

Fixed pixel: **BGR (0, 128, 255)** = RGB (255, 128, 0) → **HSV (15, 255, 255)**, exactly (30°, 100 %, 100 %).

Results from `threshold-pixel`, inclusive bounds:

| Step | Rule (lower → upper) | H 15 | S 255 | V 255 | Result |
|---|---|---|---|---|---|
| 1. Hue 0–30 | H 0–30, S 0–255, V 0–255 | pass | pass | pass | **255 (selected)** |
| 2. Min H 20 | H 20–30, S 0–255, V 0–255 | **fail** (15 < 20) | pass | pass | **0** |
| 3. Back to min H 0 | H 0–30, S 0–255, V 0–255 | pass | pass | pass | **255** |
| 4. Max V 200 | H 0–30, S 0–255, V 0–**200** | pass | pass | **fail** (255 > 200) | **0** |

Explanation for step 4: the hue is still right, but the rule now also demands "no brighter than 200". This pixel's V is 255, so one condition fails, and one failure is enough to make the result 0.

Boundary facts (useful for feedback copy):

- Min H **15** → 255 (bounds are inclusive: 15 counts). Min H **16** → 0.
- Max V **254** already fails (255 > 254). Any max V below 255 excludes this pixel.

---

## 5. Stage 5: the guided photo experiment

### 5.1 Choice: `fruit-table.png`

`fruit-table.png` is the better guided sample. Its saturation step and its value step remove **different** things, so each experiment has its own visible effect. In `autumn-garden.png`, both steps mainly remove the same dark fence (see 5.4).

Image: 1200 × 800 = **960,000 pixels**. It is not downscaled (the long edge 1200 is under the 1600 limit), so the counts below are reproducible exactly. The region breakdown uses the scene geometry from `tools/generate-samples.mjs`, with edges approximate.

### 5.2 Guided presets (fruit table)

| Step | Rule (H, S, V lower → upper) | Selected | Coverage | What is visibly selected |
|---|---|---|---|---|
| **(a) Start** | H **45–75**, S 0–255, V 0–255 | **107,449** | **11.19 %** | Both green fruits and all four green leaves (99.9 % and 99.5 % of them). **Also a fine speckle over the gray wall (9.8 % of it) and the white plate (16 %).** |
| **(b) Change hue only** | H **10–20**, S 0–255, V 0–255 | **485,869** | **50.61 %** | All three oranges (100 %), **and almost the whole wooden table (99.7 %)**, plus the same kind of speckle on the wall and plate. The green fruit is gone. |
| **(c) Restore, then raise min S only** | H 45–75, S **60**–255, V 0–255 | **65,671** | **6.84 %** | The speckle on the wall and plate disappears completely (wall 0 px, plate 3 px). The green fruit and leaves stay whole (99.9 % / 99.4 %). |
| **(d) Restore, then raise min V only** | H 45–75, S 0–255, V **150**–255 | **63,816** | **6.65 %** | The shaded lower-right halves of the green fruits and leaves disappear (only 33.7 % of the fruit remains, the lit upper-left part). **The wall speckle stays**, because the wall is bright. |

One-line descriptions for the copy:

- (a) "The green fruit and leaves are selected, and so is a faint sprinkle of dots on the gray wall and the white plate."
- (b) "Now the oranges are selected, and surprisingly so is the table: the pale wood is a very faded orange."
- (c) "The dots on the wall and plate vanish: those pixels are almost gray, so their saturation is close to 0. The fruit stays."
- (d) "The shadowed side of each green fruit vanishes: those pixels are too dark. The dots on the bright wall stay."

Why the speckle appears at S min 0 (this is the "confusing" part, and it is also the best aha): the wall and plate are almost perfectly gray. S min 30 already removes every wall pixel and all but 41 plate pixels (65,756 px, 6.85 %), so their S is almost entirely below 30. For near-gray pixels, tiny pixel noise decides which channel is largest, so their hue is effectively random, and some land in the green range. This is Stage 3 experiment 5 seen in a real image: **when S is near 0, hue means nothing**. That makes step (c) the payoff. I recommend Wren names the speckle in (a) and asks the student to predict which control will remove it.

Why the table appears in (b): the table is light wood. 🔎 run: 99.7 % of its pixels fall in H 10–20, and S min 100 removes almost all of them (57 px left). 🧮 derived from its base colour in `tools/generate-samples.mjs`, RGB (232, 219, 199): H about 18 (36°), S about 36. It *is* in the orange hue family, just very faded. Optional bonus after (c), still on the orange rule: H 10–20, **S 100**–255, V 0–255 → **62,912 px, 6.55 %**. The table vanishes and only the oranges remain (100 % of orange pixels). This is the biggest single effect in either sample (50.6 % → 6.6 %), but it breaks the "always change from the start" pattern, so keep it optional.

Note for the copy: (c) and (d) have **similar coverage** (6.84 % vs 6.65 %) but remove **completely different pixels**. Tell students to compare the masks, not only the percentages. Coverage counts pixels; it says nothing about which ones.

Gentler and stronger alternatives (same start):

| Variant | Selected | Coverage | Effect |
|---|---|---|---|
| S min 30 | 65,756 | 6.85 % | same as S 60: the speckle is gone |
| S min 100 (the current free preset without V 40) | 64,833 | 6.75 % | speckle gone; a few highlight pixels on the fruit go too |
| V min 128 | 81,932 | 8.53 % | gentler: 58.2 % of the green fruit remains |
| V min 170 | 49,766 | 5.18 % | stronger: only 14.7 % of the green fruit (the highlights) remains |

I recommend S 60 (it matches the Stage 3 "clearly visible" value) and V 150.

### 5.3 Free-exploration presets (keep the current ones)

Both current presets were re-measured on the real engine. Neither conflicts with the guided presets. Keep them.

| Sample | Preset | Selected | Coverage | What is selected |
|---|---|---|---|---|
| Fruit table | H 45–75, S 100–255, V 40–255 | 64,833 | 6.75 % | the green fruit (98.9 %) and leaves (98.0 %); no wall, plate or table |
| Autumn garden | H 10–20, S 150–255, V 150–255 | 181,583 | 18.92 % | the lit part of the orange trees (74.1 % of the canopy) and 95 % of the fallen orange leaves; no fence, trunk, yellow tree or grass |

Continuity: the fruit-table free preset is the guided start (a) with S min raised (step c) plus V min 40. A student who finishes the guided part and loads the preset sees a familiar result.

### 5.4 Reference: the same experiment on `autumn-garden.png` (not recommended for the guided path)

| Step | Rule | Selected | Coverage | Effect |
|---|---|---|---|---|
| (a) | H 10–20, S 0–255, V 0–255 | 272,453 | 28.38 % | orange trees (99.9 %) and fallen orange leaves, plus 34 % of the dark fence and 71 % of the trunk (brown is a dark, faded orange) |
| (b) | H 25–35, S 0–255, V 0–255 | 149,505 | 15.57 % | yellow tree (99.9 %) and yellow fallen leaves (99.1 %), very clean |
| (c) | H 10–20, S 100–255 | 240,326 | 25.03 % | fence and trunk disappear |
| (d) | H 10–20, V 150–255 | 182,346 | 18.99 % | fence and trunk disappear, and so does the shaded lower part of the orange canopy |

Steps (c) and (d) both remove the fence first, so the difference between saturation and value is harder to see. That is why the fruit table is preferred.

---

## 6. Accuracy notes for Wren and Leo

1. Write "H 0–179 (half-degrees)" where OpenCV units appear, with degrees (×2) beside them.
2. Brief wording "about (0,127,255)" and "about (0,128,128)" can now be exact (section 2.1).
3. Stage 3 experiment 5: S 30 shows a faint tint; S 60 is the recommended "clearly visible" value (section 3.6).
4. Stage 4: bounds are inclusive. Min H 15 still passes for this pixel.
5. Stage 5: the mask is a map of yes/no decisions, not a grayscale photo. The speckle in (a) is real data, not a bug.
6. Coverage is a share of pixels. It is not a confidence score, and two very different masks can have nearly the same coverage (section 5.2).
