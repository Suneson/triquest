-- 0076: the club race's cards (MOSKE APP/PVP-PLAN.md). A box now deals a hand: the banana and the gel as always, and
-- two of these, the same two however often you look (bluff_hand):
--   fog       your club's km hidden from the other club for 12 h, then they land at once
--   flare     the other club's fog bomb gone, right now
--   poker     till the result the other club sees your call as ?
--   buddy     a teammate: both train within 3 h of each other, both +5% of your call
--   horn      teammates who train in the next 4 h open another box
--   envelope  your km from now stay hidden from the other club for 6, 12 or 24 h (till the fog at most)
--   mark      a rival: out-train them by the end, +10% of your call
--   recall    change your call once, up or down; everyone sees you did
--   relic     the map's rule off for your club for 6 h (Lantern, Snow plough, Rope); not in the village
-- A racer's boxes: 1 once they've trained, and 1 for each teammate's horn they answered.

create or replace function public.bluff_rules() returns jsonb language sql immutable as $$
  select '{"dayCap":30,"minCall":3,"maxCall":90,"maxFloor":60,"floor":0.9,"made":0.1,"jump":0.1,"slip":0.2,"gel":0.05,"sizes":[9,6,3,2,1],"queues":[3,6,9],"road":1.2,"win":150,"kept":50,"emotes":["laugh","doubt","shh","flex","banana","gg"],"mmr":{"workouts":20,"days":42,"ratio":0.1,"recent":0.5,"band":1.5,"slack":3},"league":{"win":30,"tie":10,"loss":-20,"div":20,"divUp":5},"maps":{"order":["forest","summit","blizzard","village"],"from":"2026-12-11","storms":2,"hours":3},"cards":{"deal":["fog","flare","poker","buddy","horn","envelope","mark","recall","relic"],"fog":12,"horn":4,"relic":6,"buddy":0.05,"together":3,"mark":0.1,"seal":[6,12,24]}}'::jsonb
$$;

alter table public.bluff_items add column if not exists n int not null default 1;
alter table public.bluff_items add column if not exists until timestamptz;
alter table public.bluff_items add column if not exists val int;
alter table public.bluff_items drop constraint if exists bluff_items_pkey;
alter table public.bluff_items add primary key (race_id, by_key, n);
alter table public.bluff_items drop constraint if exists bluff_items_race_id_kind_target_key;
alter table public.bluff_items drop constraint if exists bluff_items_kind_check;
alter table public.bluff_items add constraint bluff_items_kind_check
  check (kind in ('banana', 'gel', 'fog', 'flare', 'poker', 'buddy', 'horn', 'envelope', 'mark', 'recall', 'relic'));
create index if not exists bluff_items_target on public.bluff_items (race_id, target);

/** A box's hand: banana, gel, and two of the rest (no relic in the village). */
create or replace function public.bluff_hand(p_race bigint, p_user uuid, p_n int, p_map text) returns text[] language sql stable set search_path = public as $$
  select array['banana', 'gel'] || array(select k from jsonb_array_elements_text(public.bluff_rules() -> 'cards' -> 'deal') k
    where k <> 'relic' or p_map <> 'village' order by md5(p_race || ':' || p_user || ':' || p_n || ':' || k) limit 2);
$$;
/** The hand of the box you can open now, or null. */
create or replace function public.bluff_box(p_race public.bluff_races, p_user uuid, p_at timestamptz) returns text[] language plpgsql stable security definer set search_path = public as $$
declare m public.bluff_calls; used int; got int;
begin
  select * into m from public.bluff_calls where race_id = p_race.id and user_id = p_user;
  if m.spot is distinct from 'in' or public.bluff_phase(p_race.week, p_at) <> 'race' or public.bluff_points(p_race, p_user::text, p_at) <= 0 then return null; end if;
  select count(*) into used from public.bluff_items where race_id = p_race.id and by_key = p_user::text;
  select 1 + count(*) into got from public.bluff_items h where h.race_id = p_race.id and h.kind = 'horn' and h.target = m.side and h.by_key <> p_user::text and h.at <= p_at
    and exists (select 1 from public.siege_counted(p_user, h.at, least(p_at, h.until)) c where c.sport = coalesce(m.leg, 'run'));
  if used >= got then return null; end if;
  return public.bluff_hand(p_race.id, p_user, used + 1, public.bluff_map(p_race.week));
