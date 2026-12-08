---
name: canvas-image-pipeline
description: Main-thread image handling. Covers decoding an uploaded file, downscaling, extracting RGBA ImageData, sending pixels to the worker, and painting mask and isolated results back with putImageData. Use when reading uploads, preparing pixels for OpenCV or drawing worker results.
user-invocable: false
---

# Canvas image pipeline (main thread)

Research: `docs/01-opencv-js.md §1.5, §1.7`, `docs/02-webassembly-web-workers.md §2.5`, `docs/05-troubleshooting.md §5.5`.

## Upload → pixels
1. Validate `file.type` (`image/jpeg`, `image/png`, `image/webp`). Catch decode errors and show "Unsupported image".
2. Decode with `createImageBitmap(file, { imageOrientation: 'from-image' })` or an `<img>` from an object URL. ⚠️ EXIF orientation behaviour must be tested.
3. **Downscale** to a maximum long edge (default 1600 px ⚠️, tuned by measurement) by drawing onto a canvas of the target size.
4. `ctx.getImageData(0, 0, w, h)` gives RGBA pixels. Send `{width, height, buffer: imageData.data.buffer}` with the buffer in the **transfer list**.
5. Keep the **original `File`/Blob** for saving. Never save the downscaled pixels in its place.

## Results → screen
- The worker returns `maskBuffer` (1 byte per pixel) and `isolatedBuffer` (RGBA).
- Isolated: `new ImageData(new Uint8ClampedArray(isolatedBuffer), w, h)`, then `putImageData`.
- Mask: expand to RGBA (gray = mask value, alpha 255) before `putImageData`. Alternatively, ask the worker to return RGBA. Agree which in the protocol.
- Draw the isolated image over a CSS checkerboard so transparent (unselected) pixels are visible.
- Display canvases scale with CSS. Keep the drawing-buffer size equal to the processed size so pixel inspection stays exact.

## Single pixel (steps 1–4)
- A swatch is a 1×1 RGBA image. Sending `{r, g, b}` is enough; the worker builds the 1×1 Mat.
- Swatches sit on **neutral, opaque** surfaces so glass effects do not change how the color looks.

## Rules
- Never call `cv.*` on the main thread. `cv.imread` and `cv.imshow` need the DOM and must not be used in the worker either.
- Revoke object URLs you created.
