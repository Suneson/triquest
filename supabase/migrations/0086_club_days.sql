-- The after-workout card: how many of your coins went to the club, day by day, over the last two weeks.
-- Yours only; runs after 0083 (wallet_split).
create or replace function public.club_my_days() returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_object_agg(q.d, q.n), '{}'::json) from (
    select coalesce(h.day::text, left(s.at, 10)) as d, sum(s.cut) as n
    from public.wallet_split(auth.uid()) s
    left join public.reward_chests h on s.rank = 6 and h.id::text = ltrim(s.key, '0') and h.user_id = auth.uid()
    where s.cut > 0 and s.rank in (0, 6) and left(s.at, 10)::date > current_date - 14 and (s.rank = 0 or h.workout_id is not null)
    group by 1) q $$;
revoke all on function public.club_my_days() from public, anon;
grant execute on function public.club_my_days() to authenticated;

-- A gel or a coffee from the club's counter counts in the race: each km done while it works weighs its share more.
-- It's part of a racer's tactics, so the club's limit (15% against a club, 30% against bosses) holds it too.
do $$
declare d text := replace(pg_get_functiondef('public.race_tally(public.bluff_races,text,timestamptz,boolean)'::regprocedure), E'\r', ''); p text[]; i int := 1;
begin
  if position('race_buff_bp' in d) > 0 then return; end if;
  p := array[
    'select w.key, x.sport, sum(x.km) as km from r', 'select w.key, x.sport, sum(x.km) as km, coalesce(round(sum(x.km * public.race_buff_bp(w.key::uuid, x.at)) / nullif(sum(x.km), 0) / 10000, 4), 0) as buff from r',
    '/ (68 * 3600))) from r', '/ (68 * 3600))), 0::numeric from r',
    'case when p_end then public.race_extra(p_race, w.key, p_at) else 0 end as extra', 'coalesce(d.buff, 0) + case when p_end then public.race_extra(p_race, w.key, p_at) else 0 end as extra'];
  while i < array_length(p, 1) loop
    if position(p[i] in d) = 0 then raise exception 'race_tally: not found: %', p[i]; end if;
    d := replace(d, p[i], p[i + 1]); i := i + 2;
  end loop;
  execute d;
end $$;
