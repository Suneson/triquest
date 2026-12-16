// club-bank-sql.test.js: 0083, the club's bank, its levels and things, the counters, visits, the board, chess and
// False start, against every migration in PGlite (skips when it isn't installed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { generatedBlock, BEGIN, END, MIGRATION } from '../tools/club-base-sql.mjs';
import { CLUB_BASE_RULES, LEVEL_COST, cutOf, shopItem, FOOTPRINTS } from '../js/core/club-base.js';
import { BUFF_RULES, buffById } from '../js/core/club-buffs.js';

let PGlite = null;
try { ({ PGlite } = await import('@electric-sql/pglite')); } catch { /* not installed */ }
const skip = !PGlite && 'PGlite not installed';
const id = (n) => `${String(n).repeat(8)}-${String(n).repeat(4)}-4000-8000-${String(n).repeat(12)}`;
const [A, B, C, D] = [1, 2, 3, 4].map(id);
const dir = fileURLToPath(new URL('../supabase/migrations/', import.meta.url));

/** Every migration; `before(db)` runs just before 0083. */
async function fresh(before) {
  const db = new PGlite();
  await db.exec(`create role authenticated; create role anon; create role service_role; create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb, created_at timestamptz default now());
    create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create or replace function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
    grant usage on schema auth to authenticated; create publication supabase_realtime;`);
  const files = readdirSync(dir).filter((x) => x.endsWith('.sql')).sort();
  for (const f of files) {
    if (f.startsWith('0083')) {
      for (const u of [A, B, C, D]) await db.query(`insert into auth.users (id, email) values ($1, $2)`, [u, `u${u.slice(0, 8)}@test.dev`]);
      for (const [u, n] of [[A, 'Ana'], [B, 'Ben'], [C, 'Cai'], [D, 'Dee']]) await db.query(`insert into public.profiles (id, display_name) values ($1, $2) on conflict (id) do update set display_name = $2`, [u, n]);
      await before?.(db);
    }
    await db.exec(readFileSync(dir + f, 'utf8'));
  }
  return db;
}
const as = (db, u) => db.query(`select set_config('test.uid', $1, false)`, [u]);
const one = async (db, sql, args = []) => Object.values((await db.query(sql, args)).rows[0])[0];
const code = (p) => p.then(() => 'ok', (e) => String(e.message));
const coins = async (db, u) => Number(await one(db, 'select coins from public.wallet_fold($1)', [u]));
const call = (db, sql, args) => one(db, `select ${sql}`, args);
const club = async (db, owner, ...rest) => {
  await as(db, owner);
  const cid = await call(db, `public.create_club('Test Club', public.club_rules() -> 'crests' ->> 0)`);
  for (const m of rest) await db.query(`insert into public.club_members (club_id, user_id) values ($1, $2)`, [cid, m]);
  return cid;
};
/** A race won: the stake back and more, as the server pays it. */
const pay = (db, u, n, kind = 'bonus') => db.query(`insert into public.coin_moves (user_id, challenge_id, kind, coins) values ($1, $2, $3, $4)`, [u, '00000000-0000-0000-0000-0000000000ff', kind, n]);

test('the generated block in 0083 matches js/core', () => {
  const sql = readFileSync(MIGRATION, 'utf8');
  const strip = (s) => s.slice(0, s.indexOf('-- (only for')) ;
  assert.equal(strip(sql.slice(sql.indexOf(BEGIN), sql.indexOf(END))), strip(generatedBlock()), 'run: node tools/club-base-sql.mjs');
  assert.ok(FOOTPRINTS.pool);
});

test('what a club has already stays, and sets its first level; no balance moves', { skip }, async () => {
  let cid; let was; let ended;
  const db = await fresh(async (d) => {
    cid = await club(d, A, B);
    await d.query(`insert into public.club_rooms (club_id, items, floor) values ($1, $2, $3)`, [cid,
      { 'clan-pool-table': { u: 20, v: 22, face: 'a' }, pool: { u: 1, v: 1, face: 'a' } }, { '3,3': 'spa-mosaic', '4,3': 'gym-mat' }]);
    await d.query(`insert into public.user_base_items (user_id, item_id) values ($1, 'clan-jukebox'), ($2, 'clan-globe-bar')`, [A, B]);
    await d.query(`insert into public.coin_gifts (user_id, reason, coins) values ($1, 'test', 4000)`, [B]);
    was = await coins(d, B);
  });
  ended = await coins(db, B);
  assert.equal(ended, was);
  await as(db, A);
  const b = await call(db, 'public.club_base()');
  assert.equal(b.level, 4, '20 + 4 and 22 + 5 reach past 24 tiles');
  assert.deepEqual([...b.items].sort(), ['clan-jukebox', 'clan-pool-table', 'floor-spa-mosaic', 'pool']);
  assert.equal(b.coins, 0);
  assert.deepEqual(await call(db, 'public.club_base_rules()'), JSON.parse(JSON.stringify(CLUB_BASE_RULES)));
  assert.deepEqual(await call(db, 'public.club_buff_rules()'), JSON.parse(JSON.stringify(BUFF_RULES)));
});

