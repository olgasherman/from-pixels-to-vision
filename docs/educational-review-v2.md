# Educational review: Version 2 ("Guided Learning")

Owner: Wren (`ux-designer-apple-hig`). Source: the Version 2 brief from the product owner, relayed by Maya. Design that answers this review: [`design/ux-flow.md`](design/ux-flow.md) and [`design/copy.md`](design/copy.md).

Evidence labels as elsewhere in `docs/`: ✅ verified (docs), 🔎 verified (source/run), 🧮 derived, ⚠️ assumption.

---

## 1. Human acceptance-testing findings (observed)

These are recorded exactly as the product owner reported them. Nothing has been added, reworded or inferred.

The product owner is an experienced software engineer but a beginner in computer vision. They completed all five stages, used both samples, uploaded a personal photo, saved, restored, and checked persistence after quitting Chrome. They observed:

| # | Finding (verbatim) |
|---|---|
| F1 | Too many adjustable variables at once made cause and effect hard to see. |
| F2 | Instructions were visually subordinate to the controls and easy to miss. |
| F3 | Students sometimes did not know what interaction unlocks the next stage. |
| F4 | Progressive disclosure helped but was not discoverable enough. |
| F5 | The app explained mechanisms without always establishing their purpose. |
| F6 | Manipulating a control successfully did not necessarily demonstrate understanding. |
| F7 | Controlled experiments with an AI tutor produced meaningful discoveries that unrestricted exploration did not. |
| F8 | Stage 3 was particularly hard until controlled experiments were done. Experiment 5 below gave a particularly meaningful discovery. |
| F9 | With a personal avocado photo, changing one variable at a time in stage 5 made HSV and masks much clearer. That photo must NOT be added to the repo. |

("Experiment 5 below" in F8 refers to the stage 3 experiment list in the brief: start H=60, S=0, V=128, then change hue, then raise S to about 30.)

---

## 2. Proposed improvements and rationale (design response, not observation)

This section is Wren's interpretation. It is a proposal for the product owner's approval, not a result.

### 2.1 Mapping: finding → change

| Finding | Change | Where specified |
|---|---|---|
| F1 too many variables | In guided mode only the variable under test is adjustable. The others stay visible but marked "Fixed" with their value. Each experiment names its starting values and what stays fixed. | ux-flow §5 (guided mode), §6 to §10 |
| F2 instructions subordinate | Instructions sit in a guide column beside the controls (wide screens) or directly above them (narrow screens), never below the lab. The active experiment's numbered steps are the most prominent text on the screen. Objective, Understand, Try it yourself, Check your understanding and Discovery are visually distinct blocks. | ux-flow §4, §5.1 |
| F3 unknown unlock condition | Every stage states its unlock condition at the top and beside the Next button before the student needs it. Next is always visible. While locked it says why. | ux-flow §3, §5.5 |
| F4 disclosure not discoverable | Stage 3: all three sliders are visible from the start, and only one is enabled per experiment, so "what comes next" is visible. Stage 4: the saturation and value limits have a clear labelled row that says how and why to open it, and experiment 4 opens it for the student. | ux-flow §8 (stage 3), §9 (stage 4) |
| F5 mechanism without purpose | Purpose comes first. A short introduction explains why four color descriptions exist. Stage 4 opens with "Can you teach a computer to recognize an orange pixel?". Each stage opens with a one-sentence goal. | ux-flow §2, §9 |
| F6 manipulation is not understanding | A prediction question before key experiments, with supportive feedback and a retry. The student commits to a guess first, then observes. No score and no grading. | ux-flow §5.3, copy §4 to §9 |
| F7 controlled experiments beat free exploration | Guided experiments are the default. Free exploration stays one click away on every stage. | ux-flow §5.2 |
| F8 stage 3 hard, experiment 5 valuable | Stage 3 is rebuilt around the five experiments. Experiment 5 (hue has no visible effect at S 0) is a prediction first, then an experiment, then the discovery. | ux-flow §8 |
| F9 one variable at a time in stage 5 | Stage 5 guided mode runs on a built-in sample and changes hue, then min saturation, then min value, one at a time, with "Reset this experiment" between them. The student's own photos and Save belong to Free exploration. The avocado photo is not added to the repo. | ux-flow §10 |

