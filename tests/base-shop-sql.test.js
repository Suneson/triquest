// The base's shop and the club's shared room on the server (0060) against js/core/base-shop.js. Runs every migration
// in PGlite (skips when it isn't installed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BASE_SHOP_RULES, DECOR, ESSENTIALS, FLOORS, decorFor, floorFor, whyNotBase } from '../js/core/base-shop.js';
import { placeableById } from '../js/core/placement.js';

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

test('everything for sale is an item the base can hold, and decor comes round', () => {
  for (const { id } of [...DECOR, ...ESSENTIALS]) assert.ok(placeableById(id), id);
  const seen = new Set();
  for (let i = 0; i < 10; i++) decorFor(new Date(Date.UTC(2026, 11, 7 + i)).toISOString().slice(0, 10)).forEach((d) => seen.add(d.id));
  assert.equal(seen.size, DECOR.length);
  assert.equal(whyNotBase({ id: 'sauna', level: 3, day: '2026-12-07', inventory: [], coins: 9999 }), 'gear:hall_low');
});

test('the shop: same rules, level and day checked, coins taken', { skip }, async () => {
  const db = await freshDb(); await as(db, A);
  assert.deepEqual((await one(db, 'select public.base_shop_rules() r')).r, BASE_SHOP_RULES);
  const coins = async () => Number((await one(db, 'select coins from public.wallet_fold($1)', [A])).coins);
  const ch = (await one(db, `insert into public.challenges (creator, kind, sport, starts_on, ends_on, visibility, state)
    values ($1, 'xp', 'any', current_date - 10, current_date - 4, 'room', 'settled') returning id`, [A])).id;
  await db.query(`insert into public.coin_moves (user_id, challenge_id, kind, coins) values ($1, $2, 'payout', 5000)`, [A, ch]);
  await db.query(`insert into public.reward_chests (user_id, source, day, tier, coins, carbs, opened_at) values ($1, 'gift', current_date, 'common', 0, 5000, now())`, [A]);
  const before = await coins();
  const buy = (id) => db.query('select public.buy_base_item($1)', [id]);
  await fails(buy('sauna'), 'gear:hall_low');
  await fails(db.query(`select public.buy_gear('pool')`), 'gear:shop_only');
  await fails(db.query(`select public.start_builder_job('pool', 'blue')`), 'gear:hall_low');
  await buy('pool');
  assert.equal(await coins(), before - 300);
  await fails(buy('pool'), 'gear:owned');
  const today = decorFor((await one(db, `select (now() at time zone 'utc')::date::text d`)).d);
  await buy(today[0].id);
  await fails(buy(DECOR.find((d) => !today.includes(d)).id), 'gear:not_today');
  const day = (await one(db, `select (now() at time zone 'utc')::date::text d`)).d;
  const before2 = await coins(); await buy(floorFor(day).id); assert.equal(await coins(), before2 - 2000);
  await fails(buy(floorFor(day).id), 'gear:owned');
  await fails(buy(FLOORS.find((f) => f !== floorFor(day)).id), 'gear:not_today');
  await db.query(`insert into public.builder_jobs (user_id, builder, target, to_level, cost, started_at, finishes_at)
    values ($1, 'blue', 'locker', 2, 0, now() - interval '3 days', now() - interval '2 days')`, [A]);
  await fails(db.query(`select public.start_builder_job('ice-bath', 'blue')`), 'gear:not_owned');
  await db.query(`select public.start_builder_job('pool', 'blue')`);
});

test('the club room: leaders change it, members see it, outsiders don’t', { skip }, async () => {
  const db = await freshDb();
  await as(db, A);
  const club = (await one(db, `insert into public.clubs (name, crest, created_by) values ('Room Test', 'wave', $1) returning id`, [A])).id;
  await db.query(`insert into public.club_members (club_id, user_id, role) values ($1, $2, 'owner'), ($1, $3, 'member')`, [club, A, B]);
  const put = (part, v, k = null) => db.query('select public.club_room_put($1, $2::jsonb, $3)', [part, JSON.stringify(v), k]);
  // only what the club has bought goes down (0083)
  await fails(put('item', { u: 3, v: 4, face: 'b' }, 'clan-ottoman'), 'club:not_owned');
  await db.query(`insert into public.club_items (club_id, item_id) values ($1, 'clan-ottoman'), ($1, 'floor-club-carpet') on conflict do nothing`, [club]);
  await put('item', { u: 3, v: 4, face: 'b' }, 'clan-ottoman');
  await put('floor', { '1,1': 'club-carpet' });
  await fails(put('item', { u: 99, v: 4 }, 'clan-ottoman'), 'club:closed_floor');
  await as(db, B);
  await fails(put('item', null, 'clan-ottoman'), 'club:not_leader');
  await db.query(`select public.club_room_here(5, 6, 'clan-ottoman:0', '{"body":"male"}')`);
  const rows = async (u) => { await as(db, u); await db.exec('set role authenticated');
    const r = [(await db.query('select * from public.club_rooms')).rows, (await db.query('select * from public.club_room_people')).rows];
    await db.exec('reset role'); return r; };
  const [room, people] = await rows(A);
  assert.equal(room[0].items['clan-ottoman'].u, 3); assert.equal(people[0].sit, 'clan-ottoman:0');
  assert.deepEqual(await rows(C), [[], []]);
  await as(db, A); await put('item', null, 'clan-ottoman');
  assert.deepEqual((await one(db, 'select items from public.club_rooms')).items, {});
  await db.query('update public.club_members set left_at = now() where user_id = $1', [B]);
  assert.equal((await db.query('select * from public.club_room_people')).rows.length, 0);
});
