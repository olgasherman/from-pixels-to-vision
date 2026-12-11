# UX flow: From Pixels to Vision

Owner: Wren (`ux-designer-apple-hig`). Strings live in [`copy.md`](copy.md), by key. Evidence labels: ✅ docs, 🔎 source/run, 🧮 derived, ⚠️ assumption.

# V3 (current plan)

Sources: `docs/v3/spec.md` (spec), `docs/v3/wireframes.pdf` (read through the notes at the end of the spec; the PDF was not opened), decisions D1–D6 in the brief. Goal: less effort to understand the same concepts, so **less text than V1 + V2**. Where this section is silent, the V1 baseline below applies. Where it disagrees, V3 wins.

V2 note: this agent has no shell, so V2 files could not be read with `git show`. V2 numbers come from Iris's V2 run files (`iris-v2/out/results.json`, the `v2-numbers` test). V2 diagram files are named from the brief and not inspected. ⚠️ Leo to extract them.

## V3.0 Page rules

- **Same frame on every stage (wireframe):** stage buttons row, then heading, one lead sentence, two or three cards side by side, one full-width TRY IT box, then optional questions.
- **Three kinds of text only:** essential (always visible, in the lead, card captions and readouts), TRY IT (one box, numeric, 1–3 short sentences), optional (native `<details>` with a question as the summary, 1–3 sentence answer).
- Disclosures open and close in place. They never scroll the page, never move focus, and never close each other.
- Normal page scroll only. At 1366×768, 100 % zoom, cards and the TRY IT box of stages 1–4 fit without scrolling (Sable and Leo to check). Stage 5 shows the three pictures and the rule panel together.
- Vocabulary change from V1: "matches your rule / does not match your rule" is now allowed in stages 4 and 5 (the spec uses it). "Selected" stays for the count ("11.2 % selected"). Still avoided: true/false, threshold value. Full names (Hue, Saturation, Value) on every readout; single letters only on the BGR and HSV summary lines.
- No lesson state is stored. A reload starts at stage 1.

## V3.1 Minimum-change inventory

| Stage | V1 already does, and stays | Changes | V2 piece reused |
|---|---|---|---|
| Shell | Header with Lab / How It Works / Resources, status strip, global states (V1 §3), focus-to-heading, live region | Stepper with locks and Next gates becomes five always-open buttons plus Back / Next (D1). Header gets the logo and the subtitle "From numbers to color" (D2). Lab page loses its big title block. No intro page (D6) | Logo from the V2 intro art, simplified (Sable) |
| 1 | Three BGR sliders with number fields, live swatch, no engine needed | New lead, TRY IT and readout `BGR = (…)`. `bgrNote`, `rgba` line and tip leave the page: they become two questions | none |
| 2 | Shared color with stage 1, BGR sliders, HSV readout from the worker | HSV is read-only with full names plus a one-phrase meaning. Two preset buttons. The "changed" marker and the red baseline logic are dropped (the TRY IT compares two numbers by eye). Hue 0–179 moves into a question | Pure red and pink presets; discovery text |
| 3 | HSV sliders, read-only BGR readout, gradients (V1 revealed them one at a time; D10 shows all three on arrival) | Start values H 60, S 255, V 192 (D3). All three sliders visible at once (D10). "Reset to starting values" added. Per-slider tip paragraphs, hint, "New" tags and `step3.gray` leave the page | "Saturation at 50 % brightness" as one collapsed experiment |
| 4 | Pixel / rule / result as three cards, min and max hue, S and V behind a disclosure, wrap logic, per-channel check lines | Fixed pixel becomes green (H 60, S 255, V 192). Rule starts at H 45–75. Result card becomes the **mask** card, large white or black, with the plain sentence. Check lines show only when the S / V limits are open. Reset added. Range indicator may stay only as a non-control band | none (wording from spec §8) |
| 5 | Samples, upload, six-slider rule, three pictures, count and percent, Save, list, Restore, Delete, Reset, all dialogs and storage states | Fruit table loads on first entry. Pictures first, then one rule panel with the coverage and Save on its right. Default rule is the stage 4 rule. S / V behind a disclosure. Saved list becomes a disclosure below. Guided experiments added (collapsed, Fruit table only) | Experiments and verified numbers; checkerboard and coverage wording |
| How It Works | Static page, no script | Split into Story A and Story B with diagrams (V3.5) | Four reds table, pipeline, architecture diagrams |
| Resources | all content | Header only | none |

## V3.2 Navigation (D1)

```text
[1 BGR] [2 Compare] [3 HSV] [4 Mask] [5 Picture]            [Back] [Next]
```

- Five buttons in one row, always enabled, nothing locked, no completion gate. Keys: `stage.1` to `stage.5`. The number is drawn by the layout.
- The current stage is filled and has `aria-current="step"`. Its name is `stage.current.aria`.
- **Done mark:** a small check appears on a stage button after the student changes any control in that stage once. It is praise only: it never unlocks or blocks anything, and the number stays visible. Not stored across reloads. Name: `stage.done.aria`.
- **Back** goes to the previous stage, **Next** to the next. Back is not shown on stage 1 and Next is not shown on stage 5 (wireframe). Their space is reserved so the row does not shift. Both sit on the stage row (near the top), quiet style for Back, primary for Next, never disabled.
- Opening a stage (button, Back or Next) shows that stage and moves focus to its heading. The page scrolls to the top of the stage only if the heading is off screen. Announcement `a11y.stageOpened`.
- Each stage keeps its own state while the lab is open. Stage 2 and stage 3 do **not** share values (stage 3 always starts at H 60, S 255, V 192), but stages 1 and 2 share the BGR color as in V1.
- **Keyboard order:** skip link, header nav, five stage buttons, Back, Next, the stage content in reading order (left card, right card, TRY IT, questions), footer. Each stage button is a Tab stop (five stops, simple). Inside the content the order follows the screen: slider, then its number field.
- No in-page link may jump to a partly hidden section.

## V3.3 Stage specs

Template per stage: heading, lead, cards, TRY IT, questions, reset, on arrival. The numbers below were run in V2 (🔎) unless marked.

