-- 0084_profiles_and_boards.sql: the profile as a lobby, the leaderboards, and reporting a player.
--   1. profile_lobby: the backdrop, platform and banner you picked (js/core/backdrops.js holds the same rules), the
--      character you wear and the country you chose. Others get it with player_card(): game numbers only (levels, XP,
--      1v1 trophies, club, wins, bosses, how many medals). Never a km, a time, a date or a medal's name (a medal's
--      name tells what someone trained). docs/STRAVA-AUDIT.md.
--   2. player_board() and club_ranking(): friends, club, country or everyone, by level (this week, this season or all
--      time) or by 1v1 trophies in a sport; in pages of 50 at most, your own place always with them. They read a table
--      of scores worked out again at most every five minutes, so opening a board never adds everyone up.
--   3. report_player(), and a block that also stops direct messages and friend requests, both ways.
-- Nothing here deletes anything.

-- ---- 1. the lobby ----------------------------------------------------------------------------------------------

create table if not exists public.profile_lobby (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  backdrop   text not null default 'club-hall',
  platform   text not null default 'rank-01',
  banner     text not null default 'rank-01',
  look       jsonb check (look is null or (jsonb_typeof(look) = 'object' and length(look::text) < 900)),
  country    text check (country is null or country ~ '^[A-Z]{2}$'),
  updated_at timestamptz not null default now()
);
create index if not exists profile_lobby_country on public.profile_lobby (country) where country is not null;
alter table public.profile_lobby enable row level security;
revoke all on public.profile_lobby from anon, authenticated;   -- read and written through the functions below

create or replace function public.lobby_rules() returns jsonb language sql immutable set search_path = public as $$
  select '{"backdrop":{"club-hall":{"by":"free"},"track-dawn":{"by":"free"},"lockers":{"by":"coins","coins":600},"pool-blue":{"by":"coins","coins":800},"velodrome":{"by":"coins","coins":1000},"rain-city":{"by":"coins","coins":1200},"mountain-pass":{"by":"coins","coins":1500},"snow-village":{"by":"coins","coins":2000},"boss-lair":{"by":"boss"},"titan-arena":{"by":"rank","rank":7},"moske-hall":{"by":"rank","rank":8},"challenger-peak":{"by":"rank","rank":9}},"platform":{"rank-01":{"by":"free"},"rank-02":{"by":"rank","rank":1},"rank-03":{"by":"rank","rank":2},"rank-04":{"by":"rank","rank":3},"rank-05":{"by":"rank","rank":4},"rank-06":{"by":"rank","rank":5},"rank-07":{"by":"rank","rank":6},"rank-08":{"by":"rank","rank":7},"rank-09":{"by":"rank","rank":8},"rank-10":{"by":"rank","rank":9}},"banner":{"rank-01":{"by":"free"},"rank-02":{"by":"rank","rank":1},"rank-03":{"by":"rank","rank":2},"rank-04":{"by":"rank","rank":3},"rank-05":{"by":"rank","rank":4},"rank-06":{"by":"rank","rank":5},"rank-07":{"by":"rank","rank":6},"rank-08":{"by":"rank","rank":7},"rank-09":{"by":"rank","rank":8},"rank-10":{"by":"rank","rank":9},"sky":{"by":"coins","coins":400},"pine":{"by":"coins","coins":400},"coral":{"by":"coins","coins":400},"plum":{"by":"coins","coins":400}}}'::jsonb;
$$;

insert into public.gear_catalog (id, kind, sport, slot, tier, cost, boost_bp, currency)
select s.key || '-' || i.key, 'prop', null::text, 'lobby', null::int, (i.value ->> 'coins')::int, 0, 'coins'
from jsonb_each(public.lobby_rules()) s, jsonb_each(s.value) i where i.value ->> 'by' = 'coins'
on conflict (id) do update set kind = excluded.kind, slot = excluded.slot, cost = excluded.cost, currency = excluded.currency;

/** The bosses a player has beaten in club races (boss_trophies() for anyone). */
create or replace function public.bosses_beaten(p_user uuid) returns text[] language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct substr(b ->> 'key', 5) order by substr(b ->> 'key', 5)), '{}'::text[])
  from public.bluff_calls c join public.bluff_races r on r.id = c.race_id cross join jsonb_array_elements(r.bots) b
  where c.user_id = p_user and c.side = 'a' and c.spot = 'in' and r.club_b is null and r.result ->> 'winner' = 'a'
    and b ->> 'key' like 'bot:%';
