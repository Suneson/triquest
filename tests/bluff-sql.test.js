// The club race on the server (0063): the call and its floor, pairing, the bosses, boxes, reserves, the result, coins.
// Runs every migration in PGlite.
import { test } from 'node:test';
import assert from 'node:assert/strict';
// Version 2 (points), as it was before 0082_race_v3.sql; version 3 is in race-v3-sql.test.js.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BLUFF } from '../js/core/bluff.js';

let PGlite = null;
try { ({ PGlite } = await import('@electric-sql/pglite')); } catch { /* not installed */ }
const skip = !PGlite && 'PGlite not installed';
const id = (x) => `00000000-0000-0000-0000-0000000000${x}`;
const A = ['a1', 'a2', 'a3', 'a4'].map(id); const B = ['b1', 'b2', 'b3'].map(id); const C = id('c1');

async function freshDb() {
  const db = new PGlite();
  await db.exec(`
    create role authenticated; create role anon; create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb, created_at timestamptz default now());
    create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create or replace function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
    grant usage on schema auth to authenticated;
    create publication supabase_realtime;
  `);
  const dir = fileURLToPath(new URL('../supabase/migrations/', import.meta.url));
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql') && x < '0082').sort()) await db.exec(readFileSync(dir + f, 'utf8'));
  for (const [club, us] of [['Alpha', A], ['Bravo', B], ['Solo', [C]]]) {
    const cid = (await db.query(`insert into public.clubs (name, crest) values ($1, 'wave') returning id`, [club])).rows[0].id;
    for (const u of us) { await db.query(`insert into auth.users (id, email) values ($1, $2)`, [u, `${u.slice(-2)}@test`]); await db.query(`insert into public.club_members (club_id, user_id) values ($1, $2)`, [cid, u]); }
  }
  return db;
}
const at = (db, iso) => db.exec(`create or replace function public.bluff_now() returns timestamptz language sql stable as $$ select '${iso}'::timestamptz $$;`);
const fails = (p, code) => assert.rejects(p, (e) => (e.message || '').includes(code), code);
let n = 0;
const workout = (db, uid, type, iso, km) => db.query(
  `insert into public.workouts (id, user_id, date, type, completed, strava_activity_id, source, distance_km, duration_min, actual)
   values ($1, $2::uuid, $3::date, $4, true, $5::bigint, 'strava', $6::numeric, 60, jsonb_build_object('startUtc', $7::text, 'movingSec', 3600, 'distanceKm', $6::numeric))`,
  [`w${++n}`, uid, iso, type, 9000 + n, km, iso]);

