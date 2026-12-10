# Wren on the V2 build (commit 4ad5387)

Reviewer: Wren (`ux-designer-apple-hig`). Method: first-time-student walkthrough (`ux-flow.md` §15) as a beginner engineer with no computer-vision background, read against F1 to F9 in `docs/educational-review-v2.md`. Evidence: 🔎 source read (`site/index.html`, `app.js`, `steps/guide.js`, `intro.js`, `step2.js`, `step3.js`, `step5.js`, `ui.js`, `app.css`) and Leo's screenshots (`shot-d-*` 1366x768, `shot-m-*` 390x844). I did not run the build; anything I could only see in a screenshot is marked 🔎 screenshot. Screenshots are full-page captures, so the sticky bar sometimes appears mid-page. That is a capture artifact, not a bug.

Verdict: **approve with changes.** The structure is right and most of the V2 intent lands. Three things weaken F2 and F6 and should be fixed before the user's gate: W1 (predictions come after the steps), W2 (the guide column hides the steps and the prediction at 1366x768) and W3 (stage 4 cause and effect are a screen apart).

## Findings

| ID | Sev | Owner | Finding | Exact fix |
|---|---|---|---|---|
| W1 | High | Leo | **Prediction comes after the experiment steps** (stage 3 E5, stage 4 E1 and E4, stage 5 E2 and E3). In `guide.js` the order is Try block (with numbered steps) then `expCheckSlot` then Discovery. The spec says Predict comes before Experiment (`ux-flow.md` §5.1, §8 "Predict first"). A student reads "Move only H across its whole range" and moves the slider before the question appears. This is the exact F6 failure. On desktop the question is also below the guide's scroll fold (see W2). | Re-parent the active experiment's check into the active `.exp-detail`, between the Load starting values button and the numbered steps list, and re-place it on every `loadExperiment`/`setMode`. Add a per-check option `after: true` and set it only for `step5.check.1` (coverage meaning, spec: after step 2). Stage-level checks (stages 1 and 2, `exp: null`) already come first and stay. |
| W2 | High | Leo (Sable for the cue) | **At 1366x768 the guide column hides essential items.** The sticky column is `max-height: 100vh - top` and scrolls inside. Its content is mode switch, unlock line, Goal, Understand (4 or 5 paragraphs on wide), the experiment list, the check and the Discovery. 🔎 screenshot: the steps, the E5 prediction and the "try S 60" hint (`step3.e5.hint`) are below the fold on stage 3, and the Discovery is clipped on stages 1, 3 and 5. On arrival at stage 3 a student sees Goal and four Understand paragraphs and no steps. Mouse users get no cue that the column scrolls (overlay scrollbars hide). Not hidden for keyboard users: `watchScroll` makes it a focusable region (good). | (1) On wide screens collapse Understand to its first paragraph plus **More**, as on narrow, for any stage with more than one paragraph (stages 3, 4, 5). (2) In `loadExperiment` and on stage entry, scroll the active `.exp-item` to the top of `guideCol` with `guideCol.scrollTo({top: item.offsetTop - guideInner.offsetTop, behavior: 'auto'})`. Never move focus. Use `behavior: 'auto'` so it respects reduced motion. (3) Sable: add a bottom fade or a visible "more below" edge on `.guide-col` when it can scroll further. |
| W3 | High | Leo | **Stage 4 stack at 1366: the Rule and the Result are about one viewport apart** (🔎 screenshot: page is about 2,600 px tall). When the student moves min hue in the Rule panel, the 255/0 result is out of sight. This recreates F1 (cause and effect hard to see). The sticky strip exists in stage 4 (`step4.js:223`) but only shows on narrow: `has-wide-strip` is set for stage 5 only (`app.js:180`). Widening the lab to 64rem cannot work at 1366 (1024 + 382 guide + gap exceeds 1366). | **Accept the stacked layout.** Change `app.js` line 180 to `root.classList.toggle('has-wide-strip', n === 4 \|\| n === 5)`. The stage 4 strip already holds the tile and the result text (`step4.result.selected` or `.notSelected`). Sable confirms the strip contents read "255 · Selected" or "0 · Not selected" with the pass/fail shape. No new copy. |
| W4 | Med | Leo | **The unlock line and the mode switch sit inside the scrolling guide column**, so after the column scrolls they are out of sight (F3, F4, and "Free exploration is discoverable"). The footer copy of the unlock line is at the bottom of the page (about 2,500 px down on stage 4). | Move `unlockLine` out of `guideInner` into a non-scrolling header of `guideCol` (flex column: header fixed, `guideInner` `overflow-y: auto`). Leave the mode switch in the scroll area: it is the first thing seen on arrival, and W2 (2) keeps the Try block in view. |
| W5 | Med | Leo | **Stage 4 opens with mechanism, not purpose** (F5). The line under the heading is `step4.lead` ("A rule gives a minimum and a maximum…"). The purpose sentence (`step4.purpose`, "Can you teach a computer to recognize an orange pixel?") is second in the Goal block, below `step4.goal`. | In `step4.js`: page lead = `t('step4.purpose')`. Remove `goalExtra`. Move `step4.lead` to the end of the Understand list (it is under More). Goal block keeps `step4.goal` only. |
| W6 | Med | Leo | **Stage 3 promises a question that is not there.** `unlock.how` says "answer the question, or finish one experiment", but stage 3's only question is in E5. A student on E1 looks for it. | In `guide.js` and `app.js` (`renderUnlock`, `renderFooter`) use `unlock.how.exp` when `n === 3`. Added to `copy.md`. |
| W7 | Med | Leo | **Fixed sliders do not say, in visible text, how to change them** (risk R2). `guide.fixed.aria` is screen-reader only. A student who clicks a greyed slider gets no answer. | In the experiment bar, under the reset hint, show `guide.fixed.hint` followed by a link-style button `guide.fixed.hint.link` that calls `stage.setMode('free')`. Guided mode only. Keys added. |
| W8 | Med | Leo | **Stage 5 Free exploration says "Finish the experiments, then explore freely"** (`unlock.last`) in both the guide column and the footer (🔎 screenshot `shot-d-s5-free`) while the student is already exploring freely. | In Free mode use `unlock.last.free` in `renderUnlock` and `renderFooter`. `app.js` can read `steps[5].stage.mode`. Key added. |
| W9 | Med | Sable and Leo | **Stage 5 rule row is cramped at 880 px.** 🔎 screenshot: the "Fixed: 45" chip wraps to two lines ("Fixed:" then "45"), and "Change this" runs into "= 0 %" on Min value. The Fixed and Change tags are the central F1 cue and must read cleanly. | `.vchip { white-space: nowrap }`. In the three-column rule, let the label row wrap so the chip sits on its own line under the label and the unit stays with the number field. Owner Sable for the final spacing. |
| W10 | Low | Leo | **"%" wraps onto its own line** in the stage 2 HSV readout ("= 100" then "%") and the stage 3 swatch line (🔎 screenshot). | Join number and sign with a no-break space in `percent255` output, or `white-space: nowrap` on `.hsv-value` and `.num` units. |
| W11 | Low | Sable | **Intro `dt`/`dd` spacing groups wrongly** (🔎 screenshot `shot-d-intro`): the gap between a term and its own text is larger than the gap before the next term, so "BGR" looks attached to the RGB text above it. | `dt { margin-top: var(--space-4) }`, `dd { margin-top: var(--space-1) }`. |
| W12 | Low | Wren (watch) | **The intro's Start button is about 1,850 px down** (2.4 screens at 768). The order (purpose, then the four models, then how the lab works, then Start) follows F5. ⚠️ Assumption: a student will scroll. | Keep. Verify in the live walkthrough. If students stall, move the three `intro-how` points and Start above "Why are there different ways…". |
| W13 | Low | Leo | **Narrow screens: Discovery and "Good to know" sit between the steps and the lab** (🔎 screenshot `shot-m-s3`), so the steps are not strictly "directly above" the lab once a discovery is shown. | Accept. While pending, the Discovery is one short line. No change. |

