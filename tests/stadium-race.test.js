// The stadium race's rules (js/core/stadium.js): laps of 1 km, the halfway stop, what counts, the club's km.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  raceAt, EPOCH, WARM_MS, RACE_MS, bossShare, halfwayOf, halfwayPhase, HALFWAY, STALL, CATCH_UP, lapOf, raceRefusal,
  raceEntries, clubKmAt, contributors, raceResult, replayEvents, cheerKm, bossKm,
} from '../js/core/stadium.js';

const race = raceAt(EPOCH + WARM_MS + 1);
const at = (p) => race.start + p * RACE_MS;
const run = (km, p, extra = {}) => ({ user_id: 'u1', name: 'Ana', type: 'run', strava_activity_id: 1,
  actual: { distanceKm: km, movingSec: km * 330, startUtc: new Date(at(p)).toISOString() }, ...extra });

test('a lap is a km: laps done and how far round the next', () => {
  assert.deepEqual(lapOf(0), { laps: 0, f: 0 });
  const l = lapOf(37.25);
  assert.equal(l.laps, 37); assert.ok(Math.abs(l.f - 0.25) < 1e-9);
  assert.deepEqual(lapOf(-3), { laps: 0, f: 0 });
});

test('the boss stops at halfway, bursts, and is back on his even pace at 3/4, finishing on time', () => {
  assert.equal(bossShare(0.25), 0.25);
  assert.equal(bossShare(0.5), 0.5);
  assert.equal(bossShare(0.5 + STALL / 2), 0.5, 'stopped');
  const b = bossShare(0.6);
  assert.ok(b > 0.5 && b < 0.6, 'behind his even line during the burst');
  assert.ok(Math.abs(bossShare(CATCH_UP) - CATCH_UP) < 1e-12);
  assert.equal(bossShare(1), 1);
  // never runs backwards
  for (let p = 0; p < 1; p += 0.001) assert.ok(bossShare(p + 0.001) >= bossShare(p) - 1e-12);
  assert.equal(halfwayPhase(0.4), 'before'); assert.equal(halfwayPhase(0.51), 'stopped');
  assert.equal(halfwayPhase(0.6), 'burst'); assert.equal(halfwayPhase(0.8), 'after');
});

test('each race has its halfway moment, the same everywhere, and they vary', () => {
  assert.equal(halfwayOf(7), halfwayOf(7));
  const ids = new Set(Array.from({ length: 40 }, (_, n) => halfwayOf(n).id));
  assert.ok(ids.size >= 4);
  for (const h of HALFWAY) assert.ok(h.fallback && h.clips.length);
});

test('anti-cheat: only outdoor Strava activities with a believable pace count', () => {
  assert.equal(raceRefusal(run(10, 0.1)), null);
  assert.equal(raceRefusal({ ...run(10, 0.1), type: 'gym' }), 'type');
  assert.equal(raceRefusal({ ...run(10, 0.1), strava_activity_id: null }), 'proof');
  assert.equal(raceRefusal(run(10, 0.1, { actual: { ...run(10, 0.1).actual, manual: true } })), 'manual');
  assert.equal(raceRefusal(run(10, 0.1, { actual: { ...run(10, 0.1).actual, trainer: true } })), 'indoor');
  assert.equal(raceRefusal(run(10, 0.1, { actual: { ...run(10, 0.1).actual, movingSec: 600 } })), 'pace', '10 km in 10 minutes');
  assert.equal(raceRefusal(run(0, 0.1)), 'distance');
});

test('the club km: weighted workouts in the race window, a cheer once a member, top contributors', () => {
  const ws = [
    run(10, 0.1),
    run(5, 0.2, { user_id: 'u2', name: 'Bo' }),
    { ...run(30, 0.3), type: 'bike', actual: { ...run(30, 0.3).actual, movingSec: 3600 } },   // 10 race km
    run(8, -0.1),          // before the race
    run(8, 1.1),           // after it
  ];
  const cheers = [{ user_id: 'u2', name: 'Bo', at: new Date(at(0.4)).toISOString() }, { user_id: 'u2', at: new Date(at(0.5)).toISOString() }];
  const e = raceEntries(race, ws, cheers);
  assert.equal(e.length, 4, 'three workouts in the window and one cheer');
  assert.equal(e.filter((x) => x.cheer).length, 1, 'one cheer per member per race');
  assert.equal(cheerKm(200), 0.3);
  assert.ok(Math.abs(clubKmAt(e, at(1)) - (10 + 5 + 10 + cheerKm(bossKm()))) < 1e-9);
  assert.equal(clubKmAt(e, at(0.15)), 10);
  const top = contributors(e);
  assert.equal(top[0].uid, 'u1'); assert.equal(top[0].km, 20); assert.equal(top[0].workouts, 2);
  assert.ok(top[1].cheered);
});

test('the result: the boss ahead, the club winning by reaching the distance first, or losing', () => {
  const e = raceEntries(race, [run(10, 0.1)], [], 20);
  const mid = raceResult(race, e, at(0.5), 20);
  assert.equal(mid.club, 10); assert.equal(mid.boss, 10); assert.ok(!mid.over);
  const lost = raceResult(race, e, race.end, 20);
  assert.ok(lost.lost && !lost.won);
  const big = raceEntries(race, [run(12, 0.1), run(9, 0.2)], [], 20);
  const won = raceResult(race, big, race.end, 20);
  assert.ok(won.won && won.over); assert.equal(won.wonAt, at(0.2));
});

test('a replay shows the sprints, cheers and the halfway stop between two times', () => {
  const e = raceEntries(race, [run(10, 0.1), run(4, 0.7)], [{ user_id: 'u3', at: new Date(at(0.6)).toISOString() }]);
  const ev = replayEvents(race, e, at(0.2), at(0.8));
  assert.deepEqual(ev.map((x) => x.kind), ['halfway', 'cheer', 'sprint']);
  assert.equal(ev[0].id, halfwayOf(race.n).id);
});
