// siege.js: the weekend Siege (PvE) and the midweek Club Wars (PvP) rules, on one hex board
// (MOSKE APP/SIEGE-AND-CHALLENGES.md, js/app/siege-view.js). Pure: no DOM, no clock of its own.
//
// About 75% of the result is training and 25% strategy. Every bonus one workout can get adds up to at most
// +60% (CAP). Only verified Strava workouts count; 1 km swum = 3 km run = 9 km ridden (WEIGHT).
//
// The board is 5 hexes wide and 7 deep, flat-topped, in "odd-q" columns (the odd columns sit half a hex
// lower). Row 0 is the top (the boss's arena, or the enemy fort), row 6 the bottom (your camp, or your fort).
// A piece's depth is how far up it stands: row 6 is depth 0, row 1 depth 5.

export const COLS = 5;
export const ROWS = 7;
export const CAP = 0.6;
export const WEIGHT = { swim: 3, run: 1, bike: 1 / 3 };
/** Most weighted km one athlete's workouts can count in a day. */
export const DAY_KM_CAP = 30;
export const SPORT_COLOUR = { swim: '#2F86D6', bike: '#E8B931', run: '#D9443B' };
/** The terrain each sport opens: you step on it only if you did that sport in the last 48 hours. */
export const TERRAIN_SPORT = { water: 'swim', hill: 'bike', road: 'run' };
export const RULES = Object.freeze({
  minPerMove: 20,        // a move per 20 minutes of moving time
  movesPerDay: 6,        // drops a workout (the name stays: 0046's generated rules)
  accessHours: 48,
  draftHours: 12,
  draft: 0.12,
  relay: 0.25,
  aidNear: 0.10,
  aidRange: 2,
  clubHour: 0.20,
  clubHourMin: 90,
  clubHourPeople: 3,
  depthStep: 0.05,       // row 1 ×1.0 … row 6 ×1.25
  weakness: 0.30,
  stance: 0.20,
  breakaway: 0.50,
  breakawayTokens: 3,
  flag: 0.08,
  shieldAt: 0.5,
  shieldKm: 30,          // weighted km of the boss's weak sport to break the shield
  finishShare: 0.1,      // the last 10% of HP only from the arena ring
  hpPerMember: 40,       // weighted km of boss HP per club member
  strikes: 5,            // hexes hit each night
  defendPer: 0.05, defendMax: 0.30,
  fogRange: 2,
  roadblockTokens: 4,
});

// ---- the board ----------------------------------------------------------------------------------

export const key = (c, r) => `${c},${r}`;
export const inBoard = (c, r) => c >= 0 && c < COLS && r >= 0 && r < ROWS;
export const depthOf = (r) => ROWS - 1 - r;

/** The six neighbours of a hex (odd-q: odd columns sit half a hex lower). */
export function neighbours(c, r) {
  const d = c % 2
    ? [[1, 0], [1, 1], [0, -1], [0, 1], [-1, 0], [-1, 1]]
    : [[1, -1], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 0]];
  return d.map(([dc, dr]) => [c + dc, r + dr]).filter(([x, y]) => inBoard(x, y));
}
const cube = (c, r) => { const x = c; const z = r - (c - (c & 1)) / 2; return [x, -x - z, z]; };
/** Steps between two hexes. */
export function distance(a, b) {
  const [ax, ay, az] = cube(a[0], a[1]); const [bx, by, bz] = cube(b[0], b[1]);
  return Math.max(Math.abs(ax - bx), Math.abs(ay - by), Math.abs(az - bz));
}

