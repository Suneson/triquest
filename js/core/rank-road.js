// rank-road.js: the Ranks road (ranked-view.js openRanks): the ten ranks from Bronze at the bottom to Challenger at
// the top, by your best ladder's trophies (run, bike, swim or tri, whichever is highest). Along it:
//   - a reward chest at the start of every division (claimed with rank_road_claim, 0080_rank_road.sql), bigger where a
//     rank starts;
//   - the club race's cards, unlocked by rank (most of them early); the server deals only unlocked ones (bluff_hand);
//   - maps, later: the club race's three, then new ones still being built (shown as coming).
// The same numbers are in 0080's rank_road_rules(): tests/rank-road.test.js checks they match.

import { duelRankOf, CLUB_RANKS } from './club-rank.js';

/** Where every division starts, in trophies, bottom up: [trophies, rank (0..9), div (3, 2, 1, or null at the top)]. */
export const ROAD = (() => {
  const out = [];
  for (let tr = 0; tr <= 2600; tr++) {
    const r = duelRankOf(tr);
    if (!out.length || out.at(-1)[1] !== r.rank || out.at(-1)[2] !== r.div) out.push([tr, r.rank, r.div]);
  }
  return out;
})();

/** The chest a division's reward is: a size up where a rank starts. (Epic chests aren't given out.) */
const DIV_CHEST = ['common', 'common', 'uncommon', 'uncommon', 'rare', 'rare', 'rare', 'legendary', 'legendary', 'mythic'];
const UP = { common: 'uncommon', uncommon: 'rare', rare: 'legendary', legendary: 'mythic', mythic: 'mythic' };
/** The road's rewards, bottom up (the first division is where you start: nothing there): { step, trophies, rank, div, chest }. */
export const REWARDS = ROAD.slice(1).map(([trophies, rank, div], i) => ({
  step: i + 1, trophies, rank, div, chest: div === 3 || div == null ? UP[DIV_CHEST[rank]] : DIV_CHEST[rank],
}));

/** The rank each club race card opens at. Banana and gel are everyone's from the start. */
export const CARD_RANK = { banana: 0, gel: 0, fog: 0, flare: 0, poker: 1, buddy: 1, horn: 2, envelope: 2, mark: 3, recall: 3, relic: 4, espresso: 1, draft: 2, drone: 2, headwind: 3 };
/** Maps by rank: the club race's, then the ones on the way (`soon`: not built yet). */
export const MAPS = [
  { id: 'forest', rank: 4 }, { id: 'summit', rank: 5 }, { id: 'blizzard', rank: 6 },
  { id: 'canyon', rank: 7, soon: true }, { id: 'volcano', rank: 8, soon: true }, { id: 'night-city', rank: 9, soon: true },
];

/** Your rank on the road (0..9) for your best trophies. */
export const roadRank = (best) => duelRankOf(best).rank;
/** The cards a box can deal you at these trophies. */
export const openCards = (best) => Object.keys(CARD_RANK).filter((k) => CARD_RANK[k] <= roadRank(best));
/** What opens at a rank: { cards, maps }. */
export const unlocksAt = (rank) => ({ cards: Object.keys(CARD_RANK).filter((k) => CARD_RANK[k] === rank), maps: MAPS.filter((m) => m.rank === rank) });
/** Rewards you've reached and not claimed yet. */
export const claimable = (best, claimed = []) => REWARDS.filter((r) => r.trophies <= best && !claimed.includes(r.step));
/** How far up the road (0..1) a trophy count is, the ranks evenly spaced (the bar on the left). */
export function roadShare(best) {
  const starts = CLUB_RANKS.map((_, i) => ROAD.find((x) => x[1] === i)[0]);
  const r = roadRank(best);
  if (r >= starts.length - 1) return 1;
  const k = (best - starts[r]) / (starts[r + 1] - starts[r]);
  return (r + Math.max(0, Math.min(1, k))) / (starts.length - 1);
}

/** The rules as the server has them (0080 rank_road_rules). */
export const roadRules = () => ({ steps: REWARDS.map((r) => [r.trophies, r.chest]), starts: CLUB_RANKS.map((_, i) => ROAD.find((x) => x[1] === i)[0]), cards: CARD_RANK });
