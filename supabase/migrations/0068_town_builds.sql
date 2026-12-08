-- 0068_town_builds.sql: the town round the gym starts unbuilt (js/app/town-view.js).
--
-- The club house and the MOSKE store are ruins, the coffee and gel shops empty plots. Each is paid for once and
-- takes a few minutes (it was two hours). Everyone who already has an account keeps all four standing.
-- The rules are js/core/island.js's (tests/island-sql.test.js holds them together).

create or replace function public.island_rules()
returns jsonb language sql immutable set search_path = public as $$
  select '{"minutes":{"club":2,"store":2,"gel":5,"coffee":10,"pool":120,"market":120},"pieces":{"club":100,"store":100,"gel":200,"coffee":300,"pool":350,"market":600},"standCost":400,"spots":[1,2,3,4,5,6,7,8,9]}'::jsonb;
$$;

alter table public.user_island drop constraint if exists user_island_piece_check;
alter table public.user_island add constraint user_island_piece_check check (piece in ('club', 'store', 'gel', 'coffee', 'pool', 'market', 'stand'));

create or replace function public.start_island_build(p_piece text)
returns json language plpgsql security definer set search_path = public as $$
declare
  uid   uuid := auth.uid();
  rules jsonb := public.island_rules();
  cost  int := (rules -> 'pieces' ->> p_piece)::int;
  bal   bigint;
begin
  if uid is null then raise exception 'gear:not_signed_in' using errcode = '28000'; end if;
  if cost is null then raise exception 'gear:unknown_piece' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('gear:' || uid::text));
  if exists (select 1 from public.user_island i where i.user_id = uid and i.piece = p_piece) then
    raise exception 'gear:owned' using errcode = '22023';
  end if;
  select f.coins into bal from public.wallet_fold(uid) f;
  if bal < cost then raise exception 'gear:insufficient' using errcode = '22023'; end if;
  insert into public.user_island (user_id, piece, cost, started_at, finishes_at)
  values (uid, p_piece, cost, now(), now() + make_interval(mins => (rules -> 'minutes' ->> p_piece)::int));
  return public.wallet_for(uid);
end;
$$;

-- the accounts there are now keep their town, free of charge; a rebuild still going is done
insert into public.user_island (user_id, piece, cost, started_at, finishes_at)
select u.id, p.piece, 0, now(), now() from auth.users u cross join (values ('club'), ('store'), ('gel'), ('coffee')) p(piece)
on conflict (user_id, piece) do nothing;
update public.user_island set finishes_at = now() where piece = 'club' and finishes_at > now();
