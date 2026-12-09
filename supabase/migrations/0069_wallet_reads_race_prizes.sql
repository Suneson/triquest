-- 0069_wallet_reads_race_prizes.sql: wallet() runs as its owner.
--
-- wallet_fold() reads bluff_calls (the club race's prizes), which players can't read themselves. wallet() ran as the
-- player, so since that table came in it failed with "permission denied" and every phone kept its last balance.
-- It only ever answers for auth.uid().
create or replace function public.wallet()
returns json language sql stable security definer set search_path = public as $$
  select public.wallet_for(auth.uid());
$$;
revoke all on function public.wallet() from public, anon;
grant execute on function public.wallet() to authenticated;
