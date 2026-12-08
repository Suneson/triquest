-- 0067_upgrade_carbs.sql: an upgrade costs carbs too, as many as its coins (js/core/jobs.js CARBS_PER_COIN, docs/JOBS.md).
-- Jobs already started keep what they cost: their carbs are 0.

/** Swaps pieces of a live function's code; every piece must be there. */
create or replace function pg_temp.patch(p_fn regprocedure, p_done text, p_old text[], p_new text[]) returns void language plpgsql as $$
declare d text := replace(pg_get_functiondef(p_fn), E'\r', ''); i int;
begin
  if position(p_done in d) > 0 then return; end if;
  for i in 1 .. array_length(p_old, 1) loop
    if position(p_old[i] in d) = 0 then raise exception '%: not found: %', p_fn, p_old[i]; end if;
    d := replace(d, p_old[i], p_new[i]);
  end loop;
  execute d;
end $$;

alter table public.builder_jobs add column if not exists carbs int not null default 0 check (carbs >= 0);
select pg_temp.patch('public.builder_rules()'::regprocedure, '"carbsPerCoin"', array['"hall":"locker"'], array['"carbsPerCoin":1,"hall":"locker"']);
select pg_temp.patch('public.wallet_fold(uuid)'::regprocedure, 'b.carbs', array[$x$b.to_level, -b.cost::bigint, 0$x$], array[$x$b.to_level, -b.cost::bigint, -b.carbs::bigint$x$]);
select pg_temp.patch('public.start_builder_job(text, text)'::regprocedure, 'insufficient_carbs',
  array['select f.coins into bal from public.wallet_fold(uid) f;', $x$raise exception 'gear:insufficient' using errcode = '22023'; end if;$x$,
    'to_level, cost, started_at, finishes_at)', $x$(price ->> 'coins')::int, now(), now()$x$, 'hall   int;'],
  array['select f.coins, f.carbs into bal, food from public.wallet_fold(uid) f;',
    $x$raise exception 'gear:insufficient' using errcode = '22023'; end if;
  need := (price ->> 'coins')::int * (rules ->> 'carbsPerCoin')::numeric;
  if food < need then raise exception 'gear:insufficient_carbs' using errcode = '22023'; end if;$x$,
    'to_level, cost, carbs, started_at, finishes_at)', $x$(price ->> 'coins')::int, need, now(), now()$x$, 'hall   int; food bigint; need int;']);
