// Ranked 1v1s on both sides: 0044_ranked.sql must hold js/core/ranked.js's rules and give the same
// trophies, and a ranked duel must post on the poster's board, take one other person from the same
// board, hold their coins in escrow and pay the winner. Runs every migration in PGlite (skipped when
// it isn't installed).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MATCH_RULES, RANKED_RULES, tierOf, standingFrom, deltaFor, stakesOf, stakesName } from '../js/core/ranked.js';

let PGlite = null;
try { ({ PGlite } = await import('@electric-sql/pglite')); } catch { /* not installed */ }

const U = { ana: '00000000-0000-0000-0000-00000000c0a1', ben: '00000000-0000-0000-0000-00000000c0b2', caro: '00000000-0000-0000-0000-00000000c0c3' };
const day = (k) => new Date(Date.now() + k * 864e5).toISOString().slice(0, 10);

async function freshDb() {
  const db = new PGlite();
  await db.exec(`
    create role authenticated; create role anon; create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb, created_at timestamptz default now());
    create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create or replace function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
    create publication supabase_realtime;
  `);
  const dir = fileURLToPath(new URL('../supabase/migrations/', import.meta.url));
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(dir + f, 'utf8'));
  for (const [name, id] of Object.entries(U)) {
    await db.query(`insert into auth.users (id, email, created_at) values ($1, $2, now() - interval '60 days')`, [id, `${name}@t`]);
    await db.query(`insert into public.profiles (id, display_name) values ($1, $2) on conflict (id) do update set display_name = excluded.display_name`, [id, name]);
  }
  return db;
}

let n = 0;
const st = (date, type, km, min) => ({
  id: `r${++n}`, date, type, durationMin: min, strava_activity_id: 7000 + n, completedAt: `${date}T08:00:00.000Z`, km,
  actual: { distanceKm: km, distanceM: Math.round(km * 1000), movingSec: min * 60, elapsedSec: min * 60, startUtc: `${date}T07:00:00Z`,
    sportType: { run: 'Run', bike: 'Ride', swim: 'Swim' }[type] },
});
async function put(db, uid, ws) {
  for (const w of ws) {
    await db.query(`insert into public.workouts (id, user_id, date, type, intensity, duration_min, distance_km, completed, completed_at,
        strava_activity_id, source, actual, exercises, extra) values ($1,$2,$3,$4,'steady',$5,$6,true,$7,$8,'strava',$9,'[]','{}')`,
    [w.id, uid, w.date, w.type, w.durationMin, w.km, w.completedAt, w.strava_activity_id, w.actual]);
  }
}
const as = (db, uid) => db.query(`select set_config('test.uid', $1, false)`, [uid]);
const code = (p) => p.then(() => 'ok', (e) => String(e.message).replace(/^.*ch:/, ''));
const coins = async (db, uid) => Number((await db.query('select coins from public.wallet_fold($1)', [uid])).rows[0].coins);
const history = () => [-20, -18, -16, -14, -12, -10].map((k) => st(day(k), 'run', 5, 30));
const meAll = async (db, uid) => { await as(db, uid); return (await db.query('select public.ranked_me() as m')).rows[0].m; };
const me = async (db, uid) => { const { ladders, ...m } = await meAll(db, uid); return m; };
async function post(db, uid, over = {}) {
  await as(db, uid);
  return (await db.query('select public.create_ranked($1) as id', [{ kind: 'best', sport: 'run', days: 2, stake: 50, params: {}, ...over }])).rows[0].id;
}
const backdate = (db, id, from, to) => db.query('update public.challenges set starts_on = $2, ends_on = $3 where id = $1', [id, day(from), day(to)]);

test('tiers and trophies in JS', () => {
  assert.deepEqual(stakesOf('bronze'), [20, 50, 100, 150, 200]);
  assert.deepEqual([10, 50, 60, 200].map((n) => stakesName(n, 'bronze')), ['low', 'low', 'high', 'high']);
  assert.equal(tierOf(500, 2), 'placement');
  assert.equal(tierOf(0, 3), 'bronze');
  assert.equal(tierOf(300, 9), 'silver');
  assert.equal(tierOf(2600, 40), 'champion');
  assert.equal(deltaFor(1, 2), 30); assert.equal(deltaFor(2, 1), -20); assert.equal(deltaFor(1, 1), 0);
  assert.equal(deltaFor(null, 1), -20); assert.equal(deltaFor(1, null), 30); assert.equal(deltaFor(null, null), 0);
  const r = (at, a, b) => ({ outcome: 'settled', created_at: at, rows: [{ user: 'me', place: a }, { user: 'x', place: b }] });
  // a loss first never goes below 0
  assert.deepEqual(standingFrom([r('2026-12-03', 1, 2), r('2026-12-01', 2, 1), r('2026-12-02', 1, 2)], 'me'), { trophies: 60, duels: 3, tier: 'bronze' });
});

