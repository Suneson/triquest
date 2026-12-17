-- 0093_club_boards_challenges_elo.sql
--   1. The clubs' board by who: 'friends' (the clubs you saved, and your own), 'country' (clubs whose members mostly play
--      for your country) or 'global'. A club's country is the one most of its members play for (ties: the owner's).
--   2. Challenges: a club's owner or co-leader challenges a club; that club's owner or co-leader accepts or declines. An
--      accepted challenge holds for the next pairing: the two clubs race each other if both have racers in the same
--      queue and size (accepting copies the challenger's queue). Nothing else changes in how clubs are paired.
--   3. League points like chess's Elo: a win over a weaker club gives less, a win over a stronger one more, and the other
--      way round for a loss. Two clubs level on points: +30 a win, -30 a loss, 0 a tie (k 60 over 400).

-- ---- 1. the clubs' board by who ------------------------------------------------------------------------------------

alter table public.board_club_scores add column if not exists country text;

/** The country most of a club's members play for; ties go to the owner's. */
create or replace function public.club_country(p_club bigint) returns text language sql stable security definer set search_path = public as $$
  select l.country from public.club_members m join public.profile_lobby l on l.user_id = m.user_id
  where m.club_id = p_club and m.left_at is null and l.country is not null
  group by l.country order by count(*) desc, bool_or(m.role = 'owner') desc, l.country limit 1;
$$;

create or replace function pg_temp.patch(fn regprocedure, variadic pairs text[]) returns void language plpgsql as $$
declare d text := replace(pg_get_functiondef(fn), E'\r', ''); i int := 1;
begin
  while i < array_length(pairs, 1) loop
    if position(pairs[i] in d) = 0 then raise exception 'patch %: not found: %', fn, pairs[i]; end if;
    d := replace(d, pairs[i], pairs[i + 1]); i := i + 2;
  end loop;
  execute d;
end $$;

select pg_temp.patch('public.board_refresh_due(boolean)'::regprocedure,
  'insert into public.board_club_scores (club_id, points, trophies, members)', 'insert into public.board_club_scores (club_id, points, trophies, members, country)',
  'public.club_trophies(c.id), (select count(*) from public.club_members m where m.club_id = c.id and m.left_at is null)',
  'public.club_trophies(c.id), (select count(*) from public.club_members m where m.club_id = c.id and m.left_at is null), public.club_country(c.id)',
  'members = excluded.members;', 'members = excluded.members, country = excluded.country;');

drop function if exists public.club_ranking(int, int);
create or replace function public.club_ranking(p_offset int default 0, p_limit int default 30, p_who text default 'global')
returns json language plpgsql volatile security definer set search_path = public as $$
declare
  lim int := least(50, greatest(1, coalesce(p_limit, 30))); off int := least(100000, greatest(0, coalesce(p_offset, 0)));
  cid bigint := public.my_club_id(); land text; t timestamptz; out json; who text := coalesce(p_who, 'global');
begin
  if auth.uid() is null then raise exception 'board:auth' using errcode = '42501'; end if;
  if who not in ('friends', 'country', 'global') then raise exception 'board:bad_who' using errcode = '22023'; end if;
  if who = 'country' then
    land := (select l.country from public.profile_lobby l where l.user_id = auth.uid());
    if land is null then return json_build_object('need', 'country'); end if;
  end if;
  t := public.board_refresh_due();
  with pool as (select s.* from public.board_club_scores s where s.members > 0
      and (who = 'global' or (who = 'country' and s.country = land)
        or (who = 'friends' and (s.club_id = cid or exists (select 1 from public.saved_clubs v where v.user_id = auth.uid() and v.club_id = s.club_id and v.kept))))),
  placed as (select s.*, row_number() over (order by s.points desc, s.trophies desc, s.club_id) as place from pool s),
  full_ as (select x.place, x.club_id, json_build_object('place', x.place, 'id', c.id, 'name', c.name, 'crest', c.crest, 'members', x.members,
              'points', x.points, 'trophies', x.trophies, 'country', x.country, 'mine', c.id is not distinct from cid) as j
            from placed x join public.clubs c on c.id = x.club_id where (x.place > off and x.place <= off + lim) or x.club_id = cid)
  select json_build_object(
    'rows', coalesce((select json_agg(f.j order by f.place) from full_ f where f.place > off and f.place <= off + lim), '[]'::json),
    'me', (select f.j from full_ f where f.club_id = cid), 'total', (select count(*) from placed), 'at', t) into out;
  return out;
end $$;

-- ---- 2. challenges -------------------------------------------------------------------------------------------------

create table if not exists public.club_challenges (
  id        bigint generated always as identity primary key,
  from_club bigint not null references public.clubs (id) on delete cascade,
  to_club   bigint not null references public.clubs (id) on delete cascade,
  week      date not null,                 -- the race week it's for (bluff_week)
  sport     text not null,
  size      int not null,
  status    text not null default 'sent' check (status in ('sent', 'accepted', 'declined')),
  by_user   uuid references auth.users (id) on delete set null,
  at        timestamptz not null default now(),
  check (from_club <> to_club)
);
create unique index if not exists club_challenges_pair on public.club_challenges (week, least(from_club, to_club), greatest(from_club, to_club));
alter table public.club_challenges enable row level security;
revoke all on public.club_challenges from anon, authenticated;

/** The race week a challenge sent now is for: this week's, or next week's once this one is paired. */
create or replace function public.club_challenge_week() returns date language sql stable security definer set search_path = public as $$
  select case when public.bluff_now() >= public.bluff_go(w) or exists (select 1 from public.bluff_weeks x where x.week = w) then w + 7 else w end
  from (select public.bluff_week(public.bluff_now()) as w) y;
$$;

/** Whether two clubs agreed to race each other that week. */
create or replace function public.club_challenged(p_week date, p_a bigint, p_b bigint) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.club_challenges x where x.week = p_week and x.status = 'accepted'
    and least(x.from_club, x.to_club) = least(p_a, p_b) and greatest(x.from_club, x.to_club) = greatest(p_a, p_b));
