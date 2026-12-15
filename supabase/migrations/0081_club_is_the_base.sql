-- 0081_club_is_the_base.sql: a player's own base is retired (15 December 2026): the club is the only base.
--
--   1. coin_gifts     coins given to a player outside of play, with why. Counted by wallet_fold like any other income.
--   2. one refund each: what the player spent on their own base (builders and their jobs, rooms, the island, markets,
--      the base's machines and decor), and the carbs they had left, one coin a gram (carbs buy nothing any more)
--   3. the purse holds 50,000: with the refund it would spill over at 10,000 (js/core/gear.js GEAR_RULES)
--   4. quests and weekly missions pay coins only
--
-- Nothing of the old base is deleted: its tables and rows stay as they are, the app just doesn't open it.

create or replace function pg_temp.patch(fn regprocedure, variadic pairs text[]) returns void language plpgsql as $$
declare d text := replace(pg_get_functiondef(fn), E'\r', ''); i int := 1;
begin
  while i < array_length(pairs, 1) loop
    if position(pairs[i] in d) = 0 then raise exception 'patch %: not found: %', fn, pairs[i]; end if;
    d := replace(d, pairs[i], pairs[i + 1]); i := i + 2;
  end loop;
  execute d;
end $$;

create table if not exists public.coin_gifts (
  id      bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  reason  text not null check (reason ~ '^[a-z0-9-]{1,40}$'),
  coins   int  not null check (coins >= 0),
  at      timestamptz not null default now(),
  unique (user_id, reason)
);
alter table public.coin_gifts enable row level security;
drop policy if exists coin_gifts_read on public.coin_gifts;
create policy coin_gifts_read on public.coin_gifts for select using (user_id = auth.uid());
revoke all on public.coin_gifts from anon, authenticated;
grant select on public.coin_gifts to authenticated;

-- what each player gets back, worked out before the purse changes
insert into public.coin_gifts (user_id, reason, coins)
select x.id, 'old-base', x.back from (
  select p.id,
      coalesce((select sum(s.coins) from public.coin_spends s where s.user_id = p.id and s.currency = 'coins'
                and (s.item_id like 'builder%' or s.item_id in (select jsonb_object_keys(public.base_shop_rules() -> 'build')
                     union all select jsonb_array_elements(public.base_shop_rules() -> 'decor') ->> 0))), 0)
    + coalesce((select sum(b.cost) from public.builder_jobs b where b.user_id = p.id), 0)
    + coalesce((select sum(m.cost) from public.user_markets m where m.user_id = p.id), 0)
    + coalesce((select sum(u.cost) from public.market_upgrades u where u.user_id = p.id), 0)
    + coalesce((select sum(e.cost) from public.user_expansions e where e.user_id = p.id), 0)
    + coalesce((select sum(i.cost) from public.user_island i where i.user_id = p.id), 0)
    + greatest(0, -coalesce((select sum(v.coins) from public.shop_moves v where v.user_id = p.id), 0))
    + greatest(0, (select f.carbs from public.wallet_fold(p.id) f)) as back
  from public.profiles p) x
where x.back > 0
on conflict (user_id, reason) do nothing;

select pg_temp.patch('public.gear_rules()'::regprocedure, '"storageCap":10000', '"storageCap":50000');
select pg_temp.patch('public.wallet_fold(uuid)'::regprocedure,
  '      from public.event_entries v where v.user_id = p_user and v.finished_at is not null and v.coins > 0',
  $x$      from public.event_entries v where v.user_id = p_user and v.finished_at is not null and v.coins > 0
      union all
      -- coins given outside of play: the old base paid back (0081)
      select to_char(y.at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 16, 'gift:' || y.reason, y.coins::bigint, 0
      from public.coin_gifts y where y.user_id = p_user$x$);

create or replace function public.quest_reward(p_quest_id text)
returns jsonb language sql immutable set search_path = public as $$
  select case p_quest_id
    when 'plan-done' then '{"coins":25,"carbs":0}'::jsonb
    when 'min-45' then '{"coins":30,"carbs":0}'::jsonb
    when 'two-disc' then '{"coins":35,"carbs":0}'::jsonb
    when 'streak' then '{"coins":20,"carbs":0}'::jsonb
    when 'km-10' then '{"coins":25,"carbs":0}'::jsonb
    when 'brick' then '{"coins":35,"carbs":0}'::jsonb
    when 'pack-bag' then '{"coins":10,"carbs":0}'::jsonb
    when 'rest-day' then '{"coins":15,"carbs":0}'::jsonb
  end;
$$;
do $$ begin      -- (0025 is generated from js/core/missions.js, so a fresh database may have the new reward already)
  execute replace(pg_get_functiondef('public.mission_rules()'::regprocedure), '"reward":{"coins":60,"carbs":40}', '"reward":{"coins":100,"carbs":0}');
end $$;
