# Iris on the V2 copy and UX flow (accuracy review)

Reviewer: Iris (`opencv-js-expert`). Scope: every technical statement in `docs/design/copy.md` and `docs/design/ux-flow.md` (V2), plus whether each guided experiment really produces its expected observation with our engine. Style is out of scope unless it creates a misconception.

Evidence labels: ✅ verified (docs), 🔎 verified (source/run), 🧮 derived, ⚠️ assumption.

## Evidence base

- `docs/reviews/iris-v2-numbers.md`: all stage 2 to 5 numbers, 🔎 run on the real build (client.js → cv-worker.js → processing.js → OpenCV.js 4.13.0, headless Chromium).
- New run for this review: `/tmp/claude-0/s/787359972862/scratchpad/iris-v2/review/check-copy.mjs`, output `/tmp/claude-0/s/787359972862/scratchpad/iris-v2/review/out.json`. Same harness (`tests/lib.mjs`), samples loaded through `prepareImage()`. No console errors. It checks: the illustration rule, hue stability for paler and darker colors, wall and plate speckle by region under each Stage 5 rule, the "student did not reset" cases, and coverage at one decimal.
- Source read: `site/js/worker/processing.js` (pipeline and the step 4 rule), `site/js/steps/rule.js` lines 63 to 82 and `site/css/app.css` lines 213 to 218 (range strip), `site/js/steps/copy.js` line 247 (`formatPct1`), `docs/design/visual-system.md` line 247 (V2 strip spec), `tools/generate-samples.mjs` lines 122 to 131 and 277 to 282 (wall, plate, noise), `site/js/app.js` line 17 (engine start).

## Summary

| Severity | Count | Keys |
|---|---|---|
| High | 1 | I2-01 |
| Medium | 3 | I2-02, I2-03, I2-04 |
| Low | 10 | I2-05 to I2-14 |
| Info | 3 | I2-15 to I2-17 |

All of the pipeline, the intro encodings, every stage 1 to 3 discovery, the stage 4 pass/fail logic and the stage 5 conclusion are accurate. The High and Medium findings are about the range strip explanation, the hidden S and V limits, the coverage number the student is asked about, and experiments that can start from the wrong values.

---

## High

### I2-01 `step4.range.explain` describes the strip backwards, and the marker does not exist

**Problem.** The copy says "The shaded part of each bar is your range. The marker is the pixel's own value."
- 🔎 source: `rule.js` lines 70 to 77 and `app.css` line 216 cover the **outside** of the range with `--range-dim` (white at 70 % in light mode, dark at 70 % in dark mode). The range is the **vivid, undimmed** span between two ticks. A student who reads "shaded = your range" will read the faded part as the range, which is the opposite.
- 🔎 source: `visual-system.md` line 247 (V2) keeps this design: "the outside of the selected span is covered with `--range-dim`. The selected span is bracketed by two 2 px ticks". There is **no pixel marker** in the spec or the code. `ux-flow.md` §9 already marks the marker as ⚠️.
- In wrap mode (min hue above max hue) the range is the two vivid ends and the faded part is in the middle (`rule.js` line 72). The copy must cover that too.

**Replacement** (`step4.range.explain`), if no marker is built:

> The bright part of each bar, between the two ticks, is your range. The faded part is outside it. A value on a tick counts as inside.

If Leo and Sable do add a pixel marker (D10), use instead:

> The bright part of each bar, between the two ticks, is your range. The faded part is outside it. The dot is the pixel's own value: if the dot is in the bright part, that check passes. A value on a tick counts as inside.

Add one sentence to `rule.wrapOn` so the strip is explained when it splits:

> Wrap is on: this selects hues from {min} to 179 and from 0 to {max}. The bar shows two bright ends.

---

## Medium

### I2-02 "Every limit you turn on" is not how the rule works: S and V are always checked

