// The kit shop on both sides: 0045_kit_shop.sql must sell what js/core/kit-shop.js lists, at its prices; the
// shelf must be 4 per section that fit the body, and buy_outfit() must sell only today's shelf, once, for
// coins. Runs every migration in PGlite (skips when it isn't installed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { KIT_SHOP, SECTIONS, PER_SECTION, demoShelf, shelves } from '../js/core/kit-shop.js';
import { generatedBlock, MIGRATION } from '../tools/kit-shop-sql.mjs';

test('0045_kit_shop.sql holds the generated block from js/core/kit-shop.js', () => {
  assert.ok(readFileSync(MIGRATION, 'utf8').includes(generatedBlock()), 'run node tools/kit-shop-sql.mjs');
});

test('every shop outfit has a section and a price; the demo shelf is 4 per section that fit the body', () => {
  assert.ok(KIT_SHOP.length > 50);
  for (const k of KIT_SHOP) assert.ok(SECTIONS.some((s) => s.id === k.section) && k.cost > 0 && k.bodies.length, k.id);
  for (const body of ['male', 'female']) {
    const shelf = demoShelf(body, '2026-12-01');
    for (const s of shelves(shelf)) {
      assert.ok(s.items.length <= PER_SECTION);
      for (const i of s.items) assert.ok(KIT_SHOP.find((k) => k.id === i.id).bodies.includes(body));
    }
    assert.notDeepEqual(shelf.map((i) => i.id), demoShelf(body, '2026-12-02').map((i) => i.id), 'the shelf turns over');
  }
});

let PGlite = null;
try { ({ PGlite } = await import('@electric-sql/pglite')); } catch { /* not installed */ }
const skip = !PGlite && 'PGlite not installed';
const UID = '00000000-0000-0000-0000-0000000000d1';

async function freshDb(purse) {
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
  await db.query(`insert into auth.users (id, email) values ($1, 'x@test')`, [UID]);
  await db.query(`select set_config('test.uid', $1, false)`, [UID]);
  const ch = (await db.query(`insert into public.challenges (creator, kind, sport, starts_on, ends_on, visibility, state)
    values ($1, 'xp', 'any', current_date - 10, current_date - 4, 'room', 'settled') returning id`, [UID])).rows[0].id;
  await db.query(`insert into public.coin_moves (user_id, challenge_id, kind, coins) values ($1, $2, 'payout', $3)`, [UID, ch, purse]);
  return db;
}
const coins = async (db) => Number((await db.query(`select coins from public.wallet_fold($1)`, [UID])).rows[0].coins);
const fails = (db, sql, code) => assert.rejects(db.query(sql), (e) => (e.message || '').includes(code), code);

test('the shelf is 4 per section for the body, and buy_outfit sells only it, once', { skip }, async () => {
  const db = await freshDb(5000);
  const today = (await db.query(`select public.kit_shop_today('female') as j`)).rows[0].j;
  for (const s of SECTIONS) {
    const n = today.items.filter((i) => i.section === s.id).length;
    assert.equal(n, Math.min(PER_SECTION, KIT_SHOP.filter((k) => k.section === s.id && k.bodies.includes('female')).length), s.id);
  }
  for (const i of today.items) assert.ok(KIT_SHOP.find((k) => k.id === i.id).bodies.includes('female'), i.id);
  const pick = today.items.find((i) => i.cost <= 2500);
  const before = await coins(db);
  await db.query(`select public.buy_outfit($1, 'female')`, [pick.id]);
  assert.equal(before - await coins(db), pick.cost);
  assert.equal((await db.query(`select 1 from public.user_gear where user_id = $1 and item_id = $2`, [UID, pick.id])).rows.length, 1);
  await fails(db, `select public.buy_outfit('${pick.id}', 'female')`, 'gear:owned');
  const off = KIT_SHOP.find((k) => k.bodies.includes('female') && !today.items.some((i) => i.id === k.id));
  await fails(db, `select public.buy_outfit('${off.id}', 'female')`, 'gear:not_today');
  await fails(db, `select public.buy_outfit('nope', 'female')`, 'gear:unknown_item');
  await fails(db, `select public.buy_gear('${off.id}')`, 'gear:shop_only');
  const bal = await coins(db);
  const rest = today.items.find((i) => i.id !== pick.id && i.cost > bal);
  if (rest) await fails(db, `select public.buy_outfit('${rest.id}', 'female')`, 'gear:insufficient');
});
