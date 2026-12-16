-- 0082_race_v3.sql: the club race, version 3 (js/core/bluff.js RACE; tests/race-v3-sql.test.js holds the two together).
--
--   A club queues for Run, Bike, Swim or Triathlon, 3, 6 or 9 a side. The score is km: no points.
--     One sport     more km wins.
--     Triathlon     three battles (swim, bike, run), win two of three. One level and the others split: the bigger lead,
--                   as a share of the leader's km, decides.
--   What counts for a racer: their km of the weekend in a sport, rounded up (whole km, swim to 0.5), at most the cap
--   (run 30, bike 90, swim 10 km). It's the rounded figure that counts, so what's on the screen adds up, and nobody
--   else's phone ever gets the exact one.
--   Calls, bananas, gels and cards are a percentage of those km. Together they move a club's km in a sport by 15% at
--   most, 30% against the bosses.
--   Calls close on Thursday 20:00 UTC: the clubs are paired and every call is shown. The race starts Friday 00:00.
--   No fair rival (or the club asked for them): a team of bosses, in the same queue.
--   One rank for a club (club_league) over all queues, and its record in each.
--
-- Version 2 (points) stays for the races it ran: bluff_races.v says which. race_state() and race_open() show both.

create or replace function public.race_rules() returns jsonb language sql immutable as $$
  select '{"queues":["run","bike","swim","tri"],"sizes":[3,6,9],"cap":{"swim":10,"bike":90,"run":30},"step":{"swim":0.5,"bike":1,"run":1},"min":{"swim":1,"bike":5,"run":3},"maxFloor":{"swim":6,"bike":60,"run":20},"floor":0.9,"made":0.1,"jump":0.1,"slip":0.2,"gel":0.05,"buddy":0.05,"mark":0.1,"tactics":{"club":0.15,"boss":0.3},"lock":4,"slice":6,"win":150,"kept":50,"nudge":{"hours":12,"perDay":3}}'::jsonb
$$;

alter table public.bluff_races add column if not exists v int not null default 2;
alter table public.bluff_races add column if not exists sport text check (sport in ('run', 'bike', 'swim', 'tri'));
alter table public.bluff_races add column if not exists chart jsonb not null default '[]'::jsonb;   -- [{h, a: {run: km}, b: {...}}]: both clubs' km every 6 hours
alter table public.bluff_calls add column if not exists kms jsonb;                                  -- {run: 45}: the call, in km a sport
alter table public.clubs add column if not exists race_sport text not null default 'run' check (race_sport in ('run', 'bike', 'swim', 'tri'));
alter table public.clubs add column if not exists race_foe text not null default 'club' check (race_foe in ('club', 'boss'));
update public.clubs set race_size = 3 where race_size is null;
alter table public.clubs alter column race_size set default 3;

-- ---- small things ----------------------------------------------------------------------------------------------

/** The sports of a queue, in race order. */
create or replace function public.race_sports(p_queue text) returns text[] language sql immutable as $$
  select case when p_queue = 'tri' then array['swim', 'bike', 'run'] else array[coalesce(p_queue, 'run')] end;
$$;
/** Km as they count and as they're shown: up to the next whole km, or half a km in the water. */
create or replace function public.race_up(p_km numeric, p_sport text) returns numeric language sql immutable set search_path = public as $$
  select trim_scale(ceil(round(greatest(0, coalesce(p_km, 0)), 2) / s) * s) from (select (public.race_rules() -> 'step' ->> p_sport)::numeric as s) x;
$$;
/** What a km of a sport weighs next to a km of running: only to match clubs fairly and to set the bosses. */
create or replace function public.race_weight(p_sport text) returns numeric language sql immutable as $$
  select case p_sport when 'swim' then 3 when 'bike' then 1.0 / 3 else 1 end;
$$;
/** The part of the weekend: call, ready (the calls are shown), race, fog, count, done. */
create or replace function public.race_phase(p_week date, p_at timestamptz) returns text language sql immutable set search_path = public as $$
  select case when p_at < public.bluff_go(p_week) - make_interval(hours => (public.race_rules() ->> 'lock')::int) then 'call'
              when p_at < public.bluff_go(p_week) then 'ready' else public.bluff_phase(p_week, p_at) end;
$$;
/** A call's km by sport. One from before version 3 (points) is read in km: one sport, or split evenly. */
create or replace function public.race_kms(p_call public.bluff_calls) returns jsonb language sql stable set search_path = public as $$
  select coalesce(p_call.kms, (select jsonb_object_agg(s, least((public.race_rules() -> 'cap' ->> s)::numeric,
      public.race_up(p_call.call / public.race_weight(s) / cardinality(public.bluff_legs(p_call.legs, p_call.leg)), s)))
    from unnest(public.bluff_legs(p_call.legs, p_call.leg)) s));
$$;
/** Only a queue's sports of a call. */
create or replace function public.race_fit(p_kms jsonb, p_queue text) returns jsonb language sql immutable set search_path = public as $$
  select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) from jsonb_each(coalesce(p_kms, '{}'::jsonb)) e(k, v) where k = any(public.race_sports(p_queue)) and v::text::numeric > 0;
$$;
/** The least you may call in a sport: 90% of your pace in it over the 7 days before call day, for three days. */
create or replace function public.race_floor(p_user uuid, p_sport text) returns numeric language sql stable security definer set search_path = public as $$
  select greatest((r -> 'min' ->> p_sport)::numeric, least((r -> 'maxFloor' ->> p_sport)::numeric,
    public.race_up(public.bluff_sum(p_user, g - interval '8 days', g - interval '1 day', p_sport) / public.race_weight(p_sport) * 3 / 7 * (r ->> 'floor')::numeric, p_sport)))
  from (select public.race_rules() as r, public.bluff_go(public.bluff_week(public.bluff_now())) as g) x;
$$;

-- ---- the score -------------------------------------------------------------------------------------------------

/** Up to when someone on the side p_viewer sees a racer's km (p_key null: the side's): Sunday's fog, a fog bomb, an envelope. */
create or replace function public.race_seen(p_race public.bluff_races, p_viewer text, p_key text, p_side text, p_at timestamptz) returns timestamptz language sql stable security definer set search_path = public as $$
  select case when p_viewer is null or p_side = p_viewer or p_race.result is not null then p_at else least(p_at,
    public.bluff_go(p_race.week) + interval '60 hours',
    coalesce((select min(i.at) from public.bluff_items i where i.race_id = p_race.id and i.kind = 'fog' and i.target = p_side and i.at <= p_at and p_at < i.until), p_at),
    coalesce((select min(i.at) from public.bluff_items i where i.race_id = p_race.id and i.kind = 'envelope' and i.by_key = p_key and i.at <= p_at and p_at < i.until), p_at)) end;
$$;

