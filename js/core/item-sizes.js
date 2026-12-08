// item-sizes.js: each item's footprint on the base, in tiles, facing a: { id: [w, h] }.
//
// Set by hand with the size editor (testers: pick an item up on the base, tap Size, then "Copy all
// sizes") and pasted here. An item not listed keeps the size placement.js gives it (its drawn size
// plus GROW). Its picture is sized by its footprint, so it grows and shrinks with it.
//
// The levelled items (item-levels.js) start at the size measured from their Tripo models, without
// GROW: grown, the sauna took 4 x 4 and the pool 5 x 8 of the 16 x 16 plot.

import { LEVEL_ITEMS } from './item-levels.js';

export const ITEM_SIZES = {
  // (not the treadmill: the 3D runner on its belt is set for its 3 x 4, placement.js RUNNER)
  ...Object.fromEntries(LEVEL_ITEMS.filter(([id]) => id !== 'treadmill').map(([id, w, h]) => [id, [w, h]])),
  // drawn bigger than measured, to stand well against the gym's wall (placement.js TOWN_FIT)
  'ice-bath': [3, 4], 'massage-table': [3, 4], sauna: [4, 4],
};

// ---- the editor's sizes on this device (testers), on top of the ones above ----------------------

const KEY = 'moske-item-sizes';
export function localSizes() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
export function saveLocalSizes(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* blocked */ } }
