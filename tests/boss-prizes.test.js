// The boss days' prizes (js/core/boss-prizes.js, 0092_boss_prizes.sql): the ladder, the pictures, a month's claim
// handing them out, and the statues and cups as showcase trophies. Runs every migration in PGlite.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PRIZES, prizesFor, prizeArt, trophyId, fromTrophy, STANDS } from '../js/core/boss-prizes.js';
import { BOSS_TROPHIES, trophyArt, isTrophy } from '../js/core/showcase.js';

const root = fileURLToPath(new URL('../', import.meta.url));

test('the ladder: each tier has the ones below it', () => {
  assert.deepEqual(prizesFor(1), ['gold', 'cup1', 'chrome', 'crest', 'pennant']);
  assert.deepEqual(prizesFor(3), ['gold', 'cup3', 'chrome', 'crest', 'pennant']);
  assert.deepEqual(prizesFor(4), ['chrome', 'crest', 'pennant']);
  assert.deepEqual([prizesFor(1000), prizesFor(1001), prizesFor(0)], [['pennant'], [], []]);
  for (const b of BOSS_TROPHIES) for (const k of [...STANDS, 'crest', 'pennant']) assert.ok(existsSync(root + prizeArt(k, b)), `${k} ${b}`);
  assert.deepEqual(fromTrophy(trophyId('cup2', 'volt')), { kind: 'cup2', boss: 'volt' }); assert.deepEqual(fromTrophy('volt'), { kind: 'statue', boss: 'volt' });
  assert.equal(trophyArt('gold-volt'), 'icons/UI/rewards/statues/gold-volt.webp'); assert.ok(isTrophy('chrome-volt') && !isTrophy('chrome-nobody'));
  assert.equal(BOSS_TROPHIES.length, 30);
});

let PGlite = null;
try { ({ PGlite } = await import('@electric-sql/pglite')); } catch { /* not installed */ }
const skip = !PGlite && 'PGlite not installed';
const id = (x) => `00000000-0000-0000-0000-0000000000${x}`;

test('a month on the board: first and third claim, once', { skip }, async () => {
  const db = new PGlite();
  await db.exec(`
    create role authenticated; create role anon; create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb, created_at timestamptz default now());
    create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create or replace function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
    grant usage on schema auth to authenticated;
    create publication supabase_realtime;`);
  const dir = `${root}supabase/migrations/`;
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(dir + f, 'utf8'));
  assert.deepEqual((await db.query('select public.boss_days_rules() -> \'prizes\' p')).rows[0].p, PRIZES);
  for (const n of [1, 3, 4, 100, 1000, 1001]) assert.deepEqual((await db.query('select public.boss_month_prizes($1) p', [n])).rows[0].p, prizesFor(n), String(n));
  const act = async (u, sql) => { await db.query(`select set_config('test.uid', $1, false)`, [u]); return (await db.query(`select ${sql} as j`)).rows[0].j; };
  // November 2026: a0 first with 90 hits, a1 second, a2 third
  const users = ['a0', 'a1', 'a2'];
  for (const u of users) await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id(u), `${u}@t`]);
  await db.query(`insert into public.boss_hits (user_id, monday, hits) values ($1, '2026-11-02', 90), ($2, '2026-11-02', 80), ($3, '2026-11-09', 1)`, users.map(id));
  const boss = (await db.query(`select public.boss_of_month('2026-11-01') b`)).rows[0].b; assert.ok(boss);
  await act(id('a0'), `public.boss_days_claim('month', '2026-11-01')`);
  assert.deepEqual((await act(id('a0'), 'public.boss_trophies()')).sort(), [`chrome-${boss}`, `cup1-${boss}`, `gold-${boss}`].sort());
  const mine = (await db.query(`select kind from public.boss_prizes where user_id = $1 order by kind`, [id('a0')])).rows.map((r) => r.kind);
  assert.deepEqual(mine, ['chrome', 'crest', 'cup1', 'gold', 'pennant']);
  await act(id('a2'), `public.boss_days_claim('month', '2026-11-01')`);   // third: gold, the bronze cup
  assert.ok((await act(id('a2'), 'public.boss_trophies()')).includes(`cup3-${boss}`));
  await assert.rejects(act(id('a0'), `public.boss_days_claim('month', '2026-11-01')`), /boss_claimed/);
});