test('the club race: call, pair, box, reserves, result', { skip }, async () => {
  const db = await freshDb(); await db.exec(`create or replace function public.bluff_map(p_week date) returns text language sql stable as $$ select 'village' $$;`);   // the race as it was; maps in bluff-maps-sql
  const act = async (u, sql, p = []) => { await db.query(`select set_config('test.uid', $1, false)`, [u]); return (await db.query(`select ${sql} as j`, p)).rows[0].j; };
  const state = (u) => act(u, 'public.bluff_state()');
  const { k: _k, scale: _s, min: _m, ...league } = BLUFF.league;   /* the Elo keys came with 0093 */
  assert.deepEqual((await db.query('select public.bluff_rules() r')).rows[0].r, { ...BLUFF, league });
  for (const [d, w] of [['2026-12-09T23:59Z', '2026-12-04'], ['2026-12-10T00:00Z', '2026-12-11'], ['2026-12-13T10:00Z', '2026-12-11'], ['2026-12-16T10:00Z', '2026-12-11']])
    assert.equal((await db.query(`select public.bluff_week($1::timestamptz)::text w`, [d])).rows[0].w, w, d);

  // Thursday. A1 ran 20 + 30 (45 km, capped) = 50 last week: 21.4 for three days, 90% = 20. And rode 60 km, 20 points: 8
  await workout(db, A[0], 'run', '2026-12-05T08:00:00Z', 20); await workout(db, A[0], 'run', '2026-12-06T08:00:00Z', 45);
  await workout(db, A[0], 'bike', '2026-12-08T08:00:00Z', 60);
  await at(db, '2026-12-10T10:00:00Z');
  const s0 = await state(A[0]);
  assert.deepEqual([s0.phase, s0.me.floors, s0.me.call, s0.in.length], ['call', { swim: 3, bike: 8, run: 20, 'swim+bike': 8, 'swim+run': 20, 'bike+run': 27, 'swim+bike+run': 27 }, null, 0]);
  // two sports: the floor is last week's in both (0079); the sports kept in race order, the main one the first
  await fails(act(A[0], `public.bluff_call(26, null, null, array['run', 'bike'])`), 'bluff:range');
  const sm = await act(A[0], `public.bluff_call(27, null, null, array['run', 'bike'])`);
  assert.deepEqual([sm.me.legs, sm.me.leg], [['bike', 'run'], 'bike']);
  await fails(act(A[0], 'public.bluff_call(19)'), 'bluff:range');
  await fails(act(A[0], 'public.bluff_call(91)'), 'bluff:range');
  assert.equal((await act(A[0], `public.bluff_call(30, null, 'run')`)).me.leg, 'run'); await act(A[0], 'public.bluff_call(30)');
  for (const u of [...A.slice(1), ...B, C]) await act(u, `public.bluff_call(20, null, '${u === B[1] ? 'swim' : 'run'}')`);
  const s1 = await act(A[1], `public.bluff_call(10, null, 'bike')`);   // changed his mind
  assert.equal(s1.in.length, 4);
  assert.ok(s1.in.every((p) => !('call' in p)), 'the calls are secret');
  await fails(act(A[0], `public.bluff_throw('banana', '${B[0]}')`), 'bluff:out');

  // Friday: Alpha (4, one in reserve) against Bravo; Solo gets a boss
  await db.query(`update public.bluff_calls set floor = 20`);
  await at(db, '2026-12-11T09:00:00Z');
  const s2 = await state(A[0]);
  assert.deepEqual([s2.phase, s2.race.size, s2.race.teams[0].club.name, s2.race.teams[1].club.name], ['race', 3, 'Alpha', 'Bravo']);
  assert.deepEqual(s2.race.teams[0].players.map((p) => p.spot), ['in', 'in', 'in', 'reserve']);
  assert.equal(s2.me.box, false);
  assert.deepEqual([s2.me.leg, s2.race.teams.map((t) => t.on)], ['run', [null, null]]);
  const solo = await state(C);
  assert.ok(solo.race.teams[1].bots && solo.race.teams[1].players[0].key.startsWith('bot:'));
  await fails(act(A[0], 'public.bluff_call(40)'), 'bluff:closed');
  await fails(act(A[0], `public.bluff_throw('banana', '${B[0]}')`), 'bluff:nobox');

  // boxes
  await workout(db, A[0], 'run', '2026-12-11T10:00:00Z', 32);   // 30 a day at most
  await workout(db, A[1], 'bike', '2026-12-11T10:00:00Z', 30); await workout(db, A[3], 'run', '2026-12-11T10:00:00Z', 21);
  await workout(db, A[0], 'bike', '2026-12-11T15:00:00Z', 60);   // not their sport
  await workout(db, B[0], 'run', '2026-12-11T11:00:00Z', 18); await workout(db, B[1], 'swim', '2026-12-11T10:00:00Z', 7);
  await at(db, '2026-12-12T09:00:00Z');
  const s3 = await state(A[0]);
  assert.deepEqual([Number(s3.me.points), s3.me.box], [30, true]);
  assert.deepEqual([s3.race.teams.map((t) => Number(t.pts)), s3.race.teams[1].on], [[40, 38], B[0]]);
  assert.deepEqual((await state(B[0])).race.teams.map((t) => Number(t.pts)), [38, 40]);
  assert.ok(s3.race.teams.every((t) => t.players.every((p) => p.points == null)), 'nobody else sees points');
  // A 30 + 10, B 18 + 21: 1 apart, shown as 2. Parts in quarters
  assert.deepEqual([Number(s3.race.gap), Number((await state(B[0])).race.gap), s3.race.teams[0].players[0].leg], [2, -2, 'run']);
  assert.deepEqual(s3.race.teams.map((t) => t.players.map((p) => p.part == null ? null : Number(p.part))), [[1, 1, 0, null], [0.75, 1, 0]]);
  assert.ok((await state(C)).race.teams[1].players[0].points != null, "a boss's are shown");
  await fails(act(A[0], `public.bluff_throw('banana', '${A[1]}')`), 'bluff:target');
  await fails(act(A[0], `public.bluff_throw('gel', '${A[0]}')`), 'bluff:target');
  await fails(act(A[0], `public.bluff_throw('gel', '${A[3]}')`), 'bluff:target');
  const s4 = await act(A[0], `public.bluff_throw('banana', '${B[0]}')`);
  assert.deepEqual([s4.me.box, s4.me.item.target, s4.race.teams[1].players.find((p) => p.key === B[0]).banana.by], [false, B[0], A[0]]);
  await fails(act(A[0], `public.bluff_throw('gel', '${A[1]}')`), 'bluff:used');
  await fails(act(A[1], `public.bluff_throw('banana', '${B[0]}')`), 'bluff:taken');
  await act(A[1], `public.bluff_throw('gel', '${A[0]}')`);
  await fails(act(A[3], `public.bluff_throw('gel', '${A[1]}')`), 'bluff:nobox');   // in reserve
  await act(B[1], `public.bluff_throw('banana', '${A[0]}')`);
  await act(A[0], `public.bluff_emote('laugh')`);
  await fails(act(A[0], `public.bluff_emote('rude')`), 'bluff:target');
  assert.equal((await state(B[0])).race.teams[1].players.find((p) => p.key === A[0]).emote, 'laugh');

  // Sunday: A3 hasn't trained, the reserve steps in. Then fog
  await at(db, '2026-12-13T13:00:00Z');
  const s5 = await state(A[0]);
  assert.deepEqual([s5.phase, s5.race.teams[1].share, s5.race.gap], ['fog', null, null]);
  assert.ok(s5.race.teams[1].players.every((p) => p.part == null && p.points == null));
  assert.equal((await state(C)).race.teams[1].players[0].points, null);
  assert.ok(s5.race.teams[0].share > 0);
  assert.deepEqual([Number(s5.race.teams[0].pts), s5.race.teams[1].pts, s5.race.teams[1].on], [62, null, null]);
  assert.equal(s5.race.teams[0].players.find((p) => p.key === A[2]).spot, 'out');
  await fails(act(B[0], `public.bluff_throw('gel', '${B[1]}')`), 'bluff:fog');
  await workout(db, B[0], 'run', '2026-12-13T20:30:00Z', 25);   // after the line

  // the result: A1 30 + 30 x 25% = 37.5; A2 10 + 1 = 11; A4 21 + 2 = 23. B1 18 - 4 = 14; B2 21 + 2 = 23; B3 0
  await at(db, '2026-12-13T21:01:00Z');
  const s6 = await state(A[0]);
  assert.deepEqual([s6.phase, s6.race.won, Number(s6.me.final), s6.me.coins], ['done', 'us', 37.5, 200]);
  assert.deepEqual(s6.race.teams.map((t) => Number(t.share)), [1, 0.5]);
  assert.equal(Number(s6.race.gap), 36);   // 71.5 - 37 = 34.5
  assert.deepEqual(s6.race.teams.map((t) => Number(t.pts)), [72, 36]);
  const end = (k) => s6.race.teams.flatMap((t) => t.players).find((p) => p.key === k).end;
  assert.deepEqual([end(A[0]), end(B[0])], [{ made: true, jump: true, slip: false }, { made: false, jump: false, slip: true }]);
  assert.deepEqual([(await state(B[0])).race.won, (await state(B[0])).me.coins, (await state(B[1])).me.coins, (await state(A[2])).me.coins], ['them', 0, 50, 0]);
  const coins = async (u) => Number((await db.query('select coins from public.wallet_fold($1)', [u])).rows[0].coins);
  const a = await coins(A[0]); await db.query(`update public.bluff_calls set coins = 0 where user_id = $1`, [A[0]]);
  assert.equal(a - await coins(A[0]), 200);
  assert.ok((await state(C)).race.won);
  // a new round on Thursday
  await at(db, '2026-12-17T08:00:00Z');
  assert.deepEqual([(await state(A[0])).phase, (await state(A[0])).me.call], ['call', null]);
  // a player can't reach the insides
  await db.exec('set role authenticated');
  await fails(db.query('select public.bluff_roll()'), 'permission denied'); await fails(db.query('select * from public.bluff_calls'), 'permission denied');
  await db.exec('reset role');
});

