# From Pixels to Vision: Seeing Color in Numbers

An interactive, browser-only lesson for CAI 2840 Computer Vision. It teaches how computers represent color, and how they select pixels with a color rule (thresholding). It uses OpenCV.js 4.13.0, the same OpenCV library students meet in Python, compiled to WebAssembly.

Everything runs in your browser. There is no backend, no login, no analytics, no AI service, and pictures are never uploaded.

## The five steps

**Version 2 (branch `education-v2`)** turns each step into guided experiments: Set up → Predict → Experiment → Observe → Understand. Each experiment states its starting values, which controls stay fixed and the one thing to change. A prediction question comes before the experiment, with supportive feedback and retry, and a Discovery block follows. "Reset this experiment" restores the starting values; it is separate from "Reset app data". Free exploration is one click away on every step. Version 1 is production (tag `v1.0`, commit `785ce62`). The differences are in `docs/educational-review-v2.md` §3.

A short illustrated introduction explains RGB, BGR, RGBA and HSV: same color, different numerical descriptions, different purposes.

| Step | Idea | Guided experiments |
|---|---|---|
| 1. One pixel | A color is three numbers. OpenCV in Python stores them as **B, G, R**; the browser stores **R, G, B, A** | Pure blue, green and red; predict a color from its BGR numbers; RGB vs BGR is only order |
| 2. Two encodings | The same color can be written in **BGR** or in **HSV** | Red, pink, dark red, muted dark red: several BGR numbers change while hue stays 0; a lighting caveat |
| 3. H, S, V | Hue, saturation and value, one at a time (OpenCV 8-bit: H 0–179, S and V 0–255) | Five experiments: change only H; S to 0 gives white; V to 0 gives black; S to 0 at V 128 gives gray; does hue matter at S 0? |
| 4. The rule | Can you teach a computer to recognize an orange pixel? A fixed pixel, your min/max rule, and a result of **255** (selected) or **0**; every condition must pass | Hue 0–30 passes; min hue 20 fails; back to 0 passes; max V 200 fails |
| 5. A picture | The same rule on every pixel: original, binary mask, isolated colors and coverage (the share of processed pixels that satisfy the rule, not a confidence score) | On the Fruit table sample: a hue range, then change only hue, only min S, only min V. Then upload, save, restore, delete or reset freely |

Two extra pages: **How It Works** (Story A: how a computer finds a color; Story B: how Netlify, the page, the Web Worker, OpenCV.js with WebAssembly and IndexedDB cooperate, with no photo uploaded) and **Resources** (unchanged).

## Run it locally

You need Node.js 18 or newer. There are no dependencies to install and no build step.

```bash
node tests/serve.mjs 4173
```

Then open <http://127.0.0.1:4173>. This local server applies the same headers as `netlify.toml`. Opening `site/index.html` as a file does not work, because browsers block Web Workers and ES modules on `file://`.

## How it is built

- **Static site** in `site/`: plain HTML, CSS and ES modules, no framework.
- **OpenCV.js 4.13.0**, the official single-file build with the WebAssembly embedded, is vendored at `site/vendor/opencv-4.13.0.js`. Its checksum is recorded in `docs/deployment.md`.
- OpenCV loads **once**, inside **one classic Web Worker** (`site/js/worker/cv-worker.js`), so sliders stay responsive. The page never calls OpenCV directly. Every `cv.Mat` is deleted in `try/finally`.
- Color handling: browser pixels are RGBA. BGR is shown via `RGBA2BGR`; HSV comes from `RGBA2RGB` then `RGB2HSV`. Bounds are inclusive. When min hue is above max hue the rule wraps around red.
- **IndexedDB** (`site/js/storage/experiments.js`) saves an experiment only when you click Save. A record holds the original picture, the H, S, V rule, a name, the date and the coverage. The browser may still remove saved data, for example when space runs low.
- Large pictures are downscaled to a 1600 px long edge for processing; the original file is what gets saved.

| Folder | Contents |
|---|---|
| `site/` | The published site (`index.html`, `how-it-works.html`, `resources.html`, `css/`, `js/`, `samples/`, `vendor/`) |
| `tools/` | `generate-samples.mjs` (the two sample scenes) and `sync-copy.mjs` (builds `site/js/steps/copy.js` from `docs/design/copy.md`) |
| `tests/` | Local server, module tests, browser app tests, test plan and report |
| `docs/` | Research (`01`–`05`), design specs (`design/`), peer reviews (`reviews/`), decisions, handoff log and deployment guide |

## Sample pictures

`site/samples/fruit-table.png` and `site/samples/autumn-garden.png` are original, generated scenes (not camera photos), released under CC0-1.0. Rebuild them with `node tools/generate-samples.mjs`. See `site/samples/README.md`.

## Tests

```bash
node tests/run-all.mjs
```

This runs every test file and writes `tests/report.md`. The browser tests use the Playwright and Chromium that are already installed in the development container. Always run the full suite: a filtered run overwrites the report. The test plan and coverage are in `tests/TEST-PLAN.md`.

## Deploy to Netlify

The site is a static folder with no build step. The full guide, with a post-deploy checklist, is [`docs/deployment.md`](docs/deployment.md). In short:

1. Push `main` to GitHub.
2. In Netlify, choose **Add new project → Import an existing project → GitHub**, and pick `olgasherman/from-pixels-to-vision`.
3. Use these settings:

   | Setting | Value |
   |---|---|
   | Branch | `main` |
   | Base directory | (empty) |
   | Build command | (empty) |
   | Publish directory | `site` |

4. Deploy, then run the `curl` checks in `docs/deployment.md` §5.

`netlify.toml` sets the publish folder, long-lived caching for the versioned OpenCV file, revalidation for HTML, CSS and JS, correct JavaScript types and security headers. Prefer the Git route: a drag-and-drop deploy of `site/` would most likely not apply the headers in `netlify.toml`.

## Licenses and credits

- OpenCV.js: Apache License 2.0, © OpenCV team. Unmodified official build.
- Sample scenes: CC0-1.0, generated for this project.
- Research behind the design is in [`docs/`](docs/README.md), with sources and evidence labels.

## The team

The app was planned and built by a team of Claude Code subagents defined in `.claude/agents/`, coordinated by the orchestrator. Who did what, every handoff and every peer review are recorded in [`docs/handoff-log.md`](docs/handoff-log.md). Decisions are in [`docs/decisions.md`](docs/decisions.md).
