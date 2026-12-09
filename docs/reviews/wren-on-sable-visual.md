# Wren's review of Sable's visual system

Reviewed: `docs/design/visual-system.md` and `docs/design/tokens.css`, against `docs/design/ux-flow.md` and `docs/design/copy.md` (Wren). Sable's files were not edited.

Evidence labels: 🧮 derived by reading and arithmetic (nothing was run; no contrast or layout was measured here), ⚠️ assumption. Contrast numbers are Sable's own and were not re-checked.

## Verdict

**Approve with required changes. No blockers.** The foundations are right: glass only on the header, step bar and toast; opaque content; icon plus word for every status; text at 16 px or more with rem units; reduced-motion and reduced-transparency fallbacks. The 13 majors below are gaps where the spec does not yet support the one-step-at-a-time flow, or where it contradicts the flow. Most are small additions. Wren has already changed her own files for everything that was hers to change (list at the end).

## Checks you asked for

| Check | Result |
|---|---|
| Glass only on header and toast | **Pass.** Layer map, `tokens.css` comments, section 13 agree. Dialog, panels, swatches, images and tiles have no `backdrop-filter`. Typo in section 1.1 ("three things only", lists two): V-26. |
| Dialog opaque | **Confirmed opaque.** Focus and button style conflict with my flow: V-20. |
| Text sizes readable | **Mostly.** 16 px body, 14 px labels, 1.5 to 2 rem readouts are good. 13 px captions carry the slider ends and the units, which is too small for that job: V-24. |
| Nothing decorative competes with numbers | **Partly.** Step 1 shows each number three times (V-12), plus extra swatches (V-13) and live-changing S and V gradients in the rule steps (V-14). |
| Status never color alone | **Pass**, with one gap: the stepper has no "available" state (V-02), and "the word" for errors is not defined (V-28). |
| Narrow (600 px and below) | **Structure works** (one column, full-width buttons, nav stays visible). The result cannot be seen while a slider is dragged in steps 3, 4 and 5 (V-10), and the step bar height is too small for its content (V-03). |

## Answers to Sable's open items (section 14)

| Item | Answer |
|---|---|
| Dialog sheet opaque | Confirmed. Keep it opaque. |
| Step 4 Rule panel: one channel or all three | **All three**, with Hue expanded and S and V behind a disclosure "Also limit saturation and value", closed at first. Pass and Fail go in the Result panel only (V-07). The disclosure needs a spec (V-08). |
| Quinn and Leo items | No UX objection. |

## Findings

Severity: blocker (cannot build or breaks the lesson), major (must fix before Build), minor (fix when convenient).

