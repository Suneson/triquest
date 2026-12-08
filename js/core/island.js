// island.js: the buildings of the town that start unbuilt (town-view.js).
//
// The club house and the MOSKE store start as ruins, the coffee and gel shops as empty plots. You pay coins once, a
// friend builds it in a few minutes, and it stands for good. (The pool, the market and its stall are the old
// island's: no longer shown, their rows stay.)
//
// The server keeps the same rules (supabase/migrations/0068_town_builds.sql, island_rules()) and is the
// one that charges: tests/island-sql.test.js holds the two together.

export const ISLAND_RULES = {
  minutes: { club: 2, store: 2, gel: 5, coffee: 10, pool: 120, market: 120 },
  pieces: { club: 100, store: 100, gel: 200, coffee: 300, pool: 350, market: 600 },   // the two ruins fit the opening purse (300)
  standCost: 400,
  spots: [1, 2, 3, 4, 5, 6, 7, 8, 9],
};

/** The town's places that start unbuilt: place id (ville-art.js) to piece. */
export const TOWN_PIECES = { club: 'club', store: 'store', 'coffee-shop': 'coffee', 'gel-stand': 'gel' };

export const isIslandPiece = (p) => Object.hasOwn(ISLAND_RULES.pieces, p);
export const isStandSpot = (s) => ISLAND_RULES.spots.includes(Number(s));

/** A row of user_island ({ piece, cost, started_at, finishes_at, spot }), if there is one. */
export const islandRow = (rows, piece) => (rows || []).find((r) => r.piece === piece) || null;

/** Where a piece stands at `nowMs`: { state: 'ruin' | 'building' | 'built', left (ms), frac (0 to 1) }. */
export function pieceState(rows, piece, nowMs) {
  const r = islandRow(rows, piece);
  if (!r) return { state: 'ruin', left: 0, frac: 0 };
  const from = Date.parse(r.started_at); const to = Date.parse(r.finishes_at);
  if (nowMs >= to) return { state: 'built', left: 0, frac: 1 };
  return { state: 'building', left: to - nowMs, frac: Math.max(0, Math.min(1, (nowMs - from) / Math.max(1, to - from))) };
}

/** The market's stall, if it's bought. */
export const standOf = (rows) => islandRow(rows, 'stand');

/** A new row for starting a rebuild at `nowMs`. */
export function startRow(piece, nowMs) {
  return { piece, cost: ISLAND_RULES.pieces[piece], started_at: new Date(nowMs).toISOString(),
    finishes_at: new Date(nowMs + ISLAND_RULES.minutes[piece] * 60e3).toISOString(), spot: null };
}
