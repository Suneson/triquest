-- 0063_bluff_race.sql: the club race, "Call the bluff" (js/core/bluff.js has the same rules; tests/bluff-sql.test.js
-- holds the two together). It replaces the midweek Club Wars board.
--
--   Thursday      call your weekend in race points. Nobody sees it. Calling puts you in.
--   Friday        clubs are paired (no rival near your size and pace: a team of bosses), the calls are shown, go
--   your first workout opens a box: a banana for a rival who'll miss their call, or a gel for a teammate who'll make it
--   Sunday 12:00  fog: the rivals disappear, no more items
--   Sunday 20:00  the line. 21:00 the result. Till Thursday it stays up.
--
-- Strava's rules: another player's phone gets no km, sport, time or points. Only the call they typed in, each team's
-- share of the road in steps of 5%, and at the end who made their call.

create or replace function public.bluff_rules() returns jsonb language sql immutable as $$
  select '{"dayCap":30,"minCall":3,"maxCall":90,"maxFloor":60,"floor":0.9,"made":0.1,"jump":0.1,"slip":0.2,"gel":0.05,"sizes":[6,3,2,1],"road":1.2,"win":150,"kept":50,"emotes":["laugh","doubt","shh","flex","banana","gg"]}'::jsonb
$$;

create table if not exists public.bluff_races (
  id       bigint generated always as identity primary key,
  week     date not null,                                        -- its Friday
  size     int not null check (size between 1 and 6),
  club_a   bigint references public.clubs (id) on delete set null,
  club_b   bigint references public.clubs (id) on delete set null,  -- null: the bosses
  bots     jsonb not null default '[]'::jsonb,                   -- [{key, call, total}]
  swapped  boolean not null default false,
  result   jsonb                                                 -- {winner, a, b, players: {key: {made, slip, jump}}}
);
create index if not exists bluff_races_week on public.bluff_races (week);
create table if not exists public.bluff_calls (
  week     date not null,
  user_id  uuid not null references auth.users (id) on delete cascade,
  club_id  bigint references public.clubs (id) on delete set null,
  call     int not null check (call between 1 and 90),
  floor    int not null,
  look     jsonb not null default '{}'::jsonb,
  at       timestamptz not null default clock_timestamp(),
  race_id  bigint references public.bluff_races (id) on delete set null,
  side     text check (side in ('a', 'b')),
  spot     text not null default 'in' check (spot in ('in', 'reserve', 'out')),
  points   numeric,                                              -- settled: your own, for you only
  final    numeric,
  coins    int not null default 0,
  paid_at  timestamptz,
  emote    text,
  emote_at timestamptz,
  primary key (week, user_id)
);
create index if not exists bluff_calls_race on public.bluff_calls (race_id);
create index if not exists bluff_calls_user on public.bluff_calls (user_id);
create table if not exists public.bluff_items (
  race_id  bigint not null references public.bluff_races (id) on delete cascade,
  by_key   text not null,
  kind     text not null check (kind in ('banana', 'gel')),
  target   text not null,
  at       timestamptz not null,
  primary key (race_id, by_key),
  unique (race_id, kind, target)
);
create table if not exists public.bluff_weeks (week date primary key, paired_at timestamptz not null default now());
alter table public.bluff_races enable row level security;
alter table public.bluff_calls enable row level security;
alter table public.bluff_items enable row level security;
alter table public.bluff_weeks enable row level security;
revoke all on public.bluff_races, public.bluff_calls, public.bluff_items, public.bluff_weeks from anon, authenticated;

-- ---- the clock -------------------------------------------------------------------------------------------------

create or replace function public.bluff_now() returns timestamptz language sql stable as $$ select now() $$;
/** The Friday of the round p_at is in: a round goes from Thursday to the next Thursday (UTC). */
create or replace function public.bluff_week(p_at timestamptz) returns date language sql immutable as $$
  select d - ((extract(isodow from d)::int + 3) % 7) + 1 from (select (p_at at time zone 'utc')::date as d) x;
$$;
create or replace function public.bluff_go(p_week date) returns timestamptz language sql immutable as $$ select p_week::timestamp at time zone 'utc' $$;
create or replace function public.bluff_phase(p_week date, p_at timestamptz) returns text language sql immutable set search_path = public as $$
  select case when p_at < g then 'call' when p_at < g + interval '60 hours' then 'race' when p_at < g + interval '68 hours' then 'fog'
              when p_at < g + interval '69 hours' then 'count' else 'done' end from (select public.bluff_go(p_week) as g) x;
