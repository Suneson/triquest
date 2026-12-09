// make-ktx.mjs: GPU-compressed copies (.ktx2, Basis ETC1S) of the big pictures the 3D base draws, so
// they take a quarter to an eighth of the memory on the phone's GPU (docs/PERFORMANCE.md).
//
//   node tools/make-ktx.mjs            only pictures that are new or changed since their copy
//   node tools/make-ktx.mjs --all      every one again
//
// A copy goes next to its picture, same name with .ktx2 (icons/Plot/fort-arena.webp ->
// icons/Plot/fort-arena.ktx2), and js/core/ktx-list.js lists the pictures that have one. The base
// asks that list and loads the copy when the phone can use it, the picture itself when not.
// Rerun after cutting art for the plot, the map or the rooms (the list skips stale copies, so a
// changed picture just goes back to its .webp until then).

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// what the base draws big: the plot and map pictures (not their small "-s" copies, which are tiny),
// and the rooms' big and mid pictures
const PICKS = [
  { dir: 'icons/Plot', test: (f) => /\.webp$/.test(f) && !/-s\.webp$/.test(f) },
  { dir: 'icons/Ville', test: (f) => /.webp$/.test(f) },
  { dir: 'icons/Club', test: (f) => /.webp$/.test(f) },
  { dir: 'icons/Pixelart/NEW', deep: true, test: (f) => /\/(big|mid)-\d+\.webp$/.test(f) },
];
// ETC1S at its top quality: on the phone it becomes ETC2 or ASTC, 0.5 to 1 byte a pixel instead of 4
const OPTIONS = { isUASTC: false, qualityLevel: 255, compressionLevel: 2, generateMipmap: true,
  isPerceptual: true, isSetKTX2SRGBTransferFunc: true };

const ktxOf = (f) => f.replace(/\.webp$/, '.ktx2');

function list() {
  const out = [];
  for (const p of PICKS) {
    const walk = (d) => {
      for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) {
        const rel = `${d}/${e.name}`;
        if (e.isDirectory()) { if (p.deep) walk(rel); } else if (p.test(rel)) out.push(rel);
      }
    };
    walk(p.dir);
  }
  return out.sort();
}
const fresh = (f) => {
  const k = path.join(ROOT, ktxOf(f));
  return fs.existsSync(k) && fs.statSync(k).mtimeMs >= fs.statSync(path.join(ROOT, f)).mtimeMs;
};

async function encode(rel) {
  const [{ encodeToKTX2 }, { default: sharp }] = await Promise.all([import('ktx2-encoder'), import('sharp')]);
  // a compressed texture is made of 4x4 blocks, and WebGL refuses one whose size isn't a multiple of 4
  // (desktop GPUs, S3TC): stretched by up to 3 pixels to the next one, which can't be seen, since the
  // picture always fills its quad
  const imageDecoder = async (buf) => {
    const { width, height } = await sharp(buf).metadata();
    const up = (v) => Math.ceil(v / 4) * 4;
    let img = sharp(buf).ensureAlpha();
    if (width % 4 || height % 4) img = img.resize(up(width), up(height), { fit: 'fill', kernel: 'lanczos3' });
    const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
    return { data: new Uint8Array(data), width: info.width, height: info.height };
  };
  const log = console.log; console.log = () => {};   // the encoder prints every slice
  try {
    const k = await encodeToKTX2(new Uint8Array(fs.readFileSync(path.join(ROOT, rel))), { ...OPTIONS, imageDecoder });
    fs.writeFileSync(path.join(ROOT, ktxOf(rel)), k);
    return k.length;
  } finally { console.log = log; }
}

function writeList() {
  const have = list().filter(fresh);
  const body = `// Made by tools/make-ktx.mjs: pictures with a GPU-compressed copy next to them (.ktx2). Don't edit.\n`
    + `export const KTX = new Set(${JSON.stringify(have, null, 0).replace(/","/g, '",\n  "').replace('["', '[\n  "').replace('"]', '",\n]')});\n`;
  fs.writeFileSync(path.join(ROOT, 'js/core/ktx-list.js'), body);
  return have.length;
}

if (isMainThread) {
  const all = process.argv.includes('--all');
  const todo = list().filter((f) => all || !fresh(f));
  const n = Math.max(1, Math.min(todo.length, os.cpus().length - 1, 6));
  console.log(`${todo.length} to compress, ${n} at a time`);
  let next = 0, done = 0, bytes = 0;
  await Promise.all(Array.from({ length: todo.length ? n : 0 }, () => new Promise((res, rej) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: true });
    const feed = () => (next < todo.length ? w.postMessage(todo[next++]) : (w.terminate(), res()));
    w.on('message', ({ rel, size, err }) => {
      done++;
      if (err) console.log(`FAILED ${rel}: ${err}`); else { bytes += size; console.log(`${done}/${todo.length} ${rel} ${Math.round(size / 1024)} KB`); }
      feed();
    });
    w.on('error', rej);
    feed();
  })));
  console.log(`${Math.round(bytes / 1048576)} MB written; ${writeList()} pictures listed in js/core/ktx-list.js`);
} else if (workerData) {
  parentPort.on('message', async (rel) => {
    try { parentPort.postMessage({ rel, size: await encode(rel) }); } catch (e) { parentPort.postMessage({ rel, err: String(e?.message || e) }); }
  });
}
