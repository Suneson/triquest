-- 0051_siege_drops.sql: the board's drops economy (js/core/siege-cards.js, docs/SIEGE-DROPS.md).
--
--   Drops are the one currency: a workout gives one per 20 minutes of moving, at most 6 a workout, and they pile
--   up over the window. A hex costs 1, a tactic card 0-4, a special from the battle's shop 5-8, and Club Wars
--   wagers what you stake. Your hand is 3 cards and the next, cycling through your deck (played: to the back).
--   The Siege's boss has a guard on each arena ring hex: a guard blocks its hex till broken; a hit picks its
--   target and what a guard didn't need spills on to the boss; what the boss couldn't take is banked.
--   Club Wars pushes are sealed wagers answered within 8 hours (or the shove card). Everything that happens is
--   logged (siege_events) so the app can play back what happened since you last looked.
--
--   siege_state(mode, look, since)      as before, plus drops, hand, effects, guards, shop, wagers, events
--   siege_card(mode, card, user, c, r)  play a card from your hand (or buy a special: siege_buy)
--   siege_hit(mode, workout, bonus, target)   now with a target: 'boss' or a guard's 'c,r'
--   siege_wager(mode, rival, stake) / siege_answer(wager, stake)
--   siege_move(…)                       as before; a hex costs a drop, sprint and double time make it cheaper;
--                                       pushing is no longer a move (p_push is refused: use a wager or shove)

-- ---- the rules both sides share (siege-cards.js CARDS / SPECIALS) ----------------------------------------
create or replace function public.siege_cards() returns jsonb language sql immutable as $$ select '{
  "sprint": {"cost": 1, "modes": ["siege", "war"], "on": "none"},
  "shield": {"cost": 2, "modes": ["siege", "war"], "on": "mate"},
  "rally": {"cost": 3, "modes": ["siege", "war"], "on": "none"},
  "baton": {"cost": 2, "modes": ["siege", "war"], "on": "mate"},
  "aid-drop": {"cost": 2, "modes": ["siege", "war"], "on": "hex"},
  "weak-spot": {"cost": 2, "modes": ["siege"], "on": "none"},
  "draft-line": {"cost": 2, "modes": ["siege"], "on": "none"},
  "second-wind": {"cost": 0, "modes": ["siege", "war"], "on": "none"},
  "ring-entry": {"cost": 4, "modes": ["siege"], "on": "hex"},
  "fort-wall": {"cost": 3, "modes": ["war"], "on": "none"},
  "scout": {"cost": 1, "modes": ["war"], "on": "none"},
  "shove": {"cost": 2, "modes": ["war"], "on": "foe"},
  "flag-grab": {"cost": 3, "modes": ["war"], "on": "hex"}
}'::jsonb $$;
create or replace function public.siege_specials() returns jsonb language sql immutable as $$ select '{
  "overdrive": {"cost": 6, "modes": ["siege", "war"], "on": "none"},
  "guard-breaker": {"cost": 7, "modes": ["siege"], "on": "none"},
  "storm-call": {"cost": 8, "modes": ["siege"], "on": "none"},
  "siege-tower": {"cost": 8, "modes": ["war"], "on": "none"},
  "double-time": {"cost": 5, "modes": ["siege", "war"], "on": "none"}
}'::jsonb $$;

-- ---- what's kept --------------------------------------------------------------------------------------------
alter table public.siege_pieces add column if not exists gift int not null default 0;   -- drops given (baton, second wind)
alter table public.siege_pieces add column if not exists queue text[];                  -- the deck, hand first
alter table public.siege_pieces add column if not exists fx jsonb not null default '{}'::jsonb;   -- what's waiting to happen
alter table public.siege_boards add column if not exists guards jsonb;                  -- {"c,r": hp} (the Siege)
alter table public.siege_boards add column if not exists aids jsonb not null default '[]'::jsonb;  -- [{"k": "c,r", "day": "…"}]
alter table public.siege_boards add column if not exists storm_day date;                -- tonight's strikes miss everyone
alter table public.siege_boards add column if not exists wall_hits int not null default 0;   -- Club Wars: our fort's wall
alter table public.siege_boards add column if not exists shop text[];                   -- the battle's two specials

