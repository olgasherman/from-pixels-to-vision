---
name: worker-messaging
description: The message protocol between the UI thread and the OpenCV Web Worker. Covers message types, transferable ArrayBuffers, job IDs with latest-result-wins, throttling slider input, and error reporting. Use when sending work to or receiving results from the worker, or when changing the protocol.
user-invocable: false
---

# UI ↔ worker messaging

Research: `docs/02-webassembly-web-workers.md §2.3, §2.5`. Owner: `webassembly-expert`. Changes to the protocol need that agent's approval.

## Protocol (v1)
| Direction | `type` | Payload | Transfer list |
|---|---|---|---|
| worker → UI | `ready` | none | none |
| worker → UI | `init-error` | `{message}` | none |
| UI → worker | `convert-pixel` | `{jobId, r, g, b}` | none |
| UI → worker | `threshold-pixel` | `{jobId, r, g, b, lower:[h,s,v], upper:[h,s,v]}` | none |
| UI → worker | `set-image` | `{jobId, width, height, buffer}` (RGBA) | `[buffer]` |
| UI → worker | `threshold-image` | `{jobId, lower, upper, wrapRed}` | none |
| worker → UI | `result` | `{jobId, kind, …}`. For images: `{maskBuffer, isolatedBuffer, coverage, width, height}` | buffers |
| worker → UI | `error` | `{jobId, message}` | none |

## Rules
1. ✅ Messages are **copied or transferred, never shared**. Transfer large `ArrayBuffer`s. ✅ After a transfer, the sender's buffer is empty, so keep your own copy if you still need it.
2. Post only plain objects, typed arrays and `ArrayBuffer`s. Never post `cv.Mat`s or class instances. ✅ Data that can't be deserialized fires `messageerror`.
3. **jobId** increases on every request. The UI ignores any `result` whose `jobId` is older than the latest one it sent for that kind (**latest wins**).
4. **Throttle** slider input to one request per animation frame (`requestAnimationFrame`).
5. Send the image **once** (`set-image`). Slider moves send only the bounds.
6. The worker queues requests that arrive before `ready`. The UI shows a loading state until `ready`.
7. All `cv.*` calls happen **in the worker**. The UI thread never touches `cv`.
8. Always attach `worker.onerror` and `worker.onmessageerror` on the UI side.

## Worker client (UI side)
`webassembly-expert` provides a small promise-based client, for example `vision.convertPixel(rgb)`, `vision.setImage(imageData)` and `vision.threshold(bounds)`. The frontend uses only this client and never calls `postMessage` directly.
