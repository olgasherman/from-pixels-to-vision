# Playwright browser testing for this app

Reference note for `qa-test-engineer`.

## Sources
| Source | Official URL | How it was read |
|---|---|---|
| Playwright: Evaluating JavaScript | <https://playwright.dev/docs/evaluating> | GitHub source `microsoft/playwright/docs/src/evaluating.md` (playwright.dev was blocked) |
| Playwright: `Worker` class | <https://playwright.dev/docs/api/class-worker> | GitHub source `class-worker.md` |
| Playwright: `Page` class | <https://playwright.dev/docs/api/class-page> | GitHub source `class-page.md` |
| Playwright: Assertions | <https://playwright.dev/docs/test-assertions> | GitHub source `test-assertions-js.md` |
| Playwright: Web server | <https://playwright.dev/docs/test-webserver> | GitHub source `test-webserver-js.md` |
| Playwright: Writing tests | <https://playwright.dev/docs/writing-tests> | GitHub source `writing-tests-js.md` |
| Project | skill `browser-testing-playwright`; `docs/05 §5.7` | repository |

## Facts used
- ✅ Evaluating: `page.evaluate()` runs a function in the page; "`window` and `document` can be used". Arguments and return values must be **serializable**, so return plain arrays, not `Uint8Array` views of the Wasm heap.
- ✅ `Worker` class: Playwright exposes Web Workers (`page.on('worker')`, `worker.evaluate`). The examples instead talk to the worker through `page.evaluate` + `postMessage`, which tests the same path the app uses.
- ✅ Assertions: auto-retrying assertions (`await expect(locator).toHaveText(…)`) "will retry until the assertion passes, or the assertion timeout is reached". Non-retrying assertions on async UIs "can lead to a flaky test". → **Wait on a readiness signal, never a fixed sleep.**
- ✅ Web server: the `webServer` config option launches a local server before tests. The real suite (Foundations) will use it to serve `site/`. The knowledge examples use the runner's own server.
- 🔎 In this cloud environment Chromium and Playwright are preinstalled. Use `require('playwright')`, launch with no options, and pass `--trace off` to suites.

## Patterns (🔎 run, `../examples/`)
| Pattern | Example |
|---|---|
| Start the worker, expose a page flag, then `page.waitForFunction(() => flag !== 'loading', null, { timeout: 30000 })` | 01 |
| Fixture table in Node, compared against values computed in the browser | 01 (6 HSV fixtures) |
| Synthetic image built in the test (no personal photos), expected coverage computed from the **same** pixel function | 02 (PNG via `node:zlib`; 25 % / 40 % / 35 % exact) |
| Keyboard-only walkthrough + `locator.ariaSnapshot()` for the accessibility tree | 03 |

## Gotcha found in Step 7
- A test runner that serves pages **and** spawns child test processes must not use `spawnSync`. It blocks the server's event loop and every page load times out (fixed in `knowledge/tools/run-examples.mjs`).
