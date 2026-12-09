// The trophy showcase and the boss board's prizes (js/core/showcase.js, 0074_showcase.sql): slots and footprints by
// level, trophies won by beating the bosses, the top 3 clubs' banners and frames. Runs every migration in PGlite.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BOSS_TROPHIES, showcaseSize, slotsOf, slotSpots, shownOn, toggleTrophy, trophyArt } from '../js/core/showcase.js';
import { maxLevel, levelArt } from '../js/core/item-levels.js';
import { TARGETS, ITEM_UNLOCKS } from '../js/core/jobs.js';
import { essentialById } from '../js/core/base-shop.js';
import { placeableById, fitShowcase } from '../js/core/placement.js';

const root = fileURLToPath(new URL('../', import.meta.url));

test('the showcase: a slot and two tiles more a level', () => {
  assert.equal(maxLevel('showcase'), 3);
  assert.deepEqual([1, 2, 3].map(slotsOf), [1, 2, 3]);
  assert.deepEqual([1, 2, 3].map(showcaseSize), [[2, 2], [4, 2], [2, 6]]);
  fitShowcase(3); assert.deepEqual([placeableById('showcase').w, placeableById('showcase').h], [2, 6]);
  fitShowcase(1); assert.deepEqual([placeableById('showcase').w, placeableById('showcase').h], [2, 2]);
  assert.equal(ITEM_UNLOCKS.showcase, 1); assert.equal(TARGETS.showcase.levels.length, 4);
  assert.deepEqual([essentialById('showcase').level, essentialById('showcase').cost], [1, 600]);
  for (const n of [1, 2, 3]) for (const f of ['a', 'b']) assert.ok(existsSync(root + levelArt('showcase', n, f)), levelArt('showcase', n, f));
  for (const id of BOSS_TROPHIES) assert.ok(existsSync(root + trophyArt(id)), id);
  for (const n of [1, 2, 3]) for (const k of ['banner', 'frame']) assert.ok(existsSync(`${root}icons/UI/profile/${k}-top${n}.webp`));
  // facing b, the slots are mirrored; back to front either way
  assert.equal(slotSpots(1, 'b')[0].x, 1 - slotSpots(1, 'a')[0].x);
  assert.deepEqual(slotSpots(3).map((s) => s.y), slotSpots(3).map((s) => s.y).slice().sort((a, b) => a - b));
  assert.deepEqual(shownOn(['pogaro', 'gone', 'blomvelt', 'ledrick'], BOSS_TROPHIES, 2), ['pogaro', 'blomvelt']);
  assert.deepEqual(toggleTrophy(['pogaro'], 'ledrick', 1), { list: ['pogaro'], full: true });
  assert.deepEqual(toggleTrophy(['pogaro'], 'pogaro', 1), { list: [], full: false });
});

let PGlite = null;
try { ({ PGlite } = await import('@electric-sql/pglite')); } catch { /* not installed */ }
const skip = !PGlite && 'PGlite not installed';
const id = (x) => `00000000-0000-0000-0000-0000000000${x}`;
const fails = (p, code) => assert.rejects(p, (e) => (e.message || '').includes(code), code);

test('boss trophies and the boss board\'s banners', { skip }, async () => {
  const db = new PGlite();
  await db.exec(`
    create role authenticated; create role anon; create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb, created_at timestamptz default now());
    create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create or replace function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
    grant usage on schema auth to authenticated;
    create publication supabase_realtime;`);
  const dir = `${root}supabase/migrations/`;
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(dir + f, 'utf8'));
  const clubs = {};
  for (const [name, h] of [['Mako', 'a'], ['Lynx', 'b'], ['Orca', 'c'], ['Pike', 'd']]) {
    clubs[name] = (await db.query(`insert into public.clubs (name, crest) values ($1, 'wave') returning id`, [name])).rows[0].id;
    for (const i of [0, 1]) {
      await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id(`${h}${i}`), `${h}${i}@t`]);
      await db.query(`insert into public.club_members (club_id, user_id, role) values ($1, $2, $3)`, [clubs[name], id(`${h}${i}`), i ? 'member' : 'owner']);
    }
  }
  const act = async (u, sql) => { await db.query(`select set_config('test.uid', $1, false)`, [u]); return (await db.query(`select ${sql} as j`)).rows[0].j; };
  const at = (iso) => db.exec(`create or replace function public.bluff_now() returns timestamptz language sql stable as $$ select '${iso}'::timestamptz $$;`);
  // December: Mako, Lynx and Orca beat the bosses (Mako by most), Pike loses to them
  const race = async (club, h, winner, gap) => {
    const r = (await db.query(`insert into public.bluff_races (week, size, club_a, club_b, bots, result, league_done) values ('2026-12-11', 2, $1, null,
      '[{"key":"bot:blomvelt"},{"key":"bot:pogaro"}]', jsonb_build_object('winner', $2::text, 'gap', $3::numeric), true) returning id`, [club, winner, gap])).rows[0].id;
    await db.query(`insert into public.bluff_calls (week, user_id, club_id, call, floor, race_id, side, spot) values ('2026-12-11', $1, $2, 10, 9, $3, 'a', 'in')`, [id(`${h}0`), club, r]);
  };
  await race(clubs.Mako, 'a', 'a', 30); await race(clubs.Lynx, 'b', 'a', 20); await race(clubs.Orca, 'c', 'a', 10); await race(clubs.Pike, 'd', 'b', 5);
  assert.deepEqual(await act(id('a0'), 'public.boss_trophies()'), ['blomvelt', 'pogaro']);
  assert.deepEqual(await act(id('a1'), 'public.boss_trophies()'), []);   // didn't race
  assert.deepEqual(await act(id('d0'), 'public.boss_trophies()'), []);   // lost

  // still December: nothing handed out
  await at('2026-12-20T10:00:00Z');
  assert.deepEqual((await act(id('a0'), 'public.my_flair()')).won, []);
  // January: the top 3's members get their place, everyone in the club
  await at('2027-01-02T10:00:00Z');
  assert.deepEqual((await act(id('a1'), 'public.my_flair()')).won.map((w) => w.place), [1]);
  assert.deepEqual((await act(id('b0'), 'public.my_flair()')).won.map((w) => w.place), [2]);
  assert.deepEqual((await act(id('c1'), 'public.my_flair()')).won.map((w) => w.place), [3]);
  assert.deepEqual((await act(id('d0'), 'public.my_flair()')).won, []);
  assert.equal(Number((await db.query('select count(*) n from public.user_flair')).rows[0].n), 6);
  await act(id('a1'), 'public.my_flair()');   // asked again: handed out once
  assert.equal(Number((await db.query('select count(*) n from public.user_flair')).rows[0].n), 6);
  // you show what you've won, and others see it
  await fails(act(id('b0'), 'public.set_flair(1, null)'), 'flair:not_won');
  assert.deepEqual(await act(id('b0'), 'public.set_flair(2, 2)').then((f) => [f.banner, f.frame]), [2, 2]);
  assert.deepEqual(await act(id('d0'), `public.profile_flair('${id('b0')}')`), { banner: 2, frame: 2 });
  assert.equal(await act(id('d0'), `public.profile_flair('${id('a0')}')`), null);
});
