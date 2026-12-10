-- 0080: the Ranks road (js/core/rank-road.js, ranked-view.js openRanks). Your best ladder's trophies (run, bike, swim
-- or tri, whichever is highest) walk you up ten ranks. A chest waits at every division (claimed once each), and the
-- club race's cards open by rank: a box deals only the ones you've reached (banana and gel are always in it).

create or replace function public.rank_road_rules()
returns jsonb language sql immutable set search_path = public as $$
  select '{"steps":[[47,"common"],[93,"common"],[139,"uncommon"],[197,"common"],[255,"common"],[313,"rare"],[382,"uncommon"],[452,"uncommon"],[521,"rare"],[602,"uncommon"],[683,"uncommon"],[764,"legendary"],[857,"rare"],[950,"rare"],[1042,"legendary"],[1146,"rare"],[1250,"rare"],[1355,"legendary"],[1470,"rare"],[1586,"rare"],[1702,"mythic"],[1829,"legendary"],[1957,"legendary"],[2084,"mythic"],[2223,"legendary"],[2362,"legendary"],[2500,"mythic"]],"starts":[0,139,313,521,764,1042,1355,1702,2084,2500],"cards":{"banana":0,"gel":0,"fog":0,"flare":0,"poker":1,"buddy":1,"horn":2,"envelope":2,"mark":3,"recall":3,"relic":4}}'::jsonb;
$$;

-- a chest from the road is a chest like any other: opened with open_chest
alter table public.reward_chests drop constraint if exists reward_chests_source_check;
alter table public.reward_chests add constraint reward_chests_source_check check (source in ('workout', 'gift', 'rank'));

create table if not exists public.rank_road_claims (
  user_id  uuid not null references auth.users (id) on delete cascade,
  step     int not null check (step >= 1),
  chest_id bigint,
  at       timestamptz not null default now(),
  primary key (user_id, step)
);
alter table public.rank_road_claims enable row level security;
drop policy if exists rank_road_claims_own on public.rank_road_claims;
create policy rank_road_claims_own on public.rank_road_claims for select using (user_id = auth.uid());

/** Your best trophies over the ladders. */
create or replace function public.rank_best(p_user uuid)
returns int language sql stable security definer set search_path = public as $$
  select coalesce(max(x.trophies), 0)::int
  from jsonb_array_elements_text(public.match_rules() -> 'ladders') l, public.ranked_standing(p_user, l) x;
$$;

/** Your rank on the road, 0..9. */
create or replace function public.rank_road_rank(p_best int)
returns int language sql immutable set search_path = public as $$
  select greatest(0, (select count(*) from jsonb_array_elements_text(public.rank_road_rules() -> 'starts') s where s::int <= p_best) - 1)::int;
$$;

/** Can a box deal you this card? */
create or replace function public.bluff_card_open(p_user uuid, p_card text)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((public.rank_road_rules() -> 'cards' ->> p_card)::int, 0) <= public.rank_road_rank(public.rank_best(p_user));
$$;

/** A box's hand: banana, gel, and two of the rest you've unlocked (no relic in the village). */
create or replace function public.bluff_hand(p_race bigint, p_user uuid, p_n int, p_map text) returns text[] language sql stable set search_path = public as $$
  select array['banana', 'gel'] || array(select k from jsonb_array_elements_text(public.bluff_rules() -> 'cards' -> 'deal') k
    where (k <> 'relic' or p_map <> 'village') and public.bluff_card_open(p_user, k)
    order by md5(p_race || ':' || p_user || ':' || p_n || ':' || k) limit 2);
$$;

/** The road for you: { best, rank, claimed: [steps] }. */
create or replace function public.rank_road_me()
returns json language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); b int;
begin
  if uid is null then raise exception 'gear:not_signed_in' using errcode = '28000'; end if;
  b := public.rank_best(uid);
  return json_build_object('best', b, 'rank', public.rank_road_rank(b),
    'claimed', coalesce((select json_agg(c.step order by c.step) from public.rank_road_claims c where c.user_id = uid), '[]'::json));
end $$;

/** Claim the chest at a step you've reached: the chest (chest_json), to open like any other. */
create or replace function public.rank_road_claim(p_step int)
returns json language plpgsql volatile security definer set search_path = public as $$
declare
  uid  uuid := auth.uid();
  s    jsonb := public.rank_road_rules() -> 'steps' -> (p_step - 1);
  tier text; b record; c public.reward_chests;
begin
  if uid is null then raise exception 'gear:not_signed_in' using errcode = '28000'; end if;
  if p_step is null or p_step < 1 or s is null then raise exception 'gear:road_step' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('gear:' || uid::text));
  if exists (select 1 from public.rank_road_claims where user_id = uid and step = p_step) then raise exception 'gear:road_claimed' using errcode = '22023'; end if;
  if public.rank_best(uid) < (s ->> 0)::int then raise exception 'gear:road_not_yet' using errcode = '22023'; end if;
  tier := s ->> 1;
  if coalesce((public.chest_rules() -> 'enabled' ->> tier)::boolean, false) is not true then tier := 'rare'; end if;
  select * into b from public.chest_bonus(tier, 0);
  insert into public.reward_chests (user_id, source, day, tier, coins, carbs, bottles)
  values (uid, 'rank', (now() at time zone 'utc')::date, tier, b.coins, b.carbs, public.bottle_roll(tier))
  returning * into c;
  insert into public.rank_road_claims (user_id, step, chest_id) values (uid, p_step, c.id);
  return public.chest_json(c);
end $$;

revoke all on function public.rank_best(uuid), public.bluff_card_open(uuid, text) from public, anon, authenticated;
revoke all on function public.rank_road_me(), public.rank_road_claim(int) from public, anon;
grant execute on function public.rank_road_me(), public.rank_road_claim(int) to authenticated;