## Walkthrough by stage

| Stage | Purpose first | Pattern | Start and fixed explicit | One variable | Predict before explain | Aha lands |
|---|---|---|---|---|---|---|
| Intro | Yes (key message, lead, figure) | n/a | n/a | n/a | n/a | Yes. The figure shows the rule and 9 of 25 cells; a student can say why there are several descriptions. Unlock rule printed before step 1 (F3). |
| 1 | Goal states it | Yes | Yes (chips: B 0, G 0, R 0 and "B and G, both 0") | Yes | Yes (stage-level question first) | Yes. "(255, 0, 0) in BGR is blue" and the BGR/browser line pair. |
| 2 | Goal states the why | Yes | Partly (see Judgments: locked sliders) | Yes (the examples) | Yes (stage-level question first) | Yes, once "changed" markers show S and V moving and H not. |
| 3 | Weak: goal said what, not why (changed: `step3.goal`) | Yes, E5 breaks Predict order (W1) | Yes | Yes (all three visible, one enabled) | **No for E5 (W1)** | E1 to E4 land. E5 lands only if the student meets the question first. |
| 4 | **Mechanism first (W5)** | Yes except W1 | Yes | Yes | **No for E1 and E4 order (W1)** | E4 lands: Pass, Pass, Fail chips beside the 0 mask. Distance to the Result is W3. |
| 5 | Goal states it | Yes except W1 on E2, E3 | Yes | Yes | E2 and E3 order (W1); E1 coverage question correctly after observing | Yes. E2 and E3 give 6.8 and 6.6 % with different masks, and `step5.compare` says so. |

