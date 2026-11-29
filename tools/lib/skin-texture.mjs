// skin-texture.mjs: a character's base colour, re-toned to the shared skin and marked for recolouring
// (tools/build-characters.mjs). The mask's red channel is skin, its green the eyes' irises: the app
// tints both (js/app/char3d.js).
import sharp from 'sharp';

// the shared skin tone, in Lab: a light, fair skin (about #EEC9B2)
const SKIN = { L: 83, a: 10.5, b: 15 };
// the iris is painted this grey, and the app tints it: a mid grey keeps the painted shading
const IRIS_L = 52;

const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const f3 = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
const fi = (t) => (t > 0.2069 ? t ** 3 : (t - 16 / 116) / 7.787);
function toLab(r, g, b) {
  const R = lin(r / 255), G = lin(g / 255), B = lin(b / 255);
  const x = f3((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505), y = f3(0.2126 * R + 0.7152 * G + 0.0722 * B), z = f3((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
function fromLab(L, a, b) {
  const y = (L + 16) / 116, x = a / 500 + y, z = y - b / 200;
  const X = fi(x) * 0.9505, Y = fi(y), Z = fi(z) * 1.089;
  const c = [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z];
  return c.map((v) => Math.round(Math.min(1, Math.max(0, gam(Math.max(0, v)))) * 255));
}

/** The convex hull of some (x, y) points, anticlockwise (Andrew's monotone chain). */
function hull(pts) {
  pts = pts.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cross = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  const lo = [], hi = [];
  for (const p of pts) { while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of pts.reverse()) { while (hi.length > 1 && cross(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}
const inHull = (h, x, y) => h.length > 2 && h.every((p, i) => { const q = h[(i + 1) % h.length]; return (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]) >= -0.5; });

/**
 * The base colour, re-toned and marked, worked out at the export's full size (the eyes are small)
 * and saved at `size`. Skin is whatever sits close to the picture's most common skin colour. An
 * eye's white is a small white patch with a dark pupil inside its outline; its iris is everything
 * dark inside the patch's outline (its convex hull), which leaves out the lids and lashes outside
 * it. Lashes and irises are the same brown, so colour alone can't tell them apart.
 * @returns {Promise<{ png: Buffer, mask: Buffer, ref: object, counts: number[] }>}
 */
export async function skinTexture(png, size = 1024) {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const n = info.width * info.height, W = info.width, H = info.height;
  const lab = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) lab.set(toLab(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]), i * 3);
  // the reference skin: the median of the warm, mid-bright pixels
  const warm = [];
  for (let i = 0; i < n; i += 3) { const L = lab[i * 3], a = lab[i * 3 + 1], b = lab[i * 3 + 2]; if (L > 45 && L < 92 && a > 5 && b > 5 && a < 40 && b < 45) warm.push(i); }
  const med = (k) => { const v = warm.map((i) => lab[i * 3 + k]).sort((x, y) => x - y); return v[v.length >> 1]; };
  const ref = { L: med(0), a: med(1), b: med(2) };
  const kind = new Uint8Array(n); // 1 skin, 2 eye white, 3 iris
  for (let i = 0; i < n; i++) {
    const L = lab[i * 3], a = lab[i * 3 + 1], b = lab[i * 3 + 2];
    const dab = Math.hypot(a - ref.a, b - ref.b), chroma = Math.hypot(a, b);
    if (L < 4) continue;                                        // the unused black around the islands
    if (dab < 16 && L > ref.L - 30 && L < ref.L + 18) kind[i] = 1;   // darker is lashes and brows
    else if (L > 78 && chroma < 22) kind[i] = 2;
  }
  const seen = new Uint8Array(n);
  for (let s0 = 0; s0 < n; s0++) {
    if (kind[s0] !== 2 || seen[s0]) continue;
    const patch = [s0]; seen[s0] = 1;
    for (let k = 0; k < patch.length; k++) {
      const i = patch[k], x = i % W;
      for (const j of [i - 1, i + 1, i - W, i + W]) {
        if (j < 0 || j >= n || (j === i - 1 && x === 0) || (j === i + 1 && x === W - 1)) continue;
        if (kind[j] !== 2) continue;
        if (!seen[j]) { seen[j] = 1; patch.push(j); }
      }
    }
    // a white bigger than an eye's is clothing
    let eye = patch.length >= 20 && patch.length <= 2000;
    const h = eye ? hull(patch.map((i) => [i % W, (i / W) | 0])) : [];
    const box = h.reduce((m, [x, y]) => [Math.min(m[0], x), Math.min(m[1], y), Math.max(m[2], x), Math.max(m[3], y)], [W, H, 0, 0]);
    const inside = [];
    if (eye) for (let y = box[1]; y <= box[3]; y++) for (let x = box[0]; x <= box[2]; x++) {
      const i = y * W + x;
      // inside an eye nothing is skin: a brown iris is close to the skin's colour, only darker
      if (kind[i] !== 2 && lab[i * 3] < 75 && (kind[i] !== 1 || lab[i * 3] < ref.L - 10) && inHull(h, x, y)) inside.push(i);
    }
    // an eye has a dark pupil in it, but not the texture's empty padding: white seams along an
    // island's edge have padding inside
    eye = eye && !inside.some((i) => lab[i * 3] < 4) && inside.filter((i) => lab[i * 3] < 30).length >= 4;
    // and sits in a face: skin all round it (white and dark on a sleeve's print has cloth round it)
    const bw = box[2] - box[0] + 1, bh = box[3] - box[1] + 1;
    const near = [Math.max(0, box[0] - bw), Math.max(0, box[1] - bh), Math.min(W - 1, box[2] + bw), Math.min(H - 1, box[3] + bh)];
    if (eye) {
      let skin = 0, all = 0;
      for (let y = near[1]; y <= near[3]; y++) for (let x = near[0]; x <= near[2]; x++) { all++; if (kind[y * W + x] === 1) skin++; }
      // the painted irises are all brown or grey: a strong blue inside is a print on the kit
      const blue = inside.filter((i) => lab[i * 3 + 2] < -15).length;
      // and an eye shows more white than dark: a big dark hole with a fleck of white is a mouth or a fold
      eye = skin / all >= 0.25 && blue < inside.length * 0.3 && inside.length < patch.length * 1.5;
    }
    if (!eye) { for (const i of patch) kind[i] = 0; continue; }
    for (const i of inside) kind[i] = 3;
    // the iris often reaches past the white's outline (the white shows on its sides only): grow it
    // through the iris-dark pixels round it, no further from the pupil than an iris's width
    const pupil = inside.filter((i) => lab[i * 3] < 30);
    const px = pupil.reduce((t, i) => t + (i % W), 0) / pupil.length, py = pupil.reduce((t, i) => t + ((i / W) | 0), 0) / pupil.length;
    const reach = Math.max(3, Math.max(bw, bh) * 0.5);
    const grow = [...inside];
    for (let k = 0; k < grow.length; k++) {
      const i = grow[k], x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, j = ny * W + nx;
        if (nx < 0 || nx >= W || ny < 0 || ny >= H || Math.hypot(nx - px, ny - py) > reach) continue;
        const L = lab[j * 3];
        if (kind[j] === 0 && L > 18 && L < 62) { kind[j] = 3; grow.push(j); }
      }
    }
  }
  // Tripo leaves pale, pinkish blotches on the skin where its pictures didn't show the body (the side
  // of an arm, the inside of a leg). Too pale to count as skin, they kept their colour while the skin
  // round them was re-toned and tinted: on the model they looked like holes in the arm. A pale patch
  // with skin nearly all round it, and no eye in it, is skin, at the brightness of the skin round it.
  const fill = new Float32Array(n).fill(-1);   // the L a blotch pixel takes
  {
    const seen2 = new Uint8Array(n);
    for (let s0 = 0; s0 < n; s0++) {
      if (kind[s0] !== 0 || seen2[s0] || lab[s0 * 3] < 4) continue;
      const patch = [s0]; seen2[s0] = 1;
      let edge = 0, edgeSkin = 0, edgeL = 0, sumL = 0, sumA = 0, sumB = 0, keep = false;
      for (let k = 0; k < patch.length; k++) {
        const i = patch[k], x = i % W;
        sumL += lab[i * 3]; sumA += lab[i * 3 + 1]; sumB += lab[i * 3 + 2];
        for (const j of [i - 1, i + 1, i - W, i + W]) {
          if (j < 0 || j >= n || (j === i - 1 && x === 0) || (j === i + 1 && x === W - 1)) continue;
          if (lab[j * 3] < 4) continue;   // the padding round an island: neither skin nor not
          if (kind[j] === 0) { if (!seen2[j]) { seen2[j] = 1; patch.push(j); } continue; }
          edge++;
          if (kind[j] === 1) { edgeSkin++; edgeL += lab[j * 3]; } else keep = true;   // an eye's white or iris
        }
      }
      const m = patch.length, L = sumL / m, a = sumA / m, b = sumB / m;
      // a blotch, not a piece of clothing (they're big, or not all in skin)
      if (keep || m > n * 0.01 || !edgeSkin || edgeSkin < edge * 0.85) continue;
      // pale and warm or nearly grey: not a dark mark (brows, nipples, folds) and not a coloured print
      if (L < ref.L - 2 || Math.hypot(a, b) > 24 || b < -6) continue;
      // and pinkish or lilac, as Tripo's blotches are: cream and beige cloth (a knit, a fleece) is yellower
      if (b > a + 2) continue;
      const to = edgeL / edgeSkin;
      for (const i of patch) { kind[i] = 1; fill[i] = to + (lab[i * 3] - L) * 0.3; }
    }
  }
  const out = Buffer.alloc(n * 3), mask = Buffer.alloc(n * 3);
  for (let i = 0; i < n; i++) {
    let [r, g, b] = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
    const L = lab[i * 3], a = lab[i * 3 + 1], bb = lab[i * 3 + 2];
    if (kind[i] === 1 && fill[i] >= 0) [r, g, b] = fromLab(SKIN.L + (fill[i] - ref.L) * 0.9, SKIN.a, SKIN.b);
    // much brighter than the skin's middle is a pale blotch, not a highlight (the lighting isn't baked in): held down
    else if (kind[i] === 1) {
      const t = Math.min(1, Math.max(0, (L - ref.L - 3) / 8));   // 0 for skin, 1 for a blotch
      const dL = (L - ref.L) * (1 - t) + 3 * t;
      [r, g, b] = fromLab(SKIN.L + dL * 0.9, SKIN.a + (a - ref.a) * 0.35 * (1 - t), SKIN.b + (bb - ref.b) * 0.35 * (1 - t));
    }
    else if (kind[i] === 3) [r, g, b] = fromLab(Math.max(4, IRIS_L + (L - 45) * 0.8), 0, 0);
    out.set([r, g, b], i * 3);
    // the unused padding counts as skin, so a seam never blends skin with nothing
    mask.set([kind[i] === 1 || L < 4 ? 255 : 0, kind[i] === 3 ? 255 : 0, 0], i * 3);
  }
  const counts = [0, 0, 0, 0]; for (const k of kind) counts[k]++;
  const raw = { raw: { width: W, height: H, channels: 3 } };
  return {
    png: await sharp(out, raw).resize(size, size, { kernel: 'mitchell' }).png().toBuffer(),
    mask: await sharp(mask, raw).resize(size, size, { kernel: 'mitchell' }).png().toBuffer(),
    ref, counts,
  };
}
