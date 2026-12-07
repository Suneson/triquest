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
export function toLab(r, g, b) {
  const R = lin(r / 255), G = lin(g / 255), B = lin(b / 255);
  const x = f3((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505), y = f3(0.2126 * R + 0.7152 * G + 0.0722 * B), z = f3((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export function fromLab(L, a, b) {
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
 * `cloth` (from clothOverSkin, at the picture's size): pixels that are clothing on the model, so a pale
 * piece of a top that sits among skin on the texture sheet is never taken for a blotch.
 * @returns {Promise<{ png: Buffer, mask: Buffer, ref: object, counts: number[] }>}
 */
export async function skinTexture(png, size = 1024, { cloth = null } = {}) {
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
        if (cloth && cloth[i]) keep = true;   // clothing on the model (clothOverSkin), whatever it's next to on the sheet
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

/**
 * Skin painted onto the clothes, mended on the model itself. Tripo sometimes paints a patch of the
 * body's skin onto a top or a pair of shorts: in the texture it looks exactly like skin, so `skinTexture`
 * re-tones it as skin, and on the model it reads as the body showing through. On the mesh it gives itself
 * away: a small island of skin triangles with clothing all round it. Each such island is painted over
 * with the colour of the clothing round it (keeping some of its shading), before `skinTexture` runs.
 * Arms, legs, the neck and the face are big and run into the hands, feet and head, so they stay skin;
 * the head (its brows, lashes and lips) is left alone.
 * It also returns `cloth`: the pixels that are clothing on the model, for skinTexture. Its blotch rule
 * (a pale patch with skin all round it is skin) works on the texture sheet, where a piece of a white top
 * can sit among the skin's pieces: that's what showed skin through the Road racer's white top.
 * @param {{ pos: Float32Array, uv: Float32Array, idx: Uint32Array }} mesh
 * @param {Buffer} png the base colour, as exported
 * @param {Float32Array | null} head for each vertex, how much the head bone moves it
 * @returns {Promise<{ png: Buffer, cloth: Uint8Array, islands: number, tris: number }>}
 */
export async function clothOverSkin(mesh, png, head = null) {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, n = W * H;
  const at = (u, v) => Math.min(H - 1, Math.max(0, (v * H) | 0)) * W + Math.min(W - 1, Math.max(0, (u * W) | 0));
  const labAt = (i) => toLab(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);
  // the reference skin, as skinTexture finds it
  const warm = [];
  for (let i = 0; i < n; i += 7) { const [L, a, b] = labAt(i); if (L > 45 && L < 92 && a > 5 && b > 5 && a < 40 && b < 45) warm.push([L, a, b]); }
  const med = (k) => { const v = warm.map((x) => x[k]).sort((x, y) => x - y); return v[v.length >> 1]; };
  const ref = { L: med(0), a: med(1), b: med(2) };
  const skinPx = (i) => { const [L, a, b] = labAt(i); return Math.hypot(a - ref.a, b - ref.b) < 16 && L > ref.L - 30 && L < ref.L + 18; };

  const { pos, uv, idx } = mesh, F = idx.length / 3;
  // each triangle: skin when most of five points in it are; its area on the model; its colour
  const skin = new Uint8Array(F), area = new Float32Array(F), col = new Float32Array(F * 3);
  const P = (v, k) => pos[v * 3 + k];
  for (let f = 0; f < F; f++) {
    const [a, b, c] = [idx[f * 3], idx[f * 3 + 1], idx[f * 3 + 2]];
    const e1 = [P(b, 0) - P(a, 0), P(b, 1) - P(a, 1), P(b, 2) - P(a, 2)], e2 = [P(c, 0) - P(a, 0), P(c, 1) - P(a, 1), P(c, 2) - P(a, 2)];
    area[f] = Math.hypot(e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]) / 2;
    let s = 0;
    for (const [wa, wb, wc] of [[1 / 3, 1 / 3, 1 / 3], [0.6, 0.2, 0.2], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6], [0.45, 0.45, 0.1]]) {
      const i = at(uv[a * 2] * wa + uv[b * 2] * wb + uv[c * 2] * wc, uv[a * 2 + 1] * wa + uv[b * 2 + 1] * wb + uv[c * 2 + 1] * wc);
      if (skinPx(i)) s++;
      col[f * 3] += data[i * 3] / 5; col[f * 3 + 1] += data[i * 3 + 1] / 5; col[f * 3 + 2] += data[i * 3 + 2] / 5;
    }
    skin[f] = s >= 3 ? 1 : 0;
  }
  // neighbours across edges, by position (a UV seam splits the vertices, not the surface)
  const key = new Map(), vid = new Uint32Array(pos.length / 3);
  for (let v = 0; v < vid.length; v++) {
    const k = `${Math.round(pos[v * 3] * 1e4)},${Math.round(pos[v * 3 + 1] * 1e4)},${Math.round(pos[v * 3 + 2] * 1e4)}`;
    if (!key.has(k)) key.set(k, key.size);
    vid[v] = key.get(k);
  }
  const edges = new Map();
  for (let f = 0; f < F; f++) for (let e = 0; e < 3; e++) {
    const p = vid[idx[f * 3 + e]], q = vid[idx[f * 3 + (e + 1) % 3]];
    const k = p < q ? `${p}_${q}` : `${q}_${p}`;
    if (!edges.has(k)) edges.set(k, []);
    edges.get(k).push(f);
  }
  const nbr = Array.from({ length: F }, () => []);
  for (const fs of edges.values()) if (fs.length === 2) { nbr[fs[0]].push(fs[1]); nbr[fs[1]].push(fs[0]); }

  const total = area.reduce((t, x) => t + x, 0);
  // the colour most of a set of triangles have (a white top's own colour, not white and its blue trim mixed)
  const usual = (fs) => {
    const pick = fs.length > 160 ? Array.from({ length: 160 }, (_, k) => fs[Math.floor(k * fs.length / 160)]) : fs;
    let best = pick[0], bestD = Infinity;
    for (const f of pick) {
      let d = 0;
      for (const g of pick) d += Math.min(60, Math.hypot(col[f * 3] - col[g * 3], col[f * 3 + 1] - col[g * 3 + 1], col[f * 3 + 2] - col[g * 3 + 2]));
      if (d < bestD) { bestD = d; best = f; }
    }
    return [col[best * 3], col[best * 3 + 1], col[best * 3 + 2]];
  };
  const seen = new Uint8Array(F), paint = [];
  // the head is left alone: its brows, lashes and lips round bits of skin aren't clothing
  const onHead = (f) => head && Math.max(head[idx[f * 3]], head[idx[f * 3 + 1]], head[idx[f * 3 + 2]]) > 0.3;

  // The other way round: a pale patch on an arm, a shoulder or a whole hand that Tripo left whitish (or brown, on
  // the palms, armpits and soles). On the
  // texture it's too pale to pass for skin (and its middle has no skin next to it, so it was kept as
  // clothing); on the model it's a small piece with skin nearly all round it (a hand: skin at the wrist).
  // It's painted the skin's colour, its own light and dark kept, so the skin tint reaches it.
  const pale = [];
  const labF = new Float32Array(F * 3);
  for (let f = 0; f < F; f++) labF.set(toLab(col[f * 3], col[f * 3 + 1], col[f * 3 + 2]), f * 3);
  const labDist = (f, g) => Math.hypot(labF[f * 3] - labF[g * 3], labF[f * 3 + 1] - labF[g * 3 + 1], labF[f * 3 + 2] - labF[g * 3 + 2]);
  const seenP = new Uint8Array(F);
  for (let f0 = 0; f0 < F; f0++) {
    if (skin[f0] || seenP[f0] || onHead(f0)) continue;
    const comp = [f0]; seenP[f0] = 1;
    let A = 0, toSkin = 0, toOther = 0;
    for (let k = 0; k < comp.length; k++) {
      const f = comp[k]; A += area[f];
      if (nbr[f].length < 3) toOther += 3 - nbr[f].length;
      for (const g of nbr[f]) {
        if (skin[g]) { toSkin++; continue; }
        // the patch ends where the colour changes (a white sleeve next to a pinkish patch is clothing)
        if (labDist(f, g) > 9) { toOther++; continue; }
        if (!seenP[g]) { seenP[g] = 1; comp.push(g); }
      }
    }
    if (process.env.SKINDEBUG && A > total * 0.0005) console.log('island', comp.length, 'at', [0, 1, 2].map((k) => (comp.reduce((t, f) => t + P(idx[f * 3], k), 0) / comp.length).toFixed(2)).join(','), (A / total * 100).toFixed(2) + '%', 'skin', (toSkin / (toSkin + toOther || 1)).toFixed(2), toLab(...usual(comp)).map((x) => x | 0).join(' '));
    if (A > total * 0.04 || toSkin < (toSkin + toOther) * 0.75 || comp.some(onHead)) continue;
    // pale and nearly grey or pinkish, as Tripo's patches are: a coloured band or a dark glove stays
    const [L, a, b] = toLab(...usual(comp));
    const paleGrey = L >= ref.L - 6 && Math.hypot(a, b) <= 22;
    // or Tripo's brown shading on the palms, the armpits and the soles: the skin's own hue, much darker, and skin
    // all round it (a band or a dark glove is cloth-coloured, or has cloth next to it)
    const darkSkin = L < ref.L - 6 && L > 18 && Math.hypot(a - ref.a, b - ref.b) < 18 && a > 8 && b > 6 && toSkin >= (toSkin + toOther) * 0.95 && A < total * 0.025;
    if (!paleGrey && !darkSkin) continue;
    pale.push({ comp, dark: !paleGrey });
    for (const f of comp) skin[f] = 1;
  }
  for (let f0 = 0; f0 < F; f0++) {
    if (!skin[f0] || seen[f0] || onHead(f0)) continue;
    const comp = [f0]; seen[f0] = 1;
    let A = 0, border = 0;
    const round = [];
    for (let k = 0; k < comp.length; k++) {
      const f = comp[k]; A += area[f];
      if (nbr[f].length < 3) border += 3 - nbr[f].length;   // an open edge: neither
      for (const g of nbr[f]) {
        if (skin[g]) { if (!seen[g]) { seen[g] = 1; comp.push(g); } continue; }
        border++; round.push(g);
      }
    }
    // small, and clothing nearly all round it
    if (A > total * 0.02 || !round.length || round.length < border * 0.9) continue;
    if (comp.some(onHead)) continue;
    paint.push({ comp, rgb: usual(round), take: skinPx });
  }
  // the pixels a triangle covers in the texture, and `grow` pixels round it (for the seams)
  const raster = (f, grow, each) => {
    const T = [0, 1, 2].map((e) => [uv[idx[f * 3 + e] * 2] * W, uv[idx[f * 3 + e] * 2 + 1] * H]);
    const d = (T[1][1] - T[2][1]) * (T[0][0] - T[2][0]) + (T[2][0] - T[1][0]) * (T[0][1] - T[2][1]);
    if (!d) return;
    const x0 = Math.max(0, Math.floor(Math.min(T[0][0], T[1][0], T[2][0]) - grow - 1)), x1 = Math.min(W - 1, Math.ceil(Math.max(T[0][0], T[1][0], T[2][0]) + grow + 1));
    const y0 = Math.max(0, Math.floor(Math.min(T[0][1], T[1][1], T[2][1]) - grow - 1)), y1 = Math.min(H - 1, Math.ceil(Math.max(T[0][1], T[1][1], T[2][1]) + grow + 1));
    const margin = grow / Math.sqrt(Math.abs(d));   // in barycentric units
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const X = x + 0.5, Y = y + 0.5;
      const l1 = ((T[1][1] - T[2][1]) * (X - T[2][0]) + (T[2][0] - T[1][0]) * (Y - T[2][1])) / d;
      const l2 = ((T[2][1] - T[0][1]) * (X - T[2][0]) + (T[0][0] - T[2][0]) * (Y - T[2][1])) / d;
      if (l1 >= -margin && l2 >= -margin && 1 - l1 - l2 >= -margin) each(y * W + x);
    }
  };
  // clothing on the model: a triangle that isn't skin, with no skin next to it on the mesh (a blotch on
  // an arm has skin all round it), and whatever gets painted over below. skinTexture leaves these be.
  const cloth = new Uint8Array(n);
  for (let f = 0; f < F; f++) if (!skin[f] && nbr[f].length && nbr[f].every((g) => !skin[g])) raster(f, 0, (i) => { cloth[i] = 1; });
  if (!paint.length && !pale.length) return { png, cloth, islands: 0, tris: 0 };

  const out = Buffer.from(data);
  let tris = 0;
  // the pale patches: the skin's colour, their own light and dark kept at half strength
  for (const { comp, dark } of pale) {
    const px = new Set();
    // a brown patch's rim runs a few pixels into the skin round it: those brownish pixels go too
    const brownish = (i) => { const [L, a, b] = labAt(i); return L < ref.L - 10 && Math.hypot(a - ref.a, b - ref.b) < 24; };
    for (const f of comp) { tris++; raster(f, dark ? 9 : 1.5, (i) => { if (!skinPx(i) || (dark && brownish(i))) px.add(i); }); }
    let sumL = 0;
    for (const i of px) sumL += labAt(i)[0];
    const mL = sumL / (px.size || 1);
    for (const i of px) { cloth[i] = 0; out.set(process.env.SKINPINK ? [0, 255, 0] : fromLab(ref.L + (labAt(i)[0] - mL) * 0.5, ref.a, ref.b), i * 3); }
  }
  // paint each island's triangles in the texture (and a pixel and a half round them) the colour of the
  // clothing round it, with the island's own light and dark kept at half strength
  for (const { comp, rgb, take } of paint) {
    const [cL, ca, cb] = toLab(...rgb);
    const px = new Set();
    for (const f of comp) {
      tris++;
      raster(f, 1.5, (i) => { if (take(i)) px.add(i); });   // the cloth's own pixels in the margin stay as they are
    }
    for (const i of px) cloth[i] = 1;
    let sumL = 0;
    for (const i of px) sumL += labAt(i)[0];
    const mL = sumL / (px.size || 1);
    for (const i of px) out.set(process.env.SKINPINK ? [255, 0, 255] : fromLab(cL + (labAt(i)[0] - mL) * 0.5, ca, cb), i * 3);   // SKINPINK=1: see what's painted
  }
  return { png: await sharp(out, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer(), cloth, islands: paint.length + pale.length, tris };
}