create table if not exists public.siege_wagers (
  id          bigint generated always as identity primary key,
  board_id    bigint not null references public.siege_boards (id) on delete cascade,   -- the challenger's
  foe_board   bigint not null references public.siege_boards (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  rival       uuid not null references auth.users (id) on delete cascade,
  stake       int not null check (stake >= 1),
  answer      int check (answer >= 0),
  made_at     timestamptz not null,
  settled_at  timestamptz,
  result      text
);
create index if not exists siege_wagers_open on public.siege_wagers (foe_board) where settled_at is null;

create table if not exists public.siege_events (
  id        bigint generated always as identity primary key,
  board_id  bigint not null references public.siege_boards (id) on delete cascade,
  user_id   uuid references auth.users (id) on delete cascade,
  at        timestamptz not null,
  kind      text not null,
  data      jsonb not null default '{}'::jsonb
);
create index if not exists siege_events_board on public.siege_events (board_id, id);
alter table public.siege_wagers enable row level security;
alter table public.siege_events enable row level security;

-- ---- small rules ----------------------------------------------------------------------------------------------

-- Drops earned in a window: one per 20 minutes, at most 6 a workout (dropsEarned). The old name, so the
-- functions from 0046 that ask for "moves earned" get drops.
create or replace function public.siege_moves_earned(p_user uuid, p_from timestamptz, p_to timestamptz)
returns int language sql stable security definer set search_path = public as $$
  select coalesce(sum(least(6, floor(w.min / 20.0))), 0)::int from public.siege_counted(p_user, p_from, p_to) w;
$$;

create or replace function public.siege_log(p_board bigint, p_user uuid, p_kind text, p_data jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.siege_events (board_id, user_id, at, kind, data) values (p_board, p_user, public.siege_now(), p_kind, coalesce(p_data, '{}'::jsonb));
$$;

-- Drops left: earned in the window, plus what you were given, less what you've spent.
create or replace function public.siege_drops(p_board public.siege_boards, p_piece public.siege_pieces)
returns int language sql stable security definer set search_path = public as $$
  select public.siege_moves_earned(p_piece.user_id, p_board.window_start::timestamp at time zone 'utc',
    (p_board.window_start + public.siege_window_days(p_board.mode))::timestamp at time zone 'utc') + p_piece.gift - p_piece.used;
$$;

-- Your deck for this board, shuffled (the same each time): every card played in its mode.
create or replace function public.siege_deck(p_mode text, p_board bigint, p_user uuid)
returns text[] language sql stable as $$
  select array_agg(k order by md5(p_board || ':' || p_user || ':' || k))
  from jsonb_each(public.siege_cards()) e(k, v) where v -> 'modes' ? p_mode;
$$;

-- The board's guards (the Siege: one on each arena ring hex) and its two specials, set the first time.
create or replace function public.siege_setup(p_board bigint)
returns void language plpgsql security definer set search_path = public as $$
declare b public.siege_boards;
begin
  select * into b from public.siege_boards where id = p_board for update;
  if b.mode = 'siege' and b.guards is null then
    update public.siege_boards set guards = (
      select coalesce(jsonb_object_agg(e.key, greatest(4, round(b.max_hp * 0.06))), '{}'::jsonb)
      from public.siege_layouts l, jsonb_each_text(l.cells) e
      where l.mode = 'siege' and l.seed = b.seed and e.value = 'arena' and e.key <> '2,0') where id = b.id;
  end if;
  if b.shop is null then
    update public.siege_boards set shop = (
      select array_agg(k) from (select k from jsonb_each(public.siege_specials()) e(k, v) where v -> 'modes' ? b.mode
        order by md5('shop:' || b.mode || ':' || b.seed || ':' || k) limit 2) s) where id = b.id;
  end if;
end;
$$;

-- Push a piece on p_board back one hex toward its own side (as its own club sees it: rows down = +1). Returns
-- whether it went (not off the board, onto a fort or onto anyone).
create or replace function public.siege_push_back(p_board bigint, p_user uuid, p_foe_board bigint)
returns boolean language plpgsql security definer set search_path = public as $$
declare p public.siege_pieces; b public.siege_boards; cells jsonb; nr int;
begin
  select * into p from public.siege_pieces where board_id = p_board and user_id = p_user for update;
  select * into b from public.siege_boards where id = p_board;
  select l.cells into cells from public.siege_layouts l where l.mode = b.mode and l.seed = b.seed;
  nr := p.r + 1;
  if nr > 6 or cells ->> (p.c || ',' || nr) = 'fort'
     or exists (select 1 from public.siege_pieces x where x.board_id = p_board and x.c = p.c and x.r = nr)
     or exists (select 1 from public.siege_pieces x where x.board_id = p_foe_board and x.c = p.c and 6 - x.r = nr) then
    return false;
  end if;
  update public.siege_pieces set r = nr where board_id = p_board and user_id = p_user;
  return true;
end;
$$;

-- Settle the wagers on these boards that were answered or ran out of time.
create or replace function public.siege_settle(p_boards bigint[])
returns void language plpgsql security definer set search_path = public as $$
declare w public.siege_wagers; res text; went boolean; rp public.siege_pieces; me public.siege_pieces;
begin
  for w in select * from public.siege_wagers where settled_at is null and board_id = any(p_boards)
      and (answer is not null or made_at + interval '8 hours' <= public.siege_now()) order by id for update loop
    res := case when w.answer is null or w.stake > w.answer then 'through' else 'held' end;
    went := false;
    if res = 'through' then
      select * into rp from public.siege_pieces where board_id = w.foe_board and user_id = w.rival;
      select * into me from public.siege_pieces where board_id = w.board_id and user_id = w.user_id;
      if coalesce((rp.fx ->> 'shield_until')::timestamptz, '-infinity') > public.siege_now() then res := 'held';
      else
        went := public.siege_push_back(w.foe_board, w.rival, w.board_id);
        if went and public.siege_dist(me.c, me.r, rp.c, 6 - rp.r) = 1 then
          update public.siege_pieces set c = rp.c, r = 6 - rp.r where board_id = w.board_id and user_id = w.user_id;
        end if;
      end if;
    end if;
    -- no answer: the challenger pays 1, the rest of the stake comes back
    if w.answer is null then update public.siege_pieces set used = used - (w.stake - 1) where board_id = w.board_id and user_id = w.user_id; end if;
    update public.siege_wagers set settled_at = public.siege_now(), result = res where id = w.id;
    perform public.siege_log(w.board_id, w.user_id, 'settle', jsonb_build_object('wager', w.id, 'rival', w.rival, 'stake', w.stake, 'answer', w.answer, 'result', res, 'pushed', went));
    perform public.siege_log(w.foe_board, w.user_id, 'settle', jsonb_build_object('wager', w.id, 'rival', w.rival, 'stake', w.stake, 'answer', w.answer, 'result', res, 'pushed', went, 'foe', true));
  end loop;
end;
$$;

-- The night's strikes, as 0046, except that a shielded piece (shield card) or a storm call keeps them off.
create or replace function public.siege_roll_day(p_board bigint)
returns void language plpgsql security definer set search_path = public as $$
declare
  b public.siege_boards; today date := (public.siege_now() at time zone 'utc')::date;
begin
  select * into b from public.siege_boards where id = p_board for update;
  if b.mode <> 'siege' or b.strikes_day is not distinct from today then return; end if;
  if b.strikes_day is not null and b.storm_day is distinct from b.strikes_day then
    update public.siege_pieces p set bonked_day = today
      where p.board_id = b.id and (p.c || ',' || p.r) in (select jsonb_array_elements_text(b.strikes))
        and (p.fx ->> 'shield_day') is distinct from b.strikes_day::text;
  end if;
  update public.siege_boards set strikes_day = today, strikes = (
    select coalesce(jsonb_agg(k), '[]'::jsonb) from (
      select e.key as k from public.siege_layouts l, jsonb_each_text(l.cells) e
      where l.mode = 'siege' and l.seed = b.seed and e.value not in ('camp', 'arena', 'fort')
      order by md5(b.id || ':' || today || ':' || e.key) limit 5) s)
  where id = b.id;
end;
$$;

-- The events since p_since on your board (and, in Club Wars, the other club's hits and wagers on you).
create or replace function public.siege_events_json(p_board bigint, p_foe bigint, p_since bigint)
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', e.id, 'at', e.at, 'kind', e.kind, 'user_id', e.user_id,
      'name', coalesce(pr.display_name, 'Athlete'), 'foe', e.board_id <> p_board, 'data',
      -- a wager's stake stays sealed till it's settled
      case when e.kind = 'wager' then e.data - 'stake' else e.data end) order by e.id), '[]'::json)
  from (select * from public.siege_events x
        where (x.board_id = p_board or (x.board_id = p_foe and x.kind in ('hit', 'wager', 'card') and coalesce(x.data ->> 'foe', '') <> 'true'))
          and x.id > coalesce(p_since, 0) order by x.id desc limit 80) e
  left join public.profiles pr on pr.id = e.user_id;
