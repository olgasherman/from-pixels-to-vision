---
name: vanilla-js-modules
description: JavaScript conventions for this static, framework-free app. Covers ES modules, folder layout, module boundaries, async and error handling, and no build step. Use when writing or reviewing any JavaScript in site/.
user-invocable: false
---

# Vanilla JavaScript conventions

## Stack
- Plain HTML, CSS and **ES modules** (`<script type="module">`). **No framework, bundler or npm runtime dependencies**, unless the orchestrator records a decision.
- Exception: the OpenCV worker is a **classic** script, because `importScripts` is not allowed in module workers.
- Dev-only tools (Playwright, a static server) may use npm under `tests/` and never ship.

## Proposed layout
```text
site/
  index.html
  css/           tokens.css, components.css, steps.css
  js/
    app.js       shell, step navigation, state
    steps/       step1-bgr.js … step5-photo.js   (one module per learning step)
    vision/      client.js (worker client)        ← webassembly-expert
    worker/      cv-worker.js (classic), processing.js ← webassembly-expert + opencv-js-expert
    storage/     experiments.js                   ← indexeddb-expert
    image/       pipeline.js                      ← frontend-engineer
  vendor/        opencv-4.13.0.js                 ← netlify-deployment-engineer
```

## Rules
1. Modules talk only through exported functions. The UI imports `vision/client.js` and `storage/experiments.js` and never reaches inside them.
2. `async/await` with `try/catch` at UI boundaries. Show user-friendly errors and log the details to the console.
3. Keep state small and explicit (current step, current image, bounds, worker status). Prefer no hidden globals.
4. Name things for what they mean to the learner (`selectedPercent`, `hueDegrees`).
5. Use `const` and `let`, strict equality, and no implicit globals. Keep small pure helpers testable.
6. Paths are relative, so the site works at the Netlify root and on a local static server.
