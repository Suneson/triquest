-- 0087_boss_days.sql: the club week (js/app/boss-days-view.js, js/core/boss-days.js).
--
--   Monday 00:00 to Wednesday 23:59 UTC: every club fights that week's boss (siege_boss_for the week's Friday).
--     Each member's workouts hit it: run km count 1, bike 1/3, swim 3 (siege_counted's wkm), rounded to whole hits.
--     The boss has 15 hits a member (at least 30). 100% beats him (1 star), 150% two stars, 200% three.
--     Beat him and everyone who hit him claims a chest: common, uncommon, rare by stars.
--   Thursday to Sunday: club against club (the race, 0082). Its bosses only stand in when no club is free.
--   The month: every hit of the month's boss days on one global board. When the month is over, the top 3 claim a
--     legendary chest, the top 100 a rare one, the top 1000 an uncommon one, each with extra coins.
--   bluff-roll's hourly cron keeps boss_hits up to date (boss_days_roll), so the board needs no live sums.

create or replace function public.boss_days_rules() returns jsonb language sql immutable as $$
  select '{"days":3,"perMember":15,"minHp":30,"stars":[1,1.5,2],"chest":["common","uncommon","rare"],"month":[[3,"legendary",20000],[100,"rare",5000],[1000,"uncommon",1500]],"show":10}'::jsonb
$$;

create table if not exists public.boss_hits (
  user_id uuid not null references auth.users (id) on delete cascade,
  monday  date not null,
  club_id bigint references public.clubs (id) on delete set null,
  hits    int not null default 0,
  at      timestamptz not null default now(),
  primary key (user_id, monday)
);
create index if not exists boss_hits_month on public.boss_hits (monday, hits desc);
alter table public.boss_hits enable row level security;   -- read through the functions only

create table if not exists public.boss_claims (
  user_id  uuid not null references auth.users (id) on delete cascade,
  kind     text not null check (kind in ('week', 'month')),
  key      date not null,             -- the Monday, or the month's first day
  chest_id bigint,
  at       timestamptz not null default now(),
  primary key (user_id, kind, key)
);
alter table public.boss_claims enable row level security;
drop policy if exists boss_claims_own on public.boss_claims;
create policy boss_claims_own on public.boss_claims for select using (user_id = auth.uid());

alter table public.reward_chests drop constraint if exists reward_chests_source_check;
alter table public.reward_chests add constraint reward_chests_source_check check (source in ('workout', 'gift', 'rank', 'boss'));

/** The Monday of the week around p_at (UTC). */
create or replace function public.boss_monday(p_at timestamptz) returns date language sql immutable as $$
  select date_trunc('week', p_at at time zone 'utc')::date;
$$;

/** One player's hits on the boss days of the week starting p_monday, up to p_at. */
create or replace function public.boss_user_hits(p_user uuid, p_monday date, p_at timestamptz) returns int
language sql stable security definer set search_path = public as $$
  select coalesce(floor(sum(x.wkm)), 0)::int from public.siege_counted(p_user, p_monday::timestamptz,
    least(p_at, p_monday::timestamptz + make_interval(days => (public.boss_days_rules() ->> 'days')::int))) x
  where p_at > p_monday::timestamptz;
$$;

/** A club's week against its boss: hp, hits, stars, and each member's hits (live, not from the table). */
create or replace function public.boss_club_week(p_club bigint, p_monday date, p_at timestamptz) returns jsonb
language sql stable security definer set search_path = public as $$
  with r as (select public.boss_days_rules() as rl, p_monday::timestamptz + make_interval(days => 3) as e),
  m as (
    select cm.user_id, coalesce(nullif(p.display_name, ''), p.username, '?') as name, public.boss_user_hits(cm.user_id, p_monday, p_at) as hits
    from public.club_members cm left join public.profiles p on p.id = cm.user_id, r
    where cm.club_id = p_club and cm.joined_at < r.e and (cm.left_at is null or cm.left_at > p_monday::timestamptz)),
  t as (select count(*) as n, coalesce(sum(hits), 0) as hits from m),
  h as (select greatest((r.rl ->> 'minHp')::int, (r.rl ->> 'perMember')::int * t.n::int) as hp, t.hits from r, t)
  select jsonb_build_object('hp', h.hp, 'hits', h.hits,
    'stars', (select count(*) from jsonb_array_elements_text(r.rl -> 'stars') s where h.hits >= h.hp * s::numeric),
    'members', coalesce((select jsonb_agg(jsonb_build_object('name', m.name, 'hits', m.hits, 'me', m.user_id = auth.uid()) order by m.hits desc, m.name) from m), '[]'::jsonb))
  from h, r;
$$;

/** The hourly roll: this week's hits (and, until Thursday noon, last ones settling) into boss_hits. */
create or replace function public.boss_days_roll() returns void language plpgsql security definer set search_path = public as $$
declare mon date := public.boss_monday(now());
begin
  if now() > mon::timestamptz + interval '3 days 12 hours' then return; end if;
  insert into public.boss_hits (user_id, monday, club_id, hits, at)
  select cm.user_id, mon, cm.club_id, public.boss_user_hits(cm.user_id, mon, now()), now()
  from public.club_members cm where cm.left_at is null
  on conflict (user_id, monday) do update set hits = excluded.hits, club_id = excluded.club_id, at = excluded.at;
  delete from public.boss_hits where monday = mon and hits = 0;
end $$;

/** The month's board (p_month: its first day): [{place, name, club, hits, me}], top `show`, and yours. */
create or replace function public.boss_month_rank(p_month date) returns table (user_id uuid, hits int, place int)
language sql stable security definer set search_path = public as $$
  select h.user_id, sum(h.hits)::int, (rank() over (order by sum(h.hits) desc))::int
  from public.boss_hits h where h.monday >= p_month and h.monday < (p_month + interval '1 month')::date
  group by h.user_id having sum(h.hits) > 0;