$$;

-- ---- what the app calls -----------------------------------------------------------------------------------

drop function if exists public.siege_state(text, jsonb);
create or replace function public.siege_state(p_mode text, p_look jsonb default null, p_since bigint default null)
returns json language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  b public.siege_boards;
  foe public.siege_boards;
  me public.siege_pieces;
  st timestamptz; en timestamptz;
  foes json := '[]'::json; scout boolean;
begin
  if uid is null then raise exception 'siege:auth' using errcode = '42501'; end if;
  if public.my_club_id() is null then return json_build_object('club', false); end if;
  b := public.siege_board_for(p_mode);
  if b.id is null then
    return json_build_object('club', true, 'live', false, 'start', public.siege_window_start(p_mode),
      'open', public.siege_now() >= public.siege_window_start(p_mode)::timestamp at time zone 'utc'
        and public.siege_now() < (public.siege_window_start(p_mode) + public.siege_window_days(p_mode))::timestamp at time zone 'utc',
      'canStart', public.siege_can_start(uid));
  end if;
  if p_mode = 'war' then perform public.siege_pair(b.id); else perform public.siege_roll_day(b.id); end if;
  perform public.siege_setup(b.id);
  perform public.siege_place(b.id, uid);
  if p_look is not null and jsonb_typeof(p_look) = 'object' and length(p_look::text) < 400 then
    update public.siege_pieces set look = p_look where board_id = b.id and user_id = uid;
  end if;
  update public.siege_pieces set queue = public.siege_deck(p_mode, b.id, uid) where board_id = b.id and user_id = uid and queue is null;
  select * into b from public.siege_boards where id = b.id;
  if b.foe_board is not null then perform public.siege_settle(array[b.id, b.foe_board]); end if;
  select * into me from public.siege_pieces where board_id = b.id and user_id = uid;
  st := b.window_start::timestamp at time zone 'utc';
  en := (b.window_start + public.siege_window_days(p_mode))::timestamp at time zone 'utc';
  if b.foe_board is not null then
    select * into foe from public.siege_boards where id = b.foe_board;
    -- the other club's pieces your pieces can see: your half, within 2 of one of yours (3 while scouting)
    select coalesce(json_agg(x), '[]'::json) into foes from json_array_elements(public.siege_pieces_json(foe.id, true, null)) x
      where (x ->> 'r')::int >= 4 or exists (select 1 from public.siege_pieces p where p.board_id = b.id
        and public.siege_dist(p.c, p.r, (x ->> 'c')::int, (x ->> 'r')::int)
          <= case when coalesce((p.fx ->> 'scout_until')::timestamptz, '-infinity') > public.siege_now() then 3 else 2 end);
  end if;
  return json_build_object(
    'club', true, 'live', true,
    'board', json_build_object('id', b.id, 'mode', b.mode, 'seed', b.seed, 'boss', b.boss_id, 'hp', b.hp, 'max', b.max_hp,
      'shieldUp', b.shield_up, 'shieldLeft', b.shield_left, 'shieldBroken', b.shield_broken, 'won', b.won_at is not null,
      'lost', b.lost_at is not null, 'strikes', b.strikes, 'start', st, 'end', en,
      'guards', coalesce(b.guards, '{}'::jsonb), 'aids', b.aids, 'storm', b.storm_day = (public.siege_now() at time zone 'utc')::date,
      'wall', b.wall_hits, 'shop', b.shop),
    'me', json_build_object('c', me.c, 'r', me.r, 'used', me.used, 'earned', public.siege_moves_earned(uid, st, en), 'gift', me.gift,
      'drops', public.siege_drops(b, me), 'queue', me.queue, 'fx', me.fx,
      'bonked', me.bonked_day = (public.siege_now() at time zone 'utc')::date, 'sports', public.siege_access(uid)),
    'unused', (select coalesce(json_agg(json_build_object('id', w.id, 'at', w.at, 'sport', w.sport, 'km', w.km, 'wkm', w.wkm) order by w.at desc), '[]'::json)
      from public.siege_counted(uid, st, en) w where not exists (select 1 from public.siege_hits h where h.board_id = b.id and h.workout_id = w.id)),
    'pieces', public.siege_pieces_json(b.id, false, uid),
    'dealt', (select coalesce(json_object_agg(sport, n), '{}'::json) from (select sport, sum(taken) as n from public.siege_hits where board_id = b.id group by sport) d),
    'top', (select coalesce(json_agg(json_build_object('user_id', h.user_id, 'name', coalesce(pr.display_name, 'Athlete'), 'taken', h.n) order by h.n desc), '[]'::json)
      from (select user_id, sum(taken) as n from public.siege_hits where board_id = b.id group by user_id order by 2 desc limit 3) h
      left join public.profiles pr on pr.id = h.user_id),
    'wagers', (select coalesce(json_agg(json_build_object('id', w.id, 'mine', w.user_id = uid, 'user_id', w.user_id, 'rival', w.rival,
        'stake', case when w.user_id = uid then w.stake end, 'due', w.made_at + interval '8 hours') order by w.id), '[]'::json)
      from public.siege_wagers w where w.settled_at is null and (w.user_id = uid or w.rival = uid)),
    'events', public.siege_events_json(b.id, b.foe_board, p_since),
    'foe', case when foe.id is null then null else json_build_object('club', (select name from public.clubs where id = foe.club_id),
      'hp', foe.hp, 'max', foe.max_hp, 'wall', foe.wall_hits, 'pieces', foes) end);
