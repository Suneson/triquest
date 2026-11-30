// build-siege-props.mjs: the Siege board's 3D props as light game models (js/app/siege3d.js), from their Tripo
// GLBs (MOSKE APP/Items/z_GLB MODELS/siege-props/<name>.glb, image to 3D from the siege-props pictures).
//
//   node tools/build-siege-props.mjs [name ...]      (deps: see tools/build-items.mjs)
//
// Each is one mesh, one unit tall, stood on y = 0 and centred on x and z, its colour texture cut to 512 WebP, matte
// (no metal), compressed with meshopt. The board sizes them to a tile (siege3d.js addProp).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { NodeIO, Logger } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { weld, dedup, prune, reorder, quantize, simplify, getBounds, transformPrimitive } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';

const REPO = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SRC = path.join(REPO, '..', 'MOSKE APP', 'Items', 'z_GLB MODELS', 'siege-props');
const OUT = path.join(REPO, 'models', 'siege');
const NAMES = fs.readdirSync(SRC).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4)).sort();
const ONLY = process.argv.slice(2);
const TEX = 512;
const MAX_TRIS = 6000;

await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const prims = (doc) => doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives());
const move = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
const scale = (k) => [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1];
const webp = async (tex, q = 84) => tex && tex.setImage(await sharp(Buffer.from(tex.getImage())).resize(TEX, TEX, { fit: 'fill' }).webp({ quality: q }).toBuffer()).setMimeType('image/webp');

function smoothNormals(p) {
  const pos = p.getAttribute('POSITION'); const idx = p.getIndices();
  if (!pos || !idx) return;
  const n = new Float32Array(pos.getCount() * 3);
  const a = [], b = [], c = [];
  for (let i = 0; i < idx.getCount(); i += 3) {
    const i0 = idx.getScalar(i), i1 = idx.getScalar(i + 1), i2 = idx.getScalar(i + 2);
    pos.getElement(i0, a); pos.getElement(i1, b); pos.getElement(i2, c);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    for (const k of [i0, i1, i2]) { n[k * 3] += fx; n[k * 3 + 1] += fy; n[k * 3 + 2] += fz; }
  }
  for (let k = 0; k < n.length; k += 3) {
    const l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1;
    n[k] /= l; n[k + 1] /= l; n[k + 2] /= l;
  }
  p.getAttribute('NORMAL')?.setArray(n).setNormalized(false);
}

async function build(name) {
  const file = path.join(SRC, `${name}.glb`);
  const doc = await io.read(file);
  doc.setLogger(new Logger(Logger.Verbosity.WARN));
  const scene = doc.getRoot().listScenes()[0];
  // every node's transform into its mesh, so the model sits in its own space
  scene.traverse((n) => { if (n.getMesh()) for (const p of n.getMesh().listPrimitives()) transformPrimitive(p, n.getWorldMatrix()); n.setMatrix(move(0, 0, 0)); });
  let b = getBounds(scene);
  for (const p of prims(doc)) transformPrimitive(p, scale(1 / (b.max[1] - b.min[1])));
  b = getBounds(scene);
  for (const p of prims(doc)) transformPrimitive(p, move(-(b.min[0] + b.max[0]) / 2, -b.min[1], -(b.min[2] + b.max[2]) / 2));
  for (const p of prims(doc)) {
    const m = p.getMaterial(); if (!m) continue;
    m.setNormalTexture(null).setOcclusionTexture(null).setEmissiveTexture(null).setDoubleSided(true);
    await webp(m.getBaseColorTexture(), 86);
    // matte: the board has no reflections to show, and metal with nothing to reflect draws black
    m.setMetallicRoughnessTexture(null).setMetallicFactor(0).setRoughnessFactor(0.8);
  }
  await doc.transform(prune(), dedup(), weld());
  let tris = 0; for (const p of prims(doc)) tris += p.getIndices().getCount() / 3;
  if (tris > MAX_TRIS) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: MAX_TRIS / tris, error: 0.001 }));
  // Tripo's normals come out as zeros on these: work them out again, smooth, from the faces round each corner
  // (each face counts by its area), or every prop draws black
  for (const p of prims(doc)) smoothNormals(p);
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  await doc.transform(prune(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14 }));
  for (const e of doc.getRoot().listExtensionsUsed()) if (!['EXT_meshopt_compression', 'KHR_mesh_quantization', 'EXT_texture_webp'].includes(e.extensionName)) e.dispose();
  const out = path.join(OUT, `${name}.glb`);
  await io.write(out, doc);
  tris = 0; for (const p of prims(doc)) tris += p.getIndices().getCount() / 3;
  const s = getBounds(doc.getRoot().listScenes()[0]);
  console.log(`  ${name.padEnd(16)} ${(fs.statSync(out).size / 1024).toFixed(0).padStart(5)} KB ${String(tris).padStart(6)} tris  size ${s.max.map((v, k) => (v - s.min[k]).toFixed(2)).join(' ')}`);
}

fs.mkdirSync(OUT, { recursive: true });
for (const name of NAMES) if (!ONLY.length || ONLY.includes(name)) await build(name);
