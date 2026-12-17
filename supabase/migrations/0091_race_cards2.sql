-- Four new race cards (js/core/bluff.js RACE.cards, rank-road.js CARD_RANK), dealt with the old ones:
--   draft:    you and a teammate, +6% each when you both made your call and trained together: same sport, starts within
--             an hour, km within 10% of each other. Checked here from the workouts; no one sees anyone's times or routes.
--   espresso: +5% of your Sunday km.
--   headwind: on a rival who hasn't made their call yet: their km above it counts half.
--   drone:    one look through the other club's fog bomb or sealed envelope, as it is right now.
-- All of it is tactics, so a club's limit (15% against a club, 30% against bosses) holds it. And a poker face now hides
-- your km from the other club too, not only your call: they can't tell how close you are until the result.

alter table public.bluff_items drop constraint if exists bluff_items_kind_check;
alter table public.bluff_items add constraint bluff_items_kind_check
  check (kind in ('banana', 'gel', 'fog', 'flare', 'poker', 'buddy', 'horn', 'envelope', 'mark', 'recall', 'relic', 'draft', 'espresso', 'headwind', 'drone'));

create or replace function public.race_rules() returns jsonb language sql immutable as $$
  select '{"queues":["run","bike","swim","tri"],"sizes":[3,6,9],"cap":{"swim":10,"bike":90,"run":30},"step":{"swim":0.5,"bike":1,"run":1},"min":{"swim":1,"bike":5,"run":3},"maxFloor":{"swim":6,"bike":60,"run":20},"floor":0.9,"made":0.1,"jump":0.1,"slip":0.2,"gel":0.05,"buddy":0.05,"mark":0.1,"tactics":{"club":0.15,"boss":0.3},"lock":4,"slice":6,"win":150,"kept":50,"nudge":{"hours":12,"perDay":3},"cards":{"deal":["espresso","draft","drone","headwind"],"draft":0.06,"window":1,"near":0.1,"espresso":0.05,"headwind":0.5}}'::jsonb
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

-- the new cards open on the ranks road like the others
select pg_temp.patch('public.rank_road_rules()'::regprocedure, '"relic":4}', '"relic":4,"espresso":1,"draft":2,"drone":2,"headwind":3}');

/** A box's hand in version 3: banana and gel, and two of every other card you've opened (no relic: no map). */
create or replace function public.race_hand(p_race bigint, p_user uuid, p_n int) returns text[] language sql stable security definer set search_path = public as $$
  select array['banana', 'gel'] || array(select d.k from (select jsonb_array_elements_text(public.bluff_rules() -> 'cards' -> 'deal') k
      union select jsonb_array_elements_text(public.race_rules() -> 'cards' -> 'deal')) d
    where d.k <> 'relic' and public.bluff_card_open(p_user, d.k) order by md5(p_race || ':' || p_user || ':' || p_n || ':' || d.k) limit 2);
$$;
select pg_temp.patch('public.race_box(public.bluff_races,uuid,timestamptz)'::regprocedure,
  $x$public.bluff_hand(p_race.id, p_user, used + 1, 'village')$x$, 'public.race_hand(p_race.id, p_user, used + 1)');

/** Whether a racer has made every call they made, by p_at. */
create or replace function public.race_made(p_race public.bluff_races, p_key text, p_at timestamptz) returns boolean language sql stable security definer set search_path = public as $$
  with c as (select public.race_fit(public.race_kms(b), p_race.sport) as k from public.bluff_calls b where b.race_id = p_race.id and b.user_id::text = p_key and p_key not like 'bot:%'),
  d as (select x.sport, sum(x.km) as km from public.siege_counted(case when p_key not like 'bot:%' then p_key::uuid end, public.bluff_go(p_race.week), least(p_at, public.bluff_go(p_race.week) + interval '68 hours')) x group by x.sport)
  select coalesce(bool_and(public.race_up(coalesce((select d.km from d where d.sport = e.key), 0), e.key) >= e.value::numeric), false)
  from c cross join jsonb_each_text(c.k) e where e.value::numeric > 0;
$$;

-- playing them
select pg_temp.patch('public.race_throw(text,text,numeric)'::regprocedure,
  $x$if p_kind in ('banana', 'mark') then$x$, $x$if p_kind in ('banana', 'mark', 'headwind') then$x$,
  $x$elsif p_kind in ('gel', 'buddy') then$x$, $x$elsif p_kind in ('gel', 'buddy', 'draft') then$x$,
  $x$elsif p_kind = 'poker' then$x$, $x$elsif p_kind = 'drone' then
    tg := other; till := t;
    if not exists (select 1 from public.bluff_items i where i.race_id = r.id and i.at <= t and t < i.until
        and ((i.kind = 'fog' and i.target = other) or (i.kind = 'envelope' and exists (select 1 from public.bluff_lineup(r) l where l.key = i.by_key and l.side = other)))) then
      raise exception 'bluff:nohide' using errcode = '22023';
    end if;
  elsif p_kind in ('poker', 'espresso') then$x$,
  $x$if p_kind in ('banana', 'gel') and exists$x$, $x$if p_kind = 'headwind' and coalesce((public.race_tally(r, null, t) -> 'players' -> tg ->> 'made')::boolean, false) then raise exception 'bluff:made' using errcode = '22023'; end if;
  if p_kind in ('banana', 'gel', 'headwind') and exists$x$);

