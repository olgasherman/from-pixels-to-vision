/*
 * processing.js: pure color-processing functions for the OpenCV.js worker.
 * Owner: opencv-js-expert (Iris). Loaded by cv-worker.js with importScripts,
 * AFTER OpenCV.js has initialized. CLASSIC script: no import/export, no
 * postMessage, no DOM, no cv.imread/cv.imshow.
 *
 * Units (OpenCV 8-bit): H 0-179 (half-degrees), S 0-255, V 0-255.
 * Display units: degrees = H x 2, percent = S or V / 255 x 100.
 *
 * Channel order: browser pixels are RGBA. BGR is shown via COLOR_RGBA2BGR.
 * HSV is computed via COLOR_RGBA2RGB -> COLOR_RGB2HSV (never BGR2HSV on RGB data).
 *
 * Threshold rule (team decision, steps 4 and 5): bounds are inclusive.
 *   - If lower[0] > upper[0], hue wraps: H >= lower[0] OR H <= upper[0]
 *     (OpenCV: two inRange passes combined with bitwise_or).
 *   - For S and V, min > max selects nothing.
 *
 * Memory: every per-job Mat is deleted in try/finally. The only long-lived Mats
 * are state.rgba and state.hsv (one image at a time), freed by setImage (on a new
 * image) and clearImage. All returned data is copied out of the Wasm heap.
 */
