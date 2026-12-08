// pb-tokens.js: PB tokens, a currency of their own (2 Dec 2026). One is earned each time a session beats your own
// best time on a fastest distance (run 1, 5, 10 km, half and marathon, bike 10-100 km, swim 400 m to 2 km).
// The first time you cover a distance only sets the mark; beating it earns the token. Only Strava-proven sessions
// count (challenges.js provable), so typed-in times earn nothing.
//
// Worked out from your sessions, like the offline wallet, so nothing new is stored. Kept apart from coins and carbs
// and not shown in the shop's top bar; what they buy is decided later.

import { CHALLENGE_RULES, provable, effortSec } from './challenges.js';

/** Duel distances that earn no token: 400 m and 15 km sit between the others and would only pay the same run twice. */
const NO_TOKEN = new Set(['run:400m', 'run:15k']);
/** Every (sport, distance) a PB can be set on. */
export const PB_DISTANCES = Object.entries(CHALLENGE_RULES.fastest)
  .flatMap(([sport, dists]) => Object.keys(dists).map((dist) => ({ sport, dist }))).filter((d) => !NO_TOKEN.has(`${d.sport}:${d.dist}`));

/**
 * Your PBs over time: { tokens, bests: { 'run:5k': sec }, earned: [{ date, sport, dist, sec, was }] }.
 * Sessions are taken in date order; one session can set a PB on several distances (a 10k run can beat your 5k too).
 */
export function pbTokens(workouts) {
  const ws = (workouts || []).filter(provable).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const bests = {};
  const earned = [];
  for (const w of ws) {
    for (const { sport, dist } of PB_DISTANCES) {
      const sec = effortSec(w, sport, dist);
      if (!sec) continue;
      const k = `${sport}:${dist}`;
      const was = bests[k];
      if (was && sec < was) earned.push({ date: w.date, sport, dist, sec, was });
      if (!was || sec < was) bests[k] = sec;
    }
  }
  return { tokens: earned.length, bests, earned };
}
