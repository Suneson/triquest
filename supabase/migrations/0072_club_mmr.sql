-- 0072_club_mmr.sql: clubs race 3v3, 6v6 or 9v9, matched on a hidden rating of the players who race, not on rank.
--
--   The rating (bluff_mmr): what a player is likely to bring to a race weekend in their sport, in race points. Half
--   their last 7 days in it (Strava data, still here), half their last 20 workouts in it over 6 weeks, read from the
--   game's own XP (contest XP, kept after Strava's 7 days, 0059) and turned into race points at the player's own rate
--   (their last 7 days' points per XP; 1 per 10 when they have too little). Nobody sees it: it only pairs clubs.
--   A club's rating is its racers' summed. Clubs of the same size are paired nearest first, never further apart than
--   half again (and 3 a racer); a club with no match races the bosses, who are set to its own racers' ratings.
--
--   The queue: a club's owner picks 3, 6 or 9 (none: as many as it has callers, 9 at most). Fewer than 3 callers
--   still race the bosses with what they have, as before.
--
--   The league: every result moves the club's league points (win 30, tie 10, loss -20, half against the bosses; never
--   below 0). The divisions on top of them come later.

alter table public.bluff_races drop constraint if exists bluff_races_size_check;
alter table public.bluff_races add constraint bluff_races_size_check check (size between 1 and 9);
alter table public.bluff_races add column if not exists mmr jsonb;              -- {a, b}: the clubs' ratings when paired
alter table public.bluff_races add column if not exists league_done boolean not null default false;
alter table public.clubs add column if not exists race_size int check (race_size in (3, 6, 9));

create table if not exists public.club_league (
  club_id bigint primary key references public.clubs (id) on delete cascade,
  points  int not null default 0,
  wins    int not null default 0,
  ties    int not null default 0,
  losses  int not null default 0
);
alter table public.club_league enable row level security;
revoke all on public.club_league from anon, authenticated;

create or replace function public.bluff_rules() returns jsonb language sql immutable as $$
  select '{"dayCap":30,"minCall":3,"maxCall":90,"maxFloor":60,"floor":0.9,"made":0.1,"jump":0.1,"slip":0.2,"gel":0.05,"sizes":[9,6,3,2,1],"queues":[3,6,9],"road":1.2,"win":150,"kept":50,"emotes":["laugh","doubt","shh","flex","banana","gg"],"mmr":{"workouts":20,"days":42,"ratio":0.1,"recent":0.5,"band":1.5,"slack":3},"league":{"win":30,"tie":10,"loss":-20,"boss":0.5}}'::jsonb
$$;

/** When a workout happened, also after Strava's 7 days (kept.at). */
create or replace function public.bluff_at(w public.workouts) returns timestamptz language sql stable set search_path = public as $$
  select coalesce((w.kept ->> 'at')::timestamptz,
    case when w.actual ->> 'startUtc' ~ '^\d{4}-\d{2}-\d{2}T' then (w.actual ->> 'startUtc')::timestamptz end,
    w.completed_at, (w.date + time '12:00') at time zone 'utc');
$$;

/** A player's hidden rating in a sport at a moment: the race points they'd likely bring to a weekend (mmrOf in js/core/bluff.js). */
create or replace function public.bluff_mmr(p_user uuid, p_leg text, p_at timestamptz) returns numeric language sql stable security definer set search_path = public as $$
  with r as (select public.bluff_rules() -> 'mmr' as m, public.bluff_rules() as all_),
  mine as (select public.bluff_at(w) as at, public.contest_xp(w) as xp from public.workouts w, r
           where w.user_id = p_user and public.earns(w) and public.siege_sport(w.type) = p_leg
             and public.bluff_at(w) > p_at - make_interval(days => (r.m ->> 'days')::int) and public.bluff_at(w) <= p_at),
  last as (select * from mine order by at desc limit (select (m ->> 'workouts')::int from r)),
  q as (select public.bluff_sum(p_user, p_at - interval '7 days', p_at, p_leg) as rp,
               (select coalesce(sum(xp), 0) from mine where at > p_at - interval '7 days') as xp7,
               (select coalesce(sum(xp), 0) from last) as xp, (select min(at) from last) as first)
  select round(greatest((r.all_ ->> 'minCall')::numeric, least((r.all_ ->> 'maxCall')::numeric,
      case when q.rp > 0 then (r.m ->> 'recent')::numeric * q.rp * 3 / 7 + (1 - (r.m ->> 'recent')::numeric) * l.est else l.est end)), 1)
  from q, r, lateral (select coalesce(q.xp / greatest(2, extract(epoch from p_at - q.first) / 604800), 0)
      * case when q.xp7 >= 50 and q.rp > 0 then q.rp / q.xp7 else (r.m ->> 'ratio')::numeric end * 3 / 7 as est) l;