### 2.2 Rationale in one paragraph per principle

- **Predict before you observe.** A student who has to commit to an answer notices when the result differs. Moving a slider and seeing a change does not require that. This is the main answer to F6. ✅ Apple HIG *Onboarding* supports "teach through interactivity"; the prediction is the interactive step.
- **One variable at a time.** Cause and effect only show up when one thing changes. Fixing the others in the interface, not just in the instructions, makes the controlled experiment the easy path (F1, F7, F9).
- **Guided by default, free by choice.** The product owner saw that controlled experiments gave discoveries that open exploration did not. Free exploration is kept because it is how a student who already understands moves fast, and because it is how they use their own photos.
- **An explicit, easy unlock.** A student unlocks the next stage by answering the stage's question (any answer, no grade) or by finishing one experiment. A student who already knows the idea can answer in one click. A student who prefers to experiment gets there by doing. The rule is printed in the interface (F3).
- **Purpose, then mechanism.** Each stage states what the idea is for before showing a control (F5).

### 2.3 Deliberate non-goals (scope guard)

No quiz engine, scoring, grading, accounts, stored progress, animations or new features. Prediction state is held in memory for the session only (as lesson progress already was). Future ideas, if wanted, go to the log in `design/ux-flow.md` §14.

### 2.4 Risks and open assumptions

| # | Risk or assumption | How to verify |
|---|---|---|
| R1 | 🔎 The stage 2 to 5 numbers are verified by Iris on the real build (`docs/reviews/iris-v2-numbers.md`) and used verbatim. Remaining ⚠️: S 60 is clearly visible on a real screen. | Quinn confirms on screen and asserts the counts in Chromium |
| R2 | ⚠️ Disabled "fixed" sliders might frustrate a student who wants to poke around. Mitigation: the Free exploration switch is next to them and the "Fixed" text names it. | First-time-student walkthrough |
| R3 | ⚠️ The "answer or finish one experiment" unlock may still be unclear to some students. | Walkthrough: ask "what do you need to do to go on?" before they try |
| R4 | ⚠️ A guide column plus a lab column may crowd 1366 x 768 laptops. | Quinn at 1366 x 768 and 200 % zoom |
| R5 | ⚠️ A 3-choice question can be solved by elimination. That is acceptable: there is no grade, and the point is the explanation. | None needed |
| R6 | ⚠️ In stage 5, Back to Guided reloads the Fruit table, so a student who switches by accident loses the on-screen upload and rule (not saved data). Mitigation: the one-line note `step5.guided.return`, no dialog. | Walkthrough: watch whether a student switches by accident |

### 2.5 Changes after peer review

Three peer reviews (Iris on copy and flow, Felix on How It Works, Nora on storage) came back "approve with changes". The orchestrator decided, and `ux-flow.md` and `copy.md` now say:

- **Stage 4 range strip.** The bright span between the ticks is the range, the faded part is outside it, and the strip has a pixel marker. S and V limits always apply, even when the disclosure is closed, and a summary names them.
- **Stage 4 E1** completes when its prediction is answered, not on arrival. This answers the weakened gate noted in the first draft of this review (R3).
- **Experiments start clean.** Opening an experiment loads its starting values, and an experiment completes only while its fixed controls hold them. This protects the discoveries (for example stage 3 E4 "gray, not white") from a leftover value.
- **Stage 5 numbers** are shown with one decimal (11.2, 50.6, 6.8, 6.6 %), as the page displays them.
- **Restore and Back to Guided.** Restore switches to Free exploration first and never counts as completing an experiment. Back to Guided reloads the Fruit table and the experiment's starting values, with a one-line note.
- **Identity illustration.** The intro states the rule that makes the mask (`intro.ill.rule`). Sable's current 5 x 5 version uses H 8–22 and S 100–255, selecting 9 of 25 cells (⚠️ Iris verifies the final SVG).
- **How It Works** now says that large pictures are shrunk to 1,600 pixels, that the picture goes to the worker once and then only the rule, and that the slider sequence describes stage 5.