end;
$$;

create or replace function public.siege_move(p_mode text, p_c int, p_r int, p_push uuid default null)
returns json language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  b public.siege_boards; me public.siege_pieces; cells jsonb;
  points int; cost int; pay int; blocked text[]; free int; sprint boolean;
begin
  if uid is null then raise exception 'siege:auth' using errcode = '42501'; end if;
  if p_push is not null then raise exception 'siege:wager' using errcode = '22023'; end if;
  b := public.siege_board_for(p_mode);
  if b.id is null then raise exception 'siege:closed' using errcode = '22023'; end if;
  select * into me from public.siege_pieces where board_id = b.id and user_id = uid for update;
  if not found then raise exception 'siege:no_piece' using errcode = '22023'; end if;
  select l.cells into cells from public.siege_layouts l where l.mode = b.mode and l.seed = b.seed;
  free := coalesce((me.fx ->> 'free')::int, 0);
  sprint := coalesce((me.fx ->> 'sprint')::boolean, false);
  points := public.siege_drops(b, me) + free + case when sprint then 1 else 0 end;
  if points < 1 then raise exception 'siege:no_moves' using errcode = '22023'; end if;
  select array_agg(p.c || ',' || p.r) into blocked from public.siege_pieces p where p.board_id = b.id and p.user_id <> uid;
  -- the boss's guards stand on their ring hexes till they're broken
  blocked := coalesce(blocked, '{}') || coalesce((select array_agg(k) from jsonb_each_text(coalesce(b.guards, '{}'::jsonb)) g(k, v) where v::numeric > 0), '{}');
  if b.mode = 'war' then
    blocked := blocked || '2,2'::text
      || coalesce((select array_agg(p.c || ',' || (6 - p.r)) from public.siege_pieces p where p.board_id = b.foe_board), '{}');
  end if;
  select x.cost into cost from public.siege_reach(cells, b.mode, me.c, me.r, points, public.siege_access(uid), blocked) x
    where x.k = p_c || ',' || p_r;
  if cost is null then raise exception 'siege:unreachable' using errcode = '22023'; end if;
  -- double time's free hexes first, then sprint takes one off, the rest in drops
  pay := greatest(0, cost - free);
  if sprint and pay > 0 then pay := pay - 1; end if;
  update public.siege_pieces set c = p_c, r = p_r, used = used + pay,
    fx = (fx - 'sprint') || jsonb_build_object('free', greatest(0, free - cost))
    where board_id = b.id and user_id = uid;
  perform public.siege_log(b.id, uid, 'move', jsonb_build_object('from', array[me.c, me.r], 'to', array[p_c, p_r], 'cost', pay));
  return json_build_object('c', p_c, 'r', p_r, 'cost', pay, 'used', me.used + pay);
end;
$$;

