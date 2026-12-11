# Iris on V3: scientific and technical accuracy review

Reviewer: Iris (`opencv-js-expert`). Branch `refinement-v3`, build commit `52a8a08`. Date 2026-12-11.

## Scope and method
- **Read:**
  - `docs/design/copy.md`;
  - `site/js/steps/copy.js`, `common.js`, `rule.js`, `step1.js`–`step5.js`, `ui.js`;
  - `site/how-it-works.html`, `tools/build-how-it-works.mjs`, `site/img/pipeline.svg`, `site/img/architecture.svg`;
  - `docs/reviews/iris-v3-numbers.md`.
- **Copy sync:** 🔎 A scratch script parsed every `| \`key\` | text |` row of `copy.md` and compared it with `STRINGS` in `copy.js`. Result: 320 keys on each side, **0 differences**.
- **Engine unchanged:** 🔎 `git diff --stat 785ce62 HEAD` is empty for `site/js/worker`, `site/js/vision`, `site/js/image`, `site/samples` and `site/vendor`. So the region-level measurements in `iris-v3-numbers.md` still apply.
- **The real app, driven end to end:** 🔎
  - Tools: `tests/lib.mjs` `setup` + `openApp`, headless Chromium (preinstalled Playwright), the official OpenCV.js 4.13.0.
  - Script: `/tmp/claude-0/s/787359972862/scratchpad/iris-v3r/run.mjs`. Output: `/tmp/claude-0/s/787359972862/scratchpad/iris-v3r/out.json`.
  - No console errors, page errors or HTTP failures.
- **Severity scale:**
  - **High:** a false fact or a wrong number on screen.
  - **Medium:** misleading, or contradicts another on-screen statement.
  - **Low:** precision or polish.
  - **Info:** no change needed.

## Displayed values vs the engine (🔎, real app)

| Stage | Action | Shown | Expected (`iris-v3-numbers.md`) | OK |
|---|---|---|---|---|
| 1 | B 255, G 0, R 0 | `BGR = (255, 0, 0)`, swatch `rgb(0, 0, 255)` (blue) | blue | ✓ |
| 2 | Pure red / Pink | H 0, S 255, V 255 / H 0, S 127, V 255 | same | ✓ |
| 3 | H 60, V 192, S 255 → 128 → 0 | (0,192,0) → (96,192,96) → (192,192,192) | same | ✓ |
| 3 | S 255, V 128 → 0 | (0,128,0) → (0,0,0) | same | ✓ |
| 3 | "Set H 60, V 128", then S 0 | (128,128,128) | same | ✓ |
| 4 | Default H 45–75 | 255, "Hue 60 is inside 45–75." | 255 | ✓ |
| 4 | Min H 65 / 60 / 61 | 0 / 255 / 0 (bounds inclusive) | same | ✓ |
| 4 | Wrap 170–10 | 0, "not 170 or more, and not 10 or less" + wrap note "170 to 179 and from 0 to 10" | 0 | ✓ |
| 4 | Wrap 50–40 | 255, "50 or more, or 40 or less" | 255 | ✓ |
| 4 | S min 200 > S max 100 | 0, plus the note "Min is above max, so no value can pass." | 0 | ✓ |
| 5 | Fruit table, default | 11.2 %, 107,449 of 960,000 | same | ✓ |
| 5 | Experiment 1 (S min 60) | 6.8 %, 65,671 | same | ✓ |
| 5 | Experiment 2 (V min 150, S 0) | 6.6 %, 63,816 | same | ✓ |
| 5 | Reset, then Autumn garden | 11.2 %, then 39.1 %, 375,615 | same | ✓ |
| 5 | Experiments panel on Autumn garden | hidden | Fruit table only | ✓ |

Every number students see matches the engine.

## Required claims

| Claim | Where | Result |
|---|---|---|
| OpenCV is a CV library with Python bindings and conventionally uses BGR | `step1.a.bgr`, `how.b.opencv` | ✓ accurate (✅ `docs/01 §1.3`) |
| Canvas pixel data is RGBA, A = alpha/opacity | `step1.a.rgba`, `step1.rgba`, `how.b.opencv` | ✓ (✅ MDN `ImageData`, `rgba-unorm8`) |
| H is 0–179 | `step2.a.hue`, `how.b.opencv`, slider ends, `step5.rule.hue` | ✓ "0–179 stands for 0°–358°" is exact. See I3-04: stage 2 shows the H number without its range |
| S 0 at V 192 is light gray, not white | `step3.try` (asks), `step3.a.sat50` ("darker than the gray you saw at Value 192") | ✓ No string says "S 0 gives white". Engine: (192,192,192) 🔎 |
| The mask is never called a grayscale conversion | all copy, both SVGs | ✓ "black-and-white record… one yes-or-no answer per pixel". "Grayscale intensity" appears only as an alternative *criterion* in `how.a.other` |
| Coverage is not a confidence score | `step5.stats.note` | ✓ |

## Findings

