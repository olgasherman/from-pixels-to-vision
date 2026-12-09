// cv-worker.js: CLASSIC Web Worker (never { type: 'module' }: importScripts throws TypeError there).
// Loads OpenCV.js 4.13.0 once, then dispatches protocol v1 messages to self.Processing.*
// (processing.js, owned by opencv-js-expert). Protocol: docs/design/worker-protocol.md.
// Owner: webassembly-expert. Research: docs/02 §2.2–2.6, docs/05 §5.1–5.3.
'use strict';

const PROTOCOL_VERSION = 1;
const t0 = performance.now();

// Runtime-init timeout, counted from the moment both scripts have loaded (so a slow download
// does not trip it; the client has its own, longer, whole-load timeout). Tests may shorten it
// with ?initTimeoutMs=… on the worker URL.
const INIT_TIMEOUT_MS = (() => {
  const v = Number(new URL(self.location.href).searchParams.get('initTimeoutMs'));
  return Number.isFinite(v) && v > 0 ? v : 20000;
})();

let runtimeReady = false;   // Module.onRuntimeInitialized has fired
let scriptsLoaded = false;  // both importScripts calls returned
let ready = false;          // both of the above: jobs may run
let failed = false;         // init-error posted, or the runtime aborted
let initTimer = null;
const queue = [];           // jobs that arrived before ready

// The ONE owner of long-lived Mats. processing.js stores the cached RGBA/HSV Mats here
// (setImage) and deletes them (setImage on a new image, clearImage). Never replaced.
const state = {};
let image = null;           // { width, height } of the image in `state`, or null (tracked here, not read from state)

function fail(message) {
  if (failed) return;
  failed = true;
  ready = false;
  if (initTimer !== null) clearTimeout(initTimer);
  // Answer every queued job so no client promise hangs.
  while (queue.length) {
    const job = queue.shift();
    self.postMessage({ type: 'error', jobId: job.jobId, code: 'init-error', message });
  }
  self.postMessage({ type: 'init-error', message, protocol: PROTOCOL_VERSION });
}

function maybeReady() {
  if (failed || ready || !runtimeReady || !scriptsLoaded) return;
  if (typeof self.Processing !== 'object' || self.Processing === null) {
    fail('processing.js loaded but did not define self.Processing');
    return;
  }
  ready = true;
  if (initTimer !== null) clearTimeout(initTimer);
  self.postMessage({ type: 'ready', ms: Math.round(performance.now() - t0), protocol: PROTOCOL_VERSION });
  while (queue.length && ready) handle(queue.shift());
}

// Must exist BEFORE importScripts: the build reads the global Module when it runs (docs/02 §2.4).
self.Module = {
  onRuntimeInitialized() {
    runtimeReady = true;
    maybeReady();
  },
  onAbort(what) {
    // Emscripten abort (for example out of memory past the 1 GiB cap). The runtime is dead.
    const message = `OpenCV runtime aborted: ${String(what)}`;
    if (!ready) { fail(message); return; }
    failed = true;
    ready = false;
    self.postMessage({ type: 'error', jobId: null, code: 'fatal', fatal: true, message });
  },
};

self.onmessage = (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return;
  if (failed) {
    self.postMessage({ type: 'error', jobId: msg.jobId ?? null, code: 'not-ready', fatal: true, message: 'Vision engine is not available' });
    return;
  }
  if (!ready) { queue.push(msg); return; }   // jobs sent during loading are not lost
  handle(msg);
};

try {
  importScripts('../../vendor/opencv-4.13.0.js');   // relative to THIS worker file
  importScripts('./processing.js');
  scriptsLoaded = true;
  initTimer = setTimeout(() => fail(`OpenCV runtime did not initialize within ${INIT_TIMEOUT_MS} ms`), INIT_TIMEOUT_MS);
  maybeReady();   // in case onRuntimeInitialized already fired during importScripts
} catch (err) {
  fail(`${err && err.name ? err.name : 'Error'}: ${err && err.message ? err.message : String(err)}`);
}

// ---------- job handling ----------

class BadRequest extends Error {
  constructor(message, code = 'bad-request') { super(message); this.code = code; }
}

const isTriple = (a) => Array.isArray(a) && a.length === 3 && a.every((n) => Number.isInteger(n) && n >= 0 && n <= 255);
function needTriple(name, a) { if (!isTriple(a)) throw new BadRequest(`${name} must be [n, n, n] with integers 0–255`); }

