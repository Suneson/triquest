// Profiles as a lobby, the leaderboards and reports (0084_profiles_and_boards.sql, js/core/backdrops.js): the rules
// match, things are bought or unlocked, a card holds no training, the boards page and pin you, a block stops messages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BACKDROPS, PLATFORMS, BANNERS, LOBBY_SLOTS, DEFAULT_LOBBY, lobbyRules, lobbyOwned, lobbyItem, cleanLobby, gearIdOf } from '../js/core/backdrops.js';
import { COUNTRIES, countryList, countryName } from '../js/core/countries.js';
import { CLUB_RANKS, rankLabel, duelRankOf } from '../js/core/club-rank.js';
import { setLang } from '../js/core/i18n.js';

let PGlite = null;
try { ({ PGlite } = await import('@electric-sql/pglite')); } catch { /* not installed */ }
const skip = !PGlite && 'PGlite not installed';
const id = (n) => `00000000-0000-0000-0000-0000000000${String(n).padStart(2, '0')}`;
const [ANA, BEA, CAI, DAN] = [1, 2, 3, 4].map(id);

test('the lobby: every item has a name in both languages, and the ways to get it', () => {
  assert.deepEqual(BACKDROPS.map((b) => b.id).sort(), ['boss-lair', 'challenger-peak', 'club-hall', 'lockers', 'moske-hall', 'mountain-pass', 'pool-blue', 'rain-city', 'snow-village', 'titan-arena', 'track-dawn', 'velodrome']);
  for (const lang of ['en', 'es']) {
    setLang(lang);
    for (const x of [...BACKDROPS, ...PLATFORMS, ...BANNERS]) assert.ok(x.name && !/^(prof|rankName)\./.test(x.name), `${lang} ${x.slot} ${x.id}`);
  }
  setLang('en');
  for (const x of [...PLATFORMS, ...BANNERS.filter((b) => b.art)]) assert.ok(existsSync(fileURLToPath(new URL(`../${x.art}`, import.meta.url))), x.art);
  assert.equal(CLUB_RANKS[lobbyItem('backdrop', 'titan-arena').rank].name, 'Titan');
  assert.equal(CLUB_RANKS[lobbyItem('backdrop', 'moske-hall').rank].name, 'Pro');
  const pool = lobbyItem('backdrop', 'pool-blue');
  assert.equal(lobbyOwned(pool, {}), false); assert.equal(lobbyOwned(pool, { owned: [gearIdOf(pool)] }), true);
  assert.equal(lobbyOwned(lobbyItem('backdrop', 'titan-arena'), { rank: 6 }), false); assert.equal(lobbyOwned(lobbyItem('backdrop', 'titan-arena'), { rank: 7 }), true);
  assert.equal(lobbyOwned(lobbyItem('backdrop', 'boss-lair'), { boss: true }), true);
  assert.deepEqual(cleanLobby({ backdrop: 'nope', banner: 'sky' }), { ...DEFAULT_LOBBY, banner: 'sky' });
});

test('rank names follow the language', () => {
  setLang('es');
  assert.deepEqual(CLUB_RANKS.map((r) => r.name), ['Bronce', 'Plata', 'Oro', 'Zafiro', 'Rubí', 'Esmeralda', 'Élite', 'Titán', 'Pro']);
  assert.equal(rankLabel(duelRankOf(0)), 'Bronce III');
  setLang('en');
  assert.equal(rankLabel(duelRankOf(0)), 'Bronze III');
});

test('countries: named in the language, found without accents', () => {
  assert.equal(new Set(COUNTRIES).size, COUNTRIES.length); assert.ok(COUNTRIES.length > 230);
  assert.equal(countryName('ES', 'es'), 'España'); assert.equal(countryName('zz'), '');
  assert.deepEqual(countryList('espana', 'es').map((c) => c.code), ['ES']);
  assert.ok(countryList('', 'en').length === COUNTRIES.length);
});

