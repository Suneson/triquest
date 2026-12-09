// item-sizes.js: each item's footprint on the base, in tiles, facing a: { id: [w, h] }.
//
// Set by hand with the size editor (testers: pick an item up on the base, tap Size, then "Copy all
// sizes") and pasted here. An item not listed keeps the size placement.js gives it (its drawn size
// plus GROW). Its picture is sized by its footprint, so it grows and shrinks with it.
//
// The levelled items (item-levels.js) start at the size measured from their Tripo models, without
// GROW: grown, the sauna took 4 x 4 and the pool 5 x 8 of the 16 x 16 plot.

import { LEVEL_ITEMS } from './item-levels.js';

/**
 * The gym's items by the floor their pictures really cover (8 Dec, every picture measured on the grid): { id: [w, h,
 * how much of it the picture fills] }. No picture reaches over a neighbour's tiles.
 */
export const GYM_SIZES = {
  'pool': [5, 9, 0.99], 'ice-bath': [4, 4, 0.96], 'hot-tub': [4, 6, 1.00], 'massage-table': [4, 4, 0.96], 'sauna': [4, 5, 1.00],
  'float-pod': [4, 5, 0.97], 'contrast-plunge': [4, 7, 0.97], 'hydro-treadmill': [6, 3, 0.98], 'cryo': [4, 4, 0.99], 'hyperbaric': [5, 4, 0.94],
  'antigrav-treadmill': [4, 4, 0.99], 'boots': [2, 3, 1.00], 'hall-statue': [5, 5, 0.93], 'treadmill': [3, 5, 0.99], 'smart-bike': [3, 5, 0.99],
  'lockers-t1': [6, 2, 1.00], 'lockers-t2': [6, 2, 1.00], 'drinks-fridge': [3, 2, 1.00], 'trophy-cabinet-t1': [4, 3, 1.00], 'trophy-cabinet-t2': [5, 3, 0.91],
  'dumbbell-rack': [6, 3, 0.89], 'punching-bag': [4, 4, 0.97], 'rowing-machine': [3, 7, 0.91], 'race-podium': [6, 2, 0.99], 'shoe-rack': [3, 2, 1.00],
  'bike-workstand': [4, 2, 0.98], 'start-block': [4, 3, 0.91], 'kickboards': [2, 3, 0.90], 'watch-dock': [2, 3, 0.90], 'pool-bench': [2, 3, 1.00],
  'podium': [2, 5, 0.96], 'room-pantry': [4, 2, 0.93], 'room-smoothie-bar': [5, 2, 0.97], 'pool-shower': [3, 2, 1.00], 'finish-arch': [3, 9, 0.94],
};

export const ITEM_SIZES = {
  ...Object.fromEntries(LEVEL_ITEMS.map(([id, w, h]) => [id, [w, h]])),
  ...Object.fromEntries(Object.entries(GYM_SIZES).map(([id, [w, h]]) => [id, [w, h]])),
};

// ---- the editor's sizes on this device (testers), on top of the ones above ----------------------

const KEY = 'moske-item-sizes';
export function localSizes() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
export function saveLocalSizes(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* blocked */ } }