-- the score: a headwind takes half of what's above the call, live
select pg_temp.patch('public.race_tally(public.bluff_races,text,timestamptz,boolean)'::regprocedure,
  $x$i.kind in ('banana', 'gel')$x$, $x$i.kind in ('banana', 'gel', 'headwind')$x$,
  $x$exists (select 1 from item where kind = 'gel' and target = w.key) as gel,$x$, $x$exists (select 1 from item where kind = 'gel' and target = w.key) as gel, exists (select 1 from item where kind = 'headwind' and target = w.key) as headwind,$x$,
  $x$when o.banana and p_end then -(r.rl ->> 'slip')::numeric else 0 end as pct$x$,
  $x$when o.banana and p_end then -(r.rl ->> 'slip')::numeric else 0 end
        - case when o.headwind and o.call > 0 and o.km > o.call then (r.rl -> 'cards' ->> 'headwind')::numeric * (o.km - o.call) / o.km else 0 end as pct$x$);

-- at the end: draft and espresso
select pg_temp.patch('public.race_extra(public.bluff_races,text,timestamptz)'::regprocedure,
  E'  return x;\nend', $x$  for i in select * from public.bluff_items b where b.race_id = p_race.id and b.kind = 'draft' and p_key in (b.by_key, b.target) order by b.at loop
    if public.race_made(p_race, i.by_key, p_at) and public.race_made(p_race, i.target, p_at) and exists (
        select 1 from public.siege_counted(i.by_key::uuid, i.at, till) a, public.siege_counted(i.target::uuid, i.at, till) b
        where a.sport = b.sport and a.sport = any(ls) and abs(extract(epoch from a.at - b.at)) <= (rl -> 'cards' ->> 'window')::numeric * 3600
          and abs(a.km - b.km) <= (rl -> 'cards' ->> 'near')::numeric * greatest(a.km, b.km)) then
      x := x + (rl -> 'cards' ->> 'draft')::numeric; exit;
    end if;
  end loop;
  if exists (select 1 from public.bluff_items b where b.race_id = p_race.id and b.kind = 'espresso' and b.by_key = p_key) then
    x := x + coalesce((select (rl -> 'cards' ->> 'espresso')::numeric * coalesce(sum(c.km) filter (where c.at >= public.bluff_go(p_race.week) + interval '48 hours'), 0) / nullif(sum(c.km), 0)
      from public.siege_counted(p_key::uuid, public.bluff_go(p_race.week), till) c where c.sport = any(ls)), 0);
  end if;
  return x;
end$x$);

-- a drone: the other club sees through your fog bomb and envelopes as they were when it flew, once
create or replace function public.race_seen(p_race public.bluff_races, p_viewer text, p_key text, p_side text, p_at timestamptz) returns timestamptz language sql stable security definer set search_path = public as $$
  select case when p_viewer is null or p_side = p_viewer or p_race.result is not null then p_at else least(p_at,
    public.bluff_go(p_race.week) + interval '60 hours',
    greatest(coalesce((select min(i.at) from public.bluff_items i where i.race_id = p_race.id and i.kind = 'fog' and i.target = p_side and i.at <= p_at and p_at < i.until), p_at), coalesce(dr.at, '-infinity')),
    greatest(coalesce((select min(i.at) from public.bluff_items i where i.race_id = p_race.id and i.kind = 'envelope' and i.by_key = p_key and i.at <= p_at and p_at < i.until), p_at), coalesce(dr.at, '-infinity'))) end
  from (select max(i.at) as at from public.bluff_items i where i.race_id = p_race.id and i.kind = 'drone' and i.target = p_side and i.at <= p_at) dr;
$$;

-- what shows on a racer: a draft partner, a headwind, an espresso
select pg_temp.patch('public.bluff_fx(public.bluff_races,text,timestamptz)'::regprocedure,
  $x$when 'mark' then to_jsonb(i.by_key)$x$, $x$when 'mark' then to_jsonb(i.by_key) when 'headwind' then to_jsonb(i.by_key) when 'draft' then to_jsonb(case when i.by_key = p_key then i.target else i.by_key end)$x$,
  $x$(i.kind in ('poker', 'recall') and i.by_key = p_key)$x$, $x$(i.kind in ('poker', 'recall', 'espresso') and i.by_key = p_key)$x$,
  $x$(i.kind = 'mark' and i.target = p_key)$x$, $x$(i.kind in ('mark', 'headwind') and i.target = p_key)$x$,
  $x$(i.kind = 'buddy' and p_key in (i.by_key, i.target))$x$, $x$(i.kind in ('buddy', 'draft') and p_key in (i.by_key, i.target))$x$);

-- a poker face hides your km from the other club as well as your call, till the result
select pg_temp.patch('public.race_view(public.bluff_races,text,uuid,timestamptz)'::regprocedure,
  $x$'km', y -> 'players' -> z.key -> 'km',$x$,
  $x$'km', case when s.side <> p_side and p_race.result is null and exists (select 1 from public.bluff_items i where i.race_id = p_race.id and i.kind = 'poker' and i.by_key = z.key) then null else y -> 'players' -> z.key -> 'km' end,$x$);

revoke all on function public.race_hand(bigint, uuid, int), public.race_made(public.bluff_races, text, timestamptz) from public, anon, authenticated;