test('a fifth of what is earned in a club is the club\'s; gifts, refunds and spending are not shared', { skip }, async () => {
  const db = await fresh();
  const start = await coins(db, C);
  const cid = await club(db, A, B);
  await db.query(`alter table public.coin_moves drop constraint coin_moves_challenge_id_fkey`);
  await pay(db, B, 101); await pay(db, C, 101);
  assert.equal(await coins(db, B), start + 101 - cutOf(101));
  assert.equal(await coins(db, C), start + 101, 'no club: all theirs');
  await pay(db, B, -40, 'stake'); await pay(db, B, 90, 'payout');
  assert.equal(await coins(db, B), start + 81 + 50 - cutOf(50), 'a pot: only what was won over the stake');
  await pay(db, B, 30, 'refund');
  await db.query(`insert into public.coin_gifts (user_id, reason, coins) values ($1, 'x', 500)`, [B]);
  assert.equal(await coins(db, B), start + 81 + 40 + 530);
  await as(db, B);
  let b = await call(db, 'public.club_bank()');
  assert.equal(b.coins, 30); assert.equal(b.share_week, 30);
  assert.deepEqual(b.recent, [], 'nobody sees who earned what, or when');
  // training: from the day after the share began and the day after joining
  const day = (n) => `(now() at time zone 'utc')::date + ${n}`;
  await db.query(`update public.club_share_since set since = now() - interval '10 days'`);
  await db.query(`update public.club_members set joined_at = now() - interval '3 days' where user_id = $1`, [B]);
  await db.query(`insert into public.quest_completions (user_id, day, quest_id) values ($1, ${day(-3)}, 'streak'), ($1, ${day(-2)}, 'streak')`, [B]).catch(async () => {
    await db.query(`insert into public.quest_completions (user_id, day, quest_id, xp) values ($1, ${day(-3)}, 'streak', 10), ($1, ${day(-2)}, 'streak', 10)`, [B]);
  });
  b = await call(db, 'public.club_bank()');
  assert.equal(b.coins, 30 + cutOf(20), 'the day of joining is still all theirs');
  // out of the club the past stays as it was, and what comes after is all yours
  await call(db, 'public.leave_club()');
  const left = await coins(db, B);
  await pay(db, B, 100);
  assert.equal(await coins(db, B), left + 100);
  await as(db, A);
  assert.equal((await call(db, 'public.club_bank()')).coins, 34, 'the club keeps what it was given');
  assert.ok(cid);
});

