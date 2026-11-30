-- 0044: Ranked 1v1s, the stadium's game (js/core/ranked.js, MOSKE APP/SIEGE-AND-CHALLENGES.md §3).
--
-- A ranked duel is a challenge (0019) with visibility 'ranked': two people at most, posted on the board
-- of the poster's rank (challenges.rank_tier) and taken only by someone on the same board. Stakes go
-- through the same escrow as every challenge (coin_moves), with each board's own cap. Trophies are
-- worked out from settled ranked results, never stored, so they can't drift.
--
-- Nothing here touches XP or the leaderboard, and only Strava workouts score (challenge_score, 0019).

create or replace function public.ranked_rules()
returns jsonb language sql immutable set search_path = public as $$
  select '{"placementDuels":3,"win":30,"loss":20,"tiers":[["bronze",0],["silver",300],["gold",700],["platinum",1200],["diamond",1800],["champion",2500]],"stakeCap":{"bronze":200,"silver":400,"gold":700,"platinum":1200,"diamond":2000,"champion":3000},"weekCapTimes":2,"maxActive":3,"windows":[1,3,7],"kinds":{"distance":["run","bike","swim"],"longest":["run","bike","swim"],"fastest":["run","bike","swim"]}}'::jsonb;
$$;

-- ---- the table --------------------------------------------------------------------------------

alter table public.challenges drop constraint if exists challenges_visibility_check;
alter table public.challenges add constraint challenges_visibility_check check (visibility in ('room', 'direct', 'ranked'));
alter table public.challenges add column if not exists rank_tier text;
create index if not exists challenges_ranked on public.challenges (rank_tier, state) where visibility = 'ranked';

-- a ranked duel is seen by everyone signed in (the app shows each board only to its rank)
create or replace function public.challenge_visible(p_id uuid, p_user uuid default auth.uid())
returns boolean language sql stable security definer set search_path = public as $$
  select p_user is not null and exists (
    select 1 from public.challenges c
    where c.id = p_id and (c.visibility in ('room', 'ranked') or c.creator = p_user
      or exists (select 1 from public.challenge_participants p where p.challenge_id = c.id and p.user_id = p_user)));
$$;

-- ---- trophies and tiers (ranked.js) ----------------------------------------------------------------

create or replace function public.ranked_delta(p_mine int, p_theirs int)
returns int language sql immutable set search_path = public as $$
  select case
    when p_mine is null and p_theirs is null then 0
    when p_mine is null then -(public.ranked_rules() ->> 'loss')::int
    when p_theirs is null or p_mine < p_theirs then (public.ranked_rules() ->> 'win')::int
    when p_mine > p_theirs then -(public.ranked_rules() ->> 'loss')::int
    else 0 end;
$$;

create or replace function public.ranked_tier(p_trophies int, p_duels int)
returns text language sql immutable set search_path = public as $$
  select case when p_duels < (public.ranked_rules() ->> 'placementDuels')::int then 'placement'
    else (select t ->> 0 from jsonb_array_elements(public.ranked_rules() -> 'tiers') with ordinality as x(t, o)
          where (t ->> 1)::int <= p_trophies order by o desc limit 1) end;
$$;

create or replace function public.ranked_board_of(p_tier text)
returns text language sql immutable set search_path = public as $$
  select case when p_tier = 'placement' then 'bronze' else p_tier end;
$$;

-- your trophies, duels and tier, from your settled ranked duels in the order they settled
create or replace function public.ranked_standing(p_user uuid)
returns table (trophies int, duels int, tier text)
language plpgsql stable security definer set search_path = public as $$
declare
  r record;
  t int := 0;
  n int := 0;
  mine int;
  theirs int;
begin
  for r in
    select res.rows from public.challenge_results res join public.challenges c on c.id = res.challenge_id
    where c.visibility = 'ranked' and res.outcome = 'settled' and jsonb_array_length(res.rows) = 2
      and exists (select 1 from jsonb_array_elements(res.rows) x where x ->> 'user' = p_user::text)
    order by res.created_at, res.challenge_id
  loop
    select (x ->> 'place')::int into mine from jsonb_array_elements(r.rows) x where x ->> 'user' = p_user::text limit 1;
    select (x ->> 'place')::int into theirs from jsonb_array_elements(r.rows) x where x ->> 'user' <> p_user::text limit 1;
    t := greatest(0, t + public.ranked_delta(mine, theirs));
    n := n + 1;
  end loop;
  trophies := t; duels := n; tier := public.ranked_tier(t, n);
  return next;
end;
$$;

create or replace function public.ranked_me()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('trophies', s.trophies, 'duels', s.duels, 'tier', s.tier, 'board', public.ranked_board_of(s.tier))
  from public.ranked_standing(auth.uid()) s;
$$;

create or replace function public.ranked_board_for(p_user uuid)
returns text language sql stable security definer set search_path = public as $$
  select public.ranked_board_of(s.tier) from public.ranked_standing(p_user) s;
$$;