end $$;
/** A side's map relic is on. */
create or replace function public.bluff_relic_on(p_race public.bluff_races, p_side text, p_at timestamptz) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.bluff_items i where i.race_id = p_race.id and i.kind = 'relic' and i.target = p_side and i.at <= p_at and p_at < i.until);
$$;
/** Up to when someone on the side p_viewer sees a racer's km (p_key null: the side's): a storm, a fog bomb, an envelope hold them back. */
create or replace function public.bluff_view_at(p_race public.bluff_races, p_viewer text, p_key text, p_side text, p_at timestamptz) returns timestamptz language sql stable security definer set search_path = public as $$
  select case when p_side = p_viewer then p_at else least(
    case when public.bluff_relic_on(p_race, p_viewer, p_at) then p_at else public.bluff_seen_at(p_race.week, p_at) end,
    coalesce((select min(i.at) from public.bluff_items i where i.race_id = p_race.id and i.kind = 'fog' and i.target = p_side and i.at <= p_at and p_at < i.until), p_at),
    coalesce((select min(i.at) from public.bluff_items i where i.race_id = p_race.id and i.kind = 'envelope' and i.by_key = p_key and i.at <= p_at and p_at < i.until), p_at)) end;
$$;
/** What's on a racer, for everyone to see: poker, recall, an envelope (till), who marked them, their buddy. */
create or replace function public.bluff_fx(p_race public.bluff_races, p_key text, p_at timestamptz) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) from (
    select i.kind as k, case i.kind when 'envelope' then to_jsonb(i.until) when 'mark' then to_jsonb(i.by_key)
             when 'buddy' then to_jsonb(case when i.by_key = p_key then i.target else i.by_key end) else 'true'::jsonb end as v
    from public.bluff_items i where i.race_id = p_race.id and i.at <= p_at
      and ((i.kind in ('poker', 'recall') and i.by_key = p_key) or (i.kind = 'envelope' and i.by_key = p_key and p_at < i.until)
        or (i.kind = 'mark' and i.target = p_key) or (i.kind = 'buddy' and p_key in (i.by_key, i.target)))) x;
$$;
/** What's on a side: its fog bomb (everyone sees it), its relic and horn (only that side): till when. */
create or replace function public.bluff_side_fx(p_race public.bluff_races, p_side text, p_mine boolean, p_at timestamptz) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(i.kind, i.until), '{}'::jsonb) from public.bluff_items i
  where i.race_id = p_race.id and i.target = p_side and i.kind in ('fog', 'relic', 'horn') and (p_mine or i.kind = 'fog') and i.at <= p_at and p_at < i.until;
$$;
/** A racer's extra at the end, as a share of their call: a buddy who trained with them, a rival they out-trained. */
create or replace function public.bluff_extra(p_race public.bluff_races, p_key text, p_at timestamptz) returns numeric language plpgsql stable security definer set search_path = public as $$
declare c jsonb := public.bluff_rules() -> 'cards'; x numeric := 0; i record; till timestamptz := least(p_at, public.bluff_go(p_race.week) + interval '68 hours'); la text; lb text;
begin
  if p_key like 'bot:%' then return 0; end if;
  for i in select * from public.bluff_items b where b.race_id = p_race.id and b.kind = 'buddy' and p_key in (b.by_key, b.target) order by b.at loop
    select coalesce(leg, 'run') into la from public.bluff_calls where race_id = p_race.id and user_id = i.by_key::uuid;
    select coalesce(leg, 'run') into lb from public.bluff_calls where race_id = p_race.id and user_id = i.target::uuid;
    if exists (select 1 from public.siege_counted(i.by_key::uuid, i.at, till) a, public.siege_counted(i.target::uuid, i.at, till) b
               where a.sport = la and b.sport = lb and abs(extract(epoch from a.at - b.at)) <= (c ->> 'together')::numeric * 3600) then
      x := x + (c ->> 'buddy')::numeric; exit;
    end if;
  end loop;
  for i in select * from public.bluff_items b where b.race_id = p_race.id and b.kind = 'mark' and b.by_key = p_key loop
    if public.bluff_points(p_race, p_key, p_at) > public.bluff_points(p_race, i.target, p_at) then x := x + (c ->> 'mark')::numeric; end if;
  end loop;
  return x;
