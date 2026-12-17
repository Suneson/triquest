// The Ranks road (js/core/rank-road.js, 0080_rank_road.sql): the rules match, cards open by rank, chests are claimed once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ROAD, REWARDS, roadRules, openCards, unlocksAt, claimable, roadShare, roadRank } from '../js/core/rank-road.js';

let PGlite = null;
try { ({ PGlite } = await import('@electric-sql/pglite')); } catch { /* not installed */ }
const skip = !PGlite && 'PGlite not installed';
const U = '00000000-0000-0000-0000-0000000000a1';

test('the road: nine ranks, a chest a division, most cards early', () => {
  assert.equal(ROAD[0][0], 0);
  assert.equal(new Set(ROAD.map((r) => r[1])).size, 9);
  assert.equal(REWARDS.length, ROAD.length - 1);
  assert.ok(REWARDS.every((r) => r.chest !== 'epic'), 'no epic chests are given out');
  assert.deepEqual(openCards(0), ['banana', 'gel', 'fog', 'flare']);
  assert.equal(openCards(600).length, 11);
  assert.equal(openCards(800).length, 14);
  assert.deepEqual(unlocksAt(1).cards, ['poker', 'buddy', 'espresso']);
  assert.deepEqual(claimable(120, [1]).map((r) => r.step), [2]);
  assert.equal(roadShare(0), 0); assert.equal(roadShare(5000), 1);
  assert.equal(roadRank(167), 1);
});

test('the server: same rules, cards dealt by rank, a chest a step once', { skip }, async () => {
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
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(dir + f, 'utf8'));
  await db.query(`insert into auth.users (id, email) values ($1, 'a@test')`, [U]);
  await db.query(`select set_config('test.uid', $1, false)`, [U]);
  const one = async (sql) => (await db.query(`select ${sql} as j`)).rows[0].j;
  assert.deepEqual(await one('public.rank_road_rules()'), roadRules());
  const best = (n) => db.exec(`create or replace function public.rank_best(p_user uuid) returns int language sql stable as $$ select ${n} $$;`);

  // a beginner's boxes: banana, gel and fog + flare only
  await best(0);
  for (let i = 1; i <= 5; i++) assert.deepEqual([...(await one(`public.bluff_hand(7, '${U}', ${i}, 'forest')`))].sort(), ['banana', 'fog', 'flare', 'gel'].sort());
  await best(800);
  const seen = new Set(); for (let i = 1; i <= 40; i++) for (const k of await one(`public.bluff_hand(7, '${U}', ${i}, 'forest')`)) seen.add(k);
  assert.ok(seen.has('mark') && !seen.has('relic'), 'Racer: up to recall, not the relic');

  // the road's chests: once each, only once reached
  await best(100);
  assert.deepEqual(await one('public.rank_road_me()'), { best: 100, rank: 0, claimed: [] });
  const c = await one('public.rank_road_claim(1)');
  assert.deepEqual([c.source, c.tier], ['rank', 'common']);
  await assert.rejects(db.query('select public.rank_road_claim(1)'), /road_claimed/);
  await assert.rejects(db.query('select public.rank_road_claim(3)'), /road_not_yet/);
  await assert.rejects(db.query('select public.rank_road_claim(99)'), /road_step/);
  assert.deepEqual((await one('public.rank_road_me()')).claimed, [1]);
});