$$;

create or replace function public.bluff_pair(p_week date) returns void language plpgsql security definer set search_path = public as $$
declare me record; foe record; has_foe boolean; per int; rid bigint; go timestamptz := public.bluff_go(p_week); boss record; b jsonb; k text; c int; i int; t text; pool jsonb;
  m jsonb := public.bluff_rules() -> 'mmr'; x record;
begin
  insert into public.bluff_weeks (week) values (p_week) on conflict do nothing;
  if not found then return; end if;
  -- every club with a caller: how many race (its queue, or 9, 6 or 3 as its callers allow; fewer race as they are) and their summed rating
  with n as (select y.club_id, count(*)::int as n, (select cl.race_size from public.clubs cl where cl.id = y.club_id) as pref
             from public.bluff_calls y where y.week = p_week and y.club_id is not null group by y.club_id),
  s as (select n.club_id, case when n.n >= 3 then least(coalesce(n.pref, 9), (select max(z) from unnest(array[9, 6, 3]) z where z <= n.n)) else n.n end as n from n),
  q as (select s.club_id, s.n, sum(public.bluff_mmr(y.user_id, coalesce(y.leg, 'run'), go)) as mmr
        from s cross join lateral (select z.user_id, z.leg from public.bluff_calls z where z.week = p_week and z.club_id = s.club_id order by z.at, z.user_id limit s.n) y
        group by s.club_id, s.n)
  select coalesce(jsonb_agg(jsonb_build_object('club', q.club_id, 'n', q.n, 'mmr', q.mmr)), '[]'::jsonb) into pool from q;
  loop
    select p.* into me from jsonb_to_recordset(pool) as p(club bigint, n int, mmr numeric) order by p.n desc, p.mmr desc, p.club limit 1;
    exit when not found;
    -- the same size, the nearest rating, never more than half again apart
    select p.* into foe from jsonb_to_recordset(pool) as p(club bigint, n int, mmr numeric)
      where p.club <> me.club and p.n = me.n and p.n >= 3
        and greatest(p.mmr, me.mmr) <= (m ->> 'band')::numeric * least(p.mmr, me.mmr) + (m ->> 'slack')::numeric * p.n
      order by abs(p.mmr - me.mmr), p.club limit 1;
    has_foe := found;
    per := me.n;
    select coalesce(jsonb_agg(e), '[]'::jsonb) into pool from jsonb_array_elements(pool) e where (e ->> 'club')::bigint <> me.club and (not has_foe or (e ->> 'club')::bigint <> foe.club);
    insert into public.bluff_races (week, size, club_a, club_b, mmr) values (p_week, per, me.club, case when has_foe then foe.club end,
      jsonb_build_object('a', me.mmr, 'b', case when has_foe then foe.mmr end)) returning id into rid;
    update public.bluff_calls z set race_id = rid, side = case when z.club_id = me.club then 'a' else 'b' end, spot = case when s.r <= per then 'in' else 'reserve' end
      from (select y.user_id, row_number() over (partition by y.club_id order by y.at, y.user_id) as r from public.bluff_calls y
            where y.week = p_week and (y.club_id = me.club or (has_foe and y.club_id = foe.club))) s
      where z.week = p_week and z.user_id = s.user_id;
    continue when has_foe;
    -- the bosses: one for each racer, as good as that racer is likely to be
    b := '[]'; i := 0;
    for boss in select s.id from public.siege_bosses s where s.n < 12 order by md5(rid || ':' || s.id) limit per loop
      select y.call, coalesce(y.leg, 'run') as leg, public.bluff_mmr(y.user_id, coalesce(y.leg, 'run'), go) as r into x
        from public.bluff_calls y where y.race_id = rid and y.spot = 'in' order by y.at, y.user_id offset i limit 1;
      c := least(90, greatest(3, round(x.call * (0.85 + 0.3 * random()))))::int;
      b := b || jsonb_build_object('key', 'bot:' || boss.id, 'leg', x.leg, 'call', c, 'total', round((x.r * (0.85 + 0.3 * random()))::numeric, 1));
      i := i + 1;
    end loop;
    update public.bluff_races set bots = b where id = rid;
    -- the bosses' boxes: a banana or a gel each, from Saturday morning on
    for i in 0 .. per - 1 loop
      k := b -> i ->> 'key'; t := null;
      if per > 1 and random() < 0.5 then
        insert into public.bluff_items values (rid, k, 'gel', b -> ((i + 1) % per) ->> 'key', go + make_interval(hours => 32 + i * 3)) on conflict do nothing;
      else
        select y.user_id::text into t from public.bluff_calls y where y.race_id = rid and y.spot = 'in'
          and not exists (select 1 from public.bluff_items z where z.race_id = rid and z.kind = 'banana' and z.target = y.user_id::text) order by random() limit 1;
        if t is not null then insert into public.bluff_items values (rid, k, 'banana', t, go + make_interval(hours => 32 + i * 3)) on conflict do nothing; end if;
      end if;
    end loop;
  end loop;