/** What a buddy or a mark adds at the end, as a share of a racer's km. */
create or replace function public.race_extra(p_race public.bluff_races, p_key text, p_at timestamptz) returns numeric language plpgsql stable security definer set search_path = public as $$
declare rl jsonb := public.race_rules(); ls text[] := public.race_sports(p_race.sport); x numeric := 0; i record; till timestamptz := least(p_at, public.bluff_go(p_race.week) + interval '68 hours');
begin
  if p_key like 'bot:%' then return 0; end if;
  for i in select * from public.bluff_items b where b.race_id = p_race.id and b.kind = 'buddy' and p_key in (b.by_key, b.target) order by b.at loop
    if exists (select 1 from public.siege_counted(i.by_key::uuid, i.at, till) a, public.siege_counted(i.target::uuid, i.at, till) b
               where a.sport = any(ls) and b.sport = any(ls) and abs(extract(epoch from a.at - b.at)) <= (public.bluff_rules() -> 'cards' ->> 'together')::numeric * 3600) then
      x := x + (rl ->> 'buddy')::numeric; exit;
    end if;
  end loop;
  for i in select * from public.bluff_items b where b.race_id = p_race.id and b.kind = 'mark' and b.by_key = p_key loop
    if public.bluff_points(p_race, p_key, p_at) > public.bluff_points(p_race, i.target, p_at) then x := x + (rl ->> 'mark')::numeric; end if;
  end loop;
  return x;
end $$;

/**
 * The score at a moment, as a side sees it (p_viewer null: as it is). p_end: the weekend is over, so missed calls with a
 * banana slip, and the cards that are settled at the end count.
 * { sides: { a: { run: { train, tactic, km } }, b }, players: { key: { km: { run }, did: { run: exact }, pct: { run }, made, jump, slip, extra } } }
 * `did` is exact: it's only ever sent to its owner.
 */
create or replace function public.race_tally(p_race public.bluff_races, p_viewer text, p_at timestamptz, p_end boolean default false) returns jsonb language sql stable security definer set search_path = public as $$
  with r as (select public.race_rules() as rl, public.bluff_go(p_race.week) as g, public.race_sports(p_race.sport) as ls),
  who as materialized (
    select c.user_id::text as key, c.side, public.race_kms(c) as kms, public.race_seen(p_race, p_viewer, c.user_id::text, c.side, p_at) as seen, null::jsonb as bot
      from public.bluff_calls c where c.race_id = p_race.id and c.spot = 'in'
    union all
    select b ->> 'key', 'b', b -> 'kms', public.race_seen(p_race, p_viewer, b ->> 'key', 'b', p_at), b from jsonb_array_elements(p_race.bots) b),
  did as materialized (
    select w.key, x.sport, sum(x.km) as km from r cross join who w cross join lateral public.siege_counted(case when w.bot is null then w.key::uuid end, r.g, least(w.seen, r.g + interval '68 hours')) x
      where w.bot is null group by w.key, x.sport
    union all
    select w.key, s, (w.bot -> 'totals' ->> s)::numeric * greatest(0, least(1, extract(epoch from w.seen - r.g) / (68 * 3600))) from r cross join who w cross join lateral unnest(r.ls) s where w.bot is not null),
  item as (select i.kind, i.target from public.bluff_items i where i.race_id = p_race.id and i.kind in ('banana', 'gel') and i.at <= p_at),
  -- a racer in a sport: what they called, did, and what counts
  one as materialized (
    select w.key, w.side, s as sport, coalesce((w.kms ->> s)::numeric, 0) as call, coalesce(d.km, 0) as did,
      least((r.rl -> 'cap' ->> s)::numeric, public.race_up(d.km, s)) as km,
      exists (select 1 from item where kind = 'banana' and target = w.key) as banana, exists (select 1 from item where kind = 'gel' and target = w.key) as gel,
      case when p_end then public.race_extra(p_race, w.key, p_at) else 0 end as extra
    from r cross join who w cross join lateral unnest(r.ls) s left join did d on d.key = w.key and d.sport = s),
  two as materialized (
    select o.*, o.call > 0 and o.km >= o.call as made, o.extra + case when o.call <= 0 then 0
        when o.km >= o.call then (r.rl ->> 'made')::numeric + case when o.banana then (r.rl ->> 'jump')::numeric else 0 end + case when o.gel then (r.rl ->> 'gel')::numeric else 0 end
        when o.banana and p_end then -(r.rl ->> 'slip')::numeric else 0 end as pct
    from r cross join one o),
  club as (
    select t.side, t.sport, sum(t.km) as train, sum(t.km * t.pct) as raw, (r.rl -> 'step' ->> t.sport)::numeric as st,
      (r.rl -> 'tactics' ->> case when p_race.club_b is null then 'boss' else 'club' end)::numeric as cap
    from r cross join two t group by t.side, t.sport, r.rl),
  fin as (select c.side, c.sport, c.train, sign(c.raw) * floor(least(abs(c.raw), c.cap * c.train) / c.st) * c.st as tactic from club c)
  select jsonb_build_object(
    'sides', (select jsonb_object_agg(x.side, x.j) from (select f.side, jsonb_object_agg(f.sport, jsonb_build_object('train', trim_scale(f.train), 'tactic', trim_scale(f.tactic), 'km', trim_scale(f.train + f.tactic))) as j from fin f group by f.side) x),
    'players', (select jsonb_object_agg(x.key, x.j) from (select t.key, jsonb_build_object('km', jsonb_object_agg(t.sport, trim_scale(t.km)), 'did', jsonb_object_agg(t.sport, trim_scale(trunc(t.did, 1))),
        'pct', jsonb_object_agg(t.sport, trim_scale(t.pct)), 'extra', trim_scale(max(t.extra)), 'made', bool_and(t.made or t.call <= 0) and bool_or(t.made),
        'jump', bool_or(t.banana and t.made), 'slip', p_end and bool_or(t.banana and not t.made and t.call > 0)) as j from two t group by t.key) x));
$$;

/** Who's winning: 'a', 'b' or 'tie'. Each sport is a battle; as many each: the bigger lead, as a share of the leader's km. */
create or replace function public.race_verdict(p_sides jsonb) returns text language plpgsql immutable as $$
declare s text; a numeric; b numeric; wa int := 0; wb int := 0; la numeric := 0; lb numeric := 0;
begin
  for s in select jsonb_object_keys(p_sides -> 'a') loop
    a := coalesce((p_sides -> 'a' -> s ->> 'km')::numeric, 0); b := coalesce((p_sides -> 'b' -> s ->> 'km')::numeric, 0);
    if a > b then wa := wa + 1; la := la + (a - b) / a; elsif b > a then wb := wb + 1; lb := lb + (b - a) / b; end if;
  end loop;
  if wa <> wb then return case when wa > wb then 'a' else 'b' end; end if;
  return case when abs(la - lb) < 0.000001 then 'tie' when la > lb then 'a' else 'b' end;
