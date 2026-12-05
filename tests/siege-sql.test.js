// The Siege and Club Wars on the server: 0046_siege.sql must hold the layouts and the bosses the app draws
// (tools/siege-sql.mjs), and its functions must keep the rules: moves from workouts, terrain from the last 48
// hours, each workout once, the bonus capped, the shield, the last 10% from the ring, the boss set for the top 3,
// Club Wars pairing, fog, defence and pushing. Runs every migration in PGlite (skips when it isn't installed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { makeBoard, siegeWindow, warWindow, warSeed, reachable, BOSS_HEX } from '../js/core/siege.js';
import { BOSSES } from '../js/core/bosses.js';
import { bossOfWeek } from '../js/core/bosses.js';
import { generatedBlock, MIGRATION } from '../tools/siege-sql.mjs';
import { CARDS, SPECIALS, deckFor, cycle } from '../js/core/siege-cards.js';

test('0051_siege_drops.sql has the same cards and specials as siege-cards.js', () => {
  const sql = readFileSync(new URL('../supabase/migrations/0051_siege_drops.sql', import.meta.url), 'utf8');
  const grab = (fn) => { const a = sql.indexOf("select '", sql.indexOf(`function public.${fn}()`)) + 8; return JSON.parse(sql.slice(a, sql.indexOf("'::jsonb", a))); };
  assert.deepEqual(grab('siege_cards'), CARDS);
  assert.deepEqual(grab('siege_specials'), SPECIALS);
});

test('0046_siege.sql holds the generated block from js/core/siege.js and bosses.js', () => {
  assert.ok(readFileSync(MIGRATION, 'utf8').includes(generatedBlock()), 'run node tools/siege-sql.mjs');
});

let PGlite = null;
try { ({ PGlite } = await import('@electric-sql/pglite')); } catch { /* not installed */ }
const skip = !PGlite && 'PGlite not installed';

const A1 = '00000000-0000-0000-0000-0000000000a1';
const A2 = '00000000-0000-0000-0000-0000000000a2';
const A3 = '00000000-0000-0000-0000-0000000000a3';
const B1 = '00000000-0000-0000-0000-0000000000b1';
const SAT = '2026-12-05T10:00:00Z';   // a Siege weekend (Fri 4 Dec to Sun 6 Dec)
const TUE = '2026-12-08T10:00:00Z';   // a Club Wars week (Mon 7 Dec to Thu 10 Dec)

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
  for (const u of [A1, A2, A3, B1]) await db.query(`insert into auth.users (id, email) values ($1, $2)`, [u, `${u.slice(-2)}@test`]);
  const ca = (await db.query(`insert into public.clubs (name, crest) values ('Alpha', 'wave') returning id`)).rows[0].id;
  const cb = (await db.query(`insert into public.clubs (name, crest) values ('Bravo', 'bolt') returning id`)).rows[0].id;
  for (const u of [A1, A2, A3]) await db.query(`insert into public.club_members (club_id, user_id) values ($1, $2)`, [ca, u]);
  await db.query(`insert into public.club_members (club_id, user_id) values ($1, $2)`, [cb, B1]);
  // A1 and B1 lead their clubs: only a leader or a co-leader starts a fight
  await db.query(`update public.club_members set role = 'owner' where user_id in ($1, $2)`, [A1, B1]);
  return db;
}
const as = (db, uid) => db.query(`select set_config('test.uid', $1, false)`, [uid]);
const at = (db, iso) => db.exec(`create or replace function public.siege_now() returns timestamptz language sql stable as $$ select '${iso}'::timestamptz $$;`);
let n = 0;
const workout = (db, uid, type, startIso, min, km) => db.query(
  `insert into public.workouts (id, user_id, date, type, completed, strava_activity_id, source, distance_km, duration_min, actual)
   values ($1, $2::uuid, $3::date, $4, true, $5::bigint, 'strava', $6::numeric, $7::int,
     jsonb_build_object('startUtc', $8::text, 'movingSec', $7::int * 60, 'distanceKm', $6::numeric))`,
  [`w${++n}`, uid, startIso, type, 9000 + n, km, min, startIso]).then(() => `w${n}`);
const TYPES = { siege_start: ['text'], club_set_role: ['uuid', 'text'], siege_state: ['text', 'jsonb'], siege_move: ['text', 'int', 'int', 'uuid'], siege_hit: ['text', 'text', 'numeric', 'text'],
  siege_card: ['text', 'text', 'uuid', 'int', 'int'], siege_buy: ['text', 'text'], siege_wager: ['text', 'uuid', 'int'], siege_answer: ['bigint', 'int'] };
