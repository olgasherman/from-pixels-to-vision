# CLAUDE.md: From Pixels to Vision

**Seeing Color in Numbers.** This is the CAI 2840 Computer Vision final project: an interactive, browser-only lesson that teaches how computers represent color and select pixels by thresholding.

## Fixed architecture (do not change without a recorded decision)
- **Static site on Netlify.** No backend, no authentication, no external AI inference, no analytics.
- **OpenCV.js 4.13.0** (official single-file build with embedded WebAssembly) does the color conversion and HSV thresholding.
- It runs **once** inside **one classic Web Worker**, so the UI never blocks.
- **IndexedDB** stores experiments **only when the user clicks Save**. A record holds the original image Blob, the HSV thresholds, a name, the date and the coverage. Experiments can be restored, deleted or all reset.
- Plain HTML, CSS and ES modules, with no framework or build step.

## Learning sequence (one concept at a time)
1. **BGR pixel**: one color, three numbers.
2. **BGR vs HSV**: the same color, two encodings.
3. **H, S, V on their own**: one slider at a time.
4. **Single-pixel threshold**: a fixed pixel, a changing rule, a result of 255 or 0.
5. **Photo**: upload a photo, set an HSV range, and see the original, mask, isolated colors and % selected, with Save.

Each step adds **exactly one** new idea and control. Later controls stay hidden until their step.

