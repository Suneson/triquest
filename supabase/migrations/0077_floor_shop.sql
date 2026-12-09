-- 0077: floors in the shop (js/core/base-shop.js FLOORS). Five floors are everyone's; the rest come round one a day
-- at 2000 coins, bought through buy_base_item like the decor, held as user_gear rows 'floor-<material>'.

create or replace function public.base_shop_rules()
returns jsonb language sql immutable set search_path = public as $$
  select '{"since":"2026-12-07","perDay":4,"build":{"pool":{"coins":300,"level":1},"kettlebell-set":{"coins":300,"level":1},"dumbbell-rack":{"coins":500,"level":2},"punching-bag":{"coins":500,"level":2},"rowing-machine":{"coins":800,"level":3},"ice-bath":{"coins":300,"level":1},"hot-tub":{"coins":500,"level":2},"massage-gun":{"coins":500,"level":2},"massage-table":{"coins":800,"level":3},"boots":{"coins":800,"level":3},"sauna":{"coins":1200,"level":4},"float-pod":{"coins":1700,"level":5},"contrast-plunge":{"coins":2300,"level":6},"cryo":{"coins":3800,"level":8},"hyperbaric":{"coins":4700,"level":9},"hydro-treadmill":{"coins":3000,"level":7},"antigrav-treadmill":{"coins":6000,"level":10},"showcase":{"coins":600,"level":1}},"decor":[["drinks-fridge",260],["cone-stack",120],["shoe-rack",180],["hydration-table",160],["lockers-t1",300],["hurdles",200],["pool-bench",220],["watch-dock",320],["trophy-cabinet-t1",400],["agility-ladder",160],["towel-cart",200],["bike-workstand",260],["start-blocks",200],["room-smoothie-bar",600],["kickboards",140],["pool-shower",340],["run-pace-clock",360],["shoe-wall",280],["buoy-bin",140],["lockers-t2",520],["pool-start-block",200],["water-fountain",700],["fins-rack",180],["room-pantry",420],["diving-board",480],["trophy-cabinet-t2",900],["pool-pace-clock",340],["podium",800],["finish-arch",1200]],"floors":[["floor-locker-tiles",2000],["floor-spa-mosaic",2000],["floor-carpet-runner",2000],["floor-club-terrazzo",2000],["floor-stone-paving",2000],["floor-pool-deck",2000],["floor-slate",2000],["floor-club-green-carpet",2000],["floor-composite-deck",2000],["floor-rubber-track",2000],["floor-blue-track",2000]]}'::jsonb
$$;

insert into public.gear_catalog (id, kind, sport, slot, tier, cost, boost_bp, currency)
select f ->> 0, 'prop', null::text, 'floor', null::int, (f ->> 1)::int, 0, 'coins' from jsonb_array_elements(public.base_shop_rules() -> 'floors') as f
on conflict (id) do update set kind = excluded.kind, slot = excluded.slot, cost = excluded.cost, currency = excluded.currency;

create or replace function public.buy_base_item(p_item text)
returns json language plpgsql security definer set search_path = public as $$
declare
  uid   uuid := auth.uid();
  r     jsonb := public.base_shop_rules();
  b     jsonb := r -> 'build' -> p_item;
  n     int := jsonb_array_length(r -> 'decor');
  nf    int := jsonb_array_length(r -> 'floors');
  day   int := greatest(0, (now() at time zone 'utc')::date - (r ->> 'since')::date);
  cost  int; hall int; bal bigint;
begin
  if uid is null then raise exception 'gear:not_signed_in' using errcode = '28000'; end if;
  perform pg_advisory_xact_lock(hashtext('gear:' || uid::text));
  if b is not null then
    cost := (b ->> 'coins')::int;
    select 1 + count(*) into hall from public.builder_jobs j where j.user_id = uid and j.target = 'locker' and j.finishes_at <= now();
    if hall < (b ->> 'level')::int then raise exception 'gear:hall_low' using errcode = '22023'; end if;
  elsif exists (select 1 from jsonb_array_elements(r -> 'floors') f where f ->> 0 = p_item) then
    select (f ->> 1)::int into cost from jsonb_array_elements(r -> 'floors') f where f ->> 0 = p_item;
    if r -> 'floors' -> (day % nf) ->> 0 <> p_item then raise exception 'gear:not_today' using errcode = '22023'; end if;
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