**Problem.** `step4.lead` ("if you add them … every limit you turn on"), `step4.understand.4` ("Every condition you turn on must pass") and `step4.rule.summary` ("Not limiting saturation ({smin}–{smax})…") imply that closing the disclosure switches S and V off.
- 🔎 source: `processing.js` `thresholdPixel` (and `thresholdImage` for stage 5) always tests all three channels. Nothing is ever "off". An S or V range of 0–255 simply passes every pixel.
- `ux-flow.md` §9: "Closing never changes the values." So in Free exploration a student can set min S 100, close the disclosure, and the hidden limit still decides the result, while the summary line says "Not limiting saturation (100–255)". That sentence would then be false, and the result would look unexplained.

**Replacements.**

| Key | New string |
|---|---|
| `step4.lead` | A rule gives a minimum and a maximum for hue, saturation and value. Saturation and value start at 0–255, which every pixel passes. A pixel is selected only if all three checks pass. The min and max count as inside. |
| `step4.understand.4` | Every check must pass. A range of 0–255 always passes. |
| `step4.rule.summary` | Saturation 0–255 and value 0–255: every pixel passes these. |
| `step4.rule.summary.set` (new) | Saturation {smin}–{smax}, value {vmin}–{vmax}. These limits still apply while hidden. |

Leo: show `step4.rule.summary` only when both ranges are exactly 0–255; otherwise show `step4.rule.summary.set`. `step4.checks.explain`, `step4.result.why.*` and `step4.e1.discovery` are already accurate and need no change. Brief wording "all enabled conditions must pass" is preserved in meaning: an unlimited channel is a condition that always passes.

### I2-03 The coverage question quotes a number and a string the page never shows

**Problem.** `step5.check.1.q` says: The page says "Selected: {pct0} %", with `{pct0}` = 11.19 (`ux-flow.md` §10 placeholder table; also §10 Predict row and coverage Check paragraph).
- 🔎 source: `copy.js` line 247 `formatPct1` shows **one decimal**, and the page strings are `step5.stats.count` ("Selected: {n} of {total} pixels") and `step5.stats.pct` ("{pct} % of the picture"). The student sees "107,449 of 960,000 pixels" and "11.2 % of the picture". They will not find "Selected: 11.19 %".
- 🔎 run (`out.json`, one decimal, same formatter): start **11.2**, E1 after **50.6**, E2 after **6.8**, E3 after **6.6**. Note that E3 is 63,816 / 960,000 = 6.6475 %, so one decimal gives **6.6**, not 6.7. The exact pixel counts for Quinn are unchanged.

**Replacements.**

| Key or place | New text |
|---|---|
| `step5.check.1.q` | The page says "{pct0} % of the picture". What does that mean? |
| `ux-flow.md` §10 placeholder row `{pct0}`…`{pct3}` | 11.2, 50.6, 6.8, 6.6 (percent, one decimal as displayed). Exact counts for tests: 107,449; 485,869; 65,671; 63,816. |
| `ux-flow.md` §10 Predict row and coverage Check paragraph | "The page says '11.2 % of the picture'. What does that mean?" and choices with 11.2 % |
| `ux-flow.md` §10 E1 to E3 result cells and §5.5 | Keep the exact counts. Write percentages as 11.2 %, 50.6 %, 6.8 %, 6.6 % wherever the student would see them. `step5.compare` stays true (6.8 % vs 6.6 %). |

### I2-04 Experiments can start from the wrong values, and then the stated discovery is false

**Problem.** The completion table (`ux-flow.md` §5.5) checks only the variable under test, and §5.2 does not say that opening an experiment loads its starting values (only that **Load starting values** does). If a student finishes one experiment and opens the next without pressing Load, the "fixed" controls keep the previous experiment's values, and the discovery text no longer matches the screen:

| Case | What the student sees | Discovery says | Evidence |
|---|---|---|---|
| Stage 3 E4 opened after E2 or E3 (V still 255, or still near 0) | S to 0 gives **white** (or black) | "This time you end on gray, not white" | 🔎 run, `iris-v2-numbers.md` §3.2 and §3.5: S 0 at V 255 is 255,255,255 for every H |
| Stage 5 E2 after E1 without Reset (hue still 10–20), min S to 60 | 63,177 px, 6.6 %: the **oranges** remain, green fruit 2 px | "The speckle disappears and the fruit stays" (green fruit) | 🔎 run, `out.json` `noReset_S60` |
| Stage 5 E3 after E1 without Reset (hue still 10–20), min V to 150 | 475,028 px, 49.5 %: the table stays, no green fruit | "The shaded side of each green fruit disappears" | 🔎 run, `out.json` `noReset_V150` |