test('giving, the ranking, buying, levels: only leaders spend, never more than there is', { skip }, async () => {
  const db = await fresh();
  const cid = await club(db, A, B);
  for (const u of [A, B]) await db.query(`insert into public.coin_gifts (user_id, reason, coins) values ($1, 'x', 8000)`, [u]);
  await as(db, B);
  assert.match(await code(call(db, 'public.club_give(0)')), /club:bad_amount/);
  const was = await coins(db, B);
  await call(db, 'public.club_give(300)');
  let b = await call(db, 'public.club_give(400)');
  assert.equal(b.coins, 700); assert.equal(await coins(db, B), was - 700);
  assert.match(await code(call(db, 'public.club_give(4301)')), /club:give_week/);
  assert.match(await code(call(db, `public.club_buy('pool')`)), /club:not_leader/);
  assert.match(await code(call(db, 'public.club_level_up()')), /club:not_leader/);
  await as(db, A);
  b = await call(db, 'public.club_give(100)');
  assert.deepEqual(b.week.map((x) => [x.name, x.coins]), [['Ben', 700], ['Ana', 100]]);
  assert.match(await code(call(db, `public.club_buy('rowing-machine')`)), /club:level_low/);
  assert.match(await code(call(db, `public.club_buy('nothing')`)), /club:unknown_item/);
  let s = await call(db, `public.club_buy('pool')`);
  assert.equal(s.coins, 800 - shopItem('pool').cost); assert.deepEqual(s.items, ['pool']);
  assert.match(await code(call(db, `public.club_buy('pool')`)), /club:owned/);
  assert.equal(s.coins, 500);
  s = await call(db, 'public.club_level_up()');
  // paid now, built over an hour: the room keeps level 1 until the timer runs out, and one build at a time
  assert.equal(s.level, 1); assert.equal(s.build.to, 2); assert.equal(s.coins, 500 - LEVEL_COST[2]);
  assert.match(await code(call(db, 'public.club_level_up()')), /club:building/);
  await db.query(`update public.clubs set level_until = now() - interval '1 second' where level_until is not null`);
  s = await call(db, 'public.club_base()');
  assert.equal(s.level, 2); assert.equal(s.build, null);
  assert.match(await code(call(db, 'public.club_level_up()')), /club:bank_low/);
  b = await call(db, 'public.club_bank()');
  assert.deepEqual(b.recent.map((r) => [r.kind, r.item, r.coins]).slice(0, 2), [['level', '2', -500], ['item', 'pool', -300]]);
  assert.equal(await one(db, `select count(*)::int from public.notifications where kind = 'club_level' and user_id = $1`, [B]), 1);
  // the room: only what the club has, only on the open floor
  const put = (k, v, part = 'item') => code(db.query('select public.club_room_put($1, $2, $3)', [part, JSON.stringify(v), k]));
  assert.equal(await put('pool', { u: 3, v: 3, face: 'a' }), 'ok');
  assert.equal(await put('hall-statue', { u: 10, v: 10, face: 'a' }), 'ok');
  assert.match(await put('pool', { u: 24, v: 3, face: 'a' }), /club:closed_floor/);
  assert.match(await put('clan-jukebox', { u: 3, v: 3, face: 'a' }), /club:not_owned/);
  assert.match(await put('gel-stand', { u: 3, v: 3, face: 'a' }), /club:not_owned/);
  assert.equal(await put(null, { '3,3': 'gym-mat' }, 'floor'), 'ok');
  assert.match(await put(null, { '3,3': 'slate' }, 'floor'), /club:not_owned/);
  assert.match(await put(null, { '30,3': 'gym-mat' }, 'floor'), /club:closed_floor/);
  assert.ok(cid);
  // nothing can be read round the functions
  await db.exec('set role authenticated');
  for (const tb of ['club_income', 'club_donations', 'club_spends', 'club_items', 'club_notes', 'club_chess', 'saved_clubs']) assert.match(await code(db.query(`select * from public.${tb}`)), /permission denied/);
  for (const f of [`club_pay(1, 'item', 'x', 0)`, 'club_settle(1)', `wallet_split('${A}')`, `race_buff_bp('${A}')`]) assert.match(await code(db.query(`select public.${f}`)), /permission denied/);
  await db.exec('reset role');
});

test('gels and coffee: your own coins, one of each at a time, and the race can ask', { skip }, async () => {
  const db = await fresh();
  const cid = await club(db, A, B);
  await db.query(`insert into public.coin_gifts (user_id, reason, coins) values ($1, 'x', 2000)`, [B]);
  await as(db, B);
  assert.match(await code(call(db, `public.club_counter_buy('gel-honey')`)), /club:level_low/);
  await db.query('update public.clubs set level = 9 where id = $1', [cid]);
  const was = await coins(db, B);
  const r = await call(db, `public.club_counter_buy('gel-honey')`);
  assert.equal(r.held[0].bp, 300); assert.equal(await coins(db, B), was - buffById('gel-honey').cost);
  assert.match(await code(call(db, `public.club_counter_buy('gel-race')`)), /club:buff_on/);
  await call(db, `public.club_counter_buy('coffee-cold-brew')`);
  assert.equal(await call(db, 'public.race_buff_bp($1)', [B]), 800);
  assert.equal(await call(db, `public.race_buff_bp($1, now() + interval '13 hours')`, [B]), 300, 'the coffee is gone');
  assert.equal(await call(db, 'public.race_buff_bp($1)', [A]), 0);
  for (let i = 0; i < 2; i++) { await db.query(`update public.race_buffs set until_at = now()`); await call(db, `public.club_counter_buy('gel-honey')`); }
  await db.query(`update public.race_buffs set until_at = now()`);
  assert.match(await code(call(db, `public.club_counter_buy('gel-honey')`)), /club:buff_week/);
  assert.match(await code(call(db, `public.buy_gear('gel-honey')`)), /gear:shop_only/);
});

