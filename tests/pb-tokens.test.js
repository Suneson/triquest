// PB tokens (js/core/pb-tokens.js): one per beaten best on a fastest distance; the first effort only sets the mark.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pbTokens, PB_DISTANCES } from '../js/core/pb-tokens.js';

let n = 0;
const D = (k) => new Date(Date.UTC(2026, 10, 2 + k)).toISOString().slice(0, 10);
const st = (date, type, km, min, actual = {}, over = {}) => ({
  id: `w${++n}`, date, type, intensity: 'steady', durationMin: min, completed: true, strava_activity_id: 8000 + n, source: 'strava',
  completedAt: `${date}T08:00:00.000Z`, metrics: { distanceKm: km },
  actual: { distanceKm: km, distanceM: Math.round(km * 1000), movingSec: min * 60, elapsedSec: min * 60, startUtc: `${date}T07:00:00Z`,
    sportType: { run: 'Run', bike: 'Ride', swim: 'Swim' }[type], ...actual },
  ...over,
});

test('twelve distances, the duel ones', () => assert.equal(PB_DISTANCES.length, 12));

test('the first effort sets the mark; only beating it earns a token', () => {
  const r = pbTokens([st(D(0), 'run', 5, 30), st(D(2), 'run', 5, 31), st(D(4), 'run', 5, 28)]);
  // the 28-minute 5 km beats both the 1 km and the 5 km marks; the slower one in between earns nothing
  assert.deepEqual(r.earned.map((e) => e.dist), ['1k', '5k']);
  assert.equal(r.bests['run:1k'], 336);
});

test('one session can beat several distances at once', () => {
  const r = pbTokens([st(D(0), 'run', 10, 60), st(D(3), 'run', 10, 50)]);
  // 1k, 5k and 10k all beaten by the faster 10 km
  assert.equal(r.tokens, 3);
});

test('typed-in or unproven sessions earn nothing', () => {
  const r = pbTokens([st(D(0), 'run', 5, 30), st(D(2), 'run', 5, 20, { manual: true }), st(D(3), 'run', 5, 20, {}, { strava_activity_id: null, source: 'plan' })]);
  assert.equal(r.tokens, 0);
});

test('Strava best efforts beat the pro-rated pace on a run', () => {
  const r = pbTokens([st(D(0), 'run', 6, 36), st(D(2), 'run', 6, 37, { bestEfforts: { '5k': 1500 } })]);
  assert.equal(r.tokens, 1);
  assert.equal(r.bests['run:5k'], 1500);
});