const rpc = async (db, fn, ...args) => (await db.query(`select public.${fn}(${args.map((_, i) => `$${i + 1}::${TYPES[fn][i]}`).join(', ')}) as j`, args)).rows[0].j;
const fails = (p, code) => assert.rejects(p, (e) => (e.message || '').includes(code), code);

test('the Siege: moves, terrain, each workout once, the cap, the shield, the ring and the boss set', { skip }, async () => {
  const db = await freshDb();
  await at(db, SAT);
  await as(db, A1);
  // a 60-minute run and a 40-minute ride this weekend: 3 + 2 moves; run and bike terrain open
  const run = await workout(db, A1, 'run', '2026-12-05T07:00:00Z', 60, 12);
  const ride = await workout(db, A1, 'bike', '2026-12-04T07:00:00Z', 40, 30);
  await workout(db, A1, 'run', '2026-12-03T07:00:00Z', 200, 40);   // Thursday: before the window, no moves
  // nobody has started it: a member waits, may not start it; the owner makes A2 co-leader, who may
  await as(db, A2);
  const w = await rpc(db, 'siege_state', 'siege', null);
  assert.deepEqual([w.live, w.open, w.canStart], [false, true, false]);
  await fails(rpc(db, 'siege_start', 'siege'), 'siege:not_leader');
  await fails(rpc(db, 'club_set_role', A3, 'co_leader'), 'siege:not_leader');   // only the owner sets roles
  await as(db, A1);
  await rpc(db, 'club_set_role', A2, 'co_leader');
  await as(db, A2);
  assert.equal((await rpc(db, 'siege_state', 'siege', null)).canStart, true);
  await rpc(db, 'siege_start', 'siege');
  await as(db, A1);
  const s = await rpc(db, 'siege_state', 'siege', JSON.stringify({ body: 'female', outfit: 'starter-tee' }));
  assert.equal(s.live, true);
  const boss = bossOfWeek(Date.parse(SAT));
  assert.equal(s.board.boss, boss.id, 'the same boss as the app');
  assert.equal(s.board.seed, boss.id);
  assert.equal(Number(s.board.max), 3 * 40, 'three members: 120 HP');
  assert.equal(s.me.earned, 5);
  assert.deepEqual([...s.me.sports].sort(), ['bike', 'run']);
  assert.equal(s.unused.length, 2);
  assert.equal(s.board.strikes.length, 5);
  // the server's moves match the app's: every hex reachable from where the piece was put down
  const board = makeBoard(boss.id, 'siege');
  const reach = reachable(board, [s.me.c, s.me.r], 5, new Set(['run', 'bike']));
  const far = [...reach.values()].sort((a, b) => b.cost - a.cost)[0];
  const water = [...board.cells.values()].find((x) => x.terrain === 'water' && !reach.has(`${x.c},${x.r}`));
  if (water) await fails(rpc(db, 'siege_move', 'siege', water.c, water.r, null), 'siege:unreachable');
  await fails(rpc(db, 'siege_move', 'siege', BOSS_HEX[0], BOSS_HEX[1], null), 'siege:unreachable');
  const m = await rpc(db, 'siege_move', 'siege', far.c, far.r, null);
  assert.equal(m.cost, far.cost);
  assert.equal(m.used, far.cost);
  // a hit: the run's 12 weighted km, the bonus capped at +60%
  const h = await rpc(db, 'siege_hit', 'siege', run, 5);
  const ter = board.cells.get(`${far.c},${far.r}`).terrain;
  const expect = Math.round(12 * 1.6 * (ter === 'aid' ? 0.5 : 1) * 10) / 10;
  assert.equal(Number(h.dmg), expect);
  await fails(rpc(db, 'siege_hit', 'siege', run, 0), 'siege:used');
  await fails(rpc(db, 'siege_hit', 'siege', 'nope', 0), 'siege:no_workout');
  // the shield goes up at half HP; the last 10% only falls from the ring
  await db.query(`update public.siege_boards set hp = 61`);
  const h2 = await rpc(db, 'siege_hit', 'siege', ride, 0);
  assert.equal(h2.shieldUp, true, 'under 60 of 120: the shield is up');
  await db.query(`update public.siege_boards set hp = 13, shield_up = false, shield_broken = true`);
  const big = await workout(db, A1, 'swim', '2026-12-05T08:00:00Z', 40, 4);   // 12 weighted km
  const h3 = await rpc(db, 'siege_hit', 'siege', big, 0);
  assert.equal(Number(h3.hp), 12, 'off the ring: held at the last 10%');
  // from the ring, A2 brings him down; the top three get his set
  await as(db, A2);
  await rpc(db, 'siege_state', 'siege', null);
  const a2run = await workout(db, A2, 'run', '2026-12-05T06:00:00Z', 30, 20);
  const ring = [...board.cells.values()].find((x) => x.terrain === 'arena' && !(x.c === 2 && x.r === 0));
  await db.query(`update public.siege_pieces set c = $1, r = $2 where user_id = $3`, [ring.c, ring.r, A2]);
  const kill = await rpc(db, 'siege_hit', 'siege', a2run, 0);
  assert.equal(kill.won, true);
  assert.equal(kill.reward, boss.reward);
  const got = (await db.query(`select user_id from public.user_gear where item_id = $1 order by user_id`, [boss.reward])).rows.map((r) => r.user_id);
  assert.deepEqual(got, [A1, A2], 'both who hit him (A3 never did)');
  await fails(rpc(db, 'siege_hit', 'siege', await workout(db, A2, 'run', '2026-12-05T09:00:00Z', 30, 5), 0), 'siege:down');
  await fails(db.query(`select public.buy_gear($1)`, [boss.reward]), 'gear:shop_only');
  // the next day: whoever stood on yesterday's strikes is bonked
  const strikes = (await db.query(`select strikes from public.siege_boards`)).rows[0].strikes;
  const [sc, sr] = strikes[0].split(',').map(Number);
  await db.query(`update public.siege_pieces set c = $1, r = $2 where user_id = $3`, [sc, sr, A1]);
  await at(db, '2026-12-06T09:00:00Z');
  await as(db, A1);
  const s2 = await rpc(db, 'siege_state', 'siege', null);
  assert.equal(s2.me.bonked, true);
  assert.notDeepEqual(s2.board.strikes, strikes);
  // off the window there's no board
  await at(db, TUE);
  assert.equal((await rpc(db, 'siege_state', 'siege', null)).live, false);
});

