-- 0070_visits.sql: visiting other players' bases (9 Dec 2026).
--
-- Anyone signed in may LOOK at anyone's base (read-only): base_view() returns what the base is drawn from.
-- Walking around in it and using its recovery machines is for friends only, and each host can switch either off
-- per friend (friend_perms; no row = both on).

create table if not exists public.friend_perms (
  owner     uuid not null references auth.users (id) on delete cascade,   -- the host
  friend    uuid not null references auth.users (id) on delete cascade,
  walk      boolean not null default true,    -- may walk around in the host's base
  machines  boolean not null default true,    -- may recover in the host's machines
  updated_at timestamptz not null default now(),
  primary key (owner, friend)
);
alter table public.friend_perms enable row level security;
drop policy if exists friend_perms_read on public.friend_perms;
create policy friend_perms_read on public.friend_perms for select using (auth.uid() = owner or auth.uid() = friend);
-- writes go through set_friend_perms()

create or replace function public.are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.friendships f
                 where f.status = 'accepted' and f.ended_at is null
                   and ((f.requester = a and f.addressee = b) or (f.requester = b and f.addressee = a)));
$$;

/** What `p_uid`'s base is drawn from, read-only, plus what the caller may do there. */
create or replace function public.base_view(p_uid uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  friends boolean;
  perm record;
  s jsonb;
begin
  if me is null then raise exception 'sign in first'; end if;
  friends := me <> p_uid and public.are_friends(me, p_uid);
  select walk, machines into perm from public.friend_perms where owner = p_uid and friend = me;
  select settings into s from public.profiles where id = p_uid;
  return jsonb_build_object(
    'uid', p_uid,
    'name', (select coalesce(display_name, username) from public.profiles where id = p_uid),
    'friends', friends,
    'can_walk', friends and coalesce(perm.walk, true),
    'can_use', friends and coalesce(perm.machines, true),
    'placements', coalesce((select jsonb_agg(jsonb_build_object('item_id', item_id, 'room', room, 'u', u, 'v', v, 'face', face, 'stashed', stashed))
                            from public.user_placements where user_id = p_uid), '[]'::jsonb),
    'base_items', coalesce((select jsonb_agg(jsonb_build_object('item_id', item_id)) from public.user_base_items where user_id = p_uid), '[]'::jsonb),
    'gear', coalesce((select jsonb_agg(jsonb_build_object('item_id', item_id, 'acquired_at', acquired_at)) from public.user_gear where user_id = p_uid), '[]'::jsonb),
    'builds', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'builder', builder, 'target', target, 'to_level', to_level,
                                                            'started_at', started_at, 'finishes_at', finishes_at))
                        from public.builder_jobs where user_id = p_uid), '[]'::jsonb),
    -- only what the base is drawn from, never the rest of their settings
    'island', coalesce((select jsonb_agg(jsonb_build_object('piece', piece, 'cost', cost, 'started_at', started_at, 'finishes_at', finishes_at, 'spot', spot))
                        from public.user_island where user_id = p_uid), '[]'::jsonb),
    'settings', jsonb_build_object('scenery', s -> 'scenery', 'floorPaint', s -> 'floorPaint', 'walls', s -> 'walls',
                                   'trophyDisplay', s -> 'trophyDisplay')
  );
end;
$$;
grant execute on function public.base_view(uuid) to authenticated;

/** The host's switches for one friend. */
create or replace function public.set_friend_perms(p_friend uuid, p_walk boolean, p_machines boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  insert into public.friend_perms (owner, friend, walk, machines, updated_at)
  values (auth.uid(), p_friend, p_walk, p_machines, now())
  on conflict (owner, friend) do update set walk = excluded.walk, machines = excluded.machines, updated_at = now();
end;
$$;
grant execute on function public.set_friend_perms(uuid, boolean, boolean) to authenticated;

-- only signed-in players, through these functions
revoke execute on function public.base_view(uuid) from public, anon;
revoke execute on function public.set_friend_perms(uuid, boolean, boolean) from public, anon;
revoke execute on function public.are_friends(uuid, uuid) from public, anon, authenticated;
