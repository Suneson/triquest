// The content calendar (js/core/releases.js): what is out at launch, what comes later, and the server's copy.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LAUNCH, waveDay, waveOf, isOut } from '../js/core/releases.js';
import { KIT_SHOP, SECTIONS, STANDOUT, demoShelf, kitOut, PER_SECTION } from '../js/core/kit-shop.js';
import { BOSSES, bossesOut, bossOfWeek } from '../js/core/bosses.js';
import { migration, MIGRATION } from '../tools/releases-sql.mjs';

test('waves: two weeks apart from the launch; wave 0 is always out', () => {
  assert.equal(waveDay(0), '2000-01-01');
  assert.equal(waveDay(1), '2026-12-21');
  assert.equal(waveOf(5, 6, 1), 0);
  assert.equal(waveOf(6, 6, 1), 1);
  assert.equal(waveOf(13, 8, 4), 2);
  assert.ok(isOut(0, '2026-01-01'));
  assert.ok(!isOut(1, LAUNCH));
});

test('the launch shelf is full: 4 per section for both bodies, every day', () => {
  for (const body of ['male', 'female']) {
    for (const day of [LAUNCH, '2026-12-08', '2026-12-13']) {
      const shelf = demoShelf(body, day);
      for (const s of SECTIONS) assert.equal(shelf.filter((i) => i.section === s.id).length, PER_SECTION, `${body} ${s.id} ${day}`);
    }
  }
});

test('a few outfits at launch, the rest later; standout ones come after the everyday ones in their section', () => {
  const launch = kitOut(LAUNCH).length;
  assert.ok(launch >= 28 && launch <= 40, `${launch} at launch`);
  assert.ok(KIT_SHOP.some((k) => k.wave > 6));
  for (const s of SECTIONS) {
    const sec = KIT_SHOP.filter((k) => k.section === s.id);
    const lastPlain = Math.max(...sec.filter((k) => !STANDOUT.has(k.id)).map((k) => k.wave));
    for (const k of sec.filter((x) => STANDOUT.has(x.id))) assert.ok(k.wave >= lastPlain, k.id);
  }
});

test('four bosses at launch, one per sport; the Siege only brings bosses that are out', () => {
  const out = bossesOut(LAUNCH);
  assert.equal(out.length, 4);
  assert.deepEqual(new Set(out.map((b) => b.sport)), new Set(['triathlon', 'running', 'cycling', 'swimming']));
  for (let w = 0; w < 12; w++) {
    const ms = Date.UTC(2026, 11, 10 + w * 7);
    const b = bossOfWeek(ms);
    // the week's boss shows from Monday as the coming weekend's, so a new one may be announced before its Friday
    assert.ok(b.releaseOn <= new Date(ms + 6 * 864e5).toISOString().slice(0, 10), `${b.id} week ${w}`);
  }
  assert.equal(BOSSES.filter((b) => b.wave === 0).length, 4);
});

test('0048_releases.sql is what tools/releases-sql.mjs writes', () => {
  assert.equal(readFileSync(MIGRATION, 'utf8'), migration(), 'run node tools/releases-sql.mjs');
});

test('the weekend line-up: no boss twice in a row, every boss out comes round, a newcomer debuts on its own weekend (the last of its month)', async () => {
  const { bossSchedule } = await import('../js/core/bosses.js');
  const s = bossSchedule();
  for (let i = 1; i < s.length; i++) assert.notEqual(s[i].id, s[i - 1].id, s[i].start);
  for (const b of BOSSES) {
    const first = s.find((x) => x.id === b.id);
    assert.ok(first, b.id);
    assert.ok(first.start >= b.releaseOn || b.wave === 0, b.id);
    if (b.wave > 0) {
      const day = new Date(Date.parse(b.releaseOn));
      assert.equal(first.start, b.releaseOn, `${b.id} debuts the weekend it comes out`);
      assert.equal(day.getUTCDay(), 5, `${b.id} on a Friday`);
      assert.notEqual(new Date(day.getTime() + 7 * 864e5).getUTCMonth(), day.getUTCMonth(), `${b.id} the month's last Friday`);
    }
  }
});