$$;

-- ---- points ----------------------------------------------------------------------------------------------------

/** Race points between two moments: 1 km run = 3 km ride = 333 m swim, at most 30 a (UTC) day. */
create or replace function public.bluff_sum(p_user uuid, p_from timestamptz, p_to timestamptz) returns numeric language sql stable security definer set search_path = public as $$
  select coalesce(sum(least((public.bluff_rules() ->> 'dayCap')::numeric, d.s)), 0)
  from (select sum(c.wkm) as s from public.siege_counted(p_user, p_from, p_to) c group by (c.at at time zone 'utc')::date) d;
$$;
/** The lowest you can call: 90% of your pace over the last 7 days, for three days. */
create or replace function public.bluff_floor(p_user uuid) returns int language sql stable security definer set search_path = public as $$
  select greatest((r ->> 'minCall')::int, least((r ->> 'maxFloor')::int,
    ceil(public.bluff_sum(p_user, public.bluff_now() - interval '7 days', public.bluff_now()) * 3 / 7 * (r ->> 'floor')::numeric)::int))
  from (select public.bluff_rules() as r) x;
$$;
/** A racer's points so far (p_key: a user's id, or bot:<boss>). */
create or replace function public.bluff_points(p_race public.bluff_races, p_key text, p_at timestamptz) returns numeric language plpgsql stable security definer set search_path = public as $$
declare g timestamptz := public.bluff_go(p_race.week);
begin
  if p_key like 'bot:%' then
    return coalesce((select (b ->> 'total')::numeric from jsonb_array_elements(p_race.bots) b where b ->> 'key' = p_key), 0)
      * greatest(0, least(1, extract(epoch from p_at - g) / (68 * 3600)));
  end if;
  return public.bluff_sum(p_key::uuid, g, least(p_at, g + interval '68 hours'));
end $$;
/** What a racer brings to the line: their points, and what the call was worth (bluffScore in js/core/bluff.js). */
create or replace function public.bluff_score(p_points numeric, p_call numeric, p_banana boolean, p_gel boolean) returns numeric language sql immutable set search_path = public as $$
  select greatest(0, p_points + p_call * case when p_points >= p_call
      then (r ->> 'made')::numeric + case when p_banana then (r ->> 'jump')::numeric else 0 end + case when p_gel then (r ->> 'gel')::numeric else 0 end
      else case when p_banana then -(r ->> 'slip')::numeric else 0 end end)
  from (select public.bluff_rules() as r) x;
$$;

/** Everyone in a race's line-up: key, side, call. */
create or replace function public.bluff_lineup(p_race public.bluff_races) returns table (key text, side text, call numeric) language sql stable security definer set search_path = public as $$
  select c.user_id::text, c.side, c.call::numeric from public.bluff_calls c where c.race_id = p_race.id and c.spot = 'in'
  union all
  select b ->> 'key', 'b', (b ->> 'call')::numeric from jsonb_array_elements(p_race.bots) b;
$$;

-- ---- pairing, reserves, the result -----------------------------------------------------------------------------

