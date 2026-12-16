// after-workout.js: what a finished workout led to (js/app/after-view.js draws it), and what kind of day a day is. Pure.
//
// In this order: the chest it left, the coins it earned (and the club's share of them, when the server takes one), and
// the battles it counted in: a 1v1, the club race, or a boss.

import { phaseOf, qualifies } from './challenges.js';
import { plannedDaySet, isRestDay } from './rest.js';
import { earnsXp } from './xp-rules.js';

/**
 * A day on the week strip:
 *   'done'     something was trained
 *   'planned'  a session is waiting, today or later
 *   'missed'   it was planned and the day is over
 *   'rest'     a planned rest day (rest.js): part of the plan, so it's a success
 *   'free'     nothing planned and no plan round it
 */
export function dayKind(iso, workouts, today) {
  const day = (workouts || []).filter((w) => w?.date === iso);
  if (day.some((w) => w.completed)) return 'done';
  if (day.some((w) => !w.optional)) return iso < today ? 'missed' : 'planned';
  if (isRestDay(iso, plannedDaySet(workouts))) return 'rest';
  return day.length ? 'planned' : 'free';
}

/** What a day's coins came to for you, when `cut` of them went to your club (the server's word: club_my_days). */
export function coinSplit(coins, cut) {
  const n = Math.max(0, Math.floor(Number(coins) || 0));
  const club = Math.min(n, Math.max(0, Math.floor(Number(cut) || 0)));
  return { total: n, mine: n - club, club };
}

/** Your running 1v1s this workout counts in. `mine(c)`: are you in it. */
export function duelsOf(w, workouts, list, mine, today) {
  if (!w?.completed) return [];
  const planned = plannedDaySet(workouts);
  return (list || []).filter((c) => c.visibility === 'ranked' && mine(c) && ['running', 'resolving'].includes(phaseOf(c, today)) && qualifies(c, w, planned));
}

const day = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/**
 * The weekend race this workout counts in, or null: { boss, rival }. `s`: the club race as the server tells it
 * (race_state, or bluff_state before version 3). It counts from Friday to the line on Sunday, in the sports you called, if you're in the line-up.
 */
export function raceOf(w, s) {
  if (!w?.completed || !earnsXp(w) || !s?.race || !s.me || !['race', 'fog', 'count'].includes(s.phase)) return null;
  if (s.me.spot && s.me.spot !== 'in') return null;
  const go = Date.parse(s.go) || Number(s.go); if (!go) return null;
  if (w.date < day(go) || w.date > day(go + 68 * 3600e3)) return null;
  const ours = s.race.teams?.[0]?.players?.find((p) => p.key === s.me.key);
  const legs = (s.me.calls && !s.me.calls.pts ? Object.keys(s.me.calls) : null) || s.me.legs || ours?.legs || (s.me.leg || ours?.leg ? [s.me.leg || ours.leg] : null);
  if (legs?.length ? !legs.includes(w.type) : !['run', 'bike', 'swim'].includes(w.type)) return null;
  const them = s.race.teams?.[1];
  return { boss: !!them?.bots, rival: them?.club?.name || '' };
}
