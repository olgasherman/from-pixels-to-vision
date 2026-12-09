# Felix (webassembly-expert) on the build: how the app uses the worker client

Reviewed: `site/js/app.js`, `site/js/steps/*.js` (step1–5, common, ui, rule), `site/js/image/pipeline.js`. I checked them against `docs/design/worker-protocol.md`, the `worker-messaging` and `wasm-memory-management` skills, `docs/02 §2.2–2.7`, `docs/01 §1.1–1.2`, `docs/05 §5.1–5.3` and `knowledge/webassembly-expert/`.
Labels: ✅ docs, 🔎 source read or run, 🧮 derived, ⚠️ assumption.

Run environment: headless Chromium 158.0.8127.88 (Playwright, preinstalled), `tests/serve.mjs`, vendored OpenCV.js 4.13.0. Script: a scratchpad file, not committed. It drives the real app from step 1 to step 5 using input events, then loads the `fruit-table.png` sample (1200×800).

## Verdict
The integration is sound where it matters most. There is one client and one classic worker, and `cv` is never used on the main thread. The image buffer is transferred, the heap stays flat, and no stale paint occurred under 6× CPU throttle. I found **no Blocking and no High** findings. There are three **Medium** findings for Leo: no redraw after auto-recovery, mismatched state after a failed or overtaken load, and a literal "null" in the engine error strip. There are also four Low findings. I made three small fixes in `client.js`.

## Checklist (as asked)

| Check | Result | Evidence |
|---|---|---|
| `createVisionClient` called once | Pass | 🔎 Source: `app.js:17` is the only call, at module top level, during step 1. It is passed to the steps through `ctx`. 🔎 Run: `Worker` constructor count = **1** after unlocking all five steps. The options argument was `undefined`, so the worker is classic. |
| OpenCV never touched on the main thread | Pass | 🔎 Source: no `cv` identifier and no `postMessage` exist outside `worker/` and `vision/`. 🔎 Run: `typeof window.cv === 'undefined'` at step 5. The swatches use plain CSS from engine results. Step 3's track gradients use HSL arithmetic as a legend only, which is labelled in the code. |
| Latest-wins: superseded → `null`, no stale paint | Pass | 🔎 Source: every engine call checks `if (!r) return`. Step 2 also compares the color at request time with the current color. Step 5 compares `state.image` at request time with the current `state.image` and pairs each result with its own `snapshot`. 🔎 Run, CPU throttled 6×: I swept H max from 179 to 0 three times, with 543 input events in total. That produced 477–482 `threshold-image` posts and 281–334 coverage paints. Coverage **never increased** while H max only decreased: 0 real violations. The 2 flagged by the script were my own resets to 179 landing before the round marker. After settling, the displayed mask matched a second, test-only client on the same pixels: **0 differing pixels**, 2.56 % vs "2.6 %". |
| Slider throttling | Pass | 🔎 `ui.js rafThrottle` keeps the newest arguments and sends one call per frame. The client channel then keeps at most one job in flight and one queued. The worker queue cannot grow. |
| Buffer transfer (no needless copies, no reuse after detach) | Pass, see L2 | 🔎 Run: there was 1 `set-image` post per load, with a transfer list of length 1, and the sender's `ImageData.data.buffer.byteLength` was **0** afterwards. `paintImageData` runs **before** `setImage`, and nothing reads `prepared.imageData` later. The results arrive transferred, and `client.threshold()` wraps them in views without copying. The one main-thread copy per image is the client's recovery copy, which is intended. |
| Restart / error recovery, init failure, timeout | Pass with M1 and M3 | 🔎 Run, OpenCV URL forced to 404: `data-engine="error"` after 58 ms. The strip read "The color engine couldn't start / Step 1 still works…" with a Retry button. Retry while the file was still broken returned to error. Retry after fixing the route reached `ready`, and the strip cleared. 🔎 Run, crash: the worker threw while a slider move was queued. `data-engine` went `ready → loading → ready`, and the image was replayed (set-image count +1). The step 5 display was then stale (M1). Timeout: 🔎 the source maps the client's 90 s whole-load timer and the worker's 20 s runtime timer to `init-error`, so the UI shows the same strip. ⚠️ I did not run the timeout here (it would take 90 s). `tests/worker.test.mjs` covers the worker timer through `?initTimeoutMs`. |
| setImage size, 1600 px long edge | Pass | 🔎 `pipeline.js fitWithin` keeps the long edge at 1600 px or less and never upscales. `getImageData` gives an `ImageData` that owns its whole buffer, which the client requires. The sample is 1200×800, so it was not resized. The canvas drawing buffer equals the processed size. ⚠️ No photo larger than 1600 px went through the real app in this run. QA should add one (the frontend example 01 covers 12 MP → 1600×1200 in isolation). |
| `data-engine` states | Pass | 🔎 `<html data-engine>` is `loading` (initial and `recovering`), `ready`, or `error` (`failed` or `terminated`). Run: observed `loading → ready` on boot, `ready → loading → ready` on crash, and `error` on the 404. The `tests/lib.mjs openApp` helper depends on exactly these three values. |

