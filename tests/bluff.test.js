// bluff.test.js: the club race's rules (js/core/bluff.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bluffScore, inKm, practice, phaseEnd, relay, castOf, gapOf, bonusOf } from '../js/core/bluff.js';

test('the table the game is sold on: a call of 20', () => {
  assert.equal(bluffScore(22, 20), 24);
  assert.equal(bluffScore(22, 20, { banana: true }), 26);
  assert.equal(bluffScore(22, 20, { gel: true }), 25);
  assert.equal(bluffScore(18, 20), 18);
  assert.equal(bluffScore(18, 20, { banana: true }), 14);
  assert.equal(bluffScore(18, 20, { gel: true }), 18);
  assert.equal(bluffScore(0, 20, { banana: true }), 0);
  assert.deepEqual(['run', 'bike', 'swim'].map((s) => inKm(20, s)), [20, 60, 6.7]);
});

test('the relay: any mix of sports, who is on the course, the gap', () => {
  const p = (key, leg, more) => ({ key, leg, spot: 'in', ...more });
  assert.deepEqual(relay([p('a', 'run'), p('b', 'swim'), p('r', 'swim', { spot: 'reserve' }), p('c', null)]).map((l) => l.p.key + l.sport), ['bswim', 'arun', 'crun']);
  const team = { on: 'd', players: [p('a', 'run'), p('b', 'swim'), p('c', 'bike', { banana: {} }), p('d', 'run'), p('e', 'swim')] };
  assert.deepEqual(castOf(team, ['e']).map((x) => x.p.key), ['e', 'c', 'd']);
  assert.deepEqual([gapOf(0, 3), gapOf(2, 3), gapOf(-2.1, 3), gapOf(6, 1)], [0, 2, -4, 10]);
  assert.deepEqual([bonusOf({ end: { made: true, jump: true }, gel: {} }), bonusOf({ end: { slip: true } }), bonusOf({ end: {} })], [0.25, -0.2, 0]);
});

test('the practice race goes from the call to the line', () => {
  const p = practice({ crew: [{ key: 'a', name: 'A' }, { key: 'b', name: 'B' }], bots: ['x', 'y', 'z'], club: { name: 'C' }, look: {}, name: 'Me', rnd: () => 0.5 });
  p.call(20, 'run');
  assert.equal(p.next().phase, 'race');
  assert.ok(p.state.me.box && p.state.race.teams[0].players[0].banana);
  assert.deepEqual(p.state.race.teams.map((t) => t.on), ['b', 'bot:x']); assert.equal(p.state.race.teams[0].pts - p.state.race.teams[1].pts, p.state.race.gap); assert.ok(p.state.race.teams[0].players[1].points == null && p.state.race.teams[1].players[0].points > 0);
  p.throw('banana', 'bot:y');
  assert.equal(p.next().race.teams[1].share, null);
  const s = p.next(0.8);
  assert.equal(s.phase, 'done');
  assert.ok(s.race.teams[0].players[0].end.slip);
  assert.equal(s.me.final, 12);
  assert.ok(['us', 'them', 'tie'].includes(s.race.won));
  assert.equal(phaseEnd('race', 0), 60 * 3600e3);
});