create or replace function public.bluff_pair(p_week date) returns void language plpgsql security definer set search_path = public as $$
declare me record; foe record; has_foe boolean; per int; rid bigint; go timestamptz := public.bluff_go(p_week); boss record; b jsonb; k text; c int; i int; t text; pool jsonb;
begin
  insert into public.bluff_weeks (week) values (p_week) on conflict do nothing;
  if not found then return; end if;
  -- every club with a caller: how many race (6, 3, or the two or one it has) and their average pace
  select coalesce(jsonb_agg(jsonb_build_object('club', q.club_id, 'n', q.n,
      'pace', (select avg(z.floor) from (select x.floor from public.bluff_calls x where x.week = p_week and x.club_id = q.club_id order by x.at, x.user_id limit q.n) z))), '[]'::jsonb) into pool
    from (select club_id, case when count(*) >= 6 then 6 when count(*) >= 3 then 3 else count(*)::int end as n
          from public.bluff_calls where week = p_week and club_id is not null group by club_id) q;
  loop
    select p.* into me from jsonb_to_recordset(pool) as p(club bigint, n int, pace numeric) order by p.n desc, p.pace desc, p.club limit 1;
    exit when not found;
    -- the same size (or a 6 against a 3), and neither much more than twice as fast; the nearest pace first
    select p.* into foe from jsonb_to_recordset(pool) as p(club bigint, n int, pace numeric)
      where p.club <> me.club and (p.n = me.n or (p.n >= 3 and me.n >= 3)) and greatest(p.pace, me.pace) <= 2 * least(p.pace, me.pace) + 3
      order by abs(p.n - me.n), abs(p.pace - me.pace), p.club limit 1;
    has_foe := found;
    per := case when has_foe then least(me.n, foe.n) else me.n end;
    select coalesce(jsonb_agg(e), '[]'::jsonb) into pool from jsonb_array_elements(pool) e where (e ->> 'club')::bigint <> me.club and (not has_foe or (e ->> 'club')::bigint <> foe.club);
    insert into public.bluff_races (week, size, club_a, club_b) values (p_week, per, me.club, case when has_foe then foe.club end) returning id into rid;
    update public.bluff_calls x set race_id = rid, side = case when x.club_id = me.club then 'a' else 'b' end, spot = case when s.r <= per then 'in' else 'reserve' end
      from (select y.user_id, row_number() over (partition by y.club_id order by y.at, y.user_id) as r from public.bluff_calls y
            where y.week = p_week and (y.club_id = me.club or (has_foe and y.club_id = foe.club))) s
      where x.week = p_week and x.user_id = s.user_id;
    continue when has_foe;
    b := '[]'; i := 0;
    for boss in select s.id from public.siege_bosses s where s.n < 8 order by md5(rid || ':' || s.id) limit per loop
      select x.call into c from public.bluff_calls x where x.race_id = rid and x.spot = 'in' order by x.at, x.user_id offset i limit 1;
      c := least(90, greatest(3, round(c * (0.85 + 0.3 * random()))))::int;
      b := b || jsonb_build_object('key', 'bot:' || boss.id, 'call', c, 'total', round((c * (0.75 + 0.5 * random()))::numeric, 1));
      i := i + 1;
    end loop;
    update public.bluff_races set bots = b where id = rid;
    -- the bosses' boxes: a banana or a gel each, from Saturday morning on
    for i in 0 .. per - 1 loop
      k := b -> i ->> 'key'; t := null;
      if per > 1 and random() < 0.5 then
        insert into public.bluff_items values (rid, k, 'gel', b -> ((i + 1) % per) ->> 'key', go + make_interval(hours => 32 + i * 3)) on conflict do nothing;
      else
        select x.user_id::text into t from public.bluff_calls x where x.race_id = rid and x.spot = 'in'
          and not exists (select 1 from public.bluff_items y where y.race_id = rid and y.kind = 'banana' and y.target = x.user_id::text) order by random() limit 1;
        if t is not null then insert into public.bluff_items values (rid, k, 'banana', t, go + make_interval(hours => 32 + i * 3)) on conflict do nothing; end if;
      end if;
    end loop;
  end loop;
end $$;

/** Sunday 00:00: a reserve who has trained takes the place of a teammate who hasn't. */
create or replace function public.bluff_swap(p_race public.bluff_races) returns void language plpgsql security definer set search_path = public as $$
declare o record; r record; till timestamptz := public.bluff_go(p_race.week) + interval '48 hours';
begin
  for o in select * from public.bluff_calls x where x.race_id = p_race.id and x.spot = 'in' order by x.call desc, x.user_id loop
    continue when public.bluff_points(p_race, o.user_id::text, till) > 0;
    select c.* into r from public.bluff_calls c where c.race_id = p_race.id and c.side = o.side and c.spot = 'reserve'
      and public.bluff_points(p_race, c.user_id::text, till) > 0 order by c.at, c.user_id limit 1;
    continue when not found;
    update public.bluff_calls set spot = 'out' where week = o.week and user_id = o.user_id;
    update public.bluff_calls set spot = 'in' where week = r.week and user_id = r.user_id;
  end loop;
  update public.bluff_races set swapped = true where id = p_race.id;
end $$;