// a small seeded random (mulberry32) from a string, so every boss has its own layout, the same for everyone
function seeded(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let s = h >>> 0;
  return () => { s += 0x6D2B79F5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const BOSS_HEX = [2, 0];
export const CAMP_HEX = [2, ROWS - 1];
/** Where a Club Wars club's fort stands: ours at the bottom, theirs at the top. */
export const FORT_HEX = { home: [2, ROWS - 1], away: [2, 0] };
const FLAG_ROW = 3;
/** Club Wars boards come in this many layouts, one a week in turn (the server holds them all: 0046_siege.sql). */
export const WAR_SEEDS = 8;
/** A Club Wars week's layout: `w0` … `w7`, from the window's start (ms). */
export const warSeed = (startMs) => `w${(((Math.floor(startMs / (7 * 864e5))) % WAR_SEEDS) + WAR_SEEDS) % WAR_SEEDS}`;

/**
 * The board for a Siege against `bossId` (mode 'siege') or a Club Wars week (mode 'war'): { cells: Map key ->
 * { c, r, terrain } }. Terrain: arena, camp, road, hill, water, grass, aid (siege); fort, flag (war).
 */
export function makeBoard(seed, mode = 'siege') {
  const rnd = seeded(`${mode}:${seed}`);
  const cells = new Map();
  const pick = () => { const x = rnd(); return x < 0.27 ? 'road' : x < 0.52 ? 'hill' : x < 0.72 ? 'water' : 'grass'; };
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) cells.set(key(c, r), { c, r, terrain: pick() });
  const set = ([c, r], terrain) => { cells.get(key(c, r)).terrain = terrain; };
  if (mode === 'war') {
    set(FORT_HEX.home, 'fort'); set(FORT_HEX.away, 'fort');
    for (let c = 0; c < COLS; c++) set([c, FLAG_ROW], 'flag');
    for (const [c, r] of [...neighbours(...FORT_HEX.home), ...neighbours(...FORT_HEX.away)]) set([c, r], 'grass');
    return { mode, seed, cells };
  }
  set(BOSS_HEX, 'arena');
  for (const n of neighbours(...BOSS_HEX)) set(n, 'arena');
  set(CAMP_HEX, 'camp');
  for (const n of neighbours(...CAMP_HEX)) set(n, 'grass');
  // three aid stations in the middle rows, never side by side
  const aids = [];
  while (aids.length < 3) {
    const h = [Math.floor(rnd() * COLS), 2 + Math.floor(rnd() * 3)];
    if (aids.some((a) => distance(a, h) < 2)) continue;
    aids.push(h); set(h, 'aid');
  }
  return { mode, seed, cells };
}

export const cellAt = (board, c, r) => board.cells.get(key(c, r)) || null;
export const isArenaRing = (board, c, r) => cellAt(board, c, r)?.terrain === 'arena' && !(c === BOSS_HEX[0] && r === BOSS_HEX[1]);

// ---- workouts: what counts, moves and access ----------------------------------------------------------

/** The sport of a workout as the board knows it: swim, bike or run (else null: gym and others don't count). */
export function sportOf(w) {
  const t = String(w?.type || w?.sport || '').toLowerCase();
  if (/swim/.test(t)) return 'swim';
  if (/bike|ride|cycl/.test(t)) return 'bike';
  if (/run|walk|hike/.test(t)) return /walk|hike/.test(t) ? null : 'run';
  return null;
}
/** A Strava workout with a sport the board knows (manual ones never count). */
export const counts = (w) => !!sportOf(w) && !!(w?.strava_activity_id || w?.verified) && w?.completed !== false && !w?.flagged;
const startMs = (w) => Date.parse(w?.actual?.startUtc || w?.completedAt || `${w?.date}T12:00:00Z`);
const minutesOf = (w) => Math.round((w?.actual?.movingSec || 0) / 60) || Number(w?.actual?.durationMin) || Number(w?.durationMin) || 0;
const kmOf = (w) => Number(w?.actual?.distanceKm ?? w?.metrics?.distanceKm ?? w?.km ?? 0) || 0;
export const weighted = (w) => kmOf(w) * (WEIGHT[sportOf(w)] || 0);

/** The workouts between `from` and `to` (ms) that count, oldest first, as { at, sport, min, km, wkm }. */
export function countedIn(workouts, from, to) {
  return (workouts || []).filter(counts)
    .map((w) => ({ id: w.id, at: startMs(w), sport: sportOf(w), min: minutesOf(w), km: kmOf(w), wkm: weighted(w) }))
    .filter((w) => w.at >= from && w.at < to)
    .sort((a, b) => a.at - b.at);
}

/** Drops (move points) earned in the window: one per 20 minutes, at most 6 a workout (siege-cards.js). */
export function movesEarned(list) {
  let n = 0;
  for (const w of list) n += Math.min(RULES.movesPerDay, Math.floor(w.min / RULES.minPerMove));
  return n;
}

/** The sports this athlete may step on terrain for at `now`: done in the last 48 hours. */
export function access(list, now) {
  const since = now - RULES.accessHours * 3600e3;
  return new Set(list.filter((w) => w.at >= since && w.at <= now).map((w) => w.sport));
}
export function canEnter(board, c, r, sports) {
  const cell = cellAt(board, c, r);
  if (!cell) return false;
  if (cell.terrain === 'fort' || (board.mode === 'siege' && c === BOSS_HEX[0] && r === BOSS_HEX[1])) return false;
  const need = TERRAIN_SPORT[cell.terrain];
  return !need || sports.has(need);
}

/**
 * Where a piece can go with `points` moves: Map key -> { c, r, cost, path } (path: the hexes stepped on, in
 * order). Pieces block (`blocked`: a Set of keys), and so do roadblocks.
 */
export function reachable(board, from, points, sports, blocked = new Set()) {
  const out = new Map();
  const start = key(...from);
  const seen = new Map([[start, 0]]);
  const queue = [{ c: from[0], r: from[1], cost: 0, path: [] }];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.cost >= points) continue;
    for (const [c, r] of neighbours(cur.c, cur.r)) {
      const k = key(c, r);
      if (blocked.has(k) || !canEnter(board, c, r, sports)) continue;
      const cost = cur.cost + 1;
      if (seen.has(k) && seen.get(k) <= cost) continue;
      seen.set(k, cost);
      const path = [...cur.path, [c, r]];
      out.set(k, { c, r, cost, path });
      queue.push({ c, r, cost, path });
    }
  }
  return out;
}