$$;

/** The highest rank (0..9) a player is at or has claimed a chest at: what a rank unlocks stays unlocked. */
create or replace function public.lobby_rank(p_user uuid) returns int language sql stable security definer set search_path = public as $$
  select public.rank_road_rank(greatest(public.rank_best(p_user), coalesce((
    select max((public.rank_road_rules() -> 'steps' -> (c.step - 1) ->> 0)::int) from public.rank_road_claims c where c.user_id = p_user), 0)));
$$;

create or replace function public.lobby_owns(p_user uuid, p_slot text, p_id text) returns boolean language plpgsql stable security definer set search_path = public as $$
declare r jsonb := public.lobby_rules() -> p_slot -> p_id;
begin
  return case r ->> 'by'
    when 'free' then true
    when 'coins' then exists (select 1 from public.user_gear g where g.user_id = p_user and g.item_id = p_slot || '-' || p_id)
    when 'rank' then public.lobby_rank(p_user) >= (r ->> 'rank')::int
    when 'boss' then cardinality(public.bosses_beaten(p_user)) > 0
    else false end;
end $$;

/** Yours: what you picked, your country, and what your rank and wins have unlocked (bought ones are in user_gear). */
create or replace function public.my_lobby() returns json language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); l public.profile_lobby;
begin
  if uid is null then raise exception 'gear:not_signed_in' using errcode = '28000'; end if;
  select * into l from public.profile_lobby where user_id = uid;
  return json_build_object('backdrop', coalesce(l.backdrop, 'club-hall'), 'platform', coalesce(l.platform, 'rank-01'),
    'banner', coalesce(l.banner, 'rank-01'), 'country', l.country, 'rank', public.lobby_rank(uid), 'boss', cardinality(public.bosses_beaten(uid)) > 0);
end $$;

/** Pick one thing: p_slot is backdrop, platform or banner. */
create or replace function public.set_lobby(p_slot text, p_id text) returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'gear:not_signed_in' using errcode = '28000'; end if;
  if p_slot is null or p_id is null or public.lobby_rules() -> p_slot -> p_id is null then raise exception 'gear:unknown_item' using errcode = '22023'; end if;
  if not public.lobby_owns(uid, p_slot, p_id) then raise exception 'gear:lobby_locked' using errcode = '22023'; end if;
  insert into public.profile_lobby (user_id) values (uid) on conflict do nothing;
  update public.profile_lobby set updated_at = now(),
    backdrop = case when p_slot = 'backdrop' then p_id else backdrop end,
    platform = case when p_slot = 'platform' then p_id else platform end,
    banner = case when p_slot = 'banner' then p_id else banner end
  where user_id = uid;
  return public.my_lobby();
end $$;

/** Buy a backdrop or a banner with coins. */
create or replace function public.buy_lobby_item(p_slot text, p_id text) returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); r jsonb := public.lobby_rules() -> p_slot -> p_id; item text := p_slot || '-' || p_id; cost int; bal bigint;
begin
  if uid is null then raise exception 'gear:not_signed_in' using errcode = '28000'; end if;
  if r is null or r ->> 'by' <> 'coins' then raise exception 'gear:unknown_item' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('gear:' || uid::text));
  if exists (select 1 from public.user_gear where user_id = uid and item_id = item) then raise exception 'gear:owned' using errcode = '22023'; end if;
  cost := (r ->> 'coins')::int;
  select f.coins into bal from public.wallet_fold(uid) f;
  if coalesce(bal, 0) < cost then raise exception 'gear:insufficient' using errcode = '22023'; end if;
  insert into public.coin_spends (user_id, item_id, coins, currency) values (uid, item, cost, 'coins');
  insert into public.user_gear (user_id, item_id) values (uid, item);
  return public.wallet_for(uid);
end $$;

/** The character you wear, for others to see on your profile (the app cleans it again before drawing it). */
create or replace function public.save_look(p_look jsonb) returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'gear:not_signed_in' using errcode = '28000'; end if;
  if p_look is null or jsonb_typeof(p_look) <> 'object' or length(p_look::text) >= 900 then raise exception 'gear:bad_look' using errcode = '22023'; end if;
  insert into public.profile_lobby (user_id, look) values (uid, p_look)
    on conflict (user_id) do update set look = excluded.look, updated_at = now();