---

## 3. Version 1 vs Version 2 (principal differences)

Version 1 is production (tag `v1.0`, commit 785ce62). Maya extends this table after the build.

| Topic | Version 1 | Version 2 |
|---|---|---|
| Starting experience | Open the lab, see step 1's controls. | A short illustrated introduction, then step 1. |
| Teaching style | One prompt per step, free exploration. | Guided experiments by default (Set up, Predict, Experiment, Observe, Understand), free exploration one click away. |
| Variables | All of a step's controls adjustable at once. | Only the variable under test is adjustable in guided mode. Others show "Fixed". |
| Instructions | A short prompt and a tip near the controls. | A guide column beside (or above) the controls with distinct blocks. |
| Understanding check | None. A step was "done" after moving controls. | A prediction question with feedback and retry. No grading. |
| Unlocking | Next appears when a hidden condition is met. | The condition is shown in the UI. Next is always visible and says why it is locked. |
| Stage 3 | H, S, V revealed one at a time after being moved. | All three visible. Five experiments, with one slider enabled each. |
| Stage 4 | Fixed pixel, rule, result. S and V behind a disclosure. | Purpose first. Four experiments. Disclosure explained and opened by experiment 4. |
| Stage 5 | Upload or sample, full rule, Save. | A guided experiment on a sample (hue, then S, then V). Upload and Save in Free exploration. |
| Reset | "Reset app data" only. | Plus "Reset this experiment", clearly different. |
| How It Works | Text page. | Story A (how a computer finds a color) and Story B (how the technologies cooperate), each with an SVG diagram. |
| Identity | Text title. | Original SVG illustration: pixels, HSV numbers, mask, eye. |
| Unchanged | Engine, worker, IndexedDB schema, samples, Resources page, tests, neutral style. | Same. |

### 3.1 Final build facts (added by Maya after the build and reviews)

- **Branch:** all V2 work is on `education-v2`. `main` and production (`785ce62`, tag `v1.0`) are unchanged.
- **Predict before experiment:** after the post-build review (W1), each prediction sits inside its experiment, after "Load starting values" and before the numbered steps. The one exception is stage 5's coverage question, which is asked after observing. Correct-answer feedback confirms the prediction without explaining it, so the Discovery block still carries the explanation.
- **Laptop layout:** at 1366×768 the guide column scrolls on its own, shows a fade when more is below, pins the unlock line, and scrolls the active experiment into view on arrival. Stage 4 keeps a pinned result strip, so the Result stays visible while the rule changes.
- **Stage 5 guided presets** (Fruit table, 960,000 px, not downscaled): H 45–75 with S and V 0–255 = 107,449 px (11.2 %); hue only H 10–20 = 485,869 (50.6 %); min S 60 = 65,671 (6.8 %); min V 150 = 63,816 (6.6 %). 🔎 Iris on the real engine, re-checked by Quinn's tests.
- **Stage 3 S 60 hint:** S 60 is clearly visible at V 128 (ΔE 11–23 against the S 0 gray), S 30 faint (6–11). 🔎 Quinn.
- **Saved data:** IndexedDB schema unchanged (database v1). A record saved by the real V1 build lists and restores in V2 on the same origin. 🔎 Quinn. Guided experiments never write to storage.
- **Decisions that changed during review:** "Reset this experiment" and "Load starting values" are always available; opening an experiment loads its starting values; the stage 2 BGR sliders are labelled "Set by the examples" rather than "Fixed"; the How It Works hue table has its own row.
- **Still to verify with learners** (⚠️, not observed): whether students on stages 2 and 5 miss the purpose that now sits only in the Goal block; whether they scroll to Start on the intro; Firefox, Safari and screen readers.
