-- 0043_stadium.sql: the stadium race with your club's robot (js/core/stadium.js, js/app/stadium-state.js,
-- docs/STADIUM.md).
--
--   stadium_board()   your club, its members, and their workouts that started in a race window, with only what
--                     the race needs (type, km, minutes, when, the Strava flags the anti-cheat reads): no routes,
--                     no days, no names of activities. The app works out the robot's km, the replay and the
--                     finish from these (raceEntries in js/core/stadium.js).
--
-- The race's timing is the app's (EPOCH, 10 h warm-up, 72 h race): the window is checked to be one race long.
-- Nothing else changes.

create or replace function public.stadium_board(p_start timestamptz, p_end timestamptz)
returns json language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cid bigint := public.my_club_id();
  out json;
begin
  if uid is null or cid is null then return null; end if;
  if p_end <= p_start or p_end - p_start > interval '73 hours' then raise exception 'stadium:window'; end if;
  select json_build_object(
    'club', json_build_object('id', c.id, 'name', c.name),
    'members', (select coalesce(json_agg(json_build_object('user_id', m.user_id, 'display_name', coalesce(p.display_name, 'Athlete'),
        'avatar', p.settings ->> 'avatar') order by m.joined_at, m.id), '[]'::json)
      from public.club_members m left join public.profiles p on p.id = m.user_id
      where m.club_id = cid and m.left_at is null),
    'workouts', (select coalesce(json_agg(json_build_object(
        'user_id', w.user_id, 'type', w.type, 'distance_km', w.distance_km, 'duration_min', w.duration_min,
        'strava_activity_id', w.strava_activity_id, 'completed_at', w.completed_at,
        'actual', jsonb_build_object('distanceKm', w.actual -> 'distanceKm', 'movingSec', w.actual -> 'movingSec',
          'durationMin', w.actual -> 'durationMin', 'startUtc', w.actual -> 'startUtc', 'manual', w.actual -> 'manual',
          'trainer', w.actual -> 'trainer'))), '[]'::json)
      from public.club_members m
      join public.workouts w on w.user_id = m.user_id
      where m.club_id = cid and m.left_at is null
        and w.type in ('run', 'bike', 'swim', 'brick')
        and public.earns(w)
        and coalesce((w.actual ->> 'startUtc')::timestamptz, w.completed_at) >= greatest(p_start, m.joined_at)
        and coalesce((w.actual ->> 'startUtc')::timestamptz, w.completed_at) < p_end)
  ) into out from public.clubs c where c.id = cid;
  return out;
end;
$$;

revoke all on function public.stadium_board(timestamptz, timestamptz) from public, anon;
grant execute on function public.stadium_board(timestamptz, timestamptz) to authenticated;