create or replace function public.bluff_settle(p_race public.bluff_races) returns void language plpgsql security definer set search_path = public as $$
declare x record; p numeric; s numeric; a numeric := 0; b numeric := 0; who jsonb := '{}'; win text; rl jsonb := public.bluff_rules(); done timestamptz := public.bluff_go(p_race.week) + interval '69 hours';
begin
  for x in select l.*, exists (select 1 from public.bluff_items i where i.race_id = p_race.id and i.kind = 'banana' and i.target = l.key) as banana,
             exists (select 1 from public.bluff_items i where i.race_id = p_race.id and i.kind = 'gel' and i.target = l.key) as gel from public.bluff_lineup(p_race) l loop
    p := public.bluff_points(p_race, x.key, done); s := public.bluff_score(p, x.call, x.banana, x.gel);
    if x.side = 'a' then a := a + s; else b := b + s; end if;
    who := who || jsonb_build_object(x.key, jsonb_build_object('made', p >= x.call, 'jump', x.banana and p >= x.call, 'slip', x.banana and p < x.call));
    if x.key not like 'bot:%' then update public.bluff_calls set points = p, final = round(s, 1) where week = p_race.week and user_id = x.key::uuid; end if;
  end loop;
  win := case when abs(a - b) < 0.05 then 'tie' when a > b then 'a' else 'b' end;
  -- the loser's share of the winner's road, in steps of 5%: never a number you could count someone's km back from
  update public.bluff_races set result = jsonb_build_object('winner', win, 'players', who,
      'a', case when win in ('a', 'tie') then 1 else least(0.95, round(a / b * 20) / 20) end,
      'b', case when win in ('b', 'tie') then 1 else least(0.95, round(b / a * 20) / 20) end) where id = p_race.id;
  update public.bluff_calls c set paid_at = public.bluff_now(),
      coins = case when c.points > 0 and c.side = win then (rl ->> 'win')::int else 0 end + case when c.points >= c.call then (rl ->> 'kept')::int else 0 end
    where c.race_id = p_race.id and c.spot = 'in';
end $$;

/** Whatever is due: the pairing, the reserves, the results. Hourly (pg_cron) and whenever someone opens the race. */
create or replace function public.bluff_roll() returns void language plpgsql security definer set search_path = public as $$
declare w date := public.bluff_week(public.bluff_now()); r public.bluff_races;
begin
  if (public.bluff_now() >= public.bluff_go(w) and not exists (select 1 from public.bluff_weeks where week = w))
     or exists (select 1 from public.bluff_races x where x.result is null and (public.bluff_now() >= public.bluff_go(x.week) + interval '69 hours'
       or (not x.swapped and public.bluff_now() >= public.bluff_go(x.week) + interval '48 hours'))) then
    perform pg_advisory_xact_lock(hashtext('bluff_roll'));
    if public.bluff_now() >= public.bluff_go(w) then perform public.bluff_pair(w); end if;
    for r in select * from public.bluff_races x where x.result is null and not x.swapped and public.bluff_now() >= public.bluff_go(x.week) + interval '48 hours' loop perform public.bluff_swap(r); end loop;
    for r in select * from public.bluff_races x where x.result is null and public.bluff_now() >= public.bluff_go(x.week) + interval '69 hours' loop perform public.bluff_settle(r); end loop;
  end if;
end $$;

-- ---- what the app calls ----------------------------------------------------------------------------------------

create or replace function public.bluff_state() returns json language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); t timestamptz := public.bluff_now(); w date := public.bluff_week(t); ph text; go timestamptz;
  mine public.bluff_calls; cid bigint; r public.bluff_races; my_side text; pts numeric; road numeric; teams json;
