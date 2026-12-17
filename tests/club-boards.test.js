// Clubs' boards by who, challenges and Elo league points (0093_club_boards_challenges_elo.sql, js/core/club-rank.js
// clubElo). Runs every migration in PGlite.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { clubElo } from '../js/core/club-rank.js';
import { BLUFF } from '../js/core/bluff.js';

test('Elo: level clubs +30 / 0 / -30; beating a weaker club gives little, a stronger one a lot', () => {
  assert.deepEqual([clubElo(100, 100, 1), clubElo(100, 100, 0.5), clubElo(100, 100, 0)], [30, 0, -30]);
  assert.ok(clubElo(500, 100, 1) < 10 && clubElo(500, 100, 1) >= BLUFF.league.min);
  assert.ok(clubElo(100, 500, 1) > 50);
  assert.ok(clubElo(500, 100, 0) < -50 && clubElo(100, 500, 0) > -10);
  assert.equal(clubElo(2000, 0, 1), BLUFF.league.min);   // a win always counts a little
});

let PGlite = null;
try { ({ PGlite } = await import('@electric-sql/pglite')); } catch { /* not installed */ }
const skip = !PGlite && 'PGlite not installed';
const id = (n) => `00000000-0000-0000-0000-0000000000${String(n).padStart(2, '0')}`;

test('club boards by who, challenges, Elo points (0093)', { skip }, async () => {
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
  assert.deepEqual((await db.query(`select public.bluff_rules() -> 'league' as l`)).rows[0].l, BLUFF.league);
  const as = (u) => db.query(`select set_config('test.uid', $1, false)`, [u || '']);
  const one = async (sql, ...p) => (await db.query(`select ${sql} as j`, p)).rows[0].j;
  const at = (iso) => db.exec(`create or replace function public.bluff_now() returns timestamptz language sql stable as $$ select '${iso}'::timestamptz $$;`);

  // four clubs, a leader and a member each; Alpha and Beta play for Spain, Gamma for Sweden, Delta for nobody
  const C = {};
  for (const [i, name, land] of [[1, 'Alpha', 'ES'], [2, 'Beta', 'ES'], [3, 'Gamma', 'SE'], [4, 'Delta', null]]) {
    C[name] = (await db.query(`insert into public.clubs (name, crest, race_sport, race_size) values ($1, 'wave', 'run', 3) returning id`, [name])).rows[0].id;
    for (const [k, role] of [[i * 10, 'owner'], [i * 10 + 1, 'member']]) {
      await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id(k), `${k}@t`]);
      await db.query(`insert into public.club_members (club_id, user_id, role) values ($1, $2, $3)`, [C[name], id(k), role]);
      if (land) await db.query(`insert into public.profile_lobby (user_id, country) values ($1, $2)`, [id(k), land]);
    }
  }
  await db.query(`insert into public.club_league (club_id, points) values ($1, 300), ($2, 100), ($3, 200)`, [C.Alpha, C.Beta, C.Gamma]);
  await db.query('select public.board_refresh_due(true)');
  const names = (b) => b.rows.map((r) => r.name);

  await as(id(10));   // Alpha's owner, in Spain
  assert.deepEqual(names(await one(`public.club_ranking(0, 30, 'global')`)), ['Alpha', 'Gamma', 'Beta', 'Delta']);
  assert.deepEqual(names(await one(`public.club_ranking(0, 30, 'country')`)), ['Alpha', 'Beta']);
  assert.equal((await one(`public.club_ranking(0, 30, 'country')`)).rows[0].country, 'ES');
  assert.deepEqual(names(await one(`public.club_ranking(0, 30, 'friends')`)), ['Alpha']);   // just your own, till you save some
  await one(`public.save_club($1, true)`, C.Gamma);
  assert.deepEqual(names(await one(`public.club_ranking(0, 30, 'friends')`)), ['Alpha', 'Gamma']);
  await as(id(40));   // Delta's owner plays for no country
  assert.deepEqual(await one(`public.club_ranking(0, 30, 'country')`), { need: 'country' });

  // challenges: Wednesday of race week 2027-01-08 (a Friday); members can't, leaders can
  await at('2027-01-06T12:00:00Z');
  await as(id(11)); await assert.rejects(db.query(`select public.club_challenge(${C.Beta})`), /not_leader/);
  await as(id(10));
  const sent = await one(`public.club_challenge($1)`, C.Beta);
  assert.equal(sent.week, '2027-01-08');
  await assert.rejects(db.query(`select public.club_challenge(${C.Alpha})`), /bad_club/);
  await as(id(20)); await assert.rejects(db.query(`select public.club_challenge(${C.Alpha})`), /challenge_taken/);   // one between two clubs a week
  await as(id(30)); await one(`public.club_challenge($1)`, C.Beta);   // Gamma asks Beta too
  await as(id(20));
  const mine = await one('public.my_club_challenges()');
  assert.deepEqual(mine.map((x) => [x.club.name, x.mine, x.status]).sort(), [['Alpha', false, 'sent'], ['Gamma', false, 'sent']]);
  await db.query(`update public.clubs set race_sport = 'bike', race_size = 6 where id = $1`, [C.Beta]);
  await one(`public.club_challenge_answer($1, true)`, sent.id);
  assert.deepEqual((await db.query(`select race_sport, race_size from public.clubs where id = $1`, [C.Beta])).rows[0], { race_sport: 'run', race_size: 3 });
  assert.deepEqual((await one('public.my_club_challenges()')).map((x) => [x.club.name, x.status]), [['Alpha', 'accepted']]);   // Gamma's fell away
  await as(id(30)); await assert.rejects(db.query(`select public.club_challenge(${C.Beta})`), /challenge_taken/);

  // pairing: Alpha and Beta race each other though 200 points and any rating band apart; Gamma isn't given either
  const ranks = await one('public.club_ranking(0, 30, \'global\')');
  assert.ok(ranks.rows.length === 4);
  assert.equal(await one(`public.club_challenged('2027-01-08', $1, $2)`, C.Beta, C.Alpha), true);
  assert.equal(await one(`public.club_in_challenge('2027-01-08', $1)`, C.Gamma), false);

  // Elo: Alpha (300) beats Beta (100): little; Beta beating Alpha would give a lot
  const race = async (winner) => {
    const r = (await db.query(`insert into public.bluff_races (week, size, club_a, club_b, v, sport, result) values ('2027-01-08', 3, $1, $2, 3, 'run', jsonb_build_object('winner', $3::text, 'gap', 5)) returning id`, [C.Alpha, C.Beta, winner])).rows[0].id;
    await db.query('select public.bluff_league($1)', [r]);
    return Object.fromEntries((await db.query('select club_id, points from public.club_league where club_id in ($1, $2)', [C.Alpha, C.Beta])).rows.map((x) => [x.club_id, x.points]));
  };
  let p = await race('a');
  assert.deepEqual([p[C.Alpha], p[C.Beta]], [300 + clubElo(300, 100, 1), 100 + clubElo(100, 300, 0)]);
  assert.ok(p[C.Alpha] - 300 < 15);
  const before = p; p = await race('b');
  assert.equal(p[C.Beta] - before[C.Beta], clubElo(before[C.Beta], before[C.Alpha], 1));
  assert.ok(p[C.Beta] - before[C.Beta] > 40);
});
