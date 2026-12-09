// Slider updates: throttle to one request per animation frame, tag each with a jobId,
// and ignore results older than the latest request (docs/02 §2.5, worker-messaging skill).
// Run: node knowledge/frontend-engineer/examples/02-latest-wins-throttle.mjs

export function createLatestWins({ send, onResult, raf = globalThis.requestAnimationFrame }) {
  let latestSent = 0;
  let nextId = 1;
  let pending = null;      // most recent value waiting for the next frame
  let scheduled = false;

  function flush() {
    scheduled = false;
    if (pending === null) return;
    const jobId = nextId++;
    latestSent = jobId;
    send({ jobId, ...pending });
    pending = null;
  }
  return {
    request(params) {                 // call on every 'input' event
      pending = params;
      if (!scheduled) { scheduled = true; raf(flush); }
    },
    receive(result) {                 // call from worker.onmessage
      if (result.jobId < latestSent) return false;   // stale: a newer request exists
      onResult(result);
      return true;
    },
  };
}

// ---- self-test with a fake animation-frame queue ----
let failures = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };

const frames = [];
const raf = (fn) => frames.push(fn);
const runFrame = () => { const fs = frames.splice(0); fs.forEach((f) => f()); };
const sent = [];
const shown = [];
const lw = createLatestWins({ send: (m) => sent.push(m), onResult: (r) => shown.push(r.jobId), raf });

for (let h = 0; h <= 30; h++) lw.request({ lower: [h, 100, 100] });   // 31 input events in one frame
runFrame();
check('31 input events in one frame → 1 request', sent.length === 1);
check('the request carries the LAST slider value', sent[0].lower[0] === 30, `H=${sent[0].lower[0]}`);

lw.request({ lower: [40, 100, 100] }); runFrame();
lw.request({ lower: [50, 100, 100] }); runFrame();
check('one request per frame afterwards', sent.length === 3, sent.map((s) => s.jobId).join(','));

// Results arrive out of order: 3 (newest) first, then stale 1 and 2.
check('newest result (job 3) is shown', lw.receive({ jobId: 3 }) === true);
check('stale result (job 1) is ignored', lw.receive({ jobId: 1 }) === false);
check('stale result (job 2) is ignored', lw.receive({ jobId: 2 }) === false);
check('only job 3 reached the screen', shown.join() === '3');
runFrame();
check('no request is sent when nothing changed', sent.length === 3);
process.exit(failures ? 1 : 0);
