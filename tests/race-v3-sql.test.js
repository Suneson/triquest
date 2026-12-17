// The club race, version 3 (0082_race_v3.sql, js/core/bluff.js RACE): km, the queues, the caps, triathlon, the bosses, nudges,
// what a phone may see, old races. Runs every migration in PGlite.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { RACE, upKm, raceSide, raceVerdict, madeCall, raceShare, leadChanges } from '../js/core/bluff.js';

let PGlite = null;
try { ({ PGlite } = await import('@electric-sql/pglite')); } catch { /* not installed */ }
const skip = !PGlite && 'PGlite not installed';
const id = (x) => `00000000-0000-0000-0000-0000000000${x}`;
const team = (h, n) => Array.from({ length: n }, (_, i) => id(`${h}${i}`));
const A = team('a', 5); const B = team('b', 3); const C = team('c', 3); const D = team('d', 3);

test('the rules (pure)', () => {
  assert.deepEqual([upKm(12.01, 'run'), upKm(12, 'run'), upKm(2.1, 'swim'), upKm(0, 'run'), upKm(0.3, 'swim')], [13, 12, 2.5, 0, 0.5]);
  // three runners: 30 (capped) + 20 + 12 = 62. Made calls: 10% of 30 and 20% (a banana jumped) of 20 = 7
  const r = [{ km: 41, call: 25 }, { km: 19.2, call: 20, banana: true }, { km: 12, call: 15, banana: true }];
  assert.deepEqual(raceSide(r, 'run'), { train: 62, tactic: 7, km: 69 });
  assert.deepEqual(raceSide(r, 'run', { end: true }), { train: 62, tactic: 4, km: 66 });   // the third slips: -2.4 at the end
  // never more than 15% (30% against the bosses)
  const all = Array.from({ length: 3 }, () => ({ km: 20, call: 20, banana: true, gel: true, extra: 0.15 }));
  assert.deepEqual([raceSide(all, 'run', { end: true }).km, raceSide(all, 'run', { end: true, boss: true }).km], [69, 78]);
  assert.equal(raceShare(0, 20, { banana: true, end: true }), 0);
  assert.equal(madeCall({ swim: 2, run: 10 }, { swim: 2, run: 9 }), false); assert.equal(madeCall({}, { run: 9 }), false);
  // triathlon: two of three; one level and the others split: the bigger lead as a share
  assert.deepEqual(raceVerdict({ swim: 5, bike: 100, run: 40 }, { swim: 4, bike: 200, run: 39 }), { lead: 'us', held: { swim: 'us', bike: 'them', run: 'us' }, us: 2, them: 1 });
  assert.equal(raceVerdict({ swim: 5, bike: 100, run: 40 }, { swim: 5, bike: 110, run: 30 }).lead, 'us');
  assert.equal(raceVerdict({ swim: 5, bike: 100, run: 40 }, { swim: 5, bike: 100, run: 40 }).lead, 'tie');
  assert.equal(raceVerdict({ run: { km: 40 } }, { run: { km: 41 } }).lead, 'them');
  const ch = leadChanges([{ h: 6, us: { run: 10 }, them: { run: 5 } }, { h: 12, us: { run: 12 }, them: { run: 14 } }, { h: 18, us: { run: 20 }, them: null }], 'run');
  assert.deepEqual([ch.length, ch[0].to], [1, 'them']); assert.ok(ch[0].h > 6 && ch[0].h < 12);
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
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(dir + f, 'utf8'));
  for (const [club, us] of [['Alpha', A], ['Bravo', B], ['Cedar', C], ['Delta', D]]) {
    const cid = (await db.query(`insert into public.clubs (name, crest) values ($1, 'wave') returning id`, [club])).rows[0].id;
    for (const [i, u] of us.entries()) {
      await db.query(`insert into auth.users (id, email) values ($1, $2)`, [u, `${u.slice(-2)}@test`]);
      await db.query(`insert into public.club_members (club_id, user_id, role) values ($1, $2, $3)`, [cid, u, i ? 'member' : 'owner']);
    }
  }
  await db.query('select public.bluff_rules()');
  return db;
}
const at = (db, iso) => db.exec(`create or replace function public.bluff_now() returns timestamptz language sql stable as $$ select '${iso}'::timestamptz $$;`);
const fails = (p, code) => assert.rejects(p, (e) => (e.message || '').includes(code), code);
let n = 0;
const workout = (db, uid, type, iso, km) => db.query(
  `insert into public.workouts (id, user_id, date, type, completed, strava_activity_id, source, distance_km, duration_min, actual)
   values ($1, $2::uuid, $3::date, $4, true, $5::bigint, 'strava', $6::numeric, 60, jsonb_build_object('startUtc', $7::text, 'movingSec', 3600, 'distanceKm', $6::numeric))`,
  [`v${++n}`, uid, iso, type, 99000 + n, km, iso]);
