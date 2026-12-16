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
