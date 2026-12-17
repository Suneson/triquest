// showcase.js: the trophy showcase and the bosses' trophies (MOSKE APP/PVP-PLAN.md, 9 Dec). Pure.
//
// The showcase is a base item everyone can buy (base-shop.js) and a builder upgrades (jobs.js): level 1 holds one
// trophy on a 2 x 2, level 2 two on a 2 x 4, level 3 three on a 2 x 6. You choose which trophies stand on it
// (settings.showcase); visitors see them. A boss's trophy is yours once your club has beaten that boss in a race
// (boss_trophies(), 0074): one for each boss in the team you beat.

// Since 0092 the boss days add their statues and cups too (boss-prizes.js): 'gold-pogaro', 'cup1-pogaro' and so on.
import { BOSSES } from './bosses.js';
import { fromTrophy, prizeArt } from './boss-prizes.js';

/** Every boss's statue (all 30 painted since 17 Dec), in the order they came out (icons/Items/boss-trophy-<id>.webp). */
export const BOSS_TROPHIES = BOSSES.map((b) => b.id);
/** A trophy's picture: a boss's statue, or a prize of the boss days. */
export const trophyArt = (id) => { const p = fromTrophy(id); return prizeArt(p.kind, p.boss); };
/** Whether an id is a trophy at all (a boss's, plain or a prize). */
export const isTrophy = (id) => BOSS_TROPHIES.includes(fromTrophy(id).boss);

export const SHOWCASE = 'showcase';
export const SHOWCASE_TOP = 3;
const lv = (n) => Math.max(1, Math.min(SHOWCASE_TOP, Number(n) || 1));
/** Its footprint facing a, in tiles, by level (level 2 runs along u in its picture, level 3 along v). */
export const SHOWCASE_SIZES = { 1: [2, 2], 2: [4, 2], 3: [2, 6] };
export const showcaseSize = (n) => SHOWCASE_SIZES[lv(n)];
/** How many trophies it holds. */
export const slotsOf = (n) => lv(n);

/**
 * Where the slots are in its picture facing a, measured from the cut pictures (tools/cut-showcase.py):
 * [x, y] of each velvet stand's middle and its width, as parts of the picture's width and height.
 */
const SLOTS = {
  1: [[0.505, 0.191, 0.354]],
  2: [[0.326, 0.225, 0.275], [0.662, 0.463, 0.275]],
  3: [[0.273, 0.473, 0.164], [0.502, 0.294, 0.161], [0.712, 0.173, 0.164]],
};
/** The slots facing `face` (b is a mirrored), back to front: { x, y, w }. */
export function slotSpots(n, face = 'a') {
  return SLOTS[lv(n)].map(([x, y, w], i) => ({ i, x: face === 'b' ? 1 - x : x, y, w })).sort((p, q) => p.y - q.y);
}
/** How tall a trophy stands over its slot, as a part of the picture's width at most (the headroom it needs). */
export const TROPHY_RISE = 0.62;

/** The trophies on show: the ones chosen that are still yours, as many as it holds. */
export const shownOn = (chosen, won, n) => (chosen || []).filter((id) => (won || []).includes(id)).slice(0, slotsOf(n));
/** Put a trophy on, or take it off. `full`: no slot left. */
export function toggleTrophy(list, id, n) {
  const shown = (list || []).slice(0, slotsOf(n));
  if (shown.includes(id)) return { list: shown.filter((x) => x !== id), full: false };
  if (shown.length >= slotsOf(n)) return { list: shown, full: true };
  return { list: [...shown, id], full: false };
}
