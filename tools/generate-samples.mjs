// Generates the two built-in sample scenes as PNG files. Zero dependencies (node:zlib only).
//   node tools/generate-samples.mjs            writes site/samples/fruit-table.png and autumn-garden.png
//   node tools/generate-samples.mjs --report   also prints coverage of the starting ranges (OpenCV 8-bit HSV maths)
//
// The scenes are drawn by this script: shaded spheres, leaves, soft shadows, gradients and mild noise.
// They are NOT camera photos. License: CC0-1.0 (see site/samples/README.md).
//
// Color contract (docs/reviews/iris-on-wren-copy.md, M5 and m1):
//   Fruit table   : green fruit H 54-68, S >= 120 (start range H 45-75, S 100-255, V 40-255); red apples at both ends of the hue circle (H ~0 and ~174);
//                   orange fruit; white plate and gray wall (low saturation); beige table (S < 80).
//   Autumn garden : orange foliage H 11-17, S >= 200, V >= 200 (lit areas); yellow foliage H 28 (all four palette entries);
//                   dark fence and trunk V <= 70; green bushes and grass; no brown/amber near the orange range.
import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const W = 1200;
const H = 800;
const OUT_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'site', 'samples');

// ---------- small math helpers ----------
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const norm3 = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };

function hash(ix, iy, seed) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1103515245)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vnoise(x, y, seed) {
  const ix = Math.floor(x); const iy = Math.floor(y);
  const fx = x - ix; const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx); const v = fy * fy * (3 - 2 * fy);
  return mix(mix(hash(ix, iy, seed), hash(ix + 1, iy, seed), u), mix(hash(ix, iy + 1, seed), hash(ix + 1, iy + 1, seed), u), v);
}
const fbm = (x, y, seed) => 0.5 * vnoise(x, y, seed) + 0.25 * vnoise(x * 2, y * 2, seed + 1) + 0.125 * vnoise(x * 4, y * 4, seed + 2) + 0.125 * vnoise(x * 8, y * 8, seed + 3);
const over = (dst, col, a) => { if (a > 0) { dst[0] = mix(dst[0], col[0], a); dst[1] = mix(dst[1], col[1], a); dst[2] = mix(dst[2], col[2], a); } };