test('the maps: forest hides, summit only says who leads, a blizzard holds km back till its storm ends', { skip }, async () => {
  const { mapOf, stormsOf } = await import('../js/core/bluff-maps.js');
  const db = await freshDb();
  const act = async (u, sql) => { await db.query(`select set_config('test.uid', $1, false)`, [u]); return (await db.query(`select ${sql} as j`)).rows[0].j; };
  const state = (u) => act(u, 'public.bluff_state()');
  for (const w of ['2026-12-04', '2026-12-11', '2026-12-18', '2026-12-25', '2027-01-01', '2027-03-12']) {
    const q = (await db.query(`select public.bluff_map($1::date) m, public.bluff_storms($1::date) s`, [w])).rows[0];
    assert.deepEqual([q.m, q.s], [mapOf(w), stormsOf(w)], w);
  }
  const day = (w, n, h) => new Date(Date.parse(`${w}T00:00:00Z`) + (n * 24 + h) * 36e5).toISOString();
  const weekend = async (w) => {
    await at(db, day(w, -1, 10));
    const s = await state(A[0]); assert.equal(s.map, mapOf(w)); assert.equal(s.storms, null, 'the storms are told on Friday');
    for (const u of [...A.slice(0, 3), ...B]) await act(u, `public.bluff_call(20, null, 'run')`);
    await workout(db, A[0], 'run', day(w, 0, 6), 10); await workout(db, B[0], 'run', day(w, 0, 7), 14);
  };
  // Dark Forest: no share, no points, no gap from the other club, all weekend
  await weekend('2026-12-11'); await at(db, day('2026-12-11', 0, 12));
  let s = await state(A[0]);
  assert.deepEqual([s.map, s.phase, s.race.teams[1].share, s.race.teams[1].pts, s.race.teams[1].on, s.race.gap], ['forest', 'race', null, null, null, null]);
  assert.ok(s.race.teams[0].share > 0 && s.race.teams[1].players.every((p) => p.part == null));
  assert.equal(s.me.box, true, 'the box still opens');
  // the Lantern: the forest's fog lifts for A for 6 h
  await db.exec(`create or replace function public.bluff_hand(p_race bigint, p_user uuid, p_n int, p_map text) returns text[] language sql stable as $$ select array['banana', 'gel', 'relic', 'fog'] $$;`);
  s = await act(A[0], `public.bluff_throw('relic')`);
  assert.deepEqual([s.race.teams[1].share > 0, Number(s.race.gap), (await state(B[0])).race.teams[1].share], [true, -4, null]);
  await at(db, day('2026-12-11', 0, 18.5)); assert.equal((await state(A[0])).race.teams[1].share, null, 'for 6 h');
  // Summit Pass: only who's ahead
  await weekend('2026-12-18'); await at(db, day('2026-12-18', 0, 12));
  s = await state(A[0]);
  assert.deepEqual([s.map, s.race.teams[1].share, s.race.gap], ['summit', null, -1]);
  assert.equal((await state(B[0])).race.gap, 1);
  // Blizzard Ridge: storms 18-21 and 44-47 h. B1 runs in the first: it shows at 21 h
  await weekend('2026-12-25');
  await workout(db, B[0], 'run', day('2026-12-25', 0, 19), 8);
  await at(db, day('2026-12-25', 0, 20)); s = await state(A[0]);
  assert.deepEqual([s.map, s.storms], ['blizzard', [[18, 21], [44, 47]]]);
  assert.equal(Number(s.race.gap), -4, 'the storm hides the 8');
  assert.equal(Number((await state(B[0])).race.gap), 12, 'your own km always show');
  await at(db, day('2026-12-25', 0, 21)); s = await state(A[0]);
  assert.equal(Number(s.race.gap), -12, 'it lands when the storm ends');
});