-- Play a card from your hand (p_card), on a teammate or rival (p_user) or a hex (p_c, p_r) as it needs.
create or replace function public.siege_card(p_mode text, p_card text, p_user uuid default null, p_c int default null, p_r int default null)
returns json language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  b public.siege_boards; me public.siege_pieces; t public.siege_pieces; cells jsonb;
  def jsonb := public.siege_cards() -> p_card; cost int; hand text[]; i int; q text[];
  today date := (public.siege_now() at time zone 'utc')::date; k text := p_c || ',' || p_r; ter text; went boolean;
  out jsonb := '{}'::jsonb;
begin
  if uid is null then raise exception 'siege:auth' using errcode = '42501'; end if;
  b := public.siege_board_for(p_mode);
  if b.id is null then raise exception 'siege:closed' using errcode = '22023'; end if;
  select * into me from public.siege_pieces where board_id = b.id and user_id = uid for update;
  if not found then raise exception 'siege:no_piece' using errcode = '22023'; end if;
  if def is null or not (def -> 'modes' ? p_mode) then raise exception 'siege:no_card' using errcode = '22023'; end if;
  hand := me.queue[1:3];
  i := array_position(hand, p_card);
  if i is null then raise exception 'siege:not_in_hand' using errcode = '22023'; end if;
  cost := (def ->> 'cost')::int;
  if public.siege_drops(b, me) < cost then raise exception 'siege:no_drops' using errcode = '22023'; end if;
  select l.cells into cells from public.siege_layouts l where l.mode = b.mode and l.seed = b.seed;
  if def ->> 'on' = 'mate' then
    select * into t from public.siege_pieces where board_id = b.id and user_id = coalesce(p_user, uid) for update;
    if not found or (p_card = 'baton' and t.user_id = uid) then raise exception 'siege:no_target' using errcode = '22023'; end if;
  end if;

  if p_card = 'sprint' then
    update public.siege_pieces set fx = fx || '{"sprint": true}' where board_id = b.id and user_id = uid;
  elsif p_card = 'shield' then
    update public.siege_pieces set fx = fx || case when p_mode = 'siege' then jsonb_build_object('shield_day', today)
      else jsonb_build_object('shield_until', public.siege_now() + interval '24 hours') end where board_id = b.id and user_id = t.user_id;
    out := jsonb_build_object('user', t.user_id);
  elsif p_card = 'rally' then
    update public.siege_pieces p set fx = fx || '{"rally": true}' where p.board_id = b.id and p.user_id <> uid and public.siege_dist(p.c, p.r, me.c, me.r) <= 2;
  elsif p_card = 'baton' then
    update public.siege_pieces set gift = gift + 2 where board_id = b.id and user_id = t.user_id;
    out := jsonb_build_object('user', t.user_id);
  elsif p_card = 'aid-drop' then
    ter := cells ->> k;
    if ter is null or ter in ('arena', 'camp', 'fort', 'aid') or exists (select 1 from public.siege_pieces x where x.board_id = b.id and x.c = p_c and x.r = p_r)
       or exists (select 1 from jsonb_array_elements(b.aids) a where a ->> 'k' = k and a ->> 'day' = today::text) then
      raise exception 'siege:no_target' using errcode = '22023';
    end if;
    update public.siege_boards set aids = (select coalesce(jsonb_agg(a), '[]'::jsonb) from jsonb_array_elements(aids) a where a ->> 'day' = today::text)
      || jsonb_build_array(jsonb_build_object('k', k, 'day', today)) where id = b.id;
    out := jsonb_build_object('k', k);
  elsif p_card = 'weak-spot' then
    update public.siege_pieces set fx = fx || '{"weak": true}' where board_id = b.id and user_id = uid;
  elsif p_card = 'draft-line' then
    update public.siege_pieces set fx = fx || jsonb_build_object('draft_day', today) where board_id = b.id and user_id = uid;
  elsif p_card = 'second-wind' then
    if me.fx ->> 'wind_day' = today::text then raise exception 'siege:once_a_day' using errcode = '22023'; end if;
    update public.siege_pieces set gift = gift + 2, fx = fx || jsonb_build_object('wind_day', today) where board_id = b.id and user_id = uid;
  elsif p_card = 'ring-entry' then
    if cells ->> k <> 'arena' or k = '2,0' or public.siege_dist(me.c, me.r, p_c, p_r) > 2
       or coalesce((b.guards ->> k)::numeric, 0) > 0
       or exists (select 1 from public.siege_pieces x where x.board_id = b.id and x.c = p_c and x.r = p_r) then
      raise exception 'siege:no_target' using errcode = '22023';
    end if;
    update public.siege_pieces set c = p_c, r = p_r where board_id = b.id and user_id = uid;
    out := jsonb_build_object('from', array[me.c, me.r], 'to', array[p_c, p_r]);
  elsif p_card = 'fort-wall' then
    update public.siege_boards set wall_hits = 3 where id = b.id;
  elsif p_card = 'scout' then
    update public.siege_pieces set fx = fx || jsonb_build_object('scout_until', (today + 1)::timestamp at time zone 'utc') where board_id = b.id and user_id = uid;
  elsif p_card = 'shove' then
    select * into t from public.siege_pieces where board_id = b.foe_board and user_id = p_user for update;
    if not found or public.siege_dist(me.c, me.r, t.c, 6 - t.r) <> 1 then raise exception 'siege:not_next' using errcode = '22023'; end if;
    if coalesce((t.fx ->> 'shield_until')::timestamptz, '-infinity') > public.siege_now() then raise exception 'siege:shielded' using errcode = '22023'; end if;
    went := public.siege_push_back(b.foe_board, t.user_id, b.id);
    if not went then raise exception 'siege:push_blocked' using errcode = '22023'; end if;
    update public.siege_pieces set c = t.c, r = 6 - t.r where board_id = b.id and user_id = uid;
    out := jsonb_build_object('user', t.user_id, 'from', array[me.c, me.r], 'to', array[t.c, 6 - t.r], 'back', array[t.c, 6 - t.r - 1]);
  elsif p_card = 'flag-grab' then
    if cells ->> k <> 'flag' or public.siege_dist(me.c, me.r, p_c, p_r) <> 1
       or exists (select 1 from public.siege_pieces x where x.board_id = b.id and x.c = p_c and x.r = p_r) then
      raise exception 'siege:no_target' using errcode = '22023';
    end if;
    select * into t from public.siege_pieces where board_id = b.foe_board and c = p_c and 6 - r = p_r for update;
    if found then
      if coalesce((t.fx ->> 'shield_until')::timestamptz, '-infinity') > public.siege_now() then raise exception 'siege:shielded' using errcode = '22023'; end if;
      if not public.siege_push_back(b.foe_board, t.user_id, b.id) then raise exception 'siege:push_blocked' using errcode = '22023'; end if;
      out := jsonb_build_object('user', t.user_id, 'back', array[p_c, p_r - 1]);
    end if;
    update public.siege_pieces set c = p_c, r = p_r where board_id = b.id and user_id = uid;
    out := out || jsonb_build_object('from', array[me.c, me.r], 'to', array[p_c, p_r]);
  end if;

  -- paid; the card goes to the back of the deck, the next takes its slot
  q := me.queue;
  q := q[1:i - 1] || q[4:4] || q[i + 1:3] || q[5:] || p_card;
  update public.siege_pieces set used = used + cost, queue = q where board_id = b.id and user_id = uid;
  perform public.siege_log(b.id, uid, 'card', jsonb_build_object('card', p_card, 'cost', cost) || out);
  return json_build_object('card', p_card, 'cost', cost, 'queue', q, 'out', out);