const LIGHT = norm3([-0.45, -0.65, 0.62]);
const HALF = norm3([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);

// ---------- shaded sphere (fruit) ----------
function makeSphere(cx, cy, r, base, { seed = 1, texture = 0.05, gloss = 0.5, bounce = [228, 214, 193] } = {}) {
  return { cx, cy, r, base, seed, texture, gloss, bounce };
}
// Writes the sphere color into `out` and returns its coverage (0..1) at pixel (x, y).
function sampleSphere(s, x, y, out) {
  const dx = (x - s.cx) / s.r; const dy = (y - s.cy) / s.r;
  const d2 = dx * dx + dy * dy;
  if (d2 > 1.04) return 0;
  const dist = Math.sqrt(d2) * s.r;
  const alpha = clamp(s.r + 0.5 - dist);
  if (alpha <= 0) return 0;
  const nz = Math.sqrt(Math.max(0, 1 - d2));
  const diffuse = Math.max(0, dx * LIGHT[0] + dy * LIGHT[1] + nz * LIGHT[2]);
  let bright = (0.66 + 0.42 * diffuse) * (0.93 + 0.07 * nz);
  const tex = 1 + s.texture * ((fbm(x * 0.07, y * 0.07, s.seed) - 0.5) * 2 + (hash(x, y, s.seed) - 0.5) * 0.8);
  bright *= tex;
  const spec = Math.pow(Math.max(0, dx * HALF[0] + dy * HALF[1] + nz * HALF[2]), 46) * s.gloss;
  const bn = smooth(0.45, 1, dy) * 0.10;   // light bouncing up from the table
  for (let c = 0; c < 3; c++) {
    const lit = mix(s.base[c] * bright, s.bounce[c] * 0.82, bn);
    out[c] = mix(lit, 255, spec);
  }
  return alpha;
}

// ---------- rotated leaf ----------
function makeLeaf(cx, cy, len, wid, angle, base, seed = 3) {
  return { cx, cy, len, wid, ca: Math.cos(angle), sa: Math.sin(angle), base, seed, reach: len + 2 };
}
function sampleLeaf(l, x, y, out) {
  const px = x - l.cx; const py = y - l.cy;
  if (Math.abs(px) > l.reach || Math.abs(py) > l.reach) return 0;
  const u = (px * l.ca + py * l.sa) / l.len;        // along the leaf, -1..1
  const vpx = -px * l.sa + py * l.ca;               // across, in pixels
  if (Math.abs(u) >= 1) return 0;
  const w = l.wid * (1 - Math.pow(Math.abs(u), 1.7));
  const alpha = clamp(w - Math.abs(vpx) + 0.5);
  if (alpha <= 0) return 0;
  const across = vpx / Math.max(w, 1);
  let bright = 0.74 + 0.26 * (0.5 - 0.5 * across) + 0.06 * (1 - Math.abs(u));
  if (Math.abs(vpx) < 1.4) bright *= 0.8;           // midrib
  bright *= 1 + 0.05 * (hash(x, y, l.seed) - 0.5);
  for (let c = 0; c < 3; c++) out[c] = l.base[c] * bright;
  return alpha;
}

// ======================================================================================
// Scene 1: Fruit table
// ======================================================================================
function buildFruitScene() {
  const plate = { cx: 340, cy: 615, rx: 270, ry: 112 };
  const fruits = [
    // oranges on the plate (H ~15)
    makeSphere(305, 520, 84, [240, 128, 22], { seed: 11, texture: 0.045, gloss: 0.35 }),
    makeSphere(225, 590, 90, [241, 130, 22], { seed: 12, texture: 0.045, gloss: 0.35 }),
    makeSphere(390, 600, 94, [239, 126, 22], { seed: 13, texture: 0.045, gloss: 0.35 }),
    // red apples: H ~0, H ~174 (magenta-leaning red), H ~3
    makeSphere(690, 540, 96, [214, 34, 34], { seed: 21, texture: 0.04, gloss: 0.6 }),
    makeSphere(880, 585, 102, [205, 28, 62], { seed: 22, texture: 0.04, gloss: 0.6 }),
    makeSphere(760, 665, 92, [225, 45, 25], { seed: 23, texture: 0.04, gloss: 0.6 }),
    // green fruit: H ~55 and ~67
    makeSphere(1040, 545, 128, [70, 170, 50], { seed: 31, texture: 0.05, gloss: 0.4 }),
    makeSphere(1060, 690, 70, [45, 150, 70], { seed: 32, texture: 0.05, gloss: 0.45 }),
  ].sort((a, b) => (a.cy + a.r) - (b.cy + b.r));
  const leaves = [
    makeLeaf(800, 462, 95, 24, -0.55, [64, 160, 52], 41),
    makeLeaf(730, 455, 80, 20, -2.4, [52, 150, 62], 42),
    makeLeaf(940, 505, 85, 22, 0.3, [70, 165, 48], 43),
    makeLeaf(560, 640, 70, 18, 0.6, [55, 152, 58], 44),
  ];
  const horizon = (x) => 300 + 6 * Math.sin(x * 0.004);

  function tableAt(x, y) {
    const hz = horizon(x);
    const col = [0, 0, 0];
    // wall (neutral gray-white)
    const t = clamp(y / hz);
    const g = 236 - 20 * t + 7 * (1 - x / W) + (fbm(x * 0.004, y * 0.004, 1) - 0.5) * 8;
    const ao = 1 - 0.09 * smooth(hz - 70, hz, y);
    const wall = [g * ao, g * ao, (g - 2) * ao];
    // table (light warm wood, low saturation)
    const u = clamp((y - hz) / (H - hz));
    const grain = 1 + (vnoise(x * 0.012, y * 0.35, 7) - 0.5) * 0.05 + (vnoise(x * 0.004, y * 0.9, 8) - 0.5) * 0.03
      + 0.06 * Math.exp(-(((x - 420) / 700) ** 2 + ((y - 560) / 300) ** 2));
    const table = [mix(232, 212, u) * grain, mix(219, 196, u) * grain, mix(199, 176, u) * grain];
    const edge = smooth(hz - 1.5, hz + 1.5, y);
    for (let c = 0; c < 3; c++) col[c] = mix(wall[c], table[c], edge);
    return col;
  }

  return function render(x, y, col) {
    const base = tableAt(x, y);
    col[0] = base[0]; col[1] = base[1]; col[2] = base[2];
    // plate shadow on the table, then the plate
    const pdx = (x - plate.cx - 26) / (plate.rx * 1.1); const pdy = (y - plate.cy - 30) / (plate.ry * 1.16);
    const ps = 1 - 0.38 * (1 - smooth(0.62, 1.12, Math.hypot(pdx, pdy)));
    col[0] *= ps; col[1] *= ps; col[2] *= ps;
    const dx = (x - plate.cx) / plate.rx; const dy = (y - plate.cy) / plate.ry;
    const pd = Math.hypot(dx, dy);
    if (pd < 1.01) {
      const a = clamp((1 - pd) * plate.ry + 0.5);
      const rim = Math.pow(pd, 3);
      let v = 251 - 20 * rim - 7 * smooth(0.6, 0.66, pd) * (1 - smooth(0.66, 0.74, pd)) + 5 * (-dx * 0.3 - dy * 0.2);
      v += (fbm(x * 0.03, y * 0.03, 5) - 0.5) * 4;
      over(col, [v, v, v - 1.5], a);
    }
    // fruit shadows (on table and plate)
    let sh = 1;
    for (const f of fruits) {
      const sx = (x - (f.cx + 0.3 * f.r)) / (1.25 * f.r); const sy = (y - (f.cy + 0.86 * f.r)) / (0.34 * f.r);
      sh *= 1 - 0.5 * Math.exp(-(sx * sx + sy * sy) * 1.7);
    }
    col[0] *= sh; col[1] *= sh; col[2] *= sh;
    // leaves and fruit (fruit already sorted back to front)
    const tmp = [0, 0, 0];
    for (const l of leaves) { const a = sampleLeaf(l, x, y, tmp); if (a > 0) over(col, tmp, a); }
    for (const f of fruits) { const a = sampleSphere(f, x, y, tmp); if (a > 0) over(col, tmp, a); }
  };
}

// ======================================================================================
// Scene 2: Autumn garden
// ======================================================================================
const ORANGE_PALETTE = [[238, 118, 22], [240, 135, 28], [242, 140, 20], [238, 118, 22], [240, 135, 28], [228, 98, 24]];
// All four entries are H 28 (S 210-218): the yellow tree never falls inside the orange start range H 10-20 (Iris F1).
const YELLOW_PALETTE = [[250, 236, 40], [250, 236, 44], [248, 232, 36], [236, 224, 40]];
const GREEN_PALETTE = [[70, 150, 45], [55, 130, 50], [80, 165, 52], [45, 110, 48]];

// Cell (Voronoi) texture: leaf-sized cells with a color, shading and dark gaps between them.
function leafCells(x, y, cell, seed) {
  const cx = Math.floor(x / cell); const cy = Math.floor(y / cell);
  let d1 = 1e9; let d2 = 1e9; let id = 0; let fx = 0; let fy = 0;
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const gx = cx + i; const gy = cy + j;
      const px = (gx + 0.15 + 0.7 * hash(gx, gy, seed)) * cell;
      const py = (gy + 0.15 + 0.7 * hash(gx, gy, seed + 9)) * cell;
      const d = Math.hypot(x - px, y - py);
      if (d < d1) { d2 = d1; d1 = d; id = hash(gx, gy, seed + 17); fx = px; fy = py; } else if (d < d2) d2 = d;
    }
  }
  return { id, d1, gap: d2 - d1, fx, fy };
}