Other checks that pass 🔎 source and screenshot:
- Reset this experiment (quiet, in the lab bar, hint says saved experiments are unaffected) is far from Reset app data… (red, bottom of the Saved list, own hint, confirmation dialog).
- Free exploration is discoverable at the top of every guide column, and `step5.explore` appears after the conclusion.
- Unlock is stated in the intro, in the guide column, beside Next, in the stepper's accessible name, and announced when met.
- Next is always visible and `aria-disabled` while locked.
- The Discovery is hidden until the experiment completes, with a "Show the discovery" link.

## Judgments on Leo's deviations

| Deviation | Decision | Reason and change |
|---|---|---|
| Intro: full-width figure plus definition list plus color-models figure instead of four glyph cards | **Accept** | The figure tells the story in one view, and the models figure is clearer than glyphs. Fix only the spacing (W11). |
| Unlock line shown twice (top of guide column and above Back/Next) instead of Sable's checklist | **Accept, with changes** | Two places is what `ux-flow.md` §5.5 asks for. No checklist copy is needed. Do W4 (pin the top copy) and W6 (accurate text on stage 3). |
| No per-step current/done badges on the page, no "On this page" list on How It Works | **Accept** | The stepper already shows done (check), current (underline, `aria-current`) and locked (lock). How It Works is two short stories, so a list adds little. No copy exists, none needed. |
| Stage 2 guided BGR sliders "locked" with no Fixed chip | **Accept the deviation, but add a text reason** | A "Fixed: 0" chip would be wrong because the values change with each example. A locked control with no visible reason repeats F2. In `ui.js` `guide('locked')` render a dashed chip with `step2.locked.tag` ("Set by the examples") and use `step2.locked.aria` for the described-by text. Owner Leo. Keys added. |
| Stage 4 three panels stack at 1366 | **Accept, with W3** | A 64rem lab container does not fit beside the guide at 1366. Show the sticky result strip on wide screens in stage 4. |

## Copy changes made in `docs/design/copy.md`

New keys (Leo runs `tools/sync-copy.mjs`):

| Key | String |
|---|---|
| `step4.range.pixel` | Pixel {value} (as Leo asked; `rule.js` already falls back to the same text) |
| `step2.locked.tag` | Set by the examples |
| `step2.locked.aria` | {channel} is set by the example you pressed. Switch to free exploration to change it. |
| `unlock.how.exp` | To unlock step {n}: finish one experiment. |
| `unlock.last.free` | This is the last step. Choose a picture, set your rule, and save what you find. |
| `guide.fixed.hint` | Controls marked Fixed stay put, so only one thing changes. |
| `guide.fixed.hint.link` | Change them in free exploration |

Changed text: `step3.goal` is now "Learn what hue, saturation and value each do on their own, so that in step 4 you can write a rule with them." (adds the purpose, F5).

## Handoff: Wren → orchestrator

Done: `docs/reviews/wren-on-v2-build.md` (this file). `docs/design/copy.md` edited: 7 new keys, 1 changed string, a "Added after the V2 build review" note. No other file touched; no git commands run.

Evidence: 🔎 source read of the files listed above and all `shot-d-*` desktop shots (intro, s1 to s5, s5-free, s5-dialog, how) plus `shot-m-s3`, `shot-m-s4`, `shot-m-s5`. 🧮 1366 px layout arithmetic from `tokens.css` (`--guide-w` 28vw, lab 880 px). Not run: I did not execute the build, a screen reader or a keyboard pass. Mobile intro, s1, s2, how and s5-free/dialog mobile shots were not opened.

Interfaces: unchanged. New copy keys above. Leo owns W1 to W8, W10, W13; Sable owns W9, W11 and the scroll cue in W2; Wren owns W12.

Open assumptions:
- ⚠️ W2 sizes come from screenshots and CSS, not measured heights. Quinn to confirm at 1366x768 and 200 % zoom which items sit below the guide's fold after the fix.
- ⚠️ W12 (students scroll to Start). Verify in a live first-time-student session.
- ⚠️ S 60 visibility (existing item, still open for Quinn).
- ⚠️ After W1, the E5 prediction feedback must not spoil the discovery (copy already says "Move the hue slider to see it"). Quinn to check it still reads right in the new position.

