// dehaze-skins.mjs: the pale line down the side of the premium skins, taken out of their colour textures.
//
//   node tools/dehaze-skins.mjs [skin-id ...]     (no ids: all of models/chars/skins)
//
// Each skin's mesh and colour texture go to tools/dehaze-skins.py (the haze is worked out on the mesh, see there);
// the cleaned texture goes back into the same GLB as WebP. Run once on a freshly built skin: tools/build-characters.mjs
// `skins` writes them from the Tripo files again, so run this after it. Build-time only.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const DIR = path.join(ROOT, 'models', 'chars', 'skins');
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const ids = process.argv.slice(2);
const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.glb') && (!ids.length || ids.some((id) => f.startsWith(id))));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dehaze-'));

for (const f of files) {
  const file = path.join(DIR, f);
  const doc = await io.read(file);
  const prims = doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives());
  if (prims.length !== 1) { console.log(`${f}: ${prims.length} parts, skipped`); continue; }
  const p = prims[0];
  const tex = p.getMaterial()?.getBaseColorTexture();
  if (!tex) { console.log(`${f}: no colour texture, skipped`); continue; }
  const get = (n) => { const a = p.getAttribute(n); const out = new Float32Array(a.getCount() * a.getElementSize()); const el = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, el); out.set(el, i * a.getElementSize()); } return out; };
  const pre = path.join(tmp, f.replace('.glb', ''));
  fs.writeFileSync(`${pre}.pos`, Buffer.from(get('POSITION').buffer));
  fs.writeFileSync(`${pre}.nrm`, Buffer.from(get('NORMAL').buffer));
  fs.writeFileSync(`${pre}.uv`, Buffer.from(get('TEXCOORD_0').buffer));
  fs.writeFileSync(`${pre}.idx`, Buffer.from(Uint32Array.from(p.getIndices().getArray()).buffer));
  await sharp(tex.getImage()).png().toFile(`${pre}-base.png`);
  const said = execFileSync('python', [path.join(ROOT, 'tools', 'dehaze-skins.py'), pre, `${pre}-out.png`], { encoding: 'utf8' }).trim();
  tex.setImage(await sharp(`${pre}-out.png`).webp({ quality: 86 }).toBuffer()).setMimeType('image/webp');
  await io.write(file, doc);
  console.log(`${f}: ${said}`);
}
fs.rmSync(tmp, { recursive: true, force: true });