begin
  if uid is null then raise exception 'bluff:auth' using errcode = '42501'; end if;
  perform public.bluff_roll();
  ph := public.bluff_phase(w, t); go := public.bluff_go(w);
  select * into mine from public.bluff_calls where week = w and user_id = uid;
  cid := case when ph = 'call' or mine.club_id is null then public.my_club_id() else mine.club_id end;
  if ph = 'call' then
    return json_build_object('now', t, 'go', go, 'phase', ph,
      'club', (select json_build_object('id', c.id, 'name', c.name, 'crest', c.crest) from public.clubs c where c.id = cid),
      'me', json_build_object('key', uid, 'call', mine.call, 'floor', coalesce(mine.floor, public.bluff_floor(uid))),
      'in', (select coalesce(json_agg(json_build_object('key', c.user_id, 'name', coalesce(p.display_name, 'Athlete'), 'look', c.look) order by c.at), '[]'::json)
             from public.bluff_calls c left join public.profiles p on p.id = c.user_id where c.week = w and c.club_id = cid));
  end if;
  if mine.race_id is not null then select * into r from public.bluff_races where id = mine.race_id; my_side := mine.side;
  elsif cid is not null then
    select * into r from public.bluff_races x where x.week = w and cid in (x.club_a, x.club_b) limit 1;
    my_side := case when r.club_a = cid then 'a' else 'b' end;
  end if;
  if r.id is not null then
    pts := case when mine.race_id is not null then coalesce(mine.points, public.bluff_points(r, uid::text, t)) end;
    select greatest(1, max(q.s)) * (public.bluff_rules() ->> 'road')::numeric into road from (select sum(l.call) as s from public.bluff_lineup(r) l group by l.side) q;
    select json_agg(json_build_object(
        'club', (select json_build_object('name', c.name, 'crest', c.crest) from public.clubs c where c.id = case when s.side = 'a' then r.club_a else r.club_b end),
        'bots', s.side = 'b' and jsonb_array_length(r.bots) > 0,
        'share', case when r.result is not null then (r.result ->> s.side)::numeric
                      when ph <> 'race' and s.side <> my_side then null
                      else least(1, round((select coalesce(sum(public.bluff_points(r, l.key, t)), 0) from public.bluff_lineup(r) l where l.side = s.side) / road * 20) / 20) end,
        'players', (select json_agg(json_build_object('key', z.key, 'name', z.name, 'look', z.look, 'call', z.call, 'spot', z.spot, 'emote', z.emote, 'emoteAt', z.emote_at,
              'banana', (select json_build_object('by', i.by_key) from public.bluff_items i where i.race_id = r.id and i.kind = 'banana' and i.target = z.key and i.at <= t),
              'gel', (select json_build_object('by', i.by_key) from public.bluff_items i where i.race_id = r.id and i.kind = 'gel' and i.target = z.key and i.at <= t),
              'end', r.result -> 'players' -> z.key) order by z.o, z.at, z.key)
            from (select c.user_id::text as key, coalesce(p.display_name, 'Athlete') as name, c.look, c.call, c.spot, c.emote, c.emote_at, c.at, case c.spot when 'in' then 0 else 1 end as o
                    from public.bluff_calls c left join public.profiles p on p.id = c.user_id where c.race_id = r.id and c.side = s.side
                  union all
                  select b ->> 'key', null, null, (b ->> 'call')::int, 'in', null, null, null, 0 from jsonb_array_elements(r.bots) b where s.side = 'b') z)
      ) order by s.side <> my_side) into teams
    from (values ('a'), ('b')) s(side);
  end if;
  return json_build_object('now', t, 'go', go, 'phase', ph,
    'club', (select json_build_object('id', c.id, 'name', c.name, 'crest', c.crest) from public.clubs c where c.id = cid),
    'me', case when mine.race_id is null then null else json_build_object('key', uid, 'call', mine.call, 'points', trunc(pts, 1), 'final', mine.final, 'coins', mine.coins, 'spot', mine.spot,
        'item', (select json_build_object('kind', i.kind, 'target', i.target) from public.bluff_items i where i.race_id = r.id and i.by_key = uid::text),
        'box', ph = 'race' and mine.spot = 'in' and pts > 0 and not exists (select 1 from public.bluff_items i where i.race_id = r.id and i.by_key = uid::text)) end,
    'race', case when r.id is null then null else json_build_object('id', r.id, 'size', r.size, 'teams', teams,
        'won', case when r.result is null then null when r.result ->> 'winner' = 'tie' then 'tie' when r.result ->> 'winner' = my_side then 'us' else 'them' end) end);
end $$;