| ID | Sev. | Owner | Where | Problem | Exact fix |
|---|---|---|---|---|---|
| **I3-01** | **Medium** | Wren (copy) + Leo (code) | Stage 4 reason line, `step4.js` `reasonText` | With a wrapped hue rule and a failing S or V limit, the reason reads **"Hue 60 is inside 50–40, but value 192 is outside 0–150."** 🔎 "Inside 50–40" is false wording: 60 is not between 40 and 50. `reasonText` uses `step4.mask.otherFail` without checking for wrap. | Wren adds the key `step4.mask.otherFailWrap` = `Hue {h} is {min} or more, or {max} or less, but {channel} {value} is outside {lo}–{hi}.` Leo changes `reasonText` to `t(wrap ? 'step4.mask.otherFailWrap' : 'step4.mask.otherFail', {…same vars…})`. |
| **I3-02** | **Medium** | Wren | `step4.mask.aria.yes`, `step4.mask.aria.no` | The screen-reader result names the **hue** as the cause even when the hue passed. Example: **"Hue 60 does not match your rule. Mask is black, 0. Hue 60 is inside 45–75, but value 192 is outside 0–150."** 🔎 The first and last sentences contradict each other. The mask is a verdict on the whole pixel, not on its hue. | `step4.mask.aria.yes` → `This pixel matches your rule. Mask is white, 255.` and `step4.mask.aria.no` → `This pixel does not match your rule. Mask is black, 0.` No code change: `t()` ignores the unused `{h}`. |
| **I3-03** | **Medium** | Wren | `step2.try` | "Which HSV number **stays the same**?" expects one answer, but two numbers stay the same (H 0 and V 255). Only S changes (255 → 127) 🔎. The discovery (`step2.a.discovery`) correctly says "only Saturation changes", so the question and the answer disagree. The BGR triples also have no label. | `Compare pure red, BGR (0, 0, 255), with pink, BGR (128, 128, 255). Which HSV number changes?` |
| **I3-04** | **Medium** | Leo | Stage 2 HSV card, `step2.js` | The HSV rows show bare numbers ("H 0 · Hue: color family"). The range keys `step2.h.range` (0–179) and `step2.s.range`/`step2.v.range` (0–255) exist in `copy.js` but are never rendered (🔎 grep, and the page text). Stage 2 is where students first meet H; without "0–179" they read H as degrees, which is the core OpenCV pitfall. | In each `hsv-row`, render the range after the value, for example `h('span', { class: 'hsv-range num' }, t(\`step2.${key}.range\`))`, so the row reads "H 0 (0–179) Hue: color family". |
| I3-05 | Low | Wren + Leo | Stage 4 reason and check line when S or V min > max | 🔎 "…but saturation 255 is outside **200–100**" and "Saturation: 255 is not in 200–100. Fail." The verdict is correct: 0, and the engine (`inRange`) agrees. But "200–100" is not a range a student can picture. | Wren adds `step4.mask.emptyFail` = `Hue {h} is inside {min}–{max}, but the {channel} range is empty: min {lo} is above max {hi}.` and `step4.check.empty` = `{channel}: min {min} is above max {max}, so no value passes. Fail.` Leo uses them when `ch !== 'h' && lo > hi`. |
| I3-06 | Low | Wren | `step4.rule.accepts` | Inclusive bounds are correct in the engine (🔎 min H 60 → 255, min H 61 → 0) and in the "or more / or less" wrap wording. No V3 string says it, though. V1's "The min and max count as inside" was retired. A student who sets min H = 60 may expect 0. | `Accepted hues: {min}–{max}, both ends included` |
| I3-07 | Low | Wren | `rule.a.wrap` | "…or white and gray are selected as well" leaves out **black**. Black is also H 0, S 0 (🔎 `docs/` reference table), and every wrap rule contains H 0. So with Min Value 0, black passes too. | Last sentence: `Raise Min Saturation too, or white, gray and black are selected as well.` |
| I3-08 | Low | Wren | `exp.2.a` | "The **shaded half** of each green fruit leaves the mask." Measured: 55,238 → 18,609 px, so **66 %** of the green-fruit pixels leave (🔎 `iris-v3-numbers.md` B). The leaves also lose 66 %. | `Press the button. The shaded part of each green fruit, about two thirds of it, leaves the mask, but the wall speckle stays. Compare the masks, not only the percentages.` |
| I3-09 | Low | Wren | `exp.1.set`, `exp.2.set` | Each button sets the **whole** rule (`step5.js`: H 45–75, plus one changed limit, and everything else reset). The label names only one change. Experiment 2's claim "the wall speckle stays" is true **only because** S is reset to 0. A student who expects S 60 from experiment 1 to be kept would see the speckle gone and think the text is wrong. | `exp.1.set` → `Default rule with Min Saturation 60`, `exp.2.set` → `Default rule with Min Value 150`. Leo: no change. |
| I3-10 | Low | Leo | How It Works table headers (`tools/build-how-it-works.mjs`) | The headers "BGR / Hue / Saturation / Value" have no ranges. A reader can't tell that Value 128 means 50 % and not 128 %. | Headers: `BGR (0–255 each)`, `Hue (0–179)`, `Saturation (0–255)`, `Value (0–255)`. Then regenerate the page. |
| I3-11 | Low | Leo (+ Wren for 2 keys) | `formatPct1` in stage 5 and in the saved list | Rounding to one decimal shows **"0.0 %"** when 1–479 of 960,000 pixels are selected. Then the meter message (`step5.zero`) is correctly hidden, but the headline reads as none. Likewise, **"100.0 %"** shows while some pixels are not selected. 🧮 | When `0 < selected` and the percentage is < 0.05, show `< 0.1`. When `selected < total` and it is ≥ 99.95, show `> 99.9`. The count line stays exact. |
| I3-12 | Low | Wren | `step4.pixel.hsv` | The fixed pixel has no units: "Hue = 60, Saturation = 255, Value = 192". | `Hue = {h} (0–179), Saturation = {s}, Value = {v} (0–255)`. Leo: no change. |

