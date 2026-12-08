-- 0066_fastest_any_and_rank_bonus.sql (js/core/ranked.js, docs/RANKED.md)
-- 1. The fastest time over any distance Strava measures in a run: 400 m, 1, 5, 10, 15 km, half, marathon. (It doesn't
--    measure 100 m, and GPS is out by too much there.) A rival's time is rounded by the distance.
-- 2. A posted duel has coins on it. Find a match stays without, so newcomers have a way in.
-- 3. A win pays a bonus by the winner's rank, for the first few wins of 7 days, when the rival turned up too.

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

select pg_temp.patch('public.challenge_rules()'::regprocedure, '"15k"', array['"run":{"1k":1000,"5k":5000,"10k":10000,"half"'], array['"run":{"400m":400,"1k":1000,"5k":5000,"10k":10000,"15k":15000,"half"']);
select pg_temp.patch('public.ranked_rules()'::regprocedure, '"winBonus"', array['"weekCapTimes":2'],
  array['"minStakeBp":1000,"winBonus":{"bronze":20,"silver":35,"gold":60,"platinum":90,"diamond":130,"champion":200},"bonusWins":3,"weekCapTimes":2']);
select pg_temp.patch('public.ranked_rivals()'::regprocedure, 'greatest(5', array[$x$case when c.kind = 'fastest' then 30 else$x$],
  array[$x$case when c.kind = 'fastest' then greatest(5, round((public.challenge_rules() -> 'fastest' -> c.sport ->> (c.params ->> 'dist'))::numeric / 5000) * 30)::int else$x$]);
select pg_temp.patch('public.create_ranked(jsonb)'::regprocedure, 'ranked_min', array[$x$if c.stake < 0 then raise exception 'ch:ranked_stake' using errcode = '22023'; end if;$x$],
  array[$x$if c.stake < (rr -> 'stakeCap' ->> c.rank_tier)::int * (rr ->> 'minStakeBp')::int / 10000 then raise exception 'ch:ranked_min' using errcode = '22023'; end if;$x$]);

alter table public.coin_moves drop constraint if exists coin_moves_kind_check;
alter table public.coin_moves add constraint coin_moves_kind_check check (kind in ('stake', 'refund', 'payout', 'bonus'));

/** The bonus a duel's winner gets on top of the pot. */
create or replace function public.ranked_bonus(p_user uuid) returns int language sql stable security definer set search_path = public as $$
  select case when (select count(*) from public.coin_moves m where m.user_id = p_user and m.kind = 'bonus' and m.created_at > now() - interval '7 days') >= (r ->> 'bonusWins')::int
    then 0 else (r -> 'winBonus' ->> public.ranked_board_for(p_user))::int end from (select public.ranked_rules() as r) x;
$$;
revoke all on function public.ranked_bonus(uuid) from public, anon, authenticated;

-- worked out before the result is in, so it's the rank the duel was won at; written into the winner's row
select pg_temp.patch('public.resolve_challenge(uuid)'::regprocedure, 'ranked_bonus',
  array['lower_ boolean;', 'update public.challenges set state = ''settled'', settled_at = now() where id = p_id;', 'insert into public.challenge_results (challenge_id, outcome, pot,'],
  array['lower_ boolean; won uuid; extra int := 0;',
    $x$if extra > 0 then
    insert into public.coin_moves (user_id, challenge_id, kind, coins) values (won, p_id, 'bonus', extra);
    update public.challenge_results res set rows = (select jsonb_agg(case when e ->> 'user' = won::text then e || jsonb_build_object('bonus', extra) else e end order by o) from jsonb_array_elements(res.rows) with ordinality as t(e, o))
     where res.challenge_id = p_id;
  end if;
  update public.challenges set state = 'settled', settled_at = now() where id = p_id;$x$,
    $x$if c.visibility = 'ranked' and q = 2 and (select count(*) from unnest(sc) x where x.place = 1) = 1 then
    select x.user_id into won from unnest(sc) x where x.place = 1;
    perform pg_advisory_xact_lock(hashtext('gear:' || won::text));
    extra := coalesce(public.ranked_bonus(won), 0);
  end if;
  insert into public.challenge_results (challenge_id, outcome, pot,$x$]);

/** Your standing, and how many of your wins still pay the bonus in these 7 days. */
create or replace function public.ranked_me() returns json language sql stable security definer set search_path = public as $$
  select json_build_object('trophies', s.trophies, 'duels', s.duels, 'tier', s.tier, 'board', public.ranked_board_of(s.tier),
    'bonusLeft', greatest(0, (public.ranked_rules() ->> 'bonusWins')::int - (select count(*) from public.coin_moves m where m.user_id = auth.uid() and m.kind = 'bonus' and m.created_at > now() - interval '7 days')))
  from public.ranked_standing(auth.uid()) s;
$$;
