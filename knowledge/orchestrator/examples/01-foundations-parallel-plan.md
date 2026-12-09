# Example 01: Foundations phase plan with parallel delegation

> **UNTESTED: process documentation.** This is a worked example of how the orchestrator plans one phase. It uses the delegation template from the `team-coordination` skill. It was not executed: the Foundations phase has not started, and the user approves each phase gate. The parallel launch rule (several Agent calls in one turn) comes from the Claude Code sub-agents docs (see `../docs/01-claude-code-delegation.md`).

## 1. Dependency check (what can run at the same time?)
| Task | Needs before it can start | Parallel group |
|---|---|---|
| A. Worker loader + protocol note | `docs/02`, the approved design | **Group 1** |
| B. Processing functions + fixtures | `docs/01` | **Group 1** |
| C. Storage module + API note | `docs/03` | **Group 1** |
| D. Vendor OpenCV + `netlify.toml` | `docs/04` | **Group 1** |
| E. Verification backlog → test plan | `docs/README.md` backlog | **Group 1** |
| F. Wire B into A (`processing.js` used by `cv-worker.js`) | A's protocol note **and** B's function signatures | Group 2 (after A, B) |
| G. Interface review by `frontend-engineer` | A, B and C notes | Group 2 (after A, B, C) |

There are no shared files between A–E (one owner per file), so all five go out **in the same turn**.

## 2. The five delegation messages (sent together)
```
Task: Write the classic worker that loads OpenCV.js once and the promise-based client, plus the protocol note.
Owner: webassembly-expert   Reviewers: frontend-engineer (protocol note)
Inputs: docs/02 §2.2–2.6; knowledge/webassembly-expert/; design flow (step 1 starts loading)
Interface/contract: you author it → docs/design/worker-protocol.md (ready, init-error, set-image, threshold-pixel, threshold-image, error; jobId on every request)
Done when: ready in Chromium; init-error on a bad path; queued job answered after ready; heap flat over 200 jobs
Do not: call cv.* on the main thread; use a module worker; add COOP/COEP
```
```
Task: Implement processing functions (convertPixel, thresholdPixel, thresholdImage) and the HSV fixture table.
Owner: opencv-js-expert   Reviewers: qa-test-engineer (fixtures)
Inputs: docs/01 §1.3–1.8; knowledge/opencv-js-expert/ (examples 01–03 already verified)
Interface/contract: you author it → function signatures and return shapes in site/js/worker/processing.js header
Done when: 12 reference colors exact (±1 for orange/pink); red wrap gives 2 ranges; every Mat deleted in finally
Do not: post messages (that is the worker's job); use imread/imshow
```
```
Task: Build the experiments storage module and its API note.
Owner: indexeddb-expert   Reviewers: frontend-engineer
Inputs: docs/03; knowledge/indexeddb-expert/ (examples 01–03)
Interface/contract: you author it → save/list/get/delete/resetAll signatures
Done when: Blob round trip; list newest first without images; blocked upgrade handled; reset works with the app open
Do not: auto-save; store the mask or the downscaled pixels
```
```
Task: Vendor opencv-4.13.0.js and write netlify.toml.
Owner: netlify-deployment-engineer   Reviewers: qa-test-engineer
Inputs: docs/04; knowledge/netlify-deployment-engineer/ (examples 01–03)
Done when: checksum script passes; toml lint passes; local header check passes
Do not: add a build command, redirects, functions or a CSP without a decision
```
```
Task: Turn the verification backlog into a test plan with owners.
Owner: qa-test-engineer   Reviewers: orchestrator
Inputs: docs/README.md → Verification backlog; knowledge/test-results.md (items already verified)
Done when: every ⚠️ has a test or a reason it can't be tested yet
Do not: write app code
```

## 3. After Group 1
- Read the five handoff reports and check each against its "done when" (see example 02).
- Send only A's protocol note and B's signatures to the task F owner (`webassembly-expert`). Don't forward the whole reports.
- Send the A/B/C notes to `frontend-engineer` for task G.
- Phase exit: modules pass their checks → **ask the user to approve the gate** before Build.
