-- 0073_club_ranks_and_boss_board.sql
--   1. Only club against club (PvP) moves league points. A race against the bosses (PvE) is for rewards: it no longer
--      counts in the league at all.
--   2. The league's divisions (js/core/club-rank.js): 10 ranks, 5K to Challenger, each but the last in three divisions
--      (3, 2, 1). A division is 20 points wide at the bottom and 5 wider each rank up. The club board, and the race on
--      call day and in the race, say each club's points.
--   3. The boss board: every club that beat the bosses this month, by how much a racer (the shown gap, so no one's km
--      can be read from it), best race first. The top clubs win cosmetics at the end of the month.

create or replace function public.bluff_rules() returns jsonb language sql immutable as $$
  select '{"dayCap":30,"minCall":3,"maxCall":90,"maxFloor":60,"floor":0.9,"made":0.1,"jump":0.1,"slip":0.2,"gel":0.05,"sizes":[9,6,3,2,1],"queues":[3,6,9],"road":1.2,"win":150,"kept":50,"emotes":["laugh","doubt","shh","flex","banana","gg"],"mmr":{"workouts":20,"days":42,"ratio":0.1,"recent":0.5,"band":1.5,"slack":3},"league":{"win":30,"tie":10,"loss":-20,"div":20,"divUp":5}}'::jsonb
$$;

create or replace function public.bluff_league(p_race bigint) returns void language plpgsql security definer set search_path = public as $$
declare r public.bluff_races; l jsonb := public.bluff_rules() -> 'league'; side text; cid bigint; d int;
begin
  update public.bluff_races set league_done = true where id = p_race and not league_done and result is not null returning * into r;
  if not found or r.club_b is null then return; end if;   -- the bosses: no league points
  foreach side in array array['a', 'b'] loop
    cid := case when side = 'a' then r.club_a else r.club_b end;
    continue when cid is null;
    d := case when r.result ->> 'winner' = 'tie' then (l ->> 'tie')::int when r.result ->> 'winner' = side then (l ->> 'win')::int else (l ->> 'loss')::int end;
    insert into public.club_league (club_id) values (cid) on conflict do nothing;
    update public.club_league set points = greatest(0, points + d),
      wins = wins + (r.result ->> 'winner' = side)::int, ties = ties + (r.result ->> 'winner' = 'tie')::int,
      losses = losses + (r.result ->> 'winner' not in ('tie', side))::int where club_id = cid;
  end loop;
end $$;
-- what the bosses gave before this
update public.club_league l set points = 0, wins = 0, ties = 0, losses = 0
  where not exists (select 1 from public.bluff_races r where r.club_b is not null and l.club_id in (r.club_a, r.club_b) and r.league_done);

create or replace function public.club_points(p_club bigint) returns int language sql stable security definer set search_path = public as $$
  select coalesce((select points from public.club_league where club_id = p_club), 0);
$$;

/** The boss board: this month's clubs that beat the bosses, by their best margin a racer. */
create or replace function public.bluff_boss_board() returns json language plpgsql stable security definer set search_path = public as $$
declare m date := date_trunc('month', public.bluff_now() at time zone 'utc')::date; cid bigint := public.my_club_id(); out json;
begin
  if auth.uid() is null then raise exception 'bluff:auth' using errcode = '42501'; end if;
  with best as (
    select distinct on (r.club_a) r.club_a as club, round((r.result ->> 'gap')::numeric / r.size, 1) as margin, r.size, r.week
    from public.bluff_races r
    where r.club_b is null and r.result ->> 'winner' = 'a' and r.week >= m and r.week < (m + interval '1 month')::date and r.club_a is not null
    order by r.club_a, (r.result ->> 'gap')::numeric / r.size desc, r.week),
  ranked as (select b.*, row_number() over (order by b.margin desc, b.week, b.club) as place from best b)
  select json_build_object('month', m, 'clubs', (select count(*) from ranked),
    'top', coalesce((select json_agg(json_build_object('place', x.place, 'name', c.name, 'crest', c.crest, 'margin', x.margin, 'size', x.size, 'mine', x.club = cid) order by x.place)
                     from ranked x join public.clubs c on c.id = x.club where x.place <= 20), '[]'::json),
    'mine', (select json_build_object('place', x.place, 'margin', x.margin, 'size', x.size) from ranked x where x.club = cid)) into out;
  return out;
end $$;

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
select pg_temp.patch('public.club_board()'::regprocedure, 'club_points', array[$x$'trophies', mine,$x$], array[$x$'trophies', mine, 'league', public.club_points(cid),$x$]);
select pg_temp.patch('public.bluff_state()'::regprocedure, 'club_points',
  array[$x$'crest', c.crest, 'size', c.race_size,$x$, $x$(select json_build_object('name', c.name, 'crest', c.crest) from public.clubs c$x$],
  array[$x$'crest', c.crest, 'size', c.race_size, 'league', public.club_points(c.id),$x$, $x$(select json_build_object('name', c.name, 'crest', c.crest, 'league', public.club_points(c.id)) from public.clubs c$x$]);

revoke all on function public.club_points(bigint) from public, anon, authenticated;
revoke all on function public.bluff_boss_board() from public, anon, authenticated;
grant execute on function public.bluff_boss_board() to authenticated;