The E1 steps do say "press Reset this experiment", but it is the last step and easy to skip, and stage 3 has no such step.

**Replacement** (`ux-flow.md` §5.2, Guided mode, add after the "Load starting values" bullet):

> Opening an experiment in the list loads its starting values automatically (announced with `guide.exp.loaded`). Load starting values stays available to return to them. An experiment counts as complete only if every fixed control still holds its starting value when the target is reached.

And in §5.5, under the completion table: "All conditions assume the fixed controls are at the experiment's starting values." No copy key changes. Quinn: add one test per stage that opens E2 directly after E1 and checks that the fixed values were reloaded.

---

## Low

### I2-05 `step1.e3.watch`: the browser line has four numbers
🔎 source: `step1.rgba` is "Browser (R, G, B, A) = ({r}, {g}, {b}, 255)", so the line shows (255, 0, 0, 255).
**Replacement:** The BGR line says (0, 0, 255). The browser line says (255, 0, 0, 255): red first, then the opacity.

### I2-06 `intro.rgba.body`: "opacity, how see-through" reverses the scale
Alpha is opacity: 255 is fully solid, 0 is fully see-through (✅ MDN `ImageData`, `docs/01 §1.3`). "Opacity, how see-through" invites the reading "higher = more see-through".
**Replacement:** RGB plus a fourth number, alpha, for opacity: 255 is fully solid and 0 is fully see-through. Web pages hand over pixels this way.

### I2-07 `step2.check.1.fb.a`: "the same color" clashes with the intro's meaning of "same color"
The intro's key message uses "same color" for an identical color with different encodings. Pink and dark red are not the same color; they share a hue.
**Replacement:** Correct. All four are reds, so hue stays at 0 while saturation and value change.

### I2-08 `step2.e1.discovery`: "In BGR the numbers all moved" is not true for every pair
🔎 run (`iris-v2-numbers.md` §2.1): pure red to pink keeps R 255; dark red to muted dark red keeps R 128.
**Replacement (last two sentences):** In BGR, different numbers moved each time, so it is hard to see that these are all red. In HSV, hue says "red" at once.

### I2-09 `tip.wrap`: black is selected too
🔎 run (`iris-v2-numbers.md` §3.5) and Iris M2: black is H 0, S 0, V 0, so a red range with min S 0 (and min V 0) selects it, like white and gray.
**Replacement (last sentence):** Raise min saturation too, or white, gray and black are selected as well.

### I2-10 Stage 4 E1: max hue is both "fixed" and "enabled"
`step4.e1.fixed` lists "Max hue 30" while `step4.e1.change` says "Hue min and max (optional here)"; `ux-flow.md` §9 has the same clash. A student cannot tell which control is locked.
**Replacement:** `step4.e1.fixed`: Saturation and value limits (0–255). `step4.e1.change`: Nothing needs to change. Min and max hue are on if you want to try. Update the §9 E1 "Fixed" cell to "S, V".

### I2-11 "Real photo" for a generated sample
`step5.e2.discovery` ends "This is step 3, experiment 5, in a real photo", but the guided sample is generated (`step5.samplesNote`, and copy.md §15 avoids "camera photo" for samples). The same applies to `step5.goal` ("a real photo").
**Replacements:** `step5.e2.discovery` last sentence: This is step 3, experiment 5, in a whole picture. `step5.goal`: Apply your rule to every pixel of a picture.

