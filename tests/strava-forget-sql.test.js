// strava-forget-sql.test.js: disconnecting Strava deletes the Strava data and keeps the game progress
// (0053_strava_forget.sql, docs/STRAVA-AUDIT.md). Runs every migration in PGlite (skips when it isn't installed).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

let PGlite = null;
try { ({ PGlite } = await import('@electric-sql/pglite')); } catch { /* not installed */ }
const skip = !PGlite && 'PGlite not installed';
const uid = (n) => `00000000-0000-0000-0000-0000000002${String(n).padStart(2, '0')}`;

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
  await db.query(`insert into auth.users (id, email) values ($1, 'a@test')`, [uid(1)]);
  return db;
}
const one = async (db, sql, args = []) => (await db.query(sql, args)).rows[0];
const xpOf = async (db) => Number((await one(db, 'select coalesce(sum(public.session_xp(w)), 0) as x from public.workouts w where user_id = $1', [uid(1)])).x);

test('disconnect deletes what Strava measured and keeps the XP and drops it earned', { skip }, async () => {
  const db = await freshDb();
  const day = new Date().toISOString().slice(0, 10);
  const at = new Date(Date.now() - 3600e3).toISOString();
  await db.query(`insert into public.strava_accounts (user_id, athlete_id, access_token) values ($1, 77, 'tok')`, [uid(1)]);
  // an imported ride and a planned run completed by a Strava activity
  await db.query(`insert into public.workouts (id, user_id, date, type, title, intensity, duration_min, distance_km, completed, completed_at, strava_activity_id, source, actual)
    values ('ride', $1, $2, 'bike', 'Morning Ride', 'moderate', 125, 50, true, $3, 9001, 'strava', $4),
           ('plan', $1, $2, 'run', 'Easy run', 'steady', 45, 8, true, $3, 9002, 'plan', $5)`,
  [uid(1), day, at, { movingSec: 7500, distanceKm: 50, avgHr: 141, startUtc: at }, { movingSec: 2700, distanceKm: 8.2, startUtc: new Date(Date.now() - 12 * 3600e3).toISOString() }]);
  const xp = await xpOf(db);
  const drops = Number((await one(db, `select public.siege_moves_earned($1, now() - interval '1 day', now() + interval '1 day') as n`, [uid(1)])).n);
  assert.ok(xp > 0 && drops > 0);

  await db.query(`select set_config('test.uid', $1, false)`, [uid(1)]);
  await db.query('select public.strava_disconnect()');

  // the Strava data is gone: no activity ids, no measured numbers, no imported name, no tokens
  const rows = (await db.query('select * from public.workouts where user_id = $1 order by id', [uid(1)])).rows;
  for (const r of rows) { assert.equal(r.strava_activity_id, null); assert.equal(r.actual, null); assert.ok(r.kept); assert.ok(!JSON.stringify(r.kept).includes('900')); }
  const ride = rows.find((r) => r.id === 'ride');
  assert.equal(ride.title, null); assert.equal(ride.duration_min, null); assert.equal(ride.distance_km, null);
  assert.equal(rows.find((r) => r.id === 'plan').title, 'Easy run');   // the plan is the user's own
  assert.equal((await one(db, 'select count(*)::int as n from public.strava_accounts')).n, 0);
  // the game progress is the same
  assert.equal(await xpOf(db), xp);
  assert.equal(Number((await one(db, `select public.siege_moves_earned($1, now() - interval '1 day', now() + interval '1 day') as n`, [uid(1)])).n), drops);

  // reconnected: the ride comes back from Strava and replaces its line, so it doesn't earn twice
  await db.query(`insert into public.workouts (id, user_id, date, type, intensity, duration_min, distance_km, completed, completed_at, strava_activity_id, source)
    values ('ride2', $1, $2, 'bike', 'moderate', 125, 50, true, $3, 9001, 'strava')`, [uid(1), day, at]);
  assert.equal((await db.query(`select id from public.workouts where id = 'ride'`)).rows.length, 0);
  assert.equal(await xpOf(db), xp);
});

