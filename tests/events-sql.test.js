// Events on the server (0061): joining, results, the board, held results, coins once. Runs every migration in PGlite.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

let PGlite = null;
try { ({ PGlite } = await import('@electric-sql/pglite')); } catch { /* not installed */ }
const skip = !PGlite && 'PGlite not installed';
const [A, B, C] = ['a1', 'b1', 'c1'].map((x) => `00000000-0000-0000-0000-0000000000${x}`);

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
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(dir + f, 'utf8'));
  for (const u of [A, B, C]) await db.query(`insert into auth.users (id, email) values ($1, $2)`, [u, `u${u.slice(-2)}@test`]);
  return db;
}
const as = (db, u) => db.query(`select set_config('test.uid', $1, false)`, [u]);
const one = async (db, sql, p) => (await db.query(sql, p)).rows[0];
const fails = (p, code) => assert.rejects(p, (e) => (e.message || '').includes(code), code);

test('events: join, hand in, places, one run per person, coins once', { skip }, async () => {
  const db = await freshDb(); await as(db, A);
  const coins = async (u) => Number((await one(db, 'select coins from public.wallet_fold($1)', [u])).coins);
  const list = async () => (await one(db, 'select public.event_list() r')).r;
  const put = async (u, r, prints = []) => (await one(db, 'select public.event_result($1, $2, $3, $4) s', [u, 'now', JSON.stringify({ climb: 5, net: 0, from: Date.now() / 1000 - 3600, review: [], ...r }), prints])).s;
  await db.query(`insert into public.events (id, name, distance, day_from, day_to) values ('now', 'Now 5K', 5000, current_date - 1, current_date + 1), ('then', 'Old 5K', 5000, current_date - 30, current_date - 20), ('later', 'Later 5K', 5000, current_date + 20, current_date + 30)`);
  const ids = (await list()).map((e) => e.id);
  assert.ok(!ids.includes('test-5k') && ids.includes('now'));
  await fails(db.query(`select public.event_join('test-5k')`), 'ev:gone');
  await fails(db.query(`select public.event_join('then')`), 'ev:over');
  await db.query(`select public.event_join('later')`);
  await fails(db.query(`select public.event_try($1, 'later')`, [A]), 'ev:soon');
  await db.query(`select public.event_leave('later')`);
  assert.equal((await list()).find((e) => e.id === 'later').me, null);

  for (const u of [A, B, C]) assert.equal((await one(db, `select public.event_try($1, 'now') d`, [u])).d, 5000);
  const before = await coins(A), idle = await coins(C);
  assert.equal(await put(A, { secs: 1500, fair: 1490 }, ['a', 'b', 'c', 'd']), 'ok');
  assert.equal(await coins(A), before + 300);
  assert.equal(await put(A, { secs: 1600, fair: 1600 }), 'slower');
  assert.equal(await put(A, { secs: 1480, fair: 1470 }), 'ok');
  assert.equal(await coins(A), before + 300);
  await fails(put(B, { secs: 1500, fair: 1490 }, ['a', 'b', 'c', 'x']), 'ev:taken');
  await fails(put(B, { secs: 1500, fair: 1490, from: Date.now() / 1000 - 9 * 86400 }), 'ev:day');
  assert.equal(await put(B, { secs: 1500, fair: 1400 }, ['a', 'b']), 'ok');
  assert.equal(await put(C, { secs: 800, fair: 790, review: ['quick'] }), 'review');
  assert.equal(await coins(C), idle);
  const board = async (club) => (await one(db, 'select public.event_board($1, $2) r', ['now', club])).r;
  assert.deepEqual((await board(false)).map((r) => [r.place, r.fair, r.me]), [[1, 1400, false], [2, 1470, true]]);
  assert.deepEqual(await board(true), []);
  const me = (await list()).find((e) => e.id === 'now');
  assert.deepEqual([me.joined, me.finished, me.me.place, me.me.bib], [3, 2, 2, 1]);

  await fails(db.query(`select public.event_review('now', $1, true)`, [C]), 'ev:auth');
  assert.deepEqual((await one(db, 'select public.event_held() r')).r, []);
  await db.query('insert into public.app_admins (user_id) values ($1)', [A]);
  assert.equal((await one(db, 'select public.event_held() r')).r.length, 1);
  await db.query(`select public.event_review('now', $1, true)`, [C]);
  assert.equal((await board(false))[0].fair, 790);
  assert.ok((await list()).some((e) => e.id === 'test-5k'));
  await db.query(`update public.event_entries set tries = 20 where user_id = $1`, [B]);
  await fails(db.query(`select public.event_try($1, 'now')`, [B]), 'ev:tries');
});
