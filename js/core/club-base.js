// club-base.js: the club as the base (0083_club_base.sql). Pure: no DOM, no clock.
//
// A club has a bank, a level and things it owns:
//   - SHARE_BP of every coin a member earns from training or play goes to the bank on its own (the player keeps the
//     rest), and anyone can give more. Leaders and co-leaders spend it.
//   - Ten levels, bought from the bank at once. The level is the statue that stands in the club, how much of the floor
//     is open (24, 36 or 48 tiles from the top corner), how many walls it can build and the level its machines are at.
//   - Its machines, decor, furniture and floors are bought once, by the club, and belong to it.
// The server holds the same numbers (club_base_rules(), written by tools/club-base-sql.mjs).

import { ESSENTIALS, DECOR, FLOORS, FREE_FLOORS } from './base-shop.js';
import { CLUB_DIVIDERS, PLACEABLES, placeableById } from './placement.js';
import { maxLevel, levelItem } from './item-levels.js';
import { COUNTERS } from './club-buffs.js';
import { PETS } from './club-pets.js';

export const MAX_LEVEL = 10;
/** The club's part of the coins its members earn, in basis points. */
export const SHARE_BP = 2000;
/** What each level costs the bank (LEVEL_COST[n]: from n - 1 to n). */
export const LEVEL_COST = [0, 0, 500, 1200, 2500, 4000, 6000, 9000, 12000, 16000, 22000];
/** The most one player can give in a week (Monday to Sunday, UTC): nobody buys a club's way up alone. */
/** Hours the builders take for each level (LEVEL_HOURS[n]: from n - 1 to n); the room keeps its old level till then. */
export const LEVEL_HOURS = [0, 0, 1, 2, 4, 8, 12, 16, 24, 36, 48];
export const hoursOf = (level) => (level > 1 && level <= MAX_LEVEL ? LEVEL_HOURS[level] : 0);
export const GIVE_WEEK = 5000;
export const GIVE_STEPS = [50, 100, 250, 500, 1000];

const lvl = (n) => Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number(n)) || 1));
/** How many tiles of the floor are open at a level, each way, from the top corner. */
export const sizeOf = (level) => (lvl(level) >= 7 ? 48 : lvl(level) >= 4 ? 36 : 24);
export const costOf = (level) => (level > 1 && level <= MAX_LEVEL ? LEVEL_COST[level] : null);
/** The lowest level whose open floor holds this many tiles. */
export const levelForSize = (tiles) => (tiles > 36 ? 7 : tiles > 24 ? 4 : 1);

/** A club's part of one amount earned. */
export const cutOf = (coins) => (coins > 0 ? Math.floor((coins * SHARE_BP) / 10000) : 0);

/**
 * What every club has for nothing, and from which level: the statue, the two counters, the board, the chess table, the
 * False start line, and a treadmill and a bike to train on.
 */
export const GIVEN = {
  'hall-statue': 1, 'mission-board-locker': 1, 'clan-chess-table': 1, 'start-blocks': 1, treadmill: 1, 'smart-bike': 1,
  ...Object.fromEntries(Object.entries(COUNTERS).map(([id, c]) => [id, c.level])),
};
/** Where the given things stand until somebody moves them, inside the smallest floor. */
const SPOTS = {
  'hall-statue': [9, 8], 'mission-board-locker': [5, 1], 'clan-chess-table': [3, 14], 'start-blocks': [19, 14],
  treadmill: [16, 2], 'smart-bike': [20, 2], 'gel-stand': [1, 5], 'coffee-shop': [1, 9],
};
/** What tapping one of them opens, when it isn't what placement.js says. */
const OPENS = { 'hall-statue': 'level', 'mission-board-locker': 'whiteboard', 'clan-chess-table': 'chess', 'start-blocks': 'falsestart' };

/** Furniture is priced by the floor it takes, to the nearest 10. */
const byFloor = (w, h) => Math.round((80 + 25 * w * h) / 10) * 10;
const FLOOR_PRICE = 1000;
const NO_SALE = ['showcase', 'start-blocks', 'clan-chess-table'];

/** Everything the club can buy, in the shop's order: { id, group, level, cost }. */
export const CLUB_SHOP = [
  ...ESSENTIALS.filter((e) => e.cost && !NO_SALE.includes(e.id)).map((e) => ({ id: e.id, group: 'machines', level: e.level, cost: e.cost })),
  ...PLACEABLES.filter((p) => /^clan-/.test(p.id) && !NO_SALE.includes(p.id)).map((p) => ({ id: p.id, group: 'lounge', level: 1, cost: byFloor(p.w, p.h) })),
  ...CLUB_DIVIDERS.map(([id, w, h]) => ({ id, group: 'lounge', level: 1, cost: byFloor(w, h) })),
  ...DECOR.filter((d) => !NO_SALE.includes(d.id)).map((d) => ({ id: d.id, group: 'decor', level: 1, cost: d.cost })),
  { id: 'club-trophy-shelf', group: 'lounge', level: 1, cost: byFloor(3, 1) },
  { id: 'club-news-table', group: 'lounge', level: 2, cost: 400 },
  { id: 'club-photo-wall', group: 'lounge', level: 2, cost: 500 },
  ...PETS.map((p) => ({ id: p.house, group: 'pets', level: p.level, cost: p.cost })),
  ...FLOORS.map((f) => ({ id: f.id, mat: f.mat, group: 'floors', level: 1, cost: FLOOR_PRICE })),
];
export const SHOP_GROUPS = ['machines', 'lounge', 'pets', 'decor', 'floors'];
const BY_ID = new Map(CLUB_SHOP.map((x) => [x.id, x]));
export const shopItem = (id) => BY_ID.get(id) || null;