## Heap and timings (🔎 run, this container; ⚠️ not student hardware)

| Metric | Result |
|---|---|
| Page `goto` → `data-engine="ready"` | 400 ms |
| `cv.HEAPU8.length` before the image, after it, after 3 throttled sweeps, after 4 more S-min drags, after a second sample | 134,217,728 B at every reading (flat) |
| Recovery (crash → ready with the image replayed) | < 1.5 s at the polling resolution. The protocol note measured ≈ 380–385 ms |
| Per-update latency | Not re-measured. Protocol note §7: 1600×1200 mean 26–28 ms, p95 33–38 ms |

I read the heap from the **app's own** worker with Playwright `worker.evaluate(() => cv.HEAPU8.length)`. No test hook in the UI was needed.

## Findings

| # | Severity | Owner | Finding | Fix |
|---|---|---|---|---|
| M1 | Medium | Leo (`step5.js`) | **No redraw after auto-recovery.** 🔎 Run: a crash while a threshold was pending rejected it with `code:'crashed'`, not `'restarted'`. Step 5 then showed "Something went wrong while updating the picture. Try again". After recovery, `refresh()` only re-thresholds `if (!state.result)`, so the screen kept 21.8 % while the sliders asked for 6.8 %. The mask, isolated view and meter all disagree with the rule until the next slider move. Save would store the old (consistent) snapshot, but the learner sees the wrong picture. | In `step5.js`: `refresh() { if (state.image) { clear(processError); requestThreshold(); } }`. In `runThreshold`'s catch, return silently when `err.code === 'restarted' \|\| err.code === 'no-image' \|\| ctx.vision.status === 'recovering'`, because the refresh on `ready` will redraw. Steps 2–4 already re-request in `refresh()`. They only show "Unavailable" for a moment, so the same `status === 'recovering'` check is optional there. |
| M2 | Medium | Leo (`step5.js`, `pipeline.js`) | **The UI and worker can disagree after a failed or overtaken load.** 🧮 `loadPicture` paints the new picture on the Original canvas *before* `setImage`, but commits `state.file` and `state.image` only if its token is still the newest. (a) If `setImage` rejects, the Original shows the new picture while the mask and Save still use the old one. (b) Pick B, then pick C before B's `setImage` resolves. If C then fails validation or decoding, B is in the worker and on the Original canvas, but `state.file` is still A. Slider moves then paint B's masks (`imageAtRequest === state.image` passes), and **Save stores A's Blob with B's thresholds and coverage**. | 1. Commit on the **last setImage sent**, not the last load started: set `state.sentToken = token` just before `await ctx.vision.setImage(...)`, then check `if (state.sentToken !== token) return false;`. Worker FIFO order makes the last one sent the worker's image. 2. Paint the Original only at commit time. Have `prepareImage` also return its canvas (it already holds the pixels), then call `original.canvas.getContext('2d').drawImage(prepared.canvas, 0, 0)` after the commit check. This costs no extra pixel copy, and the transfer stays as it is. 3. On a `setImage` rejection, keep the old picture: the client now replays the previous image after a crash (see client fix 2). |
| M3 | Medium | Leo (`app.js`) | **The engine error strip shows the literal text "null".** 🔎 Run: the slot text was "…check your connection and try again.**null**Retry". `app.js:149–152` passes `engine.retrying ? h(...) : null` to the DOM's native `Element.append`, which turns `null` into the text "null". Screen readers read it too, inside a `role="alert"`. | Build the children first, for example `const parts = [title, body]; if (engine.retrying) parts.push(loadingSpan); el.querySelector('.strip-text').append(...parts);`. Alternatively, use `ui.js`'s own `append` helper if it already skips null. |
| L1 | Low | Leo (`step4.js`) | Step 4 uses the raw `ctx.vision.request('convert-pixel', …)`. It works, because the payload `{ rgb }` matches protocol v1. But it bypasses the convenience API that the `worker-messaging` skill asks the UI to use, and it returns the raw message (`type`, `jobId`, `kind`). `convertPixel` already existed. On the shared `convert-pixel` channel, though, a step 2 rAF frame that fires just after Next could supersede step 4's single call. 🧮 That would make it resolve `null` and leave the pixel at "…". | Use the new `channel` option (client fix 1). The exact call is below. |
| L2 | Low | Leo (`pipeline.js`) | `maskToImageData` allocates a new `width×height×4` buffer on every paint, 7.7 MB at 1600×1200. That is up to 60 allocations a second while dragging, which means GC churn on the main thread. It is not a leak: 🔎 the run showed no growth in the Wasm heap, and the JS heap was not measured. | Keep one `ImageData` per mask canvas and reuse it while `width×height` is unchanged. Rewrite only the RGB/alpha bytes. |
| L3 | Low | Leo (`step5.js`) | In `loadPicture`'s catch, a `crashed`, `fatal` or `restarted` rejection from `setImage` falls through to `uploadError('read')`: "That picture couldn't be opened. Try another JPG or PNG." That blames the file for an engine crash. | Add `'crashed', 'fatal', 'restarted'` to the list that shows `process.error`. |
| L4 | Low | Felix (fixed) | `restart()` never reset the automatic-recovery budget. After two crashes and a manual Retry, the next crash went straight to `failed`. That contradicts protocol note §6.3. | Fixed in `client.js` (client fix 3). |
| I1 | Info | — | Step 5 `refresh()` is called for every built step on `ready`, including when step 5 is hidden. That is harmless: one threshold job. | None. |
| I2 | Info | Quinn | Chromium's CDP `Emulation.setCPUThrottlingRate` throttles the page's main thread. ⚠️ I did not verify whether it also slows the dedicated worker. The stale-paint result therefore covers a slow **main thread**. A slow **worker** was exercised separately: the crash test kept the worker busy for 400 ms. | QA M3 (30 s drag) on a real low-end laptop or Chromebook. |

