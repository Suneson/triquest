-- 0085_health.sql: workouts from Apple Health and Health Connect (the iPhone and Android apps, js/app/health.js).
--
--   1. workouts.health_id    the phone's own id of the recording. A row with one is proven ('health'), as a Strava one is.
--   2. health_import()       the only way in. It checks every recording; typed-in ones never earn.
--   3. what was measured stays as the server has it, like a Strava activity (0059)
--
-- Health data is the player's own: it's used for their journal and the game only, never sold or used for ads.

create or replace function pg_temp.patch(fn regprocedure, variadic pairs text[]) returns void language plpgsql as $$
declare d text := replace(pg_get_functiondef(fn), E'\r', ''); i int := 1;
begin
  while i < array_length(pairs, 1) loop
    if position(pairs[i] in d) = 0 then raise exception 'patch %: not found: %', fn, pairs[i]; end if;
    d := replace(d, pairs[i], pairs[i + 1]); i := i + 2;
  end loop;
  execute d;
end $$;

alter table public.workouts add column if not exists health_id text;
create unique index if not exists workouts_health on public.workouts (user_id, health_id) where health_id is not null;
alter table public.workouts drop constraint if exists workouts_source_check;
alter table public.workouts add constraint workouts_source_check check (source in ('plan', 'custom', 'strava', 'health'));

create or replace function public.proof_of(w public.workouts) returns text language sql immutable set search_path = public as $$
  select case
    when w.kept is not null then 'strava'
    when w.strava_activity_id is not null or w.source = 'strava' then 'strava'
    when w.health_id is not null then 'health'
    when w.type = 'gym' and coalesce(w.extra, '{}'::jsonb) ? 'gymLoggedAt' then 'app'
  end;
$$;
select pg_temp.patch('public.session_xp(public.workouts)'::regprocedure, 'public.proof_of(w) = ''strava''', 'public.proof_of(w) in (''strava'', ''health'')');
select pg_temp.patch('public.ranked_block(uuid, integer, uuid[], text)'::regprocedure, 'public.proof_of(w) = ''strava''', 'public.proof_of(w) in (''strava'', ''health'')');
select pg_temp.patch('public.stake_block(uuid, integer, uuid[])'::regprocedure, 'public.proof_of(w) = ''strava''', 'public.proof_of(w) in (''strava'', ''health'')');
select pg_temp.patch('public.leaderboard_proof(timestamptz)'::regprocedure, 'd.proof = ''strava''', 'd.proof in (''strava'', ''health'')');
select pg_temp.patch(p.oid::regprocedure, 'w.strava_activity_id is not null', '(w.strava_activity_id is not null or w.health_id is not null)') from pg_proc p where p.proname = 'siege_counted' and p.pronamespace = 'public'::regnamespace;
select pg_temp.patch('public.bluff_big_alert()'::regprocedure, 'if new.strava_activity_id is null then', 'if new.strava_activity_id is null and new.health_id is null then');
-- feats and challenges: the column called strava there means 'measured by a device'
select pg_temp.patch(p.oid::regprocedure, 'x.kept is not null,', 'x.kept is not null or x.health_id is not null,') from pg_proc p where p.proname = 'feat_base' and p.pronamespace = 'public'::regnamespace;
-- an import was never planned
select pg_temp.patch(p.oid::regprocedure, 'source is distinct from ''strava''', 'source not in (''strava'', ''health'')')
  from pg_proc p where p.proname in ('claim_quest', 'is_rest_day') and p.pronamespace = 'public'::regnamespace;

-- ---- a purse of 100,000 ------------------------------------------------------------------------------------------
-- 0081 paid one player back more than 50,000. The purse is counted again from the start, so what didn't fit comes back.
do $$ declare d text := pg_get_functiondef('public.gear_rules()'::regprocedure); begin
  execute replace(d, '"storageCap":50000', '"storageCap":100000');
end $$;

-- ---- what the phone measured is the server's once it's in -------------------------------------------------------

create or replace function public.workouts_a_health() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if tg_op = 'INSERT' then
    if exists (select 1 from public.workouts w where w.id = new.id) then return new; end if;   -- an upsert: on to the UPDATE
    if new.source = 'health' then return null; end if;
    new.health_id := null;
    return new;
  end if;
  if new.source = 'health' and old.source is distinct from 'health' then new.source := old.source; end if;
  new.health_id := old.health_id;
  if old.health_id is not null then
    new.source := old.source; new.date := old.date; new.type := old.type; new.intensity := old.intensity;
    new.duration_min := old.duration_min; new.distance_km := old.distance_km; new.actual := old.actual;
    new.completed := old.completed; new.completed_at := old.completed_at;
  end if;
  return new;
