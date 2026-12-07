-- 0061_events.sql: Events, real races run anywhere. Players join, run the distance where they live, and hand in the
-- file from their watch. The edge function event-submit reads it, works out the fair time
-- (supabase/functions/_shared/run-file.js) and keeps only the numbers below: never the route.
--
--   events           the races. day_from to day_to are local days: a run counts when it started on one of them anywhere on earth
--   event_entries    who's in, their number and best result. `pending`: a result an admin looks at first (event_review)
--   event_prints     hashes that tell when one run is handed in by two people
--   wallet_fold()    a finisher's coins, once per event

create table if not exists public.events (
  id         text primary key,
  name       text not null,
  distance   int not null check (distance between 1000 and 100000),
  day_from   date not null,
  day_to     date not null,
  coins      int not null default 300 check (coins between 0 and 2000),
  testers    boolean not null default false,
  check (day_to >= day_from)
);
create table if not exists public.event_entries (
  event_id    text not null references public.events (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  bib         int not null,
  joined_at   timestamptz not null default now(),
  secs        int,          -- as run, pauses included
  fair        int,          -- adjusted for the course
  climb       int,
  net         int,          -- finish minus start height, metres
  finished_at timestamptz,  -- the first result that counted: when the coins came
  coins       int not null default 0,
  pending     jsonb,
  tries       int not null default 0,
  tried_on    date,
  primary key (event_id, user_id),
  unique (event_id, bib)
);
create index if not exists event_entries_board on public.event_entries (event_id, fair) where fair is not null;
create index if not exists event_entries_user on public.event_entries (user_id);
create table if not exists public.event_prints (
  event_id text not null,
  user_id  uuid not null,
  print    text not null,
  primary key (event_id, print, user_id),
  foreign key (event_id, user_id) references public.event_entries (event_id, user_id) on delete cascade
);
alter table public.events enable row level security;
alter table public.event_entries enable row level security;
alter table public.event_prints enable row level security;
-- no policies: everything goes through the functions below
revoke all on public.events, public.event_entries, public.event_prints from anon, authenticated;

/** Where an event is: soon, on (runs count), late (over, files still taken for two days), over. */
create or replace function public.event_phase(e public.events) returns text language sql stable set search_path = public as $$
  select case when now() < (e.day_from::timestamp at time zone 'utc') - interval '14 hours' then 'soon'
              when now() < (e.day_to::timestamp at time zone 'utc') + interval '36 hours' then 'on'
              when now() < (e.day_to::timestamp at time zone 'utc') + interval '84 hours' then 'late' else 'over' end;
$$;

create or replace function public.event_list() returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', e.id, 'name', e.name, 'distance', e.distance, 'from', e.day_from, 'to', e.day_to, 'coins', e.coins,
      'testers', e.testers, 'phase', public.event_phase(e),
      'joined', (select count(*) from public.event_entries x where x.event_id = e.id),
      'finished', (select count(*) from public.event_entries x where x.event_id = e.id and x.fair is not null),
      'me', (select json_build_object('bib', m.bib, 'secs', m.secs, 'fair', m.fair, 'climb', m.climb, 'net', m.net, 'coins', m.coins, 'pending', m.pending is not null,
                'place', case when m.fair is not null then 1 + (select count(*) from public.event_entries x where x.event_id = e.id and x.fair < m.fair) end)
             from public.event_entries m where m.event_id = e.id and m.user_id = auth.uid()))
    order by e.day_to, e.id), '[]'::json)
  from public.events e where auth.uid() is not null and (not e.testers or public.is_app_admin(auth.uid()));
$$;