### Stage 1: One pixel, three numbers
- **Heading / lead:** `step1.heading` / `step1.lead`. (Heading without the wireframe's "BGR:" prefix, because the stage button already says BGR.)
- **Left card:** Blue, Green, Red sliders (0–255) with number fields, in that order.
- **Right card:** large rectangle, `BGR = (b, g, r)` below it (`step1.readout`).
- **TRY IT** (`step1.try`): "Set B = 255, G = 0, R = 0. What color do you see?" (Answer is on screen: a blue rectangle.)
- **Questions:** "Why BGR rather than RGB?" (`step1.q.bgr`) and "What is RGBA?" (`step1.q.rgba`); the second shows the live browser order line `step1.rgba` inside its answer.
- **Reset:** none.
- **On arrival:** orange (B 0, G 128, R 255), all three sliders free, no HSV anywhere. Engine loading starts silently.

### Stage 2: Same color, two encodings
- **Heading / lead:** `step2.heading` / `step2.lead`.
- **Left card:** the BGR sliders (same color as stage 1).
- **Right card:** rectangle, then three read-only rows: Hue (color family), Saturation (vivid or muted), Value (brightness), each a large number plus its range (0–179, 0–255, 0–255). While the engine loads the numbers read "…" (V1 §3).
- **TRY IT** (`step2.try`): compare pure red (0, 0, 255) with pink (128, 128, 255), which HSV number stays the same. Two buttons **Pure red** and **Pink** set the sliders (the only new controls, replacing V2's exercises).
- **Questions:** "Show the discovery" (`step2.q.discovery`, the spec's label) and "Why does Hue go from 0 to 179?" (`step2.q.hue`).
- **Numbers:** red BGR (0, 0, 255) = Hue 0, Saturation 255, Value 255; pink BGR (128, 128, 255) = Hue 0, Saturation 127, Value 255. 🔎 Iris V2 run; test file `v2-numbers`.
- **Reset:** none (the two presets are the way back).
- **On arrival:** the stage 1 color (orange gives H 15, S 255, V 255). The discovery stays closed.

### Stage 3: Build a color with HSV
- **Heading / lead:** `step3.heading` / `step3.lead` (the wireframe's lead; the spec's "Previously, you changed BGR…" is dropped as one sentence too many).
- **Left card:** Hue (color family), Saturation (vivid or muted), Value (brightness) sliders with gradients and number fields. Each shows its OpenCV value and unit (V1: `= 120°`, `= 100 %`).
- **Right card:** rectangle and `BGR = (b, g, r)` (`step3.bgr`).
- **All three sliders on arrival (D10, replaces the D3/D8 progressive reveal):** Hue, Saturation and Value are visible at once, as in wireframe p. 3. There is no hint, no "Show all three sliders" button, no "New" tag and no reveal announcement (keys retired in `copy.md` section 14). Reason (Wren's V3 build review, W-01): the TRY IT names S and V, and the lead says "keep the other two fixed", so hiding them made the student move Hue off 60 first. The one-at-a-time introduction now lives in the order of the TRY IT sentences: Saturation first, then Value. Lead and TRY IT keep the wireframe wording.
- **TRY IT** (`step3.try`): keep H = 60 and V = 192, move S from 255 to 128 to 0, what changes; then restore S and move V toward zero.
- **Questions:** "Do white, gray and black have a Hue?" (`step3.q.gray`) and the optional experiment "What happens to Saturation at 50 % brightness?" (`step3.q.sat50`) with the button **Set H 60, V 128** inside its answer. No swatches that give the answer away.
- **Numbers (🔎 Iris V3 run, `docs/reviews/iris-v3-numbers.md`):** main TRY IT at H 60, V 192: S 255 = BGR (0, 192, 0); S 128 = (96, 192, 96); **S 0 = (192, 192, 192), a light gray, not white**; V 0 = (0, 0, 0). Experiment at H 60, V 128: S 255 = (0, 128, 0); S 128 = (64, 128, 64); S 0 = (128, 128, 128). Only S 0 with V 255 gives white. Copy never says "S 0 gives white" here. The experiment's discovery: the gray is darker than the V 192 gray, because Value is only 128.
- **Reset:** **Reset to starting values** (`step3.reset`) sets H 60, S 255, V 192 and announces `step3.reset.done`.
- **On arrival:** H 60, S 255, V 192; all three sliders visible. The `Set H 60, V 128` button inside the experiment answer needs no reveal logic.

### Stage 4: Creating a mask
- **Heading / lead:** `step4.heading` / `step4.lead`.
- **Three cards, always together:**
  1. **Fixed pixel:** a green rectangle, `Hue = 60, Saturation = 255, Value = 192`, and "This color does not change." No slider, no marker for the pixel's hue. (Wireframe note.)
  2. **Your green rule:** Min hue and Max hue sliders with number fields, the text `Accepted hues: 45–75`, "Saturation and Value: unrestricted", and the disclosure **Optional Saturation and Value limits**. A **range indicator** may sit under the hue sliders: a thin band with two end ticks, decorative only (V3.7).
  3. **Mask:** one large rectangle, white or black, with the value **drawn inside it, large** ("255" dark on white, "0" light on black; W-02, so a white box in a white card cannot read as empty). Below it: the icon with `Matches your rule` or `Does not match your rule` (the number is no longer repeated there), the legend `step4.mask.caption` ("White = match. Black = no match.", the same legend as stage 5), then the reason line `Hue 60 is inside 45–75.` / `Hue 60 is outside 45–75.` The longer definition of a mask stays in the TRY IT box (`step4.mask.explain`). The reason line is in the body font, not monospace; only the numbers use the number style (W-05). The same applies to `Accepted hues: …` and `Saturation and Value: unrestricted`.
- **Below the cards:** TRY IT, then the mask explanation (`step4.mask.explain`, visible), then the wrap question.
- **TRY IT** (`step4.try`): move Min hue to 65, does the mask turn black, then restore 45. (Wireframe wording; its last sentence about white and black is the visible mask explanation instead of being inside the TRY IT box, as the spec lists them separately.)
- **Optional S / V limits:** a `<details>` with Min and Max Saturation and Value (0–255) and, **only while it is open**, three check lines (Hue, Saturation, Value: value, range, Pass or Fail). When S or V make the mask black while hue is inside, the reason line names the failing channel (`step4.mask.otherFail`). When closed and still restricting, the summary line shows the restriction (`step4.rule.summary`).
- **Wrap:** if Min hue > Max hue, the card shows `rule.wrapOn` and the reason line uses the wrap wording. Question "Can the minimum be above the maximum?" (`rule.q.wrap`).
- **Reset:** **Reset rule** (`rule.reset`): H 45–75, S 0–255, V 0–255.
- **Numbers (🔎 Iris V3 run):** pixel HSV (60, 255, 192) = BGR (0, 192, 0). H 45–75: 255. Min hue 65: 0. Max Value 150: 0. Wrap 170–10: 0. Edges are inclusive: min hue 60 gives 255, 61 gives 0.
- **On arrival:** white mask, `255 · Matches your rule`. S / V limits closed.
- **Result announcement:** see V3.7.

### Stage 5: From one pixel to a picture
See V3.4.

## V3.4 Stage 5

**First entry:** unless an image or a restored experiment is already active, the Fruit table loads and the stage 4 rule is applied. The student sees a working result with no click. If the sample cannot load, the V1 empty state appears with Upload and the two samples (`step5.empty`).

**Layout, top to bottom (wireframe order; the spec list is the same except that coverage and Save sit in the rule panel):**
1. Heading `step5.heading`, lead `step5.lead` (one sentence: "How much of this picture matches your green rule? Apply the same test to every pixel.").
2. Source row: **Fruit table**, **Autumn garden**, **Upload photo**. The active one is marked. Privacy note `step5.privacy` stays, small.
3. Three pictures side by side at comparable size (stacked below 37.5 rem): **Original**, **Mask**, **Isolated colors**, each with one caption (`step5.caption.*`), checkerboard behind the isolated one.
4. **Rule panel**, one card directly under the pictures:
   - Left: Min hue and Max hue sliders side by side, the disclosure **Optional Saturation and Value limits** (S and V min and max), **Reset rule**.
   - Right: `11.2 % selected` (large), `107,449 of 960,000 pixels`, the line "Share of pixels that match your rule. It is not a confidence score." (`step5.stats.note`), then **Save experiment** with its name field.
5. Disclosures, in one row of ordinary questions (W-04, no group heading, `exp.title` retired): **Why are unwanted pixels sometimes selected?** (`exp.1.q`) and **Does brightness matter?** (`exp.2.q`), both shown only while the Fruit table is the active picture, then **Can the minimum hue be above the maximum?** (`rule.q.wrap`). The student who sees speckle in the first mask finds its question one click away. `exp.3` ("Does the same rule work on another picture?") is optional: it only repeats what the picture buttons offer. Also in the rule panel: `step5.stats.note` sits directly under the count line, above the Save form (W-06); the name field placeholder is `save.name.placeholder` ("Name (optional)", W-07).
6. **Saved experiments** (`<details>`, closed; the summary shows the count, for example "Saved experiments (2)"). Inside: V1 list, Restore, Delete, Reset app data, empty state. Closed by default so the pictures stay the focus. Saving never opens it and never scrolls.

**Coverage wording:** "N of M pixels" always, with the percent. M is the processed size (V1 behaviour: large photos are scaled to 1600 px; `step5.resized` says so). The percent is a share of pixels, not confidence and not object recognition; this is said once, visibly (`step5.stats.note`).

**Explanations:** mask caption "White = match. Black = no match." Isolated caption "Only matching pixels keep their color. The checkerboard shows removed pixels." The mask is a yes-or-no record of the rule, never a recolored copy of the picture.

**Defaults (orchestrator decision):** the first picture starts at the stage 4 rule, H 45–75, S 0–255, V 0–255. **Switching pictures keeps the current rule.** There are no per-sample presets: it is "your green rule" applied to another picture. Uploads start at the same default. **Reset rule** returns to H 45–75, S 0–255, V 0–255. (V1 gave samples tuned ranges and uploads the full range; both are dropped.)

**Optional experiments (two top-level questions, W-04, shown only while the Fruit table is the active picture).** Each button sets the **whole** rule, so there is no order to follow and no reset needed between them. The UI shows live counts, not the numbers below, so nothing goes stale.

| # | Question | Button sets | What the student sees | Numbers (🔎 Iris V3 run) |
|---|---|---|---|---|
| 0 | start (default rule) | H 45–75, S 0–255, V 0–255 | green fruit and leaves, plus fine gray speckle on the wall and plate | 107,449 of 960,000 (11.2 %) |
| 1 | Why are unwanted pixels sometimes selected? | min Saturation 60 | the speckle leaves the mask; fruit stays | 65,671 (6.8 %) |
| 2 | Does brightness matter? | min Value 150 | the shaded half of each green fruit leaves; the wall speckle stays | 63,816 (6.6 %) |
| 3 | Does the same rule work on another picture? | none: choose Autumn garden | grass and bushes selected, almost nothing else | 375,615 (39.1 %) |

Why unwanted pixels are selected: on the Fruit table, 41,934 of the 107,449 selected pixels (39 %) are near-gray wall, plate and table. Their Saturation is near 0, so their hue is unreliable; min Saturation 30 already removes the wall. 🔎
Note for QA: experiments 1 and 2 give almost the same percentage (6.8 % and 6.6 %) from different pixel sets, so the copy points at the mask, not the percent.

**Save at any time:** no lesson state is needed. The name field and button are always in the rule panel. Behaviour, dialogs and storage states are exactly V1 §3 and §6 (confirmed Delete and Reset, quiet "Saved", "stored only in this browser" in `save.where`). After Save the status shows `save.done`; the Saved experiments summary count updates. Restore loads the picture and rule, clears the experiments' "active" state and moves focus to the Original heading (V1).

**Navigation to stage 5 from anywhere** is allowed. Leaving and returning keeps the picture and rule (V1).

## V3.5 How It Works

Two stories, one page, natural scrolling, diagrams next to their text. This page may be more technical than the lab. No script (V1 test H1 stays valid).

**Lead (one sentence, `how.lead`):** says there are two parts and that pictures never leave the device.

**Story A: How color selection works** (`how.a.title`)
1. **Four reds table** (V2 table, HTML table with color chips). Rows, 🔎 Iris V3 run: pure red BGR (0, 0, 255) = HSV (0, 255, 255); pink (128, 128, 255) = (0, 127, 255); dark red (0, 0, 128) = (0, 255, 128); muted dark red (64, 64, 128) = (0, 128, 128). All Hue 0. Pink's S 127 and the muted red's S 128 differ only by rounding, so never say "same Saturation". ⚠️ If V2's table used other reds, keep V2's rows only if each has Hue 0.
2. Sentence (spec §10): "Notice that all four colors have the same Hue. This makes Hue a useful starting point for finding shades of red. Saturation and Value help narrow the selection further."
3. Sentence (spec §10, required): "A mask can also be created using BGR, RGB, grayscale intensity, or other criteria. Our lab uses HSV because it is useful for exploring color families."
4. **Pipeline diagram** (V2): Original image, Convert to HSV, Apply your rule, Binary mask, Isolate and count. One line under it about red wrapping (`how.a.wrap`).

**Story B: How the app works** (`how.b.title`)
1. **Architecture diagram** (V2): Netlify static hosting, browser and JavaScript, Web Worker, OpenCV.js, WebAssembly, IndexedDB, local image processing and storage. No arrow captions.
2. Four short paragraphs, kept from V1 and shortened: OpenCV.js, WebAssembly, Web Worker, IndexedDB with the storage limits.
3. Privacy paragraph, one line.

**Required accuracy:** OpenCV is a computer vision library with Python bindings (and a JavaScript build used here). OpenCV conventionally lists color images as B, G, R. A browser canvas gives pixels as RGBA, where A is alpha, meaning opacity. Hue is 0–179 because 8-bit images store each number in one byte, so the 0–360° circle is halved. Never call the mask a grayscale conversion.

**Removed as redundant:**
- V1 numbered list "What happens to a picture" (the pipeline diagram replaces it).
- V1 "That is why step 2 onward may say Preparing the color engine…" (lab detail, not reference).
- V1 sentence "This lab converts carefully so…" and "Python tutorials show colors…" (replaced by the accuracy paragraph).
- V1 lead's list of four technologies (the architecture diagram shows them).
- V2 captions that repeat what the nearby paragraph says (all diagram captions except alt text).
- V2 intro page and the V2 color-models diagram, unless it carries something the table does not (⚠️ Maya to decide when Sable sees it; default: drop, the table carries the concept, per spec §10).

## V3.6 Resources

Header only changes (shared header). No text change.

## V3.7 Accessibility

- **Live regions (polite, one per stage, throttled to at most one announcement per second):**
  - Stage 1: `BGR = (…)` after the slider stops.
  - Stage 2: "Hue 0, Saturation 127, Value 255" (`a11y.hsv`). Preset buttons announce the new color.
  - Stage 3: `BGR = (…)`; `step3.reset.done` (D10: no reveal announcements).
  - **Stage 4: the mask result is announced** whenever the result changes: "Hue 60 matches your rule. Mask is white, 255." or "Hue 60 does not match your rule. Mask is black, 0." (`step4.mask.aria.yes` / `.no`). Moving a slider without changing the result adds no announcement; the slider's own `aria-valuetext` already speaks the new value. The cause line (`Hue 60 is outside 65–75.`) is text inside the live region so it is read with it. Check lines (limits open) are a list read on demand, not live.
  - Stage 5: "11.2 percent selected, 107,449 of 960,000 pixels." (`step5.stats.aria`), after the last slider move (debounced 400 ms ⚠️ tune with a screen reader).
  - Stage open: `a11y.stageOpened`. Save, Restore, Delete, Reset: V1 strings.
- **Disclosures:** native `<details>` / `<summary>`. The summary is the question and is the only text in the name; the browser announces expanded or collapsed. Closed content is not in the Tab order. Opening moves neither focus nor scroll. The S / V limits disclosure uses the same element (V1 used a button with `aria-expanded`; tests change accordingly). Plus or chevron icon is decorative (`aria-hidden`) and respects reduced motion (no rotation animation).
- **Range indicator (stage 4, and stage 5 if kept):** `aria-hidden="true"`, no role, no `tabindex`, `pointer-events: none`, no thumb, a different shape from the slider (band with end ticks). The accepted range is also plain text (`Accepted hues: 45–75`), so no information lives only in the indicator. Nothing is draggable on it.
- **Sliders:** native range inputs with labels, `aria-valuetext` strings from V1 (`a11y.valuetext.*`), number field after each slider.
- **Not color alone:** the mask has the number (255 or 0) and the words "Matches / Does not match your rule". Pass / Fail words in the check lines. The done mark is a check shape plus text in the name.
- **Canvases and images:** `role="img"` with updated labels (V1 `step5.alt.*`). Checkerboard is `aria-hidden`.
- **Stage buttons:** names carry state (`stage.*.aria`); `aria-current="step"` on the current one. **Label in name (W-03, WCAG 2.5.3):** the visible text is "1 BGR" (number, one space, label), so the name is "Stage 1 BGR", "Stage 1 BGR, current", "Stage 1 BGR, done", "Stage 1 BGR, current, done". No colon, because "Stage 1: BGR" does not contain "1 BGR".
- **Stage 3 live region:** `BGR = (…)` and `step3.reset.done` only. There are no reveal announcements (D10).

## V3.8 Open items

- Numbers: all confirmed by Iris (`docs/reviews/iris-v3-numbers.md`); no placeholders remain.
- Stage 3 hidden sliders versus TRY IT: resolved by D10 (all three visible).
- ⚠️ Live-region throttling and debounce values need a screen reader pass (Quinn).
- V1 keys no longer used are listed in `copy.md` section 14 (Retired).

---

# V1 baseline, superseded where V3 says so

Owner: Wren (`ux-designer-apple-hig`). Accuracy reviewer: Iris (`opencv-js-expert`). Buildability reviewer: Leo (`frontend-engineer`). All strings live in [`copy.md`](copy.md) and are referenced here by key, for example `step4.prompt.start`. Visual styling belongs to Sable (`visual-system.md`).

Evidence labels: ✅ verified (docs), 🔎 verified (source/run), 🧮 derived, ⚠️ assumption. Number sources: `docs/01-opencv-js.md` §1.3 (channel order), §1.4 (HSV ranges and reference table; orange 15,255,255 and pink 0,127,255 were run, 🔎 `knowledge/opencv-js-expert/examples/01-pixel-bgr-hsv`).

---

## 1. Principles

1. **One new idea per step**, and one new kind of control (step 5 adds upload plus Save, the documented exception in CLAUDE.md).
2. **Discover first, read second.** Every step opens in a state that already shows something, then gives one prompt to try. Text is one or two sentences next to the control. ✅ HIG *Onboarding*: "Teach through interactivity".
3. **Later controls are hidden, not disabled.** ✅ HIG *Layout*: progressive disclosure.
4. **Every number has a unit or a range.** Examples: "B 128 (0–255)", "H 15 (0–179) = 30°", "S 255 (0–255) = 100 %", "23.4 % of pixels".
5. **Not color alone.** Every pass/fail, selected/not selected and mask value has text and an icon shape as well as color.
6. **Vocabulary is fixed:** pixel, channel, hue, saturation, value, rule, mask, selected. Avoid: true/false, match, threshold value, IndexedDB, Blob, Wasm (those appear only on How It Works).
7. **Nothing persists except an explicit Save.** Lesson progress is not stored: a reload restarts at step 1. (Future idea F1 in section 10.)

## 2. The shell (all pages)

```text
+--------------------------------------------------------------+
| From Pixels to Vision          Lab · How It Works · Resources |  header, nav (3 links)
+--------------------------------------------------------------+
| [1 One pixel] [2 Two encodings] [3 H, S, V] [4 The rule] [5 A picture] |  stepper (nav, ordered list)
|                                         [engine status strip] |  only while loading or failed
+--------------------------------------------------------------+
|  <h2 tabindex=-1> Step heading                                |
|  one-line lead                                                |
|  ... the step's panels and its one new control ...            |
|  prompt (one sentence)         tip / insight (optional)       |
|  [Back]                                  [Next: ...] (when done)
+--------------------------------------------------------------+
|  status region (aria-live polite), error region (role=alert)  |
+--------------------------------------------------------------+
```

- **One step is shown at a time.** The stepper shows all five titles and lives in Sable's sticky bar (`visual-system.md` §6). Earlier steps are never shown collapsed on the page: the stepper is the way back. Each stepper item has one of four states: **done**, **current**, **available** (unlocked, not yet visited) and **locked**. Locked items are `aria-disabled` buttons with a lock icon and "Locked" in the accessible name (`stepper.locked.aria`). They stay in the Tab order so a screen reader user can find them. Pressing one only announces why it is locked. No content of a locked step is rendered.
- **Back** is always available (except on step 1). **Next** appears only when the step's "done when" is met (soft gate). It is the primary action; Back is quiet.
- Engine status (`engine.loading`, `engine.ready`): one static inline status strip (info icon plus text, no spinner), as in `visual-system.md` §9.4. When ready it changes to `engine.ready` and is removed after 3 s. Ready shows no chrome at all. It never blocks and is a status, not a control, except when it shows the init error (section 3). (This replaces the earlier always-on "engine chip".)
- How It Works and Resources are separate pages with the same header. They hold no steps.

## 3. Global states

The color engine is OpenCV.js in one worker. It **starts loading when the page opens** (HIG *Onboarding*: do not let a large download hinder the start). 🔎 Init takes about 350–430 ms in headless Chromium locally; real students on slower devices may wait longer (⚠️ measure on a slow laptop, owner Quinn).

| State | Where it matters | What the student sees | Behaviour |
|---|---|---|---|
| **Engine loading** | Steps 2–5 (step 1 needs no engine: the numbers are the slider values) | In place of values that need the engine, a short placeholder "…" with the status strip `engine.loading` ("Preparing the color engine…"), which is static (no spinner). Sliders and fields are **never disabled** while the engine loads; only the engine-dependent values wait. | Requests made before ready are queued by the client; the value appears as soon as the engine is ready. `aria-busy="true"` on the readout. When ready, status `engine.ready` is announced once, politely, only if the student actually waited (the placeholder was shown). |
| **Init error** | Any step | An inline alert (not a modal) at the top of the step: title `engine.error.title`, body `engine.error.body`, button **Retry**. Step 1 keeps working. In steps 2–5 the engine-dependent values show "Unavailable" with the same alert. | Retry creates a new worker (the client's `terminate()` then `createVisionClient()`), shows `engine.loading`, and focus stays on Retry until the result arrives. Success announces `engine.ready` and moves focus to the step heading. Failure shows the alert again. Three failures in a row add `engine.error.persist` (reload advice). |
| **Empty / no image** | Step 5 | Only the source panel (upload, two samples) and the Saved list. The rule, outputs and Save group are **hidden** until an image is loaded. Message `step5.empty`. | Restoring a saved experiment also fills it. |
| **Reading the image** | Step 5 | Status `step5.reading` while the file is decoded and scaled. | Non-blocking. A newer choice cancels the older one. |
| **Processing** | Steps 4–5 slider moves | Subtle. The previous result stays on screen at full strength. **Images and swatches are never dimmed or overlaid** (Sable, `visual-system.md` §1.2). A small text chip "Updating…" (`status.processing`, `aria-busy`) appears in the title row of the affected panel, only if a job takes longer than 150 ms (⚠️ tune). Its space is reserved so nothing shifts. No spinner, no modal. | Latest wins: results for older requests are never shown (`client.latest()`). |
| **Zero match** | Step 5 | Mask is all black, isolated panel is all checkerboard, stats read "0 of N pixels (0.0 %)". Message `step5.zero` explains what to try. | Not an error. If min S or min V is above its max, the inline note `rule.minAboveMax` names it. Save stays available. |
| **Full match** | Step 5 | Stats read "N of N pixels (100.0 %)". Message `step5.all` ("Every pixel is selected. Narrow the ranges."). | Not an error. |
| **Processing error** | Step 5 | Inline alert `process.error` with **Try again**. | Try again resends the current rule. If it fails twice, `process.error.persist` suggests a smaller picture or a reload. |
| **Storage unavailable** | Step 5 Save and list | In place of the Save group: `storage.unavailable`. The list region shows the same note. Everything else works. | Detected at first open of the database. No disabled Save button without a reason on screen. |
| **Storage full (quota)** | Step 5 Save | Inline error next to Save: `storage.quota`. The typed name and settings stay. | Student can delete an older experiment and press Save again. |
| **Blocked (another tab holds the old database)** | Save, list, Reset | Banner `storage.blocked`. A blocked **Reset** shows `storage.resetBlocked` instead, with no button: it finishes by itself when the other tab closes. | Retried when the student presses **Try again** in the banner. `onversionchange` closes this tab's connection and shows `storage.version` with **Reload**. |
| **Saved list empty** | Step 5 | `list.empty`. The **Reset app data** button is not shown. | |
| **Saved list error** | Step 5 | `list.error` with **Try again**. | |
| **Saved (success)** | Step 5 | A toast (Sable's glass toast, `role="status"`) with a check icon and `save.done`, shown for about 4 s and kept while the pointer or focus is on it. The same message stays in the live region. The new item appears at the top of the list with a persistent "Just saved" tag (`save.justSaved`, icon plus word), so nothing is lost if the toast is missed. | No dialog (HIG *Feedback*: passive status). Restore, delete and reset confirmations (`restore.done`, `delete.done`, `reset.done`) use the same toast. **Errors never use the toast**: they are inline strips next to their cause (`role="alert"`). |

All alerts are `role="alert"` (assertive) only for failures. Success and progress use `role="status"` (polite).

## 4. Step summary table

| Step | One new idea (a first-year student can say it) | One new control | Starts with (the "aha" default) | Done when | Next button |
|---|---|---|---|---|---|
| 1 | "A pixel is three numbers, in the order blue, green, red." | Three channel sliders B, G, R (0–255), each with a number field | B 0, G 128, R 255 (orange) | Changed any channel at least once | "Next: Same color, two encodings" |
| 2 | "The same color has two encodings, and HSV separates color from strength and brightness." | None. Same three sliders; adds an HSV readout | Carries over the step 1 color (orange: H 15, S 255, V 255) | Changed the color at least **twice** while in step 2 | "Next: Hue, saturation, value" |
| 3 | "H, S and V each do one job." | HSV sliders, **one at a time**: H, then S after H moved, then V after S moved | H 15, S 255, V 255 (always orange, so the aha is predictable) | Moved all three | "Next: Is this pixel in the range?" |
| 4 | "A rule turns a color into yes (255) or no (0)." | The rule: min and max for H, S, V | Pixel fixed at orange (RGB 255, 128, 0 = HSV 15, 255, 255). Rule H 0–30 (0°–60°), S 0–255, V 0–255, so the first view already shows **255 · Selected**. (Orchestrator-reviewed fix M3: with 0–30 the max can't drop below the min, so dragging never switches wrap on by accident.) | The result has been **both 255 and 0** | "Next: Find a color in a picture" |
| 5 | "The rule runs on every pixel of a picture; coverage is selected ÷ total." | Upload (and two sample scenes), plus Save (documented exception) | Samples start with a tuned range (section 8). An upload starts at the full range (100.0 %) | None (last step) | none |

**Why sliders for step 1 (a choice the user left open):** three channel sliders teach "channels" better than a color picker, because moving one slider changes one number and the order B, G, R is on screen every time. A color picker hides which number changed. Presets are not added, because presets would be a second control kind. ⚠️ The browser color picker also varies by OS (knowledge doc 01).

## 5. Step specs

Each step lists: layout order (top to bottom on a narrow screen; the same order left to right on a wide screen), controls, defaults, behaviour, revisit rules.

### Step 1: One pixel, three numbers

**Concept:** a pixel is numbers. OpenCV (Python) lists them in **B, G, R** order; browsers use **R, G, B, A**.

**Layout order**
1. Heading `step1.heading` and lead `step1.lead`.
2. **Swatch** "Your pixel" (opaque, large, exact color; Sable: no tint over it).
3. **Three channel rows**, in the order **Blue, Green, Red** (the order is part of the lesson). Each row: label ("Blue (B)"), slider 0–255 with "0" at the leading end and "255" at the trailing end, number field 0–255.
4. **Readout** `Pixel (B, G, R) = (0, 128, 255)`, in a polite live region (throttled).
4b. **Browser order, read-only** `step1.rgba`: one text line "Browser (R, G, B, A) = (255, 128, 0, 255)", under the readout. It is output, not a control. It shows the array-order lesson once, in numbers, without a second set of bars (Sable: one display per number).
5. **BGR note** `step1.bgrNote` (two sentences).
6. **Prompt** `step1.prompt`. One tip `step1.tip`.

**Behaviour**
- Sliders update the swatch and numbers live, with no engine needed. The number field accepts typed values and clamps to 0–255 (non-numeric input keeps the previous value).
- The slider fill is a neutral channel bar (Sable decides). Do **not** tint tracks with the channel color in a way that makes the bar the only cue.
- No presets, no color picker, no HSV anywhere on this screen.

**Done when:** any of the three values has been changed by the student (not by a program) once. Then show `step1.done` and **Next**. Not required: the student answering the prompt.

**Revisit:** values are kept. Step 1 is always reachable from the stepper.

### Step 2: Same color, two encodings

**Concept:** BGR and HSV describe the same color. HSV puts "which color" in H alone.

**Layout order**
1. Heading, lead.
2. Swatch (same color).
3. **Two panels side by side** (stacked on narrow screens), same swatch above both:
   - Panel **BGR** (`step2.bgr.title`): B, G, R with ranges. The three sliders from step 1 stay here (no new control).
   - Panel **HSV** (`step2.hsv.title`): read-only H, S, V, each as "H 15 (0–179) = 30°", "S 255 (0–255) = 100 %", "V 255 (0–255) = 100 %". Values that differ from the **starting red** get a brief text-plus-shape marker "changed" (not color alone; ⚠️ Sable to design; respects reduced motion). The baseline is the last time the color was exactly red (B 0, G 0, R 255); before the student has set red, it is the color at arrival in step 2. Reason (Iris M4): red to pink takes two moves, and the in-between color has a different hue (B 128 first gives H 165; G 128 first gives H 15), so a "since the last move" marker would flag H and contradict the answer. Measured against red, only S is marked once the color is pink. ⚠️ Leo to confirm this is simple to build (it needs one stored baseline color, no new control).
4. **Why HSV** `step2.why` (two sentences) and **hue units** `step2.hueUnits` (one sentence).
5. **Prompt** `step2.prompt`: red (note its HSV), then pink; compare both with red.

**Behaviour**
- HSV comes from the worker (`convert-pixel`, RGBA → RGB → HSV; 🔎 never BGR2HSV on RGB data, `docs/01` §1.3). Before the engine is ready, the HSV values show the loading placeholder (section 3).
- Orange (B 0, G 128, R 255) reads H 15, S 255, V 255 (🔎 run).
- The answer line `step2.answer` appears only **when the color is exactly red-to-pink's pink** (B 128, G 128, R 255, 🔎 HSV 0, 127, 255). Discovery first: no spoiler before then.

**Done when:** the color has been changed at least twice while step 2 is open. Then **Next**.

**Revisit:** same state as step 1 (one shared color). Changing it here changes step 1's values, and vice versa.

### Step 3: Hue, saturation, value

**Concept:** H, S and V each do one job: H is the color, S is the strength (gray to vivid), V is the brightness (black to bright).

**Layout order**
1. Heading, lead.
2. Swatch (built from H, S, V).
3. **Hue row first.** Label "Hue (H)", slider 0–179 with number field; beside it "= 30°" (H × 2). Prompt and tip for hue (`step3.hue.tip`).
   Under the hue row, until it is moved, one quiet line `step3.hint.s` ("Move hue, and the next slider joins you.") so a sighted student knows something will appear.
4. **Saturation row appears after hue has been moved** (focus does not jump; a polite announcement `step3.reveal.s`). It is added **below** the existing rows, so nothing above it shifts, with no entrance animation. Its label carries a text tag "New" (`step3.new`) until it is moved. Range 0–255 with "= 100 %".
5. **Value row appears after saturation has been moved** (`step3.reveal.v`), same pattern (`step3.hint.v` under saturation, "New" tag). Range 0–255 with "= 100 %".
   On narrow screens the swatch must stay in view while the student drags (Sable: sticky live result, review finding V-10).
6. **Read-only BGR readout** for the same color ("Same color in BGR: (0, 128, 255)"), so the encodings stay connected. The BGR sliders are **not shown** in this step: two ways to set one color would break "one control at a time". (Deviation from `03-step-unlock-model.mjs`, which keeps `colorPicker` visible in step 3; see section 9.)
7. **Good to know** `step3.gray` after V has been moved (optional insight, never required). It talks about what OpenCV does when it **converts** a gray pixel (gives H 0); the student's own hue slider keeps its value even at S 0 (Iris M2, m4). Correct point: grays get H 0 like red, so hue alone can't separate them, but saturation (S 0) can.

**Behaviour**
- Start values are always H 15, S 255, V 255 (orange). They do not carry over from step 2, so the aha (S to 0 removes the color, white at full V; V to 0 turns black) always works. 🔎 Iris run: HSV 15,0,255 and 90,0,255 give white; 15,0,128 gives gray. V stays hidden until S has moved, so V is 255 when S first reaches 0 and the swatch turns **white**, not gray (Iris M1).
- Each slider change sends `hsv-to-color` (HSV → RGB, then BGR for the readout). While the engine loads, the swatch uses the last known color and shows the loading status. (⚠️ Leo: the swatch could be drawn from a small JS HSV→RGB table for instant feedback, but the BGR readout must come from OpenCV so that students see OpenCV's numbers. Decision for Leo and Iris; default is to wait for the engine.)
- Number field clamps H to 0–179 and S, V to 0–255.
- Hue slider is a normal linear slider (leading = 0, trailing = 179). ⚠️ A circular control is a design option in the HIG, not used here (one control kind, simpler keyboard use).

**Done when:** each of H, S, V has been moved by the student. Then **Next**.

**Revisit:** values kept. If the student returns, all three rows stay visible.

### Step 4: Is this pixel in the range?

**Concept:** a **rule** (min and max for H, S, V) turns a pixel into **255 (selected)** or **0 (not selected)**.

**Layout: three distinct panels, in this order, each with its own heading and a number badge so that data, rule and result are never confused.** (Sable styles them as three separate opaque content panels; the control layer is only the sliders.)

```text
+------------------+   +----------------------------+   +--------------------------+
| 1  Pixel data    |   | 2  Rule                    |   | 3  Result                |
| [swatch, locked] |   | Hue   min [0]  max [30]    |   | H: 15 is in 0-30   PASS  |
| BGR 0, 128, 255  |   | v Also limit S and V       |   | S: 255 is in 0-255 PASS  |
| H 15  S 255 V 255|   |   Sat min [0] max [255]   |   | V: 255 is in 0-255 PASS  |
| "Never changes"  |   |   Val min [0] max [255]    |   | [ white 255 ] 255 · Selected |
+------------------+   +----------------------------+   +--------------------------+
```

1. **Pixel data** (locked, no controls): swatch, BGR numbers, HSV numbers with units, `step4.pixel.note` ("This pixel never changes. Only the rule does.").
2. **Rule** (the one new control): three rows, H, S, V, each with **min** and **max** (slider plus number field). **Hue is expanded; S and V are inside a disclosure** "Also limit saturation and value" that is closed at first (progressive disclosure). Defaults: H 0–30, S 0–255, V 0–255 (Iris M3: 🔎 run, with H 10–20 a student dragging max below 10 triggers wrap and the pixel is selected again before wrap is taught; with 0–30 the fail zone for max is 0–14 and there is no wrap). Each value shows its unit: hue "= 60°", S and V "= 100 %". Bounds are inclusive and the copy says so (`step4.lead`, `step4.tip.first`). Note: dragging min above 30 would still switch wrap on; the prompt does not ask for it, and `rule.wrapOn` explains it if it happens.
3. **Result**: three check lines (one per condition, always all three, even when the S and V rows are collapsed). Each line is a Pass or Fail chip (icon plus word) and the full sentence. **Pass and Fail appear only here, never inside the Rule panel**, so rule and result stay separate. When S and V are collapsed, the disclosure button shows their current ranges as text (`step4.rule.summary`). Then the **mask pixel**: a large square, white for 255 or black for 0, with the text "255 · Selected" or "0 · Not selected" plus an icon (check mark / cross shape). Not color alone.

**Behaviour**
- Check lines come from `threshold-pixel` (`{checks:{h,s,v}, pass, maskValue}`) with copy `step4.check.pass`, `step4.check.fail`, `step4.check.passWrap`, `step4.check.failWrap`. Text always states the values: "Hue: 15 is in 0–30. Pass."
- **Hue wrap (team decision, `docs/design/` contract):** bounds are inclusive. If **min H > max H**, the hue condition is "H ≥ min **or** H ≤ max". The rule shows the note `rule.wrapOn` ("Wrap is on: selects hues from {min} to 179 and from 0 to {max}.") and the check line uses the wrap wording (`step4.check.failWrap`: "Hue: 15 is not 170 or more, and not 10 or less. Fail."). The one tip `tip.wrap` explains the idea (red sits at both ends). It appears in step 4 after the student first sees both 255 and 0, and again in step 5.
- For S and V, **min > max selects nothing**: `rule.minAboveMax` appears next to that row ("Min is above max, so no value can pass."). Input is never blocked; this is a valid experiment.
- Result updates live as sliders move (worker `threshold-pixel` on a 1×1 pixel; fast; no "Updating…" state is expected).
- Number fields clamp to range (H 0–179; S, V 0–255).
- **Prompts in order:** (a) on arrival, result is 255: `step4.prompt.start` ("Move the upper hue below 15."), with the tip `step4.tip.first` ("The pixel's hue, 15, is between 0 and 30, so the rule says yes. The min and max count as inside."). (b) After a 0 has been seen and 255 has not been seen again: `step4.prompt.back` ("Now change the rule so the pixel is selected again."). (c) After both: `step4.done`.

**Done when:** the result has been 255 **and** 0 at least once during step 4 (the arrival state counts as the first 255). Then **Next**. Only seeing 255 never unlocks step 5 (🔎 `03-step-unlock-model.mjs`).

**Revisit:** the rule is kept. Step 4 does not carry into step 5.

### Step 5: Find a color in a picture

**Concept:** the same rule runs on every pixel. The **mask** is the 255/0 result for the whole picture; **coverage** is selected ÷ total.

**New controls (documented exception):** upload (with two sample scenes as alternatives, part of the same "choose a picture" job) and Save. The min/max rule is the same control as step 4.

**Layout order**
1. Heading, lead.
2. **Choose a picture** panel (a plain panel, no drop target; drag and drop is future idea F4). It stays in the page as a compact row after a picture is loaded, so the student can choose another one (`step5.source.another`): **Upload JPG or PNG** button, then two sample buttons ("Fruit table", "Autumn garden"). Beside them, the line `step5.samplesNote`: "Sample scenes are generated pictures, not camera photos." and the privacy line `step5.privacy`. Keyboard drag-and-drop is not offered (⚠️ drag-and-drop would be a second way in; not required; Leo may add it only if it does not add a visible control).
3. When no picture is loaded: `step5.empty` and the **Saved experiments** section (collapsed region, always reachable). Nothing else.
4. Once loaded, in this order:
   a. **Rule** (the six fields from step 4, hue always visible this time, S and V visible), with the `tip.wrap` tip.
   b. **Selected count and percent** (the coverage meter, V-19): "Selected: 123,456 of 1,920,000 pixels", "6.4 % of the picture", plus a horizontal bar (number plus bar, never bar alone). At tablet and desktop widths it is Sable's compact one-row layout, directly under the rule card, so the student sees the number change right beside the slider they are moving (cause next to effect). Below 37.5 rem it uses the default stacked layout (see visual-system §7.8 and the live strip fallback). Order confirmed: 🧮 in the earlier order (rule, images, meter) the meter lands near 900 px at 1366 × 768, below the fold; the meter is the "aha" of step 5, so it must stay visible.
   c. **Three picture panels:** **Original**, **Mask** (black and white), **Isolated colors** (selected pixels keep their color; the rest show a checkerboard). On wide screens they sit in one row, on narrow screens stacked. Each panel has a one-line caption (`step5.caption.*`) and a text alternative that updates with the result.
   d. **Save group:** name field, **Save experiment** button, note `save.where`.
   e. **Saved experiments** list (section 6).

**Defaults (the "aha")**
- Upload: min H 0, max H 179, min S 0, max S 255, min V 0, max V 255. Result: 100.0 % selected, mask all white. The prompt `step5.prompt.upload` says "Narrow the hue range to find one color." The first move from full range already changes the mask.
- Sample scenes load with a **starting range** that visibly isolates one color (copy `step5.prompt.sample`). Proposed starting ranges, ⚠️ to be tuned against the generated scenes by Leo and checked by Iris (they cannot be fixed before the images exist):
  - Fruit table: green leaves, H 35–85, S 80–255, V 40–255 (Iris m1: sensible; 🔎 run).
  - Autumn garden: orange, **H 10–20, S 150–255, V 150–255** (Iris M5: the earlier H 10–25, S 100–255, V 80–255 also selected browns and gold; 🔎 run).
  - Contract for Leo: **Fruit table** must contain red, orange and green regions and a white or gray region (red shows the wrap tip; gray shows "low saturation"). **Autumn garden** must contain orange or yellow, green and a dark region. Both must be mostly saturated, large flat color areas so percentages are easy to predict.
  - Color contract added by Iris (Leo tunes, Iris re-checks against the generated images, Quinn asserts coverage): Autumn garden orange object H 13–17, S ≥ 200, V ≥ 200; any dark region V ≤ 70 (so brown does not leak in); any yellow H ≥ 28 (gold and amber at H 22–25 would be selected). Fruit table greens H 50–70, S ≥ 120, and no yellow-green near H 35.

**Behaviour**
- Upload accepts JPG and PNG only (file picker `accept="image/jpeg,image/png"`; also check the type after choosing, since the picker can be bypassed). Errors: `upload.error.type`, `upload.error.read`, `upload.error.size`.
- Large pictures are scaled down so the long edge is at most 1600 px (project rule). A note `step5.resized` says so; the **original file is kept** for Save.
- Moving a slider sends `threshold-image` (latest wins). The three pictures update together. The count, percent and bar update with them. Text alternatives: Mask "Mask: 23.4 % of pixels selected." Isolated "Isolated colors: 23.4 % of pixels kept, the rest transparent." Original "Original picture, 1600 by 1200 pixels." (name added when known).
- Choosing a new picture replaces the current one without a confirmation: it is a normal action and nothing is lost (settings can be reset to defaults). If the student has a **named, unsaved** experiment in progress (typed name), no confirmation either (HIG: do not warn when no meaningful data loss; the student can redo it in seconds).
- **Hue wrap tip** `tip.wrap` is shown once as an info tip under the hue row. It is not required. It also says to raise min saturation: the upload default is S 0–255, and with a wrapped red rule every white, gray and black pixel (H 0) would be selected too (Iris m2, 🔎 run).
- The red example for the tip: min H 170, max H 10 selects red (✅ pinned rule). 🔎 On the QA fixture, one range 0–10 selects 40 % and the wrapped range 50 % (`knowledge/opencv-js-expert/examples/02-threshold-mask-coverage`); do not quote those numbers as universal.

**Done when:** none (last step). Optional closing line `step5.done` appears after the student changes the rule on a loaded picture.

**Revisit:** moving back to steps 1–4 keeps the loaded picture and rule in memory for the session (the worker's cached image stays until the student chooses another). Returning to step 5 shows them again, with no reprocessing unless the rule changed.

## 6. Save, Saved experiments, Restore, Delete, Reset

Follows `knowledge/ux-designer-apple-hig/examples/02-save-delete-reset-copy.md` and HIG *Alerts* and *Feedback*. Storage contract: `site/js/storage/experiments.js` (Nora).

| Flow | UI | Rules |
|---|---|---|
| **Save** | Name field (placeholder `save.name.placeholder`, max 60 characters) and **Save experiment** | Only in step 5, only after a picture is loaded. An empty name saves as the fallback `save.name.fallback` ("Untitled experiment"). Duplicate names are allowed. The record holds the original file, thresholds, name, date and coverage (and count). The note `save.where` always sits beside the button. Success is quiet (`save.done`). While saving, the button label stays and the status says `save.saving`; double presses are ignored. |
| **List** | Section **Saved experiments** (`list.title`), newest first. Each item: name, date and "{p} % selected" with the pixel count (`list.item.count`), the saved range as numbers (`list.item.thresholds`, a wrapped hue reads "(wraps)"), and two buttons **Restore** and **Delete** (their accessible names include the experiment name) | No thumbnails (the list has no image Blobs). Always reachable from step 5, including before any picture is loaded. |
| **Restore** | **Restore** on an item | No confirmation. Loads the saved picture, sets the six values, fills the name field, shows `restore.done` and moves focus to the Original panel heading. If the file can't be read: `restore.error`. Any unsaved settings in step 5 are replaced; this is a deliberate low-stakes action. |
| **Delete one** | Dialog `dialog.delete.*` | **Cancel** is leading, **Delete** is trailing and uses Sable's destructive style (red, word plus trash icon, so never color alone; changed from the earlier "plain" style, because there is no undo and the style costs nothing). Initial focus is on Cancel and Enter never triggers Delete (see dialog behaviour). After deleting: `delete.done` and focus moves to the next item, or to the list heading if the list is now empty. |
| **Reset app data** | Button **Reset app data…** at the bottom of the Saved section, shown only when the list has at least one item | Dialog `dialog.reset.*`. Red confirm button, initial focus on Cancel, Enter never triggers Reset (orchestrator decision, see dialog behaviour). After reset: `reset.done` and the empty state. Resetting deletes the database; it never touches the current picture on screen. |

**Dialog behaviour (both)**
- `role="alertdialog"`, labelled by its title, described by its body. Focus is trapped inside while open and returns to the control that opened it (or to the list heading if that item no longer exists).
- Escape = Cancel. Clicking outside = Cancel.
- **Orchestrator decision (resolves V-20):** the confirm buttons (**Delete** and **Reset data**) are **red** (Sable's destructive style, word plus icon, never color alone). **Initial focus goes to Cancel**, the least destructive action (WAI-ARIA alertdialog pattern). **Enter never triggers the destructive action**: no button is a default or submit button, so Enter from the initial focus only presses Cancel; the confirm button runs only after Tab moves focus to it. Tab order: Cancel, then the confirm button. Both dialogs behave the same. This replaces my earlier rule (initial focus on the dialog title, no default) and agrees with Sable's §9.1. The dialog sheet is opaque: confirmed. ⚠️ Leo/Quinn: Enter on a focused confirm button activates it like any native button; the decision covers the initial state and any implicit default, not a deliberately focused button. QA to test.
- Button titles are one or two verbs. No "Yes", "No" or "OK".

**Dialog counts:** the Reset body names the real number ("All 3 experiments…", "The 1 saved experiment…"; copy `dialog.reset.body.one` and `.many`).

## 7. Keyboard, focus and screen reader behaviour

Shared with Sable and Leo; Quinn tests it. The patterns follow the `web-accessibility` skill and the tested examples (`frontend-engineer/03-accessible-slider`, `qa-test-engineer/03-keyboard-walkthrough`).

### 7.1 Tab order (per step)
1. Skip link ("Skip to lesson") → header nav (Lab, How It Works, Resources) → stepper (all five items; locked ones are `aria-disabled`) → step content in layout order → Back → Next → status regions (not focusable).
2. In each channel or rule row: slider, then its number field (so a keyboard user can type an exact value).
3. Step 4: Pixel data panel has no tab stops. The disclosure "Also limit saturation and value" is a native `button` with `aria-expanded`.
4. Step 5: Upload, Sample 1, Sample 2 → rule rows → Save name field → Save experiment → Saved list buttons → Reset app data.

### 7.2 Sliders and fields
- Native `<input type="range">` with a visible `<label>`. Arrow keys ±1, Page Up/Down ±10, Home/End min/max (native).
- `aria-valuetext` always includes the unit. Strings: `a11y.valuetext.*`, for example "Blue 128", "Hue 15, 30 degrees", "Saturation 255, 100 percent", "Value 255, 100 percent", "Minimum hue 10, 20 degrees".
- The number field has its own label ("Blue, exact value") and `inputmode="numeric"`. Typing updates the slider on input; values clamp on blur or Enter. An invalid entry restores the last good value and announces `field.invalid`.

### 7.3 Focus management
- When a step opens (Next, Back or the stepper), focus moves to that step's `<h2 tabindex="-1">`, and the status region announces `a11y.stepOpened` ("Step 3 of 5: Hue, saturation, value."). Focus never jumps on slider input.
- When **Next** appears it is not focused automatically. A polite announcement says `a11y.nextReady`. (An auto-focused button would steal focus mid-drag.)
- When a slider row is revealed in step 3, focus stays where it is; a polite announcement names the new row.
- After the init-error **Retry** succeeds, focus moves to the step heading. After a dialog closes, focus returns to the opener.
- After Restore, focus moves to the Original panel heading.

### 7.4 Live regions and text alternatives
- **Result readouts** are `aria-live="polite"` and throttled (at most one announcement per second; ⚠️ tune with a screen reader). Step 4 result: "Selected, 255" or "Not selected, 0", with the three checks available as a list that is read on demand, not on every change.
- Step 5 stats: "Selected 123,456 of 1,920,000 pixels, 6.4 percent."
- Canvases and images are `role="img"` with an `aria-label` that is updated with the summary (section 5, step 5). Decorative checkerboards are `aria-hidden`.
- Swatches: `role="img"`, `aria-label` such as "Color swatch: blue 0, green 128, red 255". Swatches never rely on color alone: the numbers are next to them.
- Alerts (`role="alert"`) for errors; `role="status"` for progress and success.
- Pass/fail icons have text equivalents; the text "Pass" or "Fail" is always present.

### 7.5 Motion and zoom
- Respect `prefers-reduced-motion` (the toast appears and disappears instantly; the "Just saved" tag and the live region keep the message) and `prefers-reduced-transparency` (the toast and header become solid).
- Layout works at 200 % text zoom: panels stack; numbers never truncate.

## 8. Defaults and example values (all from `docs/01` §1.4, 🔎 run)

| Where | Color | RGB | BGR | HSV (OpenCV: H 0–179, S, V 0–255) |
|---|---|---|---|---|
| Steps 1–4 start | Orange | 255, 128, 0 | 0, 128, 255 | **15, 255, 255** (= 30°, 100 %, 100 %) |
| Step 2 prompt, first | Red | 255, 0, 0 | 0, 0, 255 | 0, 255, 255 |
| Step 2 prompt, answer | Pink | 255, 128, 128 | 128, 128, 255 | **0, 127, 255** (= 0°, 50 %, 100 %) |
| Step 3 S-to-0 result | White (V 255) | 255, 255, 255 | 255, 255, 255 | 0, 0, 255 (a slider H stays as set; 🔎 Iris run: 15,0,255 and 90,0,255 give white) |
| Step 3 gray tip | Gray | 128, 128, 128 | 128, 128, 128 | 0, 0, 128 (H 0 appears when OpenCV converts a gray pixel) |

Percent conversion for display: round(value ÷ 255 × 100) to the nearest whole percent (127 → 50 %, 128 → 50 %). Hue degrees: H × 2 (exact; H 179 = 358°).

## 9. Unlock model and differences from the knowledge example

Based on `03-step-unlock-model.mjs` (🔎 passes). Differences, for Leo:

| Topic | Example model | This spec | Why |
|---|---|---|---|
| Step 3 BGR controls | Color picker stays visible | BGR sliders are hidden; BGR is a read-only readout | Two ways to set one color break "one control at a time" |
| Step 1 control | `colorPicker` | Three channel sliders | User allowed it; teaches channels better |
| Step 2 "done" | 2 color changes | Same (2 changes while in step 2) | Unchanged |
| Step 4 control | `hsvRange` | Same; S and V behind a disclosure | Progressive disclosure |
| Step 5 | upload, hsvRange, save | Same plus sample scenes and the Saved list | User requirement; samples count as part of "choose a picture" |
| Progress | In memory | In memory only; reload restarts | Nothing persists except Save |

Unlock rules: a step unlocks when the previous step's "done when" is true. Unlocking never moves the student automatically. A locked step cannot be opened by URL hash or keyboard (the stepper entry is plain text). Unlocked steps stay reachable in any order. State is kept for the session.

## 9b. Decisions on Sable's open items (`visual-system.md` §14)

| Her item | Decision |
|---|---|
| Dialog sheet opaque? | **Confirmed opaque.** Focus and button style differ from her §9.1, see section 6 and review findings. |
| Step 4 Rule panel: one channel or all three? | **All three, with a disclosure.** Hue is expanded. S and V sit behind "Also limit saturation and value" (`step4.rule.more`), closed at first. Pass and Fail live only in the Result panel. |
| Toast | Success messages only. Errors are inline strips. |
| Engine status | Static inline strip while loading, none when ready. Controls are not disabled while loading. |

## 10. Future ideas (logged, not built)

- **F1** "Skip ahead" or remembering progress across reloads (needs storage beyond Save; currently out of scope).
- **F2** Prediction prompts with a "Check my guess" control (a second control kind).
- **F3** Circular hue slider (HIG option).
- **F4** Drag and drop for upload.
- **F5** Selecting several colors, other color spaces, filters (out of scope by project rule).

## 11. First-time-student walkthrough (run after Build, per built step)

For each step, a first-year student should be able to answer without help. Report any "no" to the orchestrator.

| Step | Questions |
|---|---|
| 1 | Can they say what the three numbers are? Do they notice B comes first? Did they understand "A is opacity" or skip it? |
| 2 | Can they say what differs in HSV between pink and red (only S)? Can they say why HSV helps? |
| 3 | Did they notice saturation 0 drains the color (white at full value) and value 0 gives black? Did the one-at-a-time reveal feel natural? |
| 4 | Can they tell the three panels apart (pixel, rule, result)? Did they flip 255 to 0 within a minute? Do they understand why "min above max" gives 0? |
| 5 | Can they isolate a color on a sample in under two minutes? Can they read the %? Did they find Save, Restore, Delete and Reset? Did they understand the wrap tip? |
| Everywhere | Is every number labelled with a unit or range? Is the status clear during loading? Can they finish with the keyboard only? |