end $$;

/** The country you choose to play for, or null for none. */
create or replace function public.set_country(p_country text) returns text language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); c text := nullif(upper(btrim(coalesce(p_country, ''))), '');
begin
  if uid is null then raise exception 'gear:not_signed_in' using errcode = '28000'; end if;
  if c is not null and c !~ '^[A-Z]{2}$' then raise exception 'gear:bad_country' using errcode = '22023'; end if;
  insert into public.profile_lobby (user_id, country) values (uid, c)
    on conflict (user_id) do update set country = excluded.country, updated_at = now();
  return c;
end $$;

/** A player's profile, for anyone signed in: their lobby and their game numbers, nothing they trained. */
create or replace function public.player_card(p_user uuid) returns json language plpgsql stable security definer set search_path = public as $$
declare l public.profile_lobby; p public.profiles; cid bigint;
begin
  if auth.uid() is null then raise exception 'gear:not_signed_in' using errcode = '28000'; end if;
  select * into p from public.profiles where id = p_user;
  if not found then raise exception 'gear:no_player' using errcode = '22023'; end if;
  select * into l from public.profile_lobby where user_id = p_user;
  select m.club_id into cid from public.club_members m where m.user_id = p_user and m.left_at is null limit 1;
  return (public.public_profile(p_user)::jsonb || jsonb_build_object(
    'user_id', p_user, 'username', p.username, 'avatar', p.settings ->> 'avatar',
    'lobby', jsonb_build_object('backdrop', coalesce(l.backdrop, 'club-hall'), 'platform', coalesce(l.platform, 'rank-01'), 'banner', coalesce(l.banner, 'rank-01')),
    'look', l.look, 'country', l.country,
    'club', (select jsonb_build_object('id', c.id, 'name', c.name, 'crest', c.crest, 'league', public.club_points(c.id)) from public.clubs c where c.id = cid),
    'ladders', (select jsonb_object_agg(x, jsonb_build_object('trophies', s.trophies, 'duels', s.duels))
                from jsonb_array_elements_text(public.match_rules() -> 'ladders') x, public.ranked_standing(p_user, x) s),
    'races_won', (select count(*) from public.bluff_calls b join public.bluff_races r on r.id = b.race_id
                  where b.user_id = p_user and b.spot = 'in' and r.result ->> 'winner' = b.side),
    'bosses', to_jsonb(public.bosses_beaten(p_user)),
    'medals', (select count(distinct f.feat_id) from public.user_feats f where f.user_id = p_user),
    'flair', public.profile_flair(p_user),
    'blocked', exists (select 1 from public.user_blocks b where b.blocker = auth.uid() and b.blocked = p_user and b.unblocked_at is null)
  ))::json;
end $$;

-- ---- 2. the leaderboards ---------------------------------------------------------------------------------------

create table if not exists public.board_scores (
  user_id uuid not null references auth.users (id) on delete cascade,
  what    text not null check (what in ('xp', 'xp:season', 'xp:week', 'run', 'bike', 'swim', 'tri')),
  score   bigint not null default 0,
  duels   int not null default 0,
  primary key (user_id, what)
);
create index if not exists board_scores_order on public.board_scores (what, score desc, user_id);
create table if not exists public.board_club_scores (
  club_id  bigint primary key references public.clubs (id) on delete cascade,
  points   int not null default 0,
  trophies bigint not null default 0,
  members  int not null default 0
);
create index if not exists board_club_scores_order on public.board_club_scores (points desc, trophies desc, club_id) where members > 0;
create table if not exists public.board_refresh (id int primary key default 1 check (id = 1), at timestamptz not null);
alter table public.board_scores enable row level security;
alter table public.board_club_scores enable row level security;
alter table public.board_refresh enable row level security;
revoke all on public.board_scores, public.board_club_scores, public.board_refresh from anon, authenticated;

