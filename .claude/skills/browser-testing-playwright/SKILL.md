---
name: browser-testing-playwright
description: How this app is tested in a real browser with Playwright and headless Chromium. Covers serving the static site, waiting for the OpenCV worker, HSV reference fixtures, mask and coverage checks, IndexedDB round trips, heap soak tests and accessibility scans. Use when writing, running or debugging automated tests.
user-invocable: false
---

# Browser testing with Playwright

Research: `docs/README.md` → "Verification backlog", `docs/05-troubleshooting.md §5.7`. Owner: `qa-test-engineer`.

## Setup
- Tests live in `tests/` (dev-only, never deployed). Serve `site/` with any static server, for example `npx http-server site -p 4173` or `python3 -m http.server`. Never use `file://`, because workers and modules need HTTP.
- In the cloud dev environment, Chromium and Playwright are preinstalled: `require('playwright')` works and **`playwright install` must not be run**. Pass `--trace off` unless debugging.
- Wait for readiness with a UI signal (for example `data-engine="ready"`), never with a fixed sleep.

## Test suites (priority order)
1. **Engine:** the worker posts `ready`. Record the init time. A wrong vendor path shows the init-error UI.
2. **Color fixtures:** the reference table in `opencv-color-thresholding` gives the expected BGR and HSV per color. Allow ±1 for "≈" entries.
3. **Threshold logic:** a fixed pixel inside or outside the rule gives 255 or 0. Red wrap-around with two ranges. Gray selection with low S.
4. **Image pipeline:** a small synthetic PNG with known color areas, for example 50% red and 50% blue, gives the expected coverage within ±0.5%. Mask and isolated sizes match.
5. **Storage:** save → reload → list → restore gives the same thresholds and coverage. Delete removes it. Reset leaves no `pixels-to-vision` database.
6. **Memory soak:** 200 threshold jobs keep `cv.HEAPU8.length` stable after warm-up. Read it through a test-only hook exposed by the worker client.
7. **Accessibility:** keyboard walkthrough of steps 1–5, plus an axe scan (⚠️ confirm the tool choice).
8. **Live smoke:** the same smoke test runs against the deployed Netlify URL.

## Rules
- Tests are deterministic: synthetic images, no network beyond the local server, and no real student photos in the repo.
- Each failure report gives the exact steps, expected vs actual, browser, and the owning agent.
- When a ⚠️ assumption from `docs/` is confirmed or refuted, tell the orchestrator so the doc label gets updated.
- Cross-browser: run the automated tests in Chromium. Before release, do a manual checklist pass in Firefox and Safari.
