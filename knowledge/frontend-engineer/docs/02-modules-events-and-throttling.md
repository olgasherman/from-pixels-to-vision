# ES modules, input events and keeping sliders smooth

Reference note for `frontend-engineer`.

## Sources
| Source | Official URL | How it was read |
|---|---|---|
| MDN JavaScript modules | <https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules> | mdn/content source |
| MDN `requestAnimationFrame()` | <https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame> | mdn/content |
| MDN `<input type="range">` | <https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/range> | mdn/content |
| Project research | `docs/02 §2.5, §2.7`; skills `vanilla-js-modules`, `worker-messaging` | repository |

## Modules without a build step
- `<script type="module" src="js/app.js">`. Modules are deferred and strict, and every import path is a relative URL **with the `.js` extension**.
- ✅ MDN Modules tells readers to "start a local server" to try its module examples. ⚠️ Not quoted from the page: browsers refuse module scripts from `file://` URLs (a CORS/origin rule), which is why. Always test through a local server (the runner in `knowledge/tools/` does this).
- The OpenCV **worker** stays a classic script (see `webassembly-expert` notes). Only main-thread code uses modules.

## Slider → worker → screen
- `input` fires on every movement and `change` when the user commits. Use `input` for live feedback.
- ✅ MDN `requestAnimationFrame`: the callback runs "before the next repaint", and calls "are paused in most browsers when running in background tabs". At most one request per frame, and none while hidden.
- Pattern (🔎 run, `../examples/02-latest-wins-throttle.mjs`): store the latest value; schedule one rAF; send `{ jobId, ...params }`; on a result, **drop it if `jobId` < the latest sent**. 31 input events in one frame → 1 request carrying the last value; out-of-order results → only the newest is shown.

## Sliders need exact values
- ✅ MDN `input[type=range]`: "The precise value, however, is not considered important … it should only be used if the control's exact value isn't important."
- In this lesson the exact value **is** important (H = 15 vs 16), so pair every slider with a number field (also HIG Sliders: "Consider supplementing a slider with a corresponding text field"). Both update one state value (🔎 `../examples/03-accessible-slider`).
