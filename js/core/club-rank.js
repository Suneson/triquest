// club-rank.js: a club's league rank from its league points (0072, 0073). Only club against club moves the points.
// Ten ranks, Bronze to Challenger. Each but the last has three divisions, 3 up
// to 1. A division is BLUFF.league.div points wide at the bottom and divUp wider each rank up. Pure.

import { BLUFF } from './bluff.js';
import { t } from './i18n.js';

const rank = (id, key) => Object.defineProperty({ id, key }, 'name', { enumerable: true, get: () => t(`rankName.${key}`) });
/**
 * The ranks, bottom to top: id (its emblem: icons/UI/club-ranks/<id>.webp; the numbers in some ids are old distances,
 * never shown) and `name`, in the language now on (a getter).
 */
export const CLUB_RANKS = [
  rank('r01-5k', 'bronze'), rank('r02-10k', 'silver'), rank('r03-21k', 'gold'), rank('r04-sprint', 'sapphire'),
  rank('r05-113', 'ruby'), rank('r06-42k', 'elite'), rank('r07-82k', 'pro'), rank('r08-226', 'titan'),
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
// each one its material, richer every rank, no people or symbols; only MOSKE and Challenger carry the logo (tools/cut-ranks.py)
export const rankArt = (r) => `icons/UI/club-ranks/${r.id}-v4.webp`;

// ---- 1v1 ranks ----
// Duels (ranked.js) climb the same ten ranks on their trophies, a separate rank from the club's. Challenger sits at
// 2500 trophies (where Champion was), so every division is DUEL_SCALE times as many trophies as a club's points.
export const DUEL_TOP = 2500;
export const DUEL_SCALE = DUEL_TOP / CHALLENGER;
/** A 1v1 rank from trophies, as clubRankOf's but in trophies; `placing` (the first duels): Bronze with placement: true. */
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

/** What a club race moves your league points by, like chess's Elo (0093 club_elo): score 1 a win, 0.5 a tie, 0 a loss.
 *  Two level clubs: +30 / 0 / -30. Beating a much weaker club gives little, never under BLUFF.league.min. */
export function clubElo(mine, theirs, score) {
  const { k, scale, min } = BLUFF.league;
  const x = k * (score - 1 / (1 + 10 ** ((theirs - mine) / scale))); const d = Math.sign(x) * Math.round(Math.abs(x));   /* rounds like Postgres */
  return score === 1 ? Math.max(d, min) : d;
}
