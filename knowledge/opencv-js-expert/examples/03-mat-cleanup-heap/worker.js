// Classic worker: shows why every cv.Mat needs delete(). Runs the same job with and
// without cleanup and reports the Wasm heap size (cv.HEAPU8.length) after each batch.
self.Module = { onRuntimeInitialized() { self.postMessage({ type: 'ready' }); } };
try { importScripts('/vendor/opencv-4.13.0.js'); }
catch (err) { self.postMessage({ type: 'init-error', message: String(err) }); }

const SIZE = 512; // 512×512 RGBA ≈ 1 MiB per Mat

function jobWithCleanup() {
  let rgba = null, rgb = null, hsv = null;
  try {
    rgba = new cv.Mat(SIZE, SIZE, cv.CV_8UC4, [255, 0, 0, 255]);
    rgb = new cv.Mat(); cv.cvtColor(rgba, rgb, cv.COLOR_RGBA2RGB);
    hsv = new cv.Mat(); cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);
    return hsv.data[0];
  } finally {
    if (rgba) rgba.delete(); if (rgb) rgb.delete(); if (hsv) hsv.delete();
  }
}

function jobThatLeaks() {          // ✗ never do this: three Mats are never freed
  const rgba = new cv.Mat(SIZE, SIZE, cv.CV_8UC4, [255, 0, 0, 255]);
  const rgb = new cv.Mat(); cv.cvtColor(rgba, rgb, cv.COLOR_RGBA2RGB);
  const hsv = new cv.Mat(); cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);
  return hsv.data[0];
}

function jobThatThrows() {          // cleanup still runs when an error is thrown mid-job
  let rgba = null, out = null;
  try {
    rgba = new cv.Mat(SIZE, SIZE, cv.CV_8UC4, [0, 0, 0, 255]);
    out = new cv.Mat();
    cv.cvtColor(new cv.Mat(), out, cv.COLOR_RGB2HSV); // empty input → OpenCV throws
  } finally {
    if (rgba) rgba.delete(); if (out) out.delete();
  }
}

self.onmessage = (e) => {
  const { jobId, mode, n } = e.data;
  const heapBefore = cv.HEAPU8.length;
  let thrown = 0, errorKind = null;
  for (let i = 0; i < n; i++) {
    if (mode === 'clean') jobWithCleanup();
    else if (mode === 'leak') jobThatLeaks();
    else {
      try { jobThatThrows(); } catch (err) { thrown++; errorKind = typeof err; }
    }
  }
  self.postMessage({
    jobId, heapBefore, heapAfter: cv.HEAPU8.length, thrown, errorKind,
    hasHeap: typeof cv.HEAPU8 !== 'undefined',
    symbolDisposeExists: typeof Symbol.dispose === 'symbol',
    matHasDispose: typeof Symbol.dispose === 'symbol' && typeof cv.Mat.prototype[Symbol.dispose] === 'function',
  });
};