// A result buffer must be a standalone ArrayBuffer, never the Wasm heap (transferring the heap
// would throw, and a heap view can be detached by Memory.grow). Copy if it is a view.
function standalone(view, Ctor) {
  if (view.byteOffset === 0 && view.byteLength === view.buffer.byteLength && view.buffer !== cv.HEAPU8.buffer) return view;
  return new Ctor(view);
}

function describeError(err) {
  if (typeof err === 'number') {
    // This build throws C++ exceptions as numeric pointers (knowledge/opencv-js-expert ex. 03);
    // it has no cv.exceptionFromPtr helper, so the number is all we can report.
    return { code: 'opencv', message: `OpenCV exception (pointer ${err})` };
  }
  if (err instanceof BadRequest) return { code: err.code, message: err.message };
  // processing.js validates its inputs with RangeError / TypeError (for example H > 179).
  if (err instanceof RangeError || err instanceof TypeError) return { code: 'bad-request', message: `${err.name}: ${err.message}` };
  const name = err && err.name ? err.name : 'Error';
  const message = err && err.message ? err.message : String(err);
  const fatal = (typeof WebAssembly !== 'undefined' && err instanceof WebAssembly.RuntimeError) || /abort|out of memory|OOM/i.test(message);
  return { code: fatal ? 'fatal' : 'internal', message: `${name}: ${message}`, fatal };
}

function handle(msg) {
  const { type, jobId } = msg;
  const P = self.Processing;
  try {
    switch (type) {
      case 'convert-pixel': {
        needTriple('rgb', msg.rgb);
        self.postMessage({ type: 'result', jobId, kind: type, ...P.convertPixel(cv, msg.rgb) });
        return;
      }
      case 'hsv-to-color': {
        needTriple('hsv', msg.hsv);
        self.postMessage({ type: 'result', jobId, kind: type, ...P.hsvToColor(cv, msg.hsv) });
        return;
      }
      case 'threshold-pixel': {
        needTriple('hsv', msg.hsv); needTriple('lower', msg.lower); needTriple('upper', msg.upper);
        self.postMessage({ type: 'result', jobId, kind: type, ...P.thresholdPixel(msg.hsv, msg.lower, msg.upper) });
        return;
      }
      case 'set-image': {
        const { width, height, buffer } = msg;
        if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) throw new BadRequest('width and height must be positive integers');
        if (!(buffer instanceof ArrayBuffer) || buffer.byteLength !== width * height * 4) {
          throw new BadRequest(`buffer must be an RGBA ArrayBuffer of width*height*4 = ${width * height * 4} bytes (got ${buffer && buffer.byteLength})`);
        }
        image = null;               // if setImage throws, treat the old image as gone too
        P.setImage(cv, state, width, height, buffer);
        image = { width, height };
        self.postMessage({ type: 'result', jobId, kind: type, width, height });
        return;
      }
      case 'threshold-image': {
        needTriple('lower', msg.lower); needTriple('upper', msg.upper);
        if (!image) throw new BadRequest('No image is loaded: send set-image first', 'no-image');
        const r = P.thresholdImage(cv, state, msg.lower, msg.upper);
        const mask = standalone(r.mask, Uint8Array);
        const isolated = standalone(r.isolated, Uint8ClampedArray);
        const { width, height } = image;
        self.postMessage({
          type: 'result', jobId, kind: type,
          maskBuffer: mask.buffer, isolatedBuffer: isolated.buffer,
          width, height, selected: r.selected, total: r.total, coverage: r.coverage,
        }, [mask.buffer, isolated.buffer]);
        return;
      }
      case 'clear-image': {
        image = null;
        P.clearImage(cv, state);
        self.postMessage({ type: 'result', jobId, kind: type });
        return;
      }
      case 'stats': {
        // Test/diagnostic reading for QA's soak test (wasm-memory-management skill).
        self.postMessage({ type: 'result', jobId, kind: type, heapBytes: cv.HEAPU8.length, hasImage: image !== null });
        return;
      }
      default:
        throw new BadRequest(`Unknown message type "${type}"`, 'unknown-type');
    }
  } catch (err) {
    const { code, message, fatal } = describeError(err);
    self.postMessage({ type: 'error', jobId, code, message, ...(fatal ? { fatal: true } : {}) });
    if (fatal) { failed = true; ready = false; }
  }
}