test('Club Wars: pairing, fog, the push and the fort', { skip }, async () => {
  const db = await freshDb();
  await at(db, TUE);
  await as(db, A1);
  await rpc(db, 'siege_start', 'war');
  const a = await rpc(db, 'siege_state', 'war', null);
  assert.equal(a.live, true);
  assert.equal(a.foe, null, 'nobody to pair with yet');
  assert.equal(a.board.seed, warSeed(warWindow(Date.parse(TUE)).start), 'the same layout as the app');
  await as(db, B1);
  await rpc(db, 'siege_start', 'war');
  const b = await rpc(db, 'siege_state', 'war', null);
  assert.equal(b.foe.club, 'Alpha');
  await as(db, A1);
  const a2 = await rpc(db, 'siege_state', 'war', null);
  assert.equal(a2.foe.club, 'Bravo');
  assert.equal(a2.foe.pieces.length, 0, 'their piece is in their half, out of sight');
  // B1 walks to the middle (put there by hand): A1 sees him once within 2
  await db.query(`update public.siege_pieces set c = 2, r = 3 where user_id = $1`, [B1]);   // their row 3 = our row 3
  await db.query(`update public.siege_pieces set c = 2, r = 4 where user_id = $1`, [A1]);
  const a3 = await rpc(db, 'siege_state', 'war', null);
  assert.equal(a3.foe.pieces.length, 1);
  assert.deepEqual([a3.foe.pieces[0].c, a3.foe.pieces[0].r], [2, 3]);
  // pushing is a sealed wager now: A1 stakes 2 of his drops, B1 answers 1, A1 goes through
  await workout(db, A1, 'run', '2026-12-08T07:00:00Z', 60, 15);
  await workout(db, B1, 'run', '2026-12-08T06:00:00Z', 60, 5);
  await fails(rpc(db, 'siege_move', 'war', 0, 0, B1), 'siege:wager');
  const wg = await rpc(db, 'siege_wager', 'war', B1, 2);
  await fails(rpc(db, 'siege_wager', 'war', B1, 1), 'siege:wager_open');
  await as(db, B1);
  const seen = await rpc(db, 'siege_state', 'war', null);
  assert.equal(seen.wagers.length, 1);
  assert.equal(seen.wagers[0].stake, null, 'sealed: he cannot see the stake');
  const ans = await rpc(db, 'siege_answer', wg.id, 1);
  assert.equal(ans.result, 'through');
  await as(db, A1);
  const p = (await db.query(`select c, r from public.siege_pieces where user_id = $1`, [A1])).rows[0];
  assert.deepEqual([p.c, p.r], [2, 3], 'A1 takes his hex');
  assert.equal((await db.query(`select r from public.siege_pieces where user_id = $1`, [B1])).rows[0].r, 4, 'back one hex toward his fort');
  const me = (await rpc(db, 'siege_state', 'war', null)).me;
  assert.equal(me.drops, 3 - 2, 'A1 paid his stake out of 3 drops');
  assert.ok((await rpc(db, 'siege_state', 'war', null)).events.some((e) => e.kind === 'settle' && e.data.result === 'through'));
  // hitting their fort: their defenders take off 5% each
  await db.query(`update public.siege_pieces set r = 6, c = 1 where user_id = $1`, [B1]);
  const w = (await rpc(db, 'siege_state', 'war', null)).unused[0];
  const h = await rpc(db, 'siege_hit', 'war', w.id, 0);
  assert.equal(Number(h.dmg), Math.round(15 * 0.95 * 10) / 10);
  await db.query(`update public.siege_boards set hp = 1 where club_id = (select id from public.clubs where name = 'Bravo')`);
  const w2 = await workout(db, A1, 'swim', '2026-12-08T08:00:00Z', 20, 1);
  assert.equal((await rpc(db, 'siege_hit', 'war', w2, 0)).won, true);
});