function buildGardenScene() {
  const canopies = [
    { cx: 300, cy: 255, R: 245, palette: ORANGE_PALETTE, seed: 101 },
    { cx: 880, cy: 270, R: 215, palette: YELLOW_PALETTE, seed: 202 },
    { cx: 620, cy: 505, R: 130, palette: GREEN_PALETTE, seed: 303 },
    { cx: 1120, cy: 515, R: 120, palette: GREEN_PALETTE, seed: 404 },
    { cx: 60, cy: 520, R: 110, palette: ORANGE_PALETTE, seed: 505 },
  ];
  const fallen = [];
  for (let i = 0; i < 90; i++) {
    const px = hash(i, 1, 77) * W; const py = 560 + hash(i, 2, 77) * 230;
    const pal = hash(i, 4, 77) < 0.8 ? ORANGE_PALETTE : YELLOW_PALETTE;
    fallen.push(makeLeaf(px, py, 11 + hash(i, 3, 77) * 9, 5 + hash(i, 5, 77) * 3, hash(i, 6, 77) * Math.PI, pal[Math.floor(hash(i, 7, 77) * pal.length)], 60 + i));
  }
  return function render(x, y, col) {
    // sky
    const sky = mix(212, 230, smooth(0, 220, y)) + (fbm(x * 0.003, y * 0.006, 9) - 0.5) * 10;
    col[0] = sky; col[1] = sky + 3; col[2] = sky + 6;
    // dark fence (V <= 70)
    if (y > 150) {
      const plank = Math.floor(x / 62);
      const inPlank = (x % 62) > 3;
      const pv = 46 + hash(plank, 1, 5) * 14 - 10 * smooth(150, 500, y) + (vnoise(x * 0.9, y * 0.02, 6) - 0.5) * 6;
      const wood = inPlank ? [pv * 1.10, pv * 0.96, pv * 0.9] : [24, 22, 22];
      over(col, wood, smooth(149, 152, y));
    }
    // grass
    const gy = 470 + 12 * Math.sin(x * 0.006);
    if (y > gy) {
      const blade = vnoise(x * 0.55, y * 0.06, 12);
      const patch = fbm(x * 0.01, y * 0.015, 13);
      const v = 0.62 + 0.55 * patch + 0.25 * (blade - 0.5);
      const near = smooth(gy, H, y);
      const grass = [mix(62, 78, patch) * v * (0.9 + 0.2 * near), mix(122, 150, patch) * v * (0.9 + 0.2 * near), mix(38, 46, patch) * v];
      over(col, grass, smooth(gy - 1, gy + 2, y));
    }
    // trunk (dark brown, V <= 70)
    const tx = 585 + 8 * Math.sin(y * 0.02);
    if (y > 230 && y < 560 && Math.abs(x - tx) < 26) {
      const bark = 40 + (vnoise(x * 0.7, y * 0.04, 15) - 0.5) * 16 + (x - tx) * 0.25;
      over(col, [bark * 1.15, bark * 0.92, bark * 0.8], clamp(26 - Math.abs(x - tx) + 0.5));
    }
    // soft shadow of the canopies on the grass
    for (const c of canopies) {
      if (c.cy > 480) continue;
      const sx = (x - c.cx) / (c.R * 1.1); const sy = (y - (c.cy + c.R * 1.05 + 60)) / 70;
      const s = 1 - 0.38 * Math.exp(-(sx * sx + sy * sy) * 1.4);
      if (y > gy) { col[0] *= s; col[1] *= s; col[2] *= s; }
    }
    // fallen leaves
    const tmp = [0, 0, 0];
    for (const l of fallen) { const a = sampleLeaf(l, x, y, tmp); if (a > 0) over(col, tmp, a); }
    // canopies (leafy blobs)
    for (const c of canopies) {
      const dxx = x - c.cx; const dyy = y - c.cy;
      if (Math.abs(dxx) > c.R * 1.3 || Math.abs(dyy) > c.R * 1.3) continue;
      let d = Math.hypot(dxx, dyy) / c.R;
      d += 0.30 * (fbm(x * 0.011, y * 0.011, c.seed) - 0.5) * 2 + 0.05 * (vnoise(x * 0.12, y * 0.12, c.seed + 5) - 0.5);
      const a = clamp((1 - d) * c.R * 0.5 + 0.5);
      if (a <= 0) continue;
      const cell = leafCells(x, y, 12, c.seed);
      const base = c.palette[Math.floor(cell.id * c.palette.length)];
      let k = 0.80 + 0.20 * hash(Math.floor(cell.fx), Math.floor(cell.fy), c.seed + 3);
      k *= 1 - 0.12 * clamp(cell.d1 / 9);                 // leaf-shaped shading
      k *= 1 - 0.26 * (1 - smooth(0.3, 2.2, cell.gap));      // soft gaps between leaves
      k *= 1.04 - 0.22 * smooth(0.2, 1, (dyy / c.R + 1) * 0.5) + 0.06 * (-dxx / c.R);  // sunlit top-left, shaded bottom
      const edgeDark = 1 - 0.25 * smooth(0.75, 1, d);
      col[0] = mix(col[0], base[0] * k * edgeDark, a);
      col[1] = mix(col[1], base[1] * k * edgeDark, a);
      col[2] = mix(col[2], base[2] * k * edgeDark, a);
    }
  };
}

