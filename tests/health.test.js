// health.test.js: Apple Health / Health Connect recordings: which ones are sent, and what the server does with them (0085).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { healthRow, healthRows, healthType, HEALTH } from '../js/core/health.js';
import { earnsXp, proofOf, xpForWorkout } from '../js/core/xp-rules.js';
let PGlite = null;
try { ({ PGlite } = await import('@electric-sql/pglite')); } catch { /* not installed */ }

const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
const rec = (o = {}) => ({ platformId: 'A1B2C3D4-1', workoutType: 'running', startDate: ago(5), endDate: ago(4), duration: 3600, totalDistance: 10000, ...o });

test('a recording is sent; typed in, Strava copies, old and impossible ones are not', () => {
  const r = healthRow(rec());
  assert.equal(r.type, 'run'); assert.equal(r.m, 10000); assert.equal(r.sec, 3600);
  assert.equal(healthRow(rec({ metadata: { HKWasUserEntered: '1' } })), null);
  assert.equal(healthRow(rec({ sourceId: 'com.strava.stravaride' })), null);
  assert.equal(healthRow(rec({ startDate: ago(24 * 9), endDate: ago(24 * 9 - 1) })), null);
  assert.equal(healthRow(rec({ totalDistance: 30000 })), null, '30 km/h on foot');
  assert.equal(healthRow(rec({ duration: 60, endDate: ago(4.98) })), null);
  assert.equal(healthRows([rec(), rec()], ['A1B2C3D4-1']).length, 0, 'sent before');
  assert.equal(healthType('swimmingOpenWater'), 'swim'); assert.equal(healthType('traditionalStrengthTraining'), 'gym'); assert.equal(healthType('golf'), 'other');
});

test('a health recording counts as much as a Strava one', () => {
  const w = { date: '2026-12-16', type: 'run', intensity: 'steady', completed: true, durationMin: 60, metrics: { distanceKm: 10 }, healthId: 'x' };
  assert.equal(proofOf(w), 'health'); assert.ok(earnsXp(w));
  assert.equal(xpForWorkout(w), xpForWorkout({ ...w, healthId: undefined, strava_activity_id: 5 }));
});

test('the server: imports once, ticks off the plan, earns, and the phone cannot forge or change it', { skip: !PGlite && 'PGlite not installed' }, async () => {
  const A = '00000000-0000-0000-0000-0000000000a1';
  const db = new PGlite();
  await db.exec(`create role authenticated; create role anon; create role service_role; create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb, created_at timestamptz default now());
    create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create or replace function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
    grant usage on schema auth to authenticated; create publication supabase_realtime;`);
  const dir = fileURLToPath(new URL('../supabase/migrations/', import.meta.url));
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(dir + f, 'utf8'));
  await db.query(`insert into auth.users (id, email) values ($1, 'a@test')`, [A]);
  await db.exec(`grant usage on schema public to authenticated; grant select, insert, update, delete on public.workouts to authenticated; set test.uid = '${A}'`);
  const one = async (sql, p = []) => (await db.query(sql, p)).rows[0];
  assert.deepEqual((await one('select public.health_rules() r')).r.maxKmh, HEALTH.maxKmh);
  const run = healthRow(rec()); const ride = healthRow(rec({ platformId: 'ride-00001', workoutType: 'cycling', startDate: ago(30), endDate: ago(28), duration: 7200, totalDistance: 60000 }));
  await db.query(`insert into public.workouts (id, user_id, date, type, duration_min) values ('plan-1', $1, $2, 'run', 50)`, [A, run.date]);
  await db.exec('set role authenticated');
  const send = async (rows) => (await one('select public.health_import($1) r', [JSON.stringify(rows)])).r;
  assert.deepEqual(await send([run, ride, { ...run, id: 'fast-00001', m: 40000 }, { id: 'junk' }]), { link: 1, insert: 1, skip: 2 });
  assert.deepEqual(await send([run, ride]), { link: 0, insert: 0, skip: 2 });
  let w = await one(`select completed, distance_km::float km, health_id, public.earns(w) e, public.proof_of(w) p, public.session_xp(w)::int xp from public.workouts w where id = 'plan-1'`);
  assert.deepEqual([w.completed, w.km, w.e, w.p, w.xp > 0], [true, 10, true, 'health', true]);
  await db.exec(`update public.workouts set distance_km = 99, actual = '{}', health_id = 'other-id' where id = 'plan-1'`);
  w = await one(`select distance_km::float km, health_id from public.workouts where id = 'plan-1'`);
  assert.deepEqual([w.km, w.health_id], [10, run.id]);
  await db.query(`insert into public.workouts (id, user_id, date, type, completed, source, health_id) values ('forged', $1, $2, 'run', true, 'custom', 'made-up-1')`, [A, run.date]);
  assert.equal((await one(`select public.earns(w) e from public.workouts w where id = 'forged'`)).e, false);
  // the same run on Strava too: one of them counts
  await db.exec('reset role');
  await db.query(`insert into public.workouts (id, user_id, date, type, completed, completed_at, duration_min, distance_km, source, strava_activity_id, actual) values ('s1', $1, $2, 'run', true, now(), 60, 10, 'strava', 77, $3)`,
    [A, run.date, JSON.stringify({ startUtc: run.start, movingSec: 3600, elapsedSec: 3600 })]);
  assert.equal((await one(`select count(*)::int n from public.workouts w where type = 'run' and public.earns(w)`)).n, 1);
});
