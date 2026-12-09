# Wren on the build (peer review of Leo's app against ux-flow.md and copy.md)

Reviewer: Wren (`ux-designer-apple-hig`). Date: 2026-12-09.
Evidence labels: 🔎 read in source or seen in a screenshot, 🧮 derived, ⚠️ not verified without running it (Quinn is testing in a browser in parallel).

Read: `site/index.html`, `site/js/app.js`, `site/js/steps/*.js` (including `rule.js`, `common.js`, `ui.js`, `copy.js`), `site/how-it-works.html`, `site/resources.html`, and the two CSS files where a finding needed them.
Screenshots viewed (all in `/tmp/claude-0/s/787359972862/scratchpad/leo/`): `01-step1-desktop.png`, `02-step2-desktop.png`, `03-step3-desktop.png`, `04-step4-desktop-selected.png`, `04-step4-desktop-fail.png`, `05-step5-fruit-table-desktop.png`, `05-step5-autumn-garden-desktop.png`, `05-step5-saved-desktop.png`, `05-step5-390.png`, `04-step4-390.png`, `03-step3-390.png`.
Not viewed: `01-step1-390.png`, `04-step4-390-scrolled.png`, `06-how-it-works-*.png`. I read the HTML instead.
No screenshot exists for these states: step 5 empty, engine loading, engine error, delete dialog, reset dialog. Those are judged from source only (⚠️).

## Verdict

The build is faithful to the flow. There are **no blockers**. There is **1 major finding** (M1, the checkerboard) and 8 minor findings. Copy is a verbatim match: every `STRINGS` entry in `copy.js` I compared against `copy.md` is identical, and `how-it-works.html` and `resources.html` match sections 11 and 12.

## Known item: the isolated-colours checkerboard (M1)

**Judgement: a real bug, not a copy problem. Keep the caption and fix the CSS.**

