// client.js: the ONLY way the UI talks to the OpenCV worker (protocol v1).
// The main thread never calls cv.* and never calls worker.postMessage directly.
// Owner: webassembly-expert. Protocol: docs/design/worker-protocol.md.

export const PROTOCOL_VERSION = 1;

/** Error with a machine-readable `code` (see the protocol note for the list). */
export class VisionError extends Error {
  constructor(code, message, { jobId = null, fatal = false } = {}) {
    super(message);
    this.name = 'VisionError';
    this.code = code;
    this.jobId = jobId;
    this.fatal = fatal;
  }
}

/**
 * Create the one vision client for the session (call it once, when the app starts).
 *
 * @param {URL|string} workerUrl  classic worker script
 * @param {object} [options]
 * @param {number} [options.loadTimeoutMs=90000]  whole-load timeout (download + compile + init)
 * @param {boolean} [options.autoRecover=true]    terminate + recreate the worker after a crash
 * @param {number} [options.maxRecoveries=2]      automatic recoveries per session before giving up
 * @param {(status:string, detail?:object) => void} [options.onStatus]
 *        'loading' | 'ready' | 'recovering' | 'failed' | 'terminated'
 * @param {(err:VisionError) => void} [options.onError]  init-error, crash, messageerror
 */
export function createVisionClient(workerUrl = new URL('../worker/cv-worker.js', import.meta.url), options = {}) {
  const { loadTimeoutMs = 90000, autoRecover = true, maxRecoveries = 2, onStatus, onError } = options;

  let worker = null;
  let status = 'loading';
  let nextJobId = 1;
  let recoveries = 0;
  let readyPromise = null;
  let resolveReady = null;
  let rejectReady = null;
  let loadTimer = null;
  let isReadySettled = false;    // the current worker has posted ready
  let currentImage = null;        // { width, height, buffer } private copy, replayed after recovery
  const pending = new Map();      // jobId → { resolve, reject, channel }
  const channels = new Map();     // channel → { inFlight: jobId|null, queued: {…}|null }
  const statusListeners = new Set(onStatus ? [onStatus] : []);
  const errorListeners = new Set(onError ? [onError] : []);

  function setStatus(next, detail) {
    status = next;
    for (const fn of statusListeners) { try { fn(next, detail); } catch (e) { console.error(e); } }
  }
  function emitError(err) {
    if (errorListeners.size === 0) console.error('[vision]', err);
    for (const fn of errorListeners) { try { fn(err); } catch (e) { console.error(e); } }
  }

  function rejectAllPending(err) {
    for (const [, p] of pending) p.reject(err);
    pending.clear();
    for (const [, ch] of channels) {
      if (ch.queued) ch.queued.reject(err);
      ch.inFlight = null; ch.queued = null;
    }
  }

  function startWorker() {
    readyPromise = new Promise((res, rej) => { resolveReady = res; rejectReady = rej; });
    readyPromise.catch(() => {});   // avoid unhandled-rejection noise; callers still see the rejection
    if (status !== 'recovering') setStatus('loading');

    worker = new Worker(workerUrl);  // classic: NO { type: 'module' }
    worker.onmessage = onMessage;
    worker.onerror = (event) => {
      event.preventDefault();
      crash(new VisionError('crashed', `Worker error: ${event.message || 'unknown error'}`, { fatal: true }));
    };
    worker.onmessageerror = () => {
      emitError(new VisionError('messageerror', 'A worker message could not be deserialized'));
    };
    clearTimeout(loadTimer);
    loadTimer = setTimeout(() => {
      initFailed(new VisionError('init-error', `The vision engine did not load within ${loadTimeoutMs} ms`, { fatal: true }));
    }, loadTimeoutMs);

    if (currentImage) {
      // Replay the current image first; FIFO order guarantees it runs before any later job.
      const copy = currentImage.buffer.slice(0);
      post({ type: 'set-image', jobId: nextJobId++, width: currentImage.width, height: currentImage.height, buffer: copy }, [copy]);
    }
  }

  function initFailed(err) {
    clearTimeout(loadTimer);
    if (worker) { worker.terminate(); worker = null; }
    rejectReady(err);
    rejectAllPending(err);
    setStatus('failed', { message: err.message });
    emitError(err);
  }

  function crash(err) {
    if (status === 'loading' || (status === 'recovering' && !isReadySettled)) {
      initFailed(new VisionError('init-error', err.message, { fatal: true }));
      return;
    }
    rejectAllPending(err);
    emitError(err);
    if (autoRecover && recoveries < maxRecoveries) {
      recoveries++;
      recover();
    } else {
      if (worker) { worker.terminate(); worker = null; }
      setStatus('failed', { message: err.message });
    }
  }

  function onMessage(event) {
    const msg = event.data;
    if (!msg || typeof msg !== 'object') return;
    switch (msg.type) {
      case 'ready':
        clearTimeout(loadTimer);
        isReadySettled = true;
        if (msg.protocol !== undefined && msg.protocol !== PROTOCOL_VERSION) {
          console.warn(`[vision] worker protocol ${msg.protocol}, client protocol ${PROTOCOL_VERSION}`);
        }
        resolveReady({ ms: msg.ms });
        setStatus('ready', { ms: msg.ms });
        return;
      case 'init-error':
        initFailed(new VisionError('init-error', msg.message, { fatal: true }));
        return;
      case 'result':
      case 'error': {
        if (msg.jobId === null || msg.jobId === undefined) {
          if (msg.fatal) crash(new VisionError(msg.code || 'fatal', msg.message, { fatal: true }));
          return;
        }
        const p = pending.get(msg.jobId);
        if (p) {
          pending.delete(msg.jobId);
          if (msg.type === 'result') p.resolve(msg);
          else p.reject(new VisionError(msg.code || 'error', msg.message, { jobId: msg.jobId, fatal: Boolean(msg.fatal) }));
        }
        if (msg.fatal) crash(new VisionError(msg.code || 'fatal', msg.message, { fatal: true }));
        return;
      }
      default:
    }
  }

  function post(message, transfer = []) {
    worker.postMessage(message, transfer);
  }

  function unavailable() {
    return new VisionError(status === 'terminated' ? 'terminated' : 'unavailable', 'The vision engine is not available');
  }

  /** Raw request: always resolves with the result message (or rejects with VisionError). */
  function request(type, payload = {}, transfer = []) {
    if (!worker) return Promise.reject(unavailable());
    const jobId = nextJobId++;
    return new Promise((resolve, reject) => {
      pending.set(jobId, { resolve, reject });
      try { post({ ...payload, type, jobId }, transfer); } catch (err) {
        pending.delete(jobId);
        reject(new VisionError('bad-request', String(err && err.message ? err.message : err), { jobId }));
      }
    });
  }

  /**
   * Latest-wins request on a channel. At most ONE job per channel is in flight; newer calls
   * replace the queued one. Superseded calls resolve `null`; the newest resolves with its result.
   */
  function latest(channel, type, payload = {}, transfer = []) {
    if (!worker) return Promise.reject(unavailable());
    let ch = channels.get(channel);
    if (!ch) { ch = { inFlight: null, queued: null, newest: 0 }; channels.set(channel, ch); }
    const ticket = ++ch.newest;
    return new Promise((resolve, reject) => {
      const job = { ticket, type, payload, transfer, resolve, reject };
      if (ch.queued) ch.queued.resolve(null);       // a newer call supersedes the queued one
      ch.queued = job;
      pump(channel, ch);
    });
  }

  function pump(channel, ch) {
    if (ch.inFlight !== null || !ch.queued || !worker) return;
    const job = ch.queued;
    ch.queued = null;
    ch.inFlight = job.ticket;
    request(job.type, job.payload, job.transfer).then(
      (result) => { settle(channel, ch, job); job.resolve(job.ticket === ch.newest ? result : null); },
      (err) => { settle(channel, ch, job); if (job.ticket === ch.newest) job.reject(err); else job.resolve(null); },
    );
  }
  function settle(channel, ch, job) {
    if (ch.inFlight === job.ticket) ch.inFlight = null;
    pump(channel, ch);
  }

  /**
   * Manual restart (the Retry button): terminate and recreate the worker (frees the whole Wasm
   * heap) and replay the current image. A manual restart is not counted and gives automatic
   * recovery its full budget again (docs/design/worker-protocol.md §6.3).
   */
  function restart() {
    if (status === 'terminated') return readyPromise;
    recoveries = 0;
    return recover();
  }

  /** Automatic recovery after a crash (counted against maxRecoveries by the caller). */
  function recover() {
    if (status === 'terminated') return readyPromise;
    if (worker) { worker.terminate(); worker = null; }
    rejectAllPending(new VisionError('restarted', 'The vision engine was restarted'));
    isReadySettled = false;
    setStatus('recovering');
    startWorker();
    return readyPromise;
  }

  function terminate() {
    clearTimeout(loadTimer);
    if (worker) { worker.terminate(); worker = null; }
    const err = new VisionError('terminated', 'The vision engine was shut down');
    if (!isReadySettled) rejectReady(err);
    rejectAllPending(err);
    currentImage = null;
    setStatus('terminated');
  }

  // ---- convenience API for the steps (each is latest-wins on its own channel) ----
  const strip = (r) => { if (!r) return r; const { type, jobId, kind, ...rest } = r; return rest; };

  /**
   * Steps 1–2 (and step 4's fixed pixel): [r,g,b] → { rgb, bgr, hsv } or null if superseded.
   * `channel` isolates callers that must not supersede each other (for example step 4 uses
   * { channel: 'step4-pixel' } so a late step-2 slider frame cannot turn its one-off call into null).
   */
  const convertPixel = (rgb, { channel = 'convert-pixel' } = {}) => latest(channel, 'convert-pixel', { rgb }).then(strip);
  /** Step 3: [h,s,v] → { hsv, rgb, bgr } or null. */
  const hsvToColor = (hsv) => latest('hsv-to-color', 'hsv-to-color', { hsv }).then(strip);
  /** Step 4: → { checks:{h,s,v}, pass, maskValue } or null. */
  const thresholdPixel = (hsv, lower, upper) => latest('threshold-pixel', 'threshold-pixel', { hsv, lower, upper }).then(strip);

  /**
   * Step 5: send the image once. Accepts ImageData or { width, height, buffer|data }.
   * The client keeps a private copy (for recovery) and TRANSFERS the caller's buffer, so the
   * caller's ArrayBuffer is empty afterwards (pass { transfer:false } to keep it).
   */
  function setImage(image, { transfer = true } = {}) {
    const width = image.width;
    const height = image.height;
    const view = image.data ? image.data : (image.buffer instanceof ArrayBuffer ? new Uint8Array(image.buffer) : null);
    if (!view || !Number.isInteger(width) || !Number.isInteger(height)) {
      return Promise.reject(new VisionError('bad-request', 'setImage needs ImageData or { width, height, buffer }'));
    }
    const source = view.buffer;
    if (view.byteOffset !== 0 || view.byteLength !== source.byteLength) {
      return Promise.reject(new VisionError('bad-request', 'Image data must own its whole ArrayBuffer'));
    }
    // The recovery copy becomes the replayed image only once the worker accepted it. If the
    // worker crashes while loading it, recovery replays the PREVIOUS image, which is still what
    // the UI shows (the UI commits its own state only when setImage resolves).
    const candidate = { width, height, buffer: source.slice(0) };
    const buffer = transfer ? source : source.slice(0);
    // A new image supersedes any threshold still queued for the old one.
    const ch = channels.get('threshold-image');
    if (ch && ch.queued) { ch.queued.resolve(null); ch.queued = null; ch.newest++; }
    return request('set-image', { width, height, buffer }, [buffer]).then(
      (r) => { if (status !== 'terminated') currentImage = candidate; return strip(r); },
      (err) => {
        // A non-fatal worker error (bad-request, opencv, internal) means the worker dropped its
        // image (cv-worker.js sets image = null first), so there is nothing valid to replay.
        if (err && !err.fatal && !['restarted', 'terminated', 'unavailable'].includes(err.code)) currentImage = null;
        throw err;
      },
    );
  }

  /** Step 5: → { mask:Uint8Array, isolated:Uint8ClampedArray, width, height, selected, total, coverage } or null. */
  function threshold(lower, upper) {
    return latest('threshold-image', 'threshold-image', { lower, upper }).then((r) => (r && {
      mask: new Uint8Array(r.maskBuffer),
      isolated: new Uint8ClampedArray(r.isolatedBuffer),
      width: r.width, height: r.height, selected: r.selected, total: r.total, coverage: r.coverage,
    }));
  }

  /** Free the cached image Mats in the worker (for "Reset app data" / leaving step 5). */
  function clearImage() {
    currentImage = null;
    return request('clear-image').then(strip);
  }

  /** Diagnostics for QA: { heapBytes, hasImage } (cv.HEAPU8.length in the worker). */
  const stats = () => request('stats').then(strip);

  startWorker();

  return {
    get ready() { return readyPromise; },
    get status() { return status; },
    request, latest, stats, terminate, restart,
    convertPixel, hsvToColor, thresholdPixel, setImage, threshold, clearImage,
    onStatus(fn) { statusListeners.add(fn); return () => statusListeners.delete(fn); },
    onError(fn) { errorListeners.add(fn); return () => errorListeners.delete(fn); },
  };
}