### Info (no change required)
- **I3-I1:** `how.b.opencv` says OpenCV "runs the in-range checks that make the mask".
  - True for stage 5: `inRange`, with `bitwise_or` for wrap.
  - The stage 4 single-pixel check is the same inclusive rule in plain JS inside the worker (`processing.js` `thresholdPixel`, my file). `inRange` gave the same result in 15 of 15 cases (🔎 `iris-v3-numbers.md`).
  - The claim is accurate for "the mask", so no change.
- **I3-I2:** How It Works numbers.
  - The four reds: BGR, and HSV 0/255/255, 0/127/255, 0/255/128, 0/128/128. The swatch colors are `rgb(255 0 0)`, `rgb(255 128 128)`, `rgb(128 0 0)` and `rgb(128 64 64)`. All of these match the engine (🔎 `iris-v3-numbers.md`, "four shades of red").
  - The note "127 and 128 are about half… rounding" is correct 🧮.
  - "All four colors have the same Hue" is correct (H 0).
  - Grays also report H 0. The next sentence ("Saturation and Value help narrow the selection further") covers that.
- **I3-I3:** `how.a.other` lists BGR, RGB, grayscale intensity and other criteria. It does **not** imply that HSV is required ("Our lab uses HSV because it is useful…"). ✓
- **I3-I4:** `pipeline.svg` is still correct. 🧮 Checks:
  - Orange `#ff8000` = RGB 255,128,0 → **H 15, S 255, V 255**. That matches the reference table (🔎 example 01).
  - The rule H 8–22, S ≥ 100 passes it.
  - Green `#1fa84a` gives H ≈ 69, and blue `#2a5bd7` gives H ≈ 111. Both fail on hue.
  - The gray background `#cfcfcf` has S 0 and fails on S.
  - The mask is white only on the circle.
  - The isolated panel keeps only the circle over a checkerboard.
  - The coverage bar is 20/120 = 16.7 %. That matches π·18² / (96·64) = 16.6 %.
  - "RGBA → RGB → HSV" is the real conversion path.
- **I3-I5:** The `<img alt>` on How It Works replaces the SVG's own `<desc>`, which includes the rule numbers. This is an accessibility choice for Leo and Sable, not an accuracy problem.
- **I3-I6:** Architecture text and SVG.
  - The worker starts on page load (🔎 `app.js` creates the client at module load).
  - Only the newest result is shown (latest wins).
  - About 10.5 MiB: 🔎 10,964,323 B = 10.46 MiB.
  - What Save stores: the original file, the six bounds, a name, the date and the coverage.
  - "Static files only", "only on Save", "local only".
  - All of these are accurate.
- **I3-I7:** `step5.caption.isolated` says "removed pixels". They are actually transparent (alpha 0, 🔎 example 02), and for a student "removed" is fair. `step3.a.gray`, `step3.a.sat50`, `step2.a.hue`, `step2.a.discovery`, `exp.1.a` and `exp.3.a` are accurate as written.
  - `exp.1.a`: the wall speckle goes 35,497 → 0 px and the plate 6,237 → 3 px, because the near-gray hue is unreliable 🔎.

## Verdict
**Accurate, pass with fixes.**
- No High findings.
- Every number on screen matches OpenCV.js 4.13.0, and every required claim holds.
- **Before deploy:** fix the four Medium findings.
  - I3-01 and I3-02 make the stage 4 explanation contradict itself.
  - I3-03 asks a question whose expected answer is wrong.
  - I3-04 hides the 0–179 range where H is introduced.
- The Low findings improve precision and can ship in the same copy pass.
- After Wren edits `copy.md`, run `node tools/sync-copy.mjs` and `node tools/build-how-it-works.mjs`. Quinn re-runs the stage 4 wrap + V-limit case and checks that the reason reads "50 or more, or 40 or less, but value 192 is outside 0–150".