end $$;
/** How far ahead side a is, in percent of the leader's km, over the sports (the boss board's order). */
create or replace function public.race_margin(p_sides jsonb) returns numeric language sql immutable as $$
  select coalesce(round(100 * avg((a - b) / greatest(a, b, 0.5)), 1), 0)
  from (select (e.value ->> 'km')::numeric as a, coalesce((p_sides -> 'b' -> e.key ->> 'km')::numeric, 0) as b from jsonb_each(p_sides -> 'a') e) x;
$$;

/** Both clubs' km every 6 hours so far (the whole weekend at the end): [{ h, a: { run: km }, b: { run: km } }]. */
create or replace function public.race_chart(p_race public.bluff_races, p_at timestamptz) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare g timestamptz := public.bluff_go(p_race.week); h int; st int := (public.race_rules() ->> 'slice')::int; out jsonb := '[]'; s jsonb;
begin
  for h in select least(68, x) from generate_series(st, 68 + st - 1, st) x loop
    exit when g + make_interval(hours => h) > p_at;
    s := public.race_tally(p_race, null, g + make_interval(hours => h), false) -> 'sides';
    out := out || jsonb_build_object('h', h, 'a', (select jsonb_object_agg(k, v -> 'km') from jsonb_each(s -> 'a') e(k, v)), 'b', (select jsonb_object_agg(k, v -> 'km') from jsonb_each(s -> 'b') e(k, v)));
  end loop;
  return out;
end $$;

-- ---- pairing, the result ---------------------------------------------------------------------------------------

create or replace function public.bluff_pair(p_week date) returns void language plpgsql security definer set search_path = public as $$
declare me record; foe record; has_foe boolean; rid bigint; go timestamptz := public.bluff_go(p_week); boss record; b jsonb; k text; i int; t text; pool jsonb;
  m jsonb := public.bluff_rules() -> 'mmr'; rl jsonb := public.race_rules(); who uuid; s text; ls text[]; kms jsonb; tot jsonb; n numeric; c numeric; pts numeric; cpts numeric;
begin
  insert into public.bluff_weeks (week) values (p_week) on conflict do nothing;
  if not found then return; end if;
  -- a call keeps the sports of its club's queue; nothing left of it: not racing
  update public.bluff_calls y set kms = public.race_fit(public.race_kms(y), cl.race_sport) from public.clubs cl where cl.id = y.club_id and y.week = p_week;
  update public.bluff_calls y set legs = public.race_sports(cl.race_sport), leg = coalesce((select e.key from jsonb_each(y.kms) e order by e.value::text::numeric * public.race_weight(e.key) desc, e.key limit 1), y.leg)
    from public.clubs cl where cl.id = y.club_id and y.week = p_week;
  -- every club with a caller: its queue, how many race (as many of its size as call; fewer than 3 race as they are) and their summed rating
  with cs as (select y.club_id, y.user_id, y.at from public.bluff_calls y where y.week = p_week and y.club_id is not null and y.kms <> '{}'::jsonb),
  q0 as (select y.club_id, count(*)::int as n from cs y group by y.club_id),
  q1 as (select q0.club_id, cl.race_sport as sport, cl.race_foe as foe, case when q0.n >= 3 then least(coalesce(cl.race_size, 9), (select max(z) from unnest(array[9, 6, 3]) z where z <= q0.n)) else q0.n end as n
         from q0 join public.clubs cl on cl.id = q0.club_id),
  q as (select q1.*, (select sum(public.bluff_mmr(z.user_id, public.race_sports(q1.sport), go)) from (select y.user_id from cs y where y.club_id = q1.club_id order by y.at, y.user_id limit q1.n) z) as mmr from q1)
  select coalesce(jsonb_agg(jsonb_build_object('club', q.club_id, 'sport', q.sport, 'foe', q.foe, 'n', q.n, 'mmr', q.mmr)), '[]'::jsonb) into pool from q;
  loop
    select p.* into me from jsonb_to_recordset(pool) as p(club bigint, sport text, foe text, n int, mmr numeric) order by p.n desc, p.mmr desc, p.club limit 1;
    exit when not found;
    -- the same queue and size, the nearest rating, never more than half again apart
    select p.* into foe from jsonb_to_recordset(pool) as p(club bigint, sport text, foe text, n int, mmr numeric)
      where p.club <> me.club and p.n = me.n and p.n >= 3 and p.sport = me.sport and p.foe = 'club' and me.foe = 'club'
        and greatest(p.mmr, me.mmr) <= (m ->> 'band')::numeric * least(p.mmr, me.mmr) + (m ->> 'slack')::numeric * p.n
      order by abs(p.mmr - me.mmr), p.club limit 1;
    has_foe := found;
    select coalesce(jsonb_agg(e), '[]'::jsonb) into pool from jsonb_array_elements(pool) e where (e ->> 'club')::bigint <> me.club and (not has_foe or (e ->> 'club')::bigint <> foe.club);
    insert into public.bluff_races (week, size, club_a, club_b, v, sport, mmr) values (p_week, me.n, me.club, case when has_foe then foe.club end, 3, me.sport,
      jsonb_build_object('a', me.mmr, 'b', case when has_foe then foe.mmr end)) returning id into rid;
    update public.bluff_calls z set race_id = rid, side = case when z.club_id = me.club then 'a' else 'b' end, spot = case when y.r <= me.n then 'in' else 'reserve' end
      from (select y.user_id, row_number() over (partition by y.club_id order by y.at, y.user_id) as r from public.bluff_calls y
            where y.week = p_week and y.kms <> '{}'::jsonb and (y.club_id = me.club or (has_foe and y.club_id = foe.club))) y
      where z.week = p_week and z.user_id = y.user_id;
    continue when has_foe;
    -- the bosses: one for each racer, as good as that racer is likely to be, in every sport of the queue
    b := '[]'; i := 0; ls := public.race_sports(me.sport);
    for boss in select z.id from public.siege_bosses z where z.n < 12 order by md5(rid || ':' || z.id) limit me.n loop
      select y.user_id into who from public.bluff_calls y where y.race_id = rid and y.spot = 'in' order by y.at, y.user_id offset i limit 1;
      kms := '{}'; tot := '{}'; pts := 0; cpts := 0;
      foreach s in array ls loop
        n := least((rl -> 'cap' ->> s)::numeric, public.race_up((public.bluff_mmr(who, s, go) / public.race_weight(s) * (0.85 + 0.3 * random()))::numeric, s));
        c := least((rl -> 'cap' ->> s)::numeric, greatest((rl -> 'min' ->> s)::numeric, public.race_up((n * (0.85 + 0.3 * random()))::numeric, s)));
        tot := tot || jsonb_build_object(s, n); kms := kms || jsonb_build_object(s, c); pts := pts + n * public.race_weight(s); cpts := cpts + c * public.race_weight(s);
      end loop;
      b := b || jsonb_build_object('key', 'bot:' || boss.id, 'leg', ls[1 + i % cardinality(ls)], 'kms', kms, 'totals', tot, 'call', greatest(1, round(cpts))::int, 'total', round(pts, 1));
      i := i + 1;
    end loop;
    update public.bluff_races set bots = b where id = rid;
    -- the bosses' boxes: a banana or a gel each, from Saturday morning on
    for i in 0 .. jsonb_array_length(b) - 1 loop
      k := b -> i ->> 'key'; t := null;
      if me.n > 1 and random() < 0.5 then
        insert into public.bluff_items values (rid, k, 'gel', b -> ((i + 1) % jsonb_array_length(b)) ->> 'key', go + make_interval(hours => 32 + i * 3)) on conflict do nothing;
      else
        select y.user_id::text into t from public.bluff_calls y where y.race_id = rid and y.spot = 'in'
          and not exists (select 1 from public.bluff_items z where z.race_id = rid and z.kind = 'banana' and z.target = y.user_id::text) order by random() limit 1;
        if t is not null then insert into public.bluff_items values (rid, k, 'banana', t, go + make_interval(hours => 32 + i * 3)) on conflict do nothing; end if;
      end if;
    end loop;
  end loop;
