-- 0056_club_door.sql: finding a club and getting in (docs/SOCIAL.md).
--
--   clubs.privacy      'open' (anyone walks in), 'request' (ask; the leader or a co-leader answers in the club
--                      chat; what every club starts as) or 'private' (invite only)
--   club_requests      who asked to join which club
--   browse_clubs       every club with people in it, by any part of its name, with its trophies
--   club_door          your club's privacy and, for its leader and co-leaders, who's asking
--   club_set_role      the leader promotes and demotes; handing over the lead makes the old leader a co-leader
--   club_remove        the leader removes anyone, a co-leader removes members; once removed, even an open club is
--                      by request for that person
--
-- A club everyone has left is closed: it isn't listed and nobody can walk into it, so its old chat stays its own.

alter table public.clubs add column if not exists privacy text not null default 'request';
alter table public.clubs drop constraint if exists clubs_privacy_check;
alter table public.clubs add constraint clubs_privacy_check check (privacy in ('open', 'request', 'private'));
alter table public.club_members add column if not exists removed boolean not null default false;

create table if not exists public.club_requests (
  id           bigint generated always as identity primary key,
  club_id      bigint not null references public.clubs (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  created_at   timestamptz not null default now(),
  responded_at timestamptz,
  responded_by uuid references auth.users (id) on delete set null,
  accepted     boolean
);
create unique index if not exists club_requests_open on public.club_requests (club_id, user_id) where responded_at is null;
create index if not exists club_requests_user on public.club_requests (user_id) where responded_at is null;
alter table public.club_requests enable row level security;
-- no policies: read and written only through the functions below

-- 'owner', 'co_leader', 'member' or null: your role in your club
create or replace function public.my_club_role()
returns text language sql stable security definer set search_path = public as $$
  select m.role from public.club_members m where m.user_id = auth.uid() and m.left_at is null limit 1;
$$;

-- put someone in a club (the size checked under a lock) and close what else they had asked for
create or replace function public.club_put_in(p_club bigint, p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('club:' || p_user::text));
  perform pg_advisory_xact_lock(hashtext('club-size:' || p_club::text));
  if exists (select 1 from public.club_members where user_id = p_user and left_at is null) then
    raise exception 'club:already_in' using errcode = '22023';
  end if;
  if (select count(*) from public.club_members where club_id = p_club and left_at is null) >= (public.club_rules() ->> 'maxMembers')::int then
    raise exception 'club:full' using errcode = '22023';
  end if;
  insert into public.club_members (club_id, user_id, role) values (p_club, p_user, 'member');
  update public.club_requests set responded_at = now(), accepted = (club_id = p_club) where user_id = p_user and responded_at is null;
end;
$$;

-- ask to join: an open club lets you straight in ('joined'), a club by request tells its leaders ('requested')
create or replace function public.join_club(p_club bigint)
returns text language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  c   public.clubs;
  me  text;
  rid bigint;
begin
  if uid is null then raise exception 'club:not_signed_in' using errcode = '28000'; end if;
  if public.my_club_id() is not null then raise exception 'club:already_in' using errcode = '22023'; end if;
  select * into c from public.clubs where id = p_club;
  if not found or not exists (select 1 from public.club_members where club_id = p_club and left_at is null) then
    raise exception 'club:gone' using errcode = '22023';
  end if;
  if c.privacy = 'private' then raise exception 'club:private' using errcode = '22023'; end if;
  if c.privacy = 'open' and not exists (select 1 from public.club_members where club_id = p_club and user_id = uid and removed) then
    perform public.club_put_in(p_club, uid);
    return 'joined';
  end if;
  if (select count(*) from public.club_members where club_id = p_club and left_at is null) >= (public.club_rules() ->> 'maxMembers')::int then
    raise exception 'club:full' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('club:' || uid::text));
  if (select count(*) from public.club_requests where user_id = uid and responded_at is null) >= 5 then
    raise exception 'club:too_many' using errcode = '22023';
  end if;
  -- turned down or taken back: the same club once a day
  if exists (select 1 from public.club_requests where club_id = p_club and user_id = uid and responded_at is not null
      and accepted is not true and created_at > now() - interval '1 day') then
    raise exception 'club:asked' using errcode = '22023';
  end if;
  insert into public.club_requests (club_id, user_id) values (p_club, uid) on conflict do nothing returning id into rid;
  if rid is not null then
    select coalesce(display_name, 'An athlete') into me from public.profiles where id = uid;
    insert into public.notifications (user_id, kind, title, data)
    select m.user_id, 'club_request', me || ' wants to join ' || c.name,
           jsonb_build_object('request_id', rid, 'club_id', c.id, 'club', c.name, 'from', me)
    from public.club_members m where m.club_id = p_club and m.left_at is null and m.role in ('owner', 'co_leader');
  end if;
  return 'requested';
