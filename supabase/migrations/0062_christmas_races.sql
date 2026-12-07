-- 0062: the Christmas races. Their pictures go by id (js/app/events-view.js).
insert into public.events (id, name, distance, day_from, day_to, coins, testers) values
  ('xmas-5k-2026', 'Christmas 5K', 5000, '2026-12-18', '2026-12-27', 300, false),
  ('xmas-10k-2026', 'Christmas 10K', 10000, '2026-12-18', '2027-01-03', 400, false)
on conflict (id) do nothing;
