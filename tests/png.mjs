// Synthetic PNG encoder (node:zlib only). Pattern: knowledge/qa-test-engineer/examples/02 (tested).
import zlib from 'node:zlib';
function crc32(buf) { let c, crc = 0xffffffff; for (const b of buf) { c = (crc ^ b) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; } return (crc ^ 0xffffffff) >>> 0; }
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'ascii'), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); }
/** pixelAt(x, y) -> [r, g, b] */
export function encodePngRGB(width, height, pixelAt) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 2;
  const stride = 1 + width * 3; const raw = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) raw.set(pixelAt(x, y), y * stride + 1 + x * 3);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
/** 200x100: cols 0-49 green (25%), 50-129 orange (40%), 130-199 white (35%). Expected values are computed, not hard-coded. */
export const BANDS = { W: 200, H: 100, pixelAt: (x) => (x < 50 ? [0, 255, 0] : x < 130 ? [255, 128, 0] : [255, 255, 255]) };
export function countWhere(W, H, pixelAt, pred) { let n = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (pred(pixelAt(x, y))) n++; return n; }
