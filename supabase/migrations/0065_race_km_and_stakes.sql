-- 0065_race_km_and_stakes.sql
-- 1. The club race in km: you pick your sport, call your km in it, and only that sport counts. A call is still kept in
--    race points. The lowest call is per sport. On the course is whoever of each club trained last. Both clubs' points
--    are shown, rounded like the gap (0064).

drop function if exists public.bluff_sum(uuid, timestamptz, timestamptz);
create or replace function public.bluff_sum(p_user uuid, p_from timestamptz, p_to timestamptz, p_leg text) returns numeric language sql stable security definer set search_path = public as $$
  select coalesce(sum(least((public.bluff_rules() ->> 'dayCap')::numeric, d.s)), 0)
  from (select sum(c.wkm) as s from public.siege_counted(p_user, p_from, p_to) c where c.sport = p_leg group by (c.at at time zone 'utc')::date) d;
$$;
/** The lowest you can call in a sport: 90% of your pace in it over the 7 days before call day, for three days. */
drop function if exists public.bluff_floor(uuid);
create or replace function public.bluff_floor(p_user uuid, p_leg text) returns int language sql stable security definer set search_path = public as $$
  select greatest((r ->> 'minCall')::int, least((r ->> 'maxFloor')::int,
    ceil(public.bluff_sum(p_user, g - interval '8 days', g - interval '1 day', p_leg) * 3 / 7 * (r ->> 'floor')::numeric)::int))
  from (select public.bluff_rules() as r, public.bluff_go(public.bluff_week(public.bluff_now())) as g) x;
$$;
create or replace function public.bluff_points(p_race public.bluff_races, p_key text, p_at timestamptz) returns numeric language plpgsql stable security definer set search_path = public as $$
declare g timestamptz := public.bluff_go(p_race.week);
begin
  if p_key like 'bot:%' then
    return coalesce((select (b ->> 'total')::numeric from jsonb_array_elements(p_race.bots) b where b ->> 'key' = p_key), 0)
      * greatest(0, least(1, extract(epoch from p_at - g) / (68 * 3600)));
  end if;
  return public.bluff_sum(p_key::uuid, g, least(p_at, g + interval '68 hours'), coalesce((select c.leg from public.bluff_calls c where c.week = p_race.week and c.user_id = p_key::uuid), 'run'));
end $$;
/** Who of a side is on the course: whoever trained last (nobody yet: null); the bosses take turns. */
create or replace function public.bluff_on(p_race public.bluff_races, p_side text, p_at timestamptz) returns text language sql stable security definer set search_path = public as $$
  select case when p_side = 'b' and jsonb_array_length(p_race.bots) > 0
    then p_race.bots -> least(jsonb_array_length(p_race.bots) - 1, greatest(0, floor(extract(epoch from p_at - g) / (68 * 3600) * jsonb_array_length(p_race.bots))::int)) ->> 'key'
    else (select c.user_id::text from public.bluff_calls c cross join lateral public.siege_counted(c.user_id, g, least(p_at, g + interval '68 hours')) w
          where c.race_id = p_race.id and c.side = p_side and c.spot = 'in' and w.sport = coalesce(c.leg, 'run') order by w.at desc, c.user_id limit 1) end
  from (select public.bluff_go(p_race.week) as g) x;
$$;
/** A club's points as they're shown. */
create or replace function public.bluff_round(p_points numeric, p_size int) returns numeric language sql immutable as $$
  select round(p_points / s) * s from (select case when p_size >= 3 then 2 else 5 end as s) x;
$$;

