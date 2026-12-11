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
| 2026-12-11 | **V3 is built on `refinement-v3`, from V1 production `785ce62`.** `main` (V1), `baseline-v1` (permanent V1 copy) and `education-v2` (V2) are preserved. V2 is used only as a source of selected content, diagrams and verified numbers. Specialists never run git write commands; the orchestrator commits | orchestrator | Product owner's V3 specification (`docs/v3/spec.md` §1, §2, §14) |
| 2026-12-11 | **V3 D1, navigation.** All five stages are always reachable through a row of five stage buttons with Back and Next. No locks and no completion gates; the done marks are reinforcement only | orchestrator | Spec §3; wireframes |
| 2026-12-11 | **V3 D2, header.** The persistent header holds a simplified logo (pixel grid → mask → eye; no numbers or text), the name and "From numbers to color". The large title is removed from the lab | orchestrator | Spec §4; wireframes |
| 2026-12-11 | **V3 D3, stage 3.** Start values are H 60, S 255, V 192, the same green as the stage 4 pixel, following the wireframe. The spec's "Saturation at 50 % brightness" experiment (H 60, V 128) is one optional collapsed experiment. Reset to starting values is provided. V1's progressive reveal is kept, with a "Show all three sliders" button | orchestrator | Wireframe p. 3 vs spec §7: the wireframe sets the defaults and the main TRY IT, and the spec's experiment is kept as optional |
| 2026-12-11 | **V3 D4, stage 4.** The pixel is fixed at HSV (60, 255, 192), with the rule starting at H 45–75 and S and V 0–255. The S/V limits sit behind a disclosure. The mask is a large white or black rectangle | orchestrator | Spec §8; wireframe p. 4 |
| 2026-12-11 | **V3 D5, stage 5.** Fruit table loads on first entry. The default rule continues stage 4: H 45–75, S 0–255, V 0–255. Original, Mask and Isolated sit side by side, with the rule panel directly below | orchestrator | Spec §9; wireframe p. 5 |
| 2026-12-11 | **V3 D6.** There is no separate intro page: stage 1 is the first thing on the Lab page | orchestrator | Spec §3, §4 |
| 2026-12-11 | **V3 D7, stage 5 samples.** Switching samples keeps the current rule ("your green rule" applied to another picture); there are no per-sample presets. Reset rule returns to H 45–75, S 0–255, V 0–255. Verified counts: Fruit table 107,449 of 960,000 (11.2 %), Autumn garden 375,615 (39.1 %) | orchestrator | Spec §9 continuity; `docs/reviews/iris-v3-numbers.md` |
| 2026-12-11 | **V3 D8, Wren's open items.** (1) Stage 3 keeps V1's progressive reveal, as the spec asks, with "Show all three sliders" next to the first slider so no task is needed to see them. If testers miss it, show all three on arrival as in the wireframe. (2) The V2 color-models diagram is dropped from How It Works, because the four-reds table carries the concept (spec §10: let the table communicate it). (3) Every disclosure is a native `<details>` | orchestrator | `docs/design/ux-flow.md` V3.8 |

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