Next: Leo fixes W1 to W8 and W10 and re-shoots stages 3, 4 and 5 at 1366x768 (state on arrival, not after completion). Sable does W9, W11 and the scroll cue. Quinn adds tests: the E5 check precedes the steps in DOM order, and the stage 4 strip is visible at 1366. Then Wren re-walks stages 3 to 5 and the intro.

## Re-walk after fixes (commit 0042f4d, 2026-12-10)

Evidence: 🔎 Leo's screenshots in `scratchpad/leo-v2-fix/` (`d-s1`, `d-s3`, `d-s3-e5`, `d-s4`, `d-s5`, `m-s4`, `m-s5`) and a source read of `app.js`, `guide.js`, `step2.js`, `step5.js`. Screenshots show arrival state at 1366x768. Not run: keyboard, screen reader, `d-s2`, mobile stages 1 to 3.

| ID | Status | Evidence |
|---|---|---|
| W1 predict before steps | **Resolved** | `d-s3-e5` and `d-s4`: the Check block sits under Load starting values, above the numbered steps. `step5.check.1` is `after: true`, as specified. |
| W2 guide hides steps | **Resolved** | On arrival the active experiment is at the top of the column (`scrollToActive`, `behavior: 'auto'`, focus not moved). `d-s3-e5` shows a bottom fade where the column continues. Understand no longer pushes the steps off screen. ⚠️ Quinn to measure at 200 % zoom. |
| W3 stage 4 Result out of sight | **Resolved** | `d-s4`: pinned strip "255 · Selected" under the step bar. `app.js:183` sets `has-wide-strip` for stages 4 and 5. |
| W4 unlock line scrolls away | **Resolved** | `d-s1`, `d-s3`, `d-s4`, `d-s5`: "To unlock step N: …" is pinned above the column. |
| W5 stage 4 purpose first | **Resolved** | `d-s4` and `m-s4`: the page lead is "Can you teach a computer to recognize an orange pixel?…". ⚠️ `step4.lead` now under Understand, More: not visible in any shot. |
| W6 stage 3 unlock text | **Resolved** | `d-s3`: "To unlock step 4: finish one experiment." |
| W7 visible Fixed hint | **Resolved** | `d-s1`, `d-s3`, `d-s4`, `d-s5`: "Controls marked Fixed stay put… Change them in free exploration" under the reset caption. |
| W8 stage 5 Free unlock text | **Resolved (source)** | `guide.js:359` and `app.js:128` pick `unlock.last.free` when the mode is free. No Free-mode shot in this set. |
| W9 stage 5 chips | **Resolved** | `d-s5`: "Fixed: 0" is one line, "Change this" has its own row, units sit by the number field. |
| W10 "%" wrap | **Resolved** | `d-s3`: "= 100 %" stays on one line. |

Judgments
- **Goal one scroll above on arrival: accept.** The student's first view is heading, page lead, the pinned unlock line, then the experiment with its steps. That is what F2 asks for. The cost is that the Goal sentence is out of view. For stage 4 the purpose is the page lead. For stage 3 I moved the purpose into `step3.lead` and put `step3.goal` back to its short form. Stages 2 and 5 keep their purpose only in the Goal block (⚠️ optional: carry it in the lead if the live walkthrough shows students skip it).
- **Stage 2 fixed hint: keep it off.** No control there is marked "Fixed", so "Controls marked Fixed stay put" would be wrong. The "Set by the examples" tag already explains the locked sliders. A stage-2-specific hint with a Free exploration link is optional later.
- **Prediction feedback.** Checked all feedback that now comes before a step. It confirmed the prediction and then gave the "why", which the Discovery owns. Rewritten to confirm and send the student to test (keys in the handoff). Stage 5 `check.1` (coverage) and `step5.check.3.fb.b` stay: the first is asked after observing, the second only corrects and does not give the discovery.
- **S-16:** drop the count for a one-experiment stage (new `guide.exp.count.one`, shown as "Experiment: Four versions of red"). Shorten the reset caption (`guide.exp.reset.hint`). Name the guide region "Instructions" (`guide.region.label`). Free mode: drop the banner sentences that repeat the mode help (`guide.free.banner`). Owner Leo for the three code changes.

New low item
- **W14 (Low, Leo):** `d-s4`: the "Change only" chip holds a whole sentence ("Nothing needs to change. Min and max hue are on if you want to try.") in the inverse chip, and "Saturation and value limits (0–255)" wraps. Render sentence-length `change` text as plain text under the label instead of a chip.