create or replace function public.event_enter(p_user uuid, p_event text) returns public.events language plpgsql security definer set search_path = public as $$
declare e public.events;
begin
  select * into e from public.events where id = p_event and (not testers or public.is_app_admin(p_user));
  if p_user is null or e.id is null then raise exception 'ev:gone' using errcode = '22023'; end if;
  if exists (select 1 from public.event_entries where event_id = e.id and user_id = p_user) then return e; end if;
  if public.event_phase(e) = 'over' then raise exception 'ev:over' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('event:' || e.id));
  insert into public.event_entries (event_id, user_id, bib)
  values (e.id, p_user, 1 + coalesce((select max(bib) from public.event_entries where event_id = e.id), 0)) on conflict do nothing;
  return e;
end $$;

create or replace function public.event_join(p_event text) returns json language plpgsql security definer set search_path = public as $$
begin perform public.event_enter(auth.uid(), p_event); return public.event_list(); end $$;

/** Out again, until there's a result. */
create or replace function public.event_leave(p_event text) returns json language plpgsql security definer set search_path = public as $$
begin
  delete from public.event_entries where event_id = p_event and user_id = auth.uid() and fair is null and pending is null;
  return public.event_list();
end $$;

/** The board: the first 100, and you. p_club: only your club. */
create or replace function public.event_board(p_event text, p_club boolean default false) returns json language sql stable security definer set search_path = public as $$
  with r as (
    select x.user_id, x.secs, x.fair, x.climb, x.net, rank() over (order by x.fair) as place
    from public.event_entries x join public.events e on e.id = x.event_id
    where x.event_id = p_event and x.fair is not null and auth.uid() is not null and (not e.testers or public.is_app_admin(auth.uid()))
      and (not p_club or exists (select 1 from public.club_members c where c.user_id = x.user_id and c.left_at is null and c.club_id = public.my_club_id()))
  ), n as (select r.*, row_number() over (order by r.fair, r.user_id) as i from r)
  select coalesce(json_agg(json_build_object('place', n.place, 'name', coalesce(p.display_name, 'Athlete'), 'avatar', p.settings ->> 'avatar',
    'secs', n.secs, 'fair', n.fair, 'climb', n.climb, 'net', n.net, 'me', n.user_id = auth.uid()) order by n.i), '[]'::json)
  from n left join public.profiles p on p.id = n.user_id where n.i <= 100 or n.user_id = auth.uid();
$$;

-- ---- handing in a run (the edge function, service role only) ----------------------------------------------

/** Before the file is read: the event is taking runs and today's 20 tries aren't used up. Joins you if you hadn't. */
create or replace function public.event_try(p_user uuid, p_event text) returns int language plpgsql security definer set search_path = public as $$
declare e public.events; n int;
begin
  e := public.event_enter(p_user, p_event);
  if public.event_phase(e) = 'soon' then raise exception 'ev:soon' using errcode = '22023'; end if;
  if public.event_phase(e) = 'over' then raise exception 'ev:over' using errcode = '22023'; end if;
  update public.event_entries set tries = case when tried_on = current_date then tries + 1 else 1 end, tried_on = current_date
  where event_id = e.id and user_id = p_user returning tries into n;
  if n > 20 then raise exception 'ev:tries' using errcode = '22023'; end if;
  return e.distance;
end $$;

create or replace function public.event_count(p_event text, p_user uuid, r jsonb) returns void language sql security definer set search_path = public as $$
  update public.event_entries x set secs = (r ->> 'secs')::int, fair = (r ->> 'fair')::int, climb = (r ->> 'climb')::int, net = (r ->> 'net')::int,
    coins = case when x.finished_at is null then e.coins else x.coins end, finished_at = coalesce(x.finished_at, now())
  from public.events e where e.id = p_event and x.event_id = p_event and x.user_id = p_user and (x.fair is null or (r ->> 'fair')::int < x.fair);
$$;