end;
$$;

create or replace function public.cancel_club_request(p_club bigint)
returns void language sql security definer set search_path = public as $$
  update public.club_requests set responded_at = now(), accepted = false
   where club_id = p_club and user_id = auth.uid() and responded_at is null;
$$;

-- the leader or a co-leader answers: 'accepted', 'declined' or 'gone' (taken back, or they joined another club)
create or replace function public.respond_club_request(p_request bigint, p_accept boolean)
returns text language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  r   public.club_requests;
  c   public.clubs;
begin
  if coalesce(public.my_club_role(), '') not in ('owner', 'co_leader') then
    raise exception 'club:not_leader' using errcode = '42501';
  end if;
  select * into r from public.club_requests where id = p_request and club_id = public.my_club_id() and responded_at is null for update;
  if not found then return 'gone'; end if;
  if exists (select 1 from public.club_members where user_id = r.user_id and left_at is null) then
    update public.club_requests set responded_at = now(), responded_by = uid, accepted = false where id = r.id;
    return 'gone';
  end if;
  if p_accept then
    perform public.club_put_in(r.club_id, r.user_id);
    select * into c from public.clubs where id = r.club_id;
    insert into public.notifications (user_id, kind, title, data)
    values (r.user_id, 'club_joined', 'You''re in ' || c.name, jsonb_build_object('club_id', c.id, 'club', c.name));
  end if;
  update public.club_requests set responded_at = coalesce(responded_at, now()), responded_by = uid, accepted = coalesce(p_accept, false) where id = r.id;
  update public.notifications set read_at = now()
   where kind = 'club_request' and (data ->> 'request_id')::bigint = r.id and read_at is null;
  return case when p_accept then 'accepted' else 'declined' end;
end;
$$;

