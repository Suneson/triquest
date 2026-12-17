-- 0097: club room phase 4 (17 Dec).
-- The news table and the photo wall join the club shop (club_base_rules again, from 0083's generated block).
-- Emotes: wave is free, the rest are bought once with coins (js/core/emotes.js), kept in user_gear as emote-<id>.

create or replace function public.emote_rules()
returns jsonb language sql immutable set search_path = public as $$
  select '{"wave":0,"clap":300,"fistpump":400,"flex":600,"dance":800}'::jsonb;
$$;

create or replace function public.buy_emote(p_id text) returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); cost int := (public.emote_rules() ->> p_id)::int; item text := 'emote-' || p_id; bal bigint;
begin
  if uid is null then raise exception 'gear:not_signed_in' using errcode = '28000'; end if;
  if cost is null or cost <= 0 then raise exception 'gear:unknown_item' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('gear:' || uid::text));
  if exists (select 1 from public.user_gear where user_id = uid and item_id = item) then raise exception 'gear:owned' using errcode = '22023'; end if;
  select f.coins into bal from public.wallet_fold(uid) f;
  if coalesce(bal, 0) < cost then raise exception 'gear:insufficient' using errcode = '22023'; end if;
  insert into public.coin_spends (user_id, item_id, coins, currency) values (uid, item, cost, 'coins');
  insert into public.user_gear (user_id, item_id) values (uid, item);
  return public.wallet_for(uid);
end $$;
revoke all on function public.buy_emote(text) from public, anon;
grant execute on function public.buy_emote(text) to authenticated;

-- The news table: daily sports headlines per language, fetched by the sports-news edge function at most every
-- 12 hours and kept here, so players never wait on the news sites (supabase/functions/sports-news).
create table if not exists public.sports_news (
  lang       text primary key check (lang in ('en', 'es')),
  items      jsonb not null default '[]'::jsonb,
  fetched_at timestamptz not null default now()
);
alter table public.sports_news enable row level security;
drop policy if exists sports_news_read on public.sports_news;
create policy sports_news_read on public.sports_news for select to authenticated using (true);