const tools = (db) => {
  const act = async (u, sql, p = []) => { await db.query(`select set_config('test.uid', $1, false)`, [u]); return (await db.query(`select ${sql} as j`, p)).rows[0].j; };
  return { act, state: (u) => act(u, 'public.race_state()') };
};
const km = (x) => Number(x.sports.run.km);

test('a run race: queue, call, lock, km, cards, cap, result, record', { skip }, async () => {
  const db = await freshDb(); const { act, state } = tools(db);
  assert.deepEqual((await db.query('select public.race_rules() r')).rows[0].r, RACE);
  // Thursday: the owner picks the queue, the members call in km
  await at(db, '2026-12-17T10:00:00Z');
  await fails(act(A[1], `public.race_queue('bike', 3)`), 'bluff:owner'); await fails(act(A[0], `public.race_queue('row', 3)`), 'bluff:range');
  const q = await act(A[0], `public.race_queue('run', 3, 'club')`);
  assert.deepEqual([q.phase, q.club.sport, q.club.size, q.club.foe, q.club.owner, q.out.length, q.me.calls], ['call', 'run', 3, 'club', true, 4, null]);
  await fails(act(A[0], `public.race_call('{"run": 2}')`), 'bluff:range'); await fails(act(A[0], `public.race_call('{"run": 31}')`), 'bluff:range');
  await fails(act(A[0], `public.race_call('{"run": 10.5}')`), 'bluff:range'); await fails(act(A[0], `public.race_call('{"bike": 20}')`), 'bluff:range');
  const c0 = await act(A[0], `public.race_call('{"run": 20}')`); assert.deepEqual([c0.me.calls, c0.in.length, c0.out.length], [{ run: 20 }, 1, 4]);
  // a nudge, once
  const nu = await act(A[0], `public.race_nudge('${A[4]}')`); assert.equal(nu.out.find((p) => p.key === A[4]).nudged, true);
  await fails(act(A[0], `public.race_nudge('${A[4]}')`), 'bluff:nudged'); await fails(act(A[0], `public.race_nudge('${B[0]}')`), 'bluff:target');
  assert.equal((await db.query(`select kind from public.notifications where user_id = $1 and kind = 'race_nudge'`, [A[4]])).rows.length, 1);
  for (const u of [...A.slice(1, 4), ...B]) await act(u, `public.race_call('{"run": 15}')`);
  // another queue: calls that don't fit are gone and told so
  await act(C[0], `public.race_call('{"run": 10}')`); await act(C[1], `public.race_call('{"run": 10}')`);
  assert.equal((await act(C[0], `public.race_queue('bike', 3)`)).me.calls, null);
  assert.equal((await db.query(`select count(*)::int n from public.notifications where kind = 'race_queue'`)).rows[0].n, 1);

  // 20:00 UTC: locked, paired, every call shown; nothing to count yet
  await at(db, '2026-12-17T20:30:00Z');
  const r0 = await state(A[0]);
  assert.deepEqual([r0.phase, r0.race.v, r0.race.sport, r0.race.teams.map((t) => t.club.name), r0.race.lead], ['ready', 3, 'run', ['Alpha', 'Bravo'], 'tie']);
  assert.deepEqual(r0.race.teams[1].players.map((p) => p.calls), [{ run: 15 }, { run: 15 }, { run: 15 }]);
  assert.deepEqual(r0.race.teams[0].players.map((p) => p.spot), ['in', 'in', 'in', 'reserve']);
  await fails(act(A[0], `public.race_call('{"run": 25}')`), 'bluff:closed');
  await fails(act(A[0], `public.bluff_call(25)`), 'bluff:closed');

  // Friday and Saturday
  await workout(db, A[0], 'run', '2026-12-18T08:00:00Z', 12.3); await workout(db, A[1], 'run', '2026-12-18T09:00:00Z', 40); await workout(db, A[0], 'bike', '2026-12-18T10:00:00Z', 60);
  await workout(db, B[0], 'run', '2026-12-18T09:00:00Z', 15.2); await workout(db, B[1], 'run', '2026-12-18T18:00:00Z', 4.4);
  await at(db, '2026-12-19T09:00:00Z');
  const s1 = await state(A[0]); const [us, them] = s1.race.teams;
  // us: 13 + 30 (the cap) = 43, and 10% of the 30 that made its call; them: 16 + 5 = 21, and 1.6 of 16
  assert.deepEqual([us.sports.run, them.sports.run], [{ train: 43, tactic: 3, km: 46 }, { train: 21, tactic: 1, km: 22 }]);
  assert.deepEqual([s1.race.lead, s1.me.did, s1.me.km, s1.me.box], ['us', { run: 12.3 }, { run: 13 }, true]);
  const txt = JSON.stringify(s1); assert.ok(!txt.includes('15.2') && !txt.includes('4.4') && !/pace|movingSec|heart|route/i.test(txt), 'only rounded km of others');
  assert.ok(!them.players.some((p) => p.pct)); assert.deepEqual(s1.race.chart.map((x) => x.h), [6, 12, 18, 24, 30]);
  const bv = await state(B[0]); assert.deepEqual([bv.race.lead, km(bv.race.teams[0]), km(bv.race.teams[1])], ['them', 22, 46]);
  // the SQL and the JS add up the same
  const same = raceSide(us.players.filter((p) => p.spot === 'in').map((p) => ({ km: p.km.run, call: p.calls.run, banana: !!p.banana, gel: !!p.gel })), 'run');
  assert.deepEqual(same, us.sports.run);
  // a banana on B1 (they'd made their call: they jump it), a nudge for a teammate who hasn't done theirs
  const th = await act(A[0], `public.race_throw('banana', '${B[0]}')`); assert.equal(th.me.box, false);
  assert.deepEqual(th.race.teams[1].sports.run, { train: 21, tactic: 3, km: 24 });
  await fails(act(A[0], `public.race_throw('gel', '${A[1]}')`), 'bluff:used');
  await act(A[0], `public.race_nudge('${A[2]}')`); await fails(act(A[0], `public.race_nudge('${A[1]}')`), 'bluff:target');   // A1 made theirs
  await act(B[0], `public.race_throw('banana', '${A[2]}')`);

  // Sunday afternoon: the other club's km stop at noon, ours go on
  await workout(db, B[1], 'run', '2026-12-20T13:00:00Z', 12);
  await at(db, '2026-12-20T15:00:00Z');
  const f = await state(A[0]); assert.deepEqual([f.phase, f.race.hidden.why, km(f.race.teams[1])], ['fog', 'sunday', 24]);
  assert.equal(km((await state(B[0])).race.teams[0]), 37);   // 16 + 17 + 3.2 + 1.7

  // the result: B2 missed but has no banana; A2 (12 of 15, the banana) slips. A reserve that raced: nobody trained nothing
  await workout(db, A[2], 'run', '2026-12-19T12:00:00Z', 12);
  await at(db, '2026-12-20T21:30:00Z');
  const e = await state(A[0]);
  assert.deepEqual([e.phase, e.race.won, e.me.coins], ['done', 'us', RACE.win]);
  const e2 = e.race.teams[0].players.find((p) => p.key === A[2]); assert.deepEqual([e2.km, e2.end.made, e2.end.slip], [{ run: 12 }, false, true]);
  assert.deepEqual(e.race.teams[0].sports.run, { train: 55, tactic: 0, km: 55 });   // +3 - 2.4 = 0.6, whole km only
  assert.deepEqual([(await state(A[1])).me.coins, (await state(B[0])).me.coins, (await state(B[2])).me.coins], [RACE.win + RACE.kept, RACE.kept, 0]);
  assert.deepEqual([e.club.record.run, e.club.record.best], [{ w: 1, t: 0, l: 0, boss: 0 }, 'run']);
  assert.deepEqual((await state(B[0])).club.record, { run: { w: 0, t: 0, l: 1, boss: 0 }, best: null });

  // later: in the list and it opens; after a week the racers' km are forgotten, the clubs' stay
  await at(db, '2026-12-29T10:00:00Z'); await state(A[0]);
  const past = await act(A[0], 'public.race_past()'); assert.deepEqual([past.length, past[0].won, past[0].foe.name, past[0].us.run.km, past[0].sport], [1, 'us', 'Bravo', 55, 'run']);
  const old = await act(B[0], `public.race_open(${past[0].id})`);
  assert.deepEqual([old.race.won, km(old.race.teams[0]), old.race.teams[1].players[0].km, old.race.teams[1].players.find((p) => p.key === A[2]).end.slip, old.race.chart.length], ['them', 37, null, true, 12]);
  await fails(act(C[0], `public.race_open(${past[0].id})`), 'bluff:target');
});

