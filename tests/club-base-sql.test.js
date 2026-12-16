// club-base-sql.test.js: 0081, the old base paid back once, into a purse that can hold it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
let PGlite = null;
try { ({ PGlite } = await import('@electric-sql/pglite')); } catch { /* not installed */ }
const A = '00000000-0000-0000-0000-0000000000a1'; const B = '00000000-0000-0000-0000-0000000000b2';

test('the old base is paid back once: builders, jobs, machines, decor and the carbs left', { skip: !PGlite && 'PGlite not installed' }, async () => {
  const db = new PGlite();
  await db.exec(`create role authenticated; create role anon; create role service_role; create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb, created_at timestamptz default now());
    create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create or replace function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
    grant usage on schema auth to authenticated; create publication supabase_realtime;`);
  const dir = fileURLToPath(new URL('../supabase/migrations/', import.meta.url));
  const files = readdirSync(dir).filter((x) => x.endsWith('.sql')).sort();
  const at = files.findIndex((f) => f.startsWith('0081'));
  for (const f of files.slice(0, at)) await db.exec(readFileSync(dir + f, 'utf8'));
  await db.query(`insert into auth.users (id, email) values ($1, 'a@test'), ($2, 'b@test')`, [A, B]);
  const coins = async (u) => (await db.query('select coins::int c, carbs::int g from public.wallet_fold($1)', [u])).rows[0];
  const spend = (item, n) => db.query(`insert into public.coin_spends (user_id, item_id, coins, currency) values ($1, $2, $3, 'coins')`, [A, item, n]);
  await spend('builder-red', 100); await spend('pool', 50); await spend('hurdles', 20); await spend('kit-moske-navy', 30);
  await db.query(`insert into public.builder_jobs (user_id, builder, target, to_level, cost, started_at, finishes_at) values ($1, 'blue', 'locker', 2, 40, now(), now())`, [A]);
  const before = await coins(A); const other = await coins(B);
  const sql = readFileSync(dir + files[at], 'utf8');
  await db.exec(sql);
  const after = await coins(A);
  assert.equal(after.c, before.c + 100 + 50 + 20 + 40 + before.g, 'the shirt is kept, so it is not paid back');
  assert.equal((await coins(B)).c, other.c + other.g, 'someone with no base gets their carbs');
  assert.equal((await db.query(`select (public.gear_rules() ->> 'storageCap')::int c`)).rows[0].c, 100000);
});