-- The photo wall: real photos from the club (finishes, rides, meet-ups), in the private bucket club-photos under
-- <club id>/<file>. Members see and add them; the one who added a photo and the club's leaders delete it; a report
-- hides it from the wall at once until someone looks at it.
create table if not exists public.club_photos (
  id         bigserial primary key,
  club_id    bigint not null references public.clubs(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  path       text not null unique,
  caption    text check (caption is null or char_length(caption) <= 80),
  hidden     boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists club_photos_club on public.club_photos (club_id, created_at desc);
alter table public.club_photos enable row level security;

create or replace function public.club_role(p_club bigint, p_user uuid default auth.uid()) returns text
language sql stable security definer set search_path = public as $$
  select role from public.club_members where club_id = p_club and user_id = p_user and left_at is null limit 1;
$$;
revoke all on function public.club_role(bigint, uuid) from public, anon;
grant execute on function public.club_role(bigint, uuid) to authenticated;

-- the bucket and its rules (skipped where there is no storage, as in the tests)
do $do$ begin
  if to_regclass('storage.buckets') is null then return; end if;
  execute $q$insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('club-photos', 'club-photos', false, 1048576, array['image/jpeg', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = 1048576, allowed_mime_types = array['image/jpeg', 'image/webp']$q$;
  execute $q$drop policy if exists club_photos_read on storage.objects$q$;
  execute $q$create policy club_photos_read on storage.objects for select to authenticated
  using (bucket_id = 'club-photos' and public.club_role(case when split_part(name, '/', 1) ~ '^[0-9]+$' then split_part(name, '/', 1)::bigint end) is not null)$q$;
  execute $q$drop policy if exists club_photos_add on storage.objects$q$;
  execute $q$create policy club_photos_add on storage.objects for insert to authenticated
  with check (bucket_id = 'club-photos' and owner = auth.uid() and public.club_role(case when split_part(name, '/', 1) ~ '^[0-9]+$' then split_part(name, '/', 1)::bigint end) is not null)$q$;
  execute $q$drop policy if exists club_photos_remove on storage.objects$q$;
  execute $q$create policy club_photos_remove on storage.objects for delete to authenticated
  using (bucket_id = 'club-photos' and (owner = auth.uid()
    or public.club_role(case when split_part(name, '/', 1) ~ '^[0-9]+$' then split_part(name, '/', 1)::bigint end) in ('owner', 'co_leader')))$q$;
end $do$;

/** The wall: the club's last photos that nobody reported, newest first. */
create or replace function public.club_photo_list(p_club bigint) returns json language plpgsql stable security definer set search_path = public as $$
begin
  if public.club_role(p_club) is null then raise exception 'club:not_member' using errcode = '42501'; end if;
  return coalesce((select json_agg(x order by x.created_at desc) from (
    select p.id, p.path, p.caption, p.created_at, p.user_id, coalesce(pr.username, pr.display_name) as name
    from public.club_photos p left join public.profiles pr on pr.id = p.user_id
    where p.club_id = p_club and not p.hidden order by p.created_at desc limit 60) x), '[]'::json);
end $$;

/** A photo put on the wall (after its file is uploaded): 12 a day each. */
create or replace function public.club_photo_add(p_club bigint, p_path text, p_caption text) returns bigint language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); nid bigint;
begin
  if uid is null or public.club_role(p_club) is null then raise exception 'club:not_member' using errcode = '42501'; end if;
  if split_part(p_path, '/', 1) <> p_club::text then raise exception 'club:bad_path' using errcode = '22023'; end if;
  if (select count(*) from public.club_photos where user_id = uid and created_at > now() - interval '1 day') >= 12 then
    raise exception 'club:too_many' using errcode = '22023'; end if;
  insert into public.club_photos (club_id, user_id, path, caption) values (p_club, uid, p_path, nullif(left(btrim(coalesce(p_caption, '')), 80), '')) returning id into nid;
  return nid;
end $$;

/** Taken off the wall by whoever added it or a leader; returns the file path for the app to delete. */
create or replace function public.club_photo_delete(p_id bigint) returns text language plpgsql security definer set search_path = public as $$
declare r public.club_photos;
begin
  select * into r from public.club_photos where id = p_id;
  if r.id is null then raise exception 'club:gone' using errcode = '22023'; end if;
  if r.user_id <> auth.uid() and coalesce(public.club_role(r.club_id), '') not in ('owner', 'co_leader') then
    raise exception 'club:not_allowed' using errcode = '42501'; end if;
  delete from public.club_photos where id = p_id;
  return r.path;
end $$;

/** Reported: hidden from the wall at once, and a report for us to look at. */
create or replace function public.club_photo_report(p_id bigint, p_note text default null) returns void language plpgsql security definer set search_path = public as $$
declare r public.club_photos;
begin
  select * into r from public.club_photos where id = p_id;
  if r.id is null or public.club_role(r.club_id) is null then raise exception 'club:not_member' using errcode = '42501'; end if;
  update public.club_photos set hidden = true where id = p_id;
  insert into public.player_reports (reported, reporter, reason, note, quote) values (r.user_id, auth.uid(), 'photo', left(p_note, 300), 'club photo ' || r.path);
end $$;

revoke all on function public.club_photo_list(bigint), public.club_photo_add(bigint, text, text), public.club_photo_delete(bigint), public.club_photo_report(bigint, text) from public, anon;
grant execute on function public.club_photo_list(bigint), public.club_photo_add(bigint, text, text), public.club_photo_delete(bigint), public.club_photo_report(bigint, text) to authenticated;

create or replace function public.club_base_rules()
returns jsonb language sql immutable set search_path = public as $$
  select '{"shareBp":2000,"levelCost":[0,0,500,1200,2500,4000,6000,9000,12000,16000,22000],"giveWeek":5000,"given":{"hall-statue":1,"mission-board-locker":1,"clan-chess-table":1,"start-blocks":1,"treadmill":1,"smart-bike":1,"gel-stand":3,"coffee-shop":5},"freeFloors":["gym-mat","hall-wood","polished-concrete","club-parquet","club-carpet"],"shop":{"pool":[1,300],"kettlebell-set":[1,300],"dumbbell-rack":[2,500],"punching-bag":[2,500],"rowing-machine":[3,800],"ice-bath":[1,300],"hot-tub":[2,500],"massage-gun":[2,500],"massage-table":[3,800],"boots":[3,800],"sauna":[4,1200],"float-pod":[5,1700],"contrast-plunge":[6,2300],"cryo":[8,3800],"hyperbaric":[9,4700],"hydro-treadmill":[7,3000],"antigrav-treadmill":[10,6000],"clan-bar-counter-long":[1,480],"clan-bar-counter-corner":[1,480],"clan-back-bar-shelves":[1,380],"clan-beer-tap":[1,110],"clan-espresso-machine-vintage":[1,110],"clan-decanters":[1,130],"clan-brass-till":[1,110],"clan-champagne-bucket":[1,110],"clan-cake-stand":[1,110],"clan-cocktail-station":[1,180],"clan-coffee-cart":[1,280],"clan-chesterfield-sofa":[1,460],"clan-chesterfield-armchair":[1,180],"clan-wingback-chair":[1,180],"clan-corner-sofa":[1,830],"clan-ottoman":[1,180],"clan-bar-stool":[1,110],"clan-leather-bench":[1,280],"clan-coffee-table":[1,230],"clan-side-table":[1,110],"clan-high-table":[1,180],"clan-card-table":[1,310],"clan-pool-table":[1,580],"clan-cue-rack":[1,180],"clan-darts-board":[1,280],"clan-arcade-cabinet":[1,180],"clan-pinball-machine":[1,180],"clan-table-football":[1,310],"clan-shuffleboard":[1,380],"clan-jukebox":[1,310],"clan-fireplace":[1,530],"clan-grandfather-clock":[1,230],"clan-globe-bar":[1,180],"clan-bookcase":[1,330],"clan-upright-piano":[1,380],"clan-gramophone":[1,130],"clan-phone-box":[1,310],"clan-floor-lamp":[1,110],"clan-trophy-cabinet":[1,380],"clan-penny-farthing":[1,230],"clan-potted-palm":[1,230],"clan-persian-rug":[1,680],"clan-tartan-rug":[1,580],"club-half-wall":[1,160],"club-half-wall-corner":[1,180],"club-arch-wall":[1,210],"club-doorway-wall":[1,210],"club-pillar":[1,110],"club-bookcase-divider":[1,160],"club-planter-divider":[1,180],"club-folding-screen":[1,180],"club-rope-posts":[1,130],"club-dais":[1,480],"drinks-fridge":[1,260],"cone-stack":[1,120],"shoe-rack":[1,180],"hydration-table":[1,160],"lockers-t1":[1,300],"hurdles":[1,200],"pool-bench":[1,220],"watch-dock":[1,320],"trophy-cabinet-t1":[1,400],"agility-ladder":[1,160],"towel-cart":[1,200],"bike-workstand":[1,260],"room-smoothie-bar":[1,600],"kickboards":[1,140],"pool-shower":[1,340],"run-pace-clock":[1,360],"shoe-wall":[1,280],"buoy-bin":[1,140],"lockers-t2":[1,520],"pool-start-block":[1,200],"water-fountain":[1,700],"fins-rack":[1,180],"room-pantry":[1,420],"diving-board":[1,480],"trophy-cabinet-t2":[1,900],"pool-pace-clock":[1,340],"podium":[1,800],"finish-arch":[1,1200],"club-trophy-shelf":[1,160],"club-news-table":[2,400],"club-photo-wall":[2,500],"club-pet-house-1":[1,600],"club-pet-house-2":[4,2500],"club-pet-house-3":[7,6000],"club-pet-house-4":[10,12000],"floor-locker-tiles":[1,1000],"floor-spa-mosaic":[1,1000],"floor-carpet-runner":[1,1000],"floor-club-terrazzo":[1,1000],"floor-stone-paving":[1,1000],"floor-pool-deck":[1,1000],"floor-slate":[1,1000],"floor-club-green-carpet":[1,1000],"floor-composite-deck":[1,1000],"floor-rubber-track":[1,1000],"floor-blue-track":[1,1000]}}'::jsonb;
$$;