/** Everyone's XP since a moment (null: ever): what leaderboard() adds up (0052), without its limit of 200. */
create or replace function public.board_xp(p_since timestamptz) returns table (user_id uuid, xp bigint) language sql stable security definer set search_path = public as $$
  with e as (
    select w.user_id, w.date, public.proof_of(w) = 'app' as capped, public.session_xp(w) as x
    from public.workouts w where public.earns(w) and (p_since is null or w.completed_at >= p_since)),
  d as (select e.user_id, case when e.capped then least(sum(e.x), 150) else sum(e.x) end as x from e group by e.user_id, e.date, e.capped),
  w as (select d.user_id, sum(d.x)::bigint as xp from d group by d.user_id),
  q as (select qc.user_id, sum(qc.xp)::bigint as xp from public.quest_completions qc
        where p_since is null or qc.day >= (p_since at time zone 'utc')::date group by qc.user_id)
  select p.id, (coalesce(w.xp, 0) + coalesce(q.xp, 0))::bigint from public.profiles p
  left join w on w.user_id = p.id left join q on q.user_id = p.id;
$$;

/** Works every score out again if the last time was over five minutes ago; one caller does it, the rest read on. */
create or replace function public.board_refresh_due(p_force boolean default false) returns timestamptz language plpgsql volatile security definer set search_path = public as $$
declare last timestamptz := (select at from public.board_refresh); t timestamptz := now();
begin
  if not p_force and last is not null and last > t - interval '5 minutes' then return last; end if;
  if not pg_try_advisory_xact_lock(hashtext('board-refresh')) then return last; end if;
  insert into public.board_scores (user_id, what, score)
    select x.user_id, 'xp', x.xp from public.board_xp(null) x
    union all select x.user_id, 'xp:season', x.xp from public.board_xp(date_trunc('month', t at time zone 'utc') at time zone 'utc') x
    union all select x.user_id, 'xp:week', x.xp from public.board_xp(date_trunc('week', t at time zone 'utc') at time zone 'utc') x
  on conflict (user_id, what) do update set score = excluded.score where board_scores.score is distinct from excluded.score;
  insert into public.board_scores (user_id, what, score, duels)
    select u.user_id, u.sport, s.trophies, s.duels
    from (select distinct p.user_id, c.sport from public.challenge_participants p join public.challenges c on c.id = p.challenge_id
          join public.challenge_results r on r.challenge_id = c.id
          where c.visibility = 'ranked' and r.outcome = 'settled' and c.sport in ('run', 'bike', 'swim', 'tri')) u,
         public.ranked_standing(u.user_id, u.sport) s
  on conflict (user_id, what) do update set score = excluded.score, duels = excluded.duels
    where (board_scores.score, board_scores.duels) is distinct from (excluded.score, excluded.duels);
  insert into public.board_club_scores (club_id, points, trophies, members)
    select c.id, public.club_points(c.id), public.club_trophies(c.id), (select count(*) from public.club_members m where m.club_id = c.id and m.left_at is null)
    from public.clubs c
  on conflict (club_id) do update set points = excluded.points, trophies = excluded.trophies, members = excluded.members;
  insert into public.board_refresh (id, at) values (1, t) on conflict (id) do update set at = excluded.at;
  return t;
end $$;

/**
 * A board: p_who friends | club | country | global; p_what level | run | bike | swim | tri; p_span week | season | all
 * (level only). { rows, me, total, at }; `need`: 'country' or 'club' when you have none yet.
 */
create or replace function public.player_board(p_who text, p_what text, p_span text default 'all', p_offset int default 0, p_limit int default 30)
returns json language plpgsql volatile security definer set search_path = public as $$
declare
  uid  uuid := auth.uid();
  k    text := case when p_what <> 'level' then p_what when p_span = 'all' then 'xp' else 'xp:' || p_span end;
  lim  int := least(50, greatest(1, coalesce(p_limit, 30)));
  off  int := least(100000, greatest(0, coalesce(p_offset, 0)));
  cid  bigint; land text; t timestamptz; out json;