$$;

/** Everything the Battle tab's boss card needs. */
create or replace function public.boss_days_state() returns json language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); club bigint := public.my_club_id(); mon date := public.boss_monday(now());
  month date := date_trunc('month', now() at time zone 'utc')::date; prev date := (date_trunc('month', now() at time zone 'utc') - interval '1 month')::date;
  live boolean := now() < mon::timestamptz + interval '3 days';
  b public.siege_bosses; mb public.siege_bosses; me record; pm record;
begin
  if uid is null then raise exception 'gear:not_signed_in' using errcode = '28000'; end if;
  b := public.siege_boss_for(mon + 4);
  select * into mb from public.siege_bosses where release_on <= (month + interval '1 month')::date order by release_on desc, n desc limit 1;
  select r.hits, r.place into me from public.boss_month_rank(month) r where r.user_id = uid;
  select r.hits, r.place into pm from public.boss_month_rank(prev) r where r.user_id = uid;
  return json_build_object(
    'monday', mon, 'live', live, 'ends', mon::timestamptz + interval '3 days', 'next', mon::timestamptz + interval '7 days',
    'race', mon::timestamptz + interval '3 days', 'boss', b.id, 'monthBoss', mb.id, 'month', month,
    'club', case when club is null then null else public.boss_club_week(club, mon, now()) end,
    'claimed', exists (select 1 from public.boss_claims c where c.user_id = uid and c.kind = 'week' and c.key = mon),
    'last', case when club is null then null else (select jsonb_build_object('monday', mon - 7, 'claimed', exists (select 1 from public.boss_claims c where c.user_id = uid and c.kind = 'week' and c.key = mon - 7)) || public.boss_club_week(club, mon - 7, now())) end,
    'board', coalesce((select json_agg(json_build_object('place', r.place, 'name', coalesce(nullif(p.display_name, ''), p.username, '?'), 'hits', r.hits, 'me', r.user_id = uid) order by r.place)
      from (select * from public.boss_month_rank(month) order by place limit (public.boss_days_rules() ->> 'show')::int) r left join public.profiles p on p.id = r.user_id), '[]'::json),
    'players', (select count(*) from public.boss_month_rank(month)),
    'mine', case when me.place is null then null else json_build_object('place', me.place, 'hits', me.hits) end,
    'prev', case when pm.place is null then null else json_build_object('month', prev, 'place', pm.place, 'hits', pm.hits,
      'claimed', exists (select 1 from public.boss_claims c where c.user_id = uid and c.kind = 'month' and c.key = prev)) end);
end $$;

/** Claim the chest for a beaten week (p_monday) or for a finished month's place (p_month). Returns chest_json. */
create or replace function public.boss_days_claim(p_kind text, p_key date) returns json language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); rl jsonb := public.boss_days_rules(); w jsonb; tier text; extra int := 0; place int; b record; c public.reward_chests; club bigint := public.my_club_id();
begin
  if uid is null then raise exception 'gear:not_signed_in' using errcode = '28000'; end if;
  perform pg_advisory_xact_lock(hashtext('gear:' || uid::text));
  if exists (select 1 from public.boss_claims where user_id = uid and kind = p_kind and key = p_key) then raise exception 'gear:boss_claimed' using errcode = '22023'; end if;
  if p_kind = 'week' then
    if p_key <> public.boss_monday(p_key) or now() < p_key::timestamptz + interval '3 days' or p_key < public.boss_monday(now()) - 7 or club is null then raise exception 'gear:boss_not_yet' using errcode = '22023'; end if;
    w := public.boss_club_week(club, p_key, now());
    if (w ->> 'stars')::int < 1 or not exists (select 1 from jsonb_array_elements(w -> 'members') m where (m ->> 'me')::boolean and (m ->> 'hits')::int > 0) then raise exception 'gear:boss_not_won' using errcode = '22023'; end if;
    tier := rl -> 'chest' ->> ((w ->> 'stars')::int - 1);
  elsif p_kind = 'month' then
    if p_key <> date_trunc('month', p_key)::date or (p_key + interval '1 month')::date > (now() at time zone 'utc')::date then raise exception 'gear:boss_not_yet' using errcode = '22023'; end if;
    select r.place into place from public.boss_month_rank(p_key) r where r.user_id = uid;
    select x ->> 1, (x ->> 2)::int into tier, extra from jsonb_array_elements(rl -> 'month') x where place <= (x ->> 0)::int order by (x ->> 0)::int limit 1;
    if tier is null then raise exception 'gear:boss_not_won' using errcode = '22023'; end if;
  else raise exception 'gear:boss_kind' using errcode = '22023'; end if;
  select * into b from public.chest_bonus(tier, 0);
  insert into public.reward_chests (user_id, source, day, tier, coins, carbs, bottles)
  values (uid, 'boss', (now() at time zone 'utc')::date, tier, b.coins + extra, 0, public.bottle_roll(tier)) returning * into c;
  insert into public.boss_claims (user_id, kind, key, chest_id) values (uid, p_kind, p_key, c.id);
  return public.chest_json(c);
end $$;

revoke all on function public.boss_user_hits(uuid, date, timestamptz), public.boss_club_week(bigint, date, timestamptz), public.boss_days_roll(), public.boss_month_rank(date) from public, anon, authenticated;
revoke all on function public.boss_days_state(), public.boss_days_claim(text, date) from public, anon;
grant execute on function public.boss_days_state(), public.boss_days_claim(text, date) to authenticated;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    execute $q$select cron.schedule('boss-days-roll', '7 * * * *', 'select public.boss_days_roll()')$q$;
  end if;
end $$;