### I2-12 How It Works A2 thumbnail: "23 % selected" matches no rule
`ux-flow.md` §16.1, box 5 thumbnail label "23 % selected" on the Fruit table. 🔎 run: the Fruit table gives 11.2 % for the guided start (H 45–75) and 6.8 % for the free preset (H 45–75, S 100–255, V 40–255; 64,833 px). Quinn must check that the diagrams match the implementation.
**Replacement:** "11.2 % selected", with the box 3 strips showing H 45–75, S 0–255, V 0–255 and the box 4 mask taken from that rule. Or use 6.8 % with the free preset. The number, the strips and the mask must come from the same rule.

### I2-13 Leftover "about" on exact values in `ux-flow.md`
§7 table: Pink "0, 127, 255 (about)". §9: "HSV about (15, 255, 255)". 🔎 run: both are exact (`knowledge/test-results.md`, `iris-v2-numbers.md` §2.1 and §4).
**Replacement:** "0, 127, 255" and "HSV (15, 255, 255)".

### I2-14 Illustration: name the rule and the beige so the mask is provably right
`ux-flow.md` §2.3 says the mask shows "orange hue, strong color" but gives no numbers. A pale beige can be in the orange hue family (the table is H 18). 🔎 run (`out.json` `illustration`), rule **H 10–20, S 100–255, V 100–255**:

| Cell | RGB | HSV | Mask |
|---|---|---|---|
| O | 255, 128, 0 | 15, 255, 255 | 255 |
| R | 255, 0, 0 | 0, 255, 255 | 0 |
| G | 0, 255, 0 | 60, 255, 255 | 0 |
| B | 0, 0, 255 | 120, 255, 255 | 0 |
| N | 232, 219, 199 | 18, 36, 232 | 0 (hue passes, saturation fails) |

**Replacement** (add to §2.3 item 3): "Rule: H 10–20, S 100–255, V 100–255. N is RGB 232, 219, 199 (HSV 18, 36, 232): its hue is in range but its saturation is too low, so it is black in the mask." This also gives the illustration the same lesson as stage 5 (the faded wooden table).

---

## Info (no change required)

### I2-15 The speckle in stage 5 E2 disappears almost at once
🔎 run (`out.json` `S10`, `S20`): min S **10** already removes every wall pixel (0 px) and leaves 75 plate pixels. So the E2 observation is robust, and `step5.e2.discovery` ("saturation is near 0") is strongly supported. Optional extra `step5.e2.watch` text: "The speckle goes almost as soon as you start." With min V 150 (E3) the wall speckle stays complete (35,497 px before and after), which confirms `step5.check.2.fb.b` and `step5.e3.discovery`.

### I2-16 How It Works pipeline: accurate; one optional nuance
The pipeline in `how.a2.*` matches `processing.js` exactly (🔎 source): RGBA pixels (`matFromImageData`) → drop alpha (`COLOR_RGBA2RGB`) → HSV (`COLOR_RGB2HSV`) → `inRange` with inclusive full-size bounds, two passes joined by `bitwise_or` when min hue > max hue (`how.a2.red` is correct) → mask of 0 and 255 → `bitwise_and` onto a zeroed RGBA image (unselected pixels become transparent) → `countNonZero` ÷ (rows × cols). Optional `how.b.seq.1` nuance, accurate and useful: "The photo was converted to HSV once, when it was loaded. Moving a slider only applies the new rule." Stage 4's single pixel is checked by the same rule in plain JavaScript (`thresholdPixel`), not by `inRange`; no copy claims otherwise, so nothing to change.

### I2-17 `how.b.engine` "It starts when the page opens"
🔎 source: true in V1 (`site/js/app.js` line 17 creates the client when the Lab page module loads). ⚠️ Leo must keep this with the new Introduction view (the engine should start on the intro, not on "Start with step 1"). "About 10.5 MiB" is correct: 10,964,323 B = 10.46 MiB (🔎 `knowledge/opencv-js-expert/docs/01`).

---

## Checked and accurate (no change)

