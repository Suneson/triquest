-- 0052_strava_privacy.sql: no player sees another player's Strava data (docs/STRAVA-AUDIT.md).
-- Strava's API agreement (Nov 2024): a user's Strava data may only be shown to that user. So nothing
-- another player's phone receives carries their km, minutes, workout count, training days or sports:
--   public_profile       name, quest XP and game XP per sport only (no km, hours, workouts, days)
--   challenge_standings  everyone's place; the score only on your own row
--   club_board           the week and the relay as a share done (0..1), not the members' summed minutes or km
--   siege_pieces_json    no km and no km24 on other players' pieces
--   leaderboard          XP only: the sports each athlete logs are no longer listed

create or replace function public.public_profile(p_user uuid)
returns json language sql stable security definer set search_path to 'public' as $$
  select json_build_object(
    'display_name', coalesce((select display_name from public.profiles where id = p_user), 'Athlete'),
    'quest_xp',     coalesce((select sum(xp) from public.quest_completions where user_id = p_user), 0),
    'sport_xp',     (select json_build_object(
                       'bike', coalesce(sum(x) filter (where type = 'bike'), 0),
                       'run',  coalesce(sum(x) filter (where type = 'run'), 0),
                       'swim', coalesce(sum(x) filter (where type = 'swim'), 0),
                       'gym',  coalesce(sum(x) filter (where type = 'gym'), 0))
                     from (select e.type, case when e.capped then least(sum(e.x), 150) else sum(e.x) end::bigint as x
                           from (select w.type, w.date, public.proof_of(w) = 'app' as capped, public.session_xp(w) as x
                                 from public.workouts w
                                 where w.user_id = p_user and public.earns(w)) e
                           group by e.type, e.date, e.capped) s)
  );
$$;

create or replace function public.challenge_standings(p_id uuid)
returns table(user_id uuid, display_name text, avatar text, score bigint, place bigint, cut boolean)
language plpgsql stable security definer set search_path to 'public' as $$
declare c public.challenges;
begin
  if not public.challenge_visible(p_id) then raise exception 'ch:not_found' using errcode = '22023'; end if;
  select * into c from public.challenges where id = p_id;
  return query
    with s as (
      select p.user_id, sc.score, sc.cut
      from public.challenge_participants p, public.challenge_score(c, p.user_id) sc
      where p.challenge_id = p_id and p.status = 'joined'
    )
    select s.user_id, coalesce(pf.display_name, 'Athlete'), pf.settings ->> 'avatar',
           case when s.user_id = auth.uid() then s.score end,
           case when s.score is null then null
                when (public.challenge_rules() -> 'lowerWins') ? c.kind then rank() over (order by s.score asc nulls last)
                else rank() over (order by s.score desc nulls last) end,
           s.cut
    from s left join public.profiles pf on pf.id = s.user_id
    order by 5 nulls last, 1;
end;
$$;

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
  select json_build_object(
    'id', c.id, 'name', c.name, 'crest', c.crest, 'created_at', c.created_at,
    'me', (select role from public.club_members where club_id = cid and user_id = uid and left_at is null),
    'members', (select coalesce(json_agg(json_build_object('user_id', m.user_id, 'role', m.role,
        'display_name', coalesce(p.display_name, 'Athlete'), 'username', p.username, 'avatar', p.settings ->> 'avatar') order by m.joined_at, m.id), '[]'::json)
      from public.club_members m left join public.profiles p on p.id = m.user_id
      where m.club_id = cid and m.left_at is null),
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

create or replace function public.siege_pieces_json(p_board bigint, p_flip boolean, p_except uuid)
returns json language sql stable security definer set search_path to 'public' as $$
  -- `last` keeps only what the board's rules need (drafting, the club hour, the triad): its sport and when
  select coalesce(json_agg(json_build_object(
      'user_id', p.user_id, 'name', coalesce(pr.display_name, 'Athlete'), 'look', p.look,
      'c', p.c, 'r', case when p_flip then 6 - p.r else p.r end,
      'last', (select json_build_object('sport', w.sport, 'at', w.at) from public.siege_counted(p.user_id, public.siege_now() - interval '7 days', public.siege_now() + interval '1 minute') w
               order by w.at desc limit 1)) order by p.user_id), '[]'::json)
  from public.siege_pieces p left join public.profiles pr on pr.id = p.user_id
  where p.board_id = p_board and p.user_id is distinct from p_except;
$$;

create or replace function public.leaderboard(p_since timestamp with time zone default null::timestamp with time zone)
returns table(user_id uuid, display_name text, xp bigint, sports text[], avatar text)
language sql stable security definer set search_path to 'public' as $$
  with e as (
    select w.user_id, w.date, public.proof_of(w) = 'app' as capped, public.session_xp(w) as x
    from public.workouts w
    where public.earns(w)
      and (p_since is null or w.completed_at >= p_since)
  ),
  d as (
    select e.user_id, case when e.capped then least(sum(e.x), 150) else sum(e.x) end as x
    from e group by e.user_id, e.date, e.capped
  ),
  w as (select d.user_id, sum(d.x)::bigint as xp from d group by d.user_id),
  q as (
    select qc.user_id, sum(qc.xp)::bigint as xp
    from public.quest_completions qc
    where p_since is null or qc.day >= (p_since at time zone 'utc')::date
    group by qc.user_id
  )
  select p.id, coalesce(p.display_name, 'Athlete'), (coalesce(w.xp, 0) + coalesce(q.xp, 0))::bigint,
         array[]::text[], (p.settings ->> 'avatar')
  from public.profiles p
  left join w on w.user_id = p.id
  left join q on q.user_id = p.id
  order by 3 desc, p.created_at asc
  limit 200;
$$;

-- challenge results: read through this, with every score but your own blanked (place and payout stay)
create or replace function public.my_challenge_results()
returns setof public.challenge_results language sql stable security definer set search_path to 'public' as $$
  select r.challenge_id, r.outcome, r.pot, r.fee, r.prize, r.burned, r.rule,
         coalesce((select jsonb_agg(case when e.x ->> 'user' = auth.uid()::text then e.x else e.x - 'score' end order by e.i)
                   from jsonb_array_elements(r.rows) with ordinality as e(x, i)), '[]'::jsonb),
         r.created_at
  from public.challenge_results r
  where public.challenge_visible(r.challenge_id);
$$;
revoke select on public.challenge_results from anon, authenticated;
grant execute on function public.my_challenge_results() to authenticated;
