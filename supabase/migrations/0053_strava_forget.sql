-- 0053_strava_forget.sql: disconnecting Strava deletes the Strava data and keeps the game progress
-- (docs/STRAVA-AUDIT.md, the user's option b, 5 Dec 2026).
--
-- Strava's API agreement: when a user disconnects (in the app, or by revoking access on strava.com, which reaches
-- us as the webhook's deauthorization event) their Strava data is deleted. The XP and drops a workout earned are
-- the game's own numbers, so they're frozen first in `kept` ({ xp, drops, at }), then everything Strava measured goes:
-- the activity id, the times, distances, heart rate and the rest of `actual`, and an imported activity's name and
-- notes. The workout stays as a line in the game's ledger (its day, sport and the XP it earned).

alter table public.workouts add column if not exists kept jsonb;
comment on column public.workouts.kept is 'game numbers frozen when its Strava data was deleted: { xp, drops, at }';

-- a workout whose Strava data was deleted still counts as proven: it was, when it came in
create or replace function public.proof_of(w workouts)
returns text language sql immutable set search_path to 'public' as $$
  select case
    when w.kept is not null then 'strava'
    when w.strava_activity_id is not null or w.source = 'strava' then 'strava'
    when w.type = 'gym' and coalesce(w.extra, '{}'::jsonb) ? 'gymLoggedAt' then 'app'
  end;
$$;

create or replace function public.session_xp(w workouts)
returns numeric language sql stable set search_path to 'public' as $$
  select case when not public.earns(w) then 0
    when w.kept ? 'xp' then (w.kept ->> 'xp')::numeric
    else round((
      (case when public.proof_of(w) = 'app' and w.date >= date '2026-10-16'
            then least(coalesce(nullif(w.duration_min, 0), 100000), ceil(g.span / 60) + 20, 180)
            else greatest(coalesce(w.duration_min, 0), 0) end)
      * case w.type when 'run' then 1.1 when 'swim' then 1.2 when 'brick' then 1.35
                    when 'mobility' then 0.6 else 1.0 end
      * case w.intensity when 'steady' then 1.1 when 'moderate' then 1.15
                         when 'threshold' then 1.3 when 'quality' then 1.35
                         when 'vo2' then 1.45 when 'race' then 1.6 else 1.0 end
      + greatest(coalesce(w.distance_km, 0), 0) * 1.5
    ) * case when public.proof_of(w) = 'strava' then 1.1 else 1.0 end) end
  from public.gym_stats(w) g;
$$;

-- the Siege's drops: the ones a forgotten workout earned still count in their window
create or replace function public.siege_moves_earned(p_user uuid, p_from timestamp with time zone, p_to timestamp with time zone)
returns integer language sql stable security definer set search_path to 'public' as $$
  select (coalesce((select sum(least(6, floor(w.min / 20.0))) from public.siege_counted(p_user, p_from, p_to) w), 0)
        + coalesce((select sum((w.kept ->> 'drops')::int) from public.workouts w
                    where w.user_id = p_user and w.kept ? 'drops' and w.completed
                      and (w.kept ->> 'at')::timestamptz >= p_from and (w.kept ->> 'at')::timestamptz < p_to), 0))::int;
$$;

/** Delete a user's Strava data and keep what it earned in the game. Run by the webhook (deauthorization) and by
 *  strava_disconnect() (the app's Disconnect). */
create or replace function public.strava_forget(p_user uuid)
returns integer language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  -- 1. freeze the game numbers, worked out exactly as before (the siege's minutes and time from siege_counted)
  update public.workouts w set kept = jsonb_build_object(
      'xp', public.session_xp(w),
      'drops', coalesce((select least(6, floor(c.min / 20.0))::int from public.siege_counted(p_user, '-infinity', 'infinity') c where c.id = w.id), 0),
      'at', coalesce((select c.at from public.siege_counted(p_user, '-infinity', 'infinity') c where c.id = w.id), w.completed_at, (w.date + time '12:00') at time zone 'utc'),
      -- a one-way mark of the activity (not its id), so reconnecting doesn't count it twice (trigger below)
      'h', case when w.strava_activity_id is not null then md5(w.strava_activity_id::text || ':' || p_user::text) end)
  where w.user_id = p_user and w.kept is null and (w.strava_activity_id is not null or w.source = 'strava') and public.earns(w);
  -- 2. delete what Strava measured. An imported activity loses its name, notes, times and distance; a planned
  --    session it completed keeps the plan (its own title and planned duration) and loses the activity.
  update public.workouts set
      strava_activity_id = null, actual = null,
      title = case when source = 'strava' then null else title end,
      notes = case when source = 'strava' then null else notes end,
      duration_min = case when source = 'strava' then null else duration_min end,
      distance_km = case when source = 'strava' then null else distance_km end,
      updated_at = now()
  where user_id = p_user and (strava_activity_id is not null or source = 'strava');
  get diagnostics n = row_count;
  -- 3. the tokens
  delete from public.strava_accounts where user_id = p_user;
  return n;
end;
$$;
revoke all on function public.strava_forget(uuid) from public, anon, authenticated;

/** The app's Disconnect button: forget your own Strava data. */
create or replace function public.strava_disconnect()
returns integer language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null then raise exception 'strava:auth' using errcode = '42501'; end if;
  return public.strava_forget(auth.uid());
end;
$$;
grant execute on function public.strava_disconnect() to authenticated;

-- Reconnected: an activity that comes back from Strava replaces the line it left behind (or it would earn twice).
create or replace function public.strava_unforget() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.strava_activity_id is not null then
    delete from public.workouts
    where user_id = new.user_id and id <> new.id and kept ->> 'h' = md5(new.strava_activity_id::text || ':' || new.user_id::text);
  end if;
  return new;
end;
$$;
drop trigger if exists workouts_strava_unforget on public.workouts;
create trigger workouts_strava_unforget after insert or update of strava_activity_id on public.workouts
  for each row execute function public.strava_unforget();

-- `kept` is the server's: a phone writing its workouts can't set or change it (or it could write itself XP)
create or replace function public.workouts_keep_kept() returns trigger language plpgsql set search_path to 'public' as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.kept := case when tg_op = 'UPDATE' then old.kept else null end;
  end if;
  return new;
end;
$$;
drop trigger if exists workouts_keep_kept on public.workouts;
create trigger workouts_keep_kept before insert or update on public.workouts
  for each row execute function public.workouts_keep_kept();
grant execute on function public.strava_forget(uuid) to service_role;
