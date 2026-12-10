// ranked.js: Ranked 1v1s, the stadium's game (MOSKE APP/SIEGE-AND-CHALLENGES.md §3). Pure.
//
// A ranked duel is a challenge (js/core/challenges.js, 0019_challenges.sql) with two people and
// `visibility: 'ranked'`: you post it on your rank's board with coins on it, and anyone
// of the same rank can take it by putting the same coins down. The server holds both stakes and the
// winner takes the pot less 5% (challenge rules). Only Strava workouts decide it: the most km in a
// sport, or the fastest time over a distance in a run. A win pays a bonus by your rank on top.
//
// Trophies come from settled ranked duels, in the order they settled: a win +30, a loss -20 (never
// below 0), a tie 0; not turning up loses. The first few duels are placement. The server keeps the
// same rules (0044_ranked.sql, ranked_rules()); tests/ranked-sql.test.js holds the two together.

export const RANKED_RULES = {
  /** Duels before you have a rank. Till then you play on the Bronze board. */
  placementDuels: 3,
  win: 30,
  loss: 20,
  /** [tier, trophies it starts at], lowest first */
  tiers: [['bronze', 0], ['silver', 300], ['gold', 700], ['platinum', 1200], ['diamond', 1800], ['champion', 2500]],
  /** the most one duel can have on it, by the board it's on */
  stakeCap: { bronze: 200, silver: 400, gold: 700, platinum: 1200, diamond: 2000, champion: 3000 },
  /** the least a posted duel has on it, as a share of the cap */
  minStakeBp: 1000,
  /** coins on top of the pot for a win, by the winner's rank: the first `bonusWins` wins of 7 days, when the rival turned up too */
  winBonus: { bronze: 20, silver: 35, gold: 60, platinum: 90, diamond: 130, champion: 200 },
  bonusWins: 3,
  /** a week's ranked stakes, at most this many times one duel's cap */
  weekCapTimes: 2,
  /** ranked duels you can be in at once (open or running) */
  maxActive: 4,
  /** days a duel runs (it starts tomorrow). Strava's km last 7 days and a duel settles 2 days after its last: 4 at most */
  windows: [1, 2, 4],
  /** what a duel can be about */
  kinds: { best: ['run', 'bike', 'swim'], fastest: ['run'] },
};

/**
 * Find a match (0057_ranked_match.sql, 0078_ladders.sql, match_rules()): someone searching the same ladder, within `near` trophies
 * (wider by `widenPerHour` for each hour waited). The duel is drawn from `draws` and runs `days` whole days from
 * the next midnight. A search nobody has looked at for `idleHours` is over.
 */
export const MATCH_RULES = {
  days: 2, daysBy: { tri: 3 }, near: 300, widenPerHour: 100, idleHours: 24,
  ladders: ['run', 'bike', 'swim', 'tri'],
  draws: {
    run: [{ kind: 'best' }, { kind: 'fastest', params: { dist: '5k' } }],
    bike: [{ kind: 'best' }],
    swim: [{ kind: 'best' }],
    tri: [{ kind: 'points' }],
  },
};

/**
 * The four ladders (0078_ladders.sql): swim, bike and run go by your one best workout in 48 hours (the longest, or the
 * fastest over a distance), so a triathlete's single long run is a match for three short ones. Triathlon runs 72 hours
 * and every swim, ride and run counts, in points (1 km run = 3 km ride = 333 m swim). Each has its own trophies.
 */
export const LADDERS = MATCH_RULES.ladders;
/** Points for a workout in the triathlon ladder, in run-metres. */
export const POINTS_PER_M = { run: 1, bike: 1 / 3, swim: 3 };
/** How long a matched duel in this ladder runs, in days. */
export const daysOf = (ladder) => MATCH_RULES.daysBy[ladder] || MATCH_RULES.days;
/** Your standing in one ladder from ranked_me() ({ trophies, duels, tier }); a new one starts in placement. */
export const ladderOf = (me, ladder) => me?.ladders?.[ladder] || { trophies: 0, duels: 0, tier: 'placement' };

export const TIERS = RANKED_RULES.tiers.map(([id]) => id);

/** Your tier: 'placement' for the first duels, then by trophies. */
export function tierOf(trophies, duels) {
  if ((Number(duels) || 0) < RANKED_RULES.placementDuels) return 'placement';
  let tier = TIERS[0];
  for (const [id, min] of RANKED_RULES.tiers) if ((Number(trophies) || 0) >= min) tier = id;
  return tier;
}

/** The board a tier plays on (placement plays on Bronze's). */
export const boardOf = (tier) => (tier === 'placement' ? TIERS[0] : tier);

/** The next tier up and the trophies it needs, or null at the top (or in placement). */
export function nextTier(trophies, duels) {
  const tier = tierOf(trophies, duels);
  if (tier === 'placement') return null;
  const i = TIERS.indexOf(tier);
  return i < TIERS.length - 1 ? { tier: TIERS[i + 1], at: RANKED_RULES.tiers[i + 1][1], from: RANKED_RULES.tiers[i][1] } : null;
}

/** Trophies for one duel from the two places (null: didn't turn up). */
export function deltaFor(mine, theirs) {
  const a = mine == null ? null : Number(mine); const b = theirs == null ? null : Number(theirs);
  if (a == null && b == null) return 0;
  if (a == null) return -RANKED_RULES.loss;
  if (b == null || a < b) return RANKED_RULES.win;
  if (a > b) return -RANKED_RULES.loss;
  return 0;
}

/**
 * Trophies and duels from settled ranked results ({ rows: [{ user, place }], created_at }), oldest first.
 * Only two-person settled results count.
 */
export function standingFrom(results, me) {
  let trophies = 0; let duels = 0;
  const list = [...(results || [])].filter((r) => r.outcome === 'settled' && r.rows?.length === 2 && r.rows.some((x) => x.user === me))
    .sort((x, y) => String(x.created_at).localeCompare(String(y.created_at)));
  for (const r of list) {
    const mine = r.rows.find((x) => x.user === me); const theirs = r.rows.find((x) => x.user !== me);
    trophies = Math.max(0, trophies + deltaFor(mine.place, theirs.place));
    duels += 1;
  }
  return { trophies, duels, tier: tierOf(trophies, duels) };
}

/** What you can put on a duel: set amounts up to your board's cap. */
const STEPS = [0.1, 0.25, 0.5, 0.75, 1];
export const stakesOf = (tier) => STEPS.map((k) => Math.round(stakeCapOf(tier) * k));
/** What a stake is called on its board: 'low' (up to a quarter of the cap) | 'high'. */
export const stakesName = (stake, tier) => ((Number(stake) || 0) <= stakeCapOf(tier) / 4 ? 'low' : 'high');

/** The coins a win pays on top at this rank. */
export const winBonusOf = (tier) => RANKED_RULES.winBonus[boardOf(tier)];

/** The most you can put on one duel on this board. */
export const stakeCapOf = (tier) => RANKED_RULES.stakeCap[boardOf(tier)];