(function () {
  'use strict';

  const H_MAX = 179;
  const SV_MAX = 255;

  // ---- validation helpers (pure JS) ----

  function toByte(value, max, label) {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 0 || n > max) {
      throw new RangeError(`${label} must be an integer 0-${max}, got ${value}`);
    }
    return n;
  }

  function toRgb(rgb) {
    if (!rgb || rgb.length !== 3) throw new TypeError('rgb must be [r, g, b]');
    return [toByte(rgb[0], 255, 'R'), toByte(rgb[1], 255, 'G'), toByte(rgb[2], 255, 'B')];
  }

  function toHsv(hsv, label) {
    if (!hsv || hsv.length !== 3) throw new TypeError(`${label} must be [h, s, v]`);
    return [
      toByte(hsv[0], H_MAX, `${label} H`),
      toByte(hsv[1], SV_MAX, `${label} S`),
      toByte(hsv[2], SV_MAX, `${label} V`),
    ];
  }

  // The inclusive hue ranges a rule selects, as [lo, hi] pairs within 0-179.
  // Wrap (lower > upper) splits into [lower, 179] and [0, upper].
  function hueRanges(lowerH, upperH) {
    return lowerH > upperH ? [[lowerH, H_MAX], [0, upperH]] : [[lowerH, upperH]];
  }

  // ---- steps 1-2: one RGB pixel -> RGB, BGR, HSV ----

  function convertPixel(cv, rgbIn) {
    const rgb = toRgb(rgbIn);
    let rgba = null, bgr = null, rgb3 = null, hsv = null;
    try {
      rgba = new cv.Mat(1, 1, cv.CV_8UC4);            // browser pixels are RGBA
      rgba.data.set([rgb[0], rgb[1], rgb[2], 255]);
      bgr = new cv.Mat();
      cv.cvtColor(rgba, bgr, cv.COLOR_RGBA2BGR);      // shown in step 1
      rgb3 = new cv.Mat();
      cv.cvtColor(rgba, rgb3, cv.COLOR_RGBA2RGB);     // drop alpha first
      hsv = new cv.Mat();
      cv.cvtColor(rgb3, hsv, cv.COLOR_RGB2HSV);       // RGB data -> RGB2HSV
      return {
        rgb,
        bgr: Array.from(bgr.data),                    // copy out of the heap
        hsv: Array.from(hsv.data),
      };
    } finally {
      for (const m of [rgba, bgr, rgb3, hsv]) if (m) m.delete();
    }
  }

  // ---- step 3: one HSV color -> RGB and BGR ----

  function hsvToColor(cv, hsvIn) {
    const hsv = toHsv(hsvIn, 'hsv');
    let src = null, rgb = null;
    try {
      src = new cv.Mat(1, 1, cv.CV_8UC3);
      src.data.set(hsv);
      rgb = new cv.Mat();
      cv.cvtColor(src, rgb, cv.COLOR_HSV2RGB);
      const out = Array.from(rgb.data);               // copy out of the heap
      return { hsv, rgb: out, bgr: [out[2], out[1], out[0]] };
    } finally {
      if (src) src.delete();
      if (rgb) rgb.delete();
    }
  }

  // ---- step 4: one fixed HSV pixel against a rule (pure JS, same rule as OpenCV path) ----

  function thresholdPixel(hsvIn, lowerIn, upperIn) {
    const [h, s, v] = toHsv(hsvIn, 'pixel');
    const lower = toHsv(lowerIn, 'lower');
    const upper = toHsv(upperIn, 'upper');
    const checks = {
      h: hueRanges(lower[0], upper[0]).some(([lo, hi]) => h >= lo && h <= hi),
      s: s >= lower[1] && s <= upper[1],              // min > max -> always false
      v: v >= lower[2] && v <= upper[2],
    };
    const pass = checks.h && checks.s && checks.v;
    return { checks, pass, maskValue: pass ? 255 : 0 };
  }

  // ---- step 5: cache one image (RGBA + HSV Mats) ----

  function clearImage(cv, state) {
    if (state.rgba) { state.rgba.delete(); state.rgba = null; }
    if (state.hsv) { state.hsv.delete(); state.hsv = null; }
    state.width = 0;
    state.height = 0;
  }

  function setImage(cv, state, width, height, rgbaArrayBuffer) {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
      throw new RangeError(`invalid image size ${width}x${height}`);
    }
    const bytes = rgbaArrayBuffer instanceof ArrayBuffer
      ? new Uint8ClampedArray(rgbaArrayBuffer)
      : new Uint8ClampedArray(rgbaArrayBuffer.buffer, rgbaArrayBuffer.byteOffset, rgbaArrayBuffer.byteLength);
    if (bytes.length !== width * height * 4) {
      throw new RangeError(`RGBA buffer has ${bytes.length} bytes, expected ${width * height * 4}`);
    }
    clearImage(cv, state);                            // free the previous image first
    let rgba = null, rgb = null, hsv = null;
    try {
      rgba = cv.matFromImageData({ width, height, data: bytes }); // copies into the heap, CV_8UC4
      rgb = new cv.Mat();
      cv.cvtColor(rgba, rgb, cv.COLOR_RGBA2RGB);
      hsv = new cv.Mat();
      cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);
      state.rgba = rgba;
      state.hsv = hsv;
      state.width = width;
      state.height = height;
      rgba = null;                                    // ownership moved to state
      hsv = null;
      return { width, height, total: width * height };
    } finally {
      if (rgb) rgb.delete();
      if (rgba) rgba.delete();                        // only on failure
      if (hsv) hsv.delete();
    }
  }

  // ---- step 5: threshold the cached image ----

  function thresholdImage(cv, state, lowerIn, upperIn) {
    if (!state.hsv || !state.rgba) throw new Error('no image set: call setImage first');
    const lower = toHsv(lowerIn, 'lower');
    const upper = toHsv(upperIn, 'upper');
    const { rgba, hsv } = state;
    const rows = hsv.rows, cols = hsv.cols;
    const owned = [];                                 // every per-job Mat, deleted in finally
    const track = (m) => { owned.push(m); return m; };
    try {
      let mask = null;
      for (const [hLo, hHi] of hueRanges(lower[0], upper[0])) {
        // Full-size bound Mats: the verified pattern (official inRange example).
        const lo = track(new cv.Mat(rows, cols, hsv.type(), [hLo, lower[1], lower[2], 0]));
        const hi = track(new cv.Mat(rows, cols, hsv.type(), [hHi, upper[1], upper[2], 0]));
        const part = track(new cv.Mat());
        cv.inRange(hsv, lo, hi, part);                // CV_8UC1, 255 selected, inclusive
        if (mask === null) mask = part;
        else cv.bitwise_or(mask, part, mask);         // hue wrap: union of both ranges
      }
      const isolated = track(cv.Mat.zeros(rows, cols, cv.CV_8UC4)); // unselected -> 0,0,0,0
      cv.bitwise_and(rgba, rgba, isolated, mask);
      const selected = cv.countNonZero(mask);
      const total = rows * cols;
      // Copy out of the Wasm heap after the last cv.* call.
      return {
        mask: new Uint8Array(mask.data),
        isolated: new Uint8ClampedArray(isolated.data),
        selected,
        total,
        coverage: (selected / total) * 100,
      };
    } finally {
      for (const m of owned) m.delete();
    }
  }

  self.Processing = Object.freeze({
    convertPixel,
    hsvToColor,
    thresholdPixel,
    setImage,
    thresholdImage,
    clearImage,
  });
})();
