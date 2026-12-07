// fix-face-skin.mjs: no pale or red patches on a built outfit's head, whatever the skin tone.
//
//   node tools/fix-face-skin.mjs [--dry] [outfit-body ...]     (no ids: every outfit and body in models/chars)
//
// Tripo paints a light on the forehead, a grey sheen on the temples and a red shadow under the chin and the nose.
// Those aren't in the skin mask (tools/lib/skin-texture.mjs leaves the head's brows, lashes and lips alone), so on a
// dark skin they stay pale or red. On the model it's simple: outside the box round the eyes, brows, nose and mouth the
// whole head is skin. A head with something on it (a helmet, a cap, goggles, hair) is found by how much of it isn't
// skin, and left alone. Run it after tools/build-characters.mjs `outfits`, which writes the files afresh. Build-time only.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { toLab, fromLab } from './lib/skin-texture.mjs';

const DIR = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'models', 'chars');
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const dry = process.argv.includes('--dry');
const SRC = process.env.FACE_SRC || DIR;   // read the models from here instead (a rerun from the files as built)
const ids = process.argv.slice(2).filter((a) => a !== '--dry');
const files = fs.readdirSync(DIR).filter((f) => /(^|-)(male|female)\.glb$/.test(f) && !/^boss-/.test(f) && (!ids.length || ids.includes(f.slice(0, -4))));
const GEAR = 0.8;   // more of the head than this not skin: it wears something (none did, 7 Dec: up to 69% was bad paint)