end $$;

create or replace function public.race_settle(p_race public.bluff_races) returns void language plpgsql security definer set search_path = public as $$
declare done timestamptz := public.bluff_go(p_race.week) + interval '69 hours'; y jsonb; win text; rl jsonb := public.race_rules();
begin
  y := public.race_tally(p_race, null, done, true); win := public.race_verdict(y -> 'sides');
  update public.bluff_races set chart = public.race_chart(p_race, done), result = jsonb_build_object('winner', win, 'gap', public.race_margin(y -> 'sides') * p_race.size, 'sides', y -> 'sides',
      'players', (select jsonb_object_agg(k, v - 'did') from jsonb_each(y -> 'players') e(k, v))) where id = p_race.id;
  update public.bluff_calls c set paid_at = public.bluff_now(), points = q.pts, final = q.pts,
      coins = case when q.pts > 0 and c.side = win then (rl ->> 'win')::int else 0 end + case when q.made then (rl ->> 'kept')::int else 0 end
    from (select e.key, (e.value ->> 'made')::boolean as made, (select round(sum(z.value::text::numeric * public.race_weight(z.key)), 1) from jsonb_each(e.value -> 'km') z) as pts from jsonb_each(y -> 'players') e) q
    where c.race_id = p_race.id and c.spot = 'in' and c.user_id::text = q.key;
end $$;

/** Whatever is due: the pairing, the reserves, the chart, the results. Hourly (pg_cron) and whenever someone opens the race. */
create or replace function public.bluff_roll() returns void language plpgsql security definer set search_path = public as $$
declare t timestamptz := public.bluff_now(); w date := public.bluff_week(t); r public.bluff_races; st int := (public.race_rules() ->> 'slice')::int;
  due boolean := t >= public.bluff_go(w) - make_interval(hours => (public.race_rules() ->> 'lock')::int);
