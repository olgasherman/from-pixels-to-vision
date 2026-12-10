# UX flow: From Pixels to Vision (Version 2, "Guided Learning")

Owner: Wren (`ux-designer-apple-hig`). Accuracy reviewer: Iris (`opencv-js-expert`). Buildability reviewer: Leo (`frontend-engineer`). All strings live in [`copy.md`](copy.md) and are referenced here by key, for example `step4.purpose`. Visual styling belongs to Sable (`visual-system.md`). Why V2 exists: [`../educational-review-v2.md`](../educational-review-v2.md) (findings F1 to F9). Version 1 of this file is preserved on `main` and tag `v1.0`.

Evidence labels: ✅ verified (docs), 🔎 verified (source/run), 🧮 derived, ⚠️ assumption. Numbers: `docs/01-opencv-js.md` §1.3 and §1.4. Run-verified in `knowledge/test-results.md` (Chromium, OpenCV.js 4.13.0): red 0,255,255; orange 15,255,255; pink 0,127,255; dark red 0,255,128; white 0,0,255; gray 0,0,128. All V2 experiment numbers are now 🔎 run by Iris on the real build: `docs/reviews/iris-v2-numbers.md` (stage 2 exact integers, stage 3 component values, stage 4 pass/fail, stage 5 Fruit table presets and counts). Where this file and hers differ, hers wins. Still ⚠️: S 60 visibility on a real screen (Quinn).

---

## 1. Principles

1. **Every stage delivers at least one aha.** Pattern: **Set up → Predict → Experiment → Observe → Understand** (section 5).
2. **Purpose before mechanism.** Say what an idea is for before showing the control (F5).
3. **One variable at a time.** In guided mode only the variable under test can change. Everything else shows "Fixed" (F1).
4. **Guided is the default. Free exploration is always one click away.** No quiz engine, grading, accounts or stored progress.
5. **At most one new control per stage** (stage 5 keeps its documented exception: upload plus Save, now inside Free exploration). Shared controls that appear on every stage (the Guided / Free switch, "Load starting values", "Reset this experiment", prediction choices) are part of the learning pattern, not new lab controls.
6. **Instructions come before or beside their controls, never below the large interface** (F2).
7. **Every number has a unit or a range.** Not color alone: every pass/fail, selected, correct or not-quite has text and an icon shape.
8. **Vocabulary is fixed:** pixel, channel, hue, saturation, value, rule, mask, selected. Technical words (OpenCV.js, WebAssembly, Web Worker, IndexedDB) appear only on How It Works.
9. **Nothing persists except an explicit Save.** Predictions, experiment progress and unlocks live in memory for the session. A reload restarts at the introduction.
10. **No formulas** before or inside the experiments. Definitions are in plain words.

---

## 2. The introduction

### 2.1 Where it is

The Lab page opens on an **Introduction view** (not a sixth step). The stepper is not shown until the student presses **Start with step 1** (`intro.cta`). Afterwards a quiet text link **Introduction** (`intro.link`) at the leading end of the stepper bar, and the small header mark, both return to it. Session memory only: a fresh load shows it again, and a returning student is one click from step 1.

### 2.2 Layout (wide screens; stacked on narrow)

```text
+----------------------------------------------------------------------+
| [mark] From Pixels to Vision                Lab · How It Works · Resources |
+----------------------------------------------------------------------+
|  Same color. Different numerical descriptions. Different purposes.   |  intro.title (h1)
|  intro.lead (2 sentences)                                            |
|  +----------------------------------------------------------------+  |
|  | IDENTITY ILLUSTRATION (section 2.3), full width, compact height |  |
|  +----------------------------------------------------------------+  |
|  intro.ill.caption, then intro.ill.rule (the rule, in numbers)       |
|  Why are there different ways to describe a color?   intro.why       |
|  [ RGB ] [ BGR ] [ RGBA ] [ HSV ]    four cards, one per encoding    |
|  intro.how (how the lab works: predict, try, see; guided or free)    |
|  [ Start with step 1 ]                          intro.noformulas     |
+----------------------------------------------------------------------+
```

- The key message is the page's `<h1>` and the largest type on the view.
- Four cards in a row (two by two on narrow screens). Each card: a tiny decorative glyph (aria-hidden; Sable designs: RGB three dots, BGR the same dots in reverse order, RGBA the dots over a checkerboard, HSV three small bars), the name, and 1 to 2 plain sentences (`intro.rgb.*`, `intro.bgr.*`, `intro.rgba.*`, `intro.hsv.*`). No formulas, no conversion maths, no code.
- Mention that the step order is fixed and how unlocking works in one line (`intro.unlock`), so F3 is addressed before step 1.
- The primary action is the only filled button: **Start with step 1**. Focus is not moved on load. After pressing Start, focus moves to the step 1 heading.

### 2.3 The identity illustration (original SVG, local, no external fonts or images)

Story it tells, left to right: **colored pixels → HSV numbers → binary mask → vision**. Four zones with visible text labels `intro.ill.pixels`, `intro.ill.numbers`, `intro.ill.mask`, `intro.ill.vision` (so the meaning does not depend on the art).

1. **Pixel grid**, 6 columns x 4 rows (24 cells). Cell colors (R red, G green, B blue, N pale neutral beige, O orange):

   ```text
   row 1:  B B G G N N
   row 2:  B O O G N R
   row 3:  O O O R N R
   row 4:  O O G G N N
   ```
   Suggested fills: O = orange (255,128,0), R = red, G = green, B = blue, N = pale beige (low saturation). One orange cell (row 3, column 2) is outlined.
2. **Numbers.** A leader line from the outlined cell to three short stacked values: `H 15`, `S 255`, `V 255` (orange; 🔎 run). Each number has a one-letter caption. No formulas.
3. **Mask grid.** The same grid, identical cell size, black and white. **White = selected** exactly where the rule passes. Everything else black. Cells are outlined so the correspondence to the pixel grid is visible. Do not use a grayscale gradient.
   - **Update (orchestrator, Sable):** the illustration is now a **5 x 5 grid with an orange story**, designed by Sable (`visual-system.md`). The 6 x 4 layout drawn in item 1 above is superseded. Sable's grid is the source of truth for cell positions.
   - **The rule is stated in the intro copy** (`intro.ill.rule`): **H 8–22, S 100–255, V unrestricted (0–255), selecting 9 of the 25 cells**, the orange ones. The mask must be exactly what this rule gives on the grid's cell colors. A pale low-saturation cell that shares the orange hue family is a good lesson (hue passes, saturation fails, so it is black), as in stage 5. ⚠️ Iris verifies the final SVG's cell colors against this rule (the earlier H 10–20 / 7-cell rule was checked on an older draft and is not used).
