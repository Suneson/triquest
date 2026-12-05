-- 0054_club_ranks.sql: the club board shows each member's Ranked (1v1) standing and the club's own rank.
-- Like Clash Royale's clan screen: every member with their rank badge and trophies, the club's trophies
-- (its members' summed) and its place among all clubs. Trophies are the game's own number (won and lost
-- in ranked duels, 0044_ranked.sql), so showing them to the club is fine (docs/STRAVA-AUDIT.md).
-- The week and the relay stay in the payload for older phones; the app no longer draws them.

-- a club's trophies: its members' Ranked trophies, summed
create or replace function public.club_trophies(p_club bigint)
returns bigint language sql stable security definer set search_path to 'public' as $$
  select coalesce(sum(s.trophies), 0)::bigint
  from public.club_members m, lateral public.ranked_standing(m.user_id) s
  where m.club_id = p_club and m.left_at is null;
$$;
revoke all on function public.club_trophies(bigint) from public, anon, authenticated;

create or replace function public.club_board()
returns json language plpgsql stable security definer set search_path to 'public' as $$
declare
  uid  uuid := auth.uid();
  cid  bigint := public.my_club_id();
  wk   date := (now() at time zone 'utc')::date - (extract(isodow from (now() at time zone 'utc')::date)::int - 1);
  rel  public.club_relays;
  n    int;
  tgt  numeric;
  rkm  numeric;
  mine bigint;
  out  json;
begin
  if uid is null or cid is null then return null; end if;
  select * into rel from public.club_relays where club_id = cid order by started_at desc, id desc limit 1;
  select count(*) into n from public.club_members where club_id = cid and left_at is null;
  tgt := coalesce((select t.minutes from public.club_targets t where t.club_id = cid and t.week = wk),
                  greatest(1, n) * (public.club_rules() ->> 'defaultMinPerMember')::int);
  if rel.id is not null then
    select (r ->> 'km')::numeric into rkm from jsonb_array_elements(public.club_rules() -> 'routes') r where r ->> 'id' = rel.route_id;
  end if;
  mine := public.club_trophies(cid);
  select json_build_object(
    'id', c.id, 'name', c.name, 'crest', c.crest, 'created_at', c.created_at,
    'me', (select role from public.club_members where club_id = cid and user_id = uid and left_at is null),
    -- each member with their Ranked trophies and tier, best first
    'members', (select coalesce(json_agg(json_build_object('user_id', m.user_id, 'role', m.role,
        'display_name', coalesce(p.display_name, 'Athlete'), 'username', p.username, 'avatar', p.settings ->> 'avatar',
        'trophies', s.trophies, 'duels', s.duels, 'tier', s.tier)
        order by s.trophies desc, s.duels desc, m.joined_at, m.id), '[]'::json)
      from public.club_members m left join public.profiles p on p.id = m.user_id, lateral public.ranked_standing(m.user_id) s
      where m.club_id = cid and m.left_at is null),
    'trophies', mine,
    -- the club's place among every club with members, by trophies
    'place', 1 + (select count(*) from public.clubs o
                  where o.id <> cid and exists (select 1 from public.club_members x where x.club_id = o.id and x.left_at is null)
                    and public.club_trophies(o.id) > mine),
    'clubs', (select count(distinct x.club_id) from public.club_members x where x.left_at is null),
    'week', wk,
    'week_pct', round(least(1, public.club_week_minutes(cid, wk) / greatest(tgt, 1)), 3),
    'target_minutes', (select t.minutes from public.club_targets t where t.club_id = cid and t.week = wk),
    'relay', case when rel.id is null then null else json_build_object('route_id', rel.route_id, 'started_at', rel.started_at,
      'pct', round(least(1, public.club_relay_km(cid, rel.started_at) / greatest(coalesce(rkm, 1), 1)), 3)) end,
    'relays_done', greatest(0, (select count(*) from public.club_relays where club_id = cid) - 1)
  ) into out from public.clubs c where c.id = cid;
  return out;
end;
$$;