test('a ranked duel: on your board, one taker, escrow, the winner paid, trophies', { skip: !PGlite && 'PGlite not installed' }, async () => {
  const db = await freshDb();
  for (const u of Object.values(U)) await put(db, u, history());
  assert.deepEqual(await me(db, U.ana), { trophies: 0, duels: 0, tier: 'placement', board: 'bronze', bonusLeft: 3 });
  const before = { ana: await coins(db, U.ana), ben: await coins(db, U.ben) };
  const id = await post(db, U.ana);
  const c = (await db.query('select * from public.challenges where id = $1', [id])).rows[0];
  assert.equal(c.visibility, 'ranked'); assert.equal(c.rank_tier, 'bronze'); assert.equal(c.payout, 'winner');
  assert.equal(c.starts_on.toISOString().slice(0, 10), day(1), 'it starts tomorrow');
  assert.equal(await coins(db, U.ana), before.ana - 50);
  // no card in the general room: the board is the stadium's
  assert.equal((await db.query('select count(*)::int as n from public.room_messages where challenge_id = $1', [id])).rows[0].n, 0);
  await as(db, U.ben); await db.query('select public.join_challenge($1)', [id]);
  await as(db, U.caro);
  assert.equal(await code(db.query('select public.join_challenge($1)', [id])), 'full', 'two people only');
  // the same two can't meet again this week
  const again = await post(db, U.ana, { kind: 'fastest', params: { dist: '15k' }, stake: 20 });
  await as(db, U.ben);
  assert.equal(await code(db.query('select public.join_challenge($1)', [again])), 'ranked_pair');
  await as(db, U.ana); await db.query('select public.cancel_challenge($1)', [again]);
  // the duel runs: Ana runs more
  await backdate(db, id, -6, -4);
  await put(db, U.ana, [st(day(-5), 'run', 12, 60), st(day(-4), 'run', 18, 90)]);   // only her longest counts: 18 km
  await put(db, U.ben, [st(day(-5), 'run', 6.7, 45)]);   // Ana sees 6: rounded to 2 km
  await as(db, U.ana);
  const before_ = (await db.query('select * from public.ranked_rivals()')).rows[0];
  const mid = { ana: await coins(db, U.ana), ben: await coins(db, U.ben) };
  assert.equal((await db.query('select public.resolve_challenge($1) as s', [id])).rows[0].s, 'settled');
  assert.equal(await coins(db, U.ana), mid.ana + 95 + 20, 'the pot of 100 less 5%, and the Bronze bonus');
  const after = (await db.query('select * from public.ranked_rivals()')).rows[0];
  assert.deepEqual([before_.mine, before_.theirs, before_.ahead].map(Number), [1800, 600, 1]); assert.deepEqual([after.mine, after.theirs, after.ahead].map(Number), [1800, 600, 1]);
  assert.equal(await coins(db, U.ben), mid.ben);
  assert.deepEqual(await me(db, U.ana), { trophies: 30, duels: 1, tier: 'placement', board: 'bronze', bonusLeft: 2 });
  assert.deepEqual(await me(db, U.ben), { trophies: 0, duels: 1, tier: 'placement', board: 'bronze', bonusLeft: 3 });
  // each ladder its own: the run duel is in run's, the others untouched
  const l = (await meAll(db, U.ana)).ladders;
  assert.deepEqual([l.run.trophies, l.run.duels, l.bike.duels, l.tri.duels], [30, 1, 0, 0]);
  const rows = (await db.query('select rows from public.challenge_results where challenge_id = $1', [id])).rows[0].rows;
  assert.deepEqual(rows.map((r) => r.bonus ?? 0), [20, 0]);
});

test('ranked limits: the board, its cap, the window, three at once', { skip: !PGlite && 'PGlite not installed' }, async () => {
  const db = await freshDb();
  assert.deepEqual((await db.query('select public.ranked_rules() as r')).rows[0].r, RANKED_RULES);
  for (const u of Object.values(U)) await put(db, u, history());
  await as(db, U.ana);
  assert.equal(await code(post(db, U.ana, { stake: 250 })), 'ranked_stake', 'Bronze bets 200 at most');
  assert.equal(await code(post(db, U.ana, { days: 5 })), 'window');
  assert.equal(await code(post(db, U.ana, { kind: 'climb', sport: 'bike' })), 'kind');
  assert.equal(await code(post(db, U.ana, { stake: 0 })), 'ranked_min', 'no free bets');
  // a duel on another board can't be taken
  const id = await post(db, U.ana, { stake: 20 });
  await db.query(`update public.challenges set rank_tier = 'silver' where id = $1`, [id]);
  await as(db, U.ben);
  assert.equal(await code(db.query('select public.join_challenge($1)', [id])), 'ranked_board');
  // four at once
  await post(db, U.ana, { stake: 20, kind: 'fastest', params: { dist: '400m' } });
  await post(db, U.ana, { stake: 20, sport: 'bike' });
  await post(db, U.ana, { stake: 20, sport: 'swim' });
  assert.equal(await code(post(db, U.ana, { stake: 20, sport: 'bike' })), 'ranked_active');
});