begin
  if uid is null then raise exception 'board:auth' using errcode = '42501'; end if;
  if p_who is null or p_who not in ('friends', 'club', 'country', 'global') or p_what is null or p_what not in ('level', 'run', 'bike', 'swim', 'tri')
     or p_span is null or p_span not in ('week', 'season', 'all') then raise exception 'board:bad' using errcode = '22023'; end if;
  if p_who = 'club' then cid := public.my_club_id(); if cid is null then return json_build_object('need', 'club'); end if; end if;
  if p_who = 'country' then select country into land from public.profile_lobby where user_id = uid; if land is null then return json_build_object('need', 'country'); end if; end if;
  t := public.board_refresh_due();
  with pool as (
    select s.user_id, s.score, s.duels from public.board_scores s
    where s.what = k and (case when p_what = 'level' then s.score > 0 else s.duels > 0 end) and (
      p_who = 'global'
      or (p_who = 'club' and s.user_id in (select m.user_id from public.club_members m where m.club_id = cid and m.left_at is null))
      or (p_who = 'country' and s.user_id in (select l.user_id from public.profile_lobby l where l.country = land))
      or (p_who = 'friends' and (s.user_id = uid or s.user_id in (
            select case when f.requester = uid then f.addressee else f.requester end from public.friendships f
            where f.status = 'accepted' and f.ended_at is null and uid in (f.requester, f.addressee)))))),
  placed as (select pool.*, row_number() over (order by pool.score desc, pool.user_id) as place from pool),
  shown as (select * from placed where place > off and place <= off + lim or user_id = uid),
  full_ as (
    select s.place, s.user_id, json_build_object('place', s.place, 'user_id', s.user_id, 'display_name', coalesce(p.display_name, 'Athlete'),
        'avatar', p.settings ->> 'avatar', 'score', s.score, 'duels', s.duels, 'country', l.country,
        'total', coalesce((select x.score from public.board_scores x where x.user_id = s.user_id and x.what = 'xp'), 0),
        'club', (select c.name from public.club_members m join public.clubs c on c.id = m.club_id where m.user_id = s.user_id and m.left_at is null limit 1)) as j
    from shown s left join public.profiles p on p.id = s.user_id left join public.profile_lobby l on l.user_id = s.user_id)
  select json_build_object(
    'rows', coalesce((select json_agg(f.j order by f.place) from full_ f where f.place > off and f.place <= off + lim), '[]'::json),
    'me', (select f.j from full_ f where f.user_id = uid),
    'total', (select count(*) from placed), 'at', t, 'country', land) into out;
  return out;
end $$;

/** The clubs, by their rank's points (club against club), then their members' 1v1 trophies. */
create or replace function public.club_ranking(p_offset int default 0, p_limit int default 30)
returns json language plpgsql volatile security definer set search_path = public as $$
declare
  lim int := least(50, greatest(1, coalesce(p_limit, 30))); off int := least(100000, greatest(0, coalesce(p_offset, 0)));
  cid bigint := public.my_club_id(); t timestamptz; out json;
begin
  if auth.uid() is null then raise exception 'board:auth' using errcode = '42501'; end if;
  t := public.board_refresh_due();
  with placed as (select s.*, row_number() over (order by s.points desc, s.trophies desc, s.club_id) as place from public.board_club_scores s where s.members > 0),
  full_ as (select x.place, x.club_id, json_build_object('place', x.place, 'id', c.id, 'name', c.name, 'crest', c.crest, 'members', x.members,
              'points', x.points, 'trophies', x.trophies, 'mine', c.id is not distinct from cid) as j
            from placed x join public.clubs c on c.id = x.club_id where (x.place > off and x.place <= off + lim) or x.club_id = cid)
  select json_build_object(
    'rows', coalesce((select json_agg(f.j order by f.place) from full_ f where f.place > off and f.place <= off + lim), '[]'::json),
    'me', (select f.j from full_ f where f.club_id = cid), 'total', (select count(*) from placed), 'at', t) into out;
  return out;
end $$;

-- ---- 3. reporting a player, and what a block stops ---------------------------------------------------------------

create table if not exists public.player_reports (
  id          bigint generated always as identity primary key,
  reported    uuid not null references auth.users (id) on delete cascade,
  reporter    uuid not null references auth.users (id) on delete cascade,
  reason      text not null check (reason in ('messages', 'name', 'photo', 'cheating', 'other')),
  note        text check (note is null or char_length(note) <= 300),
  message_id  bigint references public.messages (id) on delete set null,
  quote       text,                                        -- the reported direct message, so it can be reviewed
  created_at  timestamptz not null default now(),
  resolved_at timestamptz
);
create unique index if not exists player_reports_open on public.player_reports (reporter, reported, reason, coalesce(message_id, 0)) where resolved_at is null;
create index if not exists player_reports_day on public.player_reports (reporter, created_at);
alter table public.player_reports enable row level security;
revoke all on public.player_reports from anon, authenticated;

