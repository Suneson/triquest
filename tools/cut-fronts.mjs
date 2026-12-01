// cut-fronts.mjs: the front layer of each machine an athlete stands on (docs/ITEMS-3D.md, "Front layers").
//
//   node tools/cut-fronts.mjs "<masks dir>"
//
// tools/render-items/render-fronts.py renders, for each machine and facing, which of its parts are in
// front of the athlete (white) and which behind (black), from the camera its picture was rendered from.
// This lines that mask up on the item's picture (icons/Items/<name>-<a|b>.webp) by the machine's solid
// outline (the picture's shadow is left out: it's soft, and it's on the floor, behind), and keeps the
// picture only where the mask is white: icons/Items/<name>-<a|b>-front.webp, the same size as the
// picture (and a room copy next to the picture's, icons/room-items/), so the base draws it on the
// picture's own quad, over the athlete. js/core/front-list.js lists
// the pictures that have one.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const DIR = process.argv[2];
const ITEMS = 'icons/Items';

/** The box round the pixels whose alpha is over `t`. */
function box(data, w, h, ch, t) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (data[(y * w + x) * ch + ch - 1] > t) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

// a levelled item's lv1 mask goes on every level's picture (they're repaints of lv1, with its outline)
const jobs = [];
for (const f of fs.readdirSync(DIR).filter((n) => n.endsWith('-front.png')).sort()) {
  const id = f.replace(/-front\.png$/, '');
  const lv = /^(.+)-lv1-([a-d])$/.exec(id);
  if (!lv) { jobs.push([f, id]); continue; }
  for (let n = 1; n <= 20; n++) if (fs.existsSync(path.join(ITEMS, `${lv[1]}-lv${n}-${lv[2]}.webp`))) jobs.push([f, `${lv[1]}-lv${n}-${lv[2]}`]);
}
for (const [f, id] of jobs) {
  const card = path.join(ITEMS, `${id}.webp`);
  if (!fs.existsSync(card)) { console.log(`${id}: no picture, skipped`); continue; }
  const pic = await sharp(card).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = pic.info;
  const m = await sharp(path.join(DIR, f)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const mb = box(m.data, m.info.width, m.info.height, 4, 128);
  const cb = box(pic.data, W, H, 4, 240);
  // the mask's "in front" as grey, and the model's outline, both on the mask's own grid
  const MW = m.info.width, MH = m.info.height;
  const grey = new Float32Array(MW * MH), solid = new Uint8Array(MW * MH);
  for (let i = 0; i < grey.length; i++) { grey[i] = (m.data[i * 4] * m.data[i * 4 + 3]) / 255; solid[i] = m.data[i * 4 + 3] > 128 ? 1 : 0; }
  // Lays the mask on the picture: mask pixel (x, y) -> picture pixel (a x + b y + c, d x + e y + f). Starts
  // box on box, then nudges the six numbers until the outline of the parts in front lies on the picture's
  // outline. Only those parts: a repaint (the levelled items) can draw the belt longer or the frame
  // leaning, and the front parts are what has to fit.
  const solidAt = (i) => pic.data[i * 4 + 3] > 240;
  const BIG = 1e6, dt = new Float32Array(W * H).fill(BIG);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (!solidAt(i)) continue;
    if (x === 0 || y === 0 || x === W - 1 || y === H - 1 || !solidAt(i - 1) || !solidAt(i + 1) || !solidAt(i - W) || !solidAt(i + W)) dt[i] = 0;
  }
  // distance to the picture's outline (two passes, 3-4 steps)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; let v = dt[i];
    if (x > 0) v = Math.min(v, dt[i - 1] + 3);
    if (y > 0) { v = Math.min(v, dt[i - W] + 3); if (x > 0) v = Math.min(v, dt[i - W - 1] + 4); if (x < W - 1) v = Math.min(v, dt[i - W + 1] + 4); }
    dt[i] = v;
  }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
    const i = y * W + x; let v = dt[i];
    if (x < W - 1) v = Math.min(v, dt[i + 1] + 3);
    if (y < H - 1) { v = Math.min(v, dt[i + W] + 3); if (x < W - 1) v = Math.min(v, dt[i + W + 1] + 4); if (x > 0) v = Math.min(v, dt[i + W - 1] + 4); }
    dt[i] = v;
  }
  // the mask's outline where it's in front
  let pts = [];
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
    const i = y * MW + x;
    if (!solid[i] || grey[i] < 128) continue;
    if (!solid[i - 1] || !solid[i + 1] || !solid[i - MW] || !solid[i + MW]) pts.push(x, y);
  }
  const every = Math.max(1, Math.round(pts.length / 2 / 3000));
  pts = pts.filter((_, k) => Math.floor(k / 2) % every === 0);
  const CAP = 30 * 3;
  const cost = (p) => {
    let sum = 0;
    for (let k = 0; k < pts.length; k += 2) {
      const X = Math.round(p[0] * pts[k] + p[1] * pts[k + 1] + p[2]), Y = Math.round(p[3] * pts[k] + p[4] * pts[k + 1] + p[5]);
      sum += X >= 0 && Y >= 0 && X < W && Y < H ? Math.min(dt[Y * W + X], CAP) : CAP;
    }
    return sum / (pts.length / 2) / 3;   // in pixels
  };
  let P = [cb.w / mb.w, 0, cb.x - mb.x * (cb.w / mb.w), 0, cb.h / mb.h, cb.y - mb.y * (cb.h / mb.h)];
  let best = cost(P);
  const start = best;
  const steps = [P[0] * 0.04, P[0] * 0.04, cb.w * 0.03, P[4] * 0.04, P[4] * 0.04, cb.h * 0.03];
  for (let round = 0; round < 8; round++) {
    let moved = true;
    while (moved) {
      moved = false;
      for (let k = 0; k < 6; k++) for (const dir of [1, -1]) {
        const q = P.slice(); q[k] += dir * steps[k];
        const v = cost(q);
        if (v < best - 1e-4) { best = v; P = q; moved = true; }
      }
    }
    for (let k = 0; k < 6; k++) steps[k] /= 2;
  }
  // further off than this on average and the front would be cut in the wrong places (the levelled
  // repaints sit 6 to 15 px off on 600 to 700 px pictures, which still cuts along their own edges)
  const off = best / Math.hypot(cb.w, cb.h);
  if (off > 0.02) { console.log(`${id}: the front parts don't lie on the picture (${best.toFixed(1)} px off), skipped`); continue; }
  // the other way round, to read the mask for each picture pixel
  const det = P[0] * P[4] - P[1] * P[3];
  const I = [P[4] / det, -P[1] / det, 0, -P[3] / det, P[0] / det, 0];
  I[2] = -(I[0] * P[2] + I[1] * P[5]); I[5] = -(I[3] * P[2] + I[4] * P[5]);
  P = I;
  const placed = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const fx = P[0] * x + P[1] * y + P[2], fy = P[3] * x + P[4] * y + P[5];
    const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const g = (X, Y) => (X >= 0 && Y >= 0 && X < MW && Y < MH ? grey[Y * MW + X] : 0);
    placed[y * W + x] = (g(x0, y0) * (1 - tx) + g(x0 + 1, y0) * tx) * (1 - ty) + (g(x0, y0 + 1) * (1 - tx) + g(x0 + 1, y0 + 1) * tx) * ty;
  }
  console.log(`${id}: front outline ${start.toFixed(1)} -> ${best.toFixed(1)} px off`);
  const out = Buffer.from(pic.data);
  let kept = 0;
  for (let i = 0; i < W * H; i++) {
    const a = Math.round((out[i * 4 + 3] * placed[i]) / 255);
    out[i * 4 + 3] = a;
    if (a > 128) kept++;
  }
  const dest = path.join(ITEMS, `${id}-front.webp`);
  await sharp(out, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 88, alphaQuality: 90 }).toFile(dest);
  // and its room copy, the size tools/make-room-items.py makes the picture's (384 px on the longer side)
  if (Math.max(W, H) > 384) {
    const k = 384 / Math.max(W, H);
    fs.mkdirSync(path.join('icons/room-items/Items'), { recursive: true });
    await sharp(out, { raw: { width: W, height: H, channels: 4 } }).resize(Math.round(W * k), Math.round(H * k), { kernel: 'lanczos3' })
      .webp({ quality: 88, alphaQuality: 90 }).toFile(path.join('icons/room-items/Items', `${id}-front.webp`));
  }
  console.log(`${id}: ${dest}, ${Math.round((kept / (W * H)) * 100)}% of the picture in front`);
}

// the list the base reads: every picture with a front layer next to it
const have = fs.readdirSync(ITEMS).filter((n) => n.endsWith('-front.webp')).map((n) => `${ITEMS}/${n.replace(/-front\.webp$/, '.webp')}`).sort();
const head = '// Made by tools/cut-fronts.mjs: item pictures with a front layer (<name>-front.webp), drawn over the\n'
  + "// athlete on the machine (js/app/base-gl.js). Don't edit.\n";
fs.writeFileSync('js/core/front-list.js', `${head}export const FRONTS = new Set(${JSON.stringify(have, null, 2)});\n`);
console.log(`${have.length} pictures listed in js/core/front-list.js`);
