// bluff.test.js: the club race's rules (js/core/bluff.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bluffScore, inKm, practice, phaseEnd, relay, partOf, gapOf, legsOf } from '../js/core/bluff.js';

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

test('the relay: who gets which part, where the race is, the gap', () => {
  assert.deepEqual([1, 2, 3, 6].map((n) => legsOf(n).join()), ['run', 'bike,run', 'swim,bike,run', 'swim,swim,bike,bike,run,run']);
  const p = (key, leg, spot = 'in') => ({ key, leg, spot });
  assert.deepEqual(relay([p('a', 'run'), p('b', 'run'), p('r', null, 'reserve'), p('c', null)]).map((l) => l.p.key + l.sport), ['bswim', 'cbike', 'arun']);
  const race = (a, b) => ({ teams: [a, b].map((share) => ({ share, players: [p('a'), p('b'), p('c')] })) });
  assert.deepEqual([partOf(race(0, 0)), partOf(race(0.1, 0.4)), partOf(race(0.8, null)), partOf(race(0, null), 'fog')], ['swim', 'bike', 'run', 'run']);
  assert.deepEqual([gapOf(0, 3), gapOf(2, 3), gapOf(-2.1, 3), gapOf(6, 1)], [0, 2, -4, 10]);
});

test('the practice race goes from the call to the line', () => {
  const p = practice({ crew: [{ key: 'a', name: 'A' }, { key: 'b', name: 'B' }], bots: ['x', 'y', 'z'], club: { name: 'C' }, look: {}, name: 'Me', rnd: () => 0.5 });
  p.call(20, 'run');
  assert.equal(p.next().phase, 'race');
  assert.ok(p.state.me.box && p.state.race.teams[0].players[0].banana);
  assert.equal(partOf(p.state.race), 'bike'); assert.ok(p.state.race.teams[0].players[1].points == null && p.state.race.teams[1].players[0].points > 0);
  p.throw('banana', 'bot:y');
  assert.equal(p.next().race.teams[1].share, null);
  const s = p.next(0.8);
  assert.equal(s.phase, 'done');
  assert.ok(s.race.teams[0].players[0].end.slip);
  assert.equal(s.me.final, 12);
  assert.ok(['us', 'them', 'tie'].includes(s.race.won));
  assert.equal(phaseEnd('race', 0), 60 * 3600e3);
});
