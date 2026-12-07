// one-workout-sql.test.js: one workout earns once, however many apps and watches recorded it
// (0058_one_workout_once.sql). Runs every migration in PGlite (skips when it isn't installed).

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

const DAY = '2026-12-10';
const at = (hm) => `${DAY}T${hm}:00.000Z`;
let nth = 5000;
/** A Strava activity: start (UTC), minutes moving, minutes elapsed. */
const strava = (db, id, type, start, mov, el = mov, day = DAY) => db.query(`insert into public.workouts (id, user_id, date, type, intensity, duration_min, completed, completed_at, strava_activity_id, source, actual)
  values ($1, $2, $3, $4, 'steady', $5, true, $6, $7, 'strava', $8)`,
[id, uid(1), day, type, mov, `${day}T${start}:00.000Z`, nth++, { startUtc: `${day}T${start}:00.000Z`, movingSec: mov * 60, elapsedSec: el * 60 }]);
const gym = (db, id, start, ticks) => db.query(`insert into public.workouts (id, user_id, date, type, intensity, duration_min, completed, completed_at, source, extra, exercises)
  values ($1, $2, $3, 'gym', 'steady', 45, true, $4, 'custom', $5, $6)`,
[id, uid(1), DAY, at(start), { gymLoggedAt: at(start) }, JSON.stringify([{ name: 'Squat', sets: Array.from({ length: ticks }, (_, i) => ({ done: true, doneAt: new Date(Date.parse(at(start)) + i * 5 * 60e3).toISOString() })) }])]);
const counts = async (db) => (await db.query('select w.id from public.workouts w where user_id = $1 and public.earns(w) order by id', [uid(1)])).rows.map((r) => r.id).join(' ');
const wipe = (db) => db.query('delete from public.workouts');

test('one workout earns once', { skip }, async () => {
  const db = await freshDb();
  // the same ride from two devices, 13 s apart: the longer one counts, whichever came first
  await strava(db, 'a', 'bike', '08:00', 140); await strava(db, 'b', 'bike', '08:01', 144);
  assert.equal(await counts(db), 'b');
  await strava(db, 'c', 'bike', '08:02', 100);
  assert.equal(await counts(db), 'b');
  // the one that counts is deleted: the next best counts again
  await db.query(`delete from public.workouts where id = 'b'`);
  assert.equal(await counts(db), 'a');
  // a phone can't clear the mark
  await db.query(`update public.workouts set dup_of = null where id = 'c'`);
  assert.equal(await counts(db), 'a');

  // back to back (a triathlon), and two runs on one day: all count
  await wipe(db);
  await strava(db, 'swim', 'swim', '08:00', 30); await strava(db, 'tbike', 'bike', '08:31', 60); await strava(db, 'trun', 'run', '09:32', 30); await strava(db, 'zrun', 'run', '18:00', 30);
  assert.equal(await counts(db), 'swim tbike trun zrun');

  // a gym session ticked here and recorded on a watch: the recording counts, also when the log comes second
  await wipe(db);
  await gym(db, 'log', '10:05', 9); assert.equal(await counts(db), 'log');
  await strava(db, 'watch', 'gym', '10:00', 50); assert.equal(await counts(db), 'watch');
  await wipe(db);
  await strava(db, 'watch', 'gym', '10:00', 50); await gym(db, 'log', '10:05', 9);
  assert.equal(await counts(db), 'watch');

  // a watch left running for 10 hours after a 30 min walk doesn't swallow the afternoon's run
  await wipe(db);
  await strava(db, 'walk', 'other', '08:00', 30, 600); await strava(db, 'run', 'run', '15:00', 40);
  assert.equal(await counts(db), 'run walk');

  // before 8 Dec 2026 nothing changes
  await wipe(db);
  await strava(db, 'o1', 'bike', '08:00', 100, 100, '2026-10-28'); await strava(db, 'o2', 'bike', '08:00', 100, 100, '2026-10-28');
  assert.equal(await counts(db), 'o1 o2');
});

test('disconnecting Strava keeps what was decided', { skip }, async () => {
  const db = await freshDb();
  await gym(db, 'log', '10:05', 9); await strava(db, 'watch', 'gym', '10:00', 50); await strava(db, 'copy', 'gym', '10:01', 45);
  const xp = async () => Number((await one(db, 'select sum(public.session_xp(w)) as x from public.workouts w')).x);
  const before = await xp(); assert.equal(await counts(db), 'watch');
  await db.query('select public.strava_forget($1)', [uid(1)]);
  assert.equal(await counts(db), 'watch'); assert.equal(await xp(), before);
  await db.query(`update public.workouts set notes = 'x'`);
  assert.equal(await xp(), before);
});
