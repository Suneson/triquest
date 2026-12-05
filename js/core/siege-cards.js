// siege-cards.js: the board's drops economy (docs/SIEGE-DROPS.md). Pure: no DOM, no clock of its own.
//
// Drops are the board's one currency. A workout gives one per 20 minutes of moving, at most 6 a workout, and
// they pile up over the window. They pay for a hex (1), a tactic card (0-4), a special from the battle's shop
// (5-8) and Club Wars wagers. Your hand is 3 cards and a peek at the next, cycling through your deck like a card
// battle's: the card you play goes to the back.
//
// The Siege's boss is guarded: a bot on each arena ring hex. A guard blocks its hex till it's broken; a hit picks
// its target (a guard or the boss), and what a guard didn't need spills on to the boss. Damage the boss couldn't
// take (his last 10% falls only from the ring) is banked for your next hit.
//
// Club Wars pushes are sealed wagers: stand next to a rival and lock in some drops; they have 8 hours to lock in
// theirs. The higher pushes through (a tie stays put); both pay what they bet; no answer and you're through for 1.

import { neighbours, BOSS_HEX, inBoard, key } from './siege.js';

export const DROP_MIN = 20;          // minutes of moving a drop
export const DROPS_PER_WORKOUT = 6;
export const HAND = 3;
export const WAGER_HOURS = 8;
export const GUARD_SHARE = 0.06;     // each guard's HP, a share of the boss's
export const SECOND_WIND = 2;

/** Drops one workout gives: one per 20 minutes, at most 6. */
export const dropsOf = (w) => Math.min(DROPS_PER_WORKOUT, Math.floor((Number(w?.min) || 0) / DROP_MIN));
/** Drops earned by a window's workouts. */
export const dropsEarned = (list) => (list || []).reduce((s, w) => s + dropsOf(w), 0);

/**
 * The tactic cards: cost in drops, where they're played (siege, war) and what they're played on:
 *   none   just played          self  your athlete      mate  a teammate (yourself too, for shield)
 *   hex    an empty hex          foe   a rival next to you
 */
export const CARDS = {
  sprint: { cost: 1, modes: ['siege', 'war'], on: 'none' },        // your next move covers 2 hexes for 1 drop
  shield: { cost: 2, modes: ['siege', 'war'], on: 'mate' },        // siege: tonight's strike misses them; war: no pushes for 24 h
  rally: { cost: 3, modes: ['siege', 'war'], on: 'none' },         // teammates within 2: +10% on their next hit
  baton: { cost: 2, modes: ['siege', 'war'], on: 'mate' },         // give a teammate 2 of your drops
  'aid-drop': { cost: 2, modes: ['siege', 'war'], on: 'hex' },     // an aid station on an empty hex till midnight
  'weak-spot': { cost: 2, modes: ['siege'], on: 'none' },          // your next hit counts as the boss's weak sport
  'draft-line': { cost: 2, modes: ['siege'], on: 'none' },         // the draft bonus doubled for the line behind you today
  'second-wind': { cost: 0, modes: ['siege', 'war'], on: 'none' }, // 2 drops back, once a day
  'ring-entry': { cost: 4, modes: ['siege'], on: 'hex' },          // onto a free ring hex up to 2 away, any terrain between
  'fort-wall': { cost: 3, modes: ['war'], on: 'none' },            // your fort takes 20% less from their next 3 hits
  scout: { cost: 1, modes: ['war'], on: 'none' },                  // see 3 hexes round you till midnight
  shove: { cost: 2, modes: ['war'], on: 'foe' },                   // push a rival next to you back, no wager
  'flag-grab': { cost: 3, modes: ['war'], on: 'hex' },             // onto a flag next to you, any terrain (its holder pushed back)
};
export const RALLY = 0.10;
export const FORT_WALL = { cut: 0.2, hits: 3 };

/** The battle shop's specials: dear, for this fight only. Two are on offer each battle (shopOf). */
export const SPECIALS = {
  overdrive: { cost: 6, modes: ['siege', 'war'], on: 'none' },   // your next hit ×1.5 (past the +60% cap)
  'guard-breaker': { cost: 7, modes: ['siege'], on: 'none' },    // breaks the guard with the least HP left
  'storm-call': { cost: 8, modes: ['siege'], on: 'none' },       // tonight's strikes all miss the club
  'siege-tower': { cost: 8, modes: ['war'], on: 'none' },        // your next hit ignores their defence and wall
  'double-time': { cost: 5, modes: ['siege', 'war'], on: 'none' }, // your next 3 hexes cost nothing
};
export const OVERDRIVE = 1.5;

/** The deck for a mode: every card that's played there, in a fixed order (the owner's levels come later). */
export const deckFor = (mode) => Object.keys(CARDS).filter((id) => CARDS[id].modes.includes(mode));