end $$;
drop trigger if exists workouts_a_health on public.workouts;
create trigger workouts_a_health before insert or update on public.workouts for each row execute function public.workouts_a_health();

-- ---- the import ---------------------------------------------------------------------------------------------------

/** The checks, also in js/core/health.js HEALTH. maxKmh: faster on average than this isn't that sport. */
create or replace function public.health_rules() returns jsonb language sql immutable set search_path = public as $$
  select '{"days":7,"minSec":300,"maxSec":86400,"perCall":60,"maxKmh":{"run":24,"bike":60,"swim":7.5},"types":["run","bike","swim","gym","mobility","other"]}'::jsonb;
$$;

/**
 * Bring recordings in: [{ id, type, start, end, date (the player's own day), sec, m, kcal }].
 * A planned session of the same sport on the same day is ticked off; otherwise it's a new one. Answers how many of each.
 */
create or replace function public.health_import(p_rows jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); r jsonb := public.health_rules(); x jsonb;
  t0 timestamptz; t1 timestamptz; sec numeric; m numeric; ty text; hid text; d date; hit text; act jsonb;
  linked int := 0; added int := 0; skipped int := 0;
begin
  if uid is null then raise exception 'health:not_signed_in' using errcode = '28000'; end if;
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) > (r ->> 'perCall')::int then
    raise exception 'health:bad' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('health:' || uid::text));
  for x in select * from jsonb_array_elements(p_rows) loop
    begin
      hid := x ->> 'id'; ty := x ->> 'type';
      t0 := (x ->> 'start')::timestamptz; t1 := (x ->> 'end')::timestamptz; d := (x ->> 'date')::date;
      sec := coalesce((x ->> 'sec')::numeric, extract(epoch from t1 - t0)); m := greatest(0, coalesce((x ->> 'm')::numeric, 0));
    exception when others then skipped := skipped + 1; continue; end;
    if hid is null or hid !~ '^[A-Za-z0-9._:-]{6,80}$' or t0 is null or t1 is null or d is null or not coalesce(r -> 'types' ? ty, false)
       or t0 < now() - make_interval(days => (r ->> 'days')::int) or t1 > now() + interval '5 minutes' or t1 <= t0
       or abs(d - (t0 at time zone 'utc')::date) > 1
       or sec < (r ->> 'minSec')::int or sec > least((r ->> 'maxSec')::int, extract(epoch from t1 - t0) + 60)
       or (r -> 'maxKmh' ? ty and m / 1000 / (sec / 3600) > (r -> 'maxKmh' ->> ty)::numeric)
       or exists (select 1 from public.workouts w where w.user_id = uid and w.health_id = hid) then
      skipped := skipped + 1; continue;
    end if;
    act := jsonb_strip_nulls(jsonb_build_object('startUtc', to_char(t0 at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'startedAt', x ->> 'start',
      'movingSec', round(sec), 'elapsedSec', round(extract(epoch from t1 - t0)), 'durationMin', round(sec / 60),
      'distanceM', case when m > 0 then round(m) end, 'distanceKm', case when m > 0 then round(m / 1000, 2) end,
      'calories', case when x ->> 'kcal' ~ '^\d{1,5}(\.\d+)?$' then round((x ->> 'kcal')::numeric) end, 'sportType', case ty when 'run' then 'Run' when 'bike' then 'Ride' when 'swim' then 'Swim' end, 'manual', false, 'from', 'health'));
    select w.id into hit from public.workouts w
      where w.user_id = uid and w.date = d and w.type = ty and not w.completed and w.strava_activity_id is null and w.health_id is null
      order by abs(coalesce(w.duration_min, 0) - sec / 60) limit 1;
    if hit is not null then
      update public.workouts set completed = true, completed_at = t1, actual = act, health_id = hid, duration_min = round(sec / 60),
        distance_km = case when m > 0 then round(m / 1000, 2) else distance_km end, updated_at = now() where id = hit;
      linked := linked + 1;
    else
      insert into public.workouts (id, user_id, date, type, title, intensity, duration_min, distance_km, completed, completed_at, actual, source, health_id)
      values ('health-' || md5(uid::text || ':' || hid), uid, d, ty, null, 'steady', round(sec / 60), case when m > 0 then round(m / 1000, 2) end, true, t1, act, 'health', hid)
      on conflict (id) do nothing;
      added := added + 1;
    end if;
  end loop;
  return jsonb_build_object('link', linked, 'insert', added, 'skip', skipped);
end $$;
revoke all on function public.health_import(jsonb) from public, anon;
grant execute on function public.health_import(jsonb) to authenticated;
