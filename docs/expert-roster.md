# Proposed Expert Team Roster

**Project:** From Pixels to Vision: Seeing Color in Numbers (CAI 2840 final project)
**Phase:** Step 5, team proposal for review. **No agent definitions, skill files or application code exist yet.**
**Foundation:** the research in this folder ([README](README.md), [01](01-opencv-js.md)–[05](05-troubleshooting.md)).

## Architecture decision this team serves

| Layer | Decision | Research |
|---|---|---|
| Hosting | Static site on Netlify. No backend, no authentication, no external AI inference | [04](04-netlify-deployment.md) |
| Vision | OpenCV.js 4.13.0 (official single-file build) does the color conversion and HSV thresholding | [01](01-opencv-js.md) |
| Runtime | WebAssembly, loaded **once** in **one classic Web Worker**, so the UI never blocks | [02](02-webassembly-web-workers.md) |
| Storage | IndexedDB holds saved experiments, written only when the user clicks **Save** | [03](03-indexeddb.md) |
| Learning flow | One concept at a time: (1) BGR pixel, (2) BGR vs HSV, (3) H, S, V on their own, (4) thresholding a single pixel, (5) photo upload with mask, isolated colors and coverage | [README](README.md#learning-sequence-one-concept-at-a-time) |

## Team at a glance (10 agents)

| # | Agent ID | Persona | Type | One-line job |
|---|---|---|---|---|
| 1 | `orchestrator` | none | Required | Plans the work, assigns tasks to specialists, enforces scope, and integrates results into one coherent app. |
| 2 | `meta-agent` | none | Required | Designs and maintains the team itself: agent definitions, shared skills and the handoff conventions. |
| 3 | `opencv-js-expert` | none | Required | Owns every color-science and OpenCV.js decision, from BGR/HSV conversion to masks and coverage. |
| 4 | `webassembly-expert` | none | Required | Owns loading the OpenCV.js runtime once in a Web Worker, the message protocol, and Wasm memory safety. |
| 5 | `indexeddb-expert` | none | Required | Owns local storage of experiments: schema, versions, transactions, quotas, restore, delete and reset. |
| 6 | `ui-designer-apple-liquid-glass` | **Sable** | Required | Defines the visual language: Apple-inspired Liquid Glass surfaces, typography, color and motion. |
| 7 | `ux-designer-apple-hig` | **Wren** | Required | Designs the learning journey and interactions under Apple HIG principles, one concept per screen. |
| 8 | `frontend-engineer` | none | Additional | Builds the static HTML/CSS/JS app that turns the designs and specialist modules into a working site. |
| 9 | `qa-test-engineer` | none | Additional | Proves the app is correct, accessible, leak-free and robust in real browsers before every release. |
| 10 | `netlify-deployment-engineer` | none | Additional | Ships the static site to Netlify with correct MIME types, caching headers and post-deploy checks. |

---

## Role details

### 1. `orchestrator`
**Job:** Plans the work, assigns tasks to specialists, enforces scope, and integrates results into one coherent app.

**Responsibilities**
- Break the build into phases (design, build, test, deploy) with a clear "done" check for each.
- Assign each task to exactly one owning agent and name the reviewer when two specialties meet. For example, Wren and `opencv-js-expert` both sign off on step 4's threshold explanation.
- Guard the scope: browser-only, no backend, no authentication, no AI inference, and **one new control per learning step**.
- Keep a short decision log in `docs/`. Route open questions from the research's [verification backlog](README.md#verification-backlog) to the right owner.
- Merge work, resolve conflicts between specialists, and decide when a phase is complete.

**Required skills:** project planning and task breakdown; scope control; architecture literacy across all four layers; reading the research's evidence labels (verified vs assumption); integration review; Git workflow.

### 2. `meta-agent`
**Job:** Designs and maintains the team itself: agent definitions, shared skills and the handoff conventions.

**Responsibilities**
- Write and maintain the agent definition files and shared skill files, **after** this roster is approved.
- Keep each agent's responsibilities non-overlapping, and turn the shared skills listed below into reusable skill files instead of copying instructions between agents.
- Set the common rules every agent follows: cite the `docs/` research, label claims as verified or assumption, use the handoff format and the commit conventions.
- Check team performance after each phase, then refine, merge or retire agents that are not pulling their weight.

**Required skills:** agent and prompt design; skill-file authoring; prompt engineering; team-structure analysis; evidence-based documentation; Git workflow.

### 3. `opencv-js-expert`
**Job:** Owns every color-science and OpenCV.js decision, from BGR/HSV conversion to masks and coverage.

**Responsibilities**
- Define the pipeline: `matFromImageData` → `RGBA2RGB` → `RGB2HSV` → `inRange` → `bitwise_and` → `countNonZero` ([01 §1.6](01-opencv-js.md#16-reference-pipeline-for-step-5-design-sketch-not-implementation)).
- Get channel order right: browser pixels are RGBA, BGR is shown through an explicit `RGBA2BGR`, and `BGR2HSV` is never used on RGB data.
- Own the HSV ranges (H 0–179, S and V 0–255), how hue maps to degrees in the UI, the red wrap-around (two ranges plus `bitwise_or`), and grays having no meaningful hue.
- Supply the **reference color table** as test fixtures for QA, and check that every on-screen explanation of the math is accurate.
- Write the processing functions that run inside the worker, with `try…finally` cleanup of every `cv.Mat`.

**Required skills:** OpenCV.js API; color science (BGR/RGB/HSV); thresholding and binary masks; `cv.Mat` memory management; image downscaling and memory budgeting; JavaScript.

### 4. `webassembly-expert`
**Job:** Owns loading the OpenCV.js runtime once in a Web Worker, the message protocol, and Wasm memory safety.

**Responsibilities**
- Build the classic worker that loads `opencv-4.13.0.js` once with `importScripts`, signals readiness with `Module.onRuntimeInitialized`, and reports `init-error` ([02 §2.4](02-webassembly-web-workers.md#24-loading-opencvjs-once-in-a-worker)).
- Own the message protocol (`set-image`, `threshold-image`, `result`, `error`). Use transferables, latest-result-wins job IDs, and copy `mat.data` before posting.
- Protect the heap: track `cv.HEAPU8.length`, keep long-lived Mats to a minimum, and recover by terminating and recreating the worker.
- Build the main-thread worker client that the frontend calls: a promise-based API with no `cv.*` calls on the UI thread.

**Required skills:** WebAssembly and Emscripten runtime; Web Workers; structured clone and transferables; Wasm heap and `cv.Mat` memory management; async JavaScript; Chrome DevTools memory profiling.

### 5. `indexeddb-expert`
**Job:** Owns local storage of experiments: schema, versions, transactions, quotas, restore, delete and reset.

**Responsibilities**
- Build the `storage` module (main thread): the `pixels-to-vision` database, the `experiments` store and the `createdAt` index ([03 §3.2](03-indexeddb.md#32-proposed-schema-version-1)).
- Save only on an explicit **Save** click. A record holds the original image Blob, the thresholds, name, date and coverage.
- Handle versions safely with `onupgradeneeded` as a migration ladder, plus `onblocked`, `onversionchange → close()` and `VersionError`.
- Handle transactions correctly: build the record before opening the transaction, and report success on `oncomplete`.
- Restore (Blob → object URL → worker → thresholds), delete after confirmation, and **Reset all data** with `deleteDatabase`.
- Show quota and persistence messages (`QuotaExceededError`, `estimate()`, the "saved in this browser only" note).

**Required skills:** IndexedDB API; Blob and File handling; schema versioning and migrations; storage quotas and eviction; async JavaScript; Chrome DevTools Application panel.

### 6. `ui-designer-apple-liquid-glass` (persona: **Sable**)
**Job:** Defines the visual language: Apple-inspired Liquid Glass surfaces, typography, color and motion.

**Responsibilities**
- Create the design tokens: translucent "glass" layers, blur, depth, corner radii, spacing, SF-style type scale (using system font stacks), and light and dark modes.
- Design the visual components: pixel swatch, channel readouts, single-channel sliders, the range control, image panels (original, mask, isolated on a checkerboard) and the coverage meter.
- Keep visuals **neutral to the colors being studied**. Glass tint and backgrounds must not distort how students perceive a pixel's color, so swatches always sit on neutral, opaque surfaces.
- Meet contrast and reduced-motion needs (`prefers-reduced-transparency`, `prefers-reduced-motion`) together with Wren.
- Draw inspiration from Apple's design language without using Apple trademarks, logos or proprietary assets.

**Required skills:** visual design systems and tokens; Liquid Glass / glassmorphism in CSS (`backdrop-filter`); typography and color theory; motion design; accessibility (contrast, reduced transparency and motion); responsive layout.

### 7. `ux-designer-apple-hig` (persona: **Wren**)
**Job:** Designs the learning journey and interactions under Apple HIG principles, one concept per screen.

**Responsibilities**
- Design the five-step flow with **progressive disclosure**. Each step adds exactly one new control, and a step unlocks only after the previous one.
  1. **BGR pixel:** pick one color, see three numbers.
  2. **BGR vs HSV:** the same color shown two ways, side by side.
  3. **H, S, V on their own:** one slider at a time (H, then S, then V).
  4. **Single-pixel threshold:** the pixel stays fixed while the rule changes, and the student sees 255 or 0.
  5. **Photo:** upload, then the HSV range, then the original, mask, isolated colors and coverage %.
- Write the microcopy: short explanations, hints, and empty, loading ("Loading the vision engine…"), error and recovery states.
- Design the **Save / Restore / Delete / Reset** flows with clear confirmations and the "stored only in this browser" message.
- Run quick usability walkthroughs as a first-time student and hand findings to the frontend engineer.

**Required skills:** Apple Human Interface Guidelines; instructional and progressive-disclosure design; information architecture; UX writing; accessibility (keyboard, screen reader, focus order); usability testing.

### 8. `frontend-engineer` (additional)
**Job:** Builds the static HTML/CSS/JS app that turns the designs and specialist modules into a working site.

**Responsibilities**
- Build the app shell and the five step screens in **plain HTML, CSS and ES-module JavaScript**, with no framework and no build step unless one is justified later.
- Implement Sable's tokens and components, and Wren's flow, states and copy.
- Own the main-thread image path: file input, decoding, downscaling to the agreed maximum edge, getting RGBA pixels, and painting results with `putImageData`.
- Connect the UI to the worker client (`webassembly-expert`) and the storage module (`indexeddb-expert`) through their small APIs. Do not re-implement their internals.
- Throttle slider input to `requestAnimationFrame` and handle errors cleanly.

**Required skills:** semantic HTML; modern CSS (custom properties, `backdrop-filter`, responsive layout); vanilla JavaScript ES modules; Canvas 2D and `ImageData`; async JavaScript; accessibility implementation; Git workflow.

### 9. `qa-test-engineer` (additional)
**Job:** Proves the app is correct, accessible, leak-free and robust in real browsers before every release.

**Responsibilities**
- Run the research [verification backlog](README.md#verification-backlog) first, turning research assumptions into verified facts or flagged issues.
- Write automated browser tests (Playwright, headless Chromium):
  - the reference HSV table;
  - mask and coverage on known images;
  - red wrap-around;
  - the save, reload, restore, delete and reset cycle.
- Run a memory soak test: move sliders for 30 seconds while the heap size stays flat ([05 §5.3](05-troubleshooting.md#53-memory-leaks-wasm-heap)).
- Do accessibility checks (keyboard-only, screen reader labels, contrast) and a manual pass in Chrome, Firefox and Safari.
- Own the [pre-release smoke test](05-troubleshooting.md#57-pre-release-smoke-test-proposed) and confirm it against the live deploy.

**Required skills:** browser test automation (Playwright); test design with fixtures; Chrome DevTools (memory, Application, Network); accessibility auditing; cross-browser testing; clear bug reporting.

### 10. `netlify-deployment-engineer` (additional)
**Job:** Ships the static site to Netlify with correct MIME types, caching headers and post-deploy checks.

**Responsibilities**
- Write `netlify.toml`: a `publish` directory, **no build command**, `immutable` caching for `/vendor/opencv-4.13.0.js`, and revalidation for app files ([04 §4.2](04-netlify-deployment.md#42-netlifytoml-proposed-not-yet-committed)).
- Vendor the official `opencv.js` 4.13.0 and check its SHA-256 against the research.
- Set up Git continuous deployment from `main` and Deploy Previews for review.
- After each deploy, verify `content-type`, `content-encoding`, `cache-control` and status for `opencv-4.13.0.js` and `cv-worker.js`, then hand the live URL to QA.
- Keep the deploy static: no functions, no redirects, no password protection, no COOP/COEP headers.

**Required skills:** Netlify configuration (`netlify.toml`, headers, Git CD); HTTP caching and MIME types; static hosting; Chrome DevTools Network panel; Git workflow.

---

## Shared skills matrix

This shows which agents share each skill. The `meta-agent` turns skills shared by two or more agents into reusable skill files. **Bold** marks the owner, the agent accountable for that skill's standards.

| Skill | Agents that share it |
|---|---|
| OpenCV.js API and color science (BGR/RGB/HSV, thresholds, masks) | **opencv-js-expert**, qa-test-engineer, ux-designer-apple-hig (to explain it correctly) |
| `cv.Mat` and Wasm memory management | **webassembly-expert**, opencv-js-expert, qa-test-engineer |
| Web Workers and message passing (transferables) | **webassembly-expert**, frontend-engineer, opencv-js-expert |
| WebAssembly / Emscripten runtime and initialization | **webassembly-expert**, netlify-deployment-engineer (serving the file), qa-test-engineer |
| IndexedDB, Blobs, versions and quotas | **indexeddb-expert**, frontend-engineer, qa-test-engineer |
| Canvas 2D, `ImageData` and image downscaling | **frontend-engineer**, opencv-js-expert, webassembly-expert |
| Vanilla JavaScript (ES modules, async) | **frontend-engineer**, opencv-js-expert, webassembly-expert, indexeddb-expert, qa-test-engineer |
| Apple HIG and interaction design | **ux-designer-apple-hig**, ui-designer-apple-liquid-glass, frontend-engineer |
| Liquid Glass visual design (CSS `backdrop-filter`, tokens) | **ui-designer-apple-liquid-glass**, frontend-engineer |
| One-concept-at-a-time instructional design | **ux-designer-apple-hig**, orchestrator (scope guard), opencv-js-expert (accuracy) |
| Accessibility (contrast, keyboard, screen reader, reduced motion) | **ux-designer-apple-hig**, ui-designer-apple-liquid-glass, frontend-engineer, qa-test-engineer |
| Browser test automation (Playwright) | **qa-test-engineer**, frontend-engineer |
| Chrome DevTools debugging (Memory, Application, Network) | **qa-test-engineer**, webassembly-expert, indexeddb-expert, netlify-deployment-engineer |
| Netlify config, HTTP caching and MIME types | **netlify-deployment-engineer**, qa-test-engineer |
| Evidence-based documentation (verified vs assumption, citing `docs/`) | **meta-agent**, orchestrator, all specialists |
| Agent and skill-file design | **meta-agent**, orchestrator |
| Git workflow and commit conventions | **orchestrator**, meta-agent, frontend-engineer, netlify-deployment-engineer |

## Ownership boundaries (to avoid overlap)

| Area | Owner | Consulted |
|---|---|---|
| Learning flow, copy and interaction states | Wren (`ux-designer-apple-hig`) | opencv-js-expert, Sable |
| Visual tokens and components | Sable (`ui-designer-apple-liquid-glass`) | Wren, frontend-engineer |
| Processing functions inside the worker | opencv-js-expert | webassembly-expert |
| Worker file, loader, protocol and worker client | webassembly-expert | opencv-js-expert, frontend-engineer |
| `storage` module | indexeddb-expert | frontend-engineer |
| App shell, screens, main-thread image path | frontend-engineer | Wren, Sable |
| Tests and release sign-off | qa-test-engineer | all |
| `netlify.toml`, vendored OpenCV, deploys | netlify-deployment-engineer | qa-test-engineer |
| Plan, scope and integration | orchestrator | all |
| Agent and skill definitions | meta-agent | orchestrator |

## How the team works (lightweight flow)

1. **Design:** Wren designs the five-step flow and states. Sable builds the visual system. `opencv-js-expert` reviews the explanations for accuracy.
2. **Foundations, in parallel:**
   - `webassembly-expert` builds the worker and loader;
   - `opencv-js-expert` writes the processing functions;
   - `indexeddb-expert` builds the storage module;
   - `qa-test-engineer` turns the verification backlog into tests.
3. **Build:** `frontend-engineer` builds the screens step by step, 1 through 5, wiring in the modules.
4. **Test:** `qa-test-engineer` runs the automated, memory, accessibility and cross-browser checks. Defects go back to their owner.
5. **Deploy:** `netlify-deployment-engineer` deploys and verifies headers. QA runs the smoke test on the live URL.
6. **Throughout:** the `orchestrator` sequences work and guards scope, and the `meta-agent` keeps the agent and skill files aligned with this roster.

## Roles considered and **not** recommended

| Role | Why not |
|---|---|
| Backend / API engineer | No backend by design |
| Authentication / security engineer | No login and no user data leaves the device. The few security concerns (same-origin worker, optional CSP) are covered by the webassembly and Netlify roles |
| ML / AI engineer | No AI inference. Thresholding is classical CV owned by `opencv-js-expert` |
| Separate instructional designer | The one-concept-at-a-time journey is Wren's core responsibility, with `opencv-js-expert` checking accuracy. A third role would duplicate both |
| Separate accessibility specialist | Shared across Wren, Sable, frontend and QA, with clear owners in the skills matrix |
| Performance engineer | The performance risks (worker, downscaling, heap) are owned by webassembly-expert and opencv-js-expert and verified by QA |
| DevOps / CI engineer | A static site with no build step and Netlify Git deploys does not need one. The deployment engineer covers it |
| Technical writer | Specialists document their own areas under the meta-agent's evidence rules. The orchestrator keeps the decision log |

## Next step (after review)

Once this roster is approved, the `meta-agent` creates the agent definition files and the shared skill files. No implementation starts before that.

---

## Step 6 implementation (agents and skills created)

**Status:** the user approved the roster. Its ten agents are now project subagents in `.claude/agents/`, and the shared skills are project skills in `.claude/skills/<name>/SKILL.md`. Each agent preloads its skills through the `skills:` frontmatter field. Run `python3 .claude/skills/agent-skill-authoring/scripts/validate_team.py` to check the wiring.

| Skills-matrix row (above) | Skill file |
|---|---|
| OpenCV.js API and color science | `opencv-color-thresholding` |
| `cv.Mat` and Wasm memory management | `wasm-memory-management` |
| Web Workers and message passing | `worker-messaging` |
| WebAssembly / Emscripten runtime and initialization | `opencv-runtime-loading` |
| IndexedDB, Blobs, versions and quotas | `indexeddb-experiments` |
| Canvas 2D, `ImageData`, downscaling | `canvas-image-pipeline` |
| Vanilla JavaScript | `vanilla-js-modules` |
| Apple HIG and interaction design | `apple-hig-interaction` |
| Liquid Glass visual design | `liquid-glass-visual-system` |
| One-concept-at-a-time instructional design | `one-concept-learning-flow` |
| Accessibility | `web-accessibility` |
| Browser test automation (Playwright) | `browser-testing-playwright` |
| Chrome DevTools debugging | `devtools-debugging` |
| Netlify config, caching, MIME | `netlify-static-deploy` |
| Evidence-based documentation | `evidence-based-docs` (also defines the handoff report) |
| Agent and skill-file design | `agent-skill-authoring` |
| Git workflow | `git-workflow` |
| *(added in Step 6)* Planning, parallel delegation, handoffs | `team-coordination`: orchestrator and meta-agent. It turns the roster's "How the team works" section into concrete rules |

Done in Step 7: per-agent knowledge folders in `knowledge/<agent>/` (docs + examples) and a "Before you answer" section in every agent; see `knowledge/README.md`. Done in Step 8: a `model:` (opus / sonnet / haiku), a first name and a personality for every agent; Sable and Wren keep their personas. See `docs/agent-brains.md`. `effort` is not set.
