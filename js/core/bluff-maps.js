// bluff-maps.js: the club race's maps (MOSKE APP/PVP-PLAN.md). Pure. Every race of a weekend runs on the same map,
// known from Thursday; they take turns a week each (BLUFF.maps.order). Each bends one rule. The server holds the same
// (0075_pvp_maps.sql: bluff_map, bluff_storms, bluff_seen) and does the hiding; tests/bluff-maps.test.js holds them together.
//
//   forest   Dark Forest: fog from Thursday to the end, nobody sees the other club's km
//   summit   Summit Pass: no numbers for the other club, only an arrow showing who's ahead
//   blizzard Blizzard Ridge: two storms of 3 h, announced on Friday; km the other club does in a storm stay hidden
//            until it ends, then land at once
//   village  the seaside village: the race as it always was

import { BLUFF } from './bluff.js';

export const MAPS = ['forest', 'summit', 'blizzard', 'village'];
const DAY = 864e5;
const day = (iso) => Date.parse(`${iso}T00:00:00Z`);

/** The Friday of the round `ms` is in (a round runs Thursday to Thursday, UTC), as the server's bluff_week. */
export function weekOf(ms) {
  const d = new Date(ms); const x = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const iso = new Date(x).getUTCDay() || 7;
  return new Date(x - (((iso + 3) % 7) - 1) * DAY).toISOString().slice(0, 10);
}
const turn = (week) => Math.round((day(week) - day(BLUFF.maps.from)) / (7 * DAY));
/** The map of the round whose Friday is `week`. */
export function mapOf(week) {
  const n = turn(week); const o = BLUFF.maps.order;
  return n < 0 ? 'village' : o[n % o.length];
}
/** Blizzard Ridge's storms that weekend, as [from, to] hours after Friday 00:00 UTC; none on the other maps. */
export function stormsOf(week) {
  if (mapOf(week) !== 'blizzard') return [];
  const n = turn(week); const h = BLUFF.maps.hours;
  return [8 + ((n * 5) % 13), 30 + ((n * 7) % 19)].map((a) => [a, a + h]);
}
/** The storm on now (`go`: Friday 00:00 UTC in ms), or null. */
export const stormAt = (storms, go, now) => (storms || []).find(([a, b]) => now >= go + a * 36e5 && now < go + b * 36e5) || null;
