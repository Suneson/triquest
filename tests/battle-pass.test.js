import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trackFor, passLevel, passMonthAt, rewardArt, REWARD_KINDS, LEVELS, LEVEL_XP } from '../js/core/battle-pass.js';
import { passMonth } from '../js/core/skins.js';
import { normaliseLook, modelFor, clipsFor, gearFor } from '../js/core/wardrobe.js';

test('the track has a free and a pass reward on every level, each a known kind', () => {
  const tr = trackFor('gingerbread');
  assert.equal(tr.length, LEVELS);
  for (const row of tr) for (const r of [row.free, row.pass]) assert.ok(REWARD_KINDS[r.kind], r.kind);
  assert.equal(tr.find((r) => r.pass.kind === 'decor').pass.of, 'gingerbread', "the month's own things carry its key");
  assert.equal(rewardArt({ kind: 'chest', of: 'rare' }), 'icons/AnimatedRewards/still/Rare.webp');
});

test('levels come from the month\'s XP and stop at the top', () => {
  assert.deepEqual(passLevel(0), { level: 0, into: 0, need: LEVEL_XP, done: false });
  assert.equal(passLevel(LEVEL_XP * 3 + 20).level, 3);
  assert.equal(passLevel(1e6).level, LEVELS);
  assert.equal(passLevel(1e6).done, true);
});

test('the pass month follows the calendar: December 2026 is gingerbread, January frostbite, year two 13-24', () => {
  assert.equal(passMonth(passMonthAt(Date.UTC(2026, 11, 10)).month).m.key, 'gingerbread');
  assert.equal(passMonth(passMonthAt(Date.UTC(2027, 0, 3)).month).m.key, 'frostbite');
  assert.equal(passMonthAt(Date.UTC(2027, 11, 3)).month, 24);
  assert.equal(passMonthAt(Date.UTC(2028, 0, 3)).month, 13);
});

test('a skin you own is worn whole: its own model, its body\'s clips, no accessories', () => {
  const id = 'skin-bp-f-12-gingerbread';
  const look = normaliseLook({ premium: id, gear: { hat: 'cap' } }, [id]);
  assert.equal(look.premium, id);
  assert.equal(modelFor(look), `models/chars/skins/${id}.glb`);
  assert.match(clipsFor(look), /female-clips/);
  assert.deepEqual(gearFor(look, [id]), []);
  assert.equal(normaliseLook({ premium: id }, []).premium, null, 'not owned: off');
});