test('triathlon: three battles, every sport counts', { skip }, async () => {
  const db = await freshDb(); const { act, state } = tools(db);
  await at(db, '2026-12-17T10:00:00Z');
  for (const c of [A, B]) await act(c[0], `public.race_queue('tri', 3)`);
  for (const u of [...A.slice(0, 3), ...B]) await act(u, `public.race_call('{"swim": 2, "run": 10}')`);
  await workout(db, A[0], 'swim', '2026-12-18T08:00:00Z', 2.1); await workout(db, A[1], 'run', '2026-12-18T08:00:00Z', 11); await workout(db, A[2], 'bike', '2026-12-18T08:00:00Z', 30);
  await workout(db, B[0], 'swim', '2026-12-18T08:00:00Z', 1.2); await workout(db, B[1], 'bike', '2026-12-18T08:00:00Z', 120);
  await at(db, '2026-12-18T20:00:00Z');
  const s = await state(A[0]); const [us, them] = s.race.teams.map((x) => x.sports);
  assert.deepEqual(us, { bike: { train: 30, tactic: 0, km: 30 }, run: { train: 11, tactic: 1, km: 12 }, swim: { train: 2.5, tactic: 0, km: 2.5 } });
  assert.deepEqual(them, { bike: { train: 90, tactic: 0, km: 90 }, run: { train: 0, tactic: 0, km: 0 }, swim: { train: 1.5, tactic: 0, km: 1.5 } });
  assert.equal(s.race.lead, raceVerdict(us, them).lead); assert.equal(s.race.lead, 'us');
  // SQL and JS agree on any score, also split ones
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 120; i++) {
    const side = () => ({ swim: { km: Math.round(rnd() * 4) / 2 }, bike: { km: Math.round(rnd() * 5) }, run: { km: Math.round(rnd() * 5) } }); const a = side(); const b = side();
    const sql = (await db.query('select public.race_verdict($1::jsonb) v', [JSON.stringify({ a, b })])).rows[0].v;
    assert.equal({ a: 'us', b: 'them', tie: 'tie' }[sql], raceVerdict(a, b).lead, JSON.stringify([a, b]));
  }
});