- Intro: `intro.rgb.body`, `intro.bgr.body`, `intro.hsv.body`, `intro.example` (🔎 255,128,0 / 0,128,255 / 255,128,0,255 / 15,255,255), `intro.illustration.alt`, the 7-cell mask in §2.3.
- Stage 1: `step1.understand`, `step1.bgrNote`, `step1.check.1.*`, `step1.e1`/`e2`/`e3` discoveries.
- Stage 2: `step2.understand`, `step2.why` (🔎 run: paler and darker oranges, greens and reds keep H exactly: 255,192,128 → H 15; 128,64,0 → H 15; 128,255,128 → H 60), `step2.hueUnits`, `step2.lighting` (🔎 H 0 lit, H 3 shaded), `step2.check.1.fb.b`/`.c`, the "changed" markers in §7.
- Stage 3: all `step3.understand.*`, `step3.gray`, E1 to E5 starts, fixed variables and discoveries (🔎 `iris-v2-numbers.md` §3), `step3.e5.hint` (15 and 30 are the channel spreads at V 128 for any hue), `step3.check.1.*`.
- Stage 4: `step4.purpose`, `step4.understand.1`–`3`, `step4.checks.explain`, `step4.check.pass`/`fail`/`passWrap`/`failWrap` (match `hueRanges` in `processing.js`), `step4.result.*`, E1 to E4 outcomes (🔎 §4: 255, 0, 255, 0), `step4.check.1.*`, `step4.check.2.*`, `step4.end`, `rule.wrapOn`, `rule.minAboveMax`.
- Stage 5: `step5.out.*` (the mask is binary, not grayscale: 🔎 only 0 and 255), `step5.coverage.explain`, `step5.compare`, `step5.caption.*`, E1 to E3 rules and counts (🔎 107,449; 485,869; 65,671; 63,816), `step5.e1.discovery`, `step5.check.1.fb.*`, `step5.check.2.*`, `step5.check.3.*`, `step5.e3.discovery`, `step5.conclusion`.
- How It Works: `how.a1.*` (all four swatches 🔎), `how.a2.*`, `how.b.order`, `how.b.opencv.text`, `how.b.wasm.text`.

---

## Handoff: opencv-js-expert (Iris) → orchestrator (Maya)

Done: wrote `docs/reviews/iris-on-v2-copy.md`, an accuracy review of `docs/design/copy.md` and `docs/design/ux-flow.md` (V2). 17 findings: 1 High, 3 Medium, 10 Low, 3 Info, each with exact replacement text. No other files changed. No git commands run.

Evidence: 🔎 new run `/tmp/claude-0/s/787359972862/scratchpad/iris-v2/review/check-copy.mjs` (real engine, Chromium, no console errors; output `review/out.json`): illustration rule, hue stability, speckle by region, the no-reset cases, one-decimal coverage. 🔎 source read: `processing.js`, `rule.js`, `app.css`, `copy.js`, `visual-system.md`, `generate-samples.mjs`, `app.js`. Earlier numbers: `docs/reviews/iris-v2-numbers.md`.

Interfaces: unchanged. One new copy key is proposed (`step4.rule.summary.set`, I2-02), and a behaviour rule for Leo (opening an experiment loads its starting values, I2-04).

Open assumptions:
- ⚠️ S 60 is clearly visible on a real screen (stage 3 E5): Quinn, unchanged from the numbers review.
- ⚠️ The engine still starts on the Introduction view in V2 (I2-17): Leo, then Quinn checks that `ready` arrives before step 1 opens.
- ⚠️ If a pixel marker is added to the range strip, `step4.range.explain` uses the second variant in I2-01: Sable and Leo decide.

Next: Wren applies I2-01 to I2-14 to `copy.md` and `ux-flow.md` (parallel with nothing else; Leo should wait for I2-01 to I2-04). Then Leo builds; Quinn adds tests for I2-03 (displayed 11.2 / 50.6 / 6.8 / 6.6 and exact counts) and I2-04 (opening E2 directly after E1 reloads the fixed values).

**Verdict: approve with changes.** The color science and the pipeline are correct throughout. I2-01 (High) and I2-02 to I2-04 (Medium) must be fixed before Leo builds stage 4 and stage 5. The Low items can be applied in the same pass.
