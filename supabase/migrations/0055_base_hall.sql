-- 0055_base_hall.sql: the base (the champion statue, js/core/jobs.js HALL) goes up to level 10, and its whole lawn can be saved.
--
-- Its level 6 cost 15,000 coins, more than the wallet holds (10,000), so nobody could pass level 5. The prices now
-- climb to 10,000 at level 10. Same functions as 0040; only builder_rules() changes.

create or replace function public.builder_rules()
returns jsonb language sql immutable set search_path = public as $$
  select '{"targets":{"locker":{"2":{"coins":1000,"hours":4},"3":{"coins":2500,"hours":12},"4":{"coins":4000,"hours":24},"5":{"coins":5000,"hours":36},"6":{"coins":6000,"hours":48},"7":{"coins":7000,"hours":72},"8":{"coins":8000,"hours":96},"9":{"coins":9000,"hours":120},"10":{"coins":10000,"hours":168}},"gel-stand":{"2":{"coins":400,"hours":2},"3":{"coins":900,"hours":6},"4":{"coins":1800,"hours":12},"5":{"coins":3500,"hours":24},"6":{"coins":6000,"hours":36}},"coffee-shop":{"2":{"coins":500,"hours":2},"3":{"coins":1000,"hours":6},"4":{"coins":2000,"hours":12},"5":{"coins":4000,"hours":24},"6":{"coins":7000,"hours":36}}},"builders":{"blue":0,"red":1500,"green":3000,"gold":6000},"hall":"locker","caps":{"1":2,"2":3,"3":4,"4":5,"5":6,"6":6,"7":6,"8":6,"9":6,"10":6}}'::jsonb;
$$;
grant execute on function public.builder_rules() to authenticated, anon;

-- Where items stand: the base is 48 tiles a side, but the checks from the 32-tile rooms (0032) still refused
-- anything past tile 31, so an item set down there went back on the next load.
alter table public.user_placements drop constraint if exists user_placements_u_check;
alter table public.user_placements drop constraint if exists user_placements_v_check;
alter table public.user_placements add constraint user_placements_u_check check (u between 0 and 47);
alter table public.user_placements add constraint user_placements_v_check check (v between 0 and 47);
