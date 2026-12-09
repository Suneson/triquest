-- 0071_race_big_alerts.sql: while a club race runs (Friday to the Sunday fog), a big workout by someone in it tells
-- the other club, in the bell: "Marta just put in a big run for Harbour RC. Your move?" It sends people back to train.
-- A default of the race, not a card. Strava's rules (0063): no km, time or points go to another player, only that a
-- big one landed in the sport they race. "Big" = 10 race points (10 km run, 3.3 km swim, 30 km ride) in one workout,
-- in the sport you called. One alert per workout; none in the fog.

create or replace function public.bluff_big_alert() returns trigger language plpgsql security definer set search_path = public as $$
declare
  w record; c record; r public.bluff_races; g timestamptz; who text; club text;
begin
  if new.strava_activity_id is null then return new; end if;
  select * into w from public.siege_counted(new.user_id, now() - interval '4 days', now() + interval '1 hour') s where s.id = new.id;
  if w is null or w.wkm < 10 then return new; end if;
  select bc.* into c from public.bluff_calls bc
    where bc.user_id = new.user_id and bc.race_id is not null and bc.spot = 'in' and coalesce(bc.leg, 'run') = w.sport
    order by bc.week desc limit 1;
  if c is null then return new; end if;
  select * into r from public.bluff_races where id = c.race_id;
  g := public.bluff_go(r.week);
  if w.at < g or w.at >= g + interval '60 hours' or public.bluff_phase(r.week, now()) <> 'race' then return new; end if;
  if exists (select 1 from public.notifications n where n.kind = 'race_big' and n.data ->> 'workout' = new.id) then return new; end if;
  select coalesce(p.display_name, 'Someone') into who from public.profiles p where p.id = new.user_id;
  select cl.name into club from public.clubs cl where cl.id = c.club_id;
  insert into public.notifications (user_id, kind, title, data)
  select o.user_id, 'race_big', coalesce(who, 'Someone') || ' just put in a big ' || w.sport || ' for ' || coalesce(club, 'their club') || '. Your move?',
         jsonb_build_object('workout', new.id, 'from', coalesce(who, 'Someone'), 'club', coalesce(club, ''), 'sport', w.sport, 'race', r.id)
  from public.bluff_calls o
  where o.race_id = r.id and o.side is distinct from c.side and o.spot in ('in', 'reserve');
  return new;
exception when others then
  return new;   -- an alert must never stop a workout from saving
end $$;
revoke all on function public.bluff_big_alert() from public, anon, authenticated;

drop trigger if exists workouts_bluff_big on public.workouts;
create trigger workouts_bluff_big after insert or update of strava_activity_id, actual on public.workouts
  for each row execute function public.bluff_big_alert();
