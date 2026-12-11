# From Pixels to Vision: Seeing Color in Numbers

An interactive, browser-only lesson for CAI 2840 Computer Vision. It teaches how computers represent color, and how they select pixels with a color rule (thresholding). It uses OpenCV.js 4.13.0, the same OpenCV library students meet in Python, compiled to WebAssembly.

Everything runs in your browser. There is no backend, no login, no analytics, no AI service, and pictures are never uploaded.

## The five stages (Version 3, branch `refinement-v3`)

V3 refines V1 (production, `785ce62`, also kept on `baseline-v1`). It keeps V1's simple, immediate experiments and engine, and reduces the effort needed to understand each idea. The specification and wireframes are in `docs/v3/`. V2 (`education-v2`) is kept as a reference.

Each stage adds one idea and is reachable at any time: the five stage buttons, Back and Next are never locked. Instructions are one short TRY IT next to the controls. Further explanations are optional questions that open in place.

| Stage | Idea | What you do |
|---|---|---|
| 1 BGR | One pixel, three numbers. OpenCV conventionally orders color as **B, G, R**; browser canvas pixels are **R, G, B, A** (A = opacity) | Move the Blue, Green and Red sliders and watch one enlarged pixel |
| 2 Compare | The same color in **BGR** and in **HSV** (Hue: color family, Saturation: vivid or muted, Value: brightness) | Move the BGR sliders or press Pure red and Pink; see which HSV number changes |
| 3 HSV | Build a color with Hue (0–179), Saturation and Value | Change one slider at a time from H 60, S 255, V 192; see gray at zero Saturation and black at zero Value |
| 4 Mask | Decide whether one green pixel counts as green: the mask is **white (255)** for a match and **black (0)** for no match | Move the minimum hue from 45 to 65 and back; optional Saturation and Value limits |
| 5 Picture | Apply the same rule to every pixel of a picture | Fruit table loads automatically. See the original, the mask and the isolated colors side by side, and the share of processed pixels that match (not a confidence score). Upload a JPG or PNG, save, restore, delete or reset experiments |

Two extra pages: **How It Works** (Story A: how color selection works; Story B: how Netlify, the page, the Web Worker, OpenCV.js with WebAssembly and IndexedDB work together, with no photo uploaded) and **Resources** (unchanged content).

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
