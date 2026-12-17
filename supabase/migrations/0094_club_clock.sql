-- 0094_club_clock.sql: the club room's time of day follows its leader's clock (17 Dec).
--
-- The leader's phone says which time zone it is in (an IANA name like 'Atlantic/Canary') each time they open the app;
-- the room then shows morning, day, sunset or night by that clock, for everyone in it and for visitors. Only the club's
-- owner can set it. A name Postgres doesn't know is turned down.

alter table public.clubs add column if not exists tz text check (tz is null or char_length(tz) between 3 and 64);

-- the leader's phone tells the club its time zone (nothing changes when it's the same)
create or replace function public.club_set_tz(p_tz text) returns text
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cid bigint;
  probe timestamp;
begin
  if uid is null then raise exception 'club:not_signed_in'; end if;
  select m.club_id into cid from public.club_members m
   where m.user_id = uid and m.left_at is null and not coalesce(m.removed, false) and m.role = 'owner' limit 1;
  if cid is null then raise exception 'club:not_owner'; end if;
  if p_tz is null or p_tz !~ '^[A-Za-z][A-Za-z0-9_+-]*(/[A-Za-z0-9_+-]+){0,2}$' or char_length(p_tz) > 64 then raise exception 'club:bad_tz'; end if;
  begin probe := now() at time zone p_tz; exception when others then raise exception 'club:bad_tz'; end;
  update public.clubs set tz = p_tz where id = cid and tz is distinct from p_tz;
  return p_tz;
end $$;

-- a club's time zone: your own club's, or the one you're visiting (null: not set yet, the room follows your own clock)
create or replace function public.club_tz(p_club bigint default null) returns text
language sql stable security definer set search_path = public as $$
  select c.tz from public.clubs c
   where c.id = coalesce(p_club, (select m.club_id from public.club_members m
                                   where m.user_id = auth.uid() and m.left_at is null and not coalesce(m.removed, false) limit 1));
$$;

revoke all on function public.club_set_tz(text) from public, anon;
revoke all on function public.club_tz(bigint) from public, anon;
grant execute on function public.club_set_tz(text) to authenticated;
grant execute on function public.club_tz(bigint) to authenticated;