test('the server: lobby, cards, boards, reports and blocks', { skip }, async () => {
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
  const files = readdirSync(dir).filter((x) => x.endsWith('.sql')).sort();
  for (const f of files) await db.exec(readFileSync(dir + f, 'utf8'));
  await db.exec(readFileSync(`${dir}0084_profiles_and_boards.sql`, 'utf8'));   // run twice: nothing breaks
  await db.exec(readFileSync(`${dir}0095_nine_ranks.sql`, 'utf8'));   // and the nine ranks on top again
  for (const [u, n] of [[ANA, 'ana'], [BEA, 'bea'], [CAI, 'cai'], [DAN, 'dan']]) await db.query(`insert into auth.users (id, email) values ($1, $2)`, [u, `${n}@test`]);
  const as = (u) => db.query(`select set_config('test.uid', $1, false)`, [u || '']);
  const one = async (sql, ...p) => (await db.query(`select ${sql} as j`, p)).rows[0].j;
  const fails = (sql, re) => assert.rejects(db.query(`select ${sql}`), re);
  assert.deepEqual(await one('public.lobby_rules()'), lobbyRules());

  // ---- the lobby ----
  await as(ANA);
  assert.deepEqual(await one('public.my_lobby()'), { ...DEFAULT_LOBBY, country: null, rank: 0, boss: false });
  assert.equal((await one(`public.set_lobby('backdrop', 'track-dawn')`)).backdrop, 'track-dawn');
  await fails(`public.set_lobby('backdrop', 'pool-blue')`, /lobby_locked/);
  await fails(`public.set_lobby('backdrop', 'titan-arena')`, /lobby_locked/);
  await fails(`public.set_lobby('backdrop', 'boss-lair')`, /lobby_locked/);
  await fails(`public.set_lobby('hat', 'x')`, /unknown_item/);
  await fails(`public.buy_lobby_item('backdrop', 'pool-blue')`, /insufficient/);
  await fails(`public.buy_lobby_item('backdrop', 'titan-arena')`, /unknown_item/);
  await db.query(`insert into public.coin_gifts (user_id, reason, coins) values ($1, 'test', 1000)`, [ANA]);
  const before = Number((await one('public.wallet_for($1)', ANA)).coins);
  assert.equal(Number((await one(`public.buy_lobby_item('backdrop', 'pool-blue')`)).coins), before - 800);
  await fails(`public.buy_lobby_item('backdrop', 'pool-blue')`, /owned/);
  assert.equal((await one(`public.set_lobby('backdrop', 'pool-blue')`)).backdrop, 'pool-blue');
  // a rank reached unlocks, and stays unlocked if you drop (its chest was claimed)
  const best = (n) => db.exec(`create or replace function public.rank_best(p_user uuid) returns int language sql stable as $$ select ${n} $$;`);
  await best(3000);
  assert.equal((await one(`public.set_lobby('backdrop', 'titan-arena')`)).rank, 8);
  await best(170); await one('public.rank_road_claim(3)'); await best(0);
  assert.equal((await one('public.my_lobby()')).rank, 1);
  assert.equal((await one(`public.set_lobby('platform', 'rank-02')`)).platform, 'rank-02');
  // country and look
  assert.equal(await one(`public.set_country('es')`), 'ES');
  await fails(`public.set_country('Spain')`, /bad_country/);
  await one(`public.save_look('{"outfit":"tracksuit"}')`);
  await fails(`public.save_look('[1]')`, /bad_look/);
  await fails(`public.save_look(jsonb_build_object('a', repeat('x', 1000)))`, /bad_look/);

  // ---- someone else's card: their lobby and game numbers, nothing they trained ----
  await db.query(`insert into public.user_feats (user_id, feat_id, season, value, whole, logged, achieved_on) values ($1, 'run-5k-20', '2026-Q4', 1190, false, false, '2026-12-01')`, [ANA]);
  await as(BEA);
  const card = await one('public.player_card($1)', ANA);
  assert.equal(card.lobby.platform, 'rank-02'); assert.equal(card.country, 'ES'); assert.deepEqual(card.look, { outfit: 'tracksuit' });
  assert.equal(card.medals, 1); assert.deepEqual(Object.keys(card.ladders).sort(), ['bike', 'run', 'swim', 'tri']);
  assert.ok(!/run-5k|1190|2026-12|km|minutes|email|@test/.test(JSON.stringify(card)), 'no medal names, values, dates or emails');
  await fails(`public.player_card('${id(99)}')`, /no_player/);

  // ---- the boards ----
  const xp = (u, n, day) => db.query(`insert into public.quest_completions (user_id, quest_id, day, xp) values ($1, $2, $3, $4)`, [u, `q${n}`, day, n]);
  const now = await one(`(now() at time zone 'utc')::date::text`);
  await xp(ANA, 300, now); await xp(BEA, 500, '2026-01-05'); await xp(CAI, 100, now);
  await db.query('select public.board_refresh_due(true)');
  const board = (who, what = 'level', span = 'all', off = 0, lim = 30) => one(`public.player_board($1, $2, $3, $4, $5)`, who, what, span, off, lim);
  let b = await board('global');
  assert.deepEqual(b.rows.map((r) => [r.place, r.user_id, r.score]), [[1, BEA, 500], [2, ANA, 300], [3, CAI, 100]]);
  assert.equal(b.me.place, 1); assert.equal(b.total, 3);
  b = await board('global', 'level', 'week');
  assert.deepEqual(b.rows.map((r) => r.user_id), [ANA, CAI]); assert.equal(b.me, null); assert.equal(b.rows[0].total, 300);
  // a page that doesn't hold you still brings your row
  await as(CAI); b = await board('global', 'level', 'all', 0, 1);
  assert.equal(b.rows.length, 1); assert.equal(b.me.place, 3);
  b = await board('global', 'level', 'all', 1, 1); assert.equal(b.rows[0].place, 2);
  assert.equal((await board('global', 'level', 'all', 0, 9999)).rows.length, 3);
  // friends, country, club
  assert.deepEqual((await board('friends')).rows.map((r) => r.user_id), [CAI]);
  await db.query(`insert into public.friendships (requester, addressee, status) values ($1, $2, 'accepted')`, [ANA, CAI]);
  assert.deepEqual((await board('friends')).rows.map((r) => r.user_id), [ANA, CAI]);
  assert.deepEqual(await board('country'), { need: 'country' }); assert.deepEqual(await board('club'), { need: 'club' });
  await one(`public.set_country('ES')`);
  assert.deepEqual((await board('country')).rows.map((r) => [r.place, r.user_id]), [[1, ANA], [2, CAI]]);
  await fails(`public.player_board('global', 'km')`, /board:bad/); await fails(`public.player_board('all', 'level')`, /board:bad/);
  // 1v1: only those who raced, by trophies in that sport
  const duel = async (n, sport, win, lose) => {
    const c = id(50 + n);
    await db.query(`insert into public.challenges (id, creator, kind, sport, starts_on, ends_on, visibility, state) values ($1, $2, 'best', $3, '2026-12-01', '2026-12-03', 'ranked', 'settled')`, [c, win, sport]);
    for (const u of [win, lose]) await db.query(`insert into public.challenge_participants (challenge_id, user_id, status) values ($1, $2, 'joined')`, [c, u]);
    await db.query(`insert into public.challenge_results (challenge_id, outcome, pot, fee, prize, burned, rule, rows) values ($1, 'settled', 0, 0, 0, 0, '{}', $2)`,
      [c, JSON.stringify([{ user: win, place: 1, score: 5000 }, { user: lose, place: 2, score: 10 }])]);
  };
  await duel(1, 'run', CAI, ANA); await duel(2, 'run', CAI, BEA); await duel(3, 'bike', BEA, CAI);
  await db.query('select public.board_refresh_due(true)');
  b = await board('global', 'run');
  assert.equal(b.rows[0].user_id, CAI); assert.equal(b.rows[0].duels, 2); assert.equal(b.rows.length, 3);
  assert.ok(!JSON.stringify(b).includes('5000'), 'no training scores');
  assert.equal((await board('global', 'swim')).rows.length, 0);
  // clubs: points first; an empty club isn't listed
  await db.query(`insert into public.clubs (name, crest) values ('Alpha', 'wave'), ('Beta', 'wave'), ('Empty', 'wave')`);
  const cid = async (n) => (await db.query('select id from public.clubs where name = $1', [n])).rows[0].id;
  for (const [c, u] of [['Alpha', ANA], ['Beta', CAI]]) await db.query(`insert into public.club_members (club_id, user_id, role) values ($1, $2, 'owner')`, [await cid(c), u]);
  await db.query(`insert into public.club_league (club_id, points) values ($1, 90)`, [await cid('Beta')]);
  await db.query('select public.board_refresh_due(true)');
  const clubs = await one(`public.club_ranking(0, 30, 'global')`);
  assert.deepEqual(clubs.rows.map((r) => [r.place, r.name, r.points, r.mine]), [[1, 'Beta', 90, true], [2, 'Alpha', 0, false]]);
  assert.equal(clubs.me.place, 1); assert.deepEqual((await board('club')).rows.map((r) => r.user_id), [CAI]);
  // five minutes between two counts
  const at = await one(`public.board_refresh_due()::text`); await xp(DAN, 400, now);
  assert.equal(await one(`public.board_refresh_due()::text`), at); assert.equal((await board('global')).rows.length, 3);

  // ---- messages, reports and blocks ----
  const asRole = async (u, sql) => { await as(u); await db.exec('set role authenticated'); try { return await db.query(sql); } finally { await db.exec('reset role'); } };
  const msg = (from, to) => asRole(from, `insert into public.messages (sender, recipient, body) values ('${from}', '${to}', 'hi') returning id`);
  await db.exec('grant insert, select on public.messages to authenticated');
  const mid = (await msg(ANA, CAI)).rows[0].id;
  await as(CAI);
  await one(`public.report_player($1, 'messages', ' rude ', $2)`, ANA, mid); await one(`public.report_player($1, 'messages', 'again', $2)`, ANA, mid);
  const rep = (await db.query('select * from public.player_reports')).rows;
  assert.equal(rep.length, 1); assert.deepEqual([rep[0].quote, rep[0].note], ['hi', 'rude']);
  await fails(`public.report_player('${BEA}', 'messages', null, ${mid})`, /report:message/); await fails(`public.report_player('${CAI}', 'name')`, /report:who/); await fails(`public.report_player('${ANA}', 'km')`, /report:reason/);
  assert.equal((await db.query('select * from public.owner_player_reports()')).rows.length, 0);
  await db.query('insert into public.app_admins (user_id) values ($1)', [DAN]); await as(DAN);
  const open = (await db.query('select * from public.owner_player_reports()')).rows; assert.equal(open.length, 1);
  await one('public.resolve_player_report($1)', open[0].report_id); assert.equal((await db.query('select * from public.owner_player_reports()')).rows.length, 0);
  await as(CAI); await one('public.block_user($1)', ANA);
  await assert.rejects(msg(ANA, CAI), /row-level security/); await assert.rejects(msg(CAI, ANA), /row-level security/);
  await as(ANA); assert.equal((await one('public.player_card($1)', CAI)).blocked, false); await fails(`public.request_friend('${CAI}')`, /no such athlete/);
  await as(CAI); assert.equal((await one('public.player_card($1)', ANA)).blocked, true);
  await one('public.unblock_user($1)', ANA); assert.ok((await msg(CAI, ANA)).rows[0].id);
  // nothing open to someone signed out, and no table open to anyone
  for (const s of ['select * from public.profile_lobby', 'select * from public.board_scores', 'select * from public.player_reports', `select public.lobby_owns('${ANA}', 'backdrop', 'pool-blue')`]) await assert.rejects(asRole(ANA, s), /permission denied/);
  assert.ok(LOBBY_SLOTS.banner.length);
});