## Where knowledge lives
| What | Where |
|---|---|
| Research (verified facts vs assumptions) | `docs/README.md`, `docs/01`–`05` |
| Approved team roster | `docs/expert-roster.md` |
| Agent models and personalities | `docs/agent-brains.md` |
| Agents (project subagents) | `.claude/agents/*.md` |
| Shared skills (preloaded via `skills:`) | `.claude/skills/<name>/SKILL.md` |
| Per-agent reference notes and worked examples (read first, see each agent's "Before you answer") | `knowledge/<agent>/docs/`, `knowledge/<agent>/examples/`; index `knowledge/README.md`; results `knowledge/test-results.md` |
| Design specs (created in the Design phase) | `docs/design/` |
| Decision log (created by the orchestrator) | `docs/decisions.md` |

## The team
| Agent | Name | Model | One-line job | Owns |
|---|---|---|---|---|
| `orchestrator` | Maya | `opus` | Plans, delegates, runs independent experts in parallel, manages handoffs, guards scope, integrates | Phase plan, `docs/decisions.md` |
| `meta-agent` | Theo | `sonnet` | Designs and maintains the agents, skills and conventions | `.claude/agents/`, `.claude/skills/`, `knowledge/` structure |
| `opencv-js-expert` | Iris | `opus` | Color science and OpenCV.js: conversion, thresholds, masks, coverage | `site/js/worker/processing.js`, color fixtures |
| `webassembly-expert` | Felix | `opus` | Loads OpenCV once in a worker; message protocol; Wasm memory | `site/js/worker/cv-worker.js`, `site/js/vision/client.js` |
| `indexeddb-expert` | Nora | `sonnet` | Saved experiments: schema, versions, restore, delete, reset | `site/js/storage/experiments.js` |
| `ui-designer-apple-liquid-glass` | Sable | `sonnet` | Liquid Glass visual language and component visuals | `docs/design/visual-system.md` |
| `ux-designer-apple-hig` | Wren | `sonnet` | Learning journey, interactions, states, microcopy | `docs/design/ux-flow.md`, `docs/design/copy.md` |
| `frontend-engineer` | Leo | `sonnet` | Builds the static app and wires the modules together | `site/index.html`, `site/css/`, `site/js/app.js`, `site/js/steps/`, `site/js/image/` |
| `qa-test-engineer` | Quinn | `sonnet` | Verifies correctness, accessibility, memory and deploys | `tests/`, test reports, release sign-off |
| `netlify-deployment-engineer` | Dex | `haiku` | Static deploy, headers, vendored OpenCV, live checks | `netlify.toml`, `site/vendor/` |

Full responsibilities, skills and the shared-skill matrix are in `docs/expert-roster.md`. Why each model, and each personality, are in `docs/agent-brains.md`; `validate_team.py` checks that it matches the definitions.

## Coordination rules
1. **The orchestrator leads.** For any multi-step or multi-specialist task, work through the `orchestrator` (for example `claude --agent orchestrator`, or ask Claude to "use the orchestrator subagent"). Only the orchestrator delegates; specialists do not spawn agents.
2. **Independent experts run in parallel.** The orchestrator launches all tasks that don't depend on each other in the **same turn**. Typical parallel groups:
   - **Design:** Wren ‖ Sable.
   - **Foundations:** `webassembly-expert` ‖ `opencv-js-expert` ‖ `indexeddb-expert` ‖ `qa-test-engineer` (verification backlog) ‖ `netlify-deployment-engineer` (vendor + config).
   - **Defect fixing:** each owner fixes their own defects in parallel.
3. **Dependent work is chained with handoffs.** Every agent ends with the **handoff report** (format in the `evidence-based-docs` skill). The orchestrator checks it against the task's "done when" criteria and forwards only the relevant parts to the next agent.
4. **Contracts before code.** Where two specialties meet, the owner writes a short interface note before others build on it:
   - worker protocol: `webassembly-expert`;
   - processing functions: `opencv-js-expert`;
   - storage API: `indexeddb-expert`;
   - design tokens: Sable;
   - flow and copy: Wren.
5. **One owner per file.** Change only files your role owns (see the table). Request other changes from their owner through the orchestrator.
6. **Evidence first.** Cite `docs/` sections and label claims ✅ verified (docs), 🔎 verified (source/run), 🧮 derived, or ⚠️ assumption. Every ⚠️ goes to `qa-test-engineer` for verification.
7. **The user approves each phase gate**: Design → Foundations → Build → Test → Deploy. Phase details and exit criteria are in the `team-coordination` skill.
8. **Scope guard.** Reject a backend, login, AI, tracking, frameworks, or more than one new control per step. Log future ideas instead of building them.

## Engineering ground rules (summary; details in the skills)
- Browser pixels are **RGBA**. Show BGR via `RGBA2BGR`. Get HSV via `RGBA2RGB` → `RGB2HSV`. Never apply `BGR2HSV` to RGB data.
- 8-bit HSV: **H 0–179**, S and V 0–255. Red wraps around and needs two ranges.
- `delete()` every `cv.Mat` inside `try/finally`. Copy `mat.data` before posting it. Downscale large uploads.
- Never call `cv.*` on the main thread. Never use `cv.imread`/`cv.imshow` in the worker.
- IndexedDB: build the record before opening the transaction. Handle `onblocked` and `onversionchange`.
- Git: small commits, push to `main` only when asked, no secrets or personal photos (see the `git-workflow` skill).

## Project status
- ✅ Step 4: research (`docs/01`–`05`)
- ✅ Step 5: team roster approved (`docs/expert-roster.md`)
- ✅ Step 6: agents and shared skills created (`.claude/`)
- ✅ Step 7: per-agent knowledge folders (`knowledge/`): reference notes and worked examples for all ten agents; runnable examples tested in headless Chromium/Node (`knowledge/test-results.md`)
- ✅ Step 8: models and personalities: `opus` for Maya (orchestrator), Iris (OpenCV.js) and Felix (WebAssembly); `sonnet` for Theo, Nora, Sable, Wren, Leo and Quinn; `haiku` for Dex (Netlify). See `docs/agent-brains.md`
- ✅ Build: the five-step lab, How It Works and Resources are built in `site/`, peer-reviewed by every specialist and tested in Chromium (`tests/`, 163 pass). Record: `docs/handoff-log.md`; decisions: `docs/decisions.md`
- ⏳ Deploy: `netlify.toml` and `docs/deployment.md` are ready. The Netlify deploy and the live smoke test are the next step, on the user's go-ahead
