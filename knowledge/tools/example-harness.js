// Tiny reporting helper shared by the browser examples in knowledge/*/examples/.
// A page calls check(...) for each assertion and finish() at the end.
// The results appear on the page and in window.__example, which run-examples.mjs reads.
const __checks = [];

export function check(name, pass, detail = '') {
  __checks.push({ name, pass: Boolean(pass), detail: String(detail) });
}

export function finish(extra = {}) {
  const pass = __checks.every((c) => c.pass);
  window.__example = { done: true, pass, checks: __checks, ...extra };
  const out = document.getElementById('out') || document.body.appendChild(document.createElement('pre'));
  out.textContent = __checks.map((c) => `${c.pass ? 'PASS' : 'FAIL'}  ${c.name}${c.detail ? '  (' + c.detail + ')' : ''}`).join('\n');
}

export async function run(fn) {
  try {
    await fn();
  } catch (e) {
    check('example ran without throwing', false, e && e.stack ? e.stack.split('\n')[0] : e);
  }
  finish();
}

// Promise-based request/response over a worker, used by the OpenCV examples.
export function workerClient(worker) {
  let nextId = 1;
  const pending = new Map();
  worker.onmessage = (e) => {
    const { jobId } = e.data;
    if (pending.has(jobId)) { pending.get(jobId)(e.data); pending.delete(jobId); }
  };
  return (msg, transfer = []) => new Promise((resolve) => {
    const jobId = nextId++;
    pending.set(jobId, resolve);
    worker.postMessage({ ...msg, jobId }, transfer);
  });
}

export function waitForReady(worker, timeoutMs = 60000) {
  return new Promise((resolve, reject) => {
    const t0 = performance.now();
    const timer = setTimeout(() => reject(new Error('worker not ready in time')), timeoutMs);
    worker.addEventListener('message', function onMsg(e) {
      if (e.data.type === 'ready' || e.data.type === 'init-error') {
        clearTimeout(timer);
        worker.removeEventListener('message', onMsg);
        resolve({ ...e.data, ms: Math.round(performance.now() - t0) });
      }
    });
  });
}
