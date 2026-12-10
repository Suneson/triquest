-- 0079_race_multisport.sql: the club race with any mix of sports (js/core/bluff.js legsOf, floorFor, splitOf).
--
-- You tick one, two or all three of swim, bike and run and call your weekend in them; everything you ticked counts, in
-- points (1 km run = 3 km ride = 333 m swim, at most 30 a day all told). `leg` stays: your main sport, the one you race in
-- 3D. A call from before has legs null and counts its one leg, as it did.

alter table public.bluff_calls add column if not exists legs text[]
  check (legs is null or (cardinality(legs) between 1 and 3 and legs <@ array['swim', 'bike', 'run']));

/** A call's sports: its legs, or its one leg. */
create or replace function public.bluff_legs(p_legs text[], p_leg text) returns text[] language sql immutable as $$
  select coalesce(case when cardinality(p_legs) > 0 then p_legs end, array[coalesce(p_leg, 'run')]);
$$;

/** Points in any of these sports, at most dayCap a day. */
create or replace function public.bluff_sum(p_user uuid, p_from timestamptz, p_to timestamptz, p_legs text[]) returns numeric language sql stable security definer set search_path = public as $$
  select coalesce(sum(least((public.bluff_rules() ->> 'dayCap')::numeric, d.s)), 0)
  from (select sum(c.wkm) as s from public.siege_counted(p_user, p_from, p_to) c where c.sport = any(p_legs) group by (c.at at time zone 'utc')::date) d;
$$;
/** The lowest you can call in these sports: 90% of your pace in them over the 7 days before call day, for three days. */
create or replace function public.bluff_floor(p_user uuid, p_legs text[]) returns int language sql stable security definer set search_path = public as $$
  select greatest((r ->> 'minCall')::int, least((r ->> 'maxFloor')::int,
    ceil(public.bluff_sum(p_user, g - interval '8 days', g - interval '1 day', p_legs) * 3 / 7 * (r ->> 'floor')::numeric)::int))
  from (select public.bluff_rules() as r, public.bluff_go(public.bluff_week(public.bluff_now())) as g) x;
$$;
/** Your floor in every mix, keyed by the sports in race order joined with '+': swim, bike, run, swim+bike, ... */
create or replace function public.bluff_floors(p_user uuid) returns json language sql stable security definer set search_path = public as $$
  select json_object_agg(array_to_string(m.l, '+'), public.bluff_floor(p_user, m.l))
  from (values (array['swim']), (array['bike']), (array['run']), (array['swim', 'bike']), (array['swim', 'run']), (array['bike', 'run']), (array['swim', 'bike', 'run'])) m(l);
$$;
/** A hidden rating over several sports: the sum of each one's, at most maxCall. */
create or replace function public.bluff_mmr(p_user uuid, p_legs text[], p_at timestamptz) returns numeric language sql stable security definer set search_path = public as $$
  select least((public.bluff_rules() ->> 'maxCall')::numeric, coalesce(sum(public.bluff_mmr(p_user, l, p_at)), 0)) from unnest(p_legs) l;
$$;
/** Each sport's share of a racer's points so far, in tenths; null for one sport, a boss, or nothing yet. */
create or replace function public.bluff_split(p_race public.bluff_races, p_key text, p_at timestamptz) returns json language plpgsql stable security definer set search_path = public as $$
declare l text[]; g timestamptz := public.bluff_go(p_race.week); out json;
begin
  if p_key like 'bot:%' then return null; end if;
  select public.bluff_legs(c.legs, c.leg) into l from public.bluff_calls c where c.week = p_race.week and c.user_id = p_key::uuid;
  if cardinality(l) is distinct from 2 and cardinality(l) is distinct from 3 then return null; end if;
  select json_object_agg(w.sport, round(w.s / nullif(t.s, 0), 1)) into out
  from (select x.sport, sum(x.wkm) as s from public.siege_counted(p_key::uuid, g, least(p_at, g + interval '68 hours')) x where x.sport = any(l) group by x.sport) w,
       (select sum(x.wkm) as s from public.siege_counted(p_key::uuid, g, least(p_at, g + interval '68 hours')) x where x.sport = any(l)) t
  where t.s > 0;
  return out;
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

-- everything that counted your one leg counts any of your sports
select pg_temp.patch('public.bluff_points(public.bluff_races, text, timestamptz)'::regprocedure, 'bluff_legs(',
  array[$x$coalesce((select c.leg from public.bluff_calls c where c.week = p_race.week and c.user_id = p_key::uuid), 'run'))$x$],
  array[$x$coalesce((select public.bluff_legs(c.legs, c.leg) from public.bluff_calls c where c.week = p_race.week and c.user_id = p_key::uuid), array['run']))$x$]);
select pg_temp.patch('public.bluff_on(public.bluff_races, text, timestamptz)'::regprocedure, 'bluff_legs(',
  array[$x$w.sport = coalesce(c.leg, 'run')$x$], array[$x$w.sport = any(public.bluff_legs(c.legs, c.leg))$x$]);
select pg_temp.patch('public.bluff_big_alert()'::regprocedure, 'bluff_legs(',
  array[$x$coalesce(bc.leg, 'run') = w.sport$x$], array[$x$w.sport = any(public.bluff_legs(bc.legs, bc.leg))$x$]);
select pg_temp.patch('public.bluff_box(public.bluff_races, uuid, timestamptz)'::regprocedure, 'bluff_legs(',
  array[$x$c.sport = coalesce(m.leg, 'run')$x$], array[$x$c.sport = any(public.bluff_legs(m.legs, m.leg))$x$]);
