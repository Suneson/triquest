// base-shop.js: what the shop sells for the base (docs/SHOP.md). Pure.
//
// Two kinds. Essentials (machines to train and recover on) are always for sale once your base's level (the champion
// statue, jobs.js HALL) unlocks them; you set them down and a builder upgrades them later (jobs.js ITEM_UNLOCKS).
// Decor turns over: PER_DAY pieces a day, the same for everyone, at midnight UTC.
// The server sells them (buy_base_item, 0060) and holds the same lists (base_shop_rules(); tests/base-shop-sql.test.js).

import { LEVEL_ITEMS } from './item-levels.js';
import { diffDays } from './dates.js';

/** What an essential costs, by the base level that unlocks it. */
const BUILD_COST = { 1: 300, 2: 500, 3: 800, 4: 1200, 5: 1700, 6: 2300, 7: 3000, 8: 3800, 9: 4700, 10: 6000 };
/** The trophy showcase (showcase.js): everyone's to buy from the start. */
const SHOWCASE_COST = 600;
/** In the shop's order: train first, then recover. The treadmill is everyone's, so it's never sold. */
export const ESSENTIALS = [
  ['treadmill', 1, 'train'], ['pool', 1, 'train'], ['kettlebell-set', 1, 'train'], ['dumbbell-rack', 2, 'train'],
  ['punching-bag', 2, 'train'], ['rowing-machine', 3, 'train'],
  ...LEVEL_ITEMS.filter((r) => r[4] === 'machine' && !/treadmill/.test(r[0])).map((r) => [r[0], r[3], 'recover']),
  ...LEVEL_ITEMS.filter((r) => r[4] === 'machine' && /treadmill/.test(r[0])).map((r) => [r[0], r[3], 'train']),
  ['showcase', 1, 'show'],
].map(([id, level, group]) => ({ id, level, group, cost: id === 'treadmill' ? 0 : id === 'showcase' ? SHOWCASE_COST : BUILD_COST[level] }));
export const essentialById = (id) => ESSENTIALS.find((e) => e.id === id) || null;

/** The decor, in the order it comes round. Append only. */
export const DECOR = [
  ['drinks-fridge', 260], ['cone-stack', 120], ['shoe-rack', 180], ['hydration-table', 160],
  ['lockers-t1', 300], ['hurdles', 200], ['pool-bench', 220], ['watch-dock', 320],
  ['trophy-cabinet-t1', 400], ['agility-ladder', 160], ['towel-cart', 200], ['bike-workstand', 260],
  ['start-blocks', 200], ['room-smoothie-bar', 600], ['kickboards', 140], ['pool-shower', 340],
  ['run-pace-clock', 360], ['shoe-wall', 280], ['buoy-bin', 140], ['lockers-t2', 520],
  ['pool-start-block', 200], ['water-fountain', 700], ['fins-rack', 180], ['room-pantry', 420],
  ['diving-board', 480], ['trophy-cabinet-t2', 900], ['pool-pace-clock', 340], ['podium', 800],
  ['finish-arch', 1200],
].map(([id, cost]) => ({ id, cost }));
export const DECOR_SINCE = '2026-12-07';
export const PER_DAY = 4;

/** The decor on sale on a UTC day. */
export function decorFor(day) {
  const n = DECOR.length; const k = Math.max(0, diffDays(day, DECOR_SINCE)) * PER_DAY;
  return Array.from({ length: PER_DAY }, (_, i) => DECOR[(k + i) % n]);
}
/**
 * Floors (floor-paint.js): five to start with are everyone's, the rest are sold one a day, FLOOR_COST each, in
 * this order. Append only. Bought, a floor is an inventory row `floor-<material>`.
 */
export const FREE_FLOORS = ['gym-mat', 'hall-wood', 'polished-concrete', 'club-parquet', 'club-carpet'];
export const FLOOR_COST = 2000;
export const FLOORS = ['locker-tiles', 'spa-mosaic', 'carpet-runner', 'club-terrazzo', 'stone-paving', 'pool-deck', 'slate',
  'club-green-carpet', 'composite-deck', 'rubber-track', 'blue-track'].map((mat) => ({ id: `floor-${mat}`, mat, cost: FLOOR_COST, floor: true }));
/** The floor on sale on a UTC day. */
export const floorFor = (day) => FLOORS[Math.max(0, diffDays(day, DECOR_SINCE)) % FLOORS.length];
/** Can you paint with this material? */
export const hasFloor = (mat, inventory) => FREE_FLOORS.includes(mat) || (inventory || []).some((r) => r.item_id === `floor-${mat}`);

export const baseShopItem = (id) => essentialById(id) || DECOR.find((d) => d.id === id) || FLOORS.find((f) => f.id === id) || null;

/** Why it can't be bought, as the server says it, or null. */
export function whyNotBase({ id, level, day, inventory, coins }) {
  const e = essentialById(id); const f = FLOORS.find((x) => x.id === id); const d = DECOR.find((x) => x.id === id) || f;
  if ((!e && !d) || e?.cost === 0) return 'gear:unknown_item';
  if (e && level < e.level) return 'gear:hall_low';
  if (f ? floorFor(day) !== f : d && !decorFor(day).includes(d)) return 'gear:not_today';
  if ((inventory || []).some((r) => r.item_id === id)) return 'gear:owned';
  if (coins < (e || d).cost) return 'gear:insufficient';
  return null;
}

/** The rules as the server holds them (base_shop_rules()). */
export const BASE_SHOP_RULES = {
  since: DECOR_SINCE, perDay: PER_DAY,
  build: Object.fromEntries(ESSENTIALS.filter((e) => e.cost).map((e) => [e.id, { coins: e.cost, level: e.level }])),
  decor: DECOR.map((d) => [d.id, d.cost]),
  floors: FLOORS.map((f) => [f.id, f.cost]),
};
