// The recommended loader (docs/02 §2.4): a CLASSIC worker that loads OpenCV.js once,
// reports ready / init-error, and queues jobs that arrive before the runtime is ready.
let ready = false;
let initCalls = 0;
const queue = [];
const t0 = performance.now();

self.Module = {                       // must exist BEFORE importScripts runs
  onRuntimeInitialized() {
    initCalls++;
    ready = true;
    self.postMessage({ type: 'ready', initMs: Math.round(performance.now() - t0) });
    while (queue.length) handle(queue.shift());
  },
};

try {
  importScripts('/vendor/opencv-4.13.0.js');
} catch (err) {
  self.postMessage({ type: 'init-error', message: String(err) });
}

function handle(msg) {
  if (msg.type === 'probe') {
    self.postMessage({
      jobId: msg.jobId,
      type: 'result',
      initCalls,
      cvIsPromise: cv instanceof Promise,
      cvHasThen: typeof cv.then === 'function',
      matWorks: (() => { const m = new cv.Mat(2, 2, cv.CV_8UC1); const ok = m.rows === 2; m.delete(); return ok; })(),
      imreadNeedsDom: (() => { try { cv.imread('x'); return false; } catch (e) { return /document/.test(String(e)); } })(),
    });
  }
}

self.onmessage = (e) => {
  if (!ready) { queue.push(e.data); return; }   // jobs sent during loading are not lost
  handle(e.data);
};
