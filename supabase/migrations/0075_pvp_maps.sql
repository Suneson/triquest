-- 0075: the club race's maps (js/core/bluff-maps.js, MOSKE APP/PVP-PLAN.md). Every race of a weekend runs on the same
-- map, a week each in turn: Dark Forest, Summit Pass, Blizzard Ridge, the village. Each bends one rule:
--   forest    nobody sees the other club's km all weekend
--   summit    only who's ahead: the gap as -1, 0 or 1, no bars, no numbers
--   blizzard  two storms of 3 h, told on Friday; what the other club does in a storm shows when it ends
-- bluff_state() sends the map and the storms, and hides by them.

create or replace function public.bluff_rules() returns jsonb language sql immutable as $$
  select '{"dayCap":30,"minCall":3,"maxCall":90,"maxFloor":60,"floor":0.9,"made":0.1,"jump":0.1,"slip":0.2,"gel":0.05,"sizes":[9,6,3,2,1],"queues":[3,6,9],"road":1.2,"win":150,"kept":50,"emotes":["laugh","doubt","shh","flex","banana","gg"],"mmr":{"workouts":20,"days":42,"ratio":0.1,"recent":0.5,"band":1.5,"slack":3},"league":{"win":30,"tie":10,"loss":-20,"div":20,"divUp":5},"maps":{"order":["forest","summit","blizzard","village"],"from":"2026-12-11","storms":2,"hours":3}}'::jsonb
$$;

/** The map of a round (its Friday). */
create or replace function public.bluff_map(p_week date) returns text language sql stable set search_path = public as $$
  select case when n < 0 then 'village' else (select array_agg(x) from jsonb_array_elements_text(m -> 'order') x)[n % jsonb_array_length(m -> 'order') + 1] end
  from (select public.bluff_rules() -> 'maps' as m) r, lateral (select ((p_week - (m ->> 'from')::date) / 7) as n) y;
$$;
/** Blizzard Ridge's storms: [[from, to], ...] hours after Friday 00:00 UTC; none on the other maps. */
create or replace function public.bluff_storms(p_week date) returns jsonb language sql stable set search_path = public as $$
  select case when public.bluff_map(p_week) <> 'blizzard' then '[]'::jsonb
    else jsonb_build_array(jsonb_build_array(a, a + h), jsonb_build_array(b, b + h)) end
  from (select ((p_week - (m ->> 'from')::date) / 7) as n, (m ->> 'hours')::int as h from (select public.bluff_rules() -> 'maps' as m) r) y,
  lateral (select 8 + (n * 5) % 13 as a, 30 + (n * 7) % 19 as b) z;
$$;
/** Up to when the other club's km show at `p_at`: in a storm, its start. */
create or replace function public.bluff_seen_at(p_week date, p_at timestamptz) returns timestamptz language sql stable set search_path = public as $$
  select coalesce((select g + make_interval(hours => (s ->> 0)::int) from jsonb_array_elements(public.bluff_storms(p_week)) s
    where p_at >= g + make_interval(hours => (s ->> 0)::int) and p_at < g + make_interval(hours => (s ->> 1)::int) limit 1), p_at)
  from (select public.bluff_go(p_week) as g) x;
$$;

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
-- `see`: the other club's numbers show; `tv`: up to when. In order: the gap first, then every other "ph = 'race'" that
-- shows the other club, then back to how it was for the box
select pg_temp.patch('public.bluff_state()'::regprocedure, 'bluff_seen_at',
  array[
    $x$mine public.bluff_calls;$x$,
    $x$ph := public.bluff_phase(w, t); go := public.bluff_go(w);$x$,
    $x$return json_build_object('now', t, 'go', go, 'phase', ph,$x$,
    $x$when ph = 'race' then (select public.bluff_gap(coalesce(sum(public.bluff_points(r, l.key, t) * case when l.side = my_side then 1 else -1 end), 0), r.size) from public.bluff_lineup(r) l) end$x$,
    $x$ph = 'race'$x$, $x$ph <> 'race'$x$,
    $x$'box', see and$x$, $x$@RACE@$x$,
    $x$public.bluff_points(r, l.key, t)$x$, $x$public.bluff_points(r, z.key, t)$x$, $x$public.bluff_on(r, s.side, t)$x$],
  array[
    $x$mine public.bluff_calls; mp text := public.bluff_map(w); see boolean; tv timestamptz;$x$,
    $x$ph := public.bluff_phase(w, t); go := public.bluff_go(w); see := @RACE@ and mp not in ('forest', 'summit'); tv := public.bluff_seen_at(w, t);$x$,
    $x$return json_build_object('now', t, 'go', go, 'phase', ph, 'map', mp, 'storms', case when ph <> 'call' then public.bluff_storms(w) end,$x$,
    $x$when (@RACE@ and mp <> 'forest') then (select case when mp = 'summit' then sign(q.g) else q.g end from (select public.bluff_gap(coalesce(sum(public.bluff_points(r, l.key, t) * case when l.side = my_side then 1 else -1 end), 0), r.size) as g from public.bluff_lineup(r) l) q) end$x$,
    $x$see$x$, $x$not see$x$,
    $x$'box', ph = 'race' and$x$, $x$ph = 'race'$x$,
    $x$public.bluff_points(r, l.key, case when l.side = my_side then t else tv end)$x$,
    $x$public.bluff_points(r, z.key, case when s.side = my_side then t else tv end)$x$,
    $x$public.bluff_on(r, s.side, case when s.side = my_side then t else tv end)$x$]);
