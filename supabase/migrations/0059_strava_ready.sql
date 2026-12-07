-- 0059_strava_ready.sql: what Strava's API policy of 1 June 2026 still asked for (docs/STRAVA-AUDIT.md, 3 to 13).
--
--   1. contests (challenges, ranked duels), the club week, the relay and the month trophies count the game's XP,
--      not km and times: nobody's Strava numbers are set against somebody else's
--   2. the Siege no longer sends teammates' last sport and time; drafting and the relay go by where pieces stand
--   3. Strava data lasts 7 days: strava_expire() freezes each workout's game numbers in `kept` and deletes what
--      Strava measured. NOT SCHEDULED HERE: strava_expire_on() starts it (it deletes for good, so it's a decision)
--   4. a phone can't write an activity id or change what Strava measured
--   5. consent is recorded and Connect uses a one-time code; support messages; delete my account

-- small edits to functions that live in earlier migrations: replace one piece of text, and fail if it isn't there
create or replace function pg_temp.patch(fn regprocedure, variadic pairs text[]) returns void language plpgsql as $$
declare d text := replace(pg_get_functiondef(fn), E'\r', ''); i int := 1;
begin
  while i < array_length(pairs, 1) loop
    if position(pairs[i] in d) = 0 then raise exception 'patch %: not found: %', fn, pairs[i]; end if;
    d := replace(d, pairs[i], pairs[i + 1]); i := i + 2;
  end loop;
  execute d;
end $$;

-- ---- 1. contests in XP -------------------------------------------------------------------------------------

/** XP with every workout at the same intensity (a label you pick yourself mustn't win a duel). */
create or replace function public.contest_xp(w workouts)
returns numeric language plpgsql stable set search_path to 'public' as $$
begin
  if w.kept ? 'cxp' then return case when public.earns(w) then (w.kept ->> 'cxp')::numeric else 0 end; end if;
  w.intensity := 'steady';
  return public.session_xp(w);
end $$;

do $$ begin
  perform pg_temp.patch('public.challenge_rows(uuid)', 'public.session_xp(w)', 'public.contest_xp(w)');
  -- what can be started; the old kinds are still scored, so a duel that's already running ends fairly
  perform pg_temp.patch('public.challenge_rules()',
    '"kinds":{"distance":["run","bike","swim"],"xp":["any","run","bike","swim"],"sessions":["any","run","bike","swim"],"fastest":["run","bike","swim"],"longest":["run","bike","swim"],"climb":["bike","run"],"segment":["run","bike"]}',
    '"kinds":{"xp":["any","run","bike","swim"],"sessions":["any","run","bike","swim"]}');
  perform pg_temp.patch('public.ranked_rules()',
    '"kinds":{"distance":["run","bike","swim"],"longest":["run","bike","swim"],"fastest":["run","bike","swim"]}',
    '"kinds":{"xp":["run","bike","swim"],"sessions":["run","bike","swim"]}');
end $$;

create or replace function public.match_rules()
returns jsonb language sql immutable set search_path = public as $$
  select '{"days":2,"near":300,"widenPerHour":100,"idleHours":24,"draws":{"run":[{"kind":"xp"}],"bike":[{"kind":"xp"}],"swim":[{"kind":"xp"}]}}'::jsonb;
$$;

-- the club's week and relay: 1.4 XP fills a minute of the target, 6 XP moves the relay 1 km
create or replace function public.club_week_minutes(p_club bigint, p_week date)
returns integer language sql stable security definer set search_path to 'public' as $$
  select coalesce(floor(sum(public.contest_xp(w)) / 1.4), 0)::int
  from public.club_members m join public.workouts w on w.user_id = m.user_id
  where m.club_id = p_club and public.is_club_member(p_club)
    and w.date between p_week and p_week + 6
    and w.date >= (m.joined_at at time zone 'utc')::date
    and (m.left_at is null or w.date <= (m.left_at at time zone 'utc')::date)
    and public.earns(w);
$$;
create or replace function public.club_relay_km(p_club bigint, p_since timestamptz)
returns numeric language sql stable security definer set search_path to 'public' as $$
  select coalesce(round(sum(public.contest_xp(w)) / 6, 1), 0)
  from public.club_members m join public.workouts w on w.user_id = m.user_id
  where m.club_id = p_club and public.is_club_member(p_club)
    and w.type in ('run', 'bike', 'swim', 'brick')
    and w.date >= (greatest(p_since, m.joined_at) at time zone 'utc')::date
    and (m.left_at is null or w.date <= (m.left_at at time zone 'utc')::date)
    and public.earns(w);
$$;
-- both totals only inside the board's own functions
revoke all on function public.club_week_minutes(bigint, date), public.club_relay_km(bigint, timestamptz) from public, anon, authenticated;

-- the month trophies: XP in a calendar month, each day capped
update public.feats set params = jsonb_build_object('xp', case id when 'run-month-50' then 400 when 'run-month-100' then 800
  when 'bike-month-200' then 800 when 'bike-month-500' then 2000 when 'swim-month-10' then 300 end) where kind = 'month';
do $$ begin
  perform pg_temp.patch('public.feat_rules()', '"dayCapKm":{"run":45,"bike":200,"swim":6}', '"dayCapXp":{"run":350,"bike":800,"swim":180}');
  perform pg_temp.patch('public.feat_eval(uuid)',
    'least((rules -> ''dayCapKm'' ->> f.sport)::numeric * 1000, sum(dist_m)) as m',
    'least((rules -> ''dayCapXp'' ->> f.sport)::numeric, sum((select public.contest_xp(w) from public.workouts w where w.id = ok.id and w.user_id = p_user))) as m',
    'where cum >= (p ->> ''km'')::numeric * 1000 order by mo, date', 'where cum >= (p ->> ''xp'')::numeric order by mo, date',
    'b.last_id, round(b.total) / 1000.0, b.date', 'b.last_id, round(b.total), b.date');
  -- a workout whose details are gone is still proven, and a treadmill is still a treadmill
  perform pg_temp.patch('public.feat_base(uuid)',
    'coalesce((x.a ->> ''trainer'')::boolean, false)', 'coalesce((x.a ->> ''trainer'')::boolean, x.kept ? ''mach'', false)',
    'x.strava_activity_id is not null or x.source = ''strava''', 'x.strava_activity_id is not null or x.source = ''strava'' or x.kept is not null');
end $$;

-- the old stadium race read every clubmate's workouts; nothing uses it since PR 177
drop function if exists public.stadium_board(timestamptz, timestamptz);

-- ---- 2. the Siege ------------------------------------------------------------------------------------------

create or replace function public.siege_pieces_json(p_board bigint, p_flip boolean, p_except uuid)
returns json language sql stable security definer set search_path to 'public' as $$
  select coalesce(json_agg(json_build_object(
      'user_id', p.user_id, 'name', coalesce(pr.display_name, 'Athlete'), 'look', p.look,
      'c', p.c, 'r', case when p_flip then 6 - p.r else p.r end) order by p.user_id), '[]'::json)
  from public.siege_pieces p left join public.profiles pr on pr.id = p.user_id
  where p.board_id = p_board and p.user_id is distinct from p_except;
$$;
do $$ begin
  perform pg_temp.patch('public.siege_events_json(bigint, bigint, bigint)',
    'case when e.kind = ''wager'' then e.data - ''stake'' else e.data end',
    'case when e.kind = ''wager'' then e.data - ''stake'' when e.user_id is distinct from auth.uid() then e.data - ''sport'' else e.data end');
  -- the damage bar: your own hits by sport, the rest of the club as one
  perform pg_temp.patch('public.siege_state(text, jsonb, bigint)',
    'select sport, sum(taken) as n from public.siege_hits where board_id = b.id group by sport',
    'select case when user_id = uid then sport else ''club'' end as sport, sum(taken) as n from public.siege_hits where board_id = b.id group by 1',
    '''dealt'', (', '''hour'', (select count(distinct h.user_id) from public.siege_hits h where h.board_id = b.id and h.user_id <> uid and h.at > public.siege_now() - interval ''90 minutes''),
    ''dealt'', (');
  -- a fort's strength from the last 7 days (older workouts have no details)
  perform pg_temp.patch('public.siege_fort_hp(bigint)', 'interval ''14 days''', 'interval ''7 days''', '/ 14.0', '/ 7.0');
end $$;

-- ---- 3. seven days -----------------------------------------------------------------------------------------

alter table public.workouts add column if not exists strava_at timestamptz;
comment on column public.workouts.strava_at is 'when this row''s Strava data was last read from Strava (0059); it lasts 7 days';
alter table public.workouts disable trigger user;
update public.workouts set strava_at = coalesce(first_earned_at, completed_at, updated_at) where strava_activity_id is not null and strava_at is null;
alter table public.workouts enable trigger user;
create index if not exists workouts_strava_at on public.workouts (strava_at) where strava_activity_id is not null;

alter table public.reward_chests add column if not exists activity_h text;
create or replace function public.strava_mark(p_user uuid, p_activity bigint) returns text language sql immutable as $$
  select md5(p_activity::text || ':' || p_user::text) $$;
do $$ begin
  perform pg_temp.patch('public.chests_grant(uuid)',
    'if auth.uid() is distinct from p_user then', 'if coalesce(auth.uid(), p_user) is distinct from p_user then',
    'c.strava_activity_id = w.strava_activity_id', '(c.strava_activity_id = w.strava_activity_id or c.activity_h = public.strava_mark(p_user, w.strava_activity_id))',
    'workout_id, strava_activity_id, day,', 'workout_id, activity_h, day,',
    'e.id, e.strava_activity_id, e.date', 'e.id, public.strava_mark(p_user, e.strava_activity_id), e.date');
end $$;
-- no account: only strava_expire() may call it without one
revoke all on function public.chests_grant(uuid) from public, anon;
grant execute on function public.chests_grant(uuid) to authenticated, service_role;

do $$ begin
  perform pg_temp.patch('public.earns_alone(workouts)', 'and public.proof_of(w) is not null', 'and public.proof_of(w) is not null and not coalesce(w.kept ? ''no'', false)');
end $$;

/** Freeze the game numbers of a user's Strava workouts read before p_before, then delete what Strava measured. */
create or replace function public.strava_freeze(p_user uuid, p_before timestamptz)
returns integer language plpgsql security definer set search_path to 'public' as $$
declare n int; ids text[];
begin
  select array_agg(id) into ids from public.workouts
    where user_id = p_user and kept is null and (strava_activity_id is not null or source = 'strava') and coalesce(strava_at, '-infinity') < p_before;
  if ids is null then return 0; end if;
  with base as materialized (select * from public.feat_base(p_user)),
  counted as materialized (select * from public.siege_counted(p_user, '-infinity', 'infinity')),
  days as materialized (
    select w.date, sum(coalesce((w.actual ->> 'durationMin')::numeric, w.duration_min, 0)) >= 45 or bool_or(w.kept ? 'd45') as d45,
           sum(coalesce((w.actual ->> 'distanceKm')::numeric, w.distance_km, 0)) >= 10 or bool_or(w.kept ? 'd10') as d10
    from public.workouts w where w.user_id = p_user and public.earns(w) group by w.date)
  update public.workouts w set kept = jsonb_strip_nulls(jsonb_build_object(
      'xp', public.session_xp(w), 'cxp', public.contest_xp(w),
      'drops', coalesce((select least(6, floor(c.min / 20.0))::int from counted c where c.id = w.id), 0),
      'at', coalesce((select c.at from counted c where c.id = w.id), w.completed_at, (w.date + time '12:00') at time zone 'utc'),
      -- the daily quests that day met (45 minutes, 10 km), and whether it was on a machine
      'd45', (select true from days d where d.date = w.date and d.d45), 'd10', (select true from days d where d.date = w.date and d.d10),
      'mach', (select true from base b where b.id = w.id and public.feat_base_reason(b.date, b.manual, true, true, b.trainer, b.sport_type, false, b.type) = 'machine'),
      -- a one-way mark of the activity (not its id), so it's never counted twice
      'h', case when w.strava_activity_id is not null then public.strava_mark(p_user, w.strava_activity_id) end))
  where w.user_id = p_user and w.id = any(ids) and public.earns(w);
  -- one that earned nothing (typed in by hand, a duplicate) keeps only its mark and 0 XP
  update public.workouts w set kept = jsonb_strip_nulls(jsonb_build_object('xp', 0, 'cxp', 0, 'no', true,
      'h', case when w.strava_activity_id is not null then public.strava_mark(p_user, w.strava_activity_id) end))
  where w.user_id = p_user and w.id = any(ids) and w.kept is null;
  -- a planned session keeps its own title and notes; its time and distance became Strava's when it was linked
  update public.workouts set strava_activity_id = null, strava_at = null, actual = null, duration_min = null, distance_km = null,
      title = case when source = 'strava' then null else title end,
      notes = case when source = 'strava' then null else notes end, updated_at = now()
  where user_id = p_user and id = any(ids);
  get diagnostics n = row_count;
  return n;
end $$;

/** A trophy's number (a 5 km time, a distance) and a chest's activity id go too; the trophy and the chest stay. */
create or replace function public.strava_trim(p_user uuid, p_before timestamptz)
returns void language sql security definer set search_path to 'public' as $$
  update public.user_feats u set value = null from public.feats f
    where f.id = u.feat_id and u.user_id = p_user and u.created_at < p_before and u.value is not null
      and f.kind in ('distance', 'time', 'climb', 'speed', 'segment', 'steady', 'pace', 'race');
  update public.reward_chests set activity_h = public.strava_mark(user_id, strava_activity_id), strava_activity_id = null
    where user_id = p_user and strava_activity_id is not null and created_at < p_before;
$$;

/** Disconnected, or access taken away on strava.com: all of it, and the tokens. */
create or replace function public.strava_forget(p_user uuid)
returns integer language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  perform public.award_feats(p_user);
  n := public.strava_freeze(p_user, 'infinity');
  perform public.strava_trim(p_user, 'infinity');
  delete from public.strava_accounts where user_id = p_user;
  return n;
end $$;

/** Every hour: Strava data read almost 7 days ago. Trophies and chests it still owes are given first. */
create or replace function public.strava_expire()
returns integer language plpgsql security definer set search_path to 'public' as $$
declare u record; n int := 0; cut timestamptz := now() - interval '6 days 20 hours';
begin
  for u in select user_id as id from public.workouts where (strava_activity_id is not null or (source = 'strava' and kept is null)) and coalesce(strava_at, '-infinity') < cut
           union select user_id from public.user_feats where value is not null and created_at < cut
           union select user_id from public.reward_chests where strava_activity_id is not null and created_at < cut loop
    begin
      perform public.award_feats(u.id);
      perform public.chests_grant(u.id);
      n := n + public.strava_freeze(u.id, cut);
      perform public.strava_trim(u.id, cut);
    exception when others then raise warning 'strava_expire %: %', u.id, sqlerrm;   -- the others still go
    end;
  end loop;
  return n;
end $$;
/** Start the 7-day rule for good (pg_cron, hourly). */
create or replace function public.strava_expire_on() returns void language plpgsql security definer set search_path to 'public' as $$
begin execute $q$select cron.schedule('strava-expire', '41 * * * *', 'select public.strava_expire()')$q$; end $$;
revoke all on function public.strava_freeze(uuid, timestamptz), public.strava_trim(uuid, timestamptz), public.strava_forget(uuid), public.strava_expire(), public.strava_expire_on() from public, anon, authenticated;
grant execute on function public.strava_forget(uuid) to service_role;

/** The row an activity belongs to: linked, or frozen with its mark (for the Edge Functions). */
create or replace function public.strava_rows(p_user uuid, p_activities bigint[])
returns table (activity bigint, id text, frozen boolean, source text, detail boolean) language sql stable security definer set search_path to 'public' as $$
  select a, w.id, w.kept is not null, w.source, coalesce((w.actual ->> 'detail')::boolean, false)
  from unnest(p_activities) a join public.workouts w on w.user_id = p_user
    and (w.strava_activity_id = a or w.kept ->> 'h' = public.strava_mark(p_user, a));
$$;
revoke all on function public.strava_rows(uuid, bigint[]) from public, anon, authenticated;
grant execute on function public.strava_rows(uuid, bigint[]) to service_role;

-- ---- 4. what Strava measured is the server's ------------------------------------------------------------------

create or replace function public.workouts_a_strava() returns trigger language plpgsql set search_path to 'public' as $$
begin
  if current_user not in ('authenticated', 'anon') then
    if new.strava_activity_id is not null and (tg_op = 'INSERT' or new.actual is distinct from old.actual) then new.strava_at := now(); end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    -- an upsert of a row that's there comes through here first: it goes on to the UPDATE below
    if exists (select 1 from public.workouts w where w.id = new.id) then return new; end if;
    -- a phone sending back an imported activity the server no longer has (deleted on Strava): no
    if new.source = 'strava' then return null; end if;
    if new.strava_activity_id is not null then new.completed := false; new.completed_at := null; new.actual := null; end if;
    new.strava_activity_id := null; new.strava_at := null;
    return new;
  end if;
  if new.source = 'strava' and old.source is distinct from 'strava' then new.source := old.source; end if;
  if old.strava_activity_id is not null or old.source = 'strava' or old.kept is not null then
    -- an older copy on the phone: the row goes back to it as the server has it
    if (new.actual, new.duration_min, new.distance_km, new.strava_activity_id, new.date, new.type, new.intensity, new.completed)
       is distinct from (old.actual, old.duration_min, old.distance_km, old.strava_activity_id, old.date, old.type, old.intensity, old.completed) then
      new.updated_at := greatest(now(), new.updated_at + interval '1 millisecond');
    end if;
    new.source := old.source; new.date := old.date; new.type := old.type; new.intensity := old.intensity;
    new.duration_min := old.duration_min; new.distance_km := old.distance_km; new.actual := old.actual;
    new.completed := old.completed; new.completed_at := old.completed_at;
  end if;
  new.strava_activity_id := old.strava_activity_id; new.strava_at := old.strava_at;
  return new;
end $$;
drop trigger if exists workouts_a_strava on public.workouts;
create trigger workouts_a_strava before insert or update on public.workouts for each row execute function public.workouts_a_strava();

-- ---- 5. consent, support, delete my account --------------------------------------------------------------------

alter table public.strava_accounts add column if not exists consented_at timestamptz;
create table if not exists public.strava_links (
  code uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.strava_links enable row level security;   -- no policies: only the functions

/** You agreed to the consent screen: a one-time code for Strava's `state`, good for 30 minutes. */
create or replace function public.strava_begin() returns uuid language plpgsql security definer set search_path to 'public' as $$
declare c uuid;
begin
  if auth.uid() is null then raise exception 'strava:auth' using errcode = '42501'; end if;
  delete from public.strava_links where user_id = auth.uid() or created_at < now() - interval '30 minutes';
  insert into public.strava_links (user_id) values (auth.uid()) returning code into c;
  return c;
end $$;
revoke all on function public.strava_begin() from public, anon;
grant execute on function public.strava_begin() to authenticated;

create table if not exists public.support_messages (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete cascade,
  topic text not null check (topic in ('help', 'bug', 'privacy', 'other')),
  body text not null check (length(body) between 5 and 2000),
  reply_to text check (length(reply_to) <= 200),
  created_at timestamptz not null default now(),
  done_at timestamptz
);
alter table public.support_messages enable row level security;   -- read in the Supabase dashboard
create or replace function public.send_support(p_topic text, p_body text, p_reply text default null) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null then raise exception 'support:auth' using errcode = '42501'; end if;
  if (select count(*) from public.support_messages where user_id = auth.uid() and created_at > now() - interval '1 day') >= 5 then
    raise exception 'support:many' using errcode = '22023';
  end if;
  insert into public.support_messages (user_id, topic, body, reply_to) values (auth.uid(), p_topic, trim(p_body), nullif(trim(p_reply), ''));
end $$;
revoke all on function public.send_support(text, text, text) from public, anon;
grant execute on function public.send_support(text, text, text) to authenticated;

-- a deleted account leaves its settled duels to the people it played
alter table public.challenges alter column creator drop not null;
do $$ declare k text; begin
  select conname into k from pg_constraint where conrelid = 'public.challenges'::regclass and contype = 'f' and confrelid = 'auth.users'::regclass;
  execute format('alter table public.challenges drop constraint %I', k);
end $$;
alter table public.challenges add constraint challenges_creator_fkey foreign key (creator) references auth.users (id) on delete set null;

/** Delete my account: out of the club, open bets paid back, then everything that's yours. */
create or replace function public.delete_account() returns void language plpgsql security definer set search_path to 'public' as $$
declare uid uuid := auth.uid(); c public.challenges;
begin
  if uid is null then raise exception 'account:auth' using errcode = '42501'; end if;
  if public.my_club_id() is not null then perform public.leave_club(); end if;
  for c in select x.* from public.challenges x where x.state = 'open'
           and exists (select 1 from public.challenge_participants p where p.challenge_id = x.id and p.user_id = uid and p.status = 'joined') for update loop
    perform public.challenge_cancel_now(c, 'creator');
  end loop;
  delete from auth.users where id = uid;
end $$;
revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
