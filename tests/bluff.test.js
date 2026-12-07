// bluff.test.js: the club race's rules (js/core/bluff.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bluffScore, inKm, practice, phaseEnd } from '../js/core/bluff.js';

test('the table the game is sold on: a call of 20', () => {
  assert.equal(bluffScore(22, 20), 24);
  assert.equal(bluffScore(22, 20, { banana: true }), 26);
  assert.equal(bluffScore(22, 20, { gel: true }), 25);
  assert.equal(bluffScore(18, 20), 18);
  assert.equal(bluffScore(18, 20, { banana: true }), 14);
  assert.equal(bluffScore(18, 20, { gel: true }), 18);
  assert.equal(bluffScore(0, 20, { banana: true }), 0);
  assert.deepEqual(inKm(20), { run: 20, bike: 60, swim: 6.7 });
});

test('the practice race goes from the call to the line', () => {
  const p = practice({ crew: [{ key: 'a', name: 'A' }, { key: 'b', name: 'B' }], bots: ['x', 'y', 'z'], club: { name: 'C' }, look: {}, name: 'Me', rnd: () => 0.5 });
  p.call(20);
  assert.equal(p.next().phase, 'race');
  assert.ok(p.state.me.box && p.state.race.teams[0].players[0].banana);
  p.throw('banana', 'bot:y');
  assert.equal(p.next().race.teams[1].share, null);
  const s = p.next(0.8);
  assert.equal(s.phase, 'done');
  assert.ok(s.race.teams[0].players[0].end.slip);
  assert.equal(s.me.final, 12);
  assert.ok(['us', 'them', 'tie'].includes(s.race.won));
  assert.equal(phaseEnd('race', 0), 60 * 3600e3);
});
