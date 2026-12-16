// bluff.test.js: the club race's rules (js/core/bluff.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bluffScore, inKm, relay, castOf, gapOf, bonusOf, legsOf, legOf, inPoints, floorFor, amountOf, splitOf, guessOf, rankRacers, topCast } from '../js/core/bluff.js';
import { practiceRace } from '../js/core/race-practice.js';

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

test('the practice race goes from the call to the result', () => {
  for (const queue of ['run', 'tri']) {
    const p = practiceRace({ crew: [{ key: 'a', name: 'A' }, { key: 'b', name: 'B' }], bots: ['x', 'y', 'z'], club: { name: 'C' }, look: {}, name: 'Me', queue, rnd: () => 0.5 });
    assert.deepEqual([p.state.phase, p.state.in.length, p.state.out.length], ['call', 1, 1]);
    p.nudge('b'); assert.equal(p.state.out[0].nudged, true);
    p.call(queue === 'tri' ? { bike: 40, run: 10 } : { run: 20 });
    const r = p.next(); assert.deepEqual([r.phase, r.race.lead, r.race.teams[1].players.length], ['ready', 'tie', 3]);
    assert.equal(p.next().phase, 'race');
    const s = p.state; assert.ok(s.me.box && s.me.hand.length === 4 && s.race.teams[0].players[0].banana && s.race.hidden.why === 'fog');
    assert.deepEqual(Object.keys(s.race.teams[0].sports), queue === 'tri' ? ['swim', 'bike', 'run'] : ['run']);
    assert.ok(s.race.teams.every((x) => x.players.every((q) => q.total === undefined)), 'no exact km of others on screen');
    p.throw('flare'); assert.equal(p.state.race.hidden, null);
    assert.equal(p.next().race.hidden.why, 'sunday');
    const e = p.next(0.8); const me = e.race.teams[0].players[0];
    assert.deepEqual([e.phase, me.end.made, me.end.slip, e.race.chart.length, e.race.won], ['done', false, true, 12, e.race.lead]);
  }
});

test('multisport calls: sports in race order, points not km, the floor, the split (0079)', () => {
  assert.deepEqual([legsOf({ legs: ['run', 'swim', 'x'] }), legsOf({ leg: 'bike' }), legsOf({})], [['swim', 'run'], ['bike'], ['run']]);
  assert.deepEqual([legOf({ legs: ['run', 'bike'] }), legOf({ legs: ['run', 'bike'], leg: 'run' }), legOf({ leg: 'swim' })], ['bike', 'run', 'swim']);
  assert.deepEqual([inPoints({ leg: 'run' }), inPoints({ legs: ['bike', 'run'] })], [false, true]);
  assert.deepEqual([amountOf(20, { leg: 'bike' }), amountOf(20.04, { legs: ['swim', 'run'] })], [{ n: 60, unit: 'km' }, { n: 20, unit: 'pts' }]);
  const floors = { swim: 6, bike: 10, run: 12, 'bike+run': 19 };
  assert.deepEqual([floorFor(floors, ['run', 'bike']), floorFor(floors, ['swim', 'run']), floorFor({}, ['swim'])], [19, 12, 3]);
  assert.deepEqual(splitOf({ legs: ['bike', 'run'], split: { bike: 3, run: 1 } }), { swim: 0, bike: 0.75, run: 0.25 });
  assert.deepEqual(splitOf({ legs: ['bike', 'run'] }), { swim: 0, bike: 0.5, run: 0.5 });
});

test('a big race: racers best first, the top 3 on the road with you among them', () => {
  const p = (key, call, part, more) => ({ key, call, part, spot: 'in', leg: 'run', ...more });
  const team = { players: [p('a', 20, 1, { end: { made: true } }), p('b', 30, 0.5), p('c', 10, 1), p('d', 40, 0.75), p('e', 8, 1), p('r', 50, 1, { spot: 'reserve' })] };
  assert.deepEqual([guessOf(team.players[0]), guessOf(team.players[1]), guessOf(team.players[5])], [22, 15, -1]);
  assert.deepEqual(rankRacers(team.players).map((x) => x.key), ['d', 'a', 'b', 'c', 'e']);
  assert.deepEqual(rankRacers(team.players, { key: 'e', points: 50 }).map((x) => x.key), ['e', 'd', 'a', 'b', 'c']);
  assert.deepEqual(topCast(team).map((x) => x.p.key), ['a', 'b', 'd']);
  assert.deepEqual(topCast(team, { key: 'c', points: 10 }).map((x) => x.p.key), ['a', 'c', 'd']);
  assert.equal(topCast({ players: team.players.slice(0, 3) }).length, 3);
});
