-- 0078_ladders.sql: four 1v1 ladders (js/core/ranked.js LADDERS, MATCH_RULES; docs/RANKED.md).
--
-- Swim, bike and run each have their own trophies and rank, and a duel in one of them runs 48 hours and goes by your
-- one best workout: the longest, or the fastest over a distance. That's fair to a triathlete against someone who only
-- runs: three short runs don't beat one long one. The triathlon ladder runs 72 hours and everything counts, every
-- swim, ride and run, in points (1 km run = 3 km ride = 333 m swim, as the club race). You can search, and duel, in
-- every ladder at once (one duel per ladder); a workout counts in every duel it fits.

/** Swaps pieces of a live function's code; every piece must be there. */
create or replace function pg_temp.patch(p_fn regprocedure, p_done text, p_old text[], p_new text[]) returns void language plpgsql as $$
declare d text := replace(pg_get_functiondef(p_fn), E'\r', ''); i int;
begin
  if position(p_done in d) > 0 then return; end if;
  for i in 1 .. array_length(p_old, 1) loop
    if position(p_old[i] in d) = 0 then raise exception '%: not found: %', p_fn, p_old[i]; end if;
    d := replace(d, p_old[i], p_new[i]);
  end loop;
  execute d;
end $$;

-- 1. two new kinds: 'best' (your longest single workout, in 10 m) and 'points' (all three sports, in 10 run-metres)
select pg_temp.patch('public.challenge_counts(public.challenges, public.ch_row)'::regprocedure, $x$'points'$x$,
  array[$x$c.kind not in ('distance', 'fastest', 'longest', 'climb', 'segment')$x$, $x$case when c.sport = 'any' then$x$],
  array[$x$c.kind not in ('distance', 'best', 'points', 'fastest', 'longest', 'climb', 'segment')$x$, $x$case when c.sport = 'tri' then r.type in ('run', 'bike', 'swim') when c.sport = 'any' then$x$]);

select pg_temp.patch('public.challenge_score(public.challenges, uuid)'::regprocedure, $x$c.kind = 'points'$x$,
  array[$x$  elsif c.kind = 'xp' then$x$],
  array[$x$  elsif c.kind = 'best' then
    return query select round(x.m / 10.0)::bigint, array[x.id], false
      from public.challenge_rows(p_user) x where public.challenge_counts(c, x) order by x.m desc, x.date, x.id limit 1;
    return;
  elsif c.kind = 'points' then
    return query select round(sum(x.m * case x.type when 'bike' then 1 / 3.0 when 'swim' then 3 else 1 end) / 10.0)::bigint,
        array_agg(x.id order by x.id), false
      from public.challenge_rows(p_user) x where public.challenge_counts(c, x);
    return;
  elsif c.kind = 'xp' then$x$]);

select pg_temp.patch('public.ranked_rivals()'::regprocedure, $x$'best', 'points'$x$,
  array[$x$c.kind in ('distance', 'fastest')$x$],
  array[$x$c.kind in ('distance', 'best', 'points', 'fastest')$x$]);

-- 2. what a match draws, by ladder, and how long it runs
create or replace function public.match_rules() returns jsonb language sql immutable set search_path = public as $$
  select '{"days":2,"daysBy":{"tri":3},"near":300,"widenPerHour":100,"idleHours":24,"ladders":["run","bike","swim","tri"],"draws":{"run":[{"kind":"best"},{"kind":"fastest","params":{"dist":"5k"}}],"bike":[{"kind":"best"}],"swim":[{"kind":"best"}],"tri":[{"kind":"points"}]}}'::jsonb;
$$;

-- 3. trophies by ladder (a ladder is the duel's sport; the old duels count in their own sport's)
create or replace function public.ranked_standing(p_user uuid, p_ladder text)
returns table (trophies int, duels int, tier text)
language plpgsql stable security definer set search_path = public as $$
declare
  r record; t int := 0; n int := 0; mine int; theirs int;
begin
  for r in
    select res.rows from public.challenge_results res join public.challenges c on c.id = res.challenge_id
    where c.visibility = 'ranked' and c.sport = p_ladder and res.outcome = 'settled' and jsonb_array_length(res.rows) = 2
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
revoke all on function public.ranked_standing(uuid, text) from public, anon, authenticated;

create or replace function public.ranked_me() returns json language sql stable security definer set search_path = public as $$
  select json_build_object('trophies', s.trophies, 'duels', s.duels, 'tier', s.tier, 'board', public.ranked_board_of(s.tier),
    'bonusLeft', greatest(0, (public.ranked_rules() ->> 'bonusWins')::int - (select count(*) from public.coin_moves m where m.user_id = auth.uid() and m.kind = 'bonus' and m.created_at > now() - interval '7 days')),
    'ladders', (select json_object_agg(l, json_build_object('trophies', x.trophies, 'duels', x.duels, 'tier', x.tier))
                from jsonb_array_elements_text(public.match_rules() -> 'ladders') l, public.ranked_standing(auth.uid(), l) x))
  from public.ranked_standing(auth.uid()) s;
$$;

-- 4. one duel per ladder at a time, so four at most; a posted duel goes by your best workout too
select pg_temp.patch('public.ranked_rules()'::regprocedure, '"maxActive":4', array['"maxActive":3', '"kinds":{"distance":'], array['"maxActive":4', '"kinds":{"best":']);

-- 5. a search in every ladder at once
alter table public.ranked_queue drop constraint if exists ranked_queue_sport_check;
alter table public.ranked_queue add constraint ranked_queue_sport_check check (sport in ('run', 'bike', 'swim', 'tri'));
alter table public.ranked_queue drop constraint if exists ranked_queue_pkey;
alter table public.ranked_queue add primary key (user_id, sport);

