# Decision log

Owner: `orchestrator`. Format follows the `team-coordination` skill (date, decision, owner, evidence).

## Decisions
| Date | Decision | Owner | Evidence / reason |
|---|---|---|---|
| 2026-12-09 | The user's build request is the approval to run Design → Foundations → Build → Test in one go. **Deploy is excluded**: the team prepares `netlify.toml` but does not deploy | orchestrator | User request ("leave the actual Netlify deployment for my next step") |
| 2026-12-09 | **Ownership of files the roster does not cover:** `site/samples/` + `tools/generate-samples.mjs` → `frontend-engineer` (Leo); `site/how-it-works.html`, `site/resources.html` → Leo builds, with copy from Wren in `docs/design/copy.md`; `README.md` (app + deploy instructions) → orchestrator integrates, with deploy steps supplied by Dex | orchestrator | CLAUDE.md rule 5 (one owner per file). Leo already owns `site/index.html` and the `site/` structure |
| 2026-12-09 | **Sample images are original and generated** by a committed script (no download; network is blocked). License CC0, stated in `site/samples/README.md`. The UI and README call them "generated sample scenes", not camera photos | orchestrator | Context: downloads blocked; user requires licensed or original images; evidence-based honesty |
| 2026-12-09 | **How It Works** and **Resources** are separate static pages, not learning steps. They add no controls to steps 1–5 | orchestrator | User request; `one-concept-learning-flow` rule 7 is not affected because they are outside the step sequence |
| 2026-12-09 | Resources page links the professor's guide <https://cvfinal-doc-scanner.netlify.app/guide/> without describing its contents (⚠️ the page could not be fetched) | orchestrator | Context from the main session |
| 2026-12-09 | Step 1 explains **Python OpenCV BGR vs browser RGBA** in one or two sentences next to the swatch. It adds no new control | orchestrator, with Wren; accuracy by Iris | User request; `one-concept-learning-flow` rule 3 |
| 2026-12-09 | Step 5 shows the **selected pixel count** as well as the percentage. It comes from the same `countNonZero` result, so it adds no new control | orchestrator | User request; docs/01 §1.6 pipeline |
| 2026-12-09 | **Dialogs (V-20):** destructive confirm buttons are red; initial focus is on **Cancel**; no default/submit button, so Enter on open never deletes | orchestrator (arbitrated Wren vs Sable) | WAI-ARIA APG alertdialog: focus the least destructive action; `docs/reviews/wren-on-sable-visual.md` V-20 |
| 2026-12-09 | **Hue wrap:** when min H > max H the rule wraps (two `inRange` passes + `bitwise_or`); for S and V, min > max selects nothing. Step 4 default is H 0–30 so students do not trip wrap by accident | orchestrator, from Iris | `site/js/worker/processing.js`; `docs/reviews/iris-on-wren-copy.md` M3 |
| 2026-12-09 | **No `navigator.storage.persist()`.** Saved data stays best-effort; copy says the browser may remove it. Revisit only if testers lose work, and then request it after the first successful Save | orchestrator, on Nora's advice | `docs/reviews/nora-on-build.md`; Firefox prompts; persistence would contradict `save.where` copy |
| 2026-12-09 | **One glass top bar (V-B6):** header and step bar share one `.site-top.glass` wrapper; with the toast, at most two glass surfaces show | orchestrator, from Sable | `docs/design/visual-system.md` §5, V-26; `docs/reviews/sable-on-build.md` |
| 2026-12-09 | **CSP deferred.** Security headers ship now; a Content-Security-Policy (needs `wasm-unsafe-eval` for the embedded Wasm and a worker-src rule) is logged for after the first live deploy so it can be verified against the real host | orchestrator, with Dex | `netlify.toml`; `docs/deployment.md` |
| 2026-12-09 | **Step 5 meter fold:** at 1366×768 the rule card cannot fit above the fold within the spec (meter top measured y=897). Use the spec's own fallback (visual-system §3): the live result strip shows at **all widths** in step 5, so the % is always visible while dragging. The meter keeps its place beside the rule (Wren's cause-and-effect order) | orchestrator | Leo's measurement; `docs/reviews/sable-on-build.md`; Quinn D1 |
| 2026-12-10 | **Version 2 (Guided Learning) is developed only on branch `education-v2`,** created from the production commit `785ce62`, which is verified as the live Netlify deploy. `main` and the production deploy are untouched. Agents never commit, push or switch branches; the orchestrator commits to `education-v2` only | orchestrator | Product owner's V2 request §1 |
| 2026-12-10 | **Tag `v1.0`** is created locally on `785ce62`. Pushing it was refused by this session's git proxy (HTTP 403), so the product owner pushes it | orchestrator | Push attempt in this session |
| 2026-12-10 | **V2 preserves** the OpenCV.js engine and worker, the IndexedDB schema and compatibility with V1 saved experiments, `netlify.toml`, the sample pictures, the existing tests and the Resources page | orchestrator | V2 request §1, §7 |
| 2026-12-10 | **Stage 3 experiment 5 keeps S ≈ 30, as the product owner specified,** then suggests S 60 if the tint is hard to see. Iris measured S 30 at V 128 as a faint tint (channels differ by 15) and S 60 as clearly visible (differ by 30) | orchestrator | `docs/reviews/iris-v2-numbers.md` |
| 2026-12-10 | **S 60 visibility confirmed (closes the ⚠️).** 🔎 Quinn measured the stage 3 swatch at V 128 against the S 0 gray: S 60 gives ΔE (CIE76) 11.4–22.9 across H 0–150, S 30 gives 5.9–11.4; both are above the ~2.3 just-noticeable difference, S 60 clearly. | orchestrator, from Quinn | `tests/app-v2.test.mjs` (C1) |
| 2026-12-10 | **How It Works diagram text must be at least 9 px** at 1366×768 and 1024×600 (Quinn's D4). On short viewports, where the diagram is no longer sticky, its height cap is removed. Also accepted: the active experiment scrolls to the top of the guide column on arrival, and the Goal sits one scroll up (Wren agrees; the page lead carries the purpose on stages 3 and 4) | orchestrator | `tests/app-v2.test.mjs` (S-10), `docs/reviews/wren-on-v2-build.md` |
| 2026-12-10 | **Stage 5 guided experiment uses Fruit table** (1200×800, not downscaled, so counts are exact): start H 45–75 S 0–255 V 0–255 (107,449 px); hue only H 10–20 (485,869); min S 60 (65,671); min V 150 (63,816). Students compare masks, not only percentages | orchestrator, from Iris | `docs/reviews/iris-v2-numbers.md` |
| 2026-12-10 | **Stage 4 experiment 1 completes when the student answers its prediction,** not on arrival, so stage 5 is not unlocked before the student has thought about the rule. All other unlock rules follow Wren's ux-flow §5.5: answering any Check (right or wrong) or completing one experiment | orchestrator | Wren's open item in ux-flow §9; V2 brief: make unlocking explicit but not rigid |
| 2026-12-10 | **Stage 4 range strip gets a pixel marker** showing where the fixed pixel's value sits on each channel. It is a visual, not a control. Copy uses Iris's "with marker" variant of I2-01 | orchestrator | `docs/reviews/iris-on-v2-copy.md` I2-01; ux-flow D-list |
| 2026-12-10 | **Opening an experiment always loads its starting values,** and an experiment only completes while its fixed controls hold their starting values. This prevents discoveries that are false because of leftover values | orchestrator, from Iris | I2-04 |
| 2026-12-10 | **"Back to Guided" in stage 5 reloads Fruit table** and the current experiment's start values, with a one-line note. Unsaved work on another picture is not kept | orchestrator, from Nora | `docs/reviews/nora-on-v2.md` F2 |

## Phase plan (ready to launch; launched by a session that has the Agent tool)
| Phase | Parallel group (same turn) | Then | Exit criterion |
|---|---|---|---|
| 1 Design | Wren (`docs/design/ux-flow.md`, `copy.md`, including How It Works and Resources copy) ‖ Sable (`docs/design/visual-system.md` + `docs/design/tokens.css` reference) | Peer review in parallel: Iris checks the accuracy of the copy; Wren checks Sable's spec for readability; Leo checks that it is buildable | `docs/design/` accepted |
| 2 Foundations | Felix (worker + client + `docs/design/worker-protocol.md`) ‖ Iris (`processing.js` + fixtures) ‖ Nora (`experiments.js` + `docs/design/storage-api.md`) ‖ Dex (vendor + `netlify.toml` + deploy steps) ‖ Quinn (test plan from the verification backlog) | Felix wires `processing.js` into the worker; Leo reviews the three interface notes; Iris reviews the worker's Mat handling; Felix reviews Iris's memory use | Module checks pass in Chromium |
| 3 Build | Leo: shell + steps 1→5 in order, samples, How It Works, Resources | Wren runs a UX check per step; Sable runs a visual check | Five steps work end to end |
| 4 Test | Quinn: numbers, interactions, responsiveness (narrow/wide), heap, persistence across reload, a11y, header check | Defects go to their owners in parallel, then a re-test | Smoke green, heap flat |
| 5 Ready | Orchestrator: README, handoff log, commits, push to `main` | none | Pushed; no live deploy |

## Future ideas (logged, not built)
| Idea | Why not now |
|---|---|
| Drag-and-drop upload zone (F4) | Not needed for the lesson; Choose a picture covers it (Wren V-16) |
| Content-Security-Policy header | Verify on the live host first (see decision above) |
| `navigator.storage.persist()` | See decision above |