end;
$$;

-- Buy one of the battle's specials: dear, played at once.
create or replace function public.siege_buy(p_mode text, p_special text)
returns json language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  b public.siege_boards; me public.siege_pieces; def jsonb := public.siege_specials() -> p_special; cost int; g text; out jsonb := '{}'::jsonb;
begin
  if uid is null then raise exception 'siege:auth' using errcode = '42501'; end if;
  b := public.siege_board_for(p_mode);
  if b.id is null then raise exception 'siege:closed' using errcode = '22023'; end if;
  perform public.siege_setup(b.id);
  select * into b from public.siege_boards where id = b.id for update;
  select * into me from public.siege_pieces where board_id = b.id and user_id = uid for update;
  if not found then raise exception 'siege:no_piece' using errcode = '22023'; end if;
  if def is null or not (p_special = any(b.shop)) then raise exception 'siege:no_card' using errcode = '22023'; end if;
  cost := (def ->> 'cost')::int;
  if public.siege_drops(b, me) < cost then raise exception 'siege:no_drops' using errcode = '22023'; end if;
  if p_special = 'overdrive' then update public.siege_pieces set fx = fx || '{"overdrive": true}' where board_id = b.id and user_id = uid;
  elsif p_special = 'siege-tower' then update public.siege_pieces set fx = fx || '{"tower": true}' where board_id = b.id and user_id = uid;
  elsif p_special = 'double-time' then update public.siege_pieces set fx = fx || jsonb_build_object('free', coalesce((fx ->> 'free')::int, 0) + 3) where board_id = b.id and user_id = uid;
  elsif p_special = 'storm-call' then update public.siege_boards set storm_day = (public.siege_now() at time zone 'utc')::date where id = b.id;
  elsif p_special = 'guard-breaker' then
    select k into g from jsonb_each_text(coalesce(b.guards, '{}'::jsonb)) x(k, v) where v::numeric > 0 order by v::numeric, k limit 1;
    if g is null then raise exception 'siege:no_target' using errcode = '22023'; end if;
    update public.siege_boards set guards = guards || jsonb_build_object(g, 0) where id = b.id;
    out := jsonb_build_object('broke', g);
  end if;
  update public.siege_pieces set used = used + cost where board_id = b.id and user_id = uid;
  perform public.siege_log(b.id, uid, 'buy', jsonb_build_object('card', p_special, 'cost', cost) || out);
  return json_build_object('card', p_special, 'cost', cost, 'out', out);
end;
$$;

drop function if exists public.siege_hit(text, text, numeric);
create or replace function public.siege_hit(p_mode text, p_workout text, p_bonus numeric, p_target text default 'boss')
returns json language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  b public.siege_boards; foe public.siege_boards; me public.siege_pieces; cells jsonb;
  st timestamptz; en timestamptz;
  w record; bonus numeric; mult numeric; dmg numeric; taken numeric := 0; ter text;
  weak boolean := false; on_ring boolean; floor_hp numeric; nhp numeric; was numeric;
  sh_up boolean; sh_left numeric; sh_broken boolean; def numeric; won boolean := false;
  boss public.siege_bosses; ghp numeric; on_guard numeric := 0; broke text; to_boss numeric; bank numeric; banked numeric := 0;
  target text := coalesce(nullif(p_target, ''), 'boss');