// ---- the day's specials --------------------------------------------------------------------------------

const dayKey = (ms) => new Date(ms).toISOString().slice(0, 10);
/** The boss's stance on a day: one terrain (and its sport) ×1.2. */
export function stanceOf(bossId, ms) {
  const r = seeded(`stance:${bossId}:${dayKey(ms)}`)();
  return ['road', 'hill', 'water'][Math.floor(r * 3)];
}
/** The hexes the boss strikes at the end of a day (shown 12 hours before): never the camp, the arena or a fort. */
export function strikesOf(board, bossId, ms) {
  const rnd = seeded(`strike:${bossId}:${dayKey(ms)}`);
  const open = [...board.cells.values()].filter((x) => !['camp', 'arena', 'fort'].includes(x.terrain));
  const out = [];
  while (out.length < RULES.strikes && open.length) out.push(open.splice(Math.floor(rnd() * open.length), 1)[0]);
  return out.map((x) => [x.c, x.r]);
}

/** The siege's weekend: Friday 00:00 to Sunday 23:59:59 UTC around `ms` ({ start, end, live }). */
export function siegeWindow(ms) {
  const d = new Date(ms); const dow = d.getUTCDay();   // 0 Sun … 5 Fri, 6 Sat
  const back = dow === 5 ? 0 : dow === 6 ? 1 : dow === 0 ? 2 : -(5 - dow);
  const start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - back);
  const end = start + 3 * 864e5;
  return { start, end, live: ms >= start && ms < end };
}
/** Club Wars: Monday 00:00 to Thursday 23:59:59 UTC. */
export function warWindow(ms) {
  const d = new Date(ms); const dow = (d.getUTCDay() + 6) % 7;   // 0 Mon … 6 Sun
  const start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - (dow <= 3 ? dow : dow - 7));
  const end = start + 4 * 864e5;
  return { start, end, live: ms >= start && ms < end };
}

