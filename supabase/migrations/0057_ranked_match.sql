-- 0057_ranked_match.sql: Find a match (js/core/ranked.js MATCH_RULES, docs/RANKED.md).
--
-- Pick a sport and search: the server pairs you with someone searching the same sport whose trophies are near
-- yours, draws the duel at random (most km, longest session, fastest effort) and starts it at the next midnight
-- (UTC) for two whole days, 48 hours for both. No coins on it; trophies as in any ranked duel. Once paired there's
-- no backing out (challenges.matched), or you could drop every draw you didn't like.
--
-- No cron: whoever searches, or still has the app open, looks for the pair. A search nobody has looked at for a
-- day is over, so nobody loses a duel they've forgotten asking for.

alter table public.challenges add column if not exists matched boolean;  -- nullable: create_ranked inserts whole rows

create table if not exists public.ranked_queue (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  sport      text not null check (sport in ('run', 'bike', 'swim')),
  trophies   int not null default 0,
  created_at timestamptz not null default now(),
  seen_at    timestamptz not null default now()
);
alter table public.ranked_queue enable row level security;
-- no policies: only through the functions below

create or replace function public.match_rules()
returns jsonb language sql immutable set search_path = public as $$
  select '{"days":2,"near":300,"widenPerHour":100,"idleHours":24,"draws":{"run":[{"kind":"distance"},{"kind":"fastest","dist":"1k"},{"kind":"fastest","dist":"5k"},{"kind":"longest","targetMin":90}],"bike":[{"kind":"distance"},{"kind":"fastest","dist":"10k"},{"kind":"fastest","dist":"20k"},{"kind":"longest","targetMin":180}],"swim":[{"kind":"distance"},{"kind":"fastest","dist":"400m"},{"kind":"fastest","dist":"1k"},{"kind":"longest","targetMin":60}]}}'::jsonb;
$$;

-- search (or look again): { state: 'matched', id } or { state: 'searching', sport, since }
create or replace function public.ranked_search(p_sport text)
returns json language plpgsql security definer set search_path = public as $$
declare
  uid  uuid := auth.uid();
  mr   jsonb := public.match_rules();
  s    record;
  q    public.ranked_queue;
  foe  public.ranked_queue;
  why  text;
  draw jsonb;
  cid  uuid := gen_random_uuid();
begin
  if uid is null then raise exception 'ch:not_signed_in' using errcode = '28000'; end if;
  if p_sport is null or not (mr -> 'draws') ? p_sport then raise exception 'ch:sport' using errcode = '22023'; end if;
  -- one search at a time, so two people can't each pair with a third
  perform pg_advisory_xact_lock(hashtext('ranked-queue'));
  delete from public.ranked_queue where seen_at < now() - make_interval(hours => (mr ->> 'idleHours')::int);
  select * into s from public.ranked_standing(uid);
  why := public.ranked_block(uid, 0, '{}', public.ranked_board_of(s.tier));
  if why is not null then raise exception 'ch:%', why using errcode = '22023'; end if;
  insert into public.ranked_queue as r (user_id, sport, trophies) values (uid, p_sport, s.trophies)
  on conflict (user_id) do update set seen_at = now(), trophies = excluded.trophies, sport = excluded.sport,
    created_at = case when r.sport = excluded.sport then r.created_at else now() end
  returning * into q;
  -- the nearest in trophies; the longer either has waited, the wider it looks
  select o.* into foe from public.ranked_queue o
  where o.user_id <> uid and o.sport = p_sport
    and abs(o.trophies - q.trophies) <= (mr ->> 'near')::int
        + (mr ->> 'widenPerHour')::int * floor(extract(epoch from now() - least(o.created_at, q.created_at)) / 3600)
    and not exists (select 1 from public.user_blocks b where b.unblocked_at is null
        and ((b.blocker = uid and b.blocked = o.user_id) or (b.blocker = o.user_id and b.blocked = uid)))
    and public.ranked_block(o.user_id, 0, array[uid], public.ranked_board_for(o.user_id)) is null
  order by abs(o.trophies - q.trophies), o.created_at limit 1;
  if foe.user_id is null then
    return json_build_object('state', 'searching', 'sport', q.sport, 'since', q.created_at);
  end if;
  draw := mr -> 'draws' -> p_sport -> floor(random() * jsonb_array_length(mr -> 'draws' -> p_sport))::int;
  insert into public.challenges (id, creator, kind, sport, params, starts_on, ends_on, stake, payout, visibility, state, rank_tier, matched)
  values (cid, foe.user_id, draw ->> 'kind', p_sport, draw - 'kind', current_date + 1, current_date + (mr ->> 'days')::int,
          0, 'winner', 'ranked', 'open', public.ranked_board_of(s.tier), true);
  insert into public.challenge_participants (challenge_id, user_id, status, stake, joined_at)
  values (cid, foe.user_id, 'joined', 0, now()), (cid, uid, 'joined', 0, now());
  delete from public.ranked_queue where user_id in (uid, foe.user_id);
  insert into public.notifications (user_id, kind, title, data)
  select a.me, 'ranked_match', 'Duel found: you against ' || coalesce(p.display_name, 'an athlete'),
         jsonb_build_object('challenge_id', cid, 'from', coalesce(p.display_name, 'Athlete'))
  from (values (uid, foe.user_id), (foe.user_id, uid)) a(me, them) left join public.profiles p on p.id = a.them;
  return json_build_object('state', 'matched', 'id', cid);
