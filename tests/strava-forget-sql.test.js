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