// ---- 0059_strava_ready.sql ---------------------------------------------------------------------------------
const put = (db, n, id, o = {}) => db.query(`insert into public.workouts (id, user_id, date, type, intensity, duration_min, distance_km, completed, completed_at, strava_activity_id, source, actual)
  values ($1, $2, $3, $4, $5, $6, $7, true, $8, $9, 'strava', $10)`,
[id, uid(n), o.date, o.type || 'run', o.intensity || 'hard', o.min || 50, o.km || 10, `${o.date}T08:00:00Z`, o.act,
  { durationMin: o.min || 50, distanceKm: o.km || 10, distanceM: (o.km || 10) * 1000, movingSec: (o.min || 50) * 60, elapsedSec: (o.min || 50) * 60, startUtc: `${o.date}T07:00:00Z`, sportType: 'Run', ...o.actual }]);
const ago = (k) => new Date(Date.now() - k * 864e5).toISOString().slice(0, 10);
const as = (db, n) => db.query(`select set_config('test.uid', $1, false)`, [uid(n)]);

test('the 7-day rule deletes details and changes no XP, coins, trophies or chests; nothing counts twice', { skip }, async () => {
  const db = await freshDb();
  await put(db, 1, 'old', { date: ago(12), act: 8001 });
  await put(db, 1, 'hand', { date: ago(11), act: 8002, actual: { manual: true } });
  await put(db, 1, 'new', { date: ago(1), act: 8003 });
  await db.query(`update public.workouts set strava_at = now() - interval '9 days' where id in ('old', 'hand')`);
  const totals = async () => {
    await db.query('select public.award_feats($1)', [uid(1)]);
    const w = await one(db, 'select * from public.wallet_fold($1)', [uid(1)]);
    const f = (await db.query('select feat_id, season, workout_id from public.user_feats where user_id = $1 order by 1, 2', [uid(1)])).rows;
    const c = (await db.query('select workout_id from public.reward_chests where user_id = $1 order by 1', [uid(1)])).rows;
    const x = (await db.query('select id, public.session_xp(w) as xp, public.contest_xp(w) as cxp, public.earns(w) as e from public.workouts w where user_id = $1 order by id', [uid(1)])).rows;
    return JSON.parse(JSON.stringify({ coins: w.coins, f, c, x: x.map((r) => [r.id, r.e ? Number(r.xp) : 0, r.e ? Number(r.cxp) : 0]) }));
  };
  await as(db, 1); await db.query('select public.chests_grant($1)', [uid(1)]);
  const before = await totals();
  assert.ok(before.f.length > 0);
  await db.query(`select set_config('test.uid', '', false)`);
  assert.equal((await one(db, 'select public.strava_expire() as n')).n, 2);
  const after = await totals();
  assert.deepEqual(after, before);
  const old = await one(db, `select * from public.workouts where id = 'old'`);
  assert.deepEqual([old.strava_activity_id, old.actual, old.duration_min, old.distance_km, old.title], [null, null, null, null, null]);
  assert.equal((await one(db, `select * from public.workouts where id = 'new'`)).strava_activity_id, 8003, 'this week stays');
  assert.equal((await one(db, 'select public.strava_expire() as n')).n, 0, 'a second run finds nothing');
  // an Edge Function asking about the old activity is told it's frozen
  const r = (await db.query('select * from public.strava_rows($1, $2)', [uid(1), [8001, 8003, 5]])).rows;
  assert.deepEqual(r.map((x) => [x.id, x.frozen]).sort(), [['new', false], ['old', true]]);
});