begin
  if (due and not exists (select 1 from public.bluff_weeks where week = w))
     or exists (select 1 from public.bluff_races x where x.result is null and (t >= public.bluff_go(x.week) + interval '69 hours'
       or (not x.swapped and t >= public.bluff_go(x.week) + interval '48 hours')
       or (x.v = 3 and least(68 / st, floor(extract(epoch from t - public.bluff_go(x.week)) / 3600 / st)) > jsonb_array_length(x.chart))))
     or exists (select 1 from public.bluff_races x where x.v = 3 and x.result is not null and not jsonb_exists(x.result, 'thin') and x.week < (t at time zone 'utc')::date - 9) then
    perform pg_advisory_xact_lock(hashtext('bluff_roll'));
    if due then perform public.bluff_pair(w); end if;
    for r in select * from public.bluff_races x where x.result is null and not x.swapped and t >= public.bluff_go(x.week) + interval '48 hours' loop perform public.bluff_swap(r); end loop;
    for r in select * from public.bluff_races x where x.result is null and t >= public.bluff_go(x.week) + interval '69 hours' loop
      if r.v = 3 then perform public.race_settle(r); else perform public.bluff_settle(r); end if;
      perform public.bluff_league(r.id);
    end loop;
    for r in select * from public.bluff_races x where x.v = 3 and x.result is null
        and least(68 / st, floor(extract(epoch from t - public.bluff_go(x.week)) / 3600 / st)) > jsonb_array_length(x.chart) loop
      update public.bluff_races set chart = public.race_chart(r, t) where id = r.id;
    end loop;
    -- a week on, what each racer did is forgotten (Strava's 7 days); the clubs' totals and who made their call stay
    update public.bluff_races x set result = jsonb_set(x.result, '{players}', coalesce((select jsonb_object_agg(k, v - 'km') from jsonb_each(x.result -> 'players') e(k, v)), '{}'::jsonb)) || '{"thin": true}'::jsonb
      where x.v = 3 and x.result is not null and not jsonb_exists(x.result, 'thin') and x.week < (t at time zone 'utc')::date - 9;
  end if;
end $$;

-- ---- what the app sees -----------------------------------------------------------------------------------------

/** A club's record in each queue, and its speciality: where it has won the most. { run: { w, t, l, boss }, ..., best } */
create or replace function public.race_record(p_club bigint) returns jsonb language sql stable security definer set search_path = public as $$
  with r as (select x.sport, x.club_b is null as boss, case when x.result ->> 'winner' = 'tie' then 't' when x.result ->> 'winner' = case when x.club_a = p_club then 'a' else 'b' end then 'w' else 'l' end as o
             from public.bluff_races x where x.v = 3 and x.result is not null and p_club in (x.club_a, x.club_b)),
  s as (select r.sport, count(*) filter (where not boss and o = 'w') as w, count(*) filter (where not boss and o = 't') as t, count(*) filter (where not boss and o = 'l') as l, count(*) filter (where boss and o = 'w') as b from r group by r.sport)
  select coalesce((select jsonb_object_agg(s.sport, jsonb_build_object('w', s.w, 't', s.t, 'l', s.l, 'boss', s.b)) from s), '{}'::jsonb)
      || jsonb_build_object('best', (select z.sport from s z where z.w + z.b > 0 order by z.w desc, z.b desc, z.l, z.sport limit 1));
$$;
create or replace function public.race_club(p_club bigint) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', c.id, 'name', c.name, 'crest', c.crest, 'league', public.club_points(c.id), 'record', public.race_record(c.id)) from public.clubs c where c.id = p_club;
$$;

/** The hand of the box you can open now, or null (bluff_box, any sport of the queue; no relics: the maps bend no rules in version 3). */
create or replace function public.race_box(p_race public.bluff_races, p_user uuid, p_at timestamptz) returns text[] language plpgsql stable security definer set search_path = public as $$
declare m public.bluff_calls; used int; got int;
begin
  select * into m from public.bluff_calls where race_id = p_race.id and user_id = p_user;
  if m.spot is distinct from 'in' or public.race_phase(p_race.week, p_at) <> 'race' or public.bluff_points(p_race, p_user::text, p_at) <= 0 then return null; end if;
  select count(*) into used from public.bluff_items where race_id = p_race.id and by_key = p_user::text;
  select 1 + count(*) into got from public.bluff_items h where h.race_id = p_race.id and h.kind = 'horn' and h.target = m.side and h.by_key <> p_user::text and h.at <= p_at
    and exists (select 1 from public.siege_counted(p_user, h.at, least(p_at, h.until)) c where c.sport = any(public.race_sports(p_race.sport)));
  if used >= got then return null; end if;
  return public.bluff_hand(p_race.id, p_user, used + 1, 'village');
end $$;

/** A version 2 race (points) in version 3's shape: one "sport", pts. */
create or replace function public.race_old_tally(p_race public.bluff_races, p_viewer text, p_at timestamptz) returns jsonb language sql stable security definer set search_path = public as $$
  with p as (select l.key, l.side, l.call, public.bluff_points(p_race, l.key, public.race_seen(p_race, p_viewer, l.key, l.side, p_at)) as pts from public.bluff_lineup(p_race) l),
  s as (select x.side, case when p_race.result is null then public.bluff_round(coalesce((select sum(p.pts) from p where p.side = x.side), 0), p_race.size)
      when x.side = 'a' then greatest((p_race.result ->> 'sum')::numeric, (p_race.result ->> 'gap')::numeric) else greatest(0, (p_race.result ->> 'sum')::numeric - (p_race.result ->> 'gap')::numeric) end as n from (values ('a'), ('b')) x(side))
  select jsonb_build_object('sides', (select jsonb_object_agg(s.side, jsonb_build_object('pts', jsonb_build_object('train', coalesce(s.n, 0), 'tactic', 0, 'km', coalesce(s.n, 0)))) from s),
    'players', (select jsonb_object_agg(p.key, coalesce(p_race.result -> 'players' -> p.key, '{}'::jsonb) || jsonb_build_object('km',
      jsonb_build_object('pts', case when (p_race.result -> 'players' -> p.key ->> 'made')::boolean then p.call else floor(4 * least(1, p.pts / p.call)) / 4 * p.call end))) from p));
$$;

/** A race as one side sees it: both clubs, everyone's calls and km (rounded up), the chart. */
create or replace function public.race_view(p_race public.bluff_races, p_side text, p_user uuid, p_at timestamptz) returns json language plpgsql stable security definer set search_path = public as $$
declare y jsonb; win text; hid timestamptz; other text := case p_side when 'a' then 'b' else 'a' end; ph text := public.race_phase(p_race.week, p_at); g timestamptz := public.bluff_go(p_race.week); teams json; till timestamptz;
begin
  y := case when p_race.v < 3 then public.race_old_tally(p_race, p_side, p_at)
            when p_race.result is not null then p_race.result else public.race_tally(p_race, p_side, p_at, false) end;
  win := case when p_race.result is not null then p_race.result ->> 'winner' else public.race_verdict(y -> 'sides') end;
  -- up to when the other club's km are known; the chart stops earlier if one of them sealed theirs
  hid := public.race_seen(p_race, p_side, null, other, p_at);
  select least(hid, min(public.race_seen(p_race, p_side, l.key, other, p_at))) into till from public.bluff_lineup(p_race) l where l.side = other;
  select json_agg(json_build_object(
      'club', public.race_club(case when s.side = 'a' then p_race.club_a else p_race.club_b end),
      'bots', s.side = 'b' and p_race.club_b is null and jsonb_array_length(p_race.bots) > 0,
      'fx', public.bluff_side_fx(p_race, s.side, s.side = p_side, p_at), 'sports', y -> 'sides' -> s.side,
      'on', case when ph <> 'ready' then public.bluff_on(p_race, s.side, case when s.side = p_side then p_at else till end) end,
      'players', (select coalesce(json_agg(json_build_object('key', z.key, 'name', z.name, 'look', z.look, 'spot', z.spot, 'leg', z.leg, 'emote', z.emote, 'emoteAt', z.emote_at,
          'calls', case when s.side <> p_side and p_race.result is null and exists (select 1 from public.bluff_items i where i.race_id = p_race.id and i.kind = 'poker' and i.by_key = z.key) then null else z.kms end,
          'km', y -> 'players' -> z.key -> 'km', 'pct', case when p_race.result is not null or s.side = p_side then y -> 'players' -> z.key -> 'pct' end,
          'banana', (select json_build_object('by', i.by_key) from public.bluff_items i where i.race_id = p_race.id and i.kind = 'banana' and i.target = z.key and i.at <= p_at limit 1),
          'gel', (select json_build_object('by', i.by_key) from public.bluff_items i where i.race_id = p_race.id and i.kind = 'gel' and i.target = z.key and i.at <= p_at limit 1),
          'fx', public.bluff_fx(p_race, z.key, p_at), 'end', case when p_race.result is not null then (y -> 'players' -> z.key) - 'km' - 'pct' end,
          'nudged', exists (select 1 from public.notifications o where s.side = p_side and o.user_id::text = z.key and o.kind = 'race_nudge' and o.data ->> 'sender' = p_user::text
              and o.created_at > now() - make_interval(hours => (public.race_rules() -> 'nudge' ->> 'hours')::int))) order by z.o, z.at, z.key), '[]'::json)
        from (select c.user_id::text as key, coalesce(p.display_name, 'Athlete') as name, c.look, c.spot, c.leg, c.emote, c.emote_at, c.at, case c.spot when 'in' then 0 else 1 end as o,
                  case when p_race.v < 3 then jsonb_build_object('pts', c.call) else public.race_fit(public.race_kms(c), p_race.sport) end as kms
                from public.bluff_calls c left join public.profiles p on p.id = c.user_id where c.race_id = p_race.id and c.side = s.side
              union all
              select b ->> 'key', null, null, 'in', b ->> 'leg', null, null, null, 0, case when p_race.v < 3 then jsonb_build_object('pts', (b ->> 'call')::int) else b -> 'kms' end from jsonb_array_elements(p_race.bots) b where s.side = 'b') z)
    ) order by s.side <> p_side) into teams
  from (values ('a'), ('b')) s(side);
  return json_build_object('id', p_race.id, 'v', p_race.v, 'week', p_race.week, 'size', p_race.size, 'sport', p_race.sport, 'teams', teams,
    'lead', case when win = 'tie' then 'tie' when win = p_side then 'us' else 'them' end,
    'won', case when p_race.result is null then null when win = 'tie' then 'tie' when win = p_side then 'us' else 'them' end,
    'hidden', case when p_race.result is null and hid < p_at then json_build_object('since', hid, 'why', case when hid >= g + interval '60 hours' then 'sunday' else 'fog' end) end,
    'chart', (select coalesce(json_agg(json_build_object('h', (e ->> 'h')::int, 'us', e -> p_side, 'them', case when p_race.result is not null or g + make_interval(hours => (e ->> 'h')::int) <= till then e -> other end) order by (e ->> 'h')::int), '[]'::json)
      from jsonb_array_elements(p_race.chart) e));
end $$;

/** Your own part of a race: your call, your km (as they count, and as they are), your box. */
create or replace function public.race_me(p_race public.bluff_races, p_call public.bluff_calls, p_at timestamptz) returns json language plpgsql stable security definer set search_path = public as $$
declare y jsonb; hand text[];
begin
  if p_call.race_id is null or p_call.race_id <> p_race.id then return null; end if;
  if p_race.v < 3 then
    return json_build_object('key', p_call.user_id, 'calls', json_build_object('pts', p_call.call), 'km', json_build_object('pts', round(coalesce(p_call.points, public.bluff_points(p_race, p_call.user_id::text, p_at)), 1)),
      'spot', p_call.spot, 'coins', p_call.coins, 'box', false);
  end if;
  if p_race.result is null then y := public.race_tally(p_race, null, p_at, false) -> 'players' -> p_call.user_id::text; hand := public.race_box(p_race, p_call.user_id, p_at);
  else y := p_race.result -> 'players' -> p_call.user_id::text; end if;
  return json_build_object('key', p_call.user_id, 'calls', public.race_fit(public.race_kms(p_call), p_race.sport), 'km', y -> 'km', 'did', y -> 'did',
    'floors', case when p_race.result is null then (select json_object_agg(s, public.race_floor(p_call.user_id, s)) from unnest(public.race_sports(p_race.sport)) s) end,
    'spot', p_call.spot, 'coins', p_call.coins, 'hand', hand, 'box', hand is not null,
    'item', (select json_build_object('kind', i.kind, 'target', i.target, 'until', i.until) from public.bluff_items i where i.race_id = p_race.id and i.by_key = p_call.user_id::text order by i.n desc limit 1));
end $$;

/** The race now: the call (Thursday), the two clubs (from Thursday 20:00), the race, the result. */
create or replace function public.race_state() returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); t timestamptz := public.bluff_now(); w date := public.bluff_week(t); ph text; mine public.bluff_calls; cid bigint; r public.bluff_races; my_side text; cl public.clubs; nh interval := make_interval(hours => (public.race_rules() -> 'nudge' ->> 'hours')::int);
begin
  if uid is null then raise exception 'bluff:auth' using errcode = '42501'; end if;
  perform public.bluff_roll();
  ph := public.race_phase(w, t);
  select * into mine from public.bluff_calls where week = w and user_id = uid;
  cid := case when ph = 'call' or mine.club_id is null then public.my_club_id() else mine.club_id end;
  select * into cl from public.clubs where id = cid;
  if ph <> 'call' then
    if mine.race_id is not null then select * into r from public.bluff_races where id = mine.race_id; my_side := mine.side;
    elsif cid is not null then
      select * into r from public.bluff_races x where x.week = w and cid in (x.club_a, x.club_b) limit 1;
      my_side := case when r.club_a = cid then 'a' else 'b' end;
    end if;
  end if;
  return json_build_object('v', 3, 'now', t, 'go', public.bluff_go(w), 'phase', ph, 'map', public.bluff_map(w),
    'club', case when cl.id is not null then public.race_club(cid) || jsonb_build_object('size', coalesce(cl.race_size, 3), 'sport', cl.race_sport, 'foe', cl.race_foe,
      'owner', exists (select 1 from public.club_members o where o.club_id = cid and o.user_id = uid and o.left_at is null and o.role = 'owner')) end,
    'me', case when ph <> 'call' then case when r.id is not null then public.race_me(r, mine, t) end
      else json_build_object('key', uid, 'calls', case when mine.week is not null and mine.club_id = cid then nullif(public.race_fit(public.race_kms(mine), cl.race_sport), '{}'::jsonb) end,
        'floors', (select json_object_agg(s, public.race_floor(uid, s)) from unnest(array['swim', 'bike', 'run']) s)) end,
    'in', case when ph = 'call' then (select coalesce(json_agg(json_build_object('key', c.user_id, 'name', coalesce(p.display_name, 'Athlete'), 'look', c.look) order by c.at), '[]'::json)
        from public.bluff_calls c left join public.profiles p on p.id = c.user_id where c.week = w and c.club_id = cid) end,
    'out', case when ph = 'call' then (select coalesce(json_agg(json_build_object('key', m.user_id, 'name', coalesce(p.display_name, 'Athlete'),
          'nudged', exists (select 1 from public.notifications o where o.user_id = m.user_id and o.kind = 'race_nudge' and o.data ->> 'sender' = uid::text and o.created_at > now() - nh)) order by m.joined_at, m.id), '[]'::json)
        from public.club_members m left join public.profiles p on p.id = m.user_id where m.club_id = cid and m.left_at is null and m.user_id <> uid
          and not exists (select 1 from public.bluff_calls c where c.week = w and c.user_id = m.user_id and c.club_id = cid)) end,
    'race', case when r.id is not null then public.race_view(r, my_side, uid, t) end);