test('the cards: fog bomb, flare, horn, envelope, poker, recall, buddy, mark', { skip }, async () => {
  const db = await freshDb(); await db.exec(`create or replace function public.bluff_map(p_week date) returns text language sql stable as $$ select 'village' $$;`);
  const act = async (u, sql) => { await db.query(`select set_config('test.uid', $1, false)`, [u]); return (await db.query(`select ${sql} as j`)).rows[0].j; };
  const state = (u) => act(u, 'public.bluff_state()');
  const w = '2026-12-11'; const day = (h) => new Date(Date.parse(`${w}T00:00:00Z`) + h * 36e5).toISOString();
  // a real hand: banana, gel and two more, the same each time
  const hand = (await db.query(`select public.bluff_hand(7, $1, 1, 'village') h, public.bluff_hand(7, $1, 1, 'village') g, public.bluff_hand(7, $1, 1, 'forest') f`, [A[0]])).rows[0];
  assert.deepEqual([hand.h.length, hand.h.slice(0, 2), hand.h], [4, ['banana', 'gel'], hand.g]);
  assert.ok(!hand.h.includes('relic') && new Set(hand.h).size === 4);
  await db.exec(`create or replace function public.bluff_hand(p_race bigint, p_user uuid, p_n int, p_map text) returns text[] language sql stable as $$
    select array['banana', 'gel', 'fog', 'flare', 'poker', 'buddy', 'horn', 'envelope', 'mark', 'recall', 'relic'] $$;`);   // every card, for the test

  await at(db, day(-14));
  for (const u of [...A.slice(0, 3), ...B]) await act(u, `public.bluff_call(20, null, 'run')`);
  for (const [u, h, km] of [[A[0], 6, 10], [A[1], 6, 6], [B[0], 6, 14], [B[1], 6, 4], [B[2], 6, 2]]) await workout(db, u, 'run', day(h), km);
  const gapOf = async (u) => Number((await state(u)).race.gap);

  // fog bomb: what A does now doesn't reach B for 12 h; a flare blows it away
  await at(db, day(9)); assert.deepEqual((await state(A[0])).me.hand.length, 11);
  await act(A[0], `public.bluff_throw('fog')`);
  await workout(db, A[0], 'run', day(10), 8);
  await at(db, day(10.2));
  assert.equal(await gapOf(B[0]), 4, 'B sees 20 v 16');
  assert.ok((await state(B[0])).race.teams[1].fx.fog, 'B sees the fog on A');
  assert.equal(await gapOf(A[0]), 4, 'A sees its own 24');
  await fails(act(A[1], `public.bluff_throw('fog')`), 'bluff:taken');
  await act(B[0], `public.bluff_throw('flare')`);
  assert.equal(await gapOf(B[0]), -4);
  await fails(act(B[1], `public.bluff_throw('flare')`), 'bluff:nofog');
  await fails(act(B[1], `public.bluff_throw('relic')`), 'bluff:target');   // not in the village

  // horn: A2 and A0 train in its 4 h and open another box; A1, who blew it, doesn't
  await at(db, day(10.25)); await act(A[1], `public.bluff_throw('horn')`);
  await workout(db, A[2], 'run', day(10.5), 3); await workout(db, A[0], 'run', day(10.6), 1);
  await at(db, day(10.75));
  assert.deepEqual([(await state(A[0])).me.box, (await state(A[1])).me.box, (await state(A[2])).me.box], [true, false, true]);
  assert.ok((await state(A[2])).race.teams[0].fx.horn && !('horn' in (await state(B[0])).race.teams[1].fx), "a horn is your club's");

  // envelope: A0's km from 11:00 show at 17:00. A at 12:00: 10 + 8 + 1 + 5 = 24, 6, 3 = 33; B 20
  await at(db, day(11)); await fails(act(A[0], `public.bluff_throw('envelope', null, 5)`), 'bluff:target');
  await act(A[0], `public.bluff_throw('envelope', null, 6)`);
  await workout(db, A[0], 'run', day(12), 5);
  await at(db, day(13));
  assert.deepEqual([await gapOf(B[0]), await gapOf(A[0])], [-8, 14]);
  assert.ok((await state(B[0])).race.teams[1].players.find((p) => p.key === A[0]).fx.envelope);
  await at(db, day(17)); assert.equal(await gapOf(B[0]), -14, 'it lands');

  // poker: B1's call is ? to A, not to B
  await act(B[1], `public.bluff_throw('poker')`);
  assert.deepEqual([(await state(A[0])).race.teams[1].players.find((p) => p.key === B[1]).call, (await state(B[0])).race.teams[0].players.find((p) => p.key === B[1]).call], [null, 20]);
  // recall: once, and everyone sees it was changed
  await fails(act(B[2], `public.bluff_throw('recall', null, 200)`), 'bluff:range');
  await act(B[2], `public.bluff_throw('recall', null, 10)`);
  const b2 = (await state(A[0])).race.teams[1].players.find((p) => p.key === B[2]);
  assert.deepEqual([b2.call, b2.fx.recall], [10, true]);
  // buddy A2 + A0 (A0 at 12:00, A2 at 13:30: within 3 h) and A2 marks B1 (A2 3 + 2 > B1 4)
  await at(db, day(11.5)); await act(A[2], `public.bluff_throw('buddy', '${A[0]}')`);
  await fails(act(A[2], `public.bluff_throw('mark', '${A[0]}')`), 'bluff:target');
  await act(A[2], `public.bluff_throw('mark', '${B[1]}')`);
  await workout(db, A[2], 'run', day(13.5), 2);
  await fails(act(A[2], `public.bluff_throw('gel', '${A[1]}')`), 'bluff:used');
  await at(db, day(69.1));
  const end = (await state(A[0])).race.teams[0].players;
  assert.deepEqual(end.map((p) => Number(p.end?.extra || 0)), [0.05, 0, 0.15]);
});