// ---- formations (the club's strategy) ------------------------------------------------------------------

/**
 * Drafts: lines of 2–4 pieces in one column heading for the boss (consecutive rows), whose last workouts were
 * the same sport within 12 hours of each other. Returns [{ leader, riders: [ids] }].
 */
export function drafts(pieces) {
  const byCol = new Map();
  for (const p of pieces) if (p.last) (byCol.get(p.c) || byCol.set(p.c, []).get(p.c)).push(p);
  const out = [];
  for (const col of byCol.values()) {
    col.sort((a, b) => a.r - b.r);   // the one nearest the boss leads
    let run = [col[0]];
    const flush = () => { if (run.length >= 2) out.push({ leader: run[0].id, riders: run.slice(1, 4).map((p) => p.id) }); };
    for (let i = 1; i < col.length; i++) {
      const p = col[i]; const prev = run[run.length - 1];
      const ok = p.r === prev.r + 1 && p.last.sport === run[0].last.sport && Math.abs(p.last.at - run[0].last.at) <= RULES.draftHours * 3600e3;
      if (ok) run.push(p); else { flush(); run = [p]; }
    }
    flush();
  }
  return out;
}
/** Relay triangles: three pieces all touching, whose last workouts were a swim, a ride and a run. */
export function relays(pieces) {
  const out = [];
  const touch = (a, b) => distance([a.c, a.r], [b.c, b.r]) === 1;
  for (let i = 0; i < pieces.length; i++) for (let j = i + 1; j < pieces.length; j++) for (let k = j + 1; k < pieces.length; k++) {
    const t = [pieces[i], pieces[j], pieces[k]];
    if (!t.every((p) => p.last)) continue;
    if (!touch(t[0], t[1]) || !touch(t[1], t[2]) || !touch(t[0], t[2])) continue;
    if (new Set(t.map((p) => p.last.sport)).size === 3) out.push(t.map((p) => p.id));
  }
  return out;
}
/** Did 3 or more of the club start a workout within 90 minutes of this one? */
export function clubHour(starts, at) {
  return starts.filter((s) => Math.abs(s - at) <= RULES.clubHourMin * 60e3).length >= RULES.clubHourPeople;
}

// ---- damage ----------------------------------------------------------------------------------------------

/**
 * One workout's hit. ctx:
 *   piece { c, r }, sport, wkm             where it stands, the workout's sport and weighted km
 *   board, boss { sport (weakness) }, stance (terrain)
 *   drafting (behind a leader), relay, nearAid (within 2 of a held aid), clubHour, breakaway, flags (war)
 *   onAid (the piece holds an aid station: half damage), bonked (half), shieldUp (non-weak sport half)
 * Returns { dmg, base, bonuses: [{ id, pct }], bonusPct (capped), mult }. The bonuses are listed in the order
 * they fly in on screen.
 */