test('no fair rival, or the club asks for them: the bosses, in the same queue', { skip }, async () => {
  const db = await freshDb(); const { act, state } = tools(db);
  await at(db, '2026-12-17T10:00:00Z');
  await act(A[0], `public.race_queue('bike', 3, 'boss')`); await act(B[0], `public.race_queue('bike', 3)`); await act(C[0], `public.race_queue('tri', 3)`);
  for (const u of [...A.slice(0, 3), ...B]) await act(u, `public.race_call('{"bike": 40}')`);
  for (const u of C) await act(u, `public.race_call('{"bike": 20, "run": 5}')`);
  await at(db, '2026-12-18T01:00:00Z');
  for (const [u, sp] of [[A[0], ['bike']], [B[0], ['bike']], [C[0], ['bike', 'run', 'swim']]]) {
    const s = await state(u); assert.equal(s.race.teams[1].bots, true); assert.equal(s.race.teams[1].players.length, 3);
    assert.deepEqual(Object.keys(s.race.teams[1].sports).sort(), sp); for (const p of s.race.teams[1].players) assert.deepEqual(Object.keys(p.calls).sort(), sp);
  }
  // 30% at most against the bosses
  for (const u of A.slice(0, 3)) await workout(db, u, 'bike', '2026-12-18T08:00:00Z', 40);
  await at(db, '2026-12-19T09:00:00Z'); await db.query(`delete from public.bluff_items`);
  const rid = (await state(A[0])).race.id;
  for (const u of A.slice(0, 3)) for (const k of ['banana', 'gel']) await db.query(`insert into public.bluff_items (race_id, by_key, kind, target, at, n) values ($1, $2, $3, $4, '2026-12-18T10:00Z', 1)`, [rid, `bot:${u.slice(-2)}${k}`, k, u]);
  assert.deepEqual((await state(A[0])).race.teams[0].sports.bike, { train: 120, tactic: 30, km: 150 });   // 25% each, under the 30
  // a gel from the club's counter: 8% of the 40 km done while it worked (3.2), and nothing for km done before it
  await db.query(`insert into public.race_buffs (user_id, item_id, kind, bp, from_at, until_at) values ($1, 'gel-race', 'gel', 800, '2026-12-18T07:00Z', '2026-12-19T07:00Z'), ($2, 'gel-race', 'gel', 800, '2026-12-18T09:00Z', '2026-12-19T09:00Z')`, [A[0], A[1]]);
  assert.deepEqual((await state(A[0])).race.teams[0].sports.bike, { train: 120, tactic: 33, km: 153 });
  await at(db, '2026-12-20T21:30:00Z'); const e = await state(A[0]);
  assert.equal(e.race.won, 'us'); assert.equal(e.club.record.bike.boss, 1); assert.equal(e.club.record.best, 'bike');
  assert.ok(Number((await db.query(`select result ->> 'gap' g from public.bluff_races where id = $1`, [rid])).rows[0].g) > 0);
});