// a small seeded random (mulberry32), as siege.js's
function seeded(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let s = h >>> 0;
  return () => { s += 0x6D2B79F5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Your deck shuffled for one board (the same each time you open it): the queue your hand is dealt from. */
export function queueFor(mode, seed) {
  const rnd = seeded(`deck:${mode}:${seed}`);
  const q = deckFor(mode);
  for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
  return q;
}
/** The hand (3) and the next card, from the queue. */
export const handOf = (queue) => ({ hand: queue.slice(0, HAND), next: queue[HAND] || null });
/** Play a card: it goes to the back, the next one takes its slot. */
export function cycle(queue, id) {
  const i = queue.indexOf(id);
  if (i < 0 || i >= HAND) return queue;
  const rest = queue.filter((_, k) => k !== i);
  // the next card steps into the played card's slot, so the other two stay where they are
  const out = [...rest.slice(0, HAND - 1)];
  out.splice(i, 0, rest[HAND - 1]);
  return [...out, ...rest.slice(HAND), id].filter(Boolean);
}

/** The battle's two specials (the same for the whole club): seeded by the board. */
export function shopOf(mode, seed) {
  const pool = Object.keys(SPECIALS).filter((id) => SPECIALS[id].modes.includes(mode));
  const rnd = seeded(`shop:${mode}:${seed}`);
  const out = [];
  while (out.length < 2 && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  return out;
}

// ---- the boss's guards -----------------------------------------------------------------------------------

/** The arena ring hexes, each with a guard at the start: { 'c,r': hp }. */
export function guardsFor(maxHp) {
  const hp = Math.max(4, Math.round(maxHp * GUARD_SHARE));
  return Object.fromEntries(neighbours(...BOSS_HEX).map(([c, r]) => [key(c, r), hp]));
}
/** The hexes a standing guard blocks. */
export const guardBlocks = (guards) => Object.entries(guards || {}).filter(([, hp]) => hp > 0).map(([k]) => k);

/**
 * A hit on a target: { guards, toBoss, broke } after it. On a guard, what it didn't need goes on to the boss.
 * target: 'boss' or a guard's 'c,r'.
 */
export function hitTarget(guards, target, dmg) {
  const g = { ...(guards || {}) };
  if (target === 'boss' || !(g[target] > 0)) return { guards: g, toBoss: dmg, broke: null, onGuard: 0 };
  const onGuard = Math.min(g[target], dmg);
  g[target] = Math.round((g[target] - onGuard) * 10) / 10;
  return { guards: g, toBoss: Math.round((dmg - onGuard) * 10) / 10, broke: g[target] <= 0 ? target : null, onGuard };
}
/** The guard with the least HP left (the guard breaker's). */
export const weakestGuard = (guards) => Object.entries(guards || {}).filter(([, hp]) => hp > 0).sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]))[0]?.[0] || null;

// ---- Club Wars wagers ------------------------------------------------------------------------------------

/**
 * A wager settled: 'through' (the challenger pushes the rival back and takes their hex) or 'held'.
 * answer: the rival's stake, or null if they let the 8 hours run out (then the challenger pays 1, not their stake).
 */
export function settleWager(stake, answer) {
  if (answer == null) return { result: 'through', paid: 1 };
  return { result: stake > answer ? 'through' : 'held', paid: stake };
}
export const wagerDue = (madeAt) => madeAt + WAGER_HOURS * 3600e3;

/** Where a card can be played on the board (hexes as 'c,r'), for the ones played on a hex. */
export function cardHexes(id, { board, at, taken = new Set(), guards = {} }) {
  const out = [];
  for (const cell of board.cells.values()) {
    const k = key(cell.c, cell.r);
    if (taken.has(k)) continue;
    if (id === 'aid-drop' && !['arena', 'camp', 'fort', 'aid'].includes(cell.terrain)) out.push(k);
    if (id === 'ring-entry' && cell.terrain === 'arena' && !(cell.c === BOSS_HEX[0] && cell.r === BOSS_HEX[1]) && !(guards[k] > 0) && hexDist(at, [cell.c, cell.r]) <= 2) out.push(k);
    if (id === 'flag-grab' && cell.terrain === 'flag' && hexDist(at, [cell.c, cell.r]) === 1) out.push(k);
  }
  return out;
}
const cube = (c, r) => { const z = r - (c - (c & 1)) / 2; return [c, -c - z, z]; };
function hexDist(a, b) {
  const [ax, ay, az] = cube(a[0], a[1]); const [bx, by, bz] = cube(b[0], b[1]);
  return Math.max(Math.abs(ax - bx), Math.abs(ay - by), Math.abs(az - bz));
}
export { inBoard };
