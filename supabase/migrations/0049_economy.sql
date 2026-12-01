-- 0049_economy.sql (2 Dec 2026): a little more coin per workout, cheaper kit (tools/economy-sim.mjs).
--   coins per XP 0.5 -> 0.6, daily coin cap 120 -> 150 (GEAR_RULES in js/core/gear.js)
--   kit 1500/2500/4000 -> 1000/1800/3000 (PRICES in js/core/kit-shop.js; 0045's generated block matches)

create or replace function public.gear_rules()
returns jsonb language sql immutable set search_path = public as $$
  select '{"storageCap":10000,"coinsPerXp":0.6,"dailyCoinCap":150,"carbsPerXp":0.8,"dailyCarbCap":300,"starterPurse":300,"starterCarbs":200,"tierCost":[0,100,350,850],"tierBoostBp":[0,100,200,400],"sportCapBp":1600,"fuel":{"windowDays":7,"graceHours":24,"items":{"gel":{"boostBp":3000,"nextWorkout":true,"perWindow":2,"cost":120,"maxHeld":3},"gel-caffeine":{"boostBp":4000,"nextWorkout":true,"perWindow":1,"cost":220,"maxHeld":2},"gel-race":{"boostBp":5000,"nextWorkout":true,"perWindow":1,"cost":360,"maxHeld":1},"rice-cake":{"boostBp":1000,"hours":6,"perWindow":3,"cost":60,"maxHeld":4},"energy-bar":{"boostBp":1500,"hours":6,"perWindow":2,"cost":80,"maxHeld":3},"pasta":{"boostBp":1000,"hours":12,"perWindow":1,"cost":150,"maxHeld":2},"recovery-shake":{"boostBp":2000,"hours":8,"perWindow":1,"cost":200,"maxHeld":2}}},"gel":{"boostBp":3000,"nextWorkout":true,"perWindow":2,"cost":120,"maxHeld":3,"windowDays":7,"graceHours":24},"kitCost":250,"since":"2026-10-22"}'::jsonb;
$$;

update public.kit_shop set cost = case cost when 1500 then 1000 when 2500 then 1800 when 4000 then 3000 else cost end
  where cost in (1500, 2500, 4000);