test('a race from before version 3 still opens', { skip }, async () => {
  const db = await freshDb(); const { act, state } = tools(db);
  const club = async (x) => (await db.query(`select id from public.clubs where name = $1`, [x])).rows[0].id; const a = await club('Alpha'); const b = await club('Bravo');
  const rid = (await db.query(`insert into public.bluff_races (week, size, club_a, club_b, swapped) values ('2026-12-11', 3, $1, $2, true) returning id`, [a, b])).rows[0].id;
  for (const [s, c, t] of [['a', a, A.slice(0, 3)], ['b', b, B]]) for (const u of t) await db.query(`insert into public.bluff_calls (week, user_id, club_id, call, floor, race_id, side, spot, leg) values ('2026-12-11', $1, $2, 20, 3, $3, $4, 'in', 'run')`, [u, c, rid, s]);
  await db.query(`insert into public.bluff_weeks (week) values ('2026-12-11') on conflict do nothing`);
  await workout(db, A[0], 'run', '2026-12-11T08:00:00Z', 25); await workout(db, B[0], 'run', '2026-12-11T08:00:00Z', 10);
  await at(db, '2026-12-16T10:00:00Z');
  const s = await state(A[0]);
  assert.deepEqual([s.phase, s.race.v, s.race.won, Object.keys(s.race.teams[0].sports), s.me.calls], ['done', 2, 'us', ['pts'], { pts: 20 }]);
  assert.ok(s.race.teams[0].sports.pts.km > s.race.teams[1].sports.pts.km);
  await at(db, '2026-12-23T10:00:00Z');
  const p = await act(A[0], 'public.race_past()'); assert.deepEqual([p[0].v, p[0].won], [2, 'us']);
  const o = await act(B[0], `public.race_open(${rid})`); assert.deepEqual([o.race.won, o.me.calls], ['them', { pts: 20 }]);
});

test('only the app\'s doors are open', { skip }, async () => {
  const db = await freshDb();
  const open = (await db.query(`select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'race\\_%' and p.prosecdef and has_function_privilege('authenticated', p.oid, 'execute') order by 1`)).rows.map((r) => r.proname);
  assert.deepEqual(open, ['race_call', 'race_nudge', 'race_open', 'race_past', 'race_queue', 'race_state', 'race_throw']);
  assert.equal((await db.query(`select count(*)::int n from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'race\\_%' and p.prosecdef and has_function_privilege('anon', p.oid, 'execute')`)).rows[0].n, 0);
});

