# Test plan: From Pixels to Vision

Owner: `qa-test-engineer`. Run: `node tests/run-all.mjs` (writes `tests/report.md`). Browser: Chromium via preinstalled Playwright (no `playwright install`, no `@playwright/test`).
Status column: **RUN** = written and executed, **READY** = written, skips until the target exists, **PLANNED** = written after Leo integrates (`tests/app.test.mjs`).
Engine signal agreed with Leo: `document.documentElement.dataset.engine` is `"loading"`, then `"ready"` or `"error"`.
Fixtures: synthetic only (`tests/png.mjs`, `tests/fixtures/hsv-reference.json`). Expected coverage is computed from the same pixel function as the image.

## 1. Numerical correctness
| ID | Steps -> expected | Target | Status |
|---|---|---|---|
| N1 | Each reference color through `convert-pixel`: BGR = reversed RGB, HSV equals the table (tol 0, orange/pink 1) | processing.convertPixel | RUN (W3) |
| N2 | Same against `tests/fixtures/hsv-reference.json` (>= 10 rows with rgb+hsv) | processing.convertPixel | RUN (W4) |
| N3 | `hsv-to-color` [60,255,255] -> RGB 0,255,0 | processing.hsvToColor | RUN (W5) |
| N4 | `threshold-pixel`: inside -> 255 with all checks true; outside -> 0; inclusive bounds; red wrap (H 0,5,175,179 pass, 90 fails); S/V min>max selects nothing | processing.thresholdPixel | RUN (W6) |
| N5 | 200x100 PNG (25% green, 40% orange, 35% white) decoded like an upload: selected count exact, coverage within 0.5%, mask binary {0,255}, mask length W*H, isolated length W*H*4 with alpha 255 exactly where mask is 255 | thresholdImage | RUN (W7) |
| N6 | Wrap on an image: H0 and H175 pixels selected by lower.h > upper.h, a single range misses H175 | thresholdImage | RUN (W8) |
| N7 | App steps 1-4 show the same numbers as N1/N4 in the DOM (swatch, BGR, HSV, 255/0) | steps 1-4 | RUN (N7a-N7f) |
| N8 | App step 5 with each built-in sample: coverage text equals worker result for fixed bounds; with an uploaded synthetic PNG, coverage matches the known value | step 5, image/pipeline | RUN (N8a-N8c; sample numbers in SAMPLE_SETS at the top of app.test.mjs) |
| N9 | `inRange` with plain arrays vs bound Mats (open backlog item) | processing | PLANNED (only if processing exposes it) |

## 2. Interactions
| ID | Steps -> expected | Target | Status |
|---|---|---|---|
| I1 | Requests before `ready` are queued; `latest()` resolves null for superseded calls | client.js | RUN (W2, W9) |
| I2 | Keyboard only: Tab reaches every control in DOM order; arrows, Home, End, PageUp/Down move sliders; number field typed value (clamped) moves the slider and back | steps | RUN (I2 PASS audit; I2b FAIL: Tab order, D4) |
| I3 | Slider and number field stay in sync in both directions; typed out-of-range values are clamped (H 0-179, S/V 0-255) | steps 3-5 | RUN (N7a, I2b) |
| I4 | Step unlocking: later controls are hidden until their step; each step adds exactly one control (step 5 adds upload + Save); earlier steps remain revisitable; focus moves to the new step heading | app.js, steps | RUN (I4, A9 FAIL: label-in-name, D3) |
| I5 | Nav: Lab, How It Works, Resources load, have no console errors, current page marked `aria-current` | pages | RUN (E2, E3) |
| I6 | Upload of a PNG fixture and of a 12 MP-class image: downscaled to <= 1600 px long edge, original Blob kept for Save | image/pipeline | RUN (U1, U2, U3) |

## 3. Responsiveness
| ID | Steps -> expected | Target | Status |
|---|---|---|---|
| R1 | 30 threshold jobs on 1600x1200: max rAF gap < 250 ms (loose first budget; tighten after baseline) | client + worker | RUN (W11) |
| R2 | In the app: drag the hue slider across its range on a 1600x1200 image; PerformanceObserver `longtask` entries on the main thread: none > 100 ms; input-to-paint latency recorded | step 5 | RUN (M3: no main-thread long task over 250 ms during 100 rapid changes) |
| R3 | UI stays interactive while the engine loads (click a control during `data-engine=loading`) | app | RUN (N7e) |

## 4. Memory
| ID | Steps -> expected | Target | Status |
|---|---|---|---|
| M1 | 1600x1200, warm up 20 jobs, run 180 more varied-bound jobs: `stats` heapBytes after <= heapBytes at warm-up | worker | RUN (W10) |
| M2 | Replacing the image 20 times (`set-image`) keeps the heap flat (old Mats deleted) | processing.setImage | RUN (M2 PASS) |
| M3 | 30 s slider drag in the app: heap flat | step 5 | RUN (M3 PASS, heap flat) |

