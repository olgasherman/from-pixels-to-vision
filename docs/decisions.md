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

## Phase plan (ready to launch; launched by a session that has the Agent tool)
| Phase | Parallel group (same turn) | Then | Exit criterion |
|---|---|---|---|
| 1 Design | Wren (`docs/design/ux-flow.md`, `copy.md`, including How It Works and Resources copy) ‖ Sable (`docs/design/visual-system.md` + `docs/design/tokens.css` reference) | Peer review in parallel: Iris checks the accuracy of the copy; Wren checks Sable's spec for readability; Leo checks that it is buildable | `docs/design/` accepted |
| 2 Foundations | Felix (worker + client + `docs/design/worker-protocol.md`) ‖ Iris (`processing.js` + fixtures) ‖ Nora (`experiments.js` + `docs/design/storage-api.md`) ‖ Dex (vendor + `netlify.toml` + deploy steps) ‖ Quinn (test plan from the verification backlog) | Felix wires `processing.js` into the worker; Leo reviews the three interface notes; Iris reviews the worker's Mat handling; Felix reviews Iris's memory use | Module checks pass in Chromium |
| 3 Build | Leo: shell + steps 1→5 in order, samples, How It Works, Resources | Wren runs a UX check per step; Sable runs a visual check | Five steps work end to end |
| 4 Test | Quinn: numbers, interactions, responsiveness (narrow/wide), heap, persistence across reload, a11y, header check | Defects go to their owners in parallel, then a re-test | Smoke green, heap flat |
| 5 Ready | Orchestrator: README, handoff log, commits, push to `main` | none | Pushed; no live deploy |

## Future ideas (logged, not built)
None yet.