/** Why the club can't buy it, as the server says it, or null. `owned`: ids the club has. */
export function whyNotBuy({ id, level, coins, owned = [], lead = true }) {
  const it = shopItem(id);
  if (!it) return 'club:unknown_item';
  if (!lead) return 'club:not_leader';
  if (owned.includes(id)) return 'club:owned';
  if (lvl(level) < it.level) return 'club:level_low';
  if (!(coins >= it.cost)) return 'club:bank_low';
  return null;
}
/** Why the club can't go up a level, or null. */
export function whyNotLevel({ level, coins, lead = true, build = null }) {
  const cost = costOf(lvl(level) + 1);
  if (!cost) return 'club:top';
  if (build) return 'club:building';
  if (!lead) return 'club:not_leader';
  return coins >= cost ? null : 'club:bank_low';
}

/** Does the club have this to put in its room? */
export const clubHas = (id, owned, level) => (GIVEN[id] ? GIVEN[id] <= lvl(level) : owned.includes(id));
/** Can the club paint with this floor? */
export const clubHasFloor = (mat, owned) => FREE_FLOORS.includes(mat) || owned.includes(`floor-${mat}`);

/** The items of a club's room, as placement.js places them. What's bought waits in the stash until it's set down. */
export function clubPlaceables(owned, level) {
  const n = lvl(level);
  return PLACEABLES.filter((p) => clubHas(p.id, owned, n)).map((p) => ({
    ...p, home: 'club', stashFirst: !GIVEN[p.id], needsRoom: undefined, fixed: !!GIVEN[p.id], core: false, plot: false, town: false,
    ...(SPOTS[p.id] ? { spot: SPOTS[p.id] } : {}), ...(OPENS[p.id] ? { opens: OPENS[p.id] } : {}),
    // the club's whiteboard: its own picture, big enough to find (the small mission board was easy to miss)
    ...(p.id === 'mission-board-locker' ? { art: () => 'icons/Items/club-whiteboard.webp', w: 3, h: 2, fit: 0.95, fitB: 0.95, club: true, grow: 0, faces: undefined } : {}),
  }));
}
/** What a new level opens, for its card: { size (when the floor grows), items: [ids] }. */
export function opensAt(level) {
  const n = lvl(level);
  return {
    size: sizeOf(n) !== sizeOf(n - 1) ? sizeOf(n) : null,
    items: [...Object.keys(GIVEN).filter((id) => GIVEN[id] === n && n > 1), ...CLUB_SHOP.filter((x) => x.level === n && n > 1).map((x) => x.id)],
  };
}
/** The level a levelled machine is drawn at: they all grow with the club (item-levels.js maxLevel). */
export function machineLevel(id, level) {
  const r = levelItem(id);
  return r ? Math.max(1, Math.min(maxLevel(id), lvl(level) - r[3] + 1)) : 1;
}
/** The gel stand's and the coffee shop's picture (1 to 6): a step every other level from the one that opens it. */
export const counterTier = (id, level) => Math.max(1, Math.min(6, 1 + Math.floor((lvl(level) - COUNTERS[id].level) * (id === 'gel-stand' ? 0.72 : 1))));

/** The most a thing reaches from the top corner: the floor a room needs (for the level an old club starts at). */
export function reach({ items = {}, floor = {}, walls = {} }) {
  let n = 0;
  for (const [id, p] of Object.entries(items)) {
    const it = placeableById(id); const w = it?.w || 1; const h = it?.h || 1; const turn = p.face === 'b' || p.face === 'd';
    n = Math.max(n, p.u + (turn ? h : w), p.v + (turn ? w : h));
  }
  for (const k of [...Object.keys(floor), ...Object.keys(walls)]) { const [u, v] = k.split(',').map(Number); n = Math.max(n, u + 1, v + 1); }
  return n;
}

/** The rules as the server holds them (club_base_rules()). */
export const CLUB_BASE_RULES = {
  shareBp: SHARE_BP, levelCost: LEVEL_COST, giveWeek: GIVE_WEEK, given: GIVEN, freeFloors: FREE_FLOORS,
  shop: Object.fromEntries(CLUB_SHOP.map((x) => [x.id, [x.level, x.cost]])),
};
/** Every footprint facing a, for the one-time start level (0083). */
export const FOOTPRINTS = Object.fromEntries(PLACEABLES.map((p) => [p.id, [p.w, p.h]]));
