-- 0074_showcase.sql: the trophy showcase and the bosses' trophies (js/core/showcase.js, 9 Dec).
--   1. The showcase is for sale from base level 1 (600 coins) and a builder takes it to level 2 and 3 (a slot each):
--      base_shop_rules() and builder_rules() as js/core/base-shop.js and jobs.js hold them now.
--   2. boss_trophies(): the bosses you've beaten. A club that wins a race against the bosses wins every racer in it
--      the trophy of each boss in the team it beat.
--   3. base_view(): visitors get the trophies on your showcase (settings.showcase) with the rest of your base.
--   4. The boss board's prizes: when a month is over, the members of its top 3 clubs get that place's profile banner
--      and crest frame (user_flair), handed out the first time anyone asks after (boss_board_award()). You pick which
--      you show (set_flair); others see it on your profile (profile_flair).

create or replace function public.base_shop_rules()
returns jsonb language sql immutable set search_path = public as $$
  select '{"since":"2026-12-07","perDay":4,"build":{"pool":{"coins":300,"level":1},"kettlebell-set":{"coins":300,"level":1},"dumbbell-rack":{"coins":500,"level":2},"punching-bag":{"coins":500,"level":2},"rowing-machine":{"coins":800,"level":3},"ice-bath":{"coins":300,"level":1},"hot-tub":{"coins":500,"level":2},"massage-gun":{"coins":500,"level":2},"massage-table":{"coins":800,"level":3},"boots":{"coins":800,"level":3},"sauna":{"coins":1200,"level":4},"float-pod":{"coins":1700,"level":5},"contrast-plunge":{"coins":2300,"level":6},"cryo":{"coins":3800,"level":8},"hyperbaric":{"coins":4700,"level":9},"hydro-treadmill":{"coins":3000,"level":7},"antigrav-treadmill":{"coins":6000,"level":10},"showcase":{"coins":600,"level":1}},"decor":[["drinks-fridge",260],["cone-stack",120],["shoe-rack",180],["hydration-table",160],["lockers-t1",300],["hurdles",200],["pool-bench",220],["watch-dock",320],["trophy-cabinet-t1",400],["agility-ladder",160],["towel-cart",200],["bike-workstand",260],["start-blocks",200],["room-smoothie-bar",600],["kickboards",140],["pool-shower",340],["run-pace-clock",360],["shoe-wall",280],["buoy-bin",140],["lockers-t2",520],["pool-start-block",200],["water-fountain",700],["fins-rack",180],["room-pantry",420],["diving-board",480],["trophy-cabinet-t2",900],["pool-pace-clock",340],["podium",800],["finish-arch",1200]]}'::jsonb