/** Thursday: call your weekend (again: change it). */
create or replace function public.bluff_call(p_call int, p_look jsonb default null) returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); w date := public.bluff_week(public.bluff_now()); cid bigint := public.my_club_id(); f int;
begin
  if uid is null then raise exception 'bluff:auth' using errcode = '42501'; end if;
  if cid is null then raise exception 'bluff:club' using errcode = '22023'; end if;
  if public.bluff_phase(w, public.bluff_now()) <> 'call' then raise exception 'bluff:closed' using errcode = '22023'; end if;
  f := coalesce((select c.floor from public.bluff_calls c where c.week = w and c.user_id = uid), public.bluff_floor(uid));
  if p_call is null or p_call < f or p_call > (public.bluff_rules() ->> 'maxCall')::int then raise exception 'bluff:range' using errcode = '22023'; end if;
  insert into public.bluff_calls (week, user_id, club_id, call, floor, look) values (w, uid, cid, p_call, f,
      case when jsonb_typeof(p_look) = 'object' and length(p_look::text) < 900 then p_look else '{}'::jsonb end)
    on conflict (week, user_id) do update set call = excluded.call, club_id = excluded.club_id, look = excluded.look;
  return public.bluff_state();
end $$;

/** Your box: a banana in front of a rival, or a gel for a teammate. Once. */
create or replace function public.bluff_throw(p_kind text, p_target text) returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); t timestamptz := public.bluff_now(); w date := public.bluff_week(t); m public.bluff_calls; r public.bluff_races; s text;
begin
  if uid is null then raise exception 'bluff:auth' using errcode = '42501'; end if;
  perform public.bluff_roll();
  select * into m from public.bluff_calls where week = w and user_id = uid;
  if m.race_id is null then raise exception 'bluff:out' using errcode = '22023'; end if;
  if public.bluff_phase(w, t) <> 'race' then raise exception 'bluff:fog' using errcode = '22023'; end if;
  select * into r from public.bluff_races where id = m.race_id for update;
  if m.spot <> 'in' or public.bluff_points(r, uid::text, t) <= 0 then raise exception 'bluff:nobox' using errcode = '22023'; end if;
  if exists (select 1 from public.bluff_items where race_id = r.id and by_key = uid::text) then raise exception 'bluff:used' using errcode = '22023'; end if;
  select l.side into s from public.bluff_lineup(r) l where l.key = p_target;
  if p_kind is null or p_kind not in ('banana', 'gel') or s is null or p_target = uid::text or (p_kind = 'banana') = (s = m.side) then raise exception 'bluff:target' using errcode = '22023'; end if;
  if exists (select 1 from public.bluff_items where race_id = r.id and kind = p_kind and target = p_target) then raise exception 'bluff:taken' using errcode = '22023'; end if;
  insert into public.bluff_items values (r.id, uid::text, p_kind, p_target, t);
  return public.bluff_state();
end $$;

create or replace function public.bluff_emote(p_emote text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not jsonb_exists(public.bluff_rules() -> 'emotes', coalesce(p_emote, '')) then raise exception 'bluff:target' using errcode = '22023'; end if;
  update public.bluff_calls set emote = p_emote, emote_at = public.bluff_now()
    where week = public.bluff_week(public.bluff_now()) and user_id = auth.uid() and race_id is not null and (emote_at is null or emote_at < public.bluff_now() - interval '3 seconds');
end $$;

-- everything above is private but these four
revoke all on function public.bluff_sum(uuid, timestamptz, timestamptz), public.bluff_floor(uuid), public.bluff_points(public.bluff_races, text, timestamptz), public.bluff_lineup(public.bluff_races),
  public.bluff_pair(date), public.bluff_swap(public.bluff_races), public.bluff_settle(public.bluff_races), public.bluff_roll(),
  public.bluff_state(), public.bluff_call(int, jsonb), public.bluff_throw(text, text), public.bluff_emote(text) from public, anon, authenticated;
grant execute on function public.bluff_state(), public.bluff_call(int, jsonb), public.bluff_throw(text, text), public.bluff_emote(text) to authenticated;

-- the coins: 150 for a win you trained for, 50 for making your call
do $$
declare d text := replace(pg_get_functiondef('public.wallet_fold(uuid)'::regprocedure), E'\r', ''); a text := 'from public.builder_jobs b where b.user_id = p_user';
begin
  if position('public.bluff_calls' in d) > 0 then return; end if;
  if position(a in d) = 0 then raise exception 'wallet_fold: not found'; end if;
  execute replace(d, a, a || $x$
      union all
      select to_char(f.paid_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 15, 'bluff:' || f.week, f.coins::bigint, 0
      from public.bluff_calls f where f.user_id = p_user and f.paid_at is not null and f.coins > 0$x$);
end $$;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then execute $q$select cron.schedule('bluff-roll', '2 * * * *', 'select public.bluff_roll()')$q$; end if;
end $$;