end $$;

/** Thursday: call your weekend in km, { run: 45 } (a triathlon club: any of the three). Again: change it. */
create or replace function public.race_call(p_kms jsonb, p_look jsonb default null) returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); t timestamptz := public.bluff_now(); w date := public.bluff_week(t); cid bigint := public.my_club_id(); q text; rl jsonb := public.race_rules(); s text; n numeric; k jsonb := '{}'; pts numeric := 0; big numeric := 0; lg text;
begin
  if uid is null then raise exception 'bluff:auth' using errcode = '42501'; end if;
  if cid is null then raise exception 'bluff:club' using errcode = '22023'; end if;
  if public.race_phase(w, t) <> 'call' then raise exception 'bluff:closed' using errcode = '22023'; end if;
  select c.race_sport into q from public.clubs c where c.id = cid;
  foreach s in array public.race_sports(q) loop
    continue when jsonb_typeof(p_kms -> s) is distinct from 'number';
    n := (p_kms ->> s)::numeric; continue when n = 0;
    if n < public.race_floor(uid, s) or n > (rl -> 'cap' ->> s)::numeric or n % (rl -> 'step' ->> s)::numeric <> 0 then raise exception 'bluff:range' using errcode = '22023'; end if;
    k := k || jsonb_build_object(s, trim_scale(n)); pts := pts + n * public.race_weight(s);
    if n * public.race_weight(s) > big then big := n * public.race_weight(s); lg := s; end if;
  end loop;
  if k = '{}'::jsonb then raise exception 'bluff:range' using errcode = '22023'; end if;
  insert into public.bluff_calls (week, user_id, club_id, call, floor, look, leg, legs, kms) values (w, uid, cid, greatest(1, least(90, round(pts)))::int, 0,
      case when jsonb_typeof(p_look) = 'object' and length(p_look::text) < 900 then p_look else '{}'::jsonb end, lg, public.race_sports(q), k)
    on conflict (week, user_id) do update set call = excluded.call, floor = excluded.floor, club_id = excluded.club_id, look = excluded.look, leg = excluded.leg, legs = excluded.legs, kms = excluded.kms;
  return public.race_state();