$$;
create or replace function public.builder_rules()
returns jsonb language sql immutable set search_path = public as $$
  select '{"targets":{"locker":{"2":{"coins":1000,"hours":4},"3":{"coins":2500,"hours":12},"4":{"coins":4000,"hours":24},"5":{"coins":5000,"hours":36},"6":{"coins":6000,"hours":48},"7":{"coins":7000,"hours":72},"8":{"coins":8000,"hours":96},"9":{"coins":9000,"hours":120},"10":{"coins":10000,"hours":168}},"gel-stand":{"2":{"coins":400,"hours":2},"3":{"coins":900,"hours":6},"4":{"coins":1800,"hours":12},"5":{"coins":3500,"hours":24},"6":{"coins":6000,"hours":36}},"coffee-shop":{"2":{"coins":500,"hours":2},"3":{"coins":1000,"hours":6},"4":{"coins":2000,"hours":12},"5":{"coins":4000,"hours":24},"6":{"coins":7000,"hours":36}},"pool":{"2":{"coins":300,"hours":1},"3":{"coins":600,"hours":2},"4":{"coins":1000,"hours":4},"5":{"coins":1500,"hours":8},"6":{"coins":2000,"hours":12},"7":{"coins":2600,"hours":16},"8":{"coins":3200,"hours":24},"9":{"coins":4000,"hours":36},"10":{"coins":5000,"hours":48}},"ice-bath":{"2":{"coins":300,"hours":1},"3":{"coins":600,"hours":2},"4":{"coins":1000,"hours":4},"5":{"coins":1500,"hours":8},"6":{"coins":2000,"hours":12},"7":{"coins":2600,"hours":16},"8":{"coins":3200,"hours":24},"9":{"coins":4000,"hours":36},"10":{"coins":5000,"hours":48}},"hot-tub":{"2":{"coins":600,"hours":2},"3":{"coins":1000,"hours":4},"4":{"coins":1500,"hours":8},"5":{"coins":2000,"hours":12},"6":{"coins":2600,"hours":16},"7":{"coins":3200,"hours":24},"8":{"coins":4000,"hours":36},"9":{"coins":5000,"hours":48}},"massage-table":{"2":{"coins":1000,"hours":4},"3":{"coins":1500,"hours":8},"4":{"coins":2000,"hours":12},"5":{"coins":2600,"hours":16},"6":{"coins":3200,"hours":24},"7":{"coins":4000,"hours":36},"8":{"coins":5000,"hours":48}},"sauna":{"2":{"coins":1500,"hours":8},"3":{"coins":2000,"hours":12},"4":{"coins":2600,"hours":16},"5":{"coins":3200,"hours":24},"6":{"coins":4000,"hours":36},"7":{"coins":5000,"hours":48}},"float-pod":{"2":{"coins":2000,"hours":12},"3":{"coins":2600,"hours":16},"4":{"coins":3200,"hours":24},"5":{"coins":4000,"hours":36},"6":{"coins":5000,"hours":48}},"contrast-plunge":{"2":{"coins":2600,"hours":16},"3":{"coins":3200,"hours":24},"4":{"coins":4000,"hours":36},"5":{"coins":5000,"hours":48}},"hydro-treadmill":{"2":{"coins":3200,"hours":24},"3":{"coins":4000,"hours":36},"4":{"coins":5000,"hours":48}},"cryo":{"2":{"coins":4000,"hours":36},"3":{"coins":5000,"hours":48}},"hyperbaric":{"2":{"coins":5000,"hours":48}},"showcase":{"2":{"coins":1500,"hours":8},"3":{"coins":4000,"hours":24}}},"builders":{"blue":0,"red":1500,"green":3000,"gold":6000},"carbsPerCoin":1,"hall":"locker","caps":{"1":2,"2":3,"3":4,"4":5,"5":6,"6":6,"7":6,"8":6,"9":6,"10":6},"items":{"pool":1,"ice-bath":1,"hot-tub":2,"massage-table":3,"sauna":4,"float-pod":5,"contrast-plunge":6,"hydro-treadmill":7,"cryo":8,"hyperbaric":9,"showcase":1}}'::jsonb
$$;
insert into public.gear_catalog (id, kind, sport, slot, tier, cost, boost_bp, currency)
select k, 'prop', null::text, 'base', null::int, (v ->> 'coins')::int, 0, 'coins' from jsonb_each(public.base_shop_rules() -> 'build') as e(k, v)
on conflict (id) do update set kind = excluded.kind, slot = excluded.slot, cost = excluded.cost, currency = excluded.currency;

create or replace function public.boss_trophies() returns text[] language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct substr(b ->> 'key', 5) order by substr(b ->> 'key', 5)), '{}'::text[])
  from public.bluff_calls c join public.bluff_races r on r.id = c.race_id cross join jsonb_array_elements(r.bots) b
  where c.user_id = auth.uid() and c.side = 'a' and c.spot = 'in' and r.club_b is null and r.result ->> 'winner' = 'a'
    and b ->> 'key' like 'bot:%';
$$;
revoke all on function public.boss_trophies() from public, anon;
grant execute on function public.boss_trophies() to authenticated;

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
select pg_temp.patch('public.base_view(uuid)'::regprocedure, '''showcase''',
  array[$x$'trophyDisplay', s -> 'trophyDisplay')$x$], array[$x$'trophyDisplay', s -> 'trophyDisplay', 'showcase', s -> 'showcase')$x$]);

-- ---- 4. the boss board's banners and crest frames ---------------------------------------------------------------