test('the new cards (0091): draft, espresso, headwind, drone, and a poker face hides km too', { skip }, async () => {
  const db = await freshDb(); const { act, state } = tools(db);
  // a rank-0 box deals none of them; the race's box deals from race_hand
  assert.ok((await db.query(`select pg_get_functiondef('public.race_box(public.bluff_races,uuid,timestamptz)'::regprocedure) d`)).rows[0].d.includes('race_hand'));
  const h0 = (await db.query(`select public.race_hand(1, $1, 1) h`, [A[0]])).rows[0].h; assert.ok(!h0.some((k) => RACE.cards.deal.includes(k)), h0.join());
  await at(db, '2026-12-17T10:00:00Z');
  await act(A[0], `public.race_queue('run', 3, 'club')`);
  for (const u of [...A.slice(0, 3), ...B]) await act(u, `public.race_call('{"run": 15}')`);
  // every card in every box, as many as they like: what the cards do, not the dealing
  await db.exec(`create or replace function public.race_box(p_race public.bluff_races, p_user uuid, p_at timestamptz) returns text[] language sql stable as $$ select array['banana', 'gel', 'draft', 'espresso', 'headwind', 'drone', 'poker', 'fog'] $$;`);
  for (const [u, k] of [[A[0], 3], [A[1], 2], [A[2], 8], [B[0], 16], [B[2], 5]]) await workout(db, u, 'run', '2026-12-18T05:00:00Z', k);
  await at(db, '2026-12-18T07:00:00Z');
  await act(A[0], `public.race_throw('draft', '${A[1]}')`); await act(A[2], `public.race_throw('espresso')`);
  await fails(act(A[1], `public.race_throw('headwind', '${B[0]}')`), 'bluff:made');   // B0 has made theirs
  await fails(act(A[1], `public.race_throw('headwind', '${A[2]}')`), 'bluff:target');
  await act(A[1], `public.race_throw('headwind', '${B[1]}')`); await fails(act(A[0], `public.race_throw('headwind', '${B[1]}')`), 'bluff:taken');
  await fails(act(A[2], `public.race_throw('drone')`), 'bluff:nohide');   // nothing to look through
  await act(B[2], `public.race_throw('poker')`);
  // a poker face: the other club sees neither the call nor the km; their own club does
  const pk = (await state(A[0])).race.teams[1].players.find((p) => p.key === B[2]); assert.deepEqual([pk.calls, pk.km, pk.fx.poker], [null, null, true]);
  assert.deepEqual((await state(B[0])).race.teams[0].players.find((p) => p.key === B[2]).km, { run: 5 });
  // Saturday: A0 and A1 run together (20 and 19 km, half an hour apart); B hides in a fog bomb, then B1 runs 30 under it
  await workout(db, A[0], 'run', '2026-12-19T08:00:00Z', 20); await workout(db, A[1], 'run', '2026-12-19T08:30:00Z', 19);
  await at(db, '2026-12-19T06:00:00Z'); await act(B[0], `public.race_throw('fog')`);
  await workout(db, B[1], 'run', '2026-12-19T08:00:00Z', 30);
  await at(db, '2026-12-19T10:00:00Z');
  assert.equal(km((await state(A[0])).race.teams[1]), 22);   // 16 + 5 + 1.6 (B0 made it), as at 06:00
  await act(A[2], `public.race_throw('drone')`);
  await workout(db, B[0], 'run', '2026-12-19T11:00:00Z', 5);
  await at(db, '2026-12-19T12:00:00Z');
  // the drone saw 10:00: B1's 30 with a headwind (+10% made, -half of 15 above the call = -15%) and B0's 1.6: -2.9, so -2
  const dr = await state(A[0]); const them = dr.race.teams[1];
  assert.deepEqual(them.sports.run, { train: 51, tactic: -2, km: 49 }); assert.equal(dr.race.hidden.why, 'fog');
  assert.deepEqual(raceSide([{ km: 16, call: 15 }, { km: 30, call: 15, headwind: true }, { km: 5, call: 15 }], 'run'), { train: 51, tactic: -2, km: 49 });
  // Sunday: A2's espresso morning
  await workout(db, A[2], 'run', '2026-12-20T10:00:00Z', 8);
  await at(db, '2026-12-20T21:30:00Z');
  const e = await state(A[0]); const ex = (u) => e.race.teams[0].players.find((p) => p.key === u).end.extra;
  assert.deepEqual([ex(A[0]), ex(A[1]), ex(A[2])], [RACE.cards.draft, RACE.cards.draft, RACE.cards.espresso / 2]);   // half of A2's km were on Sunday
});