end $$;

/** The club's queue: its sport, its size, and who it wants to race ('club', or 'boss' for the bosses). Its owner picks. */
create or replace function public.race_queue(p_sport text, p_size int, p_foe text default 'club') returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); cid bigint := public.my_club_id(); t timestamptz := public.bluff_now(); w date := public.bluff_week(t);
begin
  if uid is null then raise exception 'bluff:auth' using errcode = '42501'; end if;
  if cid is null then raise exception 'bluff:club' using errcode = '22023'; end if;
  if not exists (select 1 from public.club_members where club_id = cid and user_id = uid and left_at is null and role = 'owner') then raise exception 'bluff:owner' using errcode = '42501'; end if;
  if p_sport is null or p_sport not in ('run', 'bike', 'swim', 'tri') or p_size is null or p_size not in (3, 6, 9) or p_foe is null or p_foe not in ('club', 'boss') then raise exception 'bluff:range' using errcode = '22023'; end if;
  update public.clubs set race_sport = p_sport, race_size = p_size, race_foe = p_foe where id = cid;
  if public.race_phase(w, t) = 'call' then
    -- calls with nothing left in the new queue: those members call again
    with gone as (delete from public.bluff_calls y where y.week = w and y.club_id = cid and public.race_fit(public.race_kms(y), p_sport) = '{}'::jsonb returning y.user_id)
    insert into public.notifications (user_id, kind, title, data)
      select g.user_id, 'race_queue', 'Your club now races ' || case p_sport when 'tri' then 'triathlon' else p_sport end || ' this weekend. Call your km again.', jsonb_build_object('sport', p_sport) from gone g where g.user_id <> uid;
  end if;
  return public.race_state();
end $$;

/** Your box: one of its cards, played on someone, your club or yourself (bluff_throw). Recall: p_target the sport, p_value the new km. */
create or replace function public.race_throw(p_kind text, p_target text default null, p_value numeric default null) returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); t timestamptz := public.bluff_now(); w date := public.bluff_week(t); m public.bluff_calls; r public.bluff_races; s text; hand text[]; n int;
  other text; c jsonb := public.bluff_rules() -> 'cards'; rl jsonb := public.race_rules(); till timestamptz; v int; tg text := p_target; k jsonb;
begin
  if uid is null then raise exception 'bluff:auth' using errcode = '42501'; end if;
  perform public.bluff_roll();
  select * into m from public.bluff_calls where week = w and user_id = uid;
  if m.race_id is null then raise exception 'bluff:out' using errcode = '22023'; end if;
  if public.race_phase(w, t) <> 'race' then raise exception 'bluff:fog' using errcode = '22023'; end if;
  select * into r from public.bluff_races where id = m.race_id for update;
  if r.v < 3 or m.spot <> 'in' or public.bluff_points(r, uid::text, t) <= 0 then raise exception 'bluff:nobox' using errcode = '22023'; end if;
  hand := public.race_box(r, uid, t);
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
  elsif p_kind = 'horn' then
    tg := m.side; till := t + make_interval(hours => (c ->> 'horn')::int);
  elsif p_kind = 'envelope' then
    if p_value is null or not ((c -> 'seal') @> to_jsonb(p_value)) then raise exception 'bluff:target' using errcode = '22023'; end if;
    tg := uid::text; till := least(t + make_interval(hours => p_value::int), public.bluff_go(w) + interval '60 hours');
  elsif p_kind = 'poker' then
    tg := uid::text;
  elsif p_kind = 'recall' then
    k := public.race_fit(public.race_kms(m), r.sport); tg := uid::text;
    if p_target is null or not jsonb_exists(k, p_target) or p_value is null or p_value = (k ->> p_target)::numeric or p_value < public.race_floor(uid, p_target)
       or p_value > (rl -> 'cap' ->> p_target)::numeric or p_value % (rl -> 'step' ->> p_target)::numeric <> 0 then raise exception 'bluff:range' using errcode = '22023'; end if;
    v := round((k ->> p_target)::numeric * 10);
    update public.bluff_calls set kms = k || jsonb_build_object(p_target, trim_scale(p_value)) where week = w and user_id = uid;
  else raise exception 'bluff:target' using errcode = '22023';
  end if;
  if p_kind in ('banana', 'gel') and exists (select 1 from public.bluff_items where race_id = r.id and kind = p_kind and target = tg) then raise exception 'bluff:taken' using errcode = '22023'; end if;
  select coalesce(max(i.n), 0) + 1 into n from public.bluff_items i where i.race_id = r.id and i.by_key = uid::text;
  insert into public.bluff_items (race_id, by_key, kind, target, at, n, until, val) values (r.id, uid::text, p_kind, tg, t, n, till, v);
  return public.race_state();
end $$;

/** A nudge for a teammate, in their bell: on Thursday one who hasn't called, in the race one with km of their call left to do. */
create or replace function public.race_nudge(p_user uuid) returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); t timestamptz := public.bluff_now(); w date := public.bluff_week(t); cid bigint := public.my_club_id(); ph text := public.race_phase(w, t); m public.bluff_calls; o public.bluff_calls; r public.bluff_races;
  nu jsonb := public.race_rules() -> 'nudge'; who text; what text;