create table if not exists public.user_flair (
  user_id uuid not null references auth.users (id) on delete cascade,
  month   date not null,
  place   int not null check (place between 1 and 3),
  club_id bigint references public.clubs (id) on delete set null,
  primary key (user_id, month)
);
create table if not exists public.user_flair_pick (
  user_id uuid primary key references auth.users (id) on delete cascade,
  banner  int check (banner between 1 and 3),
  frame   int check (frame between 1 and 3)
);
create table if not exists public.boss_board_done (month date primary key, at timestamptz not null default now());
alter table public.user_flair enable row level security;
alter table public.user_flair_pick enable row level security;
alter table public.boss_board_done enable row level security;
revoke all on public.user_flair, public.user_flair_pick, public.boss_board_done from anon, authenticated;

/** A month's boss board, best first: the clubs that beat the bosses, by their best margin a racer (as bluff_boss_board). */
create or replace function public.boss_board_top(p_month date) returns table (club bigint, place bigint) language sql stable security definer set search_path = public as $$
  with best as (
    select distinct on (r.club_a) r.club_a as club, (r.result ->> 'gap')::numeric / r.size as margin, r.week
    from public.bluff_races r
    where r.club_b is null and r.result ->> 'winner' = 'a' and r.club_a is not null
      and r.week >= p_month and r.week < (p_month + interval '1 month')::date
    order by r.club_a, (r.result ->> 'gap')::numeric / r.size desc, r.week)
  select b.club, row_number() over (order by round(b.margin, 1) desc, b.week, b.club) from best b;
$$;
revoke all on function public.boss_board_top(date) from public, anon, authenticated;

/** Hand out every finished month's prizes not handed out yet. */
create or replace function public.boss_board_award() returns void language plpgsql security definer set search_path = public as $$
declare m date; now_m date := date_trunc('month', public.bluff_now() at time zone 'utc')::date;
begin
  for m in select distinct date_trunc('month', r.week)::date from public.bluff_races r
           where r.club_b is null and r.week < now_m and not exists (select 1 from public.boss_board_done d where d.month = date_trunc('month', r.week)::date)
  loop
    insert into public.boss_board_done (month) values (m) on conflict do nothing;
    if not found then continue; end if;   -- someone else is handing this one out
    insert into public.user_flair (user_id, month, place, club_id)
      select cm.user_id, m, t.place, t.club from public.boss_board_top(m) t
      join public.club_members cm on cm.club_id = t.club and cm.left_at is null
      where t.place <= 3
    on conflict do nothing;
  end loop;
end $$;
revoke all on function public.boss_board_award() from public, anon, authenticated;

/** Yours: the places you've won (best first, once each) and the banner and frame you show. */
create or replace function public.my_flair() returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'flair:auth' using errcode = '42501'; end if;
  perform public.boss_board_award();
  return json_build_object(
    'won', coalesce((select json_agg(json_build_object('place', f.place, 'month', f.month) order by f.place, f.month desc) from public.user_flair f where f.user_id = uid), '[]'::json),
    'banner', (select banner from public.user_flair_pick where user_id = uid),
    'frame', (select frame from public.user_flair_pick where user_id = uid));
end $$;

/** Choose what you show: a place you've won, or null for none. */
create or replace function public.set_flair(p_banner int, p_frame int) returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'flair:auth' using errcode = '42501'; end if;
  if (p_banner is not null and not exists (select 1 from public.user_flair where user_id = uid and place = p_banner))
     or (p_frame is not null and not exists (select 1 from public.user_flair where user_id = uid and place = p_frame)) then
    raise exception 'flair:not_won' using errcode = '22023';
  end if;
  insert into public.user_flair_pick (user_id, banner, frame) values (uid, p_banner, p_frame)
    on conflict (user_id) do update set banner = excluded.banner, frame = excluded.frame;
  return public.my_flair();
end $$;

/** What someone shows on their profile. */
create or replace function public.profile_flair(p_user uuid) returns json language sql stable security definer set search_path = public as $$
  select json_build_object('banner', p.banner, 'frame', p.frame) from public.user_flair_pick p where p.user_id = p_user;
$$;
revoke all on function public.my_flair(), public.set_flair(int, int), public.profile_flair(uuid) from public, anon;
grant execute on function public.my_flair(), public.set_flair(int, int), public.profile_flair(uuid) to authenticated;
