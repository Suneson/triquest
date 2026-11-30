// The stadium race on the server (0043_stadium.sql): your club's race workouts, with only what the race needs,
// and one cheer per member per race. Runs every migration in PGlite (skips when it isn't installed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { raceAt, raceEntries, EPOCH, WARM_MS, RACE_MS } from '../js/core/stadium.js';

let PGlite = null;
try { ({ PGlite } = await import('@electric-sql/pglite')); } catch { /* not installed */ }
const skip = !PGlite && 'PGlite not installed';
const uid = (n) => `00000000-0000-0000-0000-0000000001${String(n).padStart(2, '0')}`;

async function freshDb(users) {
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
  for (let i = 1; i <= users; i++) {
    await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [uid(i), `u${i}@test`, { display_name: `Athlete ${i}` }]);
    await db.query(`update public.profiles set username = $2, display_name = $3 where id = $1`, [uid(i), `athlete${i}`, `Athlete ${i}`]);
  }
  return db;
}
const as = (db, n) => db.query(`select set_config('test.uid', $1, false)`, [uid(n)]);
const code = (p) => p.then(() => 'ok', (e) => String(e.message).replace(/^.*stadium:/, ''));

test('the race board: the club, its members, their race workouts (only what the race needs), the cheers', { skip }, async () => {
  const db = await freshDb(3);
  // the race on now: a club made a day before it started
  const race = raceAt(Date.now());
  await as(db, 1);
  const { rows: [{ create_club: cid }] } = await db.query(`select public.create_club('Los Alisios', 'wave')`);
  await db.query(`update public.club_members set joined_at = $1`, [new Date(race.start - 864e5).toISOString()]);
  const iso = (ms) => new Date(ms).toISOString();
  const put = (id, n, type, km, at, actual = {}) => db.query(`insert into public.workouts (id, user_id, date, type, duration_min, distance_km, completed, completed_at, strava_activity_id, source, actual, title)
    values ($1, $2, $3, $4, 60, $5, true, $6, $8, 'strava', $7, 'Morning run near my house')`,
  [id, uid(n), iso(at).slice(0, 10), type, km, iso(at), { distanceKm: km, movingSec: 3600, startUtc: iso(at), ...actual }, id.charCodeAt(0)]);
  const inRace = Math.min(Date.now() - 60e3, race.start + 3600e3);
  await put('a', 1, 'run', 10, inRace);
  await put('b', 1, 'gym', 0, inRace);                     // not a race sport
  await put('c', 1, 'run', 8, race.start - 3600e3);         // before the race
  await put('d', 2, 'run', 12, inRace);                     // not in the club
  await put('e', 1, 'run', 5, inRace, { trainer: true });   // sent, then refused by the app's anti-cheat
  const board = (await db.query('select public.stadium_board($1, $2) as b', [iso(race.start), iso(race.end)])).rows[0].b;
  assert.equal(board.club.name, 'Los Alisios');
  assert.deepEqual(board.workouts.map((w) => w.distance_km).sort(), [10, 5].sort());
  assert.equal(board.workouts[0].title, undefined, 'no activity names');
  assert.ok(!('date' in board.workouts[0]), 'no days');
  const entries = raceEntries({ ...race, start: race.start, end: race.end }, board.workouts, board.cheers);
  assert.deepEqual(entries.map((e) => e.raw), [10], 'the trainer ride is refused by the app');
  // a window longer than a race is refused
  assert.equal(await code(db.query('select public.stadium_board($1, $2)', [iso(race.start), iso(race.start + 5 * 864e5)])), 'window');
  // outside a club: nothing
  await as(db, 2);
  assert.equal((await db.query('select public.stadium_board($1, $2) as b', [iso(race.start), iso(race.end)])).rows[0].b, null);
  void cid; void EPOCH; void WARM_MS; void RACE_MS;
});

test('a cheer: once a member, once a race, only while it is on, only in a club', { skip }, async () => {
  const db = await freshDb(2);
  const iso = (ms) => new Date(ms).toISOString();
  const now = Date.now();
  const on = { start: now - 3600e3, end: now - 3600e3 + RACE_MS };
  await as(db, 2);
  assert.equal(await code(db.query('select public.stadium_cheer(5, $1, $2)', [iso(on.start), iso(on.end)])), 'noclub');
  await as(db, 1);
  await db.query(`select public.create_club('Los Alisios', 'wave')`);
  assert.equal(await code(db.query('select public.stadium_cheer(5, $1, $2)', [iso(on.start - RACE_MS), iso(on.end - RACE_MS)])), 'not_on');
  assert.equal(await code(db.query('select public.stadium_cheer(5, $1, $2)', [iso(on.start), iso(on.end)])), 'ok');
  assert.equal(await code(db.query('select public.stadium_cheer(5, $1, $2)', [iso(on.start), iso(on.end)])), 'already');
  const board = (await db.query('select public.stadium_board($1, $2) as b', [iso(on.start), iso(on.end)])).rows[0].b;
  assert.equal(board.cheers.length, 1);
});