| ID | Location | Issue | Requested change | Severity |
|---|---|---|---|---|
| V-01 | §3 lab table intro ("earlier steps are collapsed to a one-line summary by Wren's flow") | My flow shows **one step at a time**. It never collapses earlier steps. Leo would build summaries that do not exist. | Delete that clause. Say: "one step is rendered at a time; the stepper is the way back." | major |
| V-02 | §6 step states | Only done, current, locked. Step N+1 after unlocking is none of these: not done, not current, not locked. | Add an **available** state: number marker, solid border, no lock icon, label weight 500. Say which wins when current and done are both true (suggest: current, with a check beside the number). | major |
| V-03 | §6 narrow, `--stepbar-h` | Narrow bar holds a 44 px hit area plus a text line ("Step 3 of 5: ...", about 18 px) = about 3.9 rem, but `--stepbar-h` is 3.5 rem. 🧮 | Raise `--stepbar-h` for narrow to about 4.25 rem, or drop the hit-area height to the marker and put the text inside the same row. Recompute `--sticky-h` and `scroll-padding-top`. | minor |
| V-04 | §7.3 "Disabled (before the engine is ready)" and §9.4 "Controls that need OpenCV are disabled" | Contradicts my flow: sliders stay usable while the engine loads, requests are queued, only the engine-dependent values wait. Disabled sliders would block step 3 and 4 for slow devices. | Use the disabled style **only** for engine failure or no-photo cases. While loading, controls stay enabled and the values show a "…" placeholder. | major |
| V-05 | §7.7, §9.4 "Updating" chip | A chip that appears and disappears in the title row can shift the title. | Reserve the chip's space (fixed min-width slot). I have adopted your "never dim" rule and removed my 70 % dimming. | minor |
| V-06 | §7.3, §3 step 3 | The one-slider-at-a-time reveal is not specified at all (the step brief asks for it). The new row appears off-screen on narrow, and focus does not move, so a sighted student may never notice it. | Spec: row added below the existing rows, no entrance animation, no shift above it; a text tag "New" (`step3.new`) beside the label until moved; a quiet hint line under the previous row (`step3.hint.s`, `step3.hint.v`). Info pattern, not color. | major |
| V-07 | §7.6 panel 2 "Each channel has a result chip beside its header" and "Per-condition result chips (Rule panel)" | Pass and Fail inside the Rule panel mixes rule and result, the exact confusion step 4 must avoid. With S and V collapsed, those chips would also be hidden. | Remove chips from the Rule panel. In the Result panel, spec a **check line**: result chip (icon, word) plus the full sentence ("Hue: 15 is in 10–20. Pass."), always three lines. | major |
| V-08 | §7.4, §7.6 | The disclosure ("Also limit saturation and value") has no spec: no button style, no chevron icon (not in the icon list), no collapsed summary. | Spec it: native `button` with `aria-expanded`, chevron icon that turns (instant under reduced motion), `--target-min` height, and a visible text summary when collapsed (`step4.rule.summary`) so hidden limits are never invisible. | major |
| V-09 | §7.4 range control | Two sliders plus two fields per channel, plus a strip. In step 4 desktop (the middle column is about 27 rem wide) this is tall but fits. No issue found; just confirm the min and max rows can sit side by side at 40 rem and wider. | Confirm side by side at tablet widths. | minor |
| V-10 | §3 narrow column, steps 3, 4, 5 | On a phone, the result (swatch in step 3, the 255 or 0 tile in step 4, the mask and % in step 5) is below the slider being moved, so the student **cannot see the effect of dragging**. The flip from 255 to 0 is the step 4 "aha" and the step 5 goal. 🧮 (a 360 by 640 phone shows about 450 px under the step bar; step 4's Result panel starts about 26 rem down). | Add one **live result strip**, narrow only, opaque (not glass), sticky under the step bar: step 3 mini swatch plus the three values; step 4 mini mask tile plus "255 · Selected"; step 5 "% selected" plus a thin bar. Max 3 rem. Not sticky when the viewport is under about 30 rem tall (landscape phone, 200 % zoom). | major |
| V-11 | §7.6 result tiles | Both tiles are always shown, and the active one differs only by a 3 px outline and font weight. The flip is the lesson, and an outline move is a weak cue. | Make the active tile **larger** (for example 5 rem vs 3.5 rem, in a fixed-height row so nothing shifts). Keep the outline and the sentence. | minor |
| V-12 | §7.5 step 1 bars, §7.3 sliders | Step 1 shows B, G, R as slider pairs, again as BGR bars, and again as RGBA bars. Three displays of the same three numbers compete with the numbers and add a second idea. | Remove the BGR bars (the slider rows are the BGR display; give them the `[0] [1] [2]` index caption). Replace the RGBA bar group with one read-only text line `step1.rgba` (already added to my flow and copy). | major |
| V-13 | §7.2 channel-only swatches | Near-black squares for small values (B 40 is `rgb(0 0 40)`) look the same as B 0 and add nothing the numbers do not say. | Drop them (step 1, 2 and 3). | minor |
| V-14 | §7.3 legend gradients | S and V tracks recolor while the student drags H or V. In steps 4 and 5 that adds moving color beside the photo and mask. | Gradients on S and V only in step 3, where they teach. In steps 4 and 5 use the exact hue gradient for H and the neutral `--track` for S and V. | minor |
| V-15 | §3 step 2 | Step 2 layout (BGR panel with sliders, read-only HSV panel, same swatch above) is not specified, and the "changed" marker my flow asks for is not designed. §7.2 readouts duplicate the slider fields in step 3. | Spec step 2 as two panels with one swatch. Design the **changed** tag (small text chip with a delta shape, stays until the next move, no animation). State that step 3 uses slider pairs only, and readouts are for steps 2 and 4 only. | major |
| V-16 | §7.9 dropzone | Drag and drop is a logged future idea (F4), not in scope. A dashed dropzone with "drop one here" and a drag-over state promises it. Strings say "photo"; my copy says "picture" because the samples are generated. | Make it a plain panel with a solid border, no drag-over state. Use copy keys, not the draft strings. | major |
| V-17 | §7.9, §3 step 5 row 1 | The dropzone is only for the empty state, so there is no spec for **choosing another picture** after one is loaded. Also, "Choose a photo" and Save would both be primary buttons, against "one primary per screen". | Spec a compact "Choose a picture" row for the loaded state (Upload and the two samples, all secondary buttons, plus the current picture name). Only Save is primary in step 5. | major |
| V-18 | §7.8 meter fill `--accent`; §1.4 "accent never a data color" | The meter fill is data, in the interactive color. It also sits next to links and buttons in that color. | Use a neutral fill (`--text-secondary` or `--text-primary`), as in the channel bars. | minor |
| V-19 | §3 step 5 desktop | Coverage (the number the student must read) is in row 3. On a 1366 by 768 laptop the sticky 7 rem, the controls card and the image row probably fill the screen. 🧮 ⚠️ | Check at 1366 by 768. If the meter is below the fold, make the rule groups three columns in one compact row, or show the meter between the rule and the images. Tell me before reordering so I can update the flow. | minor |
| V-20 | §9.1 dialog Focus and Actions | Initial focus on **Cancel**, and a red confirm button for both dialogs. My flow (HIG *Alerts*, quoted in `knowledge/ux-designer-apple-hig/docs/02`) has **no default button** for these irreversible actions: initial focus on the dialog title (`tabindex="-1"`), Tab reaches Cancel then confirm, so Return cannot confirm by reflex. | Change the focus row to "title first; no default". Keep the red confirm button: I have accepted it for both dialogs (word plus trash icon). Add a focus style for the title. | major |
| V-21 | §9.3 toast | (a) "Errors use `role="alert"` and stay until dismissed" conflicts with §9.4 and my flow: errors are inline strips next to their cause. (b) A fixed bottom toast can cover the focused Save button or the new top list row. (c) A 4 s timer is short for magnifier users. | (a) Toast = success only. (b) Add `scroll-padding-bottom` while a toast shows, and place it so it does not cover Save or the list top on narrow. (c) Do not dismiss while hovered or focused (my flow now says this). | minor |
| V-22 | §9.2 list, §3 step 5 | Missing: the **name field** and Save group (field, button, the always-visible `save.where` note), and the persistent "Just saved" tag (my flow). The list title is "Saved in this browser"; the section is "Saved experiments" (`list.title`). | Add a text field spec (reuse the number field), the Save group layout, a "Just saved" tag (icon plus word, reuse the chip). Use `list.title` as the heading and keep "stored only in this browser" in `save.where`. The list row's three lines match my copy (`list.item.count`, `list.item.thresholds`, now added). | minor |
| V-23 | §6, §8.1 | Back and Next are not specified. §8.1 names the primary "Continue"; my flow uses "Next: {title}". There is no visible cue when a step is done: a sighted student sees only a marker change on the sticky bar, and Next may be below the fold on narrow. | Spec the step footer: Back (secondary), Next (the single primary). Spec a **step-done strip** (success pattern, check icon, "Step done" `step.done.label`, the `stepN.done` sentence) placed under the interactive area, no auto-scroll, appears without shifting content above it. | major |
| V-24 | §2 type scale, caption 0.8125 rem (13 px) | Caption holds slider min and max ends, "0 to 179 · = 30°" units and the 255 and 0 tile labels. These are the units the lesson says every number needs. 13 px secondary text is small for first-year students. | Make 0.875 rem (14 px) the minimum for any text that carries a unit or range. Keep 13 px only for URLs and counts. | minor |
| V-25 | §7.2, §7.4, §9.2 strings | Draft strings use "0 to 255", "100 to 130", "Use 0 to 179.", "Selected pixels", "Choose a photo". My copy uses en dashes ("0–255", `field.invalid`, `step5.stats.count`), "picture", and keys. | Add one line: every user-visible string comes from `copy.md`; examples in the visual spec are placeholders. | minor |
| V-26 | §1 principle 1; `tokens.css` | "three things only" lists two. `--sticky-h` is used in §3 but not defined in `tokens.css`. | Fix the count. Add `--sticky-h` (7 rem, 3.5 rem narrow, or the new V-03 value). | minor |
| V-27 | §5 narrow header | Brand row plus a nav row of three links at about 90 px each fits 288 px only just at 320 px CSS width (200 % zoom of a 640 px window). 🧮 | Allow `flex-wrap` on the nav as a safety, and test at 320 px. | minor |
| V-28 | §4 status pattern | "Word always visible" is defined for Saved, Pass, Fail, Error. My error strips use their title (`engine.error.title`) instead of the word "Error". | Say that a visible title may serve as the word, as long as it is text beside the icon. No change needed to my copy. | minor |

## Things I checked and found good (no action)

- Step 4's three panels are distinct by structure, not only color: numbered badges, titles, "You change this", a different top border, connector captions ("compared with", "gives").
- The hue legend gradient is exact for OpenCV H (each 60 degree segment is linear in RGB), and the wrap is shown by two bright segments plus a text note.
- Min and max ends sit at the leading and trailing sides, as the HIG asks. Number fields sit beside sliders.
- Reduced motion, reduced transparency, forced colors and increased contrast are all handled in `tokens.css`.
- Text and layout use rem, so zoom and text scaling reach the narrow layout.

## Changes Wren made to her own files

`docs/design/ux-flow.md`:
1. §2 shell: stepper has four states; locked items are `aria-disabled` buttons in the Tab order (was plain text); earlier steps are never shown collapsed; engine chip replaced by a static status strip (also wireframe line and §3 loading row; sliders are never disabled while loading).
2. §3 Processing: removed the 70 % dimming; text chip "Updating…" with reserved space instead.
3. §3 Saved: now a toast, kept while hovered or focused, plus a persistent "Just saved" tag; restore, delete and reset confirmations use the toast; errors stay inline.
4. Step 1: added the read-only RGBA line (`step1.rgba`).
5. Step 3: visible hint lines, "New" tag, append-below rule, narrow swatch note.
6. Step 4: Pass and Fail only in the Result panel; collapsed S and V show a text summary.
7. Step 5: "Choose a picture" row stays after load; drag and drop restated as out of scope.
8. §6 dialogs: both dialogs have no default button and initial focus on the title; confirm buttons are destructive-styled; Saved list rows show count and range.
9. §7.1 and §7.5: Tab order for locked steps; reduced-motion toast.
10. New §9b: answers to Sable's open items.

`docs/design/copy.md`:
1. Stepper labels without numbers; new aria strings, `stepper.narrow`, `step.done.label`, `toast.close`.
2. Removed `engine.chip.*`.
3. Added `step1.rgba`, `step3.hint.s`, `step3.hint.v`, `step3.new`.
4. Step 4 panel titles without numbers; added `step4.panel.rule.note`, `step4.connector.1` and `.2`, `step4.rule.summary`, `step4.result.sentence.*`.
5. Added `step5.source.another`, `list.item.count`, `list.item.thresholds`, `list.item.wrap`.
6. Dialog notes: no default button, destructive confirm.

## Open assumptions

- ⚠️ V-10 and V-19 are arithmetic on the spec; they need a real viewport check at 360 by 640 and 1366 by 768 once Leo builds (owner: Quinn).
- ⚠️ The 150 ms threshold for the "Updating…" chip is still untuned.
- ⚠️ Dialog focus on the title (V-20) needs a screen reader check with Quinn.
