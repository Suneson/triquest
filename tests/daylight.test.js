// The club room's time of day by its leader's clock (js/core/daylight.js, 0094_club_clock.sql).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { periodOf, hourIn, dayPeriod } from '../js/core/daylight.js';

test('periods: morning 06-10, day 10-18, sunset 18-21, night 21-06', () => {
  const at = (hs) => hs.map(periodOf);
  assert.deepEqual(at([5, 6, 9, 10, 17, 18, 20, 21, 23, 0]), ['night', 'morning', 'morning', 'day', 'day', 'sunset', 'sunset', 'night', 'night', 'night']);
});

test("the hour is the leader's, wherever you are; an unknown zone falls back to your clock", () => {
  const noonUtc = Date.parse('2026-12-17T12:00:00Z');
  assert.equal(hourIn('UTC', noonUtc), 12);
  assert.equal(hourIn('Asia/Tokyo', noonUtc), 21);
  assert.equal(hourIn('America/New_York', noonUtc), 7);
  assert.equal(dayPeriod('Asia/Tokyo', noonUtc), 'night');
  assert.equal(dayPeriod('America/New_York', noonUtc), 'morning');
  assert.equal(hourIn('Not/AZone', noonUtc), new Date(noonUtc).getHours());
  assert.equal(hourIn(null, noonUtc), new Date(noonUtc).getHours());
});

let PGlite = null;
try { ({ PGlite } = await import('@electric-sql/pglite')); } catch { /* not installed */ }
const skip = !PGlite && 'PGlite not installed';
const id = (n) => `00000000-0000-0000-0000-0000000000${String(n).padStart(2, '0')}`;

test('only the owner sets the club time zone; members and visitors read it (0094)', { skip }, async () => {
  const db = new PGlite();
  await db.exec(`
    create role authenticated; create role anon; create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb, created_at timestamptz default now());
    create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create or replace function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
    grant usage on schema auth to authenticated;
    create publication supabase_realtime;`);
  const dir = fileURLToPath(new URL('../supabase/migrations/', import.meta.url));
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(dir + f, 'utf8'));
  const as = (u) => db.query(`select set_config('test.uid', $1, false)`, [u || '']);
  const one = async (sql, ...p) => (await db.query(`select ${sql} as j`, p)).rows[0].j;
  const cid = (await db.query(`insert into public.clubs (name, crest) values ('Alpha', 'wave') returning id`)).rows[0].id;
  for (const [k, role] of [[10, 'owner'], [11, 'member'], [12, null]]) {
    await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id(k), `${k}@t`]);
    if (role) await db.query(`insert into public.club_members (club_id, user_id, role) values ($1, $2, $3)`, [cid, id(k), role]);
  }
  await as(id(11));
  assert.equal(await one('public.club_tz()'), null);
  await assert.rejects(one(`public.club_set_tz('Europe/Madrid')`), /club:not_owner/);
  await as(id(10));
  assert.equal(await one(`public.club_set_tz('Atlantic/Canary')`), 'Atlantic/Canary');
  await assert.rejects(one(`public.club_set_tz('Not a zone; drop table')`), /club:bad_tz/);
  await assert.rejects(one(`public.club_set_tz('Mars/Olympus')`), /club:bad_tz/);
  await as(id(11));
  assert.equal(await one('public.club_tz()'), 'Atlantic/Canary');
  await as(id(12));   // a visitor reads it by the club's id
  assert.equal(await one('public.club_tz($1)', cid), 'Atlantic/Canary');
});