/** r: { secs, fair, climb, net, from, review[] }. Answers 'ok', 'slower' (the old one stays) or 'review'. */
create or replace function public.event_result(p_user uuid, p_event text, r jsonb, p_prints text[]) returns text language plpgsql security definer set search_path = public as $$
declare e public.events; x public.event_entries; at timestamptz := to_timestamp((r ->> 'from')::float8);
begin
  perform pg_advisory_xact_lock(hashtext('event:' || p_event));
  select * into e from public.events where id = p_event;
  select * into x from public.event_entries where event_id = p_event and user_id = p_user for update;
  if x.user_id is null then raise exception 'ev:gone' using errcode = '22023'; end if;
  if at < (e.day_from::timestamp at time zone 'utc') - interval '14 hours' or at >= (e.day_to::timestamp at time zone 'utc') + interval '36 hours'
     or at > now() then raise exception 'ev:day' using errcode = '22023'; end if;
  if exists (select 1 from public.event_prints q where q.event_id = p_event and q.user_id <> p_user and q.print = any (p_prints)
             group by q.user_id having count(*) >= 3) then raise exception 'ev:taken' using errcode = '22023'; end if;
  if x.fair is not null and (r ->> 'fair')::int >= x.fair then return 'slower'; end if;
  insert into public.event_prints (event_id, user_id, print) select p_event, p_user, unnest(p_prints) on conflict do nothing;
  if jsonb_array_length(coalesce(r -> 'review', '[]'::jsonb)) > 0 then
    update public.event_entries set pending = r where event_id = p_event and user_id = p_user;
    return 'review';
  end if;
  perform public.event_count(p_event, p_user, r);
  return 'ok';
end $$;

/** An admin looked at a result that was held: it counts, or it doesn't. */
create or replace function public.event_review(p_event text, p_user uuid, p_ok boolean) returns void language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_app_admin(auth.uid()) then raise exception 'ev:auth' using errcode = '42501'; end if;
  select pending into r from public.event_entries where event_id = p_event and user_id = p_user for update;
  if r is null then return; end if;
  if p_ok then perform public.event_count(p_event, p_user, r); end if;
  update public.event_entries set pending = null where event_id = p_event and user_id = p_user;
end $$;

/** The held results, for admins. */
create or replace function public.event_held() returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('event', e.name, 'event_id', e.id, 'user_id', x.user_id, 'name', coalesce(p.display_name, 'Athlete'), 'r', x.pending)), '[]'::json)
  from public.event_entries x join public.events e on e.id = x.event_id left join public.profiles p on p.id = x.user_id
  where x.pending is not null and public.is_app_admin(auth.uid());
$$;

revoke all on function public.event_phase(public.events), public.event_list(), public.event_enter(uuid, text), public.event_join(text), public.event_leave(text),
  public.event_board(text, boolean), public.event_try(uuid, text), public.event_count(text, uuid, jsonb), public.event_result(uuid, text, jsonb, text[]),
  public.event_review(text, uuid, boolean), public.event_held() from public, anon, authenticated;
grant execute on function public.event_list(), public.event_join(text), public.event_leave(text), public.event_board(text, boolean),
  public.event_review(text, uuid, boolean), public.event_held() to authenticated;
grant execute on function public.event_try(uuid, text), public.event_result(uuid, text, jsonb, text[]) to service_role;

-- ---- the coins ----------------------------------------------------------------------------------------------

do $$
declare d text := replace(pg_get_functiondef('public.wallet_fold(uuid)'::regprocedure), E'\r', ''); a text := 'from public.builder_jobs b where b.user_id = p_user';
begin
  if position('public.event_entries' in d) > 0 then return; end if;
  if position(a in d) = 0 then raise exception 'wallet_fold: not found'; end if;
  execute replace(d, a, a || $x$
      union all
      select to_char(v.finished_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 14, 'event:' || v.event_id, v.coins::bigint, 0
      from public.event_entries v where v.user_id = p_user and v.finished_at is not null and v.coins > 0$x$);
end $$;

insert into public.events (id, name, distance, day_from, day_to, coins, testers) values
  ('test-5k', 'Test 5K', 5000, '2026-01-01', '2027-12-31', 50, true),
  ('5k-2027-01', 'Sprint Ville 5K', 5000, '2027-01-22', '2027-01-31', 300, false)
on conflict (id) do nothing;
