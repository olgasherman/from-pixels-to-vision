# From Pixels to Vision: Research Index

**Course:** CAI 2840, Computer Vision final project
**Project:** From Pixels to Vision: Seeing Color in Numbers
**Phase:** Research only. No application code and no agents yet.
**Research date:** 2026-12-08

This folder is the research base for the project. The specialist AI agent team will use it later. Each topic has its own file. Every claim is labelled so the team can tell what is confirmed and what still has to be tested.

## The application in one paragraph

This is a static, browser-only teaching app. It shows students how a computer stores color as numbers and how thresholding selects pixels. All image processing runs on the user's device with **OpenCV.js** (compiled to **WebAssembly**) inside a **Web Worker**, so the page stays responsive. Students can save experiments to **IndexedDB** when they choose to. A saved experiment holds the original image, the HSV thresholds, a name, the date and the coverage. Saved experiments can be restored or deleted. The site is deployed to **Netlify** as static files. It has no backend, no login and no external AI inference.

## Learning sequence (one concept at a time)

| Step | Concept | What the student controls | What the student sees |
|---|---|---|---|
| 1 | BGR pixel representation | One pixel / one color | The three channel numbers (B, G, R) |
| 2 | BGR vs HSV | The same color | The same color written as BGR and as HSV |
| 3 | H, S, V on their own | One slider at a time (H, then S, then V) | How each channel changes the color |
| 4 | Thresholding | The rule (lower/upper bounds); the pixel stays fixed | Whether the pixel is in the mask (255) or not (0) |
| 5 | Full photo | Upload a photo, then adjust the HSV range | Original, binary mask, isolated colors and selected-pixel % |

Design constraint: each step adds **one** new control. Steps 1–4 use synthetic pixels or swatches. Step 5 is the first one that uses a real photo.

## Research files

| # | File | Topic |
|---|---|---|
| 1 | [01-opencv-js.md](01-opencv-js.md) | OpenCV.js: initialization, channel order, HSV ranges, `cvtColor`, `inRange`, masks, `bitwise_and`, `countNonZero` |
| 2 | [02-webassembly-web-workers.md](02-webassembly-web-workers.md) | WebAssembly and Web Workers: loading OpenCV.js once, messaging, transferables, `cv.Mat` cleanup, heap limits |
| 3 | [03-indexeddb.md](03-indexeddb.md) | IndexedDB: Blob storage, schema and versions, transactions, quotas, restore, delete, reset |
| 4 | [04-netlify-deployment.md](04-netlify-deployment.md) | Netlify: static hosting of OpenCV.js and WebAssembly, file size, MIME types, caching headers |
| 5 | [05-troubleshooting.md](05-troubleshooting.md) | Troubleshooting: worker failures, init problems, memory leaks, blocked upgrades, recovery with Chrome DevTools |
| — | [expert-roster.md](expert-roster.md) | Proposed specialist agent team (Step 5, for review) |

## Evidence labels used in every file

| Label | Meaning |
|---|---|
| ✅ **Verified (docs)** | Stated in official documentation. A link and, where useful, a short quote are given. |
| 🔎 **Verified (source)** | Confirmed by reading the official OpenCV 4.13.0 release file (`opencv.js`) or the OpenCV source at tag `4.13.0`. It was read only and **not executed**. |
| 🧮 **Derived** | Worked out by hand from a documented formula, for example the HSV values of a pure color. It follows from the docs but has not been run. |
| ⚠️ **Assumption** | Not confirmed by an authoritative source in this research. It must be tested in a real browser before the team relies on it. |

## How this research was done, and its limits

Read this before relying on the findings.

1. **The documentation websites could not be opened from the research environment.** Its network policy blocked `docs.opencv.org`, `developer.mozilla.org`, `webassembly.org`, `developer.chrome.com`, `docs.netlify.com` and `cvfinal-doc-scanner.netlify.app`. To work around this:
   - **OpenCV.js** tutorials were read from their Markdown source in the official repository at tag `4.13.0`: <https://github.com/opencv/opencv/tree/4.13.0/doc/js_tutorials>. These are the files the 4.13.0 website is generated from.
   - The **official `opencv.js` 4.13.0 build** came from the release archive `opencv-4.13.0-docs.zip`: <https://github.com/opencv/opencv/releases/tag/4.13.0>. It was inspected as text and **not run**.
   - **MDN** pages were read from MDN's source repository: <https://github.com/mdn/content>.
   - The **Chrome DevTools** IndexedDB page was read from the `GoogleChrome/developer.chrome.com` source repository. That repository is archived, so the live page may describe newer UI.
   - **webassembly.org** was read from its source repository: <https://github.com/WebAssembly/website>.
   - **Netlify** facts came from Netlify's official agent documentation service (the Netlify MCP "coding context" for config, caching and deploy). It summarises docs.netlify.com and links to the pages.
   - Citations point to the **public documentation URLs** so readers can open them.
