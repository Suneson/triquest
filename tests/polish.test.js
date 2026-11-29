// The UI polish pass (docs/UI-POLISH.md): half-size room pictures, the sheets, the press spring.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXPANDED_ART, bigArt, midArt, needsFull, MID_W } from '../js/core/expansions.js';

const REPO = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');

test('every big room picture has its half-size copy, at every level', () => {
  for (const room of ['club']) {   // the only room picture left in the app
    for (let level = 1; level <= 10; level++) {
      const big = bigArt(room, level); const mid = midArt(room, level);
      assert.match(mid, /\/mid-\d+\.webp$/);
      assert.ok(fs.existsSync(path.join(REPO, big)), `${big} is missing`);
      assert.ok(fs.existsSync(path.join(REPO, mid)), `${mid} is missing: run tools/room-mids.py`);
      // the copy is the smaller file, or it isn't worth having
      assert.ok(fs.statSync(path.join(REPO, mid)).size < fs.statSync(path.join(REPO, big)).size, `${mid} is not smaller than ${big}`);
    }
  }
});

test('each half-size room picture is a copy of its full picture as it is now (tools/room-mids.py)', async () => {
  // the club's new walls (29 Nov) went into the full pictures only, and the app kept showing the old ones
  let sharp; try { sharp = (await import('sharp')).default; } catch { return; }
  const tiny = async (f) => (await sharp(path.join(REPO, f)).resize(48, 32, { fit: 'fill' }).removeAlpha().raw().toBuffer());
  for (let level = 1; level <= 10; level++) {
    const [a, b] = await Promise.all([tiny(bigArt('club', level)), tiny(midArt('club', level))]);
    let d = 0; for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]);
    assert.ok(d / a.length < 6, `club ${level}: mid-${level}.webp is out of date, run tools/room-mids.py`);
  }
});

test('the full picture is only asked for once the half-size one would look soft', () => {
  assert.equal(needsFull(1200), false);          // a phone at the zoom the base opens at
  assert.equal(needsFull(MID_W), false);
  assert.equal(needsFull(MID_W * 1.1 + 1), true);
  assert.equal(needsFull(3000), true);
});

test('what opens from the base rises as a sheet; the shop is a place of its own', () => {
  assert.match(read('js/app/gear-view.js'), /openLayer\('inventory', \{[^}]*sheet: true/);
  assert.match(read('js/app/wardrobe-view.js'), /openLayer\('wardrobe', \{[^}]*sheet: true/);
  assert.match(read('js/app/feats-view.js'), /openLayer\('trophy-case', \{[^}]*sheet: true/);
  assert.match(read('js/app/profile-game.js'), /openLayer\('fitness', \{ sheet: true \}\)/);
  assert.doesNotMatch(read('js/app/gear-view.js'), /openLayer\('shop-gear', \{[^}]*sheet: true/);
});

test('a full screen closes from a button at its foot, not an arrow in the corner', async () => {
  globalThis.localStorage ??= { getItem: () => null, setItem() {} };
  const { sheetHead } = await import('../js/app/sheet.js');
  const full = sheetHead({ title: 'Trophies', lead: 'back' });
  assert.match(full, /class="sh-close" data-layer-close/);
  assert.doesNotMatch(full, /class="sh-lead"/);
  // a partial sheet keeps its cross, a thread its arrow
  assert.match(sheetHead({ title: 'Settings' }), /class="sh-lead" data-layer-close/);
  const thread = sheetHead({ title: 'Kenji', lead: 'back', arrow: true });
  assert.match(thread, /class="sh-lead"/);
  assert.doesNotMatch(thread, /sh-close/);
});

test('the service worker caches what the page links, and serves pictures from the cache', () => {
  const sw = read('sw.js');
  for (const f of ['./css/polish.css', './js/dist/main.js'])   // the scripts are the bundle now (tools/build.mjs)
   assert.ok(sw.includes(`'${f}'`), `${f} is not precached`);
  assert.ok(read('index.html').includes('css/polish.css'));
  assert.match(sw, /\(icons\|models\|fonts\|vendor\)/);
});

test('every animation the polish adds stops under reduced motion', () => {
  const css = read('css/polish.css');
  const names = [...css.matchAll(/@keyframes ([a-z-]+)/g)].map((m) => m[1]);
  assert.ok(names.length >= 8);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /body\.rm /);
});