Cause (🔎 source):
- `site/css/app.css` line 255 sets `.canvas-frame { ... background: var(--surface-content); }`.
- That is the **shorthand**. It resets `background-image` and `background-size` to their initial values.
- `app.css` loads after `tokens.css`, and `.canvas-frame` has the same specificity as `.checkerboard`, so it wins.
- The compound rule on line 256, `.canvas-frame.checkerboard`, only restores `background-color`, so the conic-gradient pattern from `tokens.css` lines 268-273 never applies.
- The frame therefore paints a flat `--checker-a` (#d0d0d0). This is exactly what both step 5 desktop screenshots show.

Why it is major, not cosmetic:
- A flat light grey is indistinguishable from real grey pixels in a picture. The Fruit table wall is light grey.
- A student cannot tell "removed" from "selected, and grey". The caption promises the checkerboard, so the screen contradicts the text.
- Pass/Fail-style "not colour alone" logic applies here too: removed pixels need a pattern, not just a tint.

Exact fix (owner: Leo, `site/css/app.css`):
- Line 255: change `background: var(--surface-content);` to `background-color: var(--surface-content);`.
- Line 256 can then be deleted, or kept as is.
- Do not edit the caption. ⚠️ Quinn: confirm in a browser that both greys of the pattern show, in light and dark themes.
- Optional belt and braces: put `background-image` and `background-size` back on line 256 so a later edit cannot silently break it again.

## Walkthrough as a first-time student

| Check | Result | Evidence |
|---|---|---|
| One new idea and control per step | Pass | Steps are built lazily (`ensure(n)`), so later steps are not even in the DOM until visited. Within step 3 the S and V rows carry `hidden`, and `[hidden]{display:none!important}` (`app.css` line 8) guarantees it. Step 4 S and V sit in a hidden disclosure body. Step 5 controls are created only on first visit. |
| Step 1 | Pass, with a note (m1) | Three sliders plus fields, readout, RGBA line, prompt, tip. Done on first input. |
| Step 2 | Pass | No new control. HSV panel read-only, "changed" tag with icon and word on S only for pink (screenshot 02). `step2.answer` is shown only at exactly pink. |
| Step 3 | Pass | Hue only at first, S after H moved, V after S moved, "New" tag, hints and announcements wired. Swatch and BGR come from the engine. Gray insight after V. |
| Step 4: three panels | Pass | Badges 1, 2, 3 and titles Pixel data / Rule / Result. Connectors "compared with" and "gives" are `aria-hidden`. **Pass/Fail chips appear only in Result**; the Rule panel holds only the "You change this" note, sliders, disclosure and the `rule.minAboveMax` and `rule.wrapOn` notes (🔎 `step4.js`, screenshots). The fixed pixel has no controls. |
| Step 4: result | Pass, with a deviation (m4) | Three check lines are always shown, even with S and V collapsed. Both 255 and 0 tiles are visible and the active one is ringed and labelled. |
| Step 4: done rule | Pass | Arrival counts as the first 255. Done needs a 0 as well. `prompt.back` appears after the 0, and the wrap tip after both. |
| Unlock rules | Pass | `markDone` unlocks n+1. Locked stepper items are `aria-disabled` buttons with a lock icon, stay in the tab order, and announce `stepper.locked.aria` on click. No URL hash route exists, so a locked step cannot be opened. |
| Stepper states | Pass | done = check, current = filled number with underline, current-and-done adds a check beside the label, available = number, locked = dashed lock (screenshots 01-04). Screenshots confirm the connector lines fill as steps complete. |
| Back, Next, step-done strip | Pass | Back from step 2. Next only when done, labelled "Next: {next title}". The strip says "Step done" plus the `stepN.done` line, and not on step 5. Focus moves to the step heading on every navigation, and `a11y.nextReady` is announced without stealing focus. |
| Step 5 order | Pass | Source row, then rule, meter, three panels, `step5.done` strip, Save, Saved experiments (screenshots 05). The meter sits directly under the rule, as agreed. |
| "Choose another picture" | Pass | The source title swaps to `step5.source.another`, the file name is shown, and the panel becomes compact. |
| Resources page | Pass, with a note (m7) | Official OpenCV, MDN, HIG and Netlify links. GitHub is `https://github.com/olgasherman/from-pixels-to-vision` and the guide is `https://cvfinal-doc-scanner.netlify.app/guide/`. Both open in a new tab with `rel="noopener noreferrer"` and hidden "(opens in a new tab)" text. |
| Strings match copy.md | Pass | See the verdict above. One consistency note (m5). |

## Save, Restore, Delete, Reset

🔎 source, all unverified by eye (no dialog screenshots) so ⚠️ for the visual and focus behaviour:

- **Save**
  - Only an explicit submit saves. Placeholder, label, button and `save.where` match copy.md.
  - An empty name falls back to "Untitled experiment". The "Just saved" tag is icon plus word.
  - The save group is hidden until a picture exists, so no Save control shows early.
- **Restore**
  - No confirmation. It refills the picture, rule and name, then moves focus to the Original panel heading (`original.title`, `tabindex=-1`). Matches spec.
- **Delete dialog**
  - `confirmDialog`: native `<dialog>` with `role="alertdialog"`, labelled and described.
  - Cancel is first (leading) and has `autofocus` plus an explicit `.focus()`. Delete is trailing, red, with a trash icon and a word.
  - Neither button is `type=submit`. Escape and click-outside both cancel. Focus returns to the opener, or to the next item or the list heading.
  - Cancel focus is therefore correct, and Enter on the initial focus can only press Cancel.
- **Reset dialog**
  - Same component. The title "Reset app data?" and confirm "Reset data" match copy.md. The count uses `.one` or `.many`.
  - The Reset button is hidden unless the list has items. After reset the list shows `list.empty` and focus goes to the list heading.
  - `resetAppData` closes this tab's own connection first (header comment in `experiments.js`), so the "updated in another tab" banner should not fire on our own reset. ⚠️ Quinn to confirm.
- **Storage states:** unavailable, quota, blocked and version banners, list error and retry are all wired with the right strings.

## Empty, loading and error states

- **Step 5 empty**
  - Only the source panel, `step5.empty` and the Saved list show; the work area is `hidden`. Matches spec. ⚠️ No screenshot.
- **Loading**
  - Step 1 shows no strip. Steps 2-5 show the static `engine.loading` strip (info icon, no spinner).
  - Controls are never disabled. Engine values show "…", then "Unavailable" after a failure.
  - The ready strip appears only if the student waited, and is removed after 3 s.
- **Error**
  - Inline `role="alert"` strip with title, body and Retry; `engine.error.persist` is appended after 3 failures.
  - Process and upload errors are inline strips next to their cause, never toasts. Matches the "errors never use the toast" rule.

## Findings

| ID | Severity | Owner | Finding | Exact fix |
|---|---|---|---|---|
| **M1** | major | Leo (`site/css/app.css`) | Isolated panel shows flat grey, not a checkerboard (see the section above). Caption and screen disagree, and grey pixels in the picture look like removed ones. | `app.css` line 255: `background:` to `background-color:`. Optionally restate `background-image` and `background-size` on line 256. Keep the caption. |
| m1 | minor | Wren (decision), Leo | Step 1 shows array-index captions `[0] [1] [2]` next to Blue, Green, Red (screenshot 01). They are not in `ux-flow.md`, and "index" is a small extra idea in step 1. | Decision (mine): remove them from step 1. In `common.js` call `bgrSliders('s1', color, { ... })` without `showIndex: true`. The order B, G, R is already the lesson. If Sable wants them, log it as a future idea. |
| m2 | minor | Wren (copy), Leo | Stepper `aria-label` uses the long step title, so the accessible name does not contain the visible text for steps 3 and 4 ("H, S, V", "The rule"). Voice-control users saying "click The rule" would fail (🧮 WCAG label-in-name). | Pass the short label (`t('stepper.N')`) as `{title}` in the stepper aria strings in `app.js` `renderStepper`. Keep the long title for the heading, the Next button and `a11y.stepOpened`. I will confirm in `copy.md` that `{title}` in `stepper.*.aria` means the short label. |
| m3 | minor | Leo | Retry focus may be lost (⚠️). `onRetry` focuses `#engine-retry`, then the status moves to `loading` while `retrying` is true. `renderEngine` clears the slot and rebuilds the button, so the focused element is removed. Spec: focus stays on Retry until the result arrives. | In `renderEngine`, before `clear(slot)`, remember `document.activeElement?.id === 'engine-retry'` and call `.focus()` on the new button afterwards. Quinn to confirm in a browser by forcing a failed init. |
| m4 | minor | Sable (visual), Leo | Step 4 Result: (a) both tiles show, active one ringed. This deviates from my single-square spec but is clearer and still text plus icon, so **accepted**. (b) The tile labels wrap awkwardly ("255 ·" / "Selected") and the icon sits far from the text at desktop width (screenshots 04). (c) Check sentences break inside the range ("0–" / "30."). (d) The open disclosure chevron points left, not up (04 fail). | (b)/(c) Sable: make `.tile-label` `white-space: nowrap` or stack icon above text, and use a non-breaking en dash (`⁠` or `white-space: nowrap` on the range). (d) Leo or Sable: rotate the chevron 180 degrees when `aria-expanded="true"`. |
| m5 | minor | Leo (code), Wren (copy note) | Slider labels read "Min Hue", "Max Saturation" (capital second word), while the group title and valuetext use sentence case ("Minimum hue"). Caused by `{channel}` being the capitalised group title. | In `rule.js` use `def.name().toLowerCase()` when filling `step4.rule.min` and `.max`, giving "Min hue", "Max saturation". Copy stays as is. |
| m6 | minor | Leo | Double announcement (⚠️). Saved, restored and deleted messages go to the toast (`role="status"`) **and** `ctx.announce()`. The ready and loading strips (`role="status"`) plus `announce(engine.ready)` do the same. Screen reader users may hear each message twice. | Keep only one: give the toast `aria-live="off"` or drop the extra `announce()` call for toast messages. Quinn to check with a screen reader. |
| m7 | minor | Wren (copy), Leo | Resources: the guide card says "The course project guide." You asked that the guide not be described. A neutral label is arguably not a description, but the safest reading is no blurb. Also the hidden "(opens in a new tab)" text has no space before it ("guide(opens..."). | Wren: I will drop the `.desc` line for the guide in `copy.md` section 12, leaving link text plus URL. Leo: delete that `<p class="desc">` in `resources.html`, and prefix the sr-only text with a space on every link. |
| m8 | minor | Leo | When a restore fails inside `loadPicture`, `sourceError` shows an upload-style message **and** `doRestore` adds `restore.error` in the list banner, so two errors appear for one failure (⚠️ not triggered in screenshots). | In `doRestore`, clear `sourceError` before showing `restore.error`, or let `loadPicture` accept `silent: true` for restores. |

## Things I checked that are fine (no action)

- **Copy fidelity:** the 390 px sticky strip in steps 3-5 (`H 20 · S 200 · V 220`, `255 · Selected`, `21.8 % of the picture`) is `aria-hidden` and duplicated by the live regions. The `H/S/V` there has no ranges, which is acceptable for a compact strip.
- **Units:** every number shown has a unit or range (screenshots: "0–255", "= 78 %", "= 60°", "(0–179)").
- **Step 3 and 4 defaults:** step 3 starts at H 15, S 255, V 255. Step 4 starts at rule H 0-30, with the pixel fixed orange (BGR 0,128,255; HSV 15,255,255; screenshot 04).
- **Step 5 sample starting ranges:** Fruit table H 35-85 gives 6.8 %. Autumn garden H 10-20, S 150+, V 150+ gives 21.8 % and isolates the orange tree plus leaves, not the yellow one (screenshots 05). ⚠️ Iris's colour contract (orange H 13-17) is not checked here, and the small orange leaves are also selected, which is fine for teaching.
- **Hue wrap tip** is visible in step 5 from the start. It is optional and never gates anything.
- **Reduced motion:** the toast hides instantly when `prefers-reduced-motion` is set (`ui.js`).

## Questions for the first-time-student walkthrough (ux-flow section 11), as far as screenshots allow

| Step | Answer |
|---|---|
| 1 | B first is clear (labels, readout, tip). The `[0] [1] [2]` captions add noise (m1). |
| 2 | Only S is flagged "changed" for pink. Pass. |
| 3 | The one-at-a-time reveal is clear. S then V appear below, nothing above shifts. ⚠️ Not seen live. |
| 4 | The three panels are visually distinct (numbered, separated by arrows). 255 and 0 can be flipped by moving Max Hue below 15. |
| 5 | A color can be isolated in one click on a sample, and the percent sits beside the rule. The checkerboard defect (M1) makes "removed" unclear until fixed. |

## Handoff: Wren → orchestrator

Done: wrote `/home/user/from-pixels-to-vision/docs/reviews/wren-on-build.md` (this file). No other file edited, nothing committed.

Evidence: 🔎 read all listed source files and 11 screenshots. The strings in `copy.js` match `copy.md`. 🔎 The checkerboard bug is traced to `app.css` line 255 (`background` shorthand overrides `.checkerboard`'s `background-image`). 🧮 Findings m2 and m5 follow from reading the code. Nothing was run in a browser.

Interfaces: unchanged. I will follow up with two `copy.md` edits once you approve: m2 (note that `{title}` in the stepper aria strings is the short label) and m7 (drop the guide description).

Open assumptions (⚠️, for Quinn):
1. M1: both grey tones render after the fix, in light and dark themes.
2. m3: focus stays on Retry through the rebuild.
3. m6: the toast and `announce()` are not read twice by screen readers.
4. Reset does not trigger the "updated in another tab" banner on its own tab.
5. Delete and Reset dialogs: initial focus is on Cancel and Enter presses only Cancel (code says yes; no screenshot).
6. Step 5 empty, engine loading and engine error states look as specified (no screenshots).
7. `heading.focus()` after Next/Back is not hidden under the sticky header (needs `scroll-margin-top`).

Next: Leo fixes M1 first (one line), then m1, m3, m5, m6 and m8. Sable takes the m4 visuals. I update `copy.md` for m2 and m7 after approval. Quinn runs the ⚠️ list in a browser, then I rerun the walkthrough on the fixed build.