$$;
create or replace function public.club_in_challenge(p_week date, p_club bigint) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.club_challenges x where x.week = p_week and x.status = 'accepted' and p_club in (x.from_club, x.to_club));
$$;

/** Challenge a club to the next race. Owners and co-leaders only; one challenge between two clubs a week. */
create or replace function public.club_challenge(p_club bigint) returns json language plpgsql security definer set search_path = public as $$
declare cid bigint := public.my_club_id(); w date := public.club_challenge_week(); c public.clubs; x public.club_challenges;
begin
  if auth.uid() is null then raise exception 'club:not_signed_in' using errcode = '28000'; end if;
  if cid is null then raise exception 'club:none' using errcode = '22023'; end if;
  if public.my_club_role() not in ('owner', 'co_leader') then raise exception 'club:not_leader' using errcode = '42501'; end if;
  if p_club is null or p_club = cid or not exists (select 1 from public.club_members m where m.club_id = p_club and m.left_at is null) then
    raise exception 'club:bad_club' using errcode = '22023'; end if;
  if public.club_in_challenge(w, cid) then raise exception 'club:challenge_busy' using errcode = '22023'; end if;
  select * into c from public.clubs where id = cid;
  insert into public.club_challenges (from_club, to_club, week, sport, size, by_user)
    values (cid, p_club, w, coalesce(c.race_sport, 'run'), coalesce(c.race_size, 3), auth.uid())
  on conflict do nothing returning * into x;
  if x.id is null then raise exception 'club:challenge_taken' using errcode = '22023'; end if;
  return json_build_object('id', x.id, 'week', x.week, 'status', x.status);
end $$;

/** Answer a challenge to your club. Yes copies the challenger's queue, so the two can be paired. */
create or replace function public.club_challenge_answer(p_id bigint, p_yes boolean) returns json language plpgsql security definer set search_path = public as $$
declare cid bigint := public.my_club_id(); x public.club_challenges;
begin
  if auth.uid() is null then raise exception 'club:not_signed_in' using errcode = '28000'; end if;
  if public.my_club_role() not in ('owner', 'co_leader') then raise exception 'club:not_leader' using errcode = '42501'; end if;
  select * into x from public.club_challenges where id = p_id and to_club = cid and status = 'sent' and week = public.club_challenge_week() for update;
  if not found then raise exception 'club:no_challenge' using errcode = '22023'; end if;
  if p_yes and public.club_in_challenge(x.week, cid) then raise exception 'club:challenge_busy' using errcode = '22023'; end if;
  update public.club_challenges set status = case when p_yes then 'accepted' else 'declined' end where id = p_id;
  if p_yes then
    update public.clubs set race_sport = x.sport, race_size = x.size, race_foe = 'club' where id = cid;
    -- the others sent to either club that week fall away
    update public.club_challenges set status = 'declined' where week = x.week and status = 'sent' and id <> p_id
      and (from_club in (x.from_club, x.to_club) or to_club in (x.from_club, x.to_club));
  end if;
  return json_build_object('id', p_id, 'status', case when p_yes then 'accepted' else 'declined' end);
end $$;