test('visits: save a club, look at its room; a private one keeps its door shut', { skip }, async () => {
  const db = await fresh();
  const cid = await club(db, A, B);
  await db.query(`insert into public.club_rooms (club_id, items) values ($1, '{"pool":{"u":2,"v":2}}') on conflict (club_id) do update set items = excluded.items`, [cid]);
  await as(db, C);
  await db.query('select public.save_club($1)', [cid]);
  assert.deepEqual((await call(db, 'public.my_saved_clubs()')).map((c) => [c.name, c.members]), [['Test Club', 2]]);
  let v = await call(db, 'public.club_visit($1)', [cid]);
  assert.equal(v.saved, true); assert.equal(v.mine, false); assert.ok(v.room.items.pool); assert.equal(v.members.length, 2);
  assert.match(await code(db.query(`select public.club_room_put('item', '{"u":1,"v":1}', 'pool')`)), /club:not_member/);
  await db.query(`update public.clubs set privacy = 'private' where id = $1`, [cid]);
  v = await call(db, 'public.club_visit($1)', [cid]);
  assert.equal(v.open, false); assert.equal(v.room, null); assert.equal(v.people, null); assert.equal(v.members, null); assert.equal(v.count, 2);
  await db.query('select public.save_club($1, false)', [cid]);
  assert.deepEqual(await call(db, 'public.my_saved_clubs()'), []);
});

test('the whiteboard: notes, a pin by the leaders, removal and reports', { skip }, async () => {
  const db = await fresh();
  await club(db, A, B, C, D);
  await as(db, B);
  assert.match(await code(call(db, `public.club_note_add('x', true)`)), /club:not_leader/);
  assert.match(await code(call(db, `public.club_note_add('  ')`)), /club:note_empty/);
  let n = await call(db, `public.club_note_add('  see  you Sunday ')`);
  assert.equal(n[0].body, 'see you Sunday');
  const nid = n[0].id;
  await as(db, A);
  await call(db, `public.club_note_add('First plan', true)`);
  n = await call(db, `public.club_note_add('Race on Saturday', true)`);
  assert.deepEqual(n.map((x) => [x.body, x.pinned]), [['Race on Saturday', true], ['First plan', false], ['see you Sunday', false]]);
  await as(db, C);
  assert.match(await code(call(db, 'public.club_note_remove($1)', [nid])), /club:not_leader/);
  n = await call(db, 'public.club_note_report($1)', [nid]);
  assert.ok(!n.some((x) => x.id === nid), 'gone for who reported it');
  await as(db, D); assert.ok((await call(db, 'public.club_notes()')).some((x) => x.id === nid));
  await call(db, 'public.club_note_report($1)', [nid]);
  await as(db, A); await call(db, 'public.club_note_report($1)', [nid]);
  await as(db, B); assert.ok(!(await call(db, 'public.club_notes()')).some((x) => x.id === nid), 'three reports: gone for all');
  assert.equal((await db.query('select * from public.owner_note_reports()')).rows.length, 0, 'not for players');
  await db.query('insert into public.app_admins (user_id) values ($1)', [B]);
  assert.equal((await db.query('select * from public.owner_note_reports()')).rows.length, 3);
});

test('chess: turns, the end of a game, a draw, time; False start: the best of the day', { skip }, async () => {
  const db = await fresh();
  await club(db, A, B, C);
  await as(db, A);
  let g = (await call(db, 'public.club_chess_start($1)', [B]))[0];
  assert.match(await code(call(db, 'public.club_chess_start($1)', [B])), /club:chess_on/);
  const [w, b] = [g.white, g.black];
  const move = (m, n, e = null) => call(db, 'public.club_chess_move($1, $2, $3, $4)', [g.id, m, n, e]);
  await as(db, b); assert.match(await code(move('e7e5', 0)), /club:not_turn/);
  await as(db, w); await move('f2f3', 0); assert.match(await code(move('e2e4', 1)), /club:not_turn/);
  await as(db, b); assert.equal((await call(db, 'public.club_base()')).chess, 1);
  await move('e7e5', 1); await as(db, w); await move('g2g4', 2); await as(db, b);
  g = (await move('d8h4', 3, 'mate'))[0];
  assert.equal(g.result, 'black'); assert.equal(g.how, 'mate');
  await as(db, A);
  g = (await call(db, 'public.club_chess_start($1)', [C]))[0];
  assert.match(await code(call(db, `public.club_chess_end($1, 'time')`, [g.id])), /club:not_yet/);
  await call(db, `public.club_chess_end($1, 'draw')`, [g.id]);
  await as(db, C); g = (await call(db, `public.club_chess_end($1, 'draw')`, [g.id])).find((x) => x.id === g.id);
  assert.equal(g.how, 'agreed');
  assert.match(await code(call(db, 'public.club_start_put(90)')), /club:bad_amount/);
  await call(db, 'public.club_start_put(240)'); await call(db, 'public.club_start_put(310)');
  await as(db, A);
  assert.deepEqual((await call(db, 'public.club_start_put(280)')).map((x) => [x.name, x.ms]), [['Cai', 240], ['Ana', 280]]);
});
