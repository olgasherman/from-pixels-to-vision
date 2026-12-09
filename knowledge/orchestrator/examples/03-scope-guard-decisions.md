# Example 03: scope-guard decisions, as entries for `docs/decisions.md`

> **UNTESTED: process documentation.** These are example entries in the format the `team-coordination` skill prescribes (date, decision, owner, evidence). The requests are hypothetical. `docs/decisions.md` does not exist yet; the orchestrator creates it in the Design phase.

| Date | Request | Decision | Owner | Evidence / reason |
|---|---|---|---|---|
| 2026-12-10 | "Add an AI button that names the color" | **Rejected.** Logged as a future idea | orchestrator | CLAUDE.md fixed architecture: no external AI inference. It would also add a network call and a privacy question |
| 2026-12-10 | "Let students log in to sync saved experiments" | **Rejected** | orchestrator | No backend, no authentication (CLAUDE.md). IndexedDB is per-browser by design; Wren's copy tells students where saves live |
| 2026-12-11 | "Add a Gaussian blur slider before thresholding in step 5" | **Rejected for the MVP.** Logged as a future idea | orchestrator, with Wren | Step 5 would gain a second new control and a second concept (`one-concept-learning-flow` rule 7). Blurring also changes the coverage math students are learning to read |
| 2026-12-11 | "Use React for the slider components" | **Rejected** | orchestrator | Plain HTML/CSS/ES modules, no framework or build step (CLAUDE.md). Native `input[type=range]` already meets the accessibility needs (`frontend-engineer` example 03) |
| 2026-12-12 | "Raise the glass tint from 0.72 to 0.85" | **Accepted** | Sable | 🔎 `ui-designer-apple-liquid-glass/examples/02-contrast-check.py`: secondary text at 0.72 measured 3.80:1 (dark 3.02:1), below WCAG 4.5:1; at 0.85, 5.34:1 and 4.83:1. Visual change only; no scope impact |
| 2026-12-12 | "Show the red wrap-around as a second H range in step 5" | **Accepted as an optional tip**, not a required control | Wren, reviewed by opencv-js-expert | 🔎 `opencv-js-expert` example 02: one range selects 40%, two ranges 50% on the fixture. A real effect, but `one-concept-learning-flow` rule 5 keeps it optional |

## How to decide (checklist used above)
1. Does it break the **fixed architecture** (backend, login, AI, tracking, framework, build step)? → reject.
2. Does it add **more than one new control or concept** to a step? → reject, or make it an optional tip.
3. Is it a fix backed by **evidence** that changes no scope? → accept, and record the evidence.
4. Otherwise, log it under "Future ideas" and don't build it.