for (const f of files) {
  const doc = await io.read(path.join(SRC, f));
  const node = doc.getRoot().listNodes().find((n) => n.getMesh() && n.getSkin());
  const p = node?.getMesh().listPrimitives()[0];
  const base = p?.getMaterial()?.getBaseColorTexture(); const maskTex = p?.getMaterial()?.getEmissiveTexture();
  if (!base || !maskTex) { console.log(`${f}: no mask, skipped`); continue; }
  const img = async (t) => sharp(t.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { data: col, info: { width: W, height: H } } = await img(base);
  const { data: mask, info: mi } = await img(maskTex);
  if (mi.width !== W) { console.log(`${f}: mask of another size, skipped`); continue; }
  const P = p.getAttribute('POSITION'), U = p.getAttribute('TEXCOORD_0'), J = p.getAttribute('JOINTS_0'), K = p.getAttribute('WEIGHTS_0'), idx = p.getIndices().getArray();
  const bone = node.getSkin().listJoints().findIndex((j) => /Head$/.test(j.getName()));
  const tf = base && p.getMaterial().getBaseColorTextureInfo().getExtension('KHR_texture_transform');
  const [ox, oy] = tf ? tf.getOffset() : [0, 0]; const [sx, sy] = tf ? tf.getScale() : [1, 1];
  const n = P.getCount(), pos = [], uv = [], hw = [];
  for (let i = 0; i < n; i++) {
    pos.push(P.getElement(i, [])); const t = U.getElement(i, []); uv.push([(t[0] * sx + ox) * W, (t[1] * sy + oy) * H]);
    const j = J.getElement(i, []), w = K.getElement(i, []); hw.push(j.reduce((s, b, k) => s + (b === bone ? w[k] : 0), 0));
  }
  // each head and neck pixel: where it is on the model
  const at = new Map();
  for (let t = 0; t < idx.length; t += 3) {
    const v = [idx[t], idx[t + 1], idx[t + 2]]; const h = Math.max(...v.map((i) => hw[i]));
    if (h < 0.04 && Math.max(...v.map((i) => pos[i][1])) < 0.55) continue;
    const T = v.map((i) => uv[i]);
    const d = (T[1][1] - T[2][1]) * (T[0][0] - T[2][0]) + (T[2][0] - T[1][0]) * (T[0][1] - T[2][1]);
    if (!d) continue;
    const m = 2 / Math.sqrt(Math.abs(d));
    const lo = [0, 1].map((k) => Math.max(0, Math.floor(Math.min(...T.map((q) => q[k])) - 3))), hi = [0, 1].map((k) => Math.min((k ? H : W) - 1, Math.ceil(Math.max(...T.map((q) => q[k])) + 3)));
    for (let y = lo[1]; y <= hi[1]; y++) for (let x = lo[0]; x <= hi[0]; x++) {
      const X = x + 0.5, Y = y + 0.5;
      const a = ((T[1][1] - T[2][1]) * (X - T[2][0]) + (T[2][0] - T[1][0]) * (Y - T[2][1])) / d, b = ((T[2][1] - T[0][1]) * (X - T[2][0]) + (T[0][0] - T[2][0]) * (Y - T[2][1])) / d, c = 1 - a - b;
      const inside = a >= 0 && b >= 0 && c >= 0;
      if (!inside && (a < -m || b < -m || c < -m)) continue;
      const i = y * W + x;
      if (!inside && at.has(i)) continue;
      at.set(i, [0, 1, 2].map((k) => pos[v[0]][k] * a + pos[v[1]][k] * b + pos[v[2]][k] * c).concat(hw[v[0]] * a + hw[v[1]] * b + hw[v[2]] * c, inside ? 1 : 0));
    }
  }
  // the eyes (the mask's green), and the skin's own colour on the head
  const eyes = []; const skin = [];
  for (const [i, q] of at) {
    if (q[3] < 0.5 || !q[4]) continue;
    if (mask[i * 3 + 1] > 150 && q[2] > 0) eyes.push(q);
    if (mask[i * 3] > 230) skin.push(toLab(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]));
  }
  if (skin.length < 500) { console.log(`${f}: no skin found, skipped`); continue; }
  const med = (v) => v.sort((a, b) => a - b)[v.length >> 1];
  // every head is the same size on its rig; the irises say where exactly, when they were found
  const fem = /female/.test(f);
  const ey = eyes.length >= 60 ? med(eyes.map((q) => q[1])) : fem ? 0.79 : 0.817, ex = fem ? 0.077 : 0.066;
  const ref = [0, 1, 2].map((k) => med(skin.map((s) => s[k])));
  // the face's own features: eyes and brows, and under them the nose and mouth, narrower
  const feature = ([x, y, z]) => (y > ey - 0.045 ? z > 0.075 && Math.abs(x) < ex + 0.058 && y < ey + 0.075 : z > 0.085 && Math.abs(x) < 0.078 && y > ey - 0.15);
  const eye = ([x, y]) => Math.abs(Math.abs(x) - ex) < 0.055 && Math.abs(y - ey) < 0.05;
  const nose = ([x, y, z]) => z > 0.1 && Math.abs(x) < 0.04 && y < ey - 0.025 && y > ey - 0.082;
  let skull = 0, bare = 0; const fix = [];
  for (const [i, q] of at) {
    const [L, a, b] = toLab(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]);
    const on = mask[i * 3] > 225;
    const skinHue = a > 5 && b > 2 && Math.hypot(a, b) < 40 && Math.abs(Math.atan2(b, a) - Math.atan2(ref[2], ref[1])) < 0.6;
    if (q[3] > 0.5 && q[1] > ey - 0.13 && !feature(q)) { if (q[4]) { skull++; if (!on) bare++; } if (!on) fix.push([i, L]); continue; }
    if (on) continue;
    if (q[3] > 0.5 && feature(q)) { if (Math.hypot(L - ref[0], a - ref[1], b - ref[2]) < 15 || (nose(q) && skinHue) || (eye(q) ? L > ref[0] - 24 && a > 6 && Math.hypot(a, b) > 12 : L > ref[0] - 20 && Math.hypot(a, b) > 9)) fix.push([i, L]); continue; }
    const sheen = q[3] > 0.45 && Math.hypot(q[0], q[2]) < 0.13 && L > 55 && Math.hypot(a, b) < 16;   // the temples' grey, behind the ear
    if (q[1] > ey - 0.24 && (skinHue || sheen)) fix.push([i, L]);   // the neck under the chin: skin-coloured only, a collar stays
  }
  const share = bare / skull;
  if (share > GEAR) { console.log(`${f}: ${(share * 100).toFixed(0)}% of the head isn't skin (headwear), left alone`); continue; }
  for (const [i, L] of fix) {
    col.set(fromLab(ref[0] + Math.max(-20, Math.min(4, (L - ref[0]) * 0.5)), ref[1], ref[2]), i * 3);
    mask[i * 3] = 255; mask[i * 3 + 1] = 0;
  }
  console.log(`${f}: ${(share * 100).toFixed(1)}% of the skull, ${fix.length} px now skin`);
  if (dry) continue;
  const webp = (d, quality) => sharp(d, { raw: { width: W, height: H, channels: 3 } }).webp({ quality }).toBuffer();
  base.setImage(await webp(col, 86)).setMimeType('image/webp');
  maskTex.setImage(await webp(mask, 90)).setMimeType('image/webp');
  await io.write(path.join(DIR, f), doc);
}
