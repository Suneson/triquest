-- 0088_club_builds.sql: a club's next level is built, not bought outright. The leader pays from the bank, the builders
-- start, and the room keeps its old level until the timer runs out (level 2 takes an hour, level 10 two days).
-- One build at a time. club_base() finishes a build that is due, and a cron job does it every 5 minutes so the
-- members hear about it even when nobody has the room open.

alter table public.clubs add column if not exists level_to int, add column if not exists level_until timestamptz;

/** Hours each level takes to build: [n] is from n - 1 to n (same shape as levelCost). */
create or replace function public.club_level_hours() returns jsonb language sql immutable as $$
  select '[0,0,1,2,4,8,12,16,24,36,48]'::jsonb
$$;
grant execute on function public.club_level_hours() to authenticated, anon;

create or replace function public.club_level_finish(p_club bigint) returns void language plpgsql security definer set search_path = public as $$
declare lv int; nm text;
begin
  update public.clubs set level = level_to, level_to = null, level_until = null
    where id = p_club and level_until is not null and level_until <= now() returning level, name into lv, nm;
  if lv is null then return; end if;
  insert into public.notifications (user_id, kind, title, data)
  select m.user_id, 'club_level', nm || ' is level ' || lv || ' now', jsonb_build_object('club_id', p_club, 'club', nm, 'level', lv)
  from public.club_members m where m.club_id = p_club and m.left_at is null;
end $$;
revoke all on function public.club_level_finish(bigint) from public, anon, authenticated;

create or replace function public.club_level_finish_due() returns void language plpgsql security definer set search_path = public as $$
declare c bigint;
begin
  for c in select id from public.clubs where level_until is not null and level_until <= now() loop
    perform public.club_level_finish(c);
  end loop;
end $$;
revoke all on function public.club_level_finish_due() from public, anon, authenticated;

create or replace function public.club_base() returns json language plpgsql volatile security definer set search_path = public as $$
declare cid bigint := public.my_club_id();
begin
  if cid is null then return null; end if;
  perform public.club_settle(cid);
  perform public.club_level_finish(cid);
  return (select json_build_object('club', c.id, 'level', c.level, 'coins', public.club_bank_coins(cid),
    'build', case when c.level_until is null then null else json_build_object('to', c.level_to, 'until', c.level_until) end,
    'items', (select coalesce(json_agg(i.item_id order by i.bought_at, i.item_id), '[]'::json) from public.club_items i where i.club_id = cid),
    'buffs', public.my_race_buffs(),
    'chess', (select count(*) from public.club_chess g where g.club_id = cid and g.ended_at is null and public.chess_turn(g) = auth.uid()))
    from public.clubs c where c.id = cid);
end $$;

create or replace function public.club_level_up() returns json language plpgsql security definer set search_path = public as $$
declare cid bigint := public.club_led(); lv int; busy timestamptz; hrs int;
begin
  perform public.club_settle(cid);
  perform public.club_level_finish(cid);
  select level + 1, level_until into lv, busy from public.clubs where id = cid for update;
  if busy is not null then raise exception 'club:building' using errcode = '22023'; end if;
  if lv > 10 then raise exception 'club:top' using errcode = '22023'; end if;
  perform public.club_pay(cid, 'level', lv::text, (public.club_base_rules() -> 'levelCost' ->> lv)::int);
  hrs := coalesce((public.club_level_hours() ->> lv)::int, 0);
  if hrs <= 0 then
    update public.clubs set level = lv where id = cid;
    insert into public.notifications (user_id, kind, title, data)
    select m.user_id, 'club_level', c.name || ' is level ' || lv || ' now', jsonb_build_object('club_id', cid, 'club', c.name, 'level', lv)
    from public.club_members m join public.clubs c on c.id = m.club_id where m.club_id = cid and m.left_at is null and m.user_id <> auth.uid();
  else
    update public.clubs set level_to = lv, level_until = now() + make_interval(hours => hrs) where id = cid;
  end if;
  return public.club_base();
end $$;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    execute $q$select cron.schedule('club-level-finish', '*/5 * * * *', 'select public.club_level_finish_due()')$q$;
  end if;
end $$;