test('the club race with two sports: both count, the split shows (0079)', { skip }, async () => {
  const db = await freshDb(); await db.exec(`create or replace function public.bluff_map(p_week date) returns text language sql stable as $$ select 'village' $$;`);
  const act = async (u, sql) => { await db.query(`select set_config('test.uid', $1, false)`, [u]); return (await db.query(`select ${sql} as j`)).rows[0].j; };
  await at(db, '2026-12-10T10:00:00Z');
  await act(A[0], `public.bluff_call(20, null, 'run', array['bike', 'run'])`);
  for (const u of [A[1], A[2], ...B]) await act(u, `public.bluff_call(10, null, 'run')`);
  await at(db, '2026-12-11T09:00:00Z');
  await workout(db, A[0], 'run', '2026-12-11T10:00:00Z', 10); await workout(db, A[0], 'bike', '2026-12-11T12:00:00Z', 30);
  await workout(db, A[0], 'swim', '2026-12-11T14:00:00Z', 2);   // not ticked
  await at(db, '2026-12-12T09:00:00Z');
  const s = await act(A[0], 'public.bluff_state()');
  const me = s.race.teams[0].players.find((p) => p.key === A[0]);
  assert.deepEqual([Number(s.me.points), s.me.legs, s.me.leg, me.legs, me.split], [20, ['bike', 'run'], 'run', ['bike', 'run'], { bike: 0.5, run: 0.5 }]);
  assert.equal(s.race.teams[0].players.find((p) => p.key === A[1]).split, null);
});