create or replace function public.bluff_call(p_call int, p_look jsonb default null, p_leg text default null) returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); w date := public.bluff_week(public.bluff_now()); cid bigint := public.my_club_id(); f int; l text;
begin
  if uid is null then raise exception 'bluff:auth' using errcode = '42501'; end if;
  if cid is null then raise exception 'bluff:club' using errcode = '22023'; end if;
  if public.bluff_phase(w, public.bluff_now()) <> 'call' then raise exception 'bluff:closed' using errcode = '22023'; end if;
  l := coalesce(case when p_leg in ('swim', 'bike', 'run') then p_leg end, (select c.leg from public.bluff_calls c where c.week = w and c.user_id = uid), 'run');
  f := public.bluff_floor(uid, l);
  if p_call is null or p_call < f or p_call > (public.bluff_rules() ->> 'maxCall')::int then raise exception 'bluff:range' using errcode = '22023'; end if;
  insert into public.bluff_calls (week, user_id, club_id, call, floor, look, leg) values (w, uid, cid, p_call, f,
      case when jsonb_typeof(p_look) = 'object' and length(p_look::text) < 900 then p_look else '{}'::jsonb end, l)
    on conflict (week, user_id) do update set call = excluded.call, floor = excluded.floor, club_id = excluded.club_id, look = excluded.look, leg = excluded.leg;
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
select pg_temp.patch('public.bluff_pair(date)'::regprocedure, $x$'leg'$x$, array[$x$'bot:' || boss.id, 'call', c,$x$], array[$x$'bot:' || boss.id, 'leg', (array['run', 'swim', 'bike'])[1 + i % 3], 'call', c,$x$]);
select pg_temp.patch('public.bluff_settle(public.bluff_races)'::regprocedure, $x$'sum'$x$, array[$x$jsonb_build_object('winner', win,$x$], array[$x$jsonb_build_object('winner', win, 'sum', public.bluff_round(a, p_race.size),$x$]);
select pg_temp.patch('public.bluff_state()'::regprocedure, 'bluff_on',
  array[$x$'floor', coalesce(mine.floor, public.bluff_floor(uid))$x$, $x$(b ->> 'call')::int, null, 'in'$x$, $x$'call', mine.call, 'points'$x$,
    $x$'bots', s.side = 'b' and jsonb_array_length(r.bots) > 0,$x$],
  array[$x$'floors', (select json_object_agg(l, public.bluff_floor(uid, l)) from unnest(array['swim', 'bike', 'run']) l)$x$, $x$(b ->> 'call')::int, b ->> 'leg', 'in'$x$, $x$'call', mine.call, 'leg', mine.leg, 'points'$x$,
    $x$'bots', s.side = 'b' and jsonb_array_length(r.bots) > 0,
        'on', case when ph = 'race' or s.side = my_side or r.result is not null then public.bluff_on(r, s.side, t) end,
        'pts', case when r.result is not null then (select case when s.side = 'a' then greatest(q.n, q.g) else greatest(0, q.n - q.g) end from (select (r.result ->> 'sum')::numeric as n, (r.result ->> 'gap')::numeric as g) q)
          when ph = 'race' or s.side = my_side then (select case when s.side = 'a' or ph <> 'race' then greatest(public.bluff_round(case when ph = 'race' then q.a else q.mine end, r.size), case when ph = 'race' then q.g else 0 end)
              else greatest(0, public.bluff_round(q.a, r.size) - q.g) end
            from (select sum(x.p) filter (where x.side = 'a') as a, coalesce(sum(x.p) filter (where x.side = s.side), 0) as mine,
                    public.bluff_gap(coalesce(sum(x.p) filter (where x.side = 'a'), 0) - coalesce(sum(x.p) filter (where x.side = 'b'), 0), r.size) as g
                  from (select l.side, public.bluff_points(r, l.key, t) as p from public.bluff_lineup(r) l) x) q) end,$x$]);
revoke all on function public.bluff_sum(uuid, timestamptz, timestamptz, text), public.bluff_floor(uuid, text), public.bluff_on(public.bluff_races, text, timestamptz), public.bluff_round(numeric, int) from public, anon, authenticated;

-- 2. 1v1 duels go by the most km or the fastest 5 km again. (Friends' challenges run up to 28 days, longer than Strava's
--    km last, so they stay on XP.) A duel runs 4 days at most, so it settles before its km are deleted. You see your
--    rival's km or time rounded: 2 km run, 5 km bike, 500 m swim, 30 seconds.

select pg_temp.patch('public.ranked_rules()'::regprocedure, '"distance"', array['"windows":[1,3,7]', '"kinds":{"xp":["run","bike","swim"],"sessions":["run","bike","swim"]}'],
  array['"windows":[1,2,4]', '"kinds":{"distance":["run","bike","swim"],"fastest":["run"]}']);
create or replace function public.match_rules() returns jsonb language sql immutable set search_path = public as $$
  select '{"days":2,"near":300,"widenPerHour":100,"idleHours":24,"draws":{"run":[{"kind":"distance"},{"kind":"fastest","params":{"dist":"5k"}}],"bike":[{"kind":"distance"}],"swim":[{"kind":"distance"}]}}'::jsonb;
$$;
select pg_temp.patch('public.challenge_capped(public.challenges, uuid, boolean)'::regprocedure, $x$c.visibility = 'ranked'$x$, array['ceil_ := greatest(floor_,'], array[$x$ceil_ := case when c.visibility = 'ranked' then 1e12 else 0 end; ceil_ := greatest(ceil_, floor_,$x$]);

/** Your started duels of the last two weeks: your own score, your rival's rounded, and who's ahead (1 you, -1 them). */
create or replace function public.ranked_rivals() returns table (challenge_id uuid, mine bigint, theirs bigint, ahead int) language sql stable security definer set search_path = public as $$
  select d.id, d.a, round(d.b::numeric / d.step)::bigint * d.step, case when d.a is null and d.b is null then 0 when d.b is null then 1 when d.a is null then -1 else sign(case when d.kind = 'fastest' then d.b - d.a else d.a - d.b end)::int end
  from (select c.id, c.kind, case when c.kind = 'fastest' then 30 else case c.sport when 'run' then 200 when 'bike' then 500 else 50 end end as step,
          case when r.challenge_id is null then (select s.score from public.challenge_score(c, me.user_id) s) else (select (x ->> 'score')::bigint from jsonb_array_elements(r.rows) x where x ->> 'user' = me.user_id::text) end as a,
          case when r.challenge_id is null then (select s.score from public.challenge_score(c, foe.user_id) s) else (select (x ->> 'score')::bigint from jsonb_array_elements(r.rows) x where x ->> 'user' = foe.user_id::text) end as b
        from public.challenges c
        join public.challenge_participants me on me.challenge_id = c.id and me.user_id = auth.uid() and me.status = 'joined'
        join public.challenge_participants foe on foe.challenge_id = c.id and foe.user_id <> auth.uid() and foe.status = 'joined'
        left join public.challenge_results r on r.challenge_id = c.id
        where c.visibility = 'ranked' and c.kind in ('distance', 'fastest') and c.state <> 'cancelled' and c.starts_on <= current_date and c.ends_on > current_date - 14) d;
$$;
revoke all on function public.ranked_rivals() from public, anon;
grant execute on function public.ranked_rivals() to authenticated;