begin
  if uid is null then raise exception 'siege:auth' using errcode = '42501'; end if;
  b := public.siege_board_for(p_mode);
  if b.id is null then raise exception 'siege:closed' using errcode = '22023'; end if;
  perform public.siege_setup(b.id);
  select * into b from public.siege_boards where id = b.id for update;
  select * into me from public.siege_pieces where board_id = b.id and user_id = uid for update;
  if not found then raise exception 'siege:no_piece' using errcode = '22023'; end if;
  st := b.window_start::timestamp at time zone 'utc';
  en := (b.window_start + public.siege_window_days(p_mode))::timestamp at time zone 'utc';
  select * into w from public.siege_counted(uid, st, en) x where x.id = p_workout;
  if not found then raise exception 'siege:no_workout' using errcode = '22023'; end if;
  if exists (select 1 from public.siege_hits h where h.board_id = b.id and h.workout_id = p_workout) then
    raise exception 'siege:used' using errcode = '22023';
  end if;
  select l.cells into cells from public.siege_layouts l where l.mode = b.mode and l.seed = b.seed;
  ter := cells ->> (me.c || ',' || me.r);
  bonus := least(0.6, greatest(0, coalesce(p_bonus, 0)));
  mult := 1 + bonus;
  if ter = 'aid' then mult := mult * 0.5; end if;
  if me.bonked_day = (public.siege_now() at time zone 'utc')::date then mult := mult * 0.5; end if;
  if coalesce((me.fx ->> 'rally')::boolean, false) then mult := mult * 1.1; end if;
  if coalesce((me.fx ->> 'overdrive')::boolean, false) then mult := mult * 1.5; end if;
  bank := coalesce((me.fx ->> 'bank')::numeric, 0);

  if b.mode = 'siege' then
    if b.won_at is not null then raise exception 'siege:down' using errcode = '22023'; end if;
    select * into boss from public.siege_bosses where id = b.boss_id;
    weak := (case boss.sport when 'running' then 'run' when 'cycling' then 'bike' when 'swimming' then 'swim' end) = w.sport
      or coalesce((me.fx ->> 'weak')::boolean, false);
    if b.shield_up and not weak then mult := mult * 0.5; end if;
    dmg := round(w.wkm * mult + bank, 1);
    to_boss := dmg;
    if target <> 'boss' then
      ghp := (b.guards ->> target)::numeric;
      if ghp is null or ghp <= 0 then raise exception 'siege:no_target' using errcode = '22023'; end if;
      on_guard := least(ghp, dmg);
      to_boss := round(dmg - on_guard, 1);
      if ghp - on_guard <= 0 then broke := target; end if;
      update public.siege_boards set guards = guards || jsonb_build_object(target, round(ghp - on_guard, 1)) where id = b.id;
    end if;
    on_ring := ter = 'arena' and not (me.c = 2 and me.r = 0);
    floor_hp := case when on_ring then 0 else b.max_hp * 0.1 end;
    taken := greatest(0, least(to_boss, b.hp - floor_hp));
    banked := round(to_boss - taken, 1);   -- what the boss couldn't take waits for your next hit
    if b.hp <= 0 then banked := 0; end if;
    was := b.hp; nhp := round(b.hp - taken, 1);
    sh_up := b.shield_up; sh_left := b.shield_left; sh_broken := b.shield_broken;
    if taken > 0 and sh_up and weak then sh_left := greatest(0, sh_left - w.wkm); if sh_left = 0 then sh_up := false; sh_broken := true; end if; end if;
    if not sh_broken and not sh_up and was > b.max_hp * 0.5 and nhp <= b.max_hp * 0.5 then sh_up := true; sh_left := 30; end if;
    won := nhp <= 0;
    update public.siege_boards set hp = nhp, shield_up = sh_up, shield_left = sh_left, shield_broken = sh_broken,
      won_at = case when won then public.siege_now() end where id = b.id;
  else
    if b.foe_board is null then raise exception 'siege:no_foe' using errcode = '22023'; end if;
    select * into foe from public.siege_boards where id = b.foe_board for update;
    if foe.hp <= 0 or b.hp <= 0 then raise exception 'siege:down' using errcode = '22023'; end if;
    def := least(0.3, 0.05 * (select count(*) from public.siege_pieces p where p.board_id = foe.id and p.r >= 5));
    if coalesce((me.fx ->> 'tower')::boolean, false) then def := 0;
    elsif foe.wall_hits > 0 then def := 1 - (1 - def) * 0.8; update public.siege_boards set wall_hits = wall_hits - 1 where id = foe.id; end if;
    dmg := round(w.wkm * mult * (1 - def) + bank, 1);
    taken := least(dmg, foe.hp);
    nhp := round(foe.hp - taken, 1);
    won := nhp <= 0;
    update public.siege_boards set hp = nhp, lost_at = case when won then public.siege_now() end where id = foe.id;
    if won then update public.siege_boards set won_at = public.siege_now() where id = b.id; end if;
  end if;

  update public.siege_pieces set fx = (fx - 'weak' - 'rally' - 'overdrive' - 'tower') || jsonb_build_object('bank', banked)
    where board_id = b.id and user_id = uid;
  insert into public.siege_hits (board_id, user_id, workout_id, sport, wkm, bonus, dmg, taken)
    values (b.id, uid, p_workout, w.sport, w.wkm, bonus, dmg, taken);
  perform public.siege_log(b.id, uid, 'hit', jsonb_build_object('target', target, 'sport', w.sport, 'dmg', dmg, 'taken', taken, 'guard', on_guard, 'broke', broke, 'won', won));

  if won and b.mode = 'siege' and boss.reward is not null then
    insert into public.user_gear (user_id, item_id)
      select h.user_id, boss.reward from public.siege_hits h where h.board_id = b.id
      group by h.user_id order by sum(h.taken) desc limit 3
    on conflict do nothing;
  end if;

  return json_build_object('dmg', dmg, 'taken', taken, 'guard', on_guard, 'broke', broke, 'banked', banked,
    'hp', nhp, 'max', case when b.mode = 'siege' then b.max_hp else foe.max_hp end,
    'shieldUp', coalesce(sh_up, false), 'shieldLeft', sh_left, 'shieldBroken', coalesce(sh_broken, false), 'won', won,
    'reward', case when won and b.mode = 'siege' then boss.reward end);