test('find a match: the same sport and near in trophies, 48 hours, no backing out', { skip: !PGlite && 'PGlite not installed' }, async () => {
  const db = await freshDb();
  assert.deepEqual((await db.query('select public.match_rules() as r')).rows[0].r, MATCH_RULES);
  const search = async (u, sport) => { await as(db, u); return (await db.query('select public.ranked_search($1) as s', [sport])).rows[0].s; };
  assert.equal((await search(U.ana, 'run')).state, 'searching');
  assert.equal((await search(U.ben, 'swim')).state, 'searching', 'another sport');
  await db.query(`update public.ranked_queue set trophies = 900 where user_id = $1`, [U.ana]);
  assert.equal((await search(U.ben, 'run')).state, 'searching', 'too far apart');
  await db.query(`update public.ranked_queue set created_at = now() - interval '7 hours' where user_id = $1`, [U.ana]);
  const m = await search(U.ben, 'run');
  assert.equal(m.state, 'matched', 'the search widens with the wait');
  const c = (await db.query(`select kind, sport, matched, stake, (ends_on - starts_on) as span, (starts_on - current_date) as lead from public.challenges where id = $1`, [m.id])).rows[0];
  assert.ok(MATCH_RULES.draws.run.some((d) => d.kind === c.kind));
  assert.deepEqual([c.sport, c.matched, c.stake, c.span, c.lead], ['run', true, 0, 1, 1]);
  assert.equal(await code(search(U.ben, 'run')), 'ranked_ladder', 'one duel per ladder');
  assert.equal((await db.query(`select 1 from public.notifications where kind = 'ranked_match'`)).rows.length, 2);
  assert.equal(await code(db.query('select public.decline_challenge($1)', [m.id])), 'matched');
  await as(db, U.ana);
  assert.deepEqual((await db.query('select public.ranked_search_look() as s')).rows[0].s, [], 'paired: looking does not search again');
  assert.equal(await code(db.query('select public.cancel_challenge($1)', [m.id])), 'matched');
  // the same two aren't paired again this week
  // (both are in a run duel already, so they search another ladder: every ladder at once)
  assert.equal((await search(U.ana, 'bike')).state, 'searching');
  assert.equal((await search(U.ana, 'tri')).state, 'searching');
  assert.deepEqual((await db.query('select public.ranked_search_look() as s')).rows[0].s.map((x) => x.sport), ['bike', 'tri']);
  assert.equal((await search(U.ben, 'bike')).state, 'searching', 'the same two not again this week');
  await as(db, U.ana);
  await db.query(`select public.ranked_search_stop('bike')`);
  assert.deepEqual((await db.query('select public.ranked_search_look() as s')).rows[0].s.map((x) => x.sport), ['tri']);
  await db.query('select public.ranked_search_stop()');
  assert.deepEqual((await db.query('select public.ranked_search_look() as s')).rows[0].s, []);
});

test('ladders: one best workout in swim, bike and run; every workout in points in triathlon', { skip: !PGlite && 'PGlite not installed' }, async () => {
  const db = await freshDb();
  const search = async (u, sport) => { await as(db, u); return (await db.query('select public.ranked_search($1) as s', [sport])).rows[0].s; };
  const score = async (id, u) => Number((await db.query('select s.score from public.challenges c, public.challenge_score(c, $2) s where c.id = $1', [id, u])).rows[0].score);
  // run: three short runs don't beat one long one
  await search(U.ana, 'run');
  let m = await search(U.ben, 'run');
  await db.query(`update public.challenges set kind = 'best', params = '{}' where id = $1`, [m.id]);
  const d1 = (await db.query('select starts_on from public.challenges where id = $1', [m.id])).rows[0].starts_on;
  const on = (k) => new Date(new Date(d1).getTime() + k * 864e5).toISOString().slice(0, 10);
  // (each at its own time of day: workouts that overlap are one)
  const at = (w, h) => ({ ...w, completedAt: `${w.date}T${h}:00:00.000Z`, actual: { ...w.actual, startUtc: `${w.date}T${h - 1}:00:00Z` } });
  await put(db, U.ana, [at(st(on(0), 'run', 5, 30), 8), at(st(on(0), 'run', 5, 30), 18), at(st(on(1), 'run', 5, 30), 8), at(st(on(1), 'bike', 60, 120), 15)]);
  await put(db, U.ben, [st(on(1), 'run', 10, 55)]);
  assert.deepEqual([await score(m.id, U.ana), await score(m.id, U.ben)], [500, 1000]);
  // triathlon: 72 hours, all of it in points (1 km run = 3 km ride = 333 m swim)
  await search(U.ana, 'tri');
  m = await search(U.caro, 'tri');
  const c = (await db.query('select kind, (ends_on - starts_on) as span from public.challenges where id = $1', [m.id])).rows[0];
  assert.deepEqual([c.kind, c.span], ['points', 2]);
  assert.equal(await score(m.id, U.ana), Math.round((15000 + 60000 / 3) / 10));
});
