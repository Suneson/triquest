// dead-texts.mjs — lists English keys (js/core/locales/en.js) that no code reaches.
//   node tools/dead-texts.mjs            → the dead keys, one a line
// A key counts as used when its full name is written somewhere, when a template builds it
// (`rc.line.${x}.us`), or when code takes a whole branch of it (t('rc.week') hands back the object).
// Looked at: js/ (not dist, not the locales), the html pages, tests/.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const { en } = await import(pathToFileURL(join(ROOT, 'js/core/locales/en.js')).href).then((m) => ({ en: m.en || m.default }));

const isPlural = (v) => v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length > 0 && Object.keys(v).every((k) => ['zero', 'one', 'two', 'few', 'many', 'other'].includes(k));
const keys = [];
(function walk(o, path) {
  for (const [k, v] of Object.entries(o)) {
    const p = path ? `${path}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v) && !isPlural(v)) walk(v, p); else keys.push(p);
  }
}(en, ''));

const files = [];
(function list(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f); const rel = p.slice(ROOT.length + 1).replace(/\\/g, '/');
    if (/^(js\/dist|js\/core\/locales|node_modules)/.test(rel)) continue;
    if (statSync(p).isDirectory()) list(p); else if (/\.(m?js|html)$/.test(f)) files.push(p);
  }
}(join(ROOT, 'js')));
for (const d of ['tests']) (function list(dir) { for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) list(p); else if (/\.m?js$/.test(f)) files.push(p); } }(join(ROOT, d)));
for (const f of readdirSync(ROOT)) if (f.endsWith('.html')) files.push(join(ROOT, f));

const exact = new Set(); const pats = [];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  // every dotted word anywhere counts (generous on purpose: a key wrongly kept costs nothing, one wrongly cut shows raw)
  for (const m of src.matchAll(/[A-Za-z_][\w-]*(?:\.[\w-]+)+/g)) exact.add(m[0]);
  for (const m of src.matchAll(/['"`]([A-Za-z_][\w-]*(?:\.[\w-]+)*)\.['"`]/g)) exact.add(m[1]);   // 'chest.tier.' + x: the branch
  // a key built around holes: `rc.line.${x}.us` -> (^|.)rc\.line\..+?\.us$ ; `${base}.title` -> (^|.)title$ is too loose, so a
  // pattern needs some dotted text of its own besides the holes
  for (const m of src.matchAll(/[\w.-]*(?:\$\{(?:[^{}`]|\{[^{}`]*\})*\}[\w.-]*)+/g)) {
    const part = m[0]; const bare = part.replace(/\$\{(?:[^{}`]|\{[^{}`]*\})*\}/g, '\u0000');
    if (!/[A-Za-z]\w*\.|\.[A-Za-z]/.test(bare.replace(/\u0000/g, ''))) continue;
    const re = bare.split('\u0000').map(esc).join('.+?');
    pats.push(new RegExp(`(^|\\.)${re}$`));
  }
}
const used = (k) => {
  if (exact.has(k)) return true;
  const bits = k.split('.');
  for (let i = 1; i < bits.length; i++) if (exact.has(bits.slice(0, i).join('.'))) return true;   // a whole branch taken
  return pats.some((re) => re.test(k));
};
const dead = keys.filter((k) => !used(k));
console.log(dead.join('\n'));
console.error(`${dead.length} of ${keys.length} keys unused`);
