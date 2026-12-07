-- 0060_club_room_and_base_shop.sql: one club room for the whole club, and the base's machines and decor in the shop.
--
--   1. club_rooms          a club's room: what stands in it, its painted floor and its walls. Every member sees it;
--                          the leader and co-leaders change it (club_room_put). Starts as the leader's own room was.
--   2. club_room_people    who's in the room and where they stand or sit, with the look they wear; live to clubmates
--   3. base_shop_rules(), buy_base_item()   machines by the base's level, decor by the day (js/core/base-shop.js)
--   4. builder_rules()     the machines can be upgraded; start_builder_job() holds each to the base's level

create or replace function pg_temp.patch(fn regprocedure, variadic pairs text[]) returns void language plpgsql as $$
declare d text := replace(pg_get_functiondef(fn), E'\r', ''); i int := 1;
begin
  while i < array_length(pairs, 1) loop
    if position(pairs[i] in d) = 0 then raise exception 'patch %: not found: %', fn, pairs[i]; end if;
    d := replace(d, pairs[i], pairs[i + 1]); i := i + 2;
  end loop;
  execute d;
end $$;

-- ---- 1. the club's room -------------------------------------------------------------------------------------

create table if not exists public.club_rooms (
  club_id    bigint primary key references public.clubs (id) on delete cascade,
  items      jsonb not null default '{}'::jsonb,   -- { itemId: { u, v, face, by } }
  floor      jsonb not null default '{}'::jsonb,   -- { 'u,v': material }
  walls      jsonb not null default '{}'::jsonb,   -- { 'u,v': style }
  updated_at timestamptz not null default now()
);
alter table public.club_rooms enable row level security;
drop policy if exists club_rooms_read on public.club_rooms;
create policy club_rooms_read on public.club_rooms for select using (public.is_club_member(club_id));
revoke all on public.club_rooms from anon, authenticated;
grant select on public.club_rooms to authenticated;

-- each club starts with the room its leader had made for themselves
insert into public.club_rooms (club_id, items, floor, walls)
select m.club_id,
  coalesce((select jsonb_object_agg(p.item_id, jsonb_build_object('u', p.u, 'v', p.v, 'face', p.face, 'by', m.user_id))
            from public.user_placements p where p.user_id = m.user_id and p.room = 'club' and not p.stashed), '{}'::jsonb),
  coalesce((select f.settings -> 'floorPaint' -> 'club-32' from public.profiles f where f.id = m.user_id), '{}'::jsonb),
  coalesce((select f.settings -> 'walls' -> 'club-32' from public.profiles f where f.id = m.user_id), '{}'::jsonb)
from public.club_members m where m.role = 'owner' and m.left_at is null
on conflict (club_id) do nothing;