end;
$$;

-- look again, if your search is still on: as ranked_search, or null when it isn't (stopped, over, or you've been
-- paired by the other side, so looking never puts you back in the queue)
create or replace function public.ranked_search_look()
returns json language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  sp  text;
begin
  perform pg_advisory_xact_lock(hashtext('ranked-queue'));
  select q.sport into sp from public.ranked_queue q
   where q.user_id = uid and q.seen_at > now() - make_interval(hours => (public.match_rules() ->> 'idleHours')::int);
  if sp is null then return null; end if;
  if public.ranked_block(uid, 0, '{}', public.ranked_board_for(uid)) is not null then
    delete from public.ranked_queue where user_id = uid;
    return null;
  end if;
  return public.ranked_search(sp);
end;
$$;

create or replace function public.ranked_search_stop()
returns void language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('ranked-queue'));
  delete from public.ranked_queue where user_id = auth.uid();
end;
$$;

-- a drawn duel can't be dropped (0019's two, with that check)
create or replace function public.decline_challenge(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  c public.challenges;
  p public.challenge_participants;
begin
  if uid is null then raise exception 'ch:not_signed_in' using errcode = '28000'; end if;
  select * into c from public.challenges where id = p_id for update;
  if not found then raise exception 'ch:not_found' using errcode = '22023'; end if;
  if c.matched then raise exception 'ch:matched' using errcode = '22023'; end if;
  if c.creator = uid then raise exception 'ch:creator' using errcode = '22023'; end if;
  if c.state <> 'open' or current_date >= c.starts_on then raise exception 'ch:closed' using errcode = '22023'; end if;
  select * into p from public.challenge_participants where challenge_id = p_id and user_id = uid for update;
  if not found or p.status = 'declined' then raise exception 'ch:not_invited' using errcode = '22023'; end if;
  if p.status = 'joined' and p.stake > 0 then
    insert into public.coin_moves (user_id, challenge_id, kind, coins) values (uid, p_id, 'refund', p.stake);
  end if;
  update public.challenge_participants set status = 'declined', stake = 0 where challenge_id = p_id and user_id = uid;
end;
$$;

create or replace function public.cancel_challenge(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  c public.challenges;
begin
  select * into c from public.challenges where id = p_id for update;
  if not found or c.creator is distinct from uid then raise exception 'ch:not_yours' using errcode = '42501'; end if;
  if c.matched then raise exception 'ch:matched' using errcode = '22023'; end if;
  if c.state <> 'open' or current_date >= c.starts_on then raise exception 'ch:closed' using errcode = '22023'; end if;
  perform public.challenge_cancel_now(c, 'creator');
end;
$$;

revoke execute on function public.ranked_search(text), public.ranked_search_look(), public.ranked_search_stop() from public, anon;
grant execute on function public.ranked_search(text), public.ranked_search_look(), public.ranked_search_stop() to authenticated;
