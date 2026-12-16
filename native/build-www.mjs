// build-www.mjs: copies the web app into native/www, the folder the iPhone and Android apps carry.
//     node build-www.mjs          (run `npm run build` in the repo first)
// Left out: the closed own base (its town scenes and ground, about 200 MB), tests, docs and the service worker.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, statSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url)); const out = fileURLToPath(new URL('./www/', import.meta.url));
const SKIP = [/^icons\/Ville(\/|$)/, /^icons\/Plot\/ground-/, /\.(psd|md|csv)$/i];
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
for (const d of ['css', 'fonts', 'icons', 'models', 'audio', 'vendor', 'js']) {
  cpSync(path.join(root, d), path.join(out, d), { recursive: true, filter: (src) => {
    const rel = path.relative(root, src).split(path.sep).join('/');
    return !SKIP.some((re) => re.test(rel));
  } });
}
for (const f of ['privacy.html', 'manifest.webmanifest']) cpSync(path.join(root, f), path.join(out, f));
writeFileSync(path.join(out, 'index.html'), readFileSync(path.join(root, 'index.html'), 'utf8'));
let bytes = 0; let files = 0;
const walk = (d) => readdirSync(d, { withFileTypes: true }).forEach((e) => { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else { files++; bytes += statSync(p).size; } });
walk(out);
console.log(`www: ${files} files, ${(bytes / 1048576).toFixed(0)} MB`);