export function hit(ctx) {
  const { piece, sport, wkm, board } = ctx;
  const bonuses = [];
  const depth = depthOf(piece.r);
  if (board.mode === 'siege' && depth > 1) bonuses.push({ id: 'depth', pct: RULES.depthStep * (depth - 1) });
  // the weak spot card (siege-cards.js) makes any sport count as the boss's weak one
  const weak = !!ctx.boss && (ctx.weakSpot || (ctx.boss.sport && sportMatches(ctx.boss.sport, sport)));
  if (weak) bonuses.push({ id: 'weakness', pct: RULES.weakness });
  if (ctx.stance && TERRAIN_SPORT[ctx.stance] === sport) bonuses.push({ id: 'stance', pct: RULES.stance });
  if (ctx.drafting) bonuses.push({ id: 'draft', pct: RULES.draft });
  if (ctx.relay) bonuses.push({ id: 'relay', pct: RULES.relay });
  if (ctx.nearAid) bonuses.push({ id: 'aid', pct: RULES.aidNear });
  if (ctx.clubHour) bonuses.push({ id: 'clubHour', pct: RULES.clubHour });
  if (ctx.breakaway) bonuses.push({ id: 'breakaway', pct: RULES.breakaway });
  if (ctx.flags) bonuses.push({ id: 'flag', pct: RULES.flag * ctx.flags });
  const sum = bonuses.reduce((s, b) => s + b.pct, 0);
  const bonusPct = Math.min(CAP, sum);
  let mult = 1 + bonusPct;
  if (ctx.onAid) mult *= 0.5;
  if (ctx.bonked) mult *= 0.5;
  if (ctx.shieldUp && !weak) mult *= 0.5;
  return { dmg: round1(wkm * mult), base: round1(wkm), bonuses, bonusPct, capped: sum > CAP, mult };
}
const round1 = (x) => Math.round(x * 10) / 10;
// a boss's weakness is its own sport; a triathlete or hybrid boss is weak to none
function sportMatches(bossSport, sport) {
  return ({ running: 'run', cycling: 'bike', swimming: 'swim' })[bossSport] === sport;
}

export const bossHp = (members) => Math.max(3, members) * RULES.hpPerMember;

/**
 * Take a hit off the boss: { hp, taken, shield } after it. The shield goes up at half HP and stays until
 * `shieldKm` weighted km of the weak sport has hit it; the last 10% only falls to a piece on the arena ring.
 */
export function applyHit(state, h, { onRing = false, weak = false } = {}) {
  const max = state.max;
  let hp = state.hp;
  let shieldUp = state.shieldUp ?? false;
  let shieldLeft = state.shieldLeft ?? RULES.shieldKm;
  let dmg = h.dmg;
  const floor = onRing ? 0 : max * RULES.finishShare;
  dmg = Math.max(0, Math.min(dmg, hp - floor));
  hp = round1(hp - dmg);
  if (shieldUp && weak) { shieldLeft = Math.max(0, shieldLeft - h.base); if (shieldLeft === 0) shieldUp = false; }
  if (!state.shieldBroken && !shieldUp && state.hp > max * RULES.shieldAt && hp <= max * RULES.shieldAt) { shieldUp = true; shieldLeft = RULES.shieldKm; }
  return { ...state, hp, taken: round1(dmg), shieldUp, shieldLeft, shieldBroken: state.shieldBroken || (state.shieldUp && !shieldUp) };
}

// ---- Club Wars ----------------------------------------------------------------------------------------

/** Can `a` push `b` back one hex? Only if a's last 24 hours weighed more. */
export const canPush = (aKm24, bKm24) => aKm24 > bKm24;
/** What the defenders in their own two home rows take off the damage to their fort. */
export function defence(pieces, side) {
  const home = side === 'home' ? [ROWS - 1, ROWS - 2] : [0, 1];
  const n = pieces.filter((p) => home.includes(p.r)).length;
  return Math.min(RULES.defendMax, n * RULES.defendPer);
}
/** The hexes a club can see: within 2 of any of its pieces (and its own half). */
export function visible(pieces, side) {
  const out = new Set();
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
    const own = side === 'home' ? r >= 4 : r <= 2;
    if (own || pieces.some((p) => distance([p.c, p.r], [c, r]) <= RULES.fogRange)) out.add(key(c, r));
  }
  return out;
}
/** Flags held: flag hexes with one of your pieces on them. */
export const flagsHeld = (board, pieces) => pieces.filter((p) => cellAt(board, p.c, p.r)?.terrain === 'flag').length;
/** A fort's HP: what the other club is expected to do in four days (members × their recent daily weighted km × 4). */
export const fortHp = (members, avgDayKm) => Math.max(40, Math.round(members * Math.max(3, avgDayKm) * 4));