/** Change the room: an item (p_key, null value takes it out), or the whole 'floor' or 'walls'. Leaders only. */
create or replace function public.club_room_put(p_part text, p_value jsonb, p_key text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cid bigint; rl text;
  val jsonb := nullif(p_value, 'null'::jsonb);
begin
  select m.club_id, m.role into cid, rl from public.club_members m where m.user_id = uid and m.left_at is null limit 1;
  if cid is null then raise exception 'club:not_member' using errcode = '42501'; end if;
  if rl not in ('owner', 'co_leader') then raise exception 'club:not_leader' using errcode = '42501'; end if;
  if pg_column_size(p_value) > 60000 then raise exception 'club:too_big' using errcode = '22023'; end if;
  insert into public.club_rooms (club_id) values (cid) on conflict (club_id) do nothing;
  if p_part = 'item' then
    if p_key is null or p_key !~ '^[a-z0-9-]{1,40}$' then raise exception 'club:bad_item' using errcode = '22023'; end if;
    if val is null then
      update public.club_rooms set items = items - p_key, updated_at = now() where club_id = cid;
      return;
    end if;
    if jsonb_typeof(val) <> 'object' or coalesce((val ->> 'u')::int, -1) not between 0 and 47 or coalesce((val ->> 'v')::int, -1) not between 0 and 47
       or coalesce(val ->> 'face', 'a') not in ('a', 'b', 'c', 'd') then
      raise exception 'club:bad_item' using errcode = '22023';
    end if;
    update public.club_rooms set updated_at = now(), items = items || jsonb_build_object(p_key, jsonb_build_object(
      'u', (val ->> 'u')::int, 'v', (val ->> 'v')::int, 'face', val ->> 'face', 'by', coalesce(items -> p_key ->> 'by', uid::text)))
    where club_id = cid and (items ? p_key or (select count(*) from jsonb_object_keys(items)) < 200);
  elsif p_part in ('floor', 'walls') then
    if val is null or jsonb_typeof(val) <> 'object' then raise exception 'club:bad_item' using errcode = '22023'; end if;
    if p_part = 'floor' then update public.club_rooms set floor = val, updated_at = now() where club_id = cid;
    else update public.club_rooms set walls = val, updated_at = now() where club_id = cid; end if;
  else
    raise exception 'club:bad_item' using errcode = '22023';
  end if;
end $$;
revoke all on function public.club_room_put(text, jsonb, text) from public, anon;
grant execute on function public.club_room_put(text, jsonb, text) to authenticated;

-- ---- 2. who's in it -----------------------------------------------------------------------------------------

create table if not exists public.club_room_people (
  user_id uuid primary key references auth.users (id) on delete cascade,
  club_id bigint not null references public.clubs (id) on delete cascade,
  u       smallint not null check (u between 0 and 47),
  v       smallint not null check (v between 0 and 47),
  sit     text check (sit ~ '^[a-z0-9-]{1,40}(:[0-9])?$'),
  look    jsonb not null default '{}'::jsonb,
  here    boolean not null default true,
  seen_at timestamptz not null default now()
);
create index if not exists club_room_people_club on public.club_room_people (club_id);
alter table public.club_room_people enable row level security;
drop policy if exists club_room_people_read on public.club_room_people;
create policy club_room_people_read on public.club_room_people for select using (public.is_club_member(club_id));
revoke all on public.club_room_people from anon, authenticated;
grant select on public.club_room_people to authenticated;

/** I'm in my club's room at (u, v), on this seat or on foot; p_here false when I go out. */
create or replace function public.club_room_here(p_u int, p_v int, p_sit text, p_look jsonb, p_here boolean default true)
returns void language plpgsql security definer set search_path = public as $$
declare cid bigint := public.my_club_id();
begin
  if cid is null then return; end if;
  if pg_column_size(p_look) > 2000 then raise exception 'club:too_big' using errcode = '22023'; end if;
  insert into public.club_room_people as t (user_id, club_id, u, v, sit, look, here, seen_at)
  values (auth.uid(), cid, p_u, p_v, p_sit, coalesce(p_look, '{}'::jsonb), p_here, now())
  on conflict (user_id) do update set club_id = excluded.club_id, u = excluded.u, v = excluded.v, sit = excluded.sit,
    look = excluded.look, here = excluded.here, seen_at = now();
end $$;
revoke all on function public.club_room_here(int, int, text, jsonb, boolean) from public, anon;
grant execute on function public.club_room_here(int, int, text, jsonb, boolean) to authenticated;

-- out of the club, out of its room
create or replace function public.club_room_left() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.left_at is not null and old.left_at is null then
    delete from public.club_room_people where user_id = new.user_id;
  end if;
  return null;
end $$;
drop trigger if exists club_room_left on public.club_members;
create trigger club_room_left after update of left_at on public.club_members for each row execute function public.club_room_left();

do $$ begin
  alter publication supabase_realtime add table public.club_rooms, public.club_room_people;
exception when duplicate_object then null; end $$;

-- ---- 3. the base in the shop --------------------------------------------------------------------------------

create or replace function public.base_shop_rules()
returns jsonb language sql immutable set search_path = public as $$
  select '{"since":"2026-12-07","perDay":4,"build":{"pool":{"coins":300,"level":1},"kettlebell-set":{"coins":300,"level":1},"dumbbell-rack":{"coins":500,"level":2},"punching-bag":{"coins":500,"level":2},"rowing-machine":{"coins":800,"level":3},"ice-bath":{"coins":300,"level":1},"hot-tub":{"coins":500,"level":2},"massage-gun":{"coins":500,"level":2},"massage-table":{"coins":800,"level":3},"boots":{"coins":800,"level":3},"sauna":{"coins":1200,"level":4},"float-pod":{"coins":1700,"level":5},"contrast-plunge":{"coins":2300,"level":6},"cryo":{"coins":3800,"level":8},"hyperbaric":{"coins":4700,"level":9},"hydro-treadmill":{"coins":3000,"level":7},"antigrav-treadmill":{"coins":6000,"level":10}},"decor":[["drinks-fridge",260],["cone-stack",120],["shoe-rack",180],["hydration-table",160],["lockers-t1",300],["hurdles",200],["pool-bench",220],["watch-dock",320],["trophy-cabinet-t1",400],["agility-ladder",160],["towel-cart",200],["bike-workstand",260],["start-blocks",200],["room-smoothie-bar",600],["kickboards",140],["pool-shower",340],["run-pace-clock",360],["shoe-wall",280],["buoy-bin",140],["lockers-t2",520],["pool-start-block",200],["water-fountain",700],["fins-rack",180],["room-pantry",420],["diving-board",480],["trophy-cabinet-t2",900],["pool-pace-clock",340],["podium",800],["finish-arch",1200]]}'::jsonb;
$$;
grant execute on function public.base_shop_rules() to authenticated, anon;

insert into public.gear_catalog (id, kind, sport, slot, tier, cost, boost_bp, currency)
select k, 'prop', null::text, 'base', null::int, (v ->> 'coins')::int, 0, 'coins' from jsonb_each(public.base_shop_rules() -> 'build') as e(k, v)
union all
select d ->> 0, 'prop', null::text, 'base', null::int, (d ->> 1)::int, 0, 'coins' from jsonb_array_elements(public.base_shop_rules() -> 'decor') as d
on conflict (id) do update set kind = excluded.kind, slot = excluded.slot, cost = excluded.cost, currency = excluded.currency;

do $$ begin
  -- only buy_base_item() sells them
  perform pg_temp.patch('public.buy_gear(text)', '  if c.kind = ''prop'' and c.slot = ''builder'' then',
    E'  if c.kind = ''prop'' and c.slot = ''base'' then raise exception ''gear:shop_only'' using errcode = ''22023''; end if;\n  if c.kind = ''prop'' and c.slot = ''builder'' then');
end $$;

create or replace function public.buy_base_item(p_item text)
returns json language plpgsql security definer set search_path = public as $$
declare
  uid   uuid := auth.uid();
  r     jsonb := public.base_shop_rules();
  b     jsonb := r -> 'build' -> p_item;
  n     int := jsonb_array_length(r -> 'decor');
  day   int := greatest(0, (now() at time zone 'utc')::date - (r ->> 'since')::date);
  cost  int; hall int; bal bigint;
begin
  if uid is null then raise exception 'gear:not_signed_in' using errcode = '28000'; end if;
  perform pg_advisory_xact_lock(hashtext('gear:' || uid::text));
  if b is not null then
    cost := (b ->> 'coins')::int;
    select 1 + count(*) into hall from public.builder_jobs j where j.user_id = uid and j.target = 'locker' and j.finishes_at <= now();
    if hall < (b ->> 'level')::int then raise exception 'gear:hall_low' using errcode = '22023'; end if;
  else
    select (d ->> 1)::int into cost from jsonb_array_elements(r -> 'decor') d where d ->> 0 = p_item;
    if cost is null then raise exception 'gear:unknown_item' using errcode = '22023'; end if;
    if not exists (select 1 from generate_series(0, (r ->> 'perDay')::int - 1) i
                   where r -> 'decor' -> ((day * (r ->> 'perDay')::int + i) % n) ->> 0 = p_item) then
      raise exception 'gear:not_today' using errcode = '22023';
    end if;
  end if;
  if exists (select 1 from public.user_gear where user_id = uid and item_id = p_item)
     or exists (select 1 from public.user_base_items where user_id = uid and item_id = p_item) then
    raise exception 'gear:owned' using errcode = '22023';
  end if;
  select f.coins into bal from public.wallet_fold(uid) f;
  if bal < cost then raise exception 'gear:insufficient' using errcode = '22023'; end if;
  insert into public.coin_spends (user_id, item_id, coins, currency) values (uid, p_item, cost, 'coins');
  insert into public.user_gear (user_id, item_id) values (uid, p_item);
  return public.wallet_for(uid);
end $$;
revoke all on function public.buy_base_item(text) from public, anon;
grant execute on function public.buy_base_item(text) to authenticated;

-- ---- 4. upgrading the machines ------------------------------------------------------------------------------

create or replace function public.builder_rules()
returns jsonb language sql immutable set search_path = public as $$
  select '{"targets":{"locker":{"2":{"coins":1000,"hours":4},"3":{"coins":2500,"hours":12},"4":{"coins":4000,"hours":24},"5":{"coins":5000,"hours":36},"6":{"coins":6000,"hours":48},"7":{"coins":7000,"hours":72},"8":{"coins":8000,"hours":96},"9":{"coins":9000,"hours":120},"10":{"coins":10000,"hours":168}},"gel-stand":{"2":{"coins":400,"hours":2},"3":{"coins":900,"hours":6},"4":{"coins":1800,"hours":12},"5":{"coins":3500,"hours":24},"6":{"coins":6000,"hours":36}},"coffee-shop":{"2":{"coins":500,"hours":2},"3":{"coins":1000,"hours":6},"4":{"coins":2000,"hours":12},"5":{"coins":4000,"hours":24},"6":{"coins":7000,"hours":36}},"pool":{"2":{"coins":300,"hours":1},"3":{"coins":600,"hours":2},"4":{"coins":1000,"hours":4},"5":{"coins":1500,"hours":8},"6":{"coins":2000,"hours":12},"7":{"coins":2600,"hours":16},"8":{"coins":3200,"hours":24},"9":{"coins":4000,"hours":36},"10":{"coins":5000,"hours":48}},"ice-bath":{"2":{"coins":300,"hours":1},"3":{"coins":600,"hours":2},"4":{"coins":1000,"hours":4},"5":{"coins":1500,"hours":8},"6":{"coins":2000,"hours":12},"7":{"coins":2600,"hours":16},"8":{"coins":3200,"hours":24},"9":{"coins":4000,"hours":36},"10":{"coins":5000,"hours":48}},"hot-tub":{"2":{"coins":600,"hours":2},"3":{"coins":1000,"hours":4},"4":{"coins":1500,"hours":8},"5":{"coins":2000,"hours":12},"6":{"coins":2600,"hours":16},"7":{"coins":3200,"hours":24},"8":{"coins":4000,"hours":36},"9":{"coins":5000,"hours":48}},"massage-table":{"2":{"coins":1000,"hours":4},"3":{"coins":1500,"hours":8},"4":{"coins":2000,"hours":12},"5":{"coins":2600,"hours":16},"6":{"coins":3200,"hours":24},"7":{"coins":4000,"hours":36},"8":{"coins":5000,"hours":48}},"sauna":{"2":{"coins":1500,"hours":8},"3":{"coins":2000,"hours":12},"4":{"coins":2600,"hours":16},"5":{"coins":3200,"hours":24},"6":{"coins":4000,"hours":36},"7":{"coins":5000,"hours":48}},"float-pod":{"2":{"coins":2000,"hours":12},"3":{"coins":2600,"hours":16},"4":{"coins":3200,"hours":24},"5":{"coins":4000,"hours":36},"6":{"coins":5000,"hours":48}},"contrast-plunge":{"2":{"coins":2600,"hours":16},"3":{"coins":3200,"hours":24},"4":{"coins":4000,"hours":36},"5":{"coins":5000,"hours":48}},"hydro-treadmill":{"2":{"coins":3200,"hours":24},"3":{"coins":4000,"hours":36},"4":{"coins":5000,"hours":48}},"cryo":{"2":{"coins":4000,"hours":36},"3":{"coins":5000,"hours":48}},"hyperbaric":{"2":{"coins":5000,"hours":48}}},"builders":{"blue":0,"red":1500,"green":3000,"gold":6000},"hall":"locker","caps":{"1":2,"2":3,"3":4,"4":5,"5":6,"6":6,"7":6,"8":6,"9":6,"10":6},"items":{"pool":1,"ice-bath":1,"hot-tub":2,"massage-table":3,"sauna":4,"float-pod":5,"contrast-plunge":6,"hydro-treadmill":7,"cryo":8,"hyperbaric":9}}'::jsonb;
$$;
grant execute on function public.builder_rules() to authenticated, anon;

do $$ begin
  perform pg_temp.patch('public.start_builder_job(text,text)',
    '    if lvl + 1 > coalesce(', $p$    if rules -> 'items' ? p_target then
      -- a machine: yours, and never ahead of the base's theme (testers have them all)
      if lvl + (rules -> 'items' ->> p_target)::int > hall then raise exception 'gear:hall_low' using errcode = '22023'; end if;
      if not exists (select 1 from public.user_gear g where g.user_id = uid and g.item_id = p_target)
         and not exists (select 1 from public.user_base_items g where g.user_id = uid and g.item_id = p_target)
         and not exists (select 1 from public.app_admins a where a.user_id = uid) then
        raise exception 'gear:not_owned' using errcode = '22023';
      end if;
    elsif lvl + 1 > coalesce($p$);
end $$;
