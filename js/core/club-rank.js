// club-rank.js: a club's league rank from its league points (0072, 0073). Only club against club moves the points.
// Ten ranks, Rookie to Challenger. Each but the last has three divisions, 3 up
// to 1. A division is BLUFF.league.div points wide at the bottom and divUp wider each rank up. Pure.

import { BLUFF } from './bluff.js';
import { t } from './i18n.js';

const rank = (id, key) => Object.defineProperty({ id, key }, 'name', { enumerable: true, get: () => t(`rankName.${key}`) });
/**
 * The ranks, bottom to top: id (its emblem: icons/UI/club-ranks/<id>.webp; the numbers in some ids are old distances,
 * never shown) and `name`, in the language now on (a getter).
 */
export const CLUB_RANKS = [
  rank('r01-5k', 'rookie'), rank('r02-10k', 'pacer'), rank('r03-21k', 'strider'), rank('r04-sprint', 'racer'),
  rank('r05-113', 'contender'), rank('r06-42k', 'elite'), rank('r07-82k', 'pro'), rank('r08-226', 'titan'),
  rank('r09-moske', 'moske'), rank('r10-challenger', 'challenger'),
];
const DIVS = 3;
const width = (r) => BLUFF.league.div + BLUFF.league.divUp * r;

/**
 * Where `points` put a club: { rank (0..9), id, name, div (3, 2, 1; null for Challenger), from, to (the points the
 * division starts and ends at; to null at the top), k (0..1 of the way through it) }.
 */
export function clubRankOf(points = 0) {
  let from = 0; const p = Math.max(0, Number(points) || 0);
  for (let r = 0; r < CLUB_RANKS.length - 1; r++) {
    for (let d = DIVS; d >= 1; d--) {
      const to = from + width(r);
      if (p < to) return { rank: r, ...CLUB_RANKS[r], div: d, from, to, k: (p - from) / (to - from) };
      from = to;
    }
  }
  return { rank: CLUB_RANKS.length - 1, ...CLUB_RANKS.at(-1), div: null, from, to: null, k: 1 };
}
/** The points Challenger starts at. */
export const CHALLENGER = clubRankOf(1e9).from;
/** "Elite 2", "Challenger". */
export const rankLabel = (r) => (r.div ? `${r.name} ${'I'.repeat(r.div)}` : r.name);
// Rookie to Titan were repainted without their old distances (Art 15 Dec, tools/cut-profile-art.py); MOSKE and Challenger stay
export const rankArt = (r) => `icons/UI/club-ranks/${r.id}${/^r0[1-8]/.test(r.id) ? '-v2' : ''}.webp`;

// ---- 1v1 ranks ----
// Duels (ranked.js) climb the same ten ranks on their trophies, a separate rank from the club's. Challenger sits at
// 2500 trophies (where Champion was), so every division is DUEL_SCALE times as many trophies as a club's points.
export const DUEL_TOP = 2500;
export const DUEL_SCALE = DUEL_TOP / CHALLENGER;
/** A 1v1 rank from trophies, as clubRankOf's but in trophies; `placing` (the first duels): Rookie with placement: true. */
export function duelRankOf(trophies = 0, placing = false) {
  const r = clubRankOf((Math.max(0, Number(trophies) || 0)) / DUEL_SCALE);
  const sc = (x) => (x == null ? null : Math.round(x * DUEL_SCALE));
  return { ...r, from: sc(r.from), to: sc(r.to), placement: !!placing };
}
/** Where each rank starts, in trophies (for the ranks list). */
export const DUEL_STARTS = CLUB_RANKS.map((_, i) => {
  let from = 0; for (let r = 0; r < i; r++) from += 3 * (BLUFF.league.div + BLUFF.league.divUp * r);
  return Math.round(from * DUEL_SCALE);
});