2. **The professor's final project guide (<https://cvfinal-doc-scanner.netlify.app/guide/>) could not be read**, for the same network reason. This folder follows the structure in the assignment brief: a `docs/` folder, one Markdown file per topic, a README index, source links, and verified findings kept separate from assumptions. **Action for the team:** compare this folder against the guide and adjust headings or file names if the guide asks for a specific format.
3. **No code was run.** Running the downloaded `opencv.js` in Node was not permitted in the research environment. Every runtime claim (HSV numbers, timings, memory behaviour) is therefore Derived or an Assumption, and the [test checklist](#verification-backlog) below lists what to test first.

## Key decisions this research supports

These are recommendations for the build phase, not implemented code.

- Ship **one self-hosted copy** of the official `opencv.js` 4.13.0 (10,964,323 bytes, a single file with the `.wasm` embedded as base64). See [04](04-netlify-deployment.md).
- Load it **once**, inside **one dedicated classic Web Worker**, with `importScripts`. Signal readiness with `Module.onRuntimeInitialized`. See [01](01-opencv-js.md) and [02](02-webassembly-web-workers.md).
- In a worker, do not use `cv.imread`/`cv.imshow`, because they need the DOM. Send RGBA pixels (an `ArrayBuffer` transferred, or an `ImageBitmap`) and build the Mat with `cv.matFromImageData`.
- Browser pixels are **RGBA**, not BGR. Teach BGR by converting explicitly (`COLOR_RGBA2BGR`). For thresholding, use `COLOR_RGBA2RGB` → `COLOR_RGB2HSV`. Never apply `BGR2HSV` to RGB data.
- OpenCV 8-bit HSV ranges are **H 0–179, S 0–255, V 0–255**. Red wraps around, so a red selection needs two ranges.
- Free every `cv.Mat` in `try…finally`.
- Use IndexedDB with one object store, `experiments`. It holds the original image as a **Blob** plus the settings. Handle `onblocked`/`onversionchange` explicitly.

## Verification backlog

These are the first things to test in a real browser (Chrome) at the start of the build phase.

1. How long `opencv.js` takes to initialize inside a worker. Does `onRuntimeInitialized` fire once?
2. `cvtColor` output for the reference colors in [01 §HSV reference table](01-opencv-js.md#hsv-reference-table-derived).
3. ~~Whether `cv.inRange` accepts plain arrays or `cv.Scalar` as bounds in this build, or needs bound Mats.~~ **Closed 🔎:** it needs full-size bound Mats; `cv.Scalar` throws a `BindingError` (see the status table below).
4. The `Content-Type` and `Cache-Control` Netlify serves for `opencv.js` (check in the DevTools Network panel).
5. Storing a Blob in IndexedDB, then reading it back with `URL.createObjectURL`, in Chrome, Firefox and Safari.
6. Heap growth: repeat processing 100 times. `cv.HEAPU8.length` should stay stable when Mats are deleted. **Verified 🔎:** 200 jobs at 1600×1200 left the heap flat at 134,217,728 B (`tests/worker.test.mjs` W10; see the status table below).

### Status after Step 7 (knowledge examples, headless Chromium only; see `knowledge/test-results.md`)
| # | Status | Evidence |
|---|---|---|
| 1 | 🔎 Partly verified: fires **once**; init ≈ 350 ms on a local server (not on a real network) | `knowledge/webassembly-expert/examples/02-load-opencv-once` |
| 2 | 🔎 Verified in Chromium: all 12 reference colors match (orange 15,255,255; pink 0,127,255) | `knowledge/opencv-js-expert/examples/01-pixel-bgr-hsv` |
| 3 | 🔎 **Closed (Foundations run, Iris and Felix):** full-size bound Mats work; `cv.Scalar` bounds throw a `BindingError` in 4.13.0, so bound Mats are required. Plain arrays are not used by the app. Pattern: `site/js/worker/processing.js` | `knowledge/opencv-js-expert/examples/02-threshold-mask-coverage`; `site/js/worker/processing.js` |
| 4 | ⚠️ Still open on Netlify: only the local emulation of the proposed headers was checked | `knowledge/netlify-deployment-engineer/examples/03-check-headers.sh` |
| 5 | 🔎 Verified in Chromium only; Firefox and Safari still open | `knowledge/indexeddb-expert/examples/01-save-list-restore` |
| 6 | 🔎 Verified in Chromium: the heap stays flat with `delete()` and grows without it. 🔎 **Soak verified (Build/Test, Quinn):** at 1600×1200, 200 `threshold-image` jobs left the Wasm heap flat at 134,217,728 B (128 MiB) | `knowledge/opencv-js-expert/examples/03-mat-cleanup-heap`; `tests/worker.test.mjs` (W10), `tests/report.md` |
| new | 🔎 Correction: `cv.Mat.prototype[Symbol.dispose]` is **not** set at runtime; see [01 §1.8](01-opencv-js.md) | same as #6 |