## 5. Persistence
| ID | Steps -> expected | Target | Status |
|---|---|---|---|
| P1 | save returns id; list newest first, no Blob, has the contract fields | experiments.js | RUN (D1) |
| P2 | get: Blob same size and type, decodes at original size; thresholds and coverage round-trip | experiments.js | RUN (D2) |
| P3 | Records survive reload | experiments.js | RUN (D3) |
| P4 | delete removes exactly one record | experiments.js | RUN (D4) |
| P5 | resetAppData removes the database, does not hang with its own connection open | experiments.js | RUN (D5) |
| P6 | storageEstimate shape | experiments.js | RUN (D6) |
| P7 | Nothing saved automatically: a session with uploads and slider moves but no Save click leaves no `pixels-to-vision` records | app | RUN (P8) |
| P8 | App: Save with a name, reload, restore: same image, thresholds, coverage; delete asks confirmation; "Reset app data" leaves no database | app | RUN (P8, P8b, P9, P10 PASS; P11 FAIL: blocked Reset copy, D5) |
| P9 | Two tabs: schema bump / reset in tab B shows the blocked/versionchange message in tab A | app | PLANNED (manual first) |
| P10 | QuotaExceededError friendly message | app | MANUAL (DevTools custom quota) |

## 6. Accessibility
| ID | Steps -> expected | Target | Status |
|---|---|---|---|
| A1 | Every input has an accessible name (label/aria-label); sliders have `aria-valuetext` with units (e.g. "Hue 60, 120 degrees") and update on change | steps | RUN (I2) |
| A2 | Focus visible on every focusable element (outline-style or box-shadow not none) | css | RUN (I2) |
| A3 | Canvases have `role="img"` + `aria-label` summary updated with coverage; results are in an `aria-live="polite"` region; not color alone | step 5 | RUN (N8a aria-labels; T1) |
| A4 | Contrast: run Sable's checker on the tokens (`docs/design/tokens.css`, light + dark) and sample rendered computed colors of text on glass/solid | css | PLANNED (needs tokens) |
| A5 | 200% zoom: no clipped content, no horizontal scroll at 1280 CSS px wide | css | RUN (V3) |
| A6 | `prefers-reduced-motion` and `prefers-reduced-transparency` emulation: no transitions, solid fallback | css | RUN (T1 reduced-motion, forced-colors, dark, more-contrast) |
| A7 | Screen-reader spot check (VoiceOver/NVDA) | manual | MANUAL before release |
| A8 | axe-core scan: tool choice is an open assumption; axe is not installed and packages may not be installed, so use `locator.ariaSnapshot()` plus A1-A3 until approved | all | OPEN |

## 7. Headers and deploy
| ID | Steps -> expected | Target | Status |
|---|---|---|---|
| H1 | netlify.toml: publish `site`, no command, redirects, functions, COOP/COEP or CSP | netlify.toml | RUN (headers.test.mjs) |
| H2 | `tests/serve.mjs` sends exactly the headers declared for /vendor/* and /js/*, JavaScript MIME | serve.mjs vs toml | RUN |
| H3 | Vendor file immutable-cached; missing script is a real 404, never HTML | serve.mjs | RUN |
| H4 | serve.mjs itself: TOML-subset parser, splat match, `.wasm` MIME, 404, traversal blocked, OPENCV_JS fallback | serve.mjs | RUN (serve.test.mjs) |
| H5 | Live smoke on the Netlify URL (docs/05 section 5.7): headers (status, content-type, content-encoding, cache-control, size), engine ready, step 1-4 values, save/reload/restore, reset | live | PLANNED (`tests/live-smoke.mjs`, after first deploy) |
| H6 | Vendor file SHA-256 = 63366510...8aa0 | site/vendor | PLANNED (add to headers.test.mjs) |

## 8. Console errors
| ID | Steps -> expected | Status |
|---|---|---|
| C1 | No `console.error`, page errors or HTTP >= 400 while loading each page and exercising each module | RUN (W12, D7, E2, E4) |

## 9. Narrow viewport
| ID | Steps -> expected | Status |
|---|---|---|
| V1 | 390x844: `document.documentElement.scrollWidth <= innerWidth` on all three pages, in steps 1 and 5 | RUN (V1 390 and 320) |
| V2 | Controls remain >= 44 px tall and reachable by keyboard at 390 px | RUN (V2) |

## Cross-browser and manual
Chromium automated. Before release, manual checklist in Firefox and Safari (engine ready, steps 1-5, Save/restore/reset, private mode behavior). Firefox/WebKit are not installed here: open assumption.

## Defect routing
File to the file owner per CLAUDE.md, with steps, expected vs actual, browser, evidence label.

## Test-phase status (tests/app.test.mjs, Chromium)
Run `node tests/run-all.mjs`. app.test.mjs: 37 pass, 5 fail. The 5 failures are open defects, not weakened tests:
| ID | Test | Defect |
|---|---|---|
| D1 | R1 (1366x768) | Step 5 meter top lands at y=1079, below the 768 px fold (design requires it in the first viewport) |
| D2 | T2 | Isolated frame `backgroundImage` is `none`: checkerboard shorthand overridden |
| D3 | A9 | Stepper aria-labels use the long step title; the visible short labels (H, S, V; The rule; A picture) are not contained |
| D4 | I2b | Tab from a slider goes to the next row's number field (number field is before the slider in the DOM; ux-flow 7.1 says slider then its own field) |
| D5 | P11 | Blocked Reset shows `storage.blocked` plus Try again instead of `storage.resetBlocked` with no button |
Sample expectations: `after-review` is now the default sample set (Fruit 64,833 = 6.8 %, Autumn 181,583 = 18.9 %); `QA_SAMPLE_SET=current` is obsolete.
Untested: real phone photos for the 25 MB cap, Firefox and Safari, screen reader pass, QuotaExceededError (manual).