select pg_temp.patch('public.bluff_extra(public.bluff_races, text, timestamptz)'::regprocedure, 'bluff_legs(',
  array[$x$la text; lb text;$x$, $x$select coalesce(leg, 'run') into la$x$, $x$select coalesce(leg, 'run') into lb$x$, $x$a.sport = la and b.sport = lb$x$],
  array[$x$la text[]; lb text[];$x$, $x$select public.bluff_legs(legs, leg) into la$x$, $x$select public.bluff_legs(legs, leg) into lb$x$, $x$a.sport = any(la) and b.sport = any(lb)$x$]);
-- clubs are paired on the rating of the sports each racer ticked
select pg_temp.patch('public.bluff_pair(date)'::regprocedure, 'bluff_legs(',
  array[$x$sum(public.bluff_mmr(y.user_id, coalesce(y.leg, 'run'), go))$x$, $x$select z.user_id, z.leg from public.bluff_calls z$x$,
        $x$public.bluff_mmr(y.user_id, coalesce(y.leg, 'run'), go) as r into x$x$],
  array[$x$sum(public.bluff_mmr(y.user_id, public.bluff_legs(y.legs, y.leg), go))$x$, $x$select z.user_id, z.leg, z.legs from public.bluff_calls z$x$,
        $x$public.bluff_mmr(y.user_id, public.bluff_legs(y.legs, y.leg), go) as r into x$x$]);

-- what the screen gets: your sports and a floor for every mix; each racer's sports and, when their bar shows, the split
select pg_temp.patch('public.bluff_state()'::regprocedure, 'bluff_split(',
  array[$x$'leg', mine.leg, 'floors', (select json_object_agg(l, public.bluff_floor(uid, l)) from unnest(array['swim', 'bike', 'run']) l)$x$,
        $x$json_build_object('key', uid, 'call', mine.call, 'leg', mine.leg, 'points'$x$,
        $x$'leg', z.leg,$x$,
        $x$c.call, c.leg, c.spot,$x$,
        $x$(b ->> 'call')::int, b ->> 'leg', 'in'$x$],
  array[$x$'leg', mine.leg, 'legs', mine.legs, 'floors', public.bluff_floors(uid)$x$,
        $x$json_build_object('key', uid, 'call', mine.call, 'leg', mine.leg, 'legs', mine.legs, 'points'$x$,
        $x$'leg', z.leg, 'legs', z.legs,
              'split', case when z.spot = 'in' and (see or s.side = my_side or r.result is not null) then public.bluff_split(r, z.key, public.bluff_view_at(r, my_side, z.key, s.side, t)) end,$x$,
        $x$c.call, c.leg, c.legs, c.spot,$x$,
        $x$(b ->> 'call')::int, b ->> 'leg', null::text[], 'in'$x$]);

-- the call: `p_legs` the sports ticked (any order; kept in race order), `p_leg` the main one (else the first ticked)
drop function if exists public.bluff_call(int, jsonb, text);
create or replace function public.bluff_call(p_call int, p_look jsonb default null, p_leg text default null, p_legs text[] default null)
returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); w date := public.bluff_week(public.bluff_now()); cid bigint := public.my_club_id(); f int; l text; ls text[];
begin
  if uid is null then raise exception 'bluff:auth' using errcode = '42501'; end if;
  if cid is null then raise exception 'bluff:club' using errcode = '22023'; end if;
  if public.bluff_phase(w, public.bluff_now()) <> 'call' then raise exception 'bluff:closed' using errcode = '22023'; end if;
  ls := array(select s from unnest(array['swim', 'bike', 'run']) with ordinality u(s, o) where s = any(p_legs) order by o);
  if cardinality(ls) = 0 then
    l := coalesce(case when p_leg in ('swim', 'bike', 'run') then p_leg end, (select c.leg from public.bluff_calls c where c.week = w and c.user_id = uid), 'run');
    ls := case when p_leg in ('swim', 'bike', 'run') or p_legs is not null then array[l]
               else coalesce((select public.bluff_legs(c.legs, c.leg) from public.bluff_calls c where c.week = w and c.user_id = uid), array[l]) end;
  end if;
  l := case when p_leg = any(ls) then p_leg else ls[1] end;
  f := public.bluff_floor(uid, ls);
  if p_call is null or p_call < f or p_call > (public.bluff_rules() ->> 'maxCall')::int then raise exception 'bluff:range' using errcode = '22023'; end if;
  insert into public.bluff_calls (week, user_id, club_id, call, floor, look, leg, legs) values (w, uid, cid, p_call, f,
      case when jsonb_typeof(p_look) = 'object' and length(p_look::text) < 900 then p_look else '{}'::jsonb end, l, ls)
    on conflict (week, user_id) do update set call = excluded.call, floor = excluded.floor, club_id = excluded.club_id, look = excluded.look, leg = excluded.leg, legs = excluded.legs;
  return public.bluff_state();
end $$;

revoke all on function public.bluff_sum(uuid, timestamptz, timestamptz, text[]), public.bluff_floor(uuid, text[]), public.bluff_floors(uuid),
  public.bluff_mmr(uuid, text[], timestamptz), public.bluff_split(public.bluff_races, text, timestamptz) from public, anon, authenticated;
revoke all on function public.bluff_call(int, jsonb, text, text[]) from public, anon, authenticated;
grant execute on function public.bluff_call(int, jsonb, text, text[]) to authenticated;
