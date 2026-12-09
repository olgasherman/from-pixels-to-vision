// Main-thread image path (no cv.* here): validate -> decode -> downscale -> RGBA ImageData,
// and paint the worker's results (mask, isolated colors) onto canvases.
// Research: docs/01 section 1.5-1.7, docs/05 section 5.5; knowledge/frontend-engineer/docs/01-image-pipeline-canvas.md.

export const MAX_EDGE = 1600;            // long-edge limit for processing (project rule)
export const MAX_FILE_MB = 25;           // upload size cap (copy.md assumption, to be confirmed with real phone photos)
export const ACCEPTED_TYPES = ['image/jpeg', 'image/png'];

/** Error with a `code` the UI maps to copy: 'type' | 'size' | 'read'. */
export class PipelineError extends Error {
  constructor(code, message) { super(message); this.name = 'PipelineError'; this.code = code; }
}

/** The picker can be bypassed, so check the type (and extension when the browser gives no type) and the size. */
export function validateFile(file) {
  const type = (file.type || '').toLowerCase();
  const ext = (file.name || '').toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
  const typeOk = ACCEPTED_TYPES.includes(type) || (!type && ['jpg', 'jpeg', 'png'].includes(ext));
  if (!typeOk) throw new PipelineError('type', 'Not a JPG or PNG');
  if (file.size > MAX_FILE_MB * 1024 * 1024) throw new PipelineError('size', `Larger than ${MAX_FILE_MB} MB`);
}

/** Fit (w, h) inside a long edge of maxEdge. Never upscales. */
export function fitWithin(w, h, maxEdge = MAX_EDGE) {
  const scale = Math.min(1, maxEdge / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)), scale };
}

async function decode(blob) {
  try {
    return await createImageBitmap(blob, { imageOrientation: 'from-image' });   // applies EXIF rotation
  } catch (err) {
    if (err && err.name === 'InvalidStateError') throw err;                       // undecodable image
    return createImageBitmap(blob);                                               // browser without the option
  }
}

/**
 * Decode and downscale a File/Blob. Returns RGBA pixels ready for vision.setImage().
 * The caller keeps the original File/Blob for Save. Nothing here stores anything.
 * `canvas` holds the same pixels: paint the Original from it AFTER the transfer (setImage empties imageData's buffer).
 * @returns {{ width:number, height:number, imageData:ImageData, canvas:HTMLCanvasElement, originalWidth:number, originalHeight:number, resized:boolean }}
 */
export async function prepareImage(blob, maxEdge = MAX_EDGE) {
  let bitmap;
  try { bitmap = await decode(blob); } catch (err) { throw new PipelineError('read', String(err && err.message ? err.message : err)); }
  try {
    const originalWidth = bitmap.width;
    const originalHeight = bitmap.height;
    const { width, height } = fitWithin(originalWidth, originalHeight, maxEdge);
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, width, height);
    const imageData = ctx.getImageData(0, 0, width, height);                      // RGBA, Uint8ClampedArray
    return { width, height, imageData, canvas, originalWidth, originalHeight, resized: width !== originalWidth || height !== originalHeight };
  } catch (err) {
    throw new PipelineError('read', String(err && err.message ? err.message : err));
  } finally {
    bitmap.close();
  }
}

// ---------- painting ----------
/** Drawing buffer = processed size, so pixel inspection stays exact. CSS scales the canvas. */
function sizeCanvas(canvas, width, height) {
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  return canvas.getContext('2d');
}

/** Paint RGBA pixels (original picture). Do this BEFORE vision.setImage() transfers the buffer. */
export function paintImageData(canvas, imageData) {
  sizeCanvas(canvas, imageData.width, imageData.height).putImageData(imageData, 0, 0);
}

/** Copy an already painted canvas (for example prepareImage's own canvas) onto a display canvas. No pixel copy in JS. */
export function paintCanvas(canvas, source) {
  sizeCanvas(canvas, source.width, source.height).drawImage(source, 0, 0);
}

// One reusable RGBA ImageData per mask canvas, so dragging a slider does not allocate a new
// width x height x 4 buffer (7.7 MB at 1600 x 1200) on every frame.
const maskBuffers = new WeakMap();
function reusableImageData(canvas, width, height) {
  let img = maskBuffers.get(canvas);
  if (!img || img.width !== width || img.height !== height) { img = new ImageData(width, height); maskBuffers.set(canvas, img); }
  return img;
}

/** The worker's mask has 1 byte per pixel (0 or 255). The canvas needs RGBA: gray = mask, alpha = 255. */
export function maskToImageData(mask, width, height, target) {
  const img = target || new ImageData(width, height);
  const rgba = img.data;
  for (let i = 0, o = 0; i < mask.length; i++, o += 4) {
    const v = mask[i];
    rgba[o] = v; rgba[o + 1] = v; rgba[o + 2] = v; rgba[o + 3] = 255;
  }
  return img;
}
export function paintMask(canvas, mask, width, height) {
  const img = maskToImageData(mask, width, height, reusableImageData(canvas, width, height));
  sizeCanvas(canvas, width, height).putImageData(img, 0, 0);
}

/** Isolated colors are already RGBA; unselected pixels are 0,0,0,0 and show the CSS checkerboard behind the canvas. */
export function paintIsolated(canvas, isolated, width, height) {
  // The worker hands over a fresh RGBA buffer per result: wrap it, no copy.
  sizeCanvas(canvas, width, height).putImageData(new ImageData(isolated, width, height), 0, 0);
}
