# Handoff log

This is the record of truth for who did what. Every entry says whether the work was **real subagent execution** (a configured agent from `.claude/agents/` ran in its own context) or was **done directly** by a session that was not a specialist.

## 2026-12-09: build request ("build From Pixels to Vision, deploy-ready")

### Entry 1: orchestrator run (real subagent execution: `orchestrator`, Maya)
| Field | Value |
|---|---|
| Invoked by | Main session, which relayed the user's request verbatim |
| What ran | The `orchestrator` subagent read `knowledge/orchestrator/**`, `knowledge/test-results.md`, `CLAUDE.md`, `docs/expert-roster.md`, `docs/README.md` and `knowledge/README.md` |
| Blocker found | **This orchestrator run had no `Agent` tool.** Its tools were Read, Glob, Grep, Write, Edit, Bash and SubagentHandback. Claude Code does not give the Agent tool to a session that runs as a subagent, so nested delegation was not available. |
| Specialists invoked | **None.** No specialist (Iris, Felix, Nora, Sable, Wren, Leo, Quinn, Dex, Theo) ran in this entry. |
| Simulation | **None.** The orchestrator did not role-play any specialist. It wrote no application code, specs, tests or config (CLAUDE.md: specialists build; the orchestrator does not write application code). |
| Workarounds rejected | Starting nested `claude --agent <name>` processes from Bash was **not** used. That would get around the harness's limit on nested agents without the user's approval. The user can choose that route explicitly. |
| Files written | `docs/handoff-log.md` (this file) and `docs/decisions.md` (phase plan, ownership decisions for the new files in the request, scope decisions). Both are orchestrator-owned. Nothing committed or pushed. |
| Outcome | The phase plan and ready-to-send delegation messages went back to the main session. The main session, which has the `Agent` tool, can launch the real specialists in parallel groups. See `docs/decisions.md` → "Phase plan". |

### How delegation actually worked
Entry 1 showed that a subagent cannot launch other subagents. From Entry 2 on, the **main session acted as Maya's dispatcher**: it launched each real specialist with the `Agent` tool, following Maya's phase plan in `docs/decisions.md`, forwarded handoffs with `SendMessage`, and made the orchestrator's arbitration calls (recorded in `docs/decisions.md`). Every row below marked **Real subagent** was a separate run of the named agent from `.claude/agents/`, with its own model, tools and context. Nothing a specialist owns was written by the main session.

### Entry 2: Design and Foundations, in parallel (real subagent execution)
All seven started in the same turn (08:25 UTC).
| Agent | Task | Output | Result |
|---|---|---|---|
| Wren (`ux-designer-apple-hig`) | Learning flow and copy | `docs/design/ux-flow.md`, `copy.md` | Delivered |
| Sable (`ui-designer-apple-liquid-glass`) | Visual system and tokens | `docs/design/visual-system.md`, `tokens.css` | Delivered |
| Felix (`webassembly-expert`) | Worker, client, protocol; wire in Iris's processing | `site/js/worker/cv-worker.js`, `site/js/vision/client.js`, `docs/design/worker-protocol.md` | Delivered; reviewed Iris's Mat handling: accepted |
| Iris (`opencv-js-expert`) | Processing pipeline and fixtures | `site/js/worker/processing.js`, `tests/fixtures/hsv-reference.json` | Delivered; found that `cv.Scalar` bounds throw in `inRange` (full-size Mats used) |
| Nora (`indexeddb-expert`) | Versioned experiment storage | `site/js/storage/experiments.js`, `docs/design/storage-api.md` | Delivered |
| Dex (`netlify-deployment-engineer`) | Vendor OpenCV, Netlify config | `site/vendor/opencv-4.13.0.js` (checksum verified), `netlify.toml`, `docs/deployment.md` | Delivered |
| Quinn (`qa-test-engineer`) | Test plan, harness, module tests | `tests/serve.mjs`, `lib.mjs`, `png.mjs`, `run-all.mjs`, module tests, `TEST-PLAN.md` | Delivered; module tests 26/26 |

### Entry 3: Design peer reviews and integration start (real subagent execution)
| Reviewer → artifact | Findings | Verdict | Follow-up |
|---|---|---|---|
| Iris → Wren's copy (`docs/reviews/iris-on-wren-copy.md`) | 5 major: saturation 0 at full value is white, not gray; grays have H 0 so a red rule selects them; step 4 default H 0–30 to avoid accidental wrap; step 2 markers compare with red; Autumn range H 10–20 / S, V 150–255. 10 minor | Accept with fixes | Wren fixed all (Entry 4); Leo told the code impacts by SendMessage |
| Wren → Sable's spec (`docs/reviews/wren-on-sable-visual.md`) | 13 major (e.g. one step at a time, available stepper state, no drag-drop zone, narrow live result strip, Pass/Fail only in Result) | Approve with required changes | Sable revised (Entry 4). Wren vs Sable conflict on dialog focus (V-20) arbitrated by the orchestrator: focus Cancel |
| Quinn → Sable's tokens (`tests/contrast.test.mjs`) | Two hand-written contrast values wrong (bar fill measured 5.56 / 4.82) | Fix values | Sable corrected §11.2 |
| Leo → all design specs (`docs/reviews/leo-buildability.md`) | Buildability questions; its decision table is superseded by the final specs | n/a | Answered by the revisions |

Leo (`frontend-engineer`) started the integration build in this turn (08:33 UTC).

