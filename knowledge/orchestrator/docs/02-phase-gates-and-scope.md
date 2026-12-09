# Phase gates, exit criteria and the scope guard

Reference note for `orchestrator`. Everything here is project policy, from `CLAUDE.md` and the `team-coordination` skill. It condenses those sources plus the Step 7 evidence status; there are no external sources.

## Phase gates
| Phase | Parallel group | Exit criterion | Evidence available after Step 7 |
|---|---|---|---|
| Design | Wren ‖ Sable | `docs/design/` approved | Format examples: Sable ex. 03, Wren ex. 01–02 (untested docs); contrast checker (🔎) |
| Foundations | webassembly ‖ opencv ‖ indexeddb ‖ qa ‖ netlify | Modules pass unit and browser checks | Reference patterns pass in `knowledge/test-results.md` |
| Build | frontend (steps 1→5 in order) | All five steps work end to end | Pipeline, throttle and slider patterns (🔎) |
| Test | qa | Smoke green, heap flat, accessibility pass | Open items in `qa-test-engineer/docs/02-…` |
| Deploy | netlify, then qa live smoke | Headers verified, live smoke green | Header script ready; live run pending |

**Never start the next phase without the user's approval.** "Implementation has not started": Step 7 examples are reference material, not app code, and must not be copied into `site/` without the owning agent adapting them in its phase.

## Scope guard
Reject: a backend, login, AI inference, analytics or tracking, frameworks or a build step, more than one new control per step, automatic saving. Log a rejected idea as "Future idea" in `docs/decisions.md` (see `../examples/03-scope-guard-decisions.md`).

## Known open risks to carry into planning
- ⚠️ Firefox and Safari are untested (only Chromium in Step 7).
- ⚠️ Real-network load time for the 10.5 MiB file, and Netlify compression.
- ⚠️ `QuotaExceededError` path and screen-reader announcements need manual tests.
- 🔎 Corrections made in Step 7: no `Symbol.dispose` on `cv.Mat`; `claude plugin validate` does not check project agents; the glass tint is 85 %, not 72 %.