// ======================================================================================
// Rendering and PNG output
// ======================================================================================
function renderScene(renderPixel, seed) {
  const rgb = Buffer.alloc(W * H * 3);
  const col = [0, 0, 0];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      renderPixel(x, y, col);
      // gentle vignette and sun gradient (brightness only, hue unchanged)
      const nx = (x - W / 2) / (W / 2); const ny = (y - H / 2) / (H / 2);
      const light = 1.035 - 0.12 * (nx * nx * 0.6 + ny * ny * 0.4) - 0.03 * nx;
      // mild sensor noise: shared luma noise plus a little per-channel noise
      const luma = (hash(x, y, seed) + hash(x, y, seed + 1) - 1) * 2.6;
      const o = (y * W + x) * 3;
      for (let c = 0; c < 3; c++) {
        const chroma = (hash(x, y, seed + 2 + c) - 0.5) * 1.1;
        rgb[o + c] = Math.round(clamp(col[c] * light + luma + chroma, 0, 255));
      }
    }
  }
  return rgb;
}

function crcTable() {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
}
const CRC = crcTable();
function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
// 8-bit RGB PNG with Paeth filtering (smaller files for smooth gradients).
function encodePng(rgb) {
  const stride = W * 3;
  const out = Buffer.alloc((stride + 1) * H);
  for (let y = 0; y < H; y++) {
    out[y * (stride + 1)] = 4;
    for (let i = 0; i < stride; i++) {
      const a = i >= 3 ? rgb[y * stride + i - 3] : 0;
      const b = y > 0 ? rgb[(y - 1) * stride + i] : 0;
      const c = i >= 3 && y > 0 ? rgb[(y - 1) * stride + i - 3] : 0;
      const p = a + b - c; const pa = Math.abs(p - a); const pb = Math.abs(p - b); const pc = Math.abs(p - c);
      const pred = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      out[y * (stride + 1) + 1 + i] = (rgb[y * stride + i] - pred) & 0xff;
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(out, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// ---------- coverage report (OpenCV 8-bit RGB2HSV maths) ----------
function hsv8(r, g, b) {
  const v = Math.max(r, g, b); const mn = Math.min(r, g, b); const d = v - mn;
  const s = v === 0 ? 0 : d / v;
  let h = 0;
  if (d > 0) {
    if (v === r) h = (60 * (g - b)) / d; else if (v === g) h = 120 + (60 * (b - r)) / d; else h = 240 + (60 * (r - g)) / d;
    if (h < 0) h += 360;
  }
  let H8 = Math.round(h / 2); if (H8 === 180) H8 = 0;
  return [H8, Math.round(s * 255), v];
}
function coverage(rgb, lower, upper) {
  let n = 0;
  for (let i = 0; i < W * H; i++) {
    const [h, s, v] = hsv8(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]);
    const hOk = lower[0] > upper[0] ? (h >= lower[0] || h <= upper[0]) : (h >= lower[0] && h <= upper[0]);
    if (hOk && s >= lower[1] && s <= upper[1] && v >= lower[2] && v <= upper[2]) n++;
  }
  return (n / (W * H)) * 100;
}

// Starting ranges used by the app (site/js/steps/step5.js keeps the same values).
export const SAMPLES = [
  { file: 'fruit-table.png', build: buildFruitScene, seed: 1001, lower: [45, 100, 40], upper: [75, 255, 255] },
  { file: 'autumn-garden.png', build: buildGardenScene, seed: 2002, lower: [10, 150, 150], upper: [20, 255, 255] },
];

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = process.argv.includes('--report');
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const s of SAMPLES) {
    const t0 = Date.now();
    const rgb = renderScene(s.build(), s.seed);
    const png = encodePng(rgb);
    fs.writeFileSync(path.join(OUT_DIR, s.file), png);
    console.log(`${s.file}: ${W}x${H}, ${(png.length / 1024).toFixed(0)} KiB, ${Date.now() - t0} ms`);
    if (report) {
      console.log(`  start range H ${s.lower[0]}-${s.upper[0]} S ${s.lower[1]}-${s.upper[1]} V ${s.lower[2]}-${s.upper[2]}: ${coverage(rgb, s.lower, s.upper).toFixed(1)} %`);
      const probes = {
        'fruit-table.png': { 'orange H 10-20 S>=150 V>=150': [[10, 150, 150], [20, 255, 255]], 'red wrap H 170-10 S>=150': [[170, 150, 100], [10, 255, 255]], 'red wrap H 170-10 S 0-255': [[170, 0, 0], [10, 255, 255]], 'low S (S 0-40, V>=150)': [[0, 0, 150], [179, 40, 255]], 'one range H 0-10 S>=150': [[0, 150, 100], [10, 255, 255]] },
        'autumn-garden.png': { 'yellow H 28-35 S>=150': [[28, 150, 150], [35, 255, 255]], 'green H 35-85 S>=80': [[35, 80, 40], [85, 255, 255]], 'dark V 0-70': [[0, 0, 0], [179, 255, 70]], 'wide orange H 5-25 S>=100 V>=80': [[5, 100, 80], [25, 255, 255]] },
      }[s.file];
      for (const [label, [lo, hi]] of Object.entries(probes)) console.log(`  ${label}: ${coverage(rgb, lo, hi).toFixed(1)} %`);
    }
  }
}