### Entry 4: Revisions (real subagent execution)
| Agent | Task | Result |
|---|---|---|
| Wren | Apply Iris's fixes; record V-20 ruling | Done (`99f3c4a`) |
| Sable | Fix V-01–V-28; measured contrast values | Done (`3bb3cc3`) |
| Theo (`meta-agent`) | Update research, skills and knowledge with build findings (H 0–30, `cv.Scalar` throws, heap soak verified, white/gray facts) | Done (`25a968e`); team validator passed; knowledge examples 23/23 |
| Wren | Confirm Sable's step 5 meter order; add `stepper.currentDone.aria` | Done (`beef2ac`) |
| Quinn | Update contrast test for the neutral meter | Done (`9b6af1b`); suite 116 pass, 0 fail |

Handoffs forwarded to Leo while he built (SendMessage): Iris's code impacts; Wren's interface changes and the V-20 ruling; Wren's final copy values and sample colour contract; Sable's final tokens and layout; the final step 5 order.

### Entry 5: Build (real subagent execution: Leo)
Leo's run stopped once on the account usage limit (11:50 UTC). His files were already on disk; the main session committed them as WIP and resumed the same agent with SendMessage. Leo delivered the five steps, How It Works, Resources, the sample generator and two generated CC0 samples (`c108de8`). His own end-to-end script: 75/75 checks; suite 116 pass.

### Entry 6: Build peer reviews, all seven in parallel (real subagent execution, 11:57 UTC)
| Reviewer | Review file | Key findings | Verdict |
|---|---|---|---|
| Quinn | `tests/app.test.mjs`, `tests/TEST-PLAN.md` | 42 browser tests. Suite 153 pass, 5 fail: D1 step 5 meter below the fold at 1366×768; D2 checkerboard missing; D3 stepper label-in-name; D4 slider/number Tab order; D5 blocked Reset message | 5 defects to Leo |
| Iris | `docs/reviews/iris-on-build.md` | Colour math correct everywhere. Autumn sample's yellow tree contained the orange tree's colour (fix the generator palette; coverage becomes about 18.9%); tighter Fruit table range H 45–75 / S 100–255; checkerboard CSS bug; two wording nits | 3 major, to Leo and Wren |
| Wren | `docs/reviews/wren-on-build.md` | Flow followed; checkerboard bug major (removed pixels look like gray pixels); 8 minor | No blockers |
| Sable | `docs/reviews/sable-on-build.md` | Checkerboard bug; coverage headline too large; one glass top bar (orchestrator decided: one wrapper); 7 minor | No blockers |
| Felix | `docs/reviews/felix-on-build.md` | No stale paint under 6× CPU throttle; heap flat; 3 medium: no redraw after worker recovery, picture/threshold mismatch after a failed load, "null" in the error strip. Fixed 3 items in his own `client.js` | No blockers |
| Nora | `docs/reviews/nora-on-build.md` | Storage use correct; original Blob saved; Reset leaves no database; 5 low. Advised against `persist()` (orchestrator agreed) | No blockers |
| Dex | `docs/reviews/dex-deploy-check.md` | All 24 files 200 with correct types; no external requests; checksum matches; favicon 404; prefer Git deploy over drag-and-drop | Ready |

Follow-ups, all real subagent runs: Wren applied approved copy edits (`4c8a8ef`) and Iris's F6/F7 wording (`fab8630`); Felix updated `worker-protocol.md`; Theo fixed a stale header-check example.

### Entry 7: Defect fixing and re-test (real subagent execution)
| Agent | Task | Result |
|---|---|---|
| Leo | One consolidated list from all seven reviews (majors, Quinn D1–D5, minors) | All fixed in his files (`2fde7b0`): checkerboard, regenerated samples (Fruit table 64,833 px = 6.8% with H 45–75; Autumn garden 181,583 px = 18.9%), worker-recovery redraw, picture/threshold commit order, one glass top bar, label-in-name, blocked-reset message, favicon, `tools/sync-copy.mjs`. The step 5 meter could not fit above a 1366×768 fold within the spec (measured y=897) |
| Orchestrator decision | Meter fold | Use the spec's fallback: live result strip at all widths in step 5 (`docs/decisions.md`) |
| Leo | Implement the strip | Done (`8d1caee`): strip at y=337 on load, pinned at y=112 while scrolling |
| Quinn | Update tests for the approved changes; re-test | Label case, short stepper labels, new R1, robust M3, plus new tests for worker-crash recovery, Retry focus and forced colors. **Full suite 163 pass, 0 fail.** Recommendation: GO for local readiness |

Final check run by the main session after Quinn's handoff (same commands, no edits): `node tests/run-all.mjs` 163 pass, 0 fail; `validate_team.py` all checks passed; knowledge examples 23/23.

### Work done directly by the main session (not a specialist)
- Dispatching agents, forwarding handoffs, and the orchestrator decisions in `docs/decisions.md` (dialog focus, hue wrap rule, no `persist()`, one glass top bar, CSP deferred).
- Commits and pushes, including WIP commits labelled "not yet reviewed" while specialists were still writing (required by the repository's stop hook).
- `README.md` and this log (orchestrator-owned).
- Looking at Leo's screenshots to direct the reviews. No application code, spec, test or config was written by the main session.

### Phase gates
| Gate | Status |
|---|---|
| Design | Passed (specs revised after peer review) |
| Foundations | Passed (module tests green) |
| Build | Passed (five steps work end to end) |
| Test | Passed: 163 pass, 0 fail in Chromium. Firefox, Safari and screen-reader checks are manual and still open |
| Deploy-ready | Ready (Dex). The actual Netlify deploy and the live smoke test are the user's next step |

<!-- Next entries: one per real Agent invocation (agent, task, outcome), one per handoff forwarded, one per peer review (reviewer, artifact, findings, verdict), and a clear note for anything the main session did directly. -->