end $$;

drop function if exists public.bluff_throw(text, text);
create or replace function public.bluff_throw(p_kind text, p_target text default null, p_value int default null) returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); t timestamptz := public.bluff_now(); w date := public.bluff_week(t); m public.bluff_calls; r public.bluff_races; s text; hand text[]; n int;
  other text; c jsonb := public.bluff_rules() -> 'cards'; till timestamptz; v int; tg text := p_target;
begin
  if uid is null then raise exception 'bluff:auth' using errcode = '42501'; end if;
  perform public.bluff_roll();
  select * into m from public.bluff_calls where week = w and user_id = uid;
  if m.race_id is null then raise exception 'bluff:out' using errcode = '22023'; end if;
  if public.bluff_phase(w, t) <> 'race' then raise exception 'bluff:fog' using errcode = '22023'; end if;
  select * into r from public.bluff_races where id = m.race_id for update;
  if m.spot <> 'in' or public.bluff_points(r, uid::text, t) <= 0 then raise exception 'bluff:nobox' using errcode = '22023'; end if;
  hand := public.bluff_box(r, uid, t);
  if hand is null then raise exception 'bluff:used' using errcode = '22023'; end if;
  if p_kind is null or not (p_kind = any (hand)) then raise exception 'bluff:target' using errcode = '22023'; end if;
  other := case m.side when 'a' then 'b' else 'a' end;
  select l.side into s from public.bluff_lineup(r) l where l.key = p_target;
  if p_kind in ('banana', 'mark') then
    if s is distinct from other then raise exception 'bluff:target' using errcode = '22023'; end if;
  elsif p_kind in ('gel', 'buddy') then
    if s is distinct from m.side or p_target = uid::text then raise exception 'bluff:target' using errcode = '22023'; end if;
  elsif p_kind = 'fog' then
    tg := m.side; till := t + make_interval(hours => (c ->> 'fog')::int);
    if exists (select 1 from public.bluff_items where race_id = r.id and kind = 'fog' and target = tg and at <= t and t < until) then raise exception 'bluff:taken' using errcode = '22023'; end if;
  elsif p_kind = 'flare' then
    tg := other; till := t;
    update public.bluff_items set until = t where race_id = r.id and kind = 'fog' and target = other and at <= t and t < until;
    if not found then raise exception 'bluff:nofog' using errcode = '22023'; end if;
  elsif p_kind in ('horn', 'relic') then
    if p_kind = 'relic' and public.bluff_map(w) = 'village' then raise exception 'bluff:target' using errcode = '22023'; end if;
    tg := m.side; till := t + make_interval(hours => (c ->> p_kind)::int);
  elsif p_kind = 'envelope' then
    if p_value is null or not ((c -> 'seal') @> to_jsonb(p_value)) then raise exception 'bluff:target' using errcode = '22023'; end if;
    tg := uid::text; till := least(t + make_interval(hours => p_value), public.bluff_go(w) + interval '60 hours');
  elsif p_kind = 'poker' then
    tg := uid::text;
  elsif p_kind = 'recall' then
    if p_value is null or p_value = m.call or p_value < coalesce(m.floor, 0) or p_value > (public.bluff_rules() ->> 'maxCall')::int then raise exception 'bluff:range' using errcode = '22023'; end if;
    tg := uid::text; v := m.call;
    update public.bluff_calls set call = p_value where week = w and user_id = uid;
  end if;
  if p_kind in ('banana', 'gel') and exists (select 1 from public.bluff_items where race_id = r.id and kind = p_kind and target = tg) then raise exception 'bluff:taken' using errcode = '22023'; end if;
  select coalesce(max(i.n), 0) + 1 into n from public.bluff_items i where i.race_id = r.id and i.by_key = uid::text;
  insert into public.bluff_items (race_id, by_key, kind, target, at, n, until, val) values (r.id, uid::text, p_kind, tg, t, n, till, v);
  return public.bluff_state();