/** Your club's challenges for the coming race: sent, received and agreed. */
create or replace function public.my_club_challenges() returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', x.id, 'week', x.week, 'status', x.status, 'sport', x.sport, 'size', x.size,
      'mine', x.from_club = public.my_club_id(), 'club', json_build_object('id', o.id, 'name', o.name, 'crest', o.crest,
        'points', public.club_points(o.id))) order by x.at desc), '[]'::json)
  from public.club_challenges x join public.clubs o on o.id = case when x.from_club = public.my_club_id() then x.to_club else x.from_club end
  where public.my_club_id() in (x.from_club, x.to_club) and x.week = public.club_challenge_week() and x.status <> 'declined';
$$;

-- a club's profile says its league points, so a leader can see what a win or a loss would move
select pg_temp.patch('public.club_visit(bigint)'::regprocedure,
  $x$'count', (select count(*)$x$, $x$'points', public.club_points(p_club), 'count', (select count(*)$x$);

-- pairing: an agreed challenge pairs first, whatever the rating band; a club in one isn't taken by anyone else
select pg_temp.patch('public.bluff_pair(date)'::regprocedure,
  $x$where p.club <> me.club and p.n = me.n and p.n >= 3 and p.sport = me.sport and p.foe = 'club' and me.foe = 'club'
        and greatest(p.mmr, me.mmr) <= (m ->> 'band')::numeric * least(p.mmr, me.mmr) + (m ->> 'slack')::numeric * p.n
      order by abs(p.mmr - me.mmr), p.club limit 1;$x$,
  $x$where p.club <> me.club and p.n = me.n and p.n >= 3 and p.sport = me.sport
        and (public.club_challenged(p_week, me.club, p.club) or (p.foe = 'club' and me.foe = 'club' and not public.club_in_challenge(p_week, p.club)
          and greatest(p.mmr, me.mmr) <= (m ->> 'band')::numeric * least(p.mmr, me.mmr) + (m ->> 'slack')::numeric * p.n))
      order by public.club_challenged(p_week, me.club, p.club) desc, abs(p.mmr - me.mmr), p.club limit 1;$x$);

-- ---- 3. Elo league points ------------------------------------------------------------------------------------------

-- the league keeps its divisions; k, scale and the least a win gives join them (js/core/bluff.js BLUFF.league)
do $$ begin
  execute format('create or replace function public.bluff_rules() returns jsonb language sql immutable as %L',
    format('select %L::jsonb', (public.bluff_rules() || jsonb_build_object('league', (public.bluff_rules() -> 'league') || '{"k":60,"scale":400,"min":3}'::jsonb))::text));
end $$;

/** What a club's points move by: k x (result - expected), expected from the two clubs' points before the race. */
create or replace function public.club_elo(p_mine int, p_theirs int, p_score numeric) returns int language sql immutable set search_path = public as $$
  select round((l ->> 'k')::numeric * (p_score - 1 / (1 + power(10::numeric, (p_theirs - p_mine)::numeric / (l ->> 'scale')::numeric))))::int
  from (select public.bluff_rules() -> 'league' as l) x;
$$;

create or replace function public.bluff_league(p_race bigint) returns void language plpgsql security definer set search_path = public as $$
declare r public.bluff_races; side text; cid bigint; d int; pa int; pb int; s numeric;
begin
  update public.bluff_races set league_done = true where id = p_race and not league_done and result is not null returning * into r;
  if not found or r.club_b is null then return; end if;   -- the bosses: no league points
  insert into public.club_league (club_id) values (r.club_a), (r.club_b) on conflict do nothing;
  pa := (select points from public.club_league where club_id = r.club_a); pb := (select points from public.club_league where club_id = r.club_b);
  foreach side in array array['a', 'b'] loop
    cid := case when side = 'a' then r.club_a else r.club_b end;
    s := case when r.result ->> 'winner' = 'tie' then 0.5 when r.result ->> 'winner' = side then 1 else 0 end;
    d := public.club_elo(case when side = 'a' then pa else pb end, case when side = 'a' then pb else pa end, s);
    if s = 1 then d := greatest(d, ((public.bluff_rules() -> 'league') ->> 'min')::int); end if;   -- a win always counts a little
    update public.club_league set points = greatest(0, points + d),
      wins = wins + (s = 1)::int, ties = ties + (s = 0.5)::int, losses = losses + (s = 0)::int where club_id = cid;
  end loop;
end $$;

revoke all on function public.club_country(bigint), public.club_challenge_week(), public.club_challenged(date, bigint, bigint), public.club_in_challenge(date, bigint),
  public.club_elo(int, int, numeric), public.bluff_league(bigint) from public, anon, authenticated;
revoke all on function public.club_ranking(int, int, text), public.club_challenge(bigint), public.club_challenge_answer(bigint, boolean), public.my_club_challenges() from public, anon;
grant execute on function public.club_ranking(int, int, text), public.club_challenge(bigint), public.club_challenge_answer(bigint, boolean), public.my_club_challenges() to authenticated;
