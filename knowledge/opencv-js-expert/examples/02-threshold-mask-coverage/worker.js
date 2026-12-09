// Classic worker: HSV thresholding of a whole image (learning step 5) with the
// pipeline from docs/01 §1.6. The HSV Mat is cached between threshold requests.
self.Module = { onRuntimeInitialized() { self.postMessage({ type: 'ready' }); } };
try { importScripts('/vendor/opencv-4.13.0.js'); }
catch (err) { self.postMessage({ type: 'init-error', message: String(err) }); }

let current = null; // { rgba, hsv } long-lived Mats owned by this module

function freeCurrent() {
  if (current) { current.rgba.delete(); current.hsv.delete(); current = null; }
}

function setImage(width, height, buffer) {
  freeCurrent();
  let rgb = null;
  const rgba = cv.matFromImageData({ width, height, data: new Uint8ClampedArray(buffer) }); // RGBA, CV_8UC4
  try {
    rgb = new cv.Mat(); cv.cvtColor(rgba, rgb, cv.COLOR_RGBA2RGB);
    const hsv = new cv.Mat(); cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);
    current = { rgba, hsv };
  } catch (e) { rgba.delete(); throw e; }
  finally { if (rgb) rgb.delete(); }
}

// lower/upper are [h, s, v] in OpenCV units (H 0–179, S/V 0–255).
// wrap = second range for red hue wrap-around, e.g. { lower:[170,..], upper:[179,..] }.
function thresholdImage(lower, upper, wrap) {
  const { rgba, hsv } = current;
  let lo = null, hi = null, mask = null, lo2 = null, hi2 = null, mask2 = null, isolated = null;
  try {
    lo = new cv.Mat(hsv.rows, hsv.cols, hsv.type(), [...lower, 0]);  // full-size bounds, as in the official example
    hi = new cv.Mat(hsv.rows, hsv.cols, hsv.type(), [...upper, 0]);
    mask = new cv.Mat();
    cv.inRange(hsv, lo, hi, mask);                                       // CV_8UC1: 255 selected, 0 not
    if (wrap) {
      lo2 = new cv.Mat(hsv.rows, hsv.cols, hsv.type(), [...wrap.lower, 0]);
      hi2 = new cv.Mat(hsv.rows, hsv.cols, hsv.type(), [...wrap.upper, 0]);
      mask2 = new cv.Mat();
      cv.inRange(hsv, lo2, hi2, mask2);
      cv.bitwise_or(mask, mask2, mask);
    }
    isolated = cv.Mat.zeros(rgba.rows, rgba.cols, cv.CV_8UC4);           // start from transparent black
    cv.bitwise_and(rgba, rgba, isolated, mask);
    const selected = cv.countNonZero(mask);
    const total = mask.rows * mask.cols;
    // Copy out of the Wasm heap right before posting (docs/02 §2.2).
    const maskCopy = new Uint8Array(mask.data);
    const isolatedCopy = new Uint8ClampedArray(isolated.data);
    return {
      maskType: mask.type() === cv.CV_8UC1,
      maskValues: [...new Set(maskCopy)].sort((a, b) => a - b),
      selected, total, coverage: (selected / total) * 100,
      maskBuffer: maskCopy.buffer, isolatedBuffer: isolatedCopy.buffer,
    };
  } finally {
    for (const m of [lo, hi, mask, lo2, hi2, mask2, isolated]) if (m) m.delete();
  }
}

self.onmessage = (e) => {
  const { jobId, type } = e.data;
  try {
    if (type === 'set-image') {
      setImage(e.data.width, e.data.height, e.data.buffer);
      self.postMessage({ jobId, type: 'result' });
    } else if (type === 'threshold-image') {
      const r = thresholdImage(e.data.lower, e.data.upper, e.data.wrap);
      self.postMessage({ jobId, type: 'result', ...r }, [r.maskBuffer, r.isolatedBuffer]);
    }
  } catch (err) {
    self.postMessage({ jobId, type: 'error', message: String(err) });
  }
};
