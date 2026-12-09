// Classic worker: loads the official OpenCV.js 4.13.0 once and converts single pixels.
// Pattern from docs/01 §1.2 and docs/02 §2.4: define Module BEFORE importScripts.
self.Module = {
  onRuntimeInitialized() { self.postMessage({ type: 'ready' }); },
};
try {
  importScripts('/vendor/opencv-4.13.0.js'); // in the app: a path relative to the worker file
} catch (err) {
  self.postMessage({ type: 'init-error', message: String(err) });
}

// Learning steps 1–3: one RGB pixel → BGR and HSV (OpenCV 8-bit units).
function convertPixel(r, g, b) {
  let rgba = null, bgr = null, rgb = null, hsv = null, wrongHsv = null;
  try {
    rgba = new cv.Mat(1, 1, cv.CV_8UC4);          // browser pixels are RGBA
    rgba.data.set([r, g, b, 255]);
    bgr = new cv.Mat(); cv.cvtColor(rgba, bgr, cv.COLOR_RGBA2BGR);   // step 1: show BGR explicitly
    rgb = new cv.Mat(); cv.cvtColor(rgba, rgb, cv.COLOR_RGBA2RGB);   // drop alpha first
    hsv = new cv.Mat(); cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);     // correct code for RGB data
    wrongHsv = new cv.Mat(); cv.cvtColor(rgb, wrongHsv, cv.COLOR_BGR2HSV); // the classic bug, for teaching
    // Copy values out of the Wasm heap before the Mats are deleted.
    return {
      bgr: Array.from(bgr.data),
      hsv: Array.from(hsv.data),
      wrongHsv: Array.from(wrongHsv.data),
      types: { rgba: rgba.type() === cv.CV_8UC4, hsv: hsv.type() === cv.CV_8UC3 },
    };
  } finally {
    for (const m of [rgba, bgr, rgb, hsv, wrongHsv]) if (m) m.delete();
  }
}

self.onmessage = (e) => {
  const { jobId, r, g, b } = e.data;
  try {
    self.postMessage({ jobId, type: 'result', ...convertPixel(r, g, b) });
  } catch (err) {
    self.postMessage({ jobId, type: 'error', message: String(err) });
  }
};