-- ---- what stops a ranked stake (stake_block, with the board's caps) -----------------------------------

create or replace function public.ranked_block(p_user uuid, p_stake int, p_others uuid[], p_board text)
returns text language plpgsql stable security definer set search_path = public as $$
declare
  cr jsonb := public.challenge_rules();
  rr jsonb := public.ranked_rules();
  cap int := (rr -> 'stakeCap' ->> p_board)::int;
  bal bigint;
  week bigint;
  o uuid;
begin
  -- at most this many ranked duels at once (open or running)
  if (select count(*) from public.challenges c join public.challenge_participants p on p.challenge_id = c.id
      where c.visibility = 'ranked' and c.state = 'open' and p.user_id = p_user and p.status = 'joined')
     >= (rr ->> 'maxActive')::int then
    return 'ranked_active';
  end if;
  -- the same two only once a week, coins or not: trophies can't be farmed between friends
  foreach o in array coalesce(p_others, '{}') loop
    if o = p_user then continue; end if;
    if exists (select 1 from public.challenges c
        where c.visibility = 'ranked' and c.state <> 'cancelled' and c.created_at > now() - interval '7 days'
          and exists (select 1 from public.challenge_participants a where a.challenge_id = c.id and a.user_id = p_user and a.status = 'joined')
          and exists (select 1 from public.challenge_participants b where b.challenge_id = c.id and b.user_id = o and b.status = 'joined')) then
      return 'ranked_pair';
    end if;
  end loop;
  if p_stake <= 0 then return null; end if;
  if p_stake > cap then return 'ranked_stake'; end if;
  if (select now() - created_at from auth.users where id = p_user) < make_interval(days => (cr ->> 'minAccountDays')::int) then
    return 'age';
  end if;
  if (select count(*) from public.workouts w
      where w.user_id = p_user and w.date >= current_date - 30 and public.proof_of(w) = 'strava' and public.earns(w))
     < (cr ->> 'minVerified')::int then
    return 'verified';
  end if;
  select f.coins into bal from public.wallet_fold(p_user) f;
  if p_stake > bal then return 'balance'; end if;
  if p_stake::numeric * 10000 > bal * (cr ->> 'maxStakeShareBp')::numeric then return 'share'; end if;
  select coalesce(-sum(m.coins), 0) into week from public.coin_moves m join public.challenges c on c.id = m.challenge_id
    where m.user_id = p_user and m.kind = 'stake' and c.visibility = 'ranked'
      and m.created_at > now() - interval '7 days' and c.state <> 'cancelled';
  if week + p_stake > cap * (rr ->> 'weekCapTimes')::int then return 'ranked_week'; end if;
  return null;
end;
$$;

-- ---- joining (0019's, with the ranked rules) -------------------------------------------------------

create or replace function public.challenge_join_now(c public.challenges, p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  why text;
  others uuid[];
  joined int;
begin
  select count(*) into joined from public.challenge_participants where challenge_id = c.id and status = 'joined';
  if joined >= (case when c.visibility = 'ranked' then 2 else (public.challenge_rules() ->> 'maxParticipants')::int end) then
    raise exception 'ch:full' using errcode = '22023';
  end if;
  select array_agg(user_id) into others from public.challenge_participants where challenge_id = c.id and status = 'joined';
  if c.visibility = 'ranked' then
    if p_user <> c.creator and public.ranked_board_for(p_user) is distinct from c.rank_tier then
      raise exception 'ch:ranked_board' using errcode = '22023';
    end if;
    why := public.ranked_block(p_user, c.stake, others, c.rank_tier);
  else
    why := public.stake_block(p_user, c.stake, others);
  end if;
  if why is not null then raise exception 'ch:%', why using errcode = '22023'; end if;
  insert into public.challenge_participants (challenge_id, user_id, status, stake, joined_at)
  values (c.id, p_user, 'joined', c.stake, now())
  on conflict (challenge_id, user_id) do update set status = 'joined', stake = excluded.stake, joined_at = excluded.joined_at;
  if c.stake > 0 then
    insert into public.coin_moves (user_id, challenge_id, kind, coins) values (p_user, c.id, 'stake', -c.stake);
  end if;
end;
$$;

-- ---- posting a duel on your board ---------------------------------------------------------------

-- p: { kind, sport, days, stake, params } - it starts tomorrow and runs `days` days
create or replace function public.create_ranked(p jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cr jsonb := public.challenge_rules();
  rr jsonb := public.ranked_rules();
  c public.challenges;
  days int := coalesce((p ->> 'days')::int, 0);
begin
  if uid is null then raise exception 'ch:not_signed_in' using errcode = '28000'; end if;
  perform pg_advisory_xact_lock(hashtext('gear:' || uid::text));
  c.id := gen_random_uuid(); c.creator := uid;
  c.kind := p ->> 'kind'; c.sport := p ->> 'sport';
  c.params := coalesce(p -> 'params', '{}'::jsonb);
  c.starts_on := current_date + 1; c.ends_on := current_date + days;
  c.stake := coalesce((p ->> 'stake')::int, 0); c.payout := 'winner';
  c.visibility := 'ranked'; c.state := 'open'; c.created_at := now();
  c.rank_tier := public.ranked_board_for(uid);
  if not (rr -> 'kinds') ? c.kind then raise exception 'ch:kind' using errcode = '22023'; end if;
  if not (rr -> 'kinds' -> c.kind) ? c.sport then raise exception 'ch:sport' using errcode = '22023'; end if;
  if not (rr -> 'windows') @> to_jsonb(days) then raise exception 'ch:window' using errcode = '22023'; end if;
  if c.stake < 0 then raise exception 'ch:ranked_stake' using errcode = '22023'; end if;
  if c.kind = 'fastest' and (cr -> 'fastest' -> c.sport -> (c.params ->> 'dist')) is null then raise exception 'ch:dist' using errcode = '22023'; end if;
  if c.kind = 'longest' and not (coalesce((c.params ->> 'targetMin')::int, 0) between 10 and (cr -> 'longestMaxMin' ->> c.sport)::int) then
    raise exception 'ch:target' using errcode = '22023';
  end if;
  insert into public.challenges select c.*;
  perform public.challenge_join_now(c, uid);
  return c.id;
end;
$$;

revoke execute on function public.ranked_block(uuid, int, uuid[], text), public.ranked_board_for(uuid),
  public.ranked_standing(uuid) from public, anon, authenticated;
grant execute on function public.create_ranked(jsonb), public.ranked_me() to authenticated;