create or replace function public.ranked_search(p_sport text)
returns json language plpgsql security definer set search_path = public as $$
declare
  uid  uuid := auth.uid();
  mr   jsonb := public.match_rules();
  s    record;
  q    public.ranked_queue;
  foe  public.ranked_queue;
  why  text;
  draw jsonb;
  days int;
  cid  uuid := gen_random_uuid();
begin
  if uid is null then raise exception 'ch:not_signed_in' using errcode = '28000'; end if;
  if p_sport is null or not (mr -> 'draws') ? p_sport then raise exception 'ch:sport' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('ranked-queue'));
  delete from public.ranked_queue where seen_at < now() - make_interval(hours => (mr ->> 'idleHours')::int);
  -- one duel per ladder: finish this one first
  if exists (select 1 from public.challenges c join public.challenge_participants p on p.challenge_id = c.id
      where c.visibility = 'ranked' and c.state = 'open' and c.sport = p_sport and p.user_id = uid and p.status = 'joined') then
    delete from public.ranked_queue where user_id = uid and sport = p_sport;
    raise exception 'ch:ranked_ladder' using errcode = '22023';
  end if;
  select * into s from public.ranked_standing(uid, p_sport);
  why := public.ranked_block(uid, 0, '{}', public.ranked_board_of(s.tier));
  if why is not null then raise exception 'ch:%', why using errcode = '22023'; end if;
  insert into public.ranked_queue as r (user_id, sport, trophies) values (uid, p_sport, s.trophies)
  on conflict (user_id, sport) do update set seen_at = now(), trophies = excluded.trophies
  returning * into q;
  select o.* into foe from public.ranked_queue o
  where o.user_id <> uid and o.sport = p_sport
    and abs(o.trophies - q.trophies) <= (mr ->> 'near')::int
        + (mr ->> 'widenPerHour')::int * floor(extract(epoch from now() - least(o.created_at, q.created_at)) / 3600)
    and not exists (select 1 from public.user_blocks b where b.unblocked_at is null
        and ((b.blocker = uid and b.blocked = o.user_id) or (b.blocker = o.user_id and b.blocked = uid)))
    and public.ranked_block(o.user_id, 0, array[uid], public.ranked_board_for(o.user_id)) is null
    and not exists (select 1 from public.challenges c join public.challenge_participants p on p.challenge_id = c.id
        where c.visibility = 'ranked' and c.state = 'open' and c.sport = p_sport and p.user_id = o.user_id and p.status = 'joined')
  order by abs(o.trophies - q.trophies), o.created_at limit 1;
  if foe.user_id is null then
    return json_build_object('state', 'searching', 'sport', q.sport, 'since', q.created_at);
  end if;
  draw := mr -> 'draws' -> p_sport -> floor(random() * jsonb_array_length(mr -> 'draws' -> p_sport))::int;
  days := coalesce((mr -> 'daysBy' ->> p_sport)::int, (mr ->> 'days')::int);
  insert into public.challenges (id, creator, kind, sport, params, starts_on, ends_on, stake, payout, visibility, state, rank_tier, matched)
  values (cid, foe.user_id, draw ->> 'kind', p_sport, coalesce(draw -> 'params', '{}'::jsonb), current_date + 1, current_date + days,
          0, 'winner', 'ranked', 'open', public.ranked_board_of(s.tier), true);
  insert into public.challenge_participants (challenge_id, user_id, status, stake, joined_at)
  values (cid, foe.user_id, 'joined', 0, now()), (cid, uid, 'joined', 0, now());
  delete from public.ranked_queue where sport = p_sport and user_id in (uid, foe.user_id);
  insert into public.notifications (user_id, kind, title, data)
  select a.me, 'ranked_match', 'Duel found: you against ' || coalesce(p.display_name, 'an athlete'),
         jsonb_build_object('challenge_id', cid, 'from', coalesce(p.display_name, 'Athlete'))
  from (values (uid, foe.user_id), (foe.user_id, uid)) a(me, them) left join public.profiles p on p.id = a.them;
  return json_build_object('state', 'matched', 'id', cid, 'sport', p_sport);
end;
$$;

-- look again at every search you have on: a list of what each found ({ state: 'searching' | 'matched', sport, ... })
drop function if exists public.ranked_search_look();
create or replace function public.ranked_search_look()
returns json language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  sp  text;
  out jsonb := '[]'::jsonb;
begin
  perform pg_advisory_xact_lock(hashtext('ranked-queue'));
  for sp in select q.sport from public.ranked_queue q
      where q.user_id = uid and q.seen_at > now() - make_interval(hours => (public.match_rules() ->> 'idleHours')::int) order by q.created_at loop
    begin
      out := out || jsonb_build_array(public.ranked_search(sp)::jsonb);
    exception when others then
      delete from public.ranked_queue where user_id = uid and sport = sp;
    end;
  end loop;
  return out::json;
end;
$$;

drop function if exists public.ranked_search_stop();
create or replace function public.ranked_search_stop(p_sport text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('ranked-queue'));
  delete from public.ranked_queue where user_id = auth.uid() and (p_sport is null or sport = p_sport);
end;
$$;

revoke execute on function public.ranked_search(text), public.ranked_search_look(), public.ranked_search_stop(text) from public, anon;
grant execute on function public.ranked_search(text), public.ranked_search_look(), public.ranked_search_stop(text) to authenticated;
