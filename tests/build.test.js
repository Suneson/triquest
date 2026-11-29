// The bundle in js/dist/ (tools/build.mjs) is what the live app runs: it must match the source files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

test('js/dist is built from the current source files (run npm run build)', async () => {
  let bundle;
  // skipped only on a machine without esbuild installed, never on CI
  try { ({ bundle } = await import('../tools/build.mjs')); } catch (e) { if (process.env.CI) throw e; return; }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'moske-dist-'));
  try {
    const { eager } = await bundle(tmp);
    const want = fs.readdirSync(tmp).sort();
    const have = fs.readdirSync(path.join(ROOT, 'js', 'dist')).sort();
    assert.deepEqual(have, want, 'js/dist has other files than a fresh build: run npm run build');
    for (const f of want) {
      assert.ok(fs.readFileSync(path.join(tmp, f)).equals(fs.readFileSync(path.join(ROOT, 'js', 'dist', f))), `js/dist/${f} is out of date: run npm run build`);
    }
    // sw.js precaches what main.js needs on start
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    for (const f of eager) assert.ok(sw.includes(`'./js/dist/${path.basename(f)}'`), `sw.js doesn't precache ${path.basename(f)}: run npm run build`);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test('index.html loads the bundle (the source files only on localhost)', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(html, /'\.\/js\/dist\/main\.js'/);
  assert.doesNotMatch(html, /<script[^>]+src="js\/app\/main\.js"/);
});
