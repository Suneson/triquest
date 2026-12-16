import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayKind, coinSplit, duelsOf, raceOf } from '../js/core/after-workout.js';
import { acwr, runVolumeJump } from '../js/core/load.js';

const plan = (date, o = {}) => ({ id: date, date, type: 'run', source: 'custom', durationMin: 40, metrics: {}, ...o });
const run = (date, o = {}) => plan(date, { completed: true, source: 'strava', strava_activity_id: '1', actual: { distanceKm: 8, durationMin: 40 }, metrics: { distanceKm: 8 }, ...o });

test('a planned rest day is rest, a day with nothing round it is free', () => {
  const w = [plan('2026-12-14'), plan('2026-12-16'), run('2026-12-15', { date: '2026-12-13' })];
  assert.equal(dayKind('2026-12-15', w, '2026-12-15'), 'rest');
  assert.equal(dayKind('2026-12-13', w, '2026-12-15'), 'done');
  assert.equal(dayKind('2026-12-14', w, '2026-12-15'), 'missed');
  assert.equal(dayKind('2026-12-16', w, '2026-12-15'), 'planned');
  assert.equal(dayKind('2026-12-25', w, '2026-12-15'), 'free');
  assert.equal(dayKind('2026-12-15', [], '2026-12-15'), 'free');
});

test('coins: yours and the club\'s always add up, and without the server\'s word they are all yours', () => {
  assert.deepEqual(coinSplit(37, 7), { total: 37, mine: 30, club: 7 });
  for (const no of [undefined, null, 0, NaN, -4]) assert.deepEqual(coinSplit(37, no), { total: 37, mine: 37, club: 0 });
  assert.equal(coinSplit(5, 90).mine, 0);
});

test('a running 1v1 in its sport counts the workout, one in another sport or not yours does not', () => {
  const c = { id: 'c', visibility: 'ranked', kind: 'distance', sport: 'run', state: 'open', starts_on: '2026-12-14', ends_on: '2026-12-16' };
  const w = run('2026-12-15');
  assert.equal(duelsOf(w, [w], [c], () => true, '2026-12-15').length, 1);
  assert.equal(duelsOf(w, [w], [{ ...c, sport: 'bike' }], () => true, '2026-12-15').length, 0);
  assert.equal(duelsOf(w, [w], [c], () => false, '2026-12-15').length, 0);
  assert.equal(duelsOf({ ...w, completed: false }, [w], [c], () => true, '2026-12-15').length, 0);
});

test('the club race: the weekend, the sports you called, only in the line-up, bosses told apart', () => {
  const s = { phase: 'race', go: '2026-12-18T00:00:00Z', me: { key: 'u', spot: 'in', calls: { bike: 40 } }, race: { teams: [{ players: [] }, { bots: true }] } };
  assert.deepEqual(raceOf(run('2026-12-19', { type: 'bike' }), s), { boss: true, rival: '' });
  assert.equal(raceOf(run('2026-12-19'), s), null);                       // run wasn't called
  assert.equal(raceOf(run('2026-12-16', { type: 'bike' }), s), null);     // before it started
  assert.equal(raceOf(run('2026-12-19', { type: 'bike' }), { ...s, me: { ...s.me, spot: 'bench' } }), null);
  assert.equal(raceOf(run('2026-12-19', { type: 'bike' }), { ...s, phase: 'call', race: null }), null);
  // version 2: one leg, and a real club
  assert.deepEqual(raceOf(run('2026-12-19'), { ...s, me: { key: 'u', leg: 'run' }, race: { teams: [{}, { club: { name: 'Los Alisios' } }] } }), { boss: false, rival: 'Los Alisios' });
  assert.equal(raceOf(run('2026-12-19'), null), null);
});

test('when older details are gone, the load says it does not know instead of calling a spike', () => {
  const w = [run('2026-12-15'), run('2026-12-14'), { id: 'old', date: '2026-12-01', type: 'run', completed: true, faded: true, durationMin: null, metrics: {}, kept: { xp: 50 } }];
  const a = acwr(w, '2026-12-15');
  assert.equal(a.zone, 'unknown'); assert.equal(a.ratio, 0); assert.equal(a.acute, 80);
  assert.equal(runVolumeJump([run('2026-12-15'), { ...w[2], date: '2026-12-08' }, run('2026-12-09')], '2026-12-15').pctChange, null);
});
