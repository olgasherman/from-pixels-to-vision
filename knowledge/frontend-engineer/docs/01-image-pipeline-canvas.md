# Main-thread image pipeline: decode, downscale, pixels, paint

Reference note for `frontend-engineer`.

## Sources
| Source | Official URL | How it was read |
|---|---|---|
| MDN `createImageBitmap()` | <https://developer.mozilla.org/en-US/docs/Web/API/Window/createImageBitmap> | mdn/content source |
| MDN `getImageData()` | <https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/getImageData> | mdn/content |
| MDN `putImageData()` | <https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/putImageData> | mdn/content |
| MDN `ImageData()` | <https://developer.mozilla.org/en-US/docs/Web/API/ImageData/ImageData> | mdn/content |
| MDN `HTMLCanvasElement.toBlob()` | <https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob> | mdn/content |
| MDN `URL.createObjectURL()` | <https://developer.mozilla.org/en-US/docs/Web/API/URL/createObjectURL_static> | mdn/content |
| Project research | `docs/01 §1.6–1.7`, `docs/05 §5.5`; skill `canvas-image-pipeline` | repository |

## Steps
1. **Decode**: `createImageBitmap(file, { imageOrientation: 'from-image' })`. ✅ MDN lists the `imageOrientation` option with `from-image`, so EXIF rotation from phone photos is applied.
2. **Downscale**: fit the long edge to `MAX_EDGE` (⚠️ 1600 px is a starting value; `docs/01 §1.7` suggests 1280–1600) by drawing onto a canvas of the target size. Never upscale.
3. **Read pixels**: `ctx.getImageData(0, 0, w, h).data`. ✅ MDN `ImageData`: the default is RGBA 8-bit in a `Uint8ClampedArray`. ⚠️ `{ willReadFrequently: true }` on that context is a performance hint for repeated reads. It is used in the example but not documented in the pages read here.
4. **Send** `imageData.data.buffer` to the worker **as a transfer** (zero-copy; the main thread's copy becomes empty).
5. **Paint** results: the mask is 1 byte per pixel and the canvas needs RGBA, so expand it (v, v, v, 255) into an `ImageData`, then `putImageData`. The isolated image is already RGBA.

## Verified numbers (🔎 run, `../examples/01-downscale-and-paint`)
| Input | Result |
|---|---|
| 4000×3000 PNG (12 MP) | 1600×1200 |
| RGBA buffer at full size | 45.8 MiB |
| RGBA buffer after downscale | 7.3 MiB |
| Solid colors after downscaling | unchanged (255,0,0,255 and 0,0,255,255) |

## Pitfalls
- ✅ MDN `getImageData`: a canvas tainted by a cross-origin image throws `SecurityError`. Local uploads are same-origin, so this is a non-issue unless images are ever loaded from another site (out of scope).
- The canvas **drawing-buffer size** (`canvas.width/height`) is the processed size; CSS size is separate. Don't mix them up when mapping clicks to pixels.
- Revoke object URLs for previews when the image changes (✅ MDN warns of memory leaks).
- Keep the **original File/Blob** for Save. Never save the downscaled canvas.
- Give canvases a text alternative (`role="img"` + `aria-label` with the coverage) because the mask is visual only.