test('drops, the hand, cards, the shop, guards and the target', { skip }, async () => {
  const db = await freshDb();
  await at(db, SAT);
  await as(db, A1);
  await rpc(db, 'siege_start', 'siege');
  // a 200-minute ride is 6 drops, not 10 (6 a workout); a 40-minute run 2 more
  await workout(db, A1, 'bike', '2026-12-05T06:00:00Z', 200, 60);
  const run = await workout(db, A1, 'run', '2026-12-05T08:00:00Z', 40, 10);
  let s = await rpc(db, 'siege_state', 'siege', null);
  assert.equal(s.me.drops, 8);
  assert.equal(s.me.queue.length, deckFor('siege').length);
  assert.equal(Object.keys(s.board.guards).length, 3, 'a guard on each ring hex');
  assert.equal(s.board.shop.length, 2);
  // a card not in your hand is refused; one in it is paid and cycles
  const out = s.me.queue.slice(3).find((c) => CARDS[c]);
  await fails(rpc(db, 'siege_card', 'siege', out, null, null, null), 'siege:not_in_hand');
  const play = s.me.queue.slice(0, 3).find((c) => CARDS[c].on === 'none' && c !== 'second-wind') || s.me.queue[0];
  const before = s.me.queue;
  const c1 = await rpc(db, 'siege_card', 'siege', play, play === 'shield' ? A1 : null, null, null);
  assert.deepEqual(c1.queue, cycle(before, play), 'the server cycles the hand as the app does');
  s = await rpc(db, 'siege_state', 'siege', null);
  assert.equal(s.me.drops, 8 - CARDS[play].cost);
  // a hit on a guard: what it didn't need spills on to the boss
  const gk = Object.keys(s.board.guards)[0];
  const ghp = Number(s.board.guards[gk]);
  const h = await rpc(db, 'siege_hit', 'siege', run, 0, gk);
  assert.equal(h.broke, Number(h.dmg) >= ghp ? gk : null);
  assert.equal(Number(h.guard), Math.min(ghp, Number(h.dmg)));
  s = await rpc(db, 'siege_state', 'siege', null);
  assert.ok(s.events.some((e) => e.kind === 'hit' && e.data.target === gk));
  assert.ok(s.events.some((e) => e.kind === 'card' && e.data.card === play));
  assert.equal((await rpc(db, 'siege_state', 'siege', null, )).events.length, s.events.length);
});

test('the app and the server agree on the windows', () => {
  assert.ok(siegeWindow(Date.parse(SAT)).live && !siegeWindow(Date.parse(TUE)).live);
  assert.ok(warWindow(Date.parse(TUE)).live && !warWindow(Date.parse(SAT)).live);
  assert.equal(BOSSES.length, 30);
});