## convertPixel: decision and the exact call for Leo
`vision.convertPixel` **already existed** (`client.js`, protocol note §1). I did not add a second wrapper. Instead I added an optional `channel` so step 4's one-off call cannot be superseded by step 2's channel:

```js
// step4.js loadPixel()
const r = await ctx.vision.convertPixel(PIXEL_RGB, { channel: 'step4-pixel' });
if (!r) return;                       // superseded by a newer loadPixel() (onEnter + refresh); that one paints
pixel = { bgr: r.bgr, hsv: r.hsv };
```
The result shape is `{ rgb:[r,g,b], bgr:[b,g,r], hsv:[h,s,v] }`, without `type`, `jobId` or `kind`. Steps 1–2 keep calling `convertPixel(rgb)` with no options.

## Fixes made in my files (`site/js/vision/client.js`)
1. `convertPixel(rgb, { channel = 'convert-pixel' } = {})`: this optional latest-wins channel is backward compatible.
2. `setImage` keeps the recovery copy as a *candidate* and makes it `currentImage` only after the worker accepts it. After a crash during `set-image`, recovery replays the **previous** image, which is what the UI still shows. After a non-fatal worker error (`bad-request`, `opencv` or `internal`), `currentImage` becomes `null`, because the worker has already dropped its image. 🧮 Derived from the code paths. ⚠️ No dedicated test yet (see Next).
3. `restart()` (manual Retry) resets the automatic-recovery budget and calls a new internal `recover()`, which the auto path uses. This fixes L4.

`cv-worker.js` is unchanged. 🔎 `node --test tests/worker.test.mjs`: 12/12 pass after the changes, including W10, where the heap stays flat over a 200-job soak.

## Protocol
v1 is unchanged on the wire. The only client API addition is the optional `channel` argument of `convertPixel`. `docs/design/worker-protocol.md §1` needs one updated row for it. I own that note but was scoped to the review and the two code files this task, so I left it for the next docs pass.
