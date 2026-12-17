-- 0092_boss_prizes.sql: the boss days' prizes you keep (js/core/boss-prizes.js).
--   The week: everyone who hit a beaten boss claims his statue with the chest (and his outfit, as before).
--   The month's board: top 1000 his pennant; top 100 his chrome statue and the Top 100 crest; top 3 his gold statue and
--   a cup (gold, silver, bronze by place). Each tier has the ones below it; the chest and coins stay as they were.
--   Statues and cups are trophies: boss_trophies() returns them for the showcase ('<boss>' for his statue, else
--   '<kind>-<boss>'). Week claims made before this get their statue now.

create or replace function public.boss_days_rules() returns jsonb language sql immutable as $$
  select '{"days":3,"perMember":15,"minHp":30,"stars":[1,1.5,2],"chest":["common","uncommon","rare"],"month":[[3,"legendary",20000],[100,"rare",5000],[1000,"uncommon",1500]],"prizes":[[3,["gold","cup"]],[100,["chrome","crest"]],[1000,["pennant"]]],"show":10}'::jsonb
$$;

create table if not exists public.boss_prizes (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind    text not null check (kind in ('statue', 'gold', 'chrome', 'cup1', 'cup2', 'cup3', 'crest', 'pennant')),
  boss    text not null,
  key     date not null,               -- the Monday, or the month's first day
  at      timestamptz not null default now(),
  primary key (user_id, kind, boss, key)
);
alter table public.boss_prizes enable row level security;
drop policy if exists boss_prizes_own on public.boss_prizes;
create policy boss_prizes_own on public.boss_prizes for select using (user_id = auth.uid());

/** The month's boss: the last one out by the month's end. */
create or replace function public.boss_of_month(p_month date) returns text language sql stable security definer set search_path = public as $$
  select id from public.siege_bosses where release_on <= (p_month + interval '1 month')::date order by release_on desc, n desc limit 1;
$$;

/** What a place on a month's board wins: ['gold', 'cup1', 'chrome', 'crest', 'pennant'] for first. */
create or replace function public.boss_month_prizes(p_place int) returns text[] language sql immutable set search_path = public as $$
  select coalesce(array_agg(case when k = 'cup' then 'cup' || least(3, p_place) else k end order by (x ->> 0)::int, o), '{}'::text[])
  from jsonb_array_elements(public.boss_days_rules() -> 'prizes') x cross join lateral jsonb_array_elements_text(x -> 1) with ordinality as e(k, o)
  where p_place >= 1 and p_place <= (x ->> 0)::int;
$$;

create or replace function pg_temp.patch(fn regprocedure, variadic pairs text[]) returns void language plpgsql as $$
declare d text := replace(pg_get_functiondef(fn), E'\r', ''); i int := 1;
begin
  while i < array_length(pairs, 1) loop
    if position(pairs[i] in d) = 0 then raise exception 'patch %: not found: %', fn, pairs[i]; end if;
    d := replace(d, pairs[i], pairs[i + 1]); i := i + 2;
  end loop;
  execute d;
end $$;

-- claiming hands them out
select pg_temp.patch('public.boss_days_claim(text,date)'::regprocedure,
  'insert into public.boss_claims (user_id, kind, key, chest_id) values (uid, p_kind, p_key, c.id);',
  $x$insert into public.boss_claims (user_id, kind, key, chest_id) values (uid, p_kind, p_key, c.id);
  if p_kind = 'week' then
    insert into public.boss_prizes (user_id, kind, boss, key) select uid, 'statue', s.id, p_key from public.siege_boss_for(p_key + 4) s where s.id is not null on conflict do nothing;
  else
    insert into public.boss_prizes (user_id, kind, boss, key) select uid, k, public.boss_of_month(p_key), p_key from unnest(public.boss_month_prizes(place)) k
      where public.boss_of_month(p_key) is not null on conflict do nothing;
  end if;$x$);

-- the week claims from before
insert into public.boss_prizes (user_id, kind, boss, key)
select c.user_id, 'statue', s.id, c.key from public.boss_claims c cross join lateral public.siege_boss_for(c.key + 4) s where c.kind = 'week' and s.id is not null
on conflict do nothing;

-- trophies: the bosses beaten in a race, as before, and the statues and cups of the boss days
create or replace function public.boss_trophies() returns text[] language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct x order by x), '{}'::text[]) from (
    select substr(b ->> 'key', 5) as x
    from public.bluff_calls c join public.bluff_races r on r.id = c.race_id cross join jsonb_array_elements(r.bots) b
    where c.user_id = auth.uid() and c.side = 'a' and c.spot = 'in' and r.club_b is null and r.result ->> 'winner' = 'a' and b ->> 'key' like 'bot:%'
    union all
    select case when p.kind = 'statue' then p.boss else p.kind || '-' || p.boss end from public.boss_prizes p
    where p.user_id = auth.uid() and p.kind in ('statue', 'gold', 'chrome', 'cup1', 'cup2', 'cup3')) t;
$$;

-- the boss card: your prizes, newest first
select pg_temp.patch('public.boss_days_state()'::regprocedure,
  $x$'mine', case when me.place$x$,
  $x$'prizes', (select coalesce(json_agg(json_build_object('kind', p.kind, 'boss', p.boss, 'key', p.key) order by p.key desc, p.kind), '[]'::json) from public.boss_prizes p where p.user_id = uid),
    'mine', case when me.place$x$);

revoke all on function public.boss_of_month(date), public.boss_month_prizes(int) from public, anon, authenticated;
