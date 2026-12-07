-- 0058_one_workout_once.sql: one workout earns once, however many apps and watches recorded it (docs/XP.md).
--
-- A ride recorded by a Garmin and a Wahoo reaches Strava as two activities; a gym session can be ticked set by set
-- here and recorded on a watch too. Nobody does two workouts at the same moment, so when two sessions of one person
-- overlap by at least half of the shorter one, only one earns:
--   1. one a device recorded (Strava today; any later source that fills actual.startUtc) before an app log,
--   2. then the longer one, then the lower id.
-- The other gets dup_of = the one that counts. It stays in the Journal and earns nothing (earns() is false, so
-- nor do feats, quests, clubs, challenges or the Siege count it). The sport doesn't matter: watches disagree on it.
-- Sessions back to back (a brick, a triathlon's legs) don't overlap, so they all count.
-- Only sessions dated from 2026-12-08: older ones keep what they earned.

alter table public.workouts add column if not exists dup_of text;
comment on column public.workouts.dup_of is 'the id of the overlapping session that counts instead of this one (0058); the server''s';

/** When a session took place: the device's start and length, or the first to the last ticked set. Null when unknown.
 *  The length is capped at 1.5x the moving time: a watch left running all day isn't a day-long workout. */
create or replace function public.workout_span(w workouts)
returns tstzrange language sql stable set search_path to 'public' as $$
  select case
    when w.actual ->> 'startUtc' ~ '^\d{4}-\d{2}-\d{2}T' and d.sec > 0
      then tstzrange((w.actual ->> 'startUtc')::timestamptz, (w.actual ->> 'startUtc')::timestamptz + make_interval(secs => d.sec))
    when public.proof_of(w) = 'app' then (
      select case when max(x.at) > min(x.at) then tstzrange(min(x.at), max(x.at)) end
      from (select case when st ->> 'doneAt' ~ '^\d{4}-\d{2}-\d{2}T' then (st ->> 'doneAt')::timestamptz end as at
            from jsonb_array_elements(case when jsonb_typeof(w.exercises) = 'array' then w.exercises else '[]'::jsonb end) ex,
                 jsonb_array_elements(case when jsonb_typeof(ex -> 'sets') = 'array' then ex -> 'sets' else '[]'::jsonb end) st
            where coalesce(st ->> 'done', 'false') = 'true') x)
  end
  from (select least(coalesce(nullif(n.el, 0), n.mov), coalesce(nullif(n.mov, 0) * 1.5, n.el))::float as sec
        from (select case when jsonb_typeof(w.actual -> 'elapsedSec') = 'number' then (w.actual ->> 'elapsedSec')::numeric end as el,
                     case when jsonb_typeof(w.actual -> 'movingSec') = 'number' then (w.actual ->> 'movingSec')::numeric end as mov) n) d;
$$;

/** Do two sessions overlap by at least half of the shorter one? */
create or replace function public.same_workout(a tstzrange, b tstzrange)
returns boolean language sql immutable as $$
  select coalesce(a && b and extract(epoch from least(upper(a), upper(b)) - greatest(lower(a), lower(b)))
    >= 0.5 * least(extract(epoch from upper(a) - lower(a)), extract(epoch from upper(b) - lower(b))), false);
$$;

/** What a session needs to earn, its duplicates aside (earns() before 0058). */
create or replace function public.earns_alone(w workouts)
returns boolean language sql stable set search_path to 'public' as $$
  select coalesce(w.completed, false)
     and public.proof_of(w) is not null
     and not (coalesce((w.actual ->> 'manual')::boolean, false)
              and w.date >= (public.feat_rules() ->> 'manualSince')::date)
     and public.gym_reason(w) is null;
$$;

create or replace function public.earns(w workouts)
returns boolean language sql stable set search_path to 'public' as $$
  select w.dup_of is null and public.earns_alone(w);
$$;

/** Before a write: is there already a session that counts instead? (So a duplicate never uses up a gel: the name
 *  sorts this trigger before workouts_stamp_boost.) Whatever the phone sends for dup_of is ignored. */
create or replace function public.workouts_dup_before() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare s tstzrange;
begin
  if pg_trigger_depth() > 1 then return new; end if;   -- workouts_dup_after is writing it
  -- forgotten (0053): its times are gone, so what was decided then stands
  if tg_op = 'UPDATE' and new.actual is null and old.actual is not null and old.strava_activity_id is not null and new.strava_activity_id is null
     and new.completed then new.dup_of := old.dup_of; return new; end if;
  new.dup_of := case when tg_op = 'UPDATE' then old.dup_of end;
  if new.date < date '2026-12-08' then return new; end if;
  s := public.workout_span(new);
  if s is null or not public.earns_alone(new) then return new; end if;
  -- it lost to a session whose times were forgotten since: that stands
  if new.dup_of is not null and exists (select 1 from public.workouts k where k.id = new.dup_of and k.user_id = new.user_id and k.kept is not null) then return new; end if;
  -- the one that counts already, unless this one beats it
  select o.id into new.dup_of from public.workouts o
  where o.user_id = new.user_id and o.id <> new.id and o.date between new.date - 1 and new.date + 1 and o.date >= date '2026-12-08'
    and o.dup_of is null and public.earns_alone(o) and public.same_workout(public.workout_span(o), s)
    and (public.proof_of(o) <> 'app', upper(public.workout_span(o)) - lower(public.workout_span(o)), new.id)
      > (public.proof_of(new) <> 'app', upper(s) - lower(s), o.id)
  limit 1;
  return new;
end;
$$;
drop trigger if exists workouts_dup_before on public.workouts;
create trigger workouts_dup_before before insert or update on public.workouts
  for each row execute function public.workouts_dup_before();

/** After a write: settle the days around it again, best session first. */
create or replace function public.workouts_dup_after() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare
  r public.workouts := case when tg_op = 'DELETE' then old else new end;
  o record; hit text; ids text[] := '{}'; spans tstzrange[] := '{}';
begin
  if pg_trigger_depth() > 1 or r.date < date '2026-12-08' then return null; end if;
  for o in
    select x.id, x.dup_of, x.s from (
      select w.id, w.dup_of, public.workout_span(w) as s, public.proof_of(w) as p from public.workouts w
      where w.user_id = r.user_id and w.date between r.date - 1 and r.date + 1 and w.date >= date '2026-12-08' and public.earns_alone(w)
        -- a session whose times were forgotten, and one that lost to it, stay as they were
        and not exists (select 1 from public.workouts k where k.id = w.dup_of and k.user_id = w.user_id and k.kept is not null)) x
    where x.s is not null
    order by x.p <> 'app' desc, upper(x.s) - lower(x.s) desc, x.id
  loop
    hit := null;
    for i in 1 .. coalesce(array_length(ids, 1), 0) loop
      if public.same_workout(spans[i], o.s) then hit := ids[i]; exit; end if;
    end loop;
    if hit is null then ids := ids || o.id; spans := spans || o.s; end if;
    if hit is distinct from o.dup_of then
      update public.workouts set dup_of = hit, updated_at = now() where id = o.id and user_id = r.user_id;
    end if;
  end loop;
  return null;
end;
$$;
drop trigger if exists workouts_dup_after on public.workouts;
create trigger workouts_dup_after after insert or delete or update on public.workouts
  for each row execute function public.workouts_dup_after();
revoke all on function public.workouts_dup_before() from public, anon, authenticated;
revoke all on function public.workouts_dup_after() from public, anon, authenticated;

-- Ranks no longer shows which share of another athlete's XP came from Strava (docs/STRAVA-AUDIT.md)
revoke all on function public.leaderboard_proof(timestamptz) from public, anon, authenticated;