create or replace function public.set_club_privacy(p_privacy text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if public.my_club_role() is distinct from 'owner' then raise exception 'club:not_leader' using errcode = '42501'; end if;
  if p_privacy is null or p_privacy not in ('open', 'request', 'private') then raise exception 'club:privacy' using errcode = '22023'; end if;
  update public.clubs set privacy = p_privacy where id = public.my_club_id();
end;
$$;

-- promote, demote, or hand over the lead
create or replace function public.club_set_role(p_user uuid, p_role text)
returns void language plpgsql security definer set search_path = public as $$
declare cid bigint := public.my_club_id();
begin
  if public.my_club_role() is distinct from 'owner' then raise exception 'club:not_leader' using errcode = '42501'; end if;
  if p_role is null or p_role not in ('owner', 'co_leader', 'member') or p_user = auth.uid() then raise exception 'club:bad_role' using errcode = '22023'; end if;
  update public.club_members set role = p_role where club_id = cid and user_id = p_user and left_at is null;
  if not found then raise exception 'club:not_in_club' using errcode = '22023'; end if;
  if p_role = 'owner' then
    update public.club_members set role = 'co_leader' where club_id = cid and user_id = auth.uid() and left_at is null;
  end if;
end;
$$;

create or replace function public.club_remove(p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  cid  bigint := public.my_club_id();
  mine text := coalesce(public.my_club_role(), '');
begin
  if mine not in ('owner', 'co_leader') then raise exception 'club:not_leader' using errcode = '42501'; end if;
  if p_user = auth.uid() then raise exception 'club:bad_role' using errcode = '22023'; end if;
  update public.club_members set left_at = now(), role = 'member', removed = true
   where club_id = cid and user_id = p_user and left_at is null and (mine = 'owner' or role = 'member');
  if not found then raise exception 'club:not_leader' using errcode = '42501'; end if;
end;
$$;

-- leaving costs nothing; a co-leader takes the club on, else its longest-standing member
create or replace function public.leave_club()
returns void language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  m   public.club_members;
begin
  if uid is null then raise exception 'club:not_signed_in' using errcode = '28000'; end if;
  select * into m from public.club_members where user_id = uid and left_at is null;
  if not found then return; end if;
  update public.club_members set left_at = now(), role = 'member' where id = m.id;
  if m.role = 'owner' then
    update public.club_members set role = 'owner'
     where id = (select id from public.club_members where club_id = m.club_id and left_at is null order by (role = 'co_leader') desc, joined_at, id limit 1);
  end if;
end;
$$;

-- every club with people in it, by any part of its name; the ones you can get into first, then by trophies
create or replace function public.browse_clubs(p_query text default '')
returns table (id bigint, name text, crest text, members int, privacy text, trophies bigint, requested boolean)
language sql stable security definer set search_path = public as $$
  with n as (select m.club_id, count(*)::int as members from public.club_members m where m.left_at is null group by m.club_id),
  hit as (
    select c.id, c.name, c.crest, n.members, c.privacy, (n.members < (public.club_rules() ->> 'maxMembers')::int and c.privacy <> 'private') as room
    from public.clubs c join n on n.club_id = c.id
    where auth.uid() is not null
      and not exists (select 1 from regexp_split_to_table(lower(btrim(coalesce(p_query, ''))), '\s+') w where position(w in lower(c.name)) = 0)
    order by 6 desc, n.members desc, c.name
    limit 60),
  scored as (select h.*, public.club_trophies(h.id) as cups from hit h)
  select s.id, s.name, s.crest, s.members, s.privacy, s.cups,
         exists (select 1 from public.club_requests r where r.club_id = s.id and r.user_id = auth.uid() and r.responded_at is null)
  from scored s order by s.room desc, s.cups desc, s.members desc, s.name;
$$;

-- your club's door: its privacy and, for the leader and co-leaders, who's asking to come in
create or replace function public.club_door()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('privacy', c.privacy, 'requests', case when public.my_club_role() in ('owner', 'co_leader') then
    (select coalesce(json_agg(json_build_object('id', r.id, 'user_id', r.user_id, 'display_name', coalesce(p.display_name, 'Athlete'),
        'username', p.username, 'avatar', p.settings ->> 'avatar', 'created_at', r.created_at,
        'trophies', s.trophies, 'duels', s.duels, 'tier', s.tier) order by r.created_at), '[]'::json)
     from public.club_requests r left join public.profiles p on p.id = r.user_id, lateral public.ranked_standing(r.user_id) s
     where r.club_id = c.id and r.responded_at is null) else '[]'::json end)
  from public.clubs c where c.id = public.my_club_id();
$$;

revoke execute on function public.club_put_in(bigint, uuid) from public, anon, authenticated;
revoke execute on function public.join_club(bigint), public.cancel_club_request(bigint), public.respond_club_request(bigint, boolean),
  public.set_club_privacy(text), public.club_remove(uuid), public.browse_clubs(text), public.club_door(), public.my_club_role() from public, anon;
grant execute on function public.join_club(bigint), public.cancel_club_request(bigint), public.respond_club_request(bigint, boolean),
  public.set_club_privacy(text), public.club_set_role(uuid, text), public.club_remove(uuid), public.browse_clubs(text),
  public.club_door(), public.my_club_role() to authenticated;