end $$;

/** A settled race moves both clubs' league points, once. */
create or replace function public.bluff_league(p_race bigint) returns void language plpgsql security definer set search_path = public as $$
declare r public.bluff_races; l jsonb := public.bluff_rules() -> 'league'; k numeric; side text; cid bigint; d int;
begin
  update public.bluff_races set league_done = true where id = p_race and not league_done and result is not null returning * into r;
  if not found then return; end if;
  k := case when r.club_b is null then (l ->> 'boss')::numeric else 1 end;
  foreach side in array array['a', 'b'] loop
    cid := case when side = 'a' then r.club_a else r.club_b end;
    continue when cid is null;
    d := round(k * case when r.result ->> 'winner' = 'tie' then (l ->> 'tie')::int when r.result ->> 'winner' = side then (l ->> 'win')::int else (l ->> 'loss')::int end);
    insert into public.club_league (club_id) values (cid) on conflict do nothing;
    update public.club_league set points = greatest(0, points + d),
      wins = wins + (r.result ->> 'winner' = side)::int, ties = ties + (r.result ->> 'winner' = 'tie')::int,
      losses = losses + (r.result ->> 'winner' not in ('tie', side))::int where club_id = cid;
  end loop;
end $$;

/** The owner picks the club's queue: 3, 6 or 9 (null: as many as call). */
create or replace function public.bluff_size(p_size int) returns json language plpgsql security definer set search_path = public as $$
declare cid bigint := public.my_club_id();
begin
  if auth.uid() is null then raise exception 'bluff:auth' using errcode = '42501'; end if;
  if cid is null then raise exception 'bluff:club' using errcode = '22023'; end if;
  if not exists (select 1 from public.club_members where club_id = cid and user_id = auth.uid() and left_at is null and role = 'owner') then raise exception 'bluff:owner' using errcode = '42501'; end if;
  if p_size is not null and p_size not in (3, 6, 9) then raise exception 'bluff:range' using errcode = '22023'; end if;
  update public.clubs set race_size = p_size where id = cid;
  return public.bluff_state();
end $$;

/** Swaps pieces of a live function's code; every piece must be there. */
create or replace function pg_temp.patch(p_fn regprocedure, p_done text, p_old text[], p_new text[]) returns void language plpgsql as $$
declare d text := replace(pg_get_functiondef(p_fn), E'\r', ''); i int;
begin
  if position(p_done in d) > 0 then return; end if;
  for i in 1 .. array_length(p_old, 1) loop
    if position(p_old[i] in d) = 0 then raise exception '%: not found: %', p_fn, p_old[i]; end if;
    d := replace(d, p_old[i], p_new[i]);
  end loop;
  execute d;
end $$;
select pg_temp.patch('public.bluff_roll()'::regprocedure, 'bluff_league', array['perform public.bluff_settle(r); end loop;'], array['perform public.bluff_settle(r); perform public.bluff_league(r.id); end loop;']);
-- on call day the club says its queue, and whether you may change it
select pg_temp.patch('public.bluff_state()'::regprocedure, 'race_size',
  array[$x$'club', (select json_build_object('id', c.id, 'name', c.name, 'crest', c.crest) from public.clubs c where c.id = cid),$x$],
  array[$x$'club', (select json_build_object('id', c.id, 'name', c.name, 'crest', c.crest, 'size', c.race_size,
          'owner', exists (select 1 from public.club_members o where o.club_id = c.id and o.user_id = uid and o.left_at is null and o.role = 'owner')) from public.clubs c where c.id = cid),$x$]);

revoke all on function public.bluff_at(public.workouts), public.bluff_mmr(uuid, text, timestamptz), public.bluff_pair(date), public.bluff_league(bigint) from public, anon, authenticated;
revoke all on function public.bluff_size(int) from public, anon, authenticated;
grant execute on function public.bluff_size(int) to authenticated;
