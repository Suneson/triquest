-- 0095: nine ranks (17 Dec): Bronze, Silver, Gold, Sapphire, Ruby, Emerald, Elite, Titan, Pro (js/core/club-rank.js).
-- MOSKE and Challenger are gone, Emerald is new, Pro is the top at 2500 trophies. The road's steps and the lobby's
-- rank unlocks follow (js/core/rank-road.js roadRules, js/core/backdrops.js lobbyRules); old road claims are kept by
-- step number.

create or replace function public.rank_road_rules()
returns jsonb language sql immutable set search_path = public as $$
  select '{"steps":[[56,"common"],[112,"common"],[167,"uncommon"],[237,"common"],[306,"common"],[375,"rare"],[459,"uncommon"],[542,"uncommon"],[625,"rare"],[723,"uncommon"],[820,"uncommon"],[917,"legendary"],[1028,"rare"],[1139,"rare"],[1250,"legendary"],[1375,"rare"],[1500,"rare"],[1625,"mythic"],[1764,"legendary"],[1903,"legendary"],[2042,"mythic"],[2195,"legendary"],[2348,"legendary"],[2500,"mythic"]],"starts":[0,167,375,625,917,1250,1625,2042,2500],"cards":{"banana":0,"gel":0,"fog":0,"flare":0,"poker":1,"buddy":1,"horn":2,"envelope":2,"mark":3,"recall":3,"relic":4,"espresso":1,"draft":2,"drone":2,"headwind":3}}'::jsonb;
$$;

create or replace function public.lobby_rules() returns jsonb language sql immutable set search_path = public as $$
  select '{"backdrop":{"club-hall":{"by":"free"},"track-dawn":{"by":"free"},"lockers":{"by":"coins","coins":600},"pool-blue":{"by":"coins","coins":800},"velodrome":{"by":"coins","coins":1000},"rain-city":{"by":"coins","coins":1200},"mountain-pass":{"by":"coins","coins":1500},"snow-village":{"by":"coins","coins":2000},"boss-lair":{"by":"boss"},"titan-arena":{"by":"rank","rank":7},"moske-hall":{"by":"rank","rank":8},"challenger-peak":{"by":"rank","rank":8}},"platform":{"rank-01":{"by":"free"},"rank-02":{"by":"rank","rank":1},"rank-03":{"by":"rank","rank":2},"rank-04":{"by":"rank","rank":3},"rank-05":{"by":"rank","rank":4},"rank-06":{"by":"rank","rank":5},"rank-07":{"by":"rank","rank":6},"rank-08":{"by":"rank","rank":7},"rank-09":{"by":"rank","rank":8}},"banner":{"rank-01":{"by":"free"},"rank-02":{"by":"rank","rank":1},"rank-03":{"by":"rank","rank":2},"rank-04":{"by":"rank","rank":3},"rank-05":{"by":"rank","rank":4},"rank-06":{"by":"rank","rank":5},"rank-07":{"by":"rank","rank":6},"rank-08":{"by":"rank","rank":7},"rank-09":{"by":"rank","rank":8},"sky":{"by":"coins","coins":400},"pine":{"by":"coins","coins":400},"coral":{"by":"coins","coins":400},"plum":{"by":"coins","coins":400}}}'::jsonb;
$$;
