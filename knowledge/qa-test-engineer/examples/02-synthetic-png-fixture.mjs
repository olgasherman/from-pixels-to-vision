// QA example 02: build a synthetic PNG fixture in Node (no personal photos, exact known coverage),
// decode it in Chromium the way an upload is decoded, threshold it in the worker, and compare coverage.
// The PNG encoder uses only node:zlib (PNG spec: signature, IHDR, IDAT with filter byte 0, IEND, CRC-32).
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.EXAMPLES_BASE_URL;
if (!BASE) { console.log('FAIL EXAMPLES_BASE_URL is not set (run through run-examples.mjs)'); process.exit(1); }

let failures = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail !== '' ? ` (${detail})` : ''}`); if (!ok) failures++; };

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (const byte of buf) { c = (crc ^ byte) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
export function encodePngRGB(width, height, pixelAt) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit, color type 2 = truecolor RGB
  const raw = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 3)] = 0; // filter type: None
    for (let x = 0; x < width; x++) raw.set(pixelAt(x, y), y * (1 + width * 3) + 1 + x * 3);
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// Fixture: 200×100 — columns 0–49 pure green (25%), 50–129 orange (40%), 130–199 white (35%).
const W = 200, H = 100;
const pixelAt = (x) => (x < 50 ? [0, 255, 0] : x < 130 ? [255, 128, 0] : [255, 255, 255]);
const png = encodePngRGB(W, H, pixelAt);
// Expected coverage computed in Node from the same pixel function, not hard-coded.
const expected = { green: 0, orange: 0 };
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = pixelAt(x); if (p[1] === 255 && p[0] === 0) expected.green++; else if (p[0] === 255 && p[1] === 128) expected.orange++; }
const pct = (n) => (n / (W * H)) * 100;
check('PNG starts with the PNG signature', png.subarray(0, 8).toString('hex') === '89504e470d0a1a0a', `${png.length} bytes`);

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(`${BASE}/qa-test-engineer/examples/blank.html`);
  const r = await page.evaluate(async ({ b64, W, H }) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));   // like an upload
    const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    const rgba = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
    const w = new Worker('/opencv-js-expert/examples/02-threshold-mask-coverage/worker.js');
    let id = 0;
    const ask = (msg, transfer = []) => new Promise((resolve) => {
      const jobId = ++id;
      const on = (e) => { if (e.data.jobId === jobId) { w.removeEventListener('message', on); resolve(e.data); } };
      w.addEventListener('message', on);
      w.postMessage({ ...msg, jobId }, transfer);
    });
    await new Promise((resolve, reject) => w.addEventListener('message', (e) => {
      if (e.data.type === 'ready') resolve(); if (e.data.type === 'init-error') reject(new Error(e.data.message));
    }));
    await ask({ type: 'set-image', width: W, height: H, buffer: rgba.buffer }, [rgba.buffer]);
    const green = await ask({ type: 'threshold-image', lower: [50, 100, 100], upper: [70, 255, 255] });
    const orange = await ask({ type: 'threshold-image', lower: [10, 100, 100], upper: [20, 255, 255] });
    const white = await ask({ type: 'threshold-image', lower: [0, 0, 200], upper: [179, 30, 255] });
    w.terminate();
    return { size: [bitmap.width, bitmap.height], green: green.selected, orange: orange.selected, white: white.coverage, maskValues: green.maskValues };
  }, { b64: png.toString('base64'), W, H });

  check('PNG decodes in Chromium at the encoded size', r.size.join() === `${W},${H}`, r.size.join('×'));
  check('green range (H 50–70) selects exactly the green pixels', r.green === expected.green, `${pct(r.green).toFixed(1)}% vs expected ${pct(expected.green).toFixed(1)}%`);
  check('orange range (H 10–20) selects exactly the orange pixels', r.orange === expected.orange, `${pct(r.orange).toFixed(1)}% vs expected ${pct(expected.orange).toFixed(1)}%`);
  check('low-saturation, high-value range selects the white area', Math.abs(r.white - 35) < 1e-9, `${r.white.toFixed(1)}%`);
  check('mask is binary (only 0 and 255)', r.maskValues.join() === '0,255', r.maskValues.join());
} finally {
  await browser.close();
}
process.exit(failures ? 1 : 0);