begin
  if uid is null then raise exception 'bluff:auth' using errcode = '42501'; end if;
  if cid is null or p_user is null or p_user = uid or not exists (select 1 from public.club_members where club_id = cid and user_id = p_user and left_at is null) then raise exception 'bluff:target' using errcode = '22023'; end if;
  select * into o from public.bluff_calls where week = w and user_id = p_user;
  if ph = 'call' then
    if o.club_id = cid then raise exception 'bluff:target' using errcode = '22023'; end if;
    what := 'call';
  elsif ph in ('race', 'fog') then
    select * into m from public.bluff_calls where week = w and user_id = uid;
    if m.race_id is null or o.race_id is distinct from m.race_id or o.side is distinct from m.side or o.spot <> 'in' then raise exception 'bluff:target' using errcode = '22023'; end if;
    select * into r from public.bluff_races where id = m.race_id;
    if r.v < 3 or (public.race_tally(r, null, t, false) -> 'players' -> p_user::text ->> 'made')::boolean then raise exception 'bluff:target' using errcode = '22023'; end if;
    what := 'km';
  else raise exception 'bluff:closed' using errcode = '22023';
  end if;
  if exists (select 1 from public.notifications n where n.user_id = p_user and n.kind = 'race_nudge' and n.data ->> 'sender' = uid::text and n.created_at > now() - make_interval(hours => (nu ->> 'hours')::int))
     or (select count(*) from public.notifications n where n.user_id = p_user and n.kind = 'race_nudge' and n.created_at > now() - interval '24 hours') >= (nu ->> 'perDay')::int then raise exception 'bluff:nudged' using errcode = '22023'; end if;
  if not exists (select 1 from public.user_blocks b where b.unblocked_at is null and b.blocker = p_user and b.blocked = uid) then
    select p.display_name into who from public.profiles p where p.id = uid;
    who := coalesce(who, 'A teammate');
    insert into public.notifications (user_id, kind, title, data) values (p_user, 'race_nudge',
      who || case when what = 'call' then ' wants you in this weekend''s race. Call your km!' else ' is counting on your km this weekend.' end,
      jsonb_build_object('from', who, 'sender', uid, 'what', what));
  end if;
  return public.race_state();
end $$;

/** Your club's last races, newest first. */
create or replace function public.race_past() returns json language plpgsql stable security definer set search_path = public as $$
declare cid bigint := public.my_club_id(); uid uuid := auth.uid();
begin
  if uid is null then raise exception 'bluff:auth' using errcode = '42501'; end if;
  return (select coalesce(json_agg(json_build_object('id', x.id, 'week', x.week, 'v', x.v, 'sport', x.sport, 'size', x.size,
      'won', case when x.result ->> 'winner' = 'tie' then 'tie' when x.result ->> 'winner' = x.side then 'us' else 'them' end,
      'foe', (select json_build_object('name', c.name, 'crest', c.crest) from public.clubs c where c.id = case when x.side = 'a' then x.club_b else x.club_a end), 'bots', x.club_b is null and jsonb_array_length(x.bots) > 0,
      'us', y.s -> x.side, 'them', y.s -> case x.side when 'a' then 'b' else 'a' end) order by x.week desc, x.id desc), '[]'::json)
    from (select r.id, r.week, r.v, r.sport, r.size, r.result, r.club_a, r.club_b, r.bots, case when r.club_a = cid then 'a' else 'b' end as side
          from public.bluff_races r where cid in (r.club_a, r.club_b) and r.result is not null order by r.week desc, r.id desc limit 12) x
    cross join lateral (select case when x.v = 3 then x.result -> 'sides' else (select public.race_old_tally(z, null, public.bluff_now()) -> 'sides' from public.bluff_races z where z.id = x.id) end as s) y);
end $$;
/** One of them, as it ended. */
create or replace function public.race_open(p_id bigint) returns json language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); cid bigint := public.my_club_id(); r public.bluff_races; m public.bluff_calls; s text;
begin
  if uid is null then raise exception 'bluff:auth' using errcode = '42501'; end if;
  select * into r from public.bluff_races where id = p_id and result is not null;
  select * into m from public.bluff_calls where race_id = p_id and user_id = uid;
  s := coalesce(m.side, case when cid = r.club_a then 'a' when cid = r.club_b then 'b' end);
  if r.id is null or s is null then raise exception 'bluff:target' using errcode = '22023'; end if;
  return json_build_object('v', 3, 'past', true, 'now', public.bluff_now(), 'go', public.bluff_go(r.week), 'phase', 'done', 'map', public.bluff_map(r.week),
    'club', public.race_club(case when s = 'a' then r.club_a else r.club_b end), 'me', public.race_me(r, m, public.bluff_now()), 'race', public.race_view(r, s, uid, public.bluff_now()));
end $$;

-- ---- the rest ---------------------------------------------------------------------------------------------------

create or replace function pg_temp.patch(fn regprocedure, variadic pairs text[]) returns void language plpgsql as $$
declare d text := replace(pg_get_functiondef(fn), E'\r', ''); i int := 1;
begin
  while i < array_length(pairs, 1) loop
    if position(pairs[i] in d) = 0 then raise exception 'patch %: not found: %', fn, pairs[i]; end if;
    d := replace(d, pairs[i], pairs[i + 1]); i := i + 2;
  end loop;
  execute d;
end $$;

-- 1v1: your own score as it is; your rival's km rounded up like everyone's (whole km, swim to 0.5), and never their time, only who's ahead
select pg_temp.patch('public.ranked_rivals()'::regprocedure,
  'round(d.b::numeric / d.step)::bigint * d.step', $x$case when d.kind <> 'fastest' then ceil(d.b::numeric / d.step)::bigint * d.step end$x$,
  $x$case c.sport when 'run' then 200 when 'bike' then 500 else 50 end$x$, $x$case c.sport when 'swim' then 50 else 100 end$x$);

-- a phone still on the version before: no more calls once they're locked (race_call takes over)
select pg_temp.patch('public.bluff_call(int, jsonb, text, text[])'::regprocedure, 'public.bluff_phase(', 'public.race_phase(');

revoke all on function public.race_kms(public.bluff_calls), public.race_floor(uuid, text), public.race_seen(public.bluff_races, text, text, text, timestamptz), public.race_extra(public.bluff_races, text, timestamptz),
  public.race_tally(public.bluff_races, text, timestamptz, boolean), public.race_chart(public.bluff_races, timestamptz), public.bluff_pair(date), public.race_settle(public.bluff_races), public.bluff_roll(),
  public.race_record(bigint), public.race_club(bigint), public.race_box(public.bluff_races, uuid, timestamptz), public.race_old_tally(public.bluff_races, text, timestamptz),
  public.race_view(public.bluff_races, text, uuid, timestamptz), public.race_me(public.bluff_races, public.bluff_calls, timestamptz) from public, anon, authenticated;
revoke all on function public.race_state(), public.race_call(jsonb, jsonb), public.race_queue(text, int, text), public.race_throw(text, text, numeric), public.race_nudge(uuid), public.race_past(), public.race_open(bigint) from public, anon;
grant execute on function public.race_state(), public.race_call(jsonb, jsonb), public.race_queue(text, int, text), public.race_throw(text, text, numeric), public.race_nudge(uuid), public.race_past(), public.race_open(bigint) to authenticated;