end;
$$;

-- Club Wars: challenge a rival next to you with a sealed stake of drops.
create or replace function public.siege_wager(p_mode text, p_rival uuid, p_stake int)
returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); b public.siege_boards; me public.siege_pieces; t public.siege_pieces; wid bigint;
begin
  if uid is null then raise exception 'siege:auth' using errcode = '42501'; end if;
  b := public.siege_board_for(p_mode);
  if b.id is null or b.mode <> 'war' then raise exception 'siege:closed' using errcode = '22023'; end if;
  if b.foe_board is null then raise exception 'siege:no_foe' using errcode = '22023'; end if;
  select * into me from public.siege_pieces where board_id = b.id and user_id = uid for update;
  select * into t from public.siege_pieces where board_id = b.foe_board and user_id = p_rival;
  if me.user_id is null or t.user_id is null or public.siege_dist(me.c, me.r, t.c, 6 - t.r) <> 1 then raise exception 'siege:not_next' using errcode = '22023'; end if;
  if coalesce((t.fx ->> 'shield_until')::timestamptz, '-infinity') > public.siege_now() then raise exception 'siege:shielded' using errcode = '22023'; end if;
  if coalesce(p_stake, 0) < 1 or public.siege_drops(b, me) < p_stake then raise exception 'siege:no_drops' using errcode = '22023'; end if;
  if exists (select 1 from public.siege_wagers w where w.settled_at is null and (w.user_id = uid or w.rival = p_rival)) then
    raise exception 'siege:wager_open' using errcode = '22023';
  end if;
  insert into public.siege_wagers (board_id, foe_board, user_id, rival, stake, made_at)
    values (b.id, b.foe_board, uid, p_rival, p_stake, public.siege_now()) returning id into wid;
  update public.siege_pieces set used = used + p_stake where board_id = b.id and user_id = uid;
  perform public.siege_log(b.id, uid, 'wager', jsonb_build_object('wager', wid, 'rival', p_rival, 'stake', p_stake));
  return json_build_object('id', wid, 'due', public.siege_now() + interval '8 hours');
end;
$$;

-- Answer a wager on you with your own sealed stake (0 is allowed: you let them through); it settles at once.
create or replace function public.siege_answer(p_wager bigint, p_stake int)
returns json language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); w public.siege_wagers; b public.siege_boards; me public.siege_pieces;
begin
  if uid is null then raise exception 'siege:auth' using errcode = '42501'; end if;
  select * into w from public.siege_wagers where id = p_wager for update;
  if not found or w.rival <> uid or w.settled_at is not null then raise exception 'siege:no_wager' using errcode = '22023'; end if;
  if w.made_at + interval '8 hours' <= public.siege_now() then raise exception 'siege:too_late' using errcode = '22023'; end if;
  select * into b from public.siege_boards where id = w.foe_board;
  select * into me from public.siege_pieces where board_id = b.id and user_id = uid for update;
  if coalesce(p_stake, -1) < 0 or public.siege_drops(b, me) < p_stake then raise exception 'siege:no_drops' using errcode = '22023'; end if;
  update public.siege_pieces set used = used + p_stake where board_id = b.id and user_id = uid;
  update public.siege_wagers set answer = p_stake where id = w.id;
  perform public.siege_settle(array[w.board_id]);
  select * into w from public.siege_wagers where id = p_wager;
  return json_build_object('result', w.result, 'stake', w.stake, 'answer', w.answer);
end;
$$;

revoke all on function public.siege_log(bigint, uuid, text, jsonb), public.siege_drops(public.siege_boards, public.siege_pieces),
  public.siege_deck(text, bigint, uuid), public.siege_setup(bigint), public.siege_push_back(bigint, uuid, bigint),
  public.siege_settle(bigint[]), public.siege_events_json(bigint, bigint, bigint) from public, anon, authenticated;
revoke all on function public.siege_state(text, jsonb, bigint), public.siege_hit(text, text, numeric, text), public.siege_card(text, text, uuid, int, int),
  public.siege_buy(text, text), public.siege_wager(text, uuid, int), public.siege_answer(bigint, int) from public, anon;
grant execute on function public.siege_state(text, jsonb, bigint), public.siege_hit(text, text, numeric, text), public.siege_card(text, text, uuid, int, int),
  public.siege_buy(text, text), public.siege_wager(text, uuid, int), public.siege_answer(bigint, int) to authenticated;
