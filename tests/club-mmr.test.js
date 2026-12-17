// Clubs matched on a hidden rating (0072_club_mmr.sql, js/core/bluff.js mmrOf): 3v3, 6v6, 9v9 queues, a club too strong
// for anyone races the bosses, league points after the result. Runs every migration in PGlite.
import { test } from 'node:test';
import assert from 'node:assert/strict';
// Version 2 (points), as it was before 0082_race_v3.sql; version 3 is in race-v3-sql.test.js.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BLUFF, mmrOf, queueOf, fairOf } from '../js/core/bluff.js';

let PGlite = null;
try { ({ PGlite } = await import('@electric-sql/pglite')); } catch { /* not installed */ }
const skip = !PGlite && 'PGlite not installed';
const id = (x) => `00000000-0000-0000-0000-0000000000${x}`;
const team = (h) => Array.from({ length: 9 }, (_, i) => id(`${h}${i}`));
const K = team('a'); const L = team('b'); const M = team('c');

test('queues and fairness (pure)', () => {
  assert.deepEqual([1, 2, 3, 5, 6, 8, 9, 14].map((n) => queueOf(n)), [1, 2, 3, 3, 6, 6, 9, 9]);
  assert.deepEqual([queueOf(14, 6), queueOf(5, 9), queueOf(8, 3)], [6, 3, 3]);
  assert.equal(fairOf(30, 44, 3), true); assert.equal(fairOf(30, 60, 3), false);
  assert.equal(mmrOf(), BLUFF.minCall);
  assert.equal(mmrOf({ rp7: 70 }), 15);                       // half of 70 for 3 days, nothing older
  assert.equal(mmrOf({ xp: 1400, weeks: 4 }), 15);            // 350 XP a week at 1 point per 10 XP, for 3 days
  assert.equal(mmrOf({ rp7: 999 }), BLUFF.maxCall);
});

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
  for (const [club, us] of [['Kestrel', K], ['Lynx', L], ['Mako', M]]) {
    const cid = (await db.query(`insert into public.clubs (name, crest) values ($1, 'wave') returning id`, [club])).rows[0].id;
    for (const [i, u] of us.entries()) {
      await db.query(`insert into auth.users (id, email) values ($1, $2)`, [u, `${u.slice(-2)}@test`]);
      await db.query(`insert into public.club_members (club_id, user_id, role) values ($1, $2, $3)`, [cid, u, i ? 'member' : 'owner']);
    }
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

test('clubs are matched on their racers\' hidden rating', { skip }, async () => {
  const db = await freshDb(); await db.exec(`create or replace function public.bluff_map(p_week date) returns text language sql stable as $$ select 'village' $$;`);   // the race as it was; maps in bluff-maps-sql
  const act = async (u, sql) => { await db.query(`select set_config('test.uid', $1, false)`, [u]); return (await db.query(`select ${sql} as j`)).rows[0].j; };
  const { k: _k, scale: _s, min: _m, ...league } = BLUFF.league;   /* the Elo keys came with 0093 */
  assert.deepEqual((await db.query('select public.bluff_rules() r')).rows[0].r, { ...BLUFF, league });

  // Kestrel and Lynx run a little; Mako a lot, weeks back too
  for (const u of [...K, ...L]) await workout(db, u, 'run', '2026-12-08T08:00:00Z', 6);
  for (const u of M) for (const d of ['2026-11-20', '2026-11-27', '2026-12-04', '2026-12-06', '2026-12-08']) await workout(db, u, 'run', `${d}T08:00:00Z`, 20);

  // the SQL rating is the JS one
  const x = (await db.query(`select public.bluff_sum($1, t - interval '7 days', t, 'run') rp7,
      (select sum(public.contest_xp(w)) from public.workouts w where w.user_id = $1 and public.bluff_at(w) > t - interval '7 days') xp7,
      (select sum(public.contest_xp(w)) from public.workouts w where w.user_id = $1) xp,
      extract(epoch from t - (select min(public.bluff_at(w)) from public.workouts w where w.user_id = $1)) / 604800 weeks,
      public.bluff_mmr($1, 'run', t) mmr from (select '2026-12-11T00:00Z'::timestamptz t) q`, [M[0]])).rows[0];
  assert.equal(Number(x.mmr), mmrOf({ rp7: Number(x.rp7), xp7: Number(x.xp7), xp: Number(x.xp), weeks: Number(x.weeks) }));
  const kr = Number((await db.query(`select public.bluff_mmr($1, 'run', '2026-12-11T00:00Z') m`, [K[0]])).rows[0].m);
  assert.ok(Number(x.mmr) > 2 * kr, `Mako ${x.mmr} vs Kestrel ${kr}`);
  assert.equal(Number((await db.query(`select public.bluff_mmr($1, 'swim', '2026-12-11T00:00Z') m`, [K[0]])).rows[0].m), BLUFF.minCall, 'another sport');

  // Thursday: everyone calls; only the owner picks the queue
  await at(db, '2026-12-10T10:00:00Z');
  await fails(act(K[1], 'public.bluff_size(6)'), 'bluff:owner');
  await fails(act(K[0], 'public.bluff_size(4)'), 'bluff:range');
  const s = await act(L[0], 'public.bluff_size(6)');
  assert.deepEqual([s.club.size, s.club.owner], [6, true]);
  assert.equal((await act(L[1], 'public.bluff_state()')).club.owner, false);
  await act(L[0], 'public.bluff_size(null)');
  for (const u of [...K, ...L, ...M]) await act(u, `public.bluff_call(${M.includes(u) ? 30 : 10}, null, 'run')`);

  // Friday: Kestrel 9 against Lynx 9; Mako, much stronger, races 9 bosses set to its own racers
  await at(db, '2026-12-11T09:00:00Z');
  const k = await act(K[0], 'public.bluff_state()');
  assert.deepEqual([k.race.size, k.race.teams.map((t) => t.club.name)], [9, ['Kestrel', 'Lynx']]);
  const m = await act(M[0], 'public.bluff_state()');
  assert.deepEqual([m.race.size, m.race.teams[1].bots, m.race.teams[1].players.length], [9, true, 9]);
  const bots = (await db.query(`select bots, mmr from public.bluff_races where club_b is null`)).rows[0];
  const mm = Number(x.mmr);
  assert.ok(bots.bots.every((b) => b.total >= 0.85 * mm - 0.1 && b.total <= 1.15 * mm + 0.1), 'the bosses are as good as Mako');
  assert.equal(Number(bots.mmr.a), Math.round(9 * mm * 10) / 10);

  // Monday: the results move the league points, once
  await at(db, '2026-12-14T10:00:00Z');
  await act(K[0], 'public.bluff_state()'); await act(M[0], 'public.bluff_state()');
  await db.query('select public.bluff_roll()');
  const lg = Object.fromEntries((await db.query(`select c.name, l.points, l.wins + l.ties + l.losses as n from public.club_league l join public.clubs c on c.id = l.club_id`)).rows.map((r) => [r.name, r]));
  assert.deepEqual(Object.keys(lg).sort(), ['Kestrel', 'Lynx'], 'the bosses give no league points');
  assert.deepEqual(Object.values(lg).map((r) => r.n), [1, 1]);
  const won = (await act(K[0], 'public.bluff_state()')).race.won;
  assert.equal(lg.Kestrel.points, won === 'us' ? 30 : won === 'tie' ? 10 : 0);
  assert.equal(lg.Lynx.points, won === 'them' ? 30 : won === 'tie' ? 10 : 0);
  // the boss board: Mako is on it if it beat the bosses, by its margin a racer
  const mw = (await act(M[0], 'public.bluff_state()')).race; const bb = await act(M[0], 'public.bluff_boss_board()');
  assert.equal(bb.month, '2026-12-01');
  if (mw.won === 'us') assert.deepEqual([bb.clubs, bb.top[0].name, bb.top[0].mine, bb.mine.place, bb.top[0].size], [1, 'Mako', true, 1, 9]);
  else assert.deepEqual([bb.clubs, bb.top, bb.mine], [0, [], null]);
  assert.equal(Number((await act(K[0], 'public.club_board()')).league), lg.Kestrel.points);

  // a club queued for 6 isn't paired with a 9
  await at(db, '2026-12-17T10:00:00Z');
  await act(L[0], 'public.bluff_size(6)');
  for (const u of [...K, ...L]) await act(u, `public.bluff_call(10, null, 'run')`);
  await at(db, '2026-12-18T09:00:00Z');
  const k2 = await act(K[0], 'public.bluff_state()'); const l2 = await act(L[0], 'public.bluff_state()');
  assert.deepEqual([k2.race.size, k2.race.teams[1].bots, l2.race.size, l2.race.teams[1].bots], [9, true, 6, true]);
  assert.deepEqual(l2.race.teams[0].players.map((p) => p.spot).filter((x) => x === 'reserve').length, 3);
});
