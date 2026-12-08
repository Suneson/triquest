-- 0064_relay_race.sql: the club race is a triathlon relay (js/core/bluff.js relay()). You say which part you'd like to be
-- seen in, swim, bike or run: any training counts. And the screen says how far apart the clubs are.
--
-- What another player's phone gets about you is still no km, sport, time or points, only how many quarters of your call
-- you've done (hidden in the fog). The clubs' gap is rounded up to 2 points, or 5 when fewer than three race a side. The
-- bosses' points are nobody's: they're shown.

alter table public.bluff_calls add column if not exists leg text check (leg in ('swim', 'bike', 'run'));

/** The gap between two clubs as it's shown: rounded up, so nobody's workout can be read from it. */
create or replace function public.bluff_gap(p_gap numeric, p_size int) returns numeric language sql immutable as $$
  select sign(p_gap) * ceil(abs(round(p_gap, 1)) / s) * s from (select case when p_size >= 3 then 2 else 5 end as s) x;
$$;

drop function if exists public.bluff_call(int, jsonb);
create or replace function public.bluff_call(p_call int, p_look jsonb default null, p_leg text default null) returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); w date := public.bluff_week(public.bluff_now()); cid bigint := public.my_club_id(); f int;
begin
  if uid is null then raise exception 'bluff:auth' using errcode = '42501'; end if;
  if cid is null then raise exception 'bluff:club' using errcode = '22023'; end if;
  if public.bluff_phase(w, public.bluff_now()) <> 'call' then raise exception 'bluff:closed' using errcode = '22023'; end if;
  f := coalesce((select c.floor from public.bluff_calls c where c.week = w and c.user_id = uid), public.bluff_floor(uid));
  if p_call is null or p_call < f or p_call > (public.bluff_rules() ->> 'maxCall')::int then raise exception 'bluff:range' using errcode = '22023'; end if;
  insert into public.bluff_calls (week, user_id, club_id, call, floor, look, leg) values (w, uid, cid, p_call, f,
      case when jsonb_typeof(p_look) = 'object' and length(p_look::text) < 900 then p_look else '{}'::jsonb end, case when p_leg in ('swim', 'bike', 'run') then p_leg end)
    on conflict (week, user_id) do update set call = excluded.call, club_id = excluded.club_id, look = excluded.look, leg = coalesce(excluded.leg, bluff_calls.leg);
  return public.bluff_state();
end $$;
revoke all on function public.bluff_call(int, jsonb, text) from public, anon, authenticated;
grant execute on function public.bluff_call(int, jsonb, text) to authenticated;

do $$
declare d text; a text;
begin
  d := replace(pg_get_functiondef('public.bluff_state()'::regprocedure), E'\r', '');
  if position('bluff_gap' in d) = 0 then
    foreach a in array array[$x$'me', json_build_object('key', uid, 'call', mine.call, 'floor'$x$, $x$'end', r.result -> 'players' -> z.key)$x$, $x$c.call, c.spot, c.emote,$x$, $x$(b ->> 'call')::int, 'in', null, null, null, 0$x$, $x$'size', r.size, 'teams', teams,$x$] loop
      if position(a in d) = 0 then raise exception 'bluff_state: not found: %', a; end if;
    end loop;
    d := replace(d, $x$'me', json_build_object('key', uid, 'call', mine.call, 'floor'$x$, $x$'me', json_build_object('key', uid, 'call', mine.call, 'leg', mine.leg, 'floor'$x$);
    d := replace(d, $x$'end', r.result -> 'players' -> z.key)$x$, $x$'end', r.result -> 'players' -> z.key, 'leg', z.leg,
              'points', case when z.key like 'bot:%' and (ph = 'race' or r.result is not null) then round(public.bluff_points(r, z.key, t), 1) end,
              'part', case when z.spot = 'in' and (ph = 'race' or s.side = my_side or r.result is not null) then floor(4 * least(1, public.bluff_points(r, z.key, t) / z.call)) / 4 end)$x$);
    d := replace(d, $x$c.call, c.spot, c.emote,$x$, $x$c.call, c.leg, c.spot, c.emote,$x$);
    d := replace(d, $x$(b ->> 'call')::int, 'in', null, null, null, 0$x$, $x$(b ->> 'call')::int, null, 'in', null, null, null, 0$x$);
    d := replace(d, $x$'size', r.size, 'teams', teams,$x$, $x$'size', r.size, 'teams', teams,
        'gap', case when r.result is not null then (r.result ->> 'gap')::numeric * case when my_side = 'a' then 1 else -1 end
          when ph = 'race' then (select public.bluff_gap(coalesce(sum(public.bluff_points(r, l.key, t) * case when l.side = my_side then 1 else -1 end), 0), r.size) from public.bluff_lineup(r) l) end,$x$);
    execute d;
  end if;
  d := replace(pg_get_functiondef('public.bluff_settle(public.bluff_races)'::regprocedure), E'\r', ''); a := $x$jsonb_build_object('winner', win,$x$;
  if position('bluff_gap' in d) = 0 then
    if position(a in d) = 0 then raise exception 'bluff_settle: not found'; end if;
    execute replace(d, a, $x$jsonb_build_object('winner', win, 'gap', public.bluff_gap(case when win = 'tie' then 0 else a - b end, p_race.size),$x$);
  end if;
end $$;
revoke all on function public.bluff_gap(numeric, int) from public, anon, authenticated;