4. **Eye.** A stylized eye with a **green iris** (the project's identity accent). It sits at the trailing end, with a short arrow from the mask. Decorative shape, no face.

Rules for Sable and Leo:
- One SVG with `role="img"`, `<title>` and `<desc>` carrying `intro.illustration.alt`. Visible zone labels are real text, not part of the art.
- Neutral background. The only strong colors are the experimental colors of the pixel grid and the green iris.
- Works in light and dark themes. Respects `prefers-reduced-motion` (it is static; no animation is required or specified).
- **Navigation mark:** a smaller version of the same idea, 3 x 3 grid plus a small eye, in the header beside the title. `aria-hidden="true"` (the title text names the site). The mark links to the introduction.
- The mask must never contradict the pixel grid. Add a test or a comment in the SVG source that lists the 9 white cells and the rule (H 8–22, S 100–255), so Quinn can recompute the mask from the cell colors.

---

## 3. The shell (all pages)

```text
+--------------------------------------------------------------+
| [mark] From Pixels to Vision    Lab · How It Works · Resources |
+--------------------------------------------------------------+
| Introduction | [1 One pixel] [2 Two encodings] [3 H, S, V] [4 The rule] [5 A picture] |
|                                         [engine status strip] |  only while loading or failed
+--------------------------------------------------------------+
|  <h2 tabindex=-1> Step heading                                |
|  Mode switch:  (o) Guided experiments  ( ) Free exploration   |
|  ...stage page (section 4)...                                 |
+--------------------------------------------------------------+
|  status region (aria-live polite), error region (role=alert)  |
+--------------------------------------------------------------+
```

- **Stepper states:** done, current, available (unlocked, not visited), locked. Locked items are `aria-disabled` buttons with a lock icon and the condition in the accessible name (`stepper.locked.aria`). They stay in the Tab order. Pressing one announces `unlock.how` for that step. No content of a locked step is rendered.
- **Back** is always available (except on step 1) and quiet.
- **Next is always visible** (change from V1, where it appeared only when done: findings F3 and F4). It is the primary action at the end of the guide column (section 4). While locked it is `aria-disabled="true"`, its label stays `step.next`, the lock icon is shown and the unlock condition is printed on the line above it (`unlock.how`). Pressing it while locked announces the same text and moves no focus. When the condition is met the line changes to `unlock.met`, the lock icon disappears, and `a11y.stepUnlocked` is announced politely. Focus never moves automatically.
- Engine status strip: unchanged from V1 (one static inline strip, no spinner, removed 3 s after ready).
- How It Works (section 16) and Resources (unchanged) are separate pages with the same header.

---

## 4. The stage page: layout and instruction placement

Every stage uses the same two-column skeleton at 60 rem and wider, and a single stacked column below it.

```text
WIDE (>= 60 rem)
+--------------------------+-------------------------------------------+
| GUIDE column (~26 rem)   | LAB column                                |
|  Goal           (block)  |  Active experiment bar:                   |
|  Understand     (block)  |   "Experiment 2 of 5: Saturation"         |
|  Experiments (list):     |   [Reset this experiment]                 |
|   1 Hue            done  |  +-------------------------------------+  |
|   2 Saturation  > open   |  | swatch, readouts, sliders / rule,   |  |
|      Starting values     |  | results (the stage's own panels)    |  |
|      [Load starting vals]|  +-------------------------------------+  |
|      Stays fixed: H, V   |                                           |
|      Try it yourself 1,2 |                                           |
|      Watch for ...       |                                           |
|      Check (predict)     |                                           |
|      Discovery (revealed)|                                           |
|   3 Value                |                                           |
|  Unlock line + [Next]    |                                           |
+--------------------------+-------------------------------------------+

NARROW (< 60 rem), top to bottom
 Goal (one line)  ->  Understand (collapsed to its first sentence, "More" expands)
 -> experiment list (only the active experiment expanded)
 -> Active experiment bar + the lab -> unlock line + Next
```

Placement rules (F2):
1. The **active experiment's numbered steps and its prediction are never below the lab**. On wide screens they sit in the guide column beside it, level with the controls. On narrow screens they sit directly above the lab.
2. The guide column is sticky on wide screens (it scrolls with the student, and scrolls internally if taller than the viewport) so the steps stay in view while a slider is moved.
3. Non-active experiments are a single line each (number, title, state: Not started / Active / Done with text and icon). Only the active one is expanded.
4. Every control row in the lab that is **Fixed** shows the text "Fixed" and its value inside the row, so the reason is next to the control (section 5.2).
5. Type hierarchy for Sable: the active experiment's numbered steps are the most prominent text after the step heading; the Goal is a one-line banner. Control labels are quieter than instructions. In Free exploration the guide column collapses to a one-line banner (`guide.free.banner`) so the lab gets the width.

---

## 5. The shared learning pattern (component spec)

### 5.1 The five phases and the five block types

| Phase | What the student does | Block that carries it |
|---|---|---|
| **Set up** | Loads the starting values. Reads what is fixed. | **Try it yourself**, top: starting values, "Stays fixed", **Load starting values** |
| **Predict** | Commits to an answer before touching the control. | **Check your understanding** (before the numbered steps when it is a prediction) |
| **Experiment** | Changes one variable. | **Try it yourself**, numbered steps |
| **Observe** | Looks at one named thing. | **Try it yourself**, the "Watch for" line |
| **Understand** | Reads what it means. | **Discovery** (revealed) |

Block types (Sable styles each distinctly: a label plus icon plus accent, never color alone):

| Block | Content | Rules |
|---|---|---|
| **Goal** (`guide.goal.label`) | One sentence: what the stage is for. | Always visible. One per stage. |
| **Understand** (`guide.understand.label`) | A short definition, 2 to 4 sentences at most. No formulas. | Always visible, before experiments. On narrow screens it can collapse after its first sentence. |
| **Try it yourself** (`guide.try.label`) | Per experiment: (a) **Starting values**, written out, for example "H 60, S 255, V 255"; (b) **Stays fixed:** names; (c) **Change only:** the one variable; (d) numbered steps (1 to 4, one action each); (e) **Watch for:** one sentence. The **Load starting values** button sits under (c). | Exactly one variable changes. Steps are short imperative sentences. |
| **Check your understanding** (`guide.check.label`) | One question, 2 to 3 choices (section 5.3). | Prediction questions come before the steps they predict. Optional per experiment. |
| **Discovery** (`guide.discovery.label`) | 1 to 3 sentences: what the student saw and why. It is the "Understand" phase. | Hidden until the experiment is complete (section 5.5). Then revealed with a polite announcement. A quiet text link **Show the discovery** (`guide.discovery.show`) reveals it early. |

### 5.2 Guided mode (default) and Free exploration (kept)

**The switch.** One two-option control at the top of every stage page: `guide.mode.label` "How do you want to learn?" with **Guided experiments** (default) and **Free exploration**. It is a segmented control built as a `role="radiogroup"` of two native radio inputs (arrow keys move and select; changing it is instant and non-destructive). It is the same control on every stage and is the one place that explains the mode. Each option has a one-line description (`guide.mode.guided.help`, `guide.mode.free.help`).

**Guided mode:**
- On arrival, **experiment 1 is already loaded and active**: the student sees the steps and a working lab at once (no "empty" starting state).
- The experiment list shows every experiment (their order is a suggestion, not a gate: any experiment can be opened at any time).
- **Load starting values** (per experiment, `guide.exp.load`) sets the controls to that experiment's starting values, marks it active and announces `guide.exp.loaded`. It never deletes saved data.
- **Opening an experiment always loads its starting values** (announced with `guide.exp.loaded`), so a fixed control can never carry a value over from the previous experiment (Iris I2-04). **Load starting values** stays available to return to them. An experiment counts as complete only while every fixed control still holds its starting value when the target is reached (section 5.5).
- **Fixed controls.** Every control that is not the variable under test is shown in place but locked: native `disabled`, a "Fixed" tag with its value (`guide.fixed.tag`) and `aria-describedby` text (`guide.fixed.aria`) that tells the student to use Free exploration to change it. The enabled control gets the "Change this" tag (`guide.change.tag`) so the eye goes to it. (Why locked and visible, not hidden: the student sees every variable and sees that only one moves. F1 and F4. ⚠️ If walkthroughs show students feel trapped, switch to showing a hint link instead.)
- Disabled controls leave the Tab order. That is acceptable because the fixed value is in the visible text of the row and the live readouts.

**Free exploration:**
- All of the stage's controls are enabled, as in V1. The guide column collapses to `guide.free.banner` ("Free exploration. All controls are on. Switch back to guided experiments any time.") plus the stage's **Check your understanding** question, so a student who already understands can still unlock the next stage (section 5.5). Free mode also shows **Reset these controls** (`guide.free.reset`).
- Switching modes keeps the current values and the student's answers. It never resets the student's answers or any saved data. Switching back to Guided keeps the active experiment as it was, with **one exception, stage 5**: guided numbers are valid only on the Fruit table, so **Back to Guided in stage 5 reloads the Fruit table and the active experiment's starting values**, and shows the one-line note `step5.guided.return` (a polite status, no dialog; nothing in storage is lost, only the on-screen picture and rule). Section 10 has the details.
- Stage 5 Free exploration holds upload, both samples and Save (section 10).

State kept in memory per stage: mode, active experiment, completed experiments, answered checks. None of it is saved.

### 5.3 Check your understanding (prediction question)

- Format: the question (one or two sentences), then 2 or 3 choices as **buttons** in a labelled group (`role="group"`, `aria-labelledby` the question). Choices are short noun phrases or "Yes / No" with the result in words.
- **Selecting a choice immediately shows feedback** below the group in a live region (`role="status"`, polite). There is no separate "Check" button. (Why buttons, not radios: arrow keys on radios would change the answer and announce feedback on every arrow press.)
- **Wrong answer:** supportive feedback with a hint, starting "Not quite." The student can pick another choice (retry). Nothing locks, nothing is scored.
- **Right answer:** "Correct." plus one or two sentences of explanation. The chosen button shows "Correct" with a check icon. Other choices stay available (the student may read the other explanations).
- Each choice has its own feedback string, so it speaks to the likely misconception. Keys: `{stage}.check.{n}.q`, `.a`, `.b`, `.c` (choices), `.fb.a`, `.fb.b`, `.fb.c` (feedback). The correct choice is marked in the key table of this document, not shown to the student before they choose.
- "Answered" for unlocking means: the student picked any choice. They do not have to get it right.
- Never "wrong", "incorrect", "failed", scores, streaks or counters. The words are "Correct" and "Not quite".

### 5.4 Reset this experiment, and how it differs from Reset app data

| | **Reset this experiment** | **Reset these controls** | **Reset app data…** |
|---|---|---|---|
| What it does | Puts the active experiment's controls back at its starting values | Free mode: puts the stage's controls back at the stage defaults | Deletes all saved experiments from this browser |
| Data lost | None | None | **All saved experiments, permanently** |
| Where | In the lab column, in the active-experiment bar, next to the experiment name | Same bar, Free mode | Bottom of the Saved experiments list in stage 5 only |
| Look | Quiet secondary button, circular-arrow icon, neutral | Same | Red destructive style, trash icon, confirmation dialog |
| Words | "Reset this experiment" | "Reset these controls" | "Reset app data…" (with the ellipsis, as it asks first) |
| Hint at the point of use | `guide.exp.reset.hint`: "…Saved experiments are not affected." | (none needed) | `list.reset.hint` visible under the button, and `list.reset.aria` as its accessible name |
| Confirmation | None. It is instantly reversible by loading again, and loses nothing | None | Dialog, initial focus on Cancel (V1 decision unchanged) |
| Announcement | `guide.exp.reset.done` (polite) | `guide.free.reset.done` | `reset.done` |
| Effect on answers | None. Predictions answered stay answered. | None | None |

Rules:
- Never place the two resets near each other (different panels). Never use the word "Reset" alone. In stage 5 guided steps that say to go back, use "Reset this experiment", never "Restore" (Restore belongs to saved experiments).
- **No storage calls (Nora).** The handlers for Reset this experiment and Reset these controls must not import or call anything from `storage/experiments.js`. They only set the rule controls and call the worker. In stage 5 they reset the rule only. They never delete, reload or re-save the picture or any record. `resetAppData` is called only from the confirmed dialog.
- **What "Reset these controls" returns to.** Stages 1 to 4: the stage's starting values. Stage 5 Free: the **starting rule of the current picture**: the sample's start rule, or the full range (H 0–179, S 0–255, V 0–255) for an upload or a restored picture. It never reads from storage, and it never returns to a restored record's saved values.

### 5.5 Unlock conditions

**Decision.** The next stage unlocks when **either** of these is true:
- **(A) The student answers the stage's prediction.** Picking any choice on any Check question in that stage counts, right or wrong; or
- **(B) The student completes one guided experiment.** "Complete" means the experiment's target state was reached by the student (the table below).

**Why this.** It is achievable (one click or one short experiment), not rigid (no score, no order, no "all experiments"), and it proves the student engaged without requiring the right answer. A student who already understands answers the question in one click and moves on (Free exploration still shows the question). A student who prefers to learn by doing finishes an experiment. It avoids gating on "moved a slider", which F6 shows is not understanding. ⚠️ Risk R3 in the review: verify in the walkthrough that students read the condition.

**Stated before it is needed.**
1. In the introduction (`intro.unlock`).
2. At the top of each stage, in the guide column header, as an "Unlock" line (`unlock.how`, with the next stage's name) with a lock icon. In Free mode it moves into the collapsed banner.
3. Beside the Next button (section 3).
4. In the stepper's locked items (accessible name and the announcement on press).
5. Met: `unlock.met`, and a polite announcement. Nothing moves.

Completion table (target states are checked on the student's own changes, not on a programmatic load). **All conditions assume the fixed controls are at the experiment's starting values** (section 5.2: opening an experiment loads them, and an experiment completes only while they still hold). A **Restore** of a saved experiment never counts toward an experiment or an unlock.

| Stage | Experiment | Complete when |
|---|---|---|
| 1 | E1 blue | B reaches 255 with G and R at 0 |
| 1 | E2 green | G reaches 255 with B and R at 0 |
| 1 | E3 red | R reaches 255 with B and G at 0 |
| 2 | E1 four reds | At least two different examples have been loaded after the start (pure red) |
| 3 | E1 hue | H has covered a span of at least 120 (the largest minus the smallest value seen) |
| 3 | E2 saturation | S reaches 10 or less |
| 3 | E3 value | V reaches 10 or less |
| 3 | E4 saturation again | S reaches 10 or less |
| 3 | E5 hue at S 0 | S raised to 20 or more, then H changed by at least 30 |
| 4 | E1 | The student **answered its prediction**. Arriving on the stage and loading starting values do **not** complete it |
| 4 | E2 | min hue reaches 20 (result 0) |
| 4 | E3 | min hue back at 0 (result 255) after E2 |
| 4 | E4 | max value reaches 200 or less (result 0 with hue passing) |
| 5 | E1 hue | Hue range changed so that the selected coverage differs from the start |
| 5 | E2 min S | min S raised to 60 or more |
| 5 | E3 min V | min V raised to 150 or more |

Stage 5 has no Next. Its last line (`unlock.last`) says what to do next.

---

## 6. Stage 1: One pixel

**Goal** `step1.goal`: a color pixel is three numbers, and the order matters. **Aha:** (255, 0, 0) is blue here, not red.

**Controls (unchanged from V1):** three channel sliders **B, G, R** (0 to 255) with number fields, in the order Blue, Green, Red. Plus the read-only browser line `step1.rgba` (R, G, B, A) and the pixel readout. **Kept from V1:** the BGR and RGBA visualization. In guided mode only the experiment's channel is enabled.

**Layout order (guide column, then lab):** Goal, Understand (`step1.understand`), Check (predict, `step1.check.1.*`), experiments E1 to E3, unlock line, Next. Lab: swatch "Your pixel", the three channel rows, readout, browser line, `step1.bgrNote` (BGR vs RGB: same components, different order).

**Explain RGB vs BGR:** `step1.understand` and `step1.bgrNote` say it in two sentences: same components, different order; Python OpenCV is BGR, web pages are RGBA.

| | E1 Blue | E2 Green | E3 Red |
|---|---|---|---|
| Starting values | B 0, G 0, R 0 (black) | B 0, G 0, R 0 | B 0, G 0, R 0 |
| Fixed | G, R (both 0) | B, R (both 0) | B, G (both 0) |
| Change only | B | G | R |
| Steps | 1 Move B to 255. 2 Read the swatch and the numbers. | 1 Move G to 255. 2 Read the numbers. | 1 Move R to 255. 2 Read the BGR line and the browser line. |
| Watch for | Which color appears. Where the 255 sits in the list. | Where 255 sits this time: in the middle. | The BGR line says (0, 0, 255). The browser line says (255, 0, 0). |
| Discovery | `step1.e1.discovery` | `step1.e2.discovery` | `step1.e3.discovery` |

**Predict (before E1):** BGR (0, 0, 255): which color? Choices: Blue, Green, **Red**. Feedback in `step1.check.1.*`. The question is the first thing under Understand. It does not block the sliders. Experiment 3 confirms the answer by doing.

**Unlock:** step 2 unlocks on the answer (A) or any experiment (B).

**Free exploration:** all three sliders enabled, starting at orange (B 0, G 128, R 255) as in V1. `step1.tip` is not needed (the Discovery blocks carry it).

---

## 7. Stage 2: Same color, two encodings

**Goal** `step2.goal`: see why HSV is handier than BGR for choosing a color. **Aha:** four different BGR triples, one hue.

**Controls:** the BGR sliders and the HSV readout stay (numerical comparison, same two panels as V1). **The stage's one new control** is a small set of **example buttons** (`step2.examples.label`, "Try these reds"): four toggle-style buttons that set the BGR color. Buttons are in a labelled group; the loaded one has `aria-pressed="true"`.

| Example | BGR | HSV (OpenCV) | Status |
|---|---|---|---|
| Pure red | 0, 0, 255 | 0, 255, 255 | 🔎 run |
| Pink | 128, 128, 255 | 0, 127, 255 | 🔎 run (exact) |
| Dark red | 0, 0, 128 | 0, 255, 128 | 🔎 run |
| Muted dark red | 64, 64, 128 | 0, 128, 128 | 🔎 run (Iris §2.1). S 128, while pink is S 127: rounding. Never say they share a saturation; "about half" is accurate |

HSV numbers on screen always come from the engine, never from this table. The table is for the copy and for Quinn's assertions.

**Panels (V1 kept):** BGR panel and HSV panel side by side, same swatch. The HSV values that differ from **pure red** get the "changed" marker (text plus shape). With the examples: pink marks S only; dark red marks V only; muted dark red marks S and V; hue is never marked. (This is the visible aha. The baseline is pure red, as in V1.)

**Context-sensitive explanation (kept):** `step2.why` (why HSV helps), `step2.hueUnits`, and the honest limit `step2.lighting`: real photos shift hue a little with lighting, so selection uses a range, not one exact number. Example (🔎 run, Iris §2.3): a lit apple, BGR (40, 40, 220), has H 0; its shaded side, BGR (20, 30, 120), has H 3. A rule of "H exactly 0" would miss the shadow; "H 0 to 10" catches both.

| | E1 Four reds |
|---|---|
| Starting values | BGR 0, 0, 255 (pure red) |
| Fixed | nothing is typed: the examples set the numbers |
| Change only | which example is loaded |
| Steps | 1 Press Pink. 2 Press Dark red. 3 Press Muted dark red. 4 After each, compare the BGR numbers with the HSV numbers. |
| Watch for | BGR numbers move in several places. Which HSV number never moves? |
| Discovery | `step2.e1.discovery` |

**Predict (before E1):** "Several BGR numbers will change from one red to the next. Which HSV number do you think stays the same?" Choices: Hue (H), Saturation (S), Value (V). Correct: **Hue**. Feedback in `step2.check.1.*`.

**Guided lab state:** the BGR sliders are fixed (the examples set them). In Free exploration the sliders are on and the example buttons stay.

**Unlock:** answer (A) or load two different examples (B).

---

## 8. Stage 3: Hue, saturation, value

**Goal** `step3.goal`: understand each of H, S and V on its own. **Aha:** at S 0, hue has no visible effect.

**Understand** (`step3.understand.*`, plain language, no formulas):
- Hue picks the color family.
- Saturation is how far the color is from neutral gray, relative to its value.
- Value is the largest of the three RGB numbers; it relates to brightness.
- At S 0 all three RGB numbers are equal, so hue has no visible effect.
- Above 0, hue matters again.
- At S 0, value decides black, gray or white.
- OpenCV hue is 0 to 179 (half-degrees). That stays accurate but secondary: shown beside the degrees, in the unit note.

**Controls:** the H, S, V sliders with number fields (as V1), but **all three rows are visible from the start**. This replaces the V1 "reveal one slider when the last was moved" chain (F4: the reveal was not discoverable enough, and the guided experiments now decide what is enabled). In guided mode exactly one (E5: two) is enabled. The read-only BGR readout stays ("Same color in BGR: ...", as V1). Tip `step3.gray` stays as an optional "Good to know" line after E4 or E5 is complete, rewritten to fit the new discoveries.

**Presets.** The starting-value presets are the **Load starting values** buttons of the five experiments below (no separate preset control).

| | E1 Hue | E2 Saturation | E3 Value | E4 Saturation again | E5 Hue at S 0 |
|---|---|---|---|---|---|
| Starting values | H 60, S 255, V 255 (green) | H 60, S 255, V 255 | H 60, S 255, V 255 | H 60, S 255, V 128 | H 60, S 0, V 128 (gray) |
| Fixed | S, V | H, V | H, S | H, V | V |
| Change only | H, across 0 to 179 | S, toward 0 | V, toward 0 | S, toward 0 | H first; then S to about 30, then H again |
| Watch for | The color families in order. What happens at both ends. | The green fading. | The green darkening. | The color it ends on. | Does the swatch change? And after S is raised? |
| Expected (🔎 run, Iris §3) | Red, yellow, green, cyan, blue, magenta, back to red. H 0 is RGB (255,0,0), H 179 is (255,0,8): neighbours. | S 0 gives white (255,255,255) | V 0 gives black | S 0 gives gray (128,128,128), not white | At S 0 every H gives (128,128,128). At S 30 the channels differ by only 15: a faint tint. **If it is hard to see, try S 60** (channels differ by 30: a clear muted color). ⚠️ Quinn to confirm S 60 on screen |
| Discovery | `step3.e1.discovery` | `step3.e2.discovery` | `step3.e3.discovery` | `step3.e4.discovery` | `step3.e5.discovery` (two parts) |

**E5 is the key discovery (F8).** Flow:
1. **Predict first.** On loading E5 (H 60, S 0, V 128) the question shows: "Change only hue. Does the color you see change?" Choices: It cycles through colors / It stays gray / It turns black. Correct: **It stays gray** (`step3.check.1.*`).
2. **Experiment.** The student moves H across the range, and sees nothing change. (Only H, and S, are enabled; V is fixed. Steps 1 and 2 use H. Step 3 raises S to about 30. Step 4 moves H again.)
3. **Observe/understand.** Discovery part 1 appears when the student has moved H by 30 or more at S 0. Part 2 appears after S is 20 or more and H has moved again.
The explanation must come after the student has tried. Feedback to the prediction choice does not spoil the discovery: it says "Try it and see", then the Discovery gives the reason (all three RGB numbers are equal).

**Sequence:** E1 to E4 are the foundation. E5 is the capstone. Order is a suggestion, not a gate.

**Unlock:** answer any Check (E5 has the stage's question) (A), or complete any experiment (B).

**Free exploration:** all three sliders enabled, start H 60, S 255, V 255, **Reset these controls** returns to them.

---

## 9. Stage 4: The rule

**Goal** `step4.goal`: tell apart **pixel data**, **your rule** and **the result**. **Aha:** the pixel's hue is right, and it still fails.

**Purpose before controls** (`step4.purpose`, shown first, above the three panels): "Can you teach a computer to recognize an orange pixel? The computer does not know the word orange. It knows numerical values. You decide the rule."

**Structure (kept):** Pixel data → Your rule → Result, three panels with number badges. Fixed orange pixel, BGR (0, 128, 255), HSV (15, 255, 255) (🔎 run, exact). Pass/fail chips appear only in Result.

**Understand** (`step4.understand.*`): four short lines, shown in the guide column:
1. The pixel never changes. 2. You create the rule. 3. The mask is the rule's result: white 255 is selected, black 0 is excluded. 4. Every check must pass. A range of 0–255 always passes.

**Range visualization and per-channel indicators (explained, `step4.range.explain` and `step4.checks.explain`):** each rule row has a range strip. **The bright span between the two ticks is the rule's range. The faded part is outside it** (the strip covers the outside with `--range-dim`). In wrap mode (min hue above max hue) the range is the two bright ends and the faded part is in the middle (`rule.wrapOn` says so). A value on a tick counts as inside. **Decision (orchestrator, logged in `docs/decisions.md`): the strip WILL have a pixel marker**, a dot with the pixel's own value, in step 4 only. Dot in the bright part means that check passes. Each of the three channels also has a Pass or Fail line in the Result panel. Sable and Leo build the marker (`rule.js` already draws the ticks and the dim cover). Never describe the faded part as "shaded = your range".

**Saturation and value disclosure: how and why (F4).**
- The hue row is always expanded. Under it is a visible row `step4.more.row` with a button **Add saturation and value limits** (`step4.rule.more`, `aria-expanded`) and a one-line reason next to it: `step4.more.why` ("Hue says which color. Saturation and value say how strong and how bright.").
- **S and V limits are always applied, even when the disclosure is closed.** Nothing is ever "off": a range of 0–255 simply passes every pixel (🔎 Iris I2-02, `thresholdPixel` tests all three channels).
- While it is closed, the row's second line states what is in force. If both the S and V ranges are exactly 0–255, show `step4.rule.summary` ("Saturation 0–255 and value 0–255: every pixel passes these."). Otherwise show `step4.rule.summary.set` ("Saturation {smin}–{smax}, value {vmin}–{vmax}. These limits still apply while hidden."), so a hidden limit never decides the result without being named.
- During experiment 4 the disclosure is **opened for the student**, the value row is highlighted "Change this" and `step4.more.opened` is announced. In E1 to E3 the closed button carries a text tag `step4.more.tag` ("Used in experiment 4") so the student sees where this is going.
- In Free exploration the disclosure is closed at first (as V1), with the same visible row and reason.
- Disclosure is a native `button`. The student can close it again. Closing never changes the values, and the values keep applying (see above).

| | E1 | E2 | E3 | E4 |
|---|---|---|---|---|
| Starting values | H 0 to 30, S 0 to 255, V 0 to 255 | H 0 to 30 | H 20 to 30 | H 0 to 30, S 0 to 255, V 0 to 255 |
| Fixed | S, V (0 to 255) | max H 30, S, V | max H 30, S, V | H (0 to 30), S |
| Change only | (nothing needs to change; min and max hue are on if the student wants to try) | min hue, up to 20 | min hue, back to 0 | max value, down to 200 |
| Predict | "Does the orange pixel pass the rule H 0 to 30?" Yes (255, selected) / No (0, not selected). Correct: **Yes** | (none: observe) | "Before you move it, what do you expect?" see below | "Hue is still right. If you lower max value to 200, what happens?" Still selected / Not selected. Correct: **Not selected** |
| Watch for | Hue check Pass, result 255 | Hue check Fail, result 0 | Hue check Pass again | Hue check Pass, value check Fail, result 0 |
| Discovery | `step4.e1.discovery` | `step4.e2.discovery` | `step4.e3.discovery` | `step4.e4.discovery` |

(🔎 run, Iris §4: pixel H 15 passes 0 to 30; fails 20 to 30; passes 0 to 30 again; V 255 fails max V 200 while H and S still pass. No hue wrap occurs because min never exceeds max.)

E3's Check: skip it. E3 is a short confirmation with Observe and Discovery only. (One prediction per experiment at most, and none where the answer is already known.)

**The closing line (shown after E4's Discovery and above Next):** `step4.end`: "We have taught the computer to make a decision about one pixel. What happens when we apply the same rule to every pixel in a photograph?"

**Hue wrap and "min above max":** unchanged from V1: `rule.wrapOn`, `rule.minAboveMax`, `step4.check.*` strings stay. The guided experiments never ask for min above max. `tip.wrap` is shown in Free exploration once both 255 and 0 have been seen, and in stage 5 as before.

**Unlock:** answer E1's or E4's prediction (A) or complete any experiment (B). **E1 completes when its prediction is answered, not on arrival** (decision, logged in `docs/decisions.md`): arriving and loading starting values show 255 but complete nothing, so the gate is not met by just opening the stage. E2 to E4 complete as in section 5.5.

**Free exploration:** pixel fixed, all six rule fields enabled (S and V behind the disclosure as above), defaults H 0 to 30.

---

## 10. Stage 5: A picture

**Goal** `step5.goal`: apply your rule to every pixel of a picture. **Aha:** changing one limit at a time shows what each one does.

**Understand:** the three outputs (`step5.out.original`, `step5.out.mask`, `step5.out.isolated`) and what coverage means (`step5.coverage.explain`). Each is a one-line caption beside its panel and also appears in the guide column.
- **Original:** the unchanged photo.
- **Binary mask:** a map of selection decisions. White is selected, black is excluded. It is not a grayscale photo.
- **Isolated colors:** the original colors of the selected pixels.
- **Coverage:** the percentage of all processed pixels that satisfy the rule. It is **not** a confidence score for recognizing an object.

**Guided mode runs on one built-in sample, loaded automatically: Fruit table** (🔎 run by Iris on the real engine, `docs/reviews/iris-v2-numbers.md` §5; image 1200 x 800 = 960,000 pixels, not downscaled, so the counts are exact). The rule, the three panels and the coverage are visible. Hue min/max or min S or min V is enabled, one experiment at a time. Upload, the second sample and Save are **not shown** in guided mode. A link **Saved experiments** (`step5.saved.link`) in the stage header jumps to the saved list, which is always available. Restoring a saved experiment switches the stage to Free exploration, because the restored picture is the student's own.

- **Restore (Nora F1).** Restore first switches stage 5 to Free exploration (without announcing the switch separately), then loads the picture and the six saved values. A restore never counts toward an experiment or an unlock. Only `restore.done` is announced.
- **Back to Guided (Nora F2, decided).** The guided numbers and Check questions are valid only on the Fruit table. So returning to Guided from Free (after an upload, a sample change, a restore or a rule edit) **reloads the Fruit table and the active experiment's starting values**. If a different picture is on screen, or the six values differ from that experiment's starting values, show `step5.guided.return` as a polite inline status in the guide column (no dialog: nothing in storage is lost, only the on-screen state). It stays until the student loads another experiment or switches mode. If nothing would change, show no note.
- **Reset these controls (Nora F4).** Returns the six values to the starting rule of the current picture: the sample's start rule, or the full range for an upload or a restored picture. It never reads from storage (section 5.4).

| | E1 Hue range | E2 Min saturation | E3 Min value |
|---|---|---|---|
| Starting values | H 45 to 75, S 0 to 255, V 0 to 255 → **107,449 px, 11.2 %** (greens, plus a speckle on the gray wall and the white plate) | H 45 to 75, S 0 to 255, V 0 to 255 (the E1 start) | The E1 start |
| Fixed | S, V (and the photo) | H range, max S, V | H range, S, max V |
| Change only | The hue range (both ends) → H 10 to 20 | min S, upward → **60** | min V, upward → **150** |
| Result after the change | H 10 to 20 → **485,869 px, 50.6 %** (all three oranges and almost the whole wooden table; the green fruit is gone) | S min 60 → **65,671 px, 6.8 %** (speckle gone; green fruit and leaves stay whole) | V min 150 → **63,816 px, 6.6 %** (the shaded halves of the fruit disappear; the wall speckle stays because the wall is bright) |
| Steps | 1 Load starting values. 2 Look at the mask: the greens, and a faint speckle on the wall and plate. 3 Move only the hue range to 10 to 20. 4 Compare the mask. Press Reset this experiment. | 1 Load starting values. 2 Raise only min S to 60. 3 Compare the mask. Press Reset this experiment. | 1 Load starting values. 2 Raise only min V to 150. 3 Compare the mask. |
| Predict | After step 2: "The page says '11.2 % of the picture'. What does that mean?" (coverage Check below) | "Some speckle is selected on the wall and plate. Which limit do you think removes it: min saturation or min value?" Correct: **min saturation** | "Which areas will disappear when you raise min value: darker or brighter ones?" Correct: **darker** |
| Watch for | The mask and the isolated colors; the coverage number | The speckle vanishing; the fruit staying | The shaded side of each fruit turning black; the speckle staying |
| Discovery | `step5.e1.discovery` | `step5.e2.discovery` | `step5.e3.discovery` |

**Compare the masks, not only the percentages** (Iris): E2 and E3 give nearly the same coverage (6.8 % and 6.6 %) but remove completely different pixels. `step5.compare` says so, shown beside the mask in E2 and E3. Coverage counts pixels. It does not say which ones.

**Link back to stage 3 (Iris):** the speckle is real data, not a bug. The wall and plate are almost perfectly gray (S near 0), tiny noise decides which channel is largest, so their hue is effectively random and some pixels land in the green range. This is stage 3 experiment 5 ("at S 0, hue means nothing") appearing in a real photo. E2's Discovery names this link (`step5.e2.discovery`).

**Number sources:** 🔎 run, `docs/reviews/iris-v2-numbers.md` §5.2. S min 30 removes the speckle as well (65,756 px, 6.8 %); 60 is used because stage 3 treats S 60 as "clearly visible". Even S min 10 removes every wall pixel (🔎 Iris I2-15), which is why `step5.e2.watch` says the speckle goes almost at once. Optional, not guided: H 10 to 20 with S min 100 isolates the oranges only (62,912 px, 6.6 %). **Displayed percentages are one decimal**, as the page shows them (`formatPct1`); exact counts stay for tests.

The brief's seven steps map to this table: steps 1 to 3 are E1, step 4 (restore the start settings) ends E1, steps 5 and 6 are E2, step 7 is E3. "Restore" is called **Reset this experiment** here (Restore belongs to saved experiments).

**Coverage Check (E1, after observing):** "The page says '11.2 % of the picture'. What does that mean?" (`step5.stats.pct` is the string on the page.) Choices: 11.2 % of the pixels follow my rule (**correct**) / The computer is 11.2 % sure it found a green fruit / 11.2 % of the picture is green fruit (not quite: the speckle is selected too). Feedback explains that coverage counts pixels that satisfy the rule and is not a recognition score, and that a rule can select things that are not the object you had in mind.

**Preset data and numbers.** All preset numbers are `{placeholders}` filled from a small data table in `site/js/steps/step5.js`, so a later retune changes one table and not the copy. Values are Iris's tested ones (🔎 run):

| Placeholder | Meaning | Value |
|---|---|---|
| `{hmin}`, `{hmax}` | E1 start hue range | 45, 75 |
| `{h2min}`, `{h2max}` | E1 second hue range | 10, 20 |
| `{smin}` | E2 target min S | 60 |
| `{vmin}` | E3 target min V | 150 |
| `{pct0}`, `{pct1}`, `{pct2}`, `{pct3}` | Expected coverage: start, E1 after, E2 after, E3 after | 11.2, 50.6, 6.8, 6.6 (percent, one decimal as displayed; 63,816 / 960,000 = 6.6475, so 6.6 and not 6.7). Exact counts for tests: 107,449; 485,869; 65,671; 63,816 |

Acceptance (Quinn): assert those four counts exactly (107,449; 485,869; 65,671; 63,816) on the unscaled Fruit table, that the displayed percentages read 11.2, 50.6, 6.8 and 6.6, and that E2 and E3 reduce coverage from the start. Add one test per stage that opens E2 directly after E1 (without Reset or Load) and checks that the fixed values were reloaded (section 5.2), and one that Back to Guided reloads the Fruit table and shows `step5.guided.return` (Nora F2).

**After the guided part (F9):** a closing block `step5.conclusion` and a button **Explore freely** (`step5.explore`) that switches to Free exploration. The conclusion: the student has built a classical computer-vision color-selection pipeline from numerical rules, with no object recognition or AI inference.

**Free exploration (everything V1 had):**
- Choose a picture: **Upload JPG or PNG**, the two sample scenes (V1 samples unchanged), privacy line.
- The full rule (H, S, V, min and max), with `tip.wrap` as in V1.
- Selected count and percent, the three panels, text alternatives, the resize note.
- Save group, Saved experiments list, Restore, Delete, Reset app data (section 12).
- All V1 processing, error and storage states (section 11).
- Starting values for samples and uploads are as V1 (`step5.prompt.upload`, `step5.prompt.sample` retained).

**The avocado photo** (F9) is a personal photo and **is not added to the repo**. Any test uses only the two samples or a synthetic image.

**Unlock:** last stage. `unlock.last` says what to do next.

---

## 11. Global states

Unchanged from V1 in behaviour (copy keys unchanged). Engine loading, init error with Retry, empty picture, reading, processing ("Updating…" chip after 150 ms), zero match, full match, processing error, storage unavailable, storage full, blocked upgrade, saved list empty or errored, saved (quiet toast with `save.done` and "Just saved"). Errors are inline `role="alert"`; success and progress are `role="status"`.

V2 additions:

| State | What the student sees |
|---|---|
| Engine loading in a guided stage 2 to 5 | The experiment's numbers show "…" and the engine strip shows. The steps and Check questions work (they do not need the engine). Load starting values still works. Predictions do not wait. |
| Engine error in a guided stage | As V1. Check questions still work, so a student can still reach the unlock. |
| Mode switch | Instant. Announces `guide.mode.announce.guided` or `.free` politely. |
| Experiment loaded | `guide.exp.loaded` announced. Focus stays on the button. |
| Prediction answered | Feedback in the live region. Focus stays on the chosen button. |
| Discovery revealed | `guide.discovery.revealed` announced politely. Focus stays. |
| Stage unlocked | `a11y.stepUnlocked` announced politely. Focus stays. |

### 11.1 Build notes from peer review (for Leo)

- **Engine start (Iris I2-17, Felix FLOW-5).** Create the client at the Lab page's module start, so the engine loads during the Introduction, not on "Start with step 1". Do not add it to `how-it-works.html`. `engine.error.body` ("Step 1 still works") is true only while stage 1 makes no engine call. If that changes, Wren changes the string.
- **Fruit table once (FLOW-1).** Fetch and prepare it once, keep the canvas, and call `setImage` with fresh data on re-entry. Do not auto-load on every render. Keep the commit guard so the last load sent wins.
- **Exact counts (FLOW-2).** Keep `MAX_EDGE` at 1200 or more. Fill counts from the result or the D12 table.
- **Several values at once (FLOW-3).** Load starting values and the resets set several controls, then call the throttled sender once.
- **Stage 4 pixel (FLOW-4).** Keep it on its own worker channel, not the stage 2 one.

---

## 12. Save, Saved experiments, Restore, Delete, Reset app data

Unchanged from V1 in behaviour and copy keys (storage contract: `site/js/storage/experiments.js`; V1 records must still list, restore and delete, so the record fields are untouched). The flows live in stage 5, in Free exploration: Save group, Saved list, dialogs. Changes only:
- The Saved experiments list is also reachable from guided mode via `step5.saved.link`.
- Restore **first switches stage 5 to Free exploration** (without announcing the switch separately), then fills the picture and the six values, as V1. A restore never counts toward an experiment or an unlock. Only `restore.done` is announced (Nora F1).
- Returning to Guided after a restore or upload reloads the Fruit table and shows `step5.guided.return` (section 10).
- **Reset app data…** keeps its place at the bottom of the Saved list and its dialog. It is clearly different from **Reset this experiment** (section 5.4).
- Dialogs: unchanged. `role="alertdialog"`, initial focus on Cancel, Enter never triggers the destructive action, Escape cancels, focus returns to the opener.

---

## 13. Keyboard, focus and screen reader behaviour

Shared with Sable and Leo; Quinn tests it.

### 13.1 Tab order
Skip link → header nav (mark link, Lab, How It Works, Resources) → Introduction link and stepper → step heading (focus target, not a tab stop) → **mode switch** → guide column in reading order (Goal, Understand, experiment list, the active experiment's Load starting values, the Check choices, "Show the discovery") → lab column (Reset this experiment, then the controls in layout order; Fixed controls are skipped) → unlock line → Back → Next.
The guide comes **before** the lab in the DOM, so a keyboard or screen reader user reads instructions before controls.

### 13.2 Mode switch
Two native radios in a `radiogroup` labelled `guide.mode.label`. Arrow keys move and select; Space selects. Changing the mode announces the new mode in the polite live region and does not move focus.

### 13.3 Prediction choices
- A `role="group"` labelled by the question text. Each choice is a native `<button>` with `aria-describedby` pointing at the feedback region.
- Enter or Space activates a choice. Feedback appears in a `role="status"` (polite, atomic) region directly after the group. After a choice, the chosen button has `aria-pressed="true"` and visible text "Your answer" plus "Correct" or "Not quite" and an icon (never color alone).
- Focus stays on the chosen button. All choices stay available for a retry.
- The feedback region is not announced on page load, only on user action.

### 13.4 Experiment list and Load starting values
- The experiment list is a plain ordered list. The active experiment's header is a button with `aria-expanded`. Each experiment's state (Not started, Active, Done) is in text.
- **Load starting values** and **Reset this experiment** are native buttons. After pressing, focus stays. Announce `guide.exp.loaded` or `guide.exp.reset.done` in the polite region, with the key values spoken once: for example "Experiment 2 loaded. Hue 60, saturation 255, value 255. Only saturation can change."
- **Fixed controls:** native `disabled` plus text "Fixed" in the row, and `aria-describedby` to `guide.fixed.aria`. The enabled control's row carries "Change this".

### 13.5 Discovery
A `role="status"` container. On reveal it announces its first sentence. It is plain text, in reading order after the steps.

### 13.6 Everything else
- Sliders, number fields, `aria-valuetext`, live readouts, text alternatives, swatches and alerts: as V1 (strings `a11y.*`).
- Step 4 result in a polite live region, throttled to one announcement per second.
- Step open: focus goes to the heading and `a11y.stepOpened` is announced. Focus never jumps on slider input or when Next unlocks.
- The introduction: the illustration is `role="img"` with a text alternative; the four cards are a list; the Start button is a normal button.
- Motion and zoom: no animation is specified. Respect `prefers-reduced-motion` and `prefers-reduced-transparency` as in V1. At 200 % text zoom the layout is one column, and numbers never truncate.

---

## 14. Future ideas (logged, not built)

- **F1** Remember progress across reloads (needs storage beyond Save; out of scope).
- **F2** Per-experiment notes the student can write (a second control kind).
- **F3** Circular hue slider (HIG option).
- **F4** Drag and drop for upload.
- **F5** Several colors, other color spaces, filters (out of scope by project rule).
- **F6** An optional "Explain this to me" for wrong answers with a worked example.

(V1's F2 "prediction prompts with a 'Check my guess' control" is now built, as the Check block, without a separate Check button.)

---

## 15. First-time-student walkthrough (after the build, per stage)

Report any "no" to the orchestrator. Do not coach: ask "what do you need to do to go on?" before they try.

| Stage | Questions |
|---|---|
| Intro | Can they say, in their own words, why there are four descriptions? Do they notice the key message? Do they know how step unlocking works? |
| 1 | Did they predict before moving a slider? Do they say that blue comes first? Did the discovery match what they saw? |
| 2 | Which HSV number stayed the same across the four reds? Why is that useful? |
| 3 | In E5, did they predict "stays gray"? Did the swatch at S 0 surprise them? Did they notice the faint tint at S about 30, or use the S 60 hint? Did locked sliders frustrate them? |
| 4 | Can they tell pixel data, rule and result apart? Can they say why the pixel fails at max value 200? Did they find the saturation and value limits without help? |
| 5 | Can they tell what each of the three panels shows? Can they say what coverage means and what it does not mean? Did they find Free exploration, upload and Save afterwards? |
| Everywhere | Is each instruction readable without scrolling past the lab? Is it clear how to unlock the next step? Can they finish with the keyboard only? |

---

## 16. How It Works page (redesign; Resources is unchanged)

Two stories, each a section with an SVG diagram beside concise text. Wide screens: diagram and text side by side (alternating sides is not needed: text left, diagram right). Narrow screens: the diagram stacked **under** the text it explains (never far from it). Local SVG only (no external fonts, services or runtime dependencies). Each diagram has `role="img"`, a `<title>` and a `<desc>` that tell the same story in words. The text carries the meaning, so the page works without the art. Strings: `how.*` in `copy.md`.

Page lead `how.lead`, then two section headings `how.a.title`, `how.b.title`, then privacy and links.

### 16.1 Story A: How a computer finds a color

**A1. Why HSV is easier than BGR (swatches and numbers).** Text `how.a1.*`. Diagram A1: a row of four swatches, the four reds from stage 2, each with its BGR and HSV numbers under it:

| Swatch | BGR | HSV |
|---|---|---|
| Pure red | 0, 0, 255 | 0, 255, 255 |
| Pink | 128, 128, 255 | 0, 127, 255 |
| Dark red | 0, 0, 128 | 0, 255, 128 |
| Muted dark red | 64, 64, 128 | 0, 128, 128 (🔎 run) |

The **H** value in every HSV row is outlined (all 0). The BGR numbers are not. Caption `how.a1.caption`. The text says: in BGR a "red" can be spread across three changing numbers. In HSV the hue stays the same, so one hue range selects many shades. Honest limit: real lighting can shift hue a little, so we choose a range.

**A2. The pipeline (illustrated).** Five boxes left to right (top to bottom on narrow), joined by arrows. Each box has a small icon or thumbnail, a title and a one-line caption:

| # | Box title | Box caption | Thumbnail |
|---|---|---|---|
| 1 | Original photo | Each pixel is red, green, blue and opacity. | A small color picture (Sable's illustration scene) |
| 2 | Convert to HSV | Each pixel becomes hue, saturation and value. | The same picture with three small H, S, V values |
| 3 | Apply your rule | Is each pixel inside your ranges? | Three range strips with bright spans |
| 4 | Binary mask | White is selected. Black is not. | The picture's mask (white and black) |
| 5 | Isolate and count | Keep the original colors where the mask is white. Count the white pixels. | The isolated colors plus a coverage bar drawn to scale (about 17 %), **with no number label** |

The captions are exactly the `how.a2.box.N.text` strings (the earlier "Pixels as red, green, blue and opacity" wording is dropped, Felix HOW-7). **No "23 % selected" label** (it matched no rule). The coverage bar is the true area of the selected shape in Sable's `pipeline.svg` scene, about 17 %, so no number is printed and no `how.*` string quotes one (🔎 checked: `how.a2.*` contains no percentage). If a number is ever added, it must be computed from the thumbnail's own rule and mask, and the strips, mask and number must come from the same rule (Iris I2-12). The Fruit table values (11.2 % for H 45–75) belong to stage 5, not to this diagram. Sable corrects the pipeline.svg box 2 numbers (Felix SVG-2).

Arrow labels, in order: "drop opacity, convert" (1 to 2), "your min and max" (2 to 3), "yes (255) or no (0) for every pixel" (3 to 4), "keep colors where white, count" (4 to 5). The thumbnails can be static pictures derived from the sample; they must be local files or inline SVG shapes (⚠️ Leo and Sable decide which; no external images). Text `how.a2.*` explains the red wrap-around in one note box: red sits at both ends of the hue range, so a red rule uses two ranges combined with "or".

### 16.2 Story B: How the technologies work together

**Architecture diagram.** Boxes and arrows. A dashed outline labelled **"Stays on your device"** encloses the browser, the worker and IndexedDB. Outside it, on the leading side, sits Netlify.

```text
 [ Netlify ]  --- static files (HTML, CSS, JS, OpenCV.js) --->  [ Your browser ]
 (delivers files)                                     |             page + JavaScript UI
                                                      | image + your rule      ^ mask, isolated colors, % selected
                                                      v                        |
                                                [ Web Worker ]  -------------- +
                                                  OpenCV.js
                                                  + WebAssembly (compiled operations)
                                                      
 [ Your browser ] --- only when you press Save: photo + settings ---> [ IndexedDB ]  (this browser only)
 [ Your browser ] --X-- photo --> (nothing is uploaded)
```

| Box | Label | One-line role |
|---|---|---|
| Netlify | Netlify | Delivers the static files: the pages, the code and OpenCV.js. It runs no code for you and never sees your photo. (`how.b.netlify.text`) |
| Browser UI | Your browser: page and JavaScript | Shows the lab, reads your photo on this device, shrinks a large one to at most 1,600 pixels on its longest side, sends the pixels and your rule to the worker, and draws the results. (`how.b.browser.text`) |
| Web Worker | Web Worker | A background thread. It loads OpenCV.js once and does all the color work there, so the sliders stay smooth while a picture is processed. (`how.b.worker.text`) |
| OpenCV.js | OpenCV.js | The computer-vision library. It converts colors, checks ranges, makes the mask, keeps the selected colors and counts them. (`how.b.opencv.text`) |
| WebAssembly | WebAssembly | Runs OpenCV's compiled code fast and safely inside the browser. Shown as a sub-box inside OpenCV.js, because the WebAssembly is embedded in the OpenCV.js file. |
| IndexedDB | IndexedDB | A database in this browser. Holds saved experiments only when you press Save. |

The Web Worker and IndexedDB are drawn inside the browser outline: the worker is a background thread of the page, and IndexedDB is storage in this browser. (The ASCII sketch above shows them as peers only for space.)

| Arrow | Label |
|---|---|
| Netlify to browser | "static files only" (`how.b.arrow.files`) |
| Browser to worker | "the picture once, then your rule" (`how.b.arrow.toWorker`; the SVG may keep the shorter "image + rules") |
| Worker to browser | "mask, isolated colors, % selected" |
| Browser to IndexedDB | "photo and settings, only on Save" |
| Browser to nowhere (crossed) | "no photo is uploaded" |

Text `how.b.*`: for each technology, why it is needed and how it cooperates. Add a short numbered "What happens when you move a slider on a photo" (`how.b.seq.*`, five lines: the page sends only the new rule because the picture is already in the worker, the worker uses OpenCV.js on the HSV copy made when the picture loaded with WebAssembly running the range check, mask and count, the worker returns the mask, the page draws it, nothing leaves the device). It describes stage 5 only. In stages 1 to 3 the worker returns a color, and in stage 4 the pass/fail check is plain JavaScript (Felix HOW-1). Then the storage and privacy paragraphs from V1 (kept, `how.storage`, `how.privacy`). ⚠️ Iris to confirm the technical statements; Felix and Nora to confirm the diagram matches the implementation (Quinn: "How It Works diagrams match the implementation").

Links: **Back to the lab**, **More to read** (Resources), unchanged.

---

## 17. Decisions Sable and Leo need (summary)

| # | Decision | For |
|---|---|---|
| D1 | Two-column stage page, guide column before the lab in the DOM, sticky on wide screens, stacked above the lab on narrow | Sable, Leo |
| D2 | Five distinct block types: Goal, Understand, Try it yourself, Check your understanding, Discovery. Never color alone | Sable |
| D3 | Guided / Free switch is a two-radio segmented control, same on every stage | Sable, Leo |
| D4 | Fixed controls: visible, `disabled`, with a "Fixed" tag and value; enabled one has "Change this" | Sable, Leo |
| D5 | Check choices are buttons with feedback in a polite live region; wrong = "Not quite", retry allowed | Leo |
| D6 | Next is always visible, `aria-disabled` while locked, with the unlock line above it | Leo |
| D7 | Unlock = answer any Check in the stage **or** complete one experiment (table in 5.5) | Leo |
| D8 | Stage 3: all three sliders visible; V1 reveal chain removed | Leo |
| D9 | Stage 2: new control is four example buttons; baseline for "changed" stays pure red | Leo |
| D10 | Stage 4: labelled disclosure row with a reason; experiment 4 opens it; **pixel marker on the range strip (decided: yes)**; summary line `step4.rule.summary` or `.set` while closed | Sable, Leo |
| D11 | Stage 5: guided runs on a built-in sample; upload and Save only in Free exploration; Saved link always in header | Leo |
| D12 | Presets in a data table with placeholders; Iris's tested numbers fill it | Leo, Iris |
| D13 | Intro view before step 1; identity SVG with the 6 x 4 maps in section 2.3; small header mark | Sable, Leo |
| D14 | How It Works: Story A and Story B with the box and arrow content in section 16 | Sable, Leo |
