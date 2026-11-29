// build.mjs: the app's scripts bundled into js/dist/ (npm run build). Run it after changing anything in js/.
//
// The app was 160 separate modules on start: 160 requests, each checked with the server by sw.js on every
// launch. Now it's js/dist/main.js plus a few shared chunks; what opens later (the stadium, the wardrobe's
// 3D, the fit editors, Strava) stays in its own chunk and loads only when it's opened.
//
// js/dist/ is two folders deep like js/app/, so the `../../models/...` paths the code builds from
// import.meta.url, and the vendored three.js it imports at run time, resolve the same from either.
// index.html loads js/dist/ everywhere but on localhost, where the source files load (add ?dist=1 to try
// the bundle there). The list of chunks sw.js precaches is written into sw.js between its dist markers.
// tests/build.test.js fails when js/dist/ is out of date.
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'js', 'dist');

export async function bundle(outdir = OUT) {
  fs.rmSync(outdir, { recursive: true, force: true });
  const r = await build({
    absWorkingDir: ROOT,
    entryPoints: { main: 'js/app/main.js' },
    bundle: true, splitting: true, format: 'esm', target: 'es2020',
    minify: true, legalComments: 'none', charset: 'utf8',
    outdir, chunkNames: 'c-[hash]', entryNames: '[name]',
    metafile: true, logLevel: 'error',
  });
  // what main.js needs before it runs (its static imports, all the way down): sw.js precaches these
  const out = r.metafile.outputs;
  const key = (f) => path.relative(ROOT, path.join(ROOT, f)).split(path.sep).join('/');
  const main = Object.keys(out).find((f) => out[f].entryPoint === 'js/app/main.js');
  const eager = new Set();
  const walk = (f) => { if (eager.has(f)) return; eager.add(f); for (const i of out[f].imports) if (i.kind === 'import-statement' && out[i.path]) walk(i.path); };
  walk(main);
  return { files: Object.keys(out).map(key), eager: [...eager].map(key).sort() };
}

export function writeSw(eager) {
  const p = path.join(ROOT, 'sw.js');
  const s = fs.readFileSync(p, 'utf8');
  const eol = s.includes('\r\n') ? '\r\n' : '\n';
  const list = eager.map((f) => `  './${f}',${eol}`).join('');
  if (!/\/\/ dist:start\r?\n[\s\S]*?[ \t]*\/\/ dist:end/.test(s)) throw new Error('sw.js has no dist markers');
  const next = s.replace(/(\/\/ dist:start\r?\n)[\s\S]*?([ \t]*\/\/ dist:end)/, (_, a, b) => `${a}${list}${b}`);
  fs.writeFileSync(p, next);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { files, eager } = await bundle();
  writeSw(eager);
  const kb = (f) => Math.round(fs.statSync(path.join(ROOT, f)).size / 1024);
  console.log(`js/dist: ${files.length} files, ${files.reduce((s, f) => s + kb(f), 0)} KB; on start ${eager.length} files, ${eager.reduce((s, f) => s + kb(f), 0)} KB`);
}