end $$;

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
-- the state: who sees what by the cards, each racer's and side's cards, your hand
select pg_temp.patch('public.bluff_state()'::regprocedure, 'bluff_view_at',
  array[
    $x$see boolean; tv timestamptz;$x$,
    $x$  if r.id is not null then
    pts := case$x$,
    $x$public.bluff_on(r, s.side, case when s.side = my_side then t else tv end)$x$,
    $x$case when l.side = my_side then t else tv end$x$,
    $x$case when s.side = my_side then t else tv end$x$,
    $x$'call', z.call,$x$,
    $x$'end', r.result -> 'players' -> z.key,$x$,
    $x$'bots', s.side = 'b' and jsonb_array_length(r.bots) > 0,$x$,
    $x$'item', (select json_build_object('kind', i.kind, 'target', i.target) from public.bluff_items i where i.race_id = r.id and i.by_key = uid::text),$x$,
    $x$'box', ph = 'race' and mine.spot = 'in' and pts > 0 and not exists (select 1 from public.bluff_items i where i.race_id = r.id and i.by_key = uid::text)) end,$x$,
    $x$when (ph = 'race' and mp <> 'forest') then (select case when mp = 'summit' then sign(q.g)$x$],
  array[
    $x$see boolean; tv timestamptz; rl boolean := false;$x$,
    $x$  if r.id is not null then
    rl := public.bluff_relic_on(r, my_side, t); see := see or (ph = 'race' and rl);
    pts := case$x$,
    $x$public.bluff_on(r, s.side, public.bluff_view_at(r, my_side, null, s.side, t))$x$,
    $x$public.bluff_view_at(r, my_side, l.key, l.side, t)$x$,
    $x$public.bluff_view_at(r, my_side, z.key, s.side, t)$x$,
    $x$'call', case when s.side is distinct from my_side and r.result is null and exists (select 1 from public.bluff_items i where i.race_id = r.id and i.kind = 'poker' and i.by_key = z.key) then null else z.call end,$x$,
    $x$'end', r.result -> 'players' -> z.key, 'fx', public.bluff_fx(r, z.key, t),$x$,
    $x$'bots', s.side = 'b' and jsonb_array_length(r.bots) > 0, 'fx', public.bluff_side_fx(r, s.side, s.side = my_side, t),$x$,
    $x$'item', (select json_build_object('kind', i.kind, 'target', i.target, 'until', i.until) from public.bluff_items i where i.race_id = r.id and i.by_key = uid::text order by i.n desc limit 1),$x$,
    $x$'hand', public.bluff_box(r, uid, t), 'floor', mine.floor, 'box', public.bluff_box(r, uid, t) is not null) end,$x$,
    $x$when (ph = 'race' and (mp <> 'forest' or rl)) then (select case when mp = 'summit' and not rl then sign(q.g)$x$]);
-- the result: a buddy's and a mark's extra
select pg_temp.patch('public.bluff_settle(public.bluff_races)'::regprocedure, 'bluff_extra',
  array[$x$declare x record; p numeric; s numeric;$x$, $x$s := public.bluff_score(p, x.call, x.banana, x.gel);$x$, $x$'slip', x.banana and p < x.call)$x$],
  array[$x$declare x record; p numeric; s numeric; e numeric;$x$, $x$e := public.bluff_extra(p_race, x.key, done); s := public.bluff_score(p, x.call, x.banana, x.gel) + x.call * e;$x$, $x$'slip', x.banana and p < x.call) || case when e > 0 then jsonb_build_object('extra', e) else '{}'::jsonb end$x$]);

revoke all on function public.bluff_hand(bigint, uuid, int, text), public.bluff_box(public.bluff_races, uuid, timestamptz), public.bluff_relic_on(public.bluff_races, text, timestamptz),
  public.bluff_view_at(public.bluff_races, text, text, text, timestamptz), public.bluff_fx(public.bluff_races, text, timestamptz),
  public.bluff_side_fx(public.bluff_races, text, boolean, timestamptz), public.bluff_extra(public.bluff_races, text, timestamptz) from public, anon, authenticated;
revoke all on function public.bluff_throw(text, text, int) from public, anon;
grant execute on function public.bluff_throw(text, text, int) to authenticated;