/** Report a player, or one direct message they sent you. At most 20 a day; the same report twice counts once. */
create or replace function public.report_player(p_user uuid, p_reason text, p_note text default null, p_message bigint default null)
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); q text;
begin
  if uid is null then raise exception 'report:auth' using errcode = '42501'; end if;
  if p_user is null or p_user = uid or not exists (select 1 from public.profiles where id = p_user) then raise exception 'report:who' using errcode = '22023'; end if;
  if p_reason is null or p_reason not in ('messages', 'name', 'photo', 'cheating', 'other') then raise exception 'report:reason' using errcode = '22023'; end if;
  if p_message is not null then
    select m.body into q from public.messages m where m.id = p_message and m.sender = p_user and m.recipient = uid;
    if not found then raise exception 'report:message' using errcode = '22023'; end if;
  end if;
  if (select count(*) from public.player_reports r where r.reporter = uid and r.created_at > now() - interval '1 day') >= 20 then
    raise exception 'report:many' using errcode = '22023';
  end if;
  insert into public.player_reports (reported, reporter, reason, note, message_id, quote)
  values (p_user, uid, p_reason, nullif(left(btrim(coalesce(p_note, '')), 300), ''), p_message, q)
  on conflict do nothing;
end $$;

/** For the owner: the open reports, newest first, and closing one. */
create or replace function public.owner_player_reports()
returns table (report_id bigint, reported uuid, reported_name text, reporter uuid, reason text, note text, quote text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, r.reported, p.display_name, r.reporter, r.reason, r.note, r.quote, r.created_at
  from public.player_reports r left join public.profiles p on p.id = r.reported
  where public.is_app_admin() and r.resolved_at is null order by r.created_at desc limit 200;
$$;
create or replace function public.resolve_player_report(p_id bigint) returns void language sql security definer set search_path = public as $$
  update public.player_reports set resolved_at = now() where id = p_id and public.is_app_admin();
$$;

/** Has either of the two blocked the other? */
create or replace function public.blocked_pair(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_blocks x where x.unblocked_at is null and ((x.blocker = a and x.blocked = b) or (x.blocker = b and x.blocked = a)));
$$;
-- the messages policy asks these two as the sender, and only ever about the sender's own messages
create or replace function public.can_message(p_to uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public.are_friends(auth.uid(), p_to) and not public.blocked_pair(auth.uid(), p_to);
$$;
drop policy if exists messages_send on public.messages;
create policy messages_send on public.messages for insert
  with check (auth.uid() = sender and read_at is null and public.can_message(recipient));

create or replace function pg_temp.patch(p_fn regprocedure, p_done text, p_old text, p_new text) returns void language plpgsql as $$
declare d text := replace(pg_get_functiondef(p_fn), E'\r', '');
begin
  if position(p_done in d) > 0 then return; end if;
  if position(p_old in d) = 0 then raise exception '%: not found: %', p_fn, p_old; end if;
  execute replace(d, p_old, p_new);
end $$;
-- the same words as for someone who isn't there, so a block can't be read off it
select pg_temp.patch('public.request_friend(uuid)'::regprocedure, 'blocked_pair',
  'if not exists (select 1 from public.profiles where id = p_user) then',
  'if not exists (select 1 from public.profiles where id = p_user) or public.blocked_pair(uid, p_user) then');

revoke all on function public.bosses_beaten(uuid), public.lobby_rank(uuid), public.lobby_owns(uuid, text, text), public.board_xp(timestamptz),
  public.board_refresh_due(boolean), public.blocked_pair(uuid, uuid) from public, anon, authenticated;
revoke all on function public.my_lobby(), public.set_lobby(text, text), public.buy_lobby_item(text, text), public.save_look(jsonb), public.set_country(text),
  public.player_card(uuid), public.player_board(text, text, text, int, int), public.club_ranking(int, int), public.report_player(uuid, text, text, bigint),
  public.owner_player_reports(), public.resolve_player_report(bigint), public.can_message(uuid) from public, anon;
grant execute on function public.my_lobby(), public.set_lobby(text, text), public.buy_lobby_item(text, text), public.save_look(jsonb), public.set_country(text),
  public.player_card(uuid), public.player_board(text, text, text, int, int), public.club_ranking(int, int), public.report_player(uuid, text, text, bigint),
  public.owner_player_reports(), public.resolve_player_report(bigint), public.can_message(uuid) to authenticated;