test('a phone cannot write what Strava measures', { skip }, async () => {
  const db = await freshDb();
  await put(db, 1, 'run', { date: ago(1), act: 8100 });
  await db.query('grant usage on schema public, auth to authenticated; '.split(';')[0]);
  await db.exec('grant select, insert, update on public.workouts to authenticated; grant execute on all functions in schema public to authenticated;');
  await as(db, 1);
  await db.exec('set role authenticated');
  await db.query(`update public.workouts set distance_km = 100, duration_min = 500, actual = '{}', strava_activity_id = 1, intensity = 'max', notes = 'felt good' where id = 'run'`);
  await db.query(`insert into public.workouts (id, user_id, date, type, duration_min, completed, strava_activity_id, source) values ('fake', $1, $2, 'run', 60, true, 999, 'custom'), ('imp', $1, $2, 'run', 60, true, 998, 'strava')`, [uid(1), ago(0)]);
  // the app's own saves still work: a plan, then done by hand
  await db.query(`insert into public.workouts (id, user_id, date, type, duration_min, completed, source) values ('mine', $1, $2, 'run', 40, false, 'plan')
    on conflict (id) do update set completed = excluded.completed`, [uid(1), ago(0)]);
  await db.query(`update public.workouts set duration_min = 45, completed = true where id = 'mine'`);
  await db.exec('reset role');
  const run = await one(db, `select * from public.workouts where id = 'run'`);
  assert.deepEqual([Number(run.distance_km), Number(run.duration_min), run.strava_activity_id, run.intensity, run.notes], [10, 50, 8100, 'hard', 'felt good']);
  assert.equal((await db.query(`select 1 from public.workouts where id = 'imp'`)).rows.length, 0);
  const fake = await one(db, `select * from public.workouts where id = 'fake'`);
  assert.deepEqual([fake.strava_activity_id, fake.completed], [null, false]);
  assert.deepEqual(Object.values(await one(db, `select duration_min::int, completed from public.workouts where id = 'mine'`)), [45, true]);
});

test('delete my account: everything of yours goes, your club and a rival stay whole', { skip }, async () => {
  const db = await freshDb();
  await db.query(`insert into auth.users (id, email, created_at) values ($1, 'b@test', now() - interval '60 days')`, [uid(2)]);
  await db.query(`insert into public.profiles (id, display_name) values ($1, 'a'), ($2, 'b') on conflict (id) do nothing`, [uid(1), uid(2)]);
  await db.query(`update auth.users set created_at = now() - interval '60 days'`);
  for (const n of [1, 2]) for (let k = 8; k < 15; k++) await put(db, n, `w${n}-${k}`, { date: ago(k), act: n * 100 + k });
  await as(db, 1);
  const club = (await one(db, `select (public.create_club('Leavers', 'bolt')) as id`)).id;
  assert.ok(club);
  await db.query(`insert into public.club_members (club_id, user_id, role) select club_id, $1, 'member' from public.club_members where user_id = $2`, [uid(2), uid(1)]);
  await db.query(`select public.send_support('help', 'How do I join?', null)`);
  assert.ok((await one(db, 'select public.strava_begin() as c')).c);
  const coins = async (n) => Number((await one(db, 'select coins from public.wallet_fold($1)', [uid(n)])).coins);
  const had = await coins(2);
  const id = (await one(db, 'select public.create_challenge($1) as id', [{ kind: 'xp', sport: 'run', params: {}, starts_on: ago(-1), ends_on: ago(-5), stake: 10, payout: 'winner', visibility: 'room' }])).id;
  await as(db, 2); await db.query('select public.join_challenge($1)', [id]);
  assert.equal(await coins(2), had - 10);
  await as(db, 1);
  await db.query('select public.delete_account()');
  assert.equal(await coins(2), had, 'the bet came back');
  for (const t of ['workouts', 'profiles', 'support_messages', 'strava_links', 'club_members', 'user_feats', 'reward_chests']) {
    const col = t === 'profiles' ? 'id' : 'user_id';
    assert.equal((await db.query(`select 1 from public.${t} where ${col} = $1`, [uid(1)])).rows.length, 0, t);
  }
  assert.equal((await one(db, 'select role from public.club_members where user_id = $1', [uid(2)])).role, 'owner');
  // nothing refers to an account in a way that would stop a delete
  const block = (await db.query(`select conrelid::regclass::text as t, conname from pg_constraint where contype = 'f' and confrelid = 'auth.users'::regclass and confdeltype not in ('c', 'n')`)).rows;
  assert.deepEqual(block, []);
});
