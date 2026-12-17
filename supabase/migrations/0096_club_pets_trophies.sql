-- 0096: club room phase 3 (17 Dec). The pet houses (cat lv1, dog lv4, tiger lv7, lion lv10) and the trophy shelf are
-- in the club shop (js/core/club-pets.js, club-base.js: the rules below are 0083's generated block again, run
-- node tools/club-base-sql.mjs). A pet's name is kept on its house in the room (club_room_put, leaders only).
-- club_shelf(): what the trophy shelf shows: the club's race wins and the bosses its members have beaten.

create or replace function public.club_base_rules()
returns jsonb language sql immutable set search_path = public as $$
  select '{"shareBp":2000,"levelCost":[0,0,500,1200,2500,4000,6000,9000,12000,16000,22000],"giveWeek":5000,"given":{"hall-statue":1,"mission-board-locker":1,"clan-chess-table":1,"start-blocks":1,"treadmill":1,"smart-bike":1,"gel-stand":3,"coffee-shop":5},"freeFloors":["gym-mat","hall-wood","polished-concrete","club-parquet","club-carpet"],"shop":{"pool":[1,300],"kettlebell-set":[1,300],"dumbbell-rack":[2,500],"punching-bag":[2,500],"rowing-machine":[3,800],"ice-bath":[1,300],"hot-tub":[2,500],"massage-gun":[2,500],"massage-table":[3,800],"boots":[3,800],"sauna":[4,1200],"float-pod":[5,1700],"contrast-plunge":[6,2300],"cryo":[8,3800],"hyperbaric":[9,4700],"hydro-treadmill":[7,3000],"antigrav-treadmill":[10,6000],"clan-bar-counter-long":[1,480],"clan-bar-counter-corner":[1,480],"clan-back-bar-shelves":[1,380],"clan-beer-tap":[1,110],"clan-espresso-machine-vintage":[1,110],"clan-decanters":[1,130],"clan-brass-till":[1,110],"clan-champagne-bucket":[1,110],"clan-cake-stand":[1,110],"clan-cocktail-station":[1,180],"clan-coffee-cart":[1,280],"clan-chesterfield-sofa":[1,460],"clan-chesterfield-armchair":[1,180],"clan-wingback-chair":[1,180],"clan-corner-sofa":[1,830],"clan-ottoman":[1,180],"clan-bar-stool":[1,110],"clan-leather-bench":[1,280],"clan-coffee-table":[1,230],"clan-side-table":[1,110],"clan-high-table":[1,180],"clan-card-table":[1,310],"clan-pool-table":[1,580],"clan-cue-rack":[1,180],"clan-darts-board":[1,280],"clan-arcade-cabinet":[1,180],"clan-pinball-machine":[1,180],"clan-table-football":[1,310],"clan-shuffleboard":[1,380],"clan-jukebox":[1,310],"clan-fireplace":[1,530],"clan-grandfather-clock":[1,230],"clan-globe-bar":[1,180],"clan-bookcase":[1,330],"clan-upright-piano":[1,380],"clan-gramophone":[1,130],"clan-phone-box":[1,310],"clan-floor-lamp":[1,110],"clan-trophy-cabinet":[1,380],"clan-penny-farthing":[1,230],"clan-potted-palm":[1,230],"clan-persian-rug":[1,680],"clan-tartan-rug":[1,580],"club-half-wall":[1,160],"club-half-wall-corner":[1,180],"club-arch-wall":[1,210],"club-doorway-wall":[1,210],"club-pillar":[1,110],"club-bookcase-divider":[1,160],"club-planter-divider":[1,180],"club-folding-screen":[1,180],"club-rope-posts":[1,130],"club-dais":[1,480],"drinks-fridge":[1,260],"cone-stack":[1,120],"shoe-rack":[1,180],"hydration-table":[1,160],"lockers-t1":[1,300],"hurdles":[1,200],"pool-bench":[1,220],"watch-dock":[1,320],"trophy-cabinet-t1":[1,400],"agility-ladder":[1,160],"towel-cart":[1,200],"bike-workstand":[1,260],"room-smoothie-bar":[1,600],"kickboards":[1,140],"pool-shower":[1,340],"run-pace-clock":[1,360],"shoe-wall":[1,280],"buoy-bin":[1,140],"lockers-t2":[1,520],"pool-start-block":[1,200],"water-fountain":[1,700],"fins-rack":[1,180],"room-pantry":[1,420],"diving-board":[1,480],"trophy-cabinet-t2":[1,900],"pool-pace-clock":[1,340],"podium":[1,800],"finish-arch":[1,1200],"club-trophy-shelf":[1,160],"club-pet-house-1":[1,600],"club-pet-house-2":[4,2500],"club-pet-house-3":[7,6000],"club-pet-house-4":[10,12000],"floor-locker-tiles":[1,1000],"floor-spa-mosaic":[1,1000],"floor-carpet-runner":[1,1000],"floor-club-terrazzo":[1,1000],"floor-stone-paving":[1,1000],"floor-pool-deck":[1,1000],"floor-slate":[1,1000],"floor-club-green-carpet":[1,1000],"floor-composite-deck":[1,1000],"floor-rubber-track":[1,1000],"floor-blue-track":[1,1000]}}'::jsonb;
$$;

/** The trophy shelf: a club's race wins (against clubs, against the bosses) and the bosses its members beat. */
create or replace function public.club_shelf(p_club bigint) returns json language sql stable security definer set search_path = public as $$
  with mine as (
    select r.week, r.club_b is null as boss, case when r.club_a = p_club then r.club_b else r.club_a end as other,
           r.result ->> 'winner' = case when r.club_a = p_club then 'a' else 'b' end as won, r.result ->> 'winner' = 'tie' as tie
    from public.bluff_races r where (r.club_a = p_club or r.club_b = p_club) and r.result is not null
  ), beat as (
    select p.boss, count(*)::int as n from public.boss_prizes p
    join public.club_members m on m.user_id = p.user_id and m.club_id = p_club and m.left_at is null
    where p.kind = 'statue' group by p.boss
  )
  select json_build_object(
    'wins', (select count(*) from mine where won and not boss), 'ties', (select count(*) from mine where tie and not boss),
    'races', (select count(*) from mine where not boss), 'bossWins', (select count(*) from mine where won and boss),
    'recent', coalesce((select json_agg(json_build_object('week', x.week, 'club', c.name, 'crest', c.crest) order by x.week desc)
                         from (select * from mine where won and not boss order by week desc limit 5) x left join public.clubs c on c.id = x.other), '[]'::json),
    'bosses', coalesce((select json_agg(json_build_object('boss', b.boss, 'n', b.n) order by b.n desc, b.boss) from beat b), '[]'::json));
$$;
revoke all on function public.club_shelf(bigint) from public, anon;
grant execute on function public.club_shelf(bigint) to authenticated;
