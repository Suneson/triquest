// placement.js — the unified compound and its item placement (docs/COMPOUND.md). Pure.
//
// The compound is the athlete's base: one painted isometric room per sport they
// train, plus the locker room, locked together on black. Every room has a
// floor grid of isometric tiles; items stand on tiles, take a footprint of
// whole tiles, and can't stand on walls, water or each other.
//
// Tiles are (u, v): u runs from the back corner of the floor towards the right
// corner, v from the back corner towards the left corner. A room's floor is
// measured as three corners in % of its (trimmed) art, so a tile maps to the
// art by an affine map (the floor is a parallelogram) and back again:
//
//   point(u, v) = back + (right - back) · u / cols + (left - back) · v / rows
//
// Nothing here touches the DOM; diorama-view.js draws it.

import { BUILDERS, builderId, hasBuilder } from './builders.js';
import { STALL_ITEMS } from './stall.js';
import { LEVEL_ITEMS, levelArt } from './item-levels.js';
import { SHOWCASE, showcaseSize } from './showcase.js';
import { ITEM_SIZES, GYM_SIZES } from './item-sizes.js';
import { CLUB_SIZES } from './club-sizes.js';
import { CLUB } from './club-art.js';

import { ROOM32 } from './room32-art.js';
import { VILLE } from './ville-art.js';

const ART = 'icons/Pixelart/NEW';

/** The disciplines that can have a room, in the order the compound fills them. */
export const DISCIPLINES = ['gym', 'pool', 'bike', 'run'];
/** The app's sport id for a room ('pool' is the swimming room). */
export const SPORT_OF = { gym: 'gym', pool: 'swim', bike: 'bike', run: 'run' };
export const ROOM_OF = { gym: 'gym', swim: 'pool', bike: 'bike', run: 'run' };

const floor = (back, right, left, cols = 8, rows = 8, blocked = []) => ({ back, right, left, cols, rows, blocked });

/**
 * Each room's floor (measured on the level-1 art; the levels share it):
 *   back/right/left  floor corners in % of the art (x, y)
 *   cols × rows      tiles along u × v
 *   blocked          [u0, v0, u1, v1) boxes nothing may stand on (the pool's water)
 * Each square room's floor is an 8 × 8 grid (the wide locker, two rooms long, 8 × 16).
 */
export const ROOM_GEOMETRY = {
  gym: floor([51, 37], [97, 64], [3, 64]),
  pool: floor([50, 36], [96, 62], [3, 63], 8, 8, [[4, 1, 8, 7]]),
  bike: floor([49, 39], [97, 67], [3, 67]),
  run: floor([51, 45], [96, 70], [5, 70]),
  'locker-square': floor([50, 37], [97, 63], [3, 63]),
  'locker-landscape': floor([69, 30], [98, 54], [2, 71], 8, 16),
};

/** Art size of each room shape (px of the exported WebP), for laying the compound out. */
export const ROOM_SIZE = {
  gym: [1100, 1052], pool: [1100, 991], bike: [1100, 1051], run: [1100, 1115],
  'locker-square': [1100, 995], 'locker-landscape': [2200, 1677],
};

// the 32 × 32 rooms (tools/cut-rooms-32.py): every level's picture is cut to the same frame, so one
// floor serves them all. `-big` is the ?rooms32=1 preview; `-32` the expanded room, and `-16` and
// `-16-tape` the same picture before it's fully expanded, with only the back corner usable and the
// rest taped off (`limit`: usable tiles). Tiles count from the back corner, so nothing moves when
// the tape does. `share` is the floor's width as a share of the roof slab's.
for (const [room, r] of Object.entries(ROOM32)) {
  const g = { ...floor(r.back, r.right, r.left, 32, 32, r.blocked), share: r.share };
  ROOM_GEOMETRY[`${room}-big`] = g;
  ROOM_SIZE[`${room}-big`] = r.size;
  Object.assign(ROOM_GEOMETRY, { [`${room}-32`]: g, [`${room}-16`]: { ...g, limit: 16 }, [`${room}-16-tape`]: { ...g, limit: 8 } });
  Object.assign(ROOM_SIZE, { [`${room}-32`]: r.size, [`${room}-16`]: r.size, [`${room}-16-tape`]: r.size });
}

// the base: the gym in the middle of the Ville (ville-art.js), its 48 x 48 floor the locker room's; and the club room,
// the open top floor of the club house (club-art.js). Their picture is the town itself (in tiles, diorama.js
// townEnv and clubEnv), so the floor is measured in % of the whole town.
for (const [geom, { world, floor: f, grid }] of [['plot-48', VILLE], ['club-48', CLUB]]) {
  const pct = ([x, y]) => [(x / world.w) * 100, (y / world.h) * 100];
  ROOM_GEOMETRY[geom] = { ...floor(pct(f.back), pct(f.right), pct(f.left), grid, grid, []), share: 1 };
  ROOM_SIZE[geom] = [world.w, world.h];
}

/**
 * A room's picture at a level (1–10), small enough for a list or a card: the half-size copy of its
 * 32 × 32 room (tools/room-mids.py). The old painted 8 × 8 rooms are gone; every room is this one.
 */
export function roomArt(room, level) {
  const n = Math.max(1, Math.min(10, Math.floor(Number(level)) || 1));
  return `${ART}/${room.toUpperCase()}/mid-${n}.webp`;
}

/** Disciplines as a clean list in compound order (unknown ones dropped, none → all four). */
export function normalizeDisciplines(list) {
  const set = new Set((list || []).map((d) => ROOM_OF[d] || d).filter((d) => DISCIPLINES.includes(d)));
  return set.size ? DISCIPLINES.filter((d) => set.has(d)) : [...DISCIPLINES];
}

/**
 * The compound for some disciplines: rows of rooms, each { room, geom, col,
 * span, landscape }. Columns are 1 (one sport) or 2.
 *   1 sport   the sport over a square locker
 *   2 sports  side by side over the landscape locker
 *   3 sports  a 2×2 grid, the square locker bottom-right
 *   4 sports  gym and pool, bike and run, then the landscape locker
 */
export function compoundLayout(disciplines) {
  const ds = normalizeDisciplines(disciplines);
  const sq = (room, col) => ({ room, geom: room, col, span: 1, landscape: false });
  const lockerSq = (col) => ({ room: 'locker', geom: 'locker-square', col, span: 1, landscape: false });
  const lockerWide = { room: 'locker', geom: 'locker-landscape', col: 0, span: 2, landscape: true };
  if (ds.length === 1) return { cols: 1, rows: [[sq(ds[0], 0)], [lockerSq(0)]] };
  if (ds.length === 2) return { cols: 2, rows: [[sq(ds[0], 0), sq(ds[1], 1)], [lockerWide]] };
  if (ds.length === 3) return { cols: 2, rows: [[sq(ds[0], 0), sq(ds[1], 1)], [sq(ds[2], 0), lockerSq(1)]] };
  return { cols: 2, rows: [[sq(ds[0], 0), sq(ds[1], 1)], [sq(ds[2], 0), sq(ds[3], 1)], [lockerWide]] };
}

/** Every room in a layout, flat, with its row index. */
export const roomsOf = (layout) => layout.rows.flatMap((row, r) => row.map((cell) => ({ ...cell, row: r })));

// ---- the floor grid ------------------------------------------------------------------

/** A point on the floor (fractional tiles) as % of the room's art: { x, y }. */
export function tileToPct(geomKey, u, v, ref = null) {
  const g = ROOM_GEOMETRY[geomKey];
  const [bx, by] = g.back; const [rx, ry] = g.right; const [lx, ly] = g.left;
  return {
    x: bx + (rx - bx) * (u / g.cols) + (lx - bx) * (v / g.rows),
    y: by + (ry - by) * (u / g.cols) + (ly - by) * (v / g.rows) - liftAt(g, ...(ref || [u, v])),
  };
}

/** How much higher a point of the floor is drawn (% of the art): a raised part's lift, else 0. `u, v` may be
 *  the middle of the box the point belongs to, so a corner on the raised part's edge goes with its box. */
/** How far the ground at tile (u, v) is raised, in % of the map's height (0 off the platform). */
export const liftPctAt = (geomKey, u, v) => liftAt(ROOM_GEOMETRY[geomKey], u, v);

function liftAt(g, u, v) {
  const r = g.raised;
  if (!r) return 0;
  const inside = ([u0, v0, u1, v1]) => u >= u0 && u <= u1 && v >= v0 && v <= v1;
  if (inside(r.top || r.box)) return r.lift;
  if (r.ramp && inside(r.ramp)) return r.lift * Math.max(0, Math.min(1, (r.ramp[3] - v) / (r.ramp[3] - r.ramp[1])));
  return 0;
}

/** % of the room's art back to fractional tiles: { u, v } (may fall outside the floor). */
export function pctToTile(geomKey, x, y) {
  const g = ROOM_GEOMETRY[geomKey];
  // a raised part first: the point, lowered by its lift, on that part's floor
  // (its top, rim included). A point over its back walls goes to the floor's back edge, and one on its front
  // walls (the ground there is under the platform) to its front edge: a finger that reaches past the floor's
  // edge still means the floor, never the lawn drawn behind or under it
  if (g.raised) {
    const r = g.raised;
    const [u0, v0, u1, v1] = r.top || r.box;
    const t = flatToTile(g, x, y + r.lift);
    const f = flatToTile(g, x, y);
    const onTop = t.u >= u0 - BACK_REACH && t.u <= u1 && t.v >= v0 - BACK_REACH && t.v <= v1;
    const onWall = f.u >= u0 && f.u <= u1 && f.v >= v0 && f.v <= v1;
    if (onTop || onWall) return { u: Math.min(u1, Math.max(u0, t.u)), v: Math.min(v1, Math.max(v0, t.v)), raised: true };
  }
  return flatToTile(g, x, y);
}

const BACK_REACH = 3;   // tiles past the raised floor's back edges still taken as its edge (its back walls)

function flatToTile(g, x, y) {
  const [bx, by] = g.back;
  const ux = (g.right[0] - bx) / g.cols; const uy = (g.right[1] - by) / g.cols;
  const vx = (g.left[0] - bx) / g.rows; const vy = (g.left[1] - by) / g.rows;
  const det = ux * vy - uy * vx;
  const dx = x - bx; const dy = y - by;
  return { u: (dx * vy - dy * vx) / det, v: (ux * dy - uy * dx) / det };
}

/** The four corners of a box of tiles (back, right, front, left) in % of the art. */
export function boxCorners(geomKey, u, v, w = 1, h = 1) {
  const mid = [u + w / 2, v + h / 2];
  return [tileToPct(geomKey, u, v, mid), tileToPct(geomKey, u + w, v, mid), tileToPct(geomKey, u + w, v + h, mid), tileToPct(geomKey, u, v + h, mid)];
}

// ---- items ----------------------------------------------------------------------------

/**
 * Things that stand in the compound. `w × h` tiles along u × v (not rotatable
 * yet). `gift`: everyone has one. `owned(inventory)`: has one when this says so.
 * `needsRoom`: only there while that room is in the compound. `art(o)`: the
 * picture, given { inventory, rider } (rider: the animated cyclist for your
 * level). `fit`: how much of the footprint the object's base covers (0.8
 * when not given), so it stands inside the blue lines. `spot`: where it's first set down,
 * when that's free (else the first free tile from the middle). `opens`: what
 * tapping it opens once it's picked up ('missions'). `runner3d`: the 3D runner
 * stands on it (the treadmill).
 */
// the items rendered from 3D models in Blender and repainted (docs/ITEMS-3D.md): each has two
// facings, `a` (its front down-left) and `b` (its front down-right, the item turned 90 degrees)
const ITEM3D = 'icons/Items';
/** A building being upgraded by a builder: the fenced build site, from the side it faces (diorama-view.js). */
const buildSite = (face) => `${ITEM3D}/build-site-${face === 'b' ? 'b' : 'a'}.webp`;
/** Which tier of an item a room's level shows: 1 below the first band, 2 below the second, then 3. */
export const tierFor = (level, bands) => 1 + bands.filter((b) => (Number(level) || 1) >= b).length;

/** `runner`: where the 3D runner stands (tiles from the footprint's back corner) and which way it faces. */
// (on the 3 x 5 treadmill: item-sizes.js; it stands as tall on the belt as the athlete walking the floor, far enough back that its legs clear the console's posts)
const RUNNER = { a: { u: 1.33, v: 1.3, yaw: 0, y: 0.46, scale: 2.88 }, b: { u: 1.3, v: 1.33, yaw: Math.PI / 2, y: 0.46, scale: 2.88 } };
// where the athlete swims in the pool and sits on the bike (base-gl.js: the swimmer floats a little under the floor, the
// rider is the 3D bike's). In the footprint's own tiles; diorama-view.js machineSpot grows them with the item's picture.
// (10 Dec: back from the near walls, which his head poked over, and a little deeper)
const SWIMMER = { a: { u: 1.85, v: 3.3, yaw: 0, y: -0.36, scale: 2.88 }, b: { u: 3.3, v: 1.85, yaw: Math.PI / 2, y: -0.36, scale: 2.88 } };
/**
 * Where the athlete recovers on each machine, facing a, and the pose they hold there (race-<body>-clips.glb, from Tripo's
 * text-to-motion: tools/retarget-tripo.mjs). In the footprint's own tiles (item-sizes.js), `y` up from the floor in tiles,
 * `yaw` turned from facing the camera's right. Facing b is the same turned a quarter (u and v swapped).
 */
const REST = {
  'massage-gun': [2.6, 3.4, 0, 0.6, 'massage'],
  'ice-bath': [2, 2, 0.55, 0, 'soak', 0.42],
  'hot-tub': [2, 3, 0.15, 0, 'soak', 0.5],
  'massage-table': [2, 2, 1.05, Math.PI / 2, 'lie-front'],
  boots: [1, 1.5, 0.55, 0, 'recline'],
  sauna: [0.9, 3.4, 0.35, Math.PI * 0.6, 'sauna-sit'],   // in the open door
  'float-pod': [2, 2.6, 2.4, 0, 'lie-back', 0.72],
  'contrast-plunge': [2, 2.2, 0.35, 0, 'soak', 0.42],
  'hydro-treadmill': [3, 1.5, 0.35, -Math.PI / 2, 'run-slow', 0.4],
  cryo: [2, 2, 0.3, 0.3, 'shiver', 0.75],
  hyperbaric: [2.5, 2, 0.95, Math.PI / 2, 'lie-back', 0.3],   // shut in the chamber: hidden
  'antigrav-treadmill': [2, 2, 0.8, 0, 'run-slow', 0.5],
};
const restSpot = ([u, v, y, yaw, pose, cut = 0]) => ({ a: { u, v, y, yaw, scale: 2.88, pose, cut }, b: { u: v, v: u, y, yaw: yaw + Math.PI / 2, scale: 2.88, pose, cut } });
const RIDER = { a: { u: 1.5, v: 2.5, yaw: 0, y: 0, scale: 2.88, bike: 6 }, b: { u: 2.5, v: 1.5, yaw: Math.PI / 2, y: 0, scale: 2.88, bike: 6 } };
/**
 * How big an item's picture is drawn in the gym, as a share of its footprint (8 Dec): one ruler for all of them, the
 * lockers about nine tenths of the painted wall. Things that join up tile to tile, or lie flat, keep their own `fit`.
 */
export const townFit = (it) => {
  const fit = it.fit ?? 0.8;
  if (it.flat || it.divider) return fit;
  return GYM_SIZES[it.id]?.[2] ?? Math.min(1.13, fit * 1.4);
};
/** People in the gym, against their size elsewhere (base-gl.js WALK_BASE): as tall on the floor as on the treadmill. */
export const TOWN_PEOPLE = 1.59;
export const TREADMILL_BANDS = [4, 7, 10];

/**
 * An item you own outright (a row in user_base_items, 0031_base_items.sql). It waits in your
 * stash until you set it down. `w x h` is its footprint facing a: long along u when its long side
 * runs from upper left to lower right in the a picture, along v when it runs the other way.
 */
const stashed = (id, home, w, h, fit, extra = {}) => ({
  id, w, h, home, fit, faces: true, face: 'a', stashFirst: true,
  owned: (inv) => (inv || []).some((r) => r.item_id === id),
  art: (o) => `${ITEM3D}/${id}-${o?.face || 'a'}.webp`,
  ...extra,
});

/**
 * How many tiles every item is bigger than it was drawn for, each way: a 1 x 1 is 2 x 2, a 2 x 3 is
 * 3 x 4. The rooms looked empty and the items small, a 32 x 32 room couldn't be filled. Pictures
 * are sized by their footprint, so they grow with it. Saved spots that no longer fit are moved to
 * the first free one (resolvePlacements) until you move them yourself.
 */
export const GROW = 1;

/**
 * The club room's 44 pieces: [id, tags]. Their footprints are in club-sizes.js, all at one scale, measured from
 * their 3D models. Tags: 'flat' lies on the floor under everything, 'top' was made to stand on a bar counter.
 */
const CLUB_ITEMS = [
  ['clan-bar-counter-long'], ['clan-bar-counter-corner'], ['clan-back-bar-shelves'],
  ['clan-beer-tap', 'top'], ['clan-espresso-machine-vintage', 'top'],
  ['clan-decanters', 'top'], ['clan-brass-till', 'top'], ['clan-champagne-bucket', 'top'],
  ['clan-cake-stand', 'top'], ['clan-cocktail-station', 'top'], ['clan-coffee-cart'],
  ['clan-chesterfield-sofa'], ['clan-chesterfield-armchair'], ['clan-wingback-chair'],
  ['clan-corner-sofa'], ['clan-ottoman'], ['clan-bar-stool'], ['clan-leather-bench'],
  ['clan-coffee-table'], ['clan-side-table'], ['clan-high-table'],
  ['clan-card-table'], ['clan-chess-table'], ['clan-pool-table'], ['clan-cue-rack'],
  ['clan-darts-board'], ['clan-arcade-cabinet'], ['clan-pinball-machine'],
  ['clan-table-football'], ['clan-shuffleboard'], ['clan-jukebox'],
  ['clan-fireplace'], ['clan-grandfather-clock'], ['clan-globe-bar'],
  ['clan-bookcase'], ['clan-upright-piano'], ['clan-gramophone'], ['clan-phone-box', 'phone'],
  ['clan-floor-lamp'], ['clan-trophy-cabinet'], ['clan-penny-farthing'],
  ['clan-potted-palm'], ['clan-persian-rug', 'flat'], ['clan-tartan-rug', 'flat'],
  // club room phase 3 (17 Dec): the pet houses (a pet lives by each: club-pets.js) and the trophy shelf
  ['club-pet-house-1', 'pet'], ['club-pet-house-2', 'pet'], ['club-pet-house-3', 'pet'], ['club-pet-house-4', 'pet'],
  ['club-trophy-shelf', 'shelf'], ['club-news-table', 'news'], ['club-photo-wall', 'photos'],
];

/**
 * The club room's dividers (CLUB-ROOM-PLAN.md step 2): walls, a pillar, screens and a dais to split the room,
 * [id, w, h] facing a, painted from four sides (Repaint/club-dividers, cut by cutout-club4.py). Sized from their
 * renders to the furniture's scale (the sofa, about 2.2 m, takes 4 tiles grown), and kept at that size (no GROW),
 * so a wall is one tile thick and walls join tile to tile.
 */
export const CLUB_DIVIDERS = [
  ['club-half-wall', 1, 3], ['club-half-wall-corner', 2, 2], ['club-arch-wall', 1, 5], ['club-doorway-wall', 5, 1],
  ['club-pillar', 1, 1], ['club-bookcase-divider', 1, 3], ['club-planter-divider', 1, 4],
  ['club-folding-screen', 4, 1], ['club-rope-posts', 1, 2], ['club-dais', 4, 4],
];

/** The base levels whose statue is painted (icons/Items/hall-statue-lv<n>-<face>.webp). */
export const HALL_STATUES = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const hallArt = (level, face = 'a') => (HALL_STATUES.includes(level) ? `${ITEM3D}/hall-statue-lv${level}-${face}.webp` : `${ITEM3D}/legend-statue-lv1-${face}.webp`);

const ITEMS = [
  // the coffee machine: tier 1 to 3 with the locker room's level (4 and 7 step it up)
  { id: 'coffee-machine', w: 2, h: 2, grow: 0, gift: true, home: 'locker', fit: 0.82, faces: true, face: 'a',
    art: (o) => `${ITEM3D}/coffee-machine-t${tierFor(o?.levels?.locker, [4, 7])}-${o?.face || 'a'}.webp` },
  // the road bike on balance rollers: long along v when facing a
  { id: 'smart-bike', w: 2, h: 3, gift: true, home: 'bike', needsRoom: 'bike', fit: 0.78, faces: true, face: 'a', opens: 'drill', runner3d: true, runner: RIDER,
    art: (o) => `${ITEM3D}/road-bike-rollers-t1-${o?.face || 'a'}.webp` },
  // the treadmill: everyone's, in the run room, with the 3D runner on its belt (js/app/runner3d.js).
  // Its console is towards the camera, so the runner faces us: 2 x 3 facing a (long along v, the
  // console at the far v end), 3 x 2 facing b (long along u, the console at the far u end).
  // Tiers 1 to 4 with the run room's level (4, 7 and 10 step it up).
  { id: 'treadmill', w: 2, h: 3, gift: true, home: 'run', needsRoom: 'run', fit: 0.92, runner3d: true, runner: RUNNER, opens: 'drill', faces: true, face: 'a',
    art: (o) => levelArt('treadmill', o?.levels?.items?.treadmill || o?.levels?.run, o?.face) },
  // two showpieces, gifts while the base items are being tried out
  { id: 'road-bike-stand', w: 2, h: 2, gift: true, home: 'bike', needsRoom: 'bike', fit: 0.86, faces: true, face: 'a',
    art: (o) => `${ITEM3D}/road-bike-stand-${o?.face || 'a'}.webp` },
  { id: 'trophy-gold-mountain', w: 1, h: 1, grow: 0, gift: true, home: 'locker', fit: 0.8, faces: true, face: 'a',
    art: (o) => `${ITEM3D}/trophy-gold-mountain-${o?.face || 'a'}.webp` },
  {
    id: 'smart-trainer', w: 2, h: 1, home: 'bike', fit: 0.7, art: () => 'icons/Pixelart/GEAR/bike-power-t3.png',
    owned: (inv) => (inv || []).some((r) => r.item_id === 'bike-power-t3'),
  },
  // the weekly mission board (missions.js): one stands in every room, and tapping
  // it while it's picked up opens the board
  ...['bike', 'pool', 'run', 'gym', 'locker'].map((room) => ({
    id: `mission-board-${room}`, w: 1, h: 1, gift: true, home: room, needsRoom: room === 'locker' ? undefined : room, spot: [1, 0],
    fit: 0.7, opens: 'missions', art: () => `${ART}/ITEMS/mission-board.webp`, ...(room === 'locker' ? {} : { roomsOnly: true }),
  })),
  // the locker room's furniture
  stashed('lockers-t1', 'locker', 3, 2, 0.9),
  stashed('lockers-t2', 'locker', 3, 2, 0.9),
  stashed('drinks-fridge', 'locker', 2, 2, 0.62),
  // the trophy cabinets: tap one to choose which trophies stand in it (`slots`: how many)
  stashed('trophy-cabinet-t1', 'locker', 2, 2, 0.62, { opens: 'trophies', slots: 5 }),
  stashed('trophy-cabinet-t2', 'locker', 2, 2, 0.7, { opens: 'trophies', slots: 10 }),
  // the gym
  stashed('dumbbell-rack', 'gym', 3, 2, 0.84),
  stashed('kettlebell-set', 'gym', 2, 2, 0.84),
  stashed('punching-bag', 'gym', 2, 2, 0.72),
  stashed('rowing-machine', 'gym', 2, 3, 0.9),
  // the other rooms
  stashed('race-podium', 'run', 3, 2, 0.9),
  stashed('shoe-rack', 'run', 2, 2, 0.62),
  stashed('bike-workstand', 'bike', 2, 2, 0.7),
  stashed('start-block', 'pool', 2, 2, 0.76),
  // each tier of the items that step up with a room's level, to own and place on its own
  // (`roomsOnly`: not on the single-plot base, where the levelled treadmill and one mission board stand in for them)
  ...[1, 2, 3, 4].map((n) => stashed(`treadmill-t${n}`, 'run', 2, 3, 0.92, { runner3d: true, runner: RUNNER, opens: 'drill', roomsOnly: true })),
  ...[1, 2, 3].map((n) => stashed(`coffee-machine-t${n}`, 'locker', 2, 2, 0.82, { grow: 0 })),
  // what the daily stall sells (stall.js): yours once bought
  ...STALL_ITEMS.map((s) => ({
    id: s.id, w: s.w, h: s.h, home: s.home, fit: s.fit, flat: !!s.flat, art: () => s.art,
    owned: (inv) => (inv || []).some((r) => r.item_id === s.id),
  })),
  // the items that come in levels (item-levels.js): the picture of the level set for it (a test level, else 1).
  // The treadmill is above (everyone's); the ice bath and massage table were here before their levels.
  // the trophy showcase (showcase.js): its footprint follows its level (fitShowcase); tap it to choose its trophies
  stashed(SHOWCASE, 'locker', 2, 2, 0.94, { grow: 0, levelled: true, opens: 'showcase', art: (o) => levelArt(SHOWCASE, o?.levels?.items?.[SHOWCASE], o?.face) }),
  ...LEVEL_ITEMS.filter(([id]) => id !== 'treadmill' && id !== 'legend-statue' && id !== SHOWCASE).map(([id, w, h, , kind, x = {}]) => stashed(id, 'locker', w, h, kind === 'decor' ? 0.86 : 0.9, {
    levelled: true, ...(kind === 'wall' ? { grow: 0, divider: true } : {}), ...(kind === 'machine' ? { opens: 'recovery', ...(REST[id] ? { runner3d: true, runner: restSpot(REST[id]) } : {}) } : {}), ...(id === 'pool' ? { opens: 'drill', runner3d: true, runner: SWIMMER } : {}), ...(x.flat ? { flat: true } : {}), ...(x.sides ? { sides: x.sides } : {}),
    art: (o) => levelArt(id, o?.levels?.items?.[id], o?.face),
  })),
  // the kitchen's first two (Items/z_GLB MODELS/map assets, tools/render-items/render-grounds.py)
  stashed('room-pantry', 'locker', 1, 2, 0.8),
  stashed('room-smoothie-bar', 'locker', 2, 2, 0.9),
  // the builders' huts (builders.js). They stand in the town behind the gym now (`town`: part of the painting, tapped
  // there, town-view.js), so they're never set down or stashed. The first is everyone's; the others once bought.
  ...BUILDERS.map((b) => ({
    id: builderId(b.who), w: 3, h: 3, home: 'locker', plot: true, town: true, fit: 0.96, faces: true, face: b.face, spot: b.spot,
    gift: b.cost === 0, owned: (inv) => hasBuilder(b, inv), art: (o) => `${ITEM3D}/builder-${b.who}-2-${o?.face || b.face}.webp`,
  })),
  // the champion statue: the heart of the base, as a town hall (jobs.js HALL). Everyone's, always standing (`core`:
  // it can be moved, never stashed); its upgrade is the base's level: the platform, the walls round the lawn and the
  // statue itself, from a skinny, cracked figure to the marble champion (levels 1-9:
  // tools/cut-ui-statue.py, HALL_STATUES; level 10 is the champion).
  { id: 'hall-statue', w: 4, h: 4, grow: 0, home: 'locker', plot: true, gift: true, core: true, fit: 0.86, faces: true, face: 'a', spot: [22, 22],
    art: (o) => hallArt(o?.levels?.hall, o?.face) },
  // the gel stand (gel-stand.js, docs/KITCHEN.md): everyone's, on the single-plot base's lawn. Tap it to make
  // gels. Its picture is its level's (1-6, `levels.gels`), from a cart to a race-nutrition bar.
  { id: 'gel-stand', w: 3, h: 3, home: 'locker', plot: true, town: true, gift: true, fit: 0.9, faces: true, face: 'a', spot: [33, 5], opens: 'gels',
    art: (o) => `${ITEM3D}/gel-stand-t${Math.max(1, Math.min(6, Number(o?.levels?.gels) || 1))}-${o?.face || 'a'}.webp`,
    // while a builder upgrades it: the fenced build site (Base/repaint2/build-site-1.png, cut by cutout-green.py)
    build: buildSite,
  },
  // the coffee shop (coffee-shop.js, MOSKE APP/Island/COFFEE-SHOP.md): everyone's, beside the gel stand. Tap it to
  // make coffee for the builders (closed) or the bosses (open). Its picture is its level's (1-6, `levels.coffee`).
  { id: 'coffee-shop', w: 3, h: 3, home: 'locker', plot: true, town: true, gift: true, fit: 0.92, faces: true, face: 'a', spot: [33, 12], opens: 'coffee',
    art: (o) => `${ITEM3D}/coffee-shop-t${Math.max(1, Math.min(6, Number(o?.levels?.coffee) || 1))}-${o?.face || 'a'}.webp`,
    build: buildSite,   // as the gel stand's
  },
  // the club room's furniture, painted from all four sides (tools/render-items/cutout-club4.py): they
  // belong in the club room (in the club house). Bar-top pieces stand on the floor for now (the game
  // can't stack items yet).
  ...CLUB_ITEMS.map(([id, tags = '']) => stashed(id, 'club', CLUB_SIZES[id][0], CLUB_SIZES[id][1], CLUB_SIZES[id][2], {
    sides: 4, club: true, grow: 0, fitB: CLUB_SIZES[id][3], ...(tags.includes('flat') ? { flat: true } : {}), ...(tags.includes('top') ? { barTop: true } : {}), ...(tags.includes('pet') ? { opens: 'pet' } : {}), ...(tags.includes('shelf') ? { opens: 'clubtrophies' } : {}), ...(tags.includes('news') ? { opens: 'news' } : {}), ...(tags.includes('photos') ? { opens: 'photos' } : {}), ...(tags.includes('phone') ? { opens: 'hotline' } : {}),
  })),
  ...CLUB_DIVIDERS.map(([id, w, h]) => stashed(id, 'club', w, h, 0.96, {
    sides: 4, club: true, grow: 0, divider: true, ...(id === 'club-dais' ? { flat: true } : {}),
  })),
];
// (`grow: 0`: an item that looked too big grown, the coffee machine and the trophy, keeps its drawn size)
export const PLACEABLES = ITEMS.map((p) => ({ ...p, w: p.w + (p.grow ?? GROW), h: p.h + (p.grow ?? GROW) }));
// the size each was given before item-sizes.js, for the size editor's "back to default"
PLACEABLES.forEach((p) => { p.size0 = [p.w, p.h]; });
/**
 * Set footprints from item-sizes.js and, on top, `local` (the size editor's on this device): { id: [w, h] }.
 * The entries change in place, so everything holding them sees the new size at its next draw.
 */
export function applySizes(local = {}) {
  for (const p of PLACEABLES) {
    const s = local[p.id] || ITEM_SIZES[p.id] || p.size0;
    p.w = s[0]; p.h = s[1];
  }
}
applySizes();
export const placeableById = (id) => PLACEABLES.find((p) => p.id === id) || null;
/** Size the showcase to its level (its footprint grows a slot at a time); after applySizes. */
export function fitShowcase(level) {
  const p = placeableById(SHOWCASE); const [w, h] = showcaseSize(level);
  if (p) { p.w = w; p.h = h; }
}

/**
 * An item as it stands in one of its facings: facing b is the item turned 90 degrees, so its
 * footprint is turned too (w and h swap). Items painted from all four sides (`sides: 4`) also have
 * c, the back of a (its footprint as a's), and d, the back of b (as b's). Items with one facing are
 * as they are.
 */
export const FACES = ['a', 'b', 'c', 'd'];
export function orient(item, face) {
  if (!item?.faces) return item;
  const n = item.sides || 2;
  const f = FACES.slice(0, n).includes(face) ? face : (item.face || 'a');
  return f === 'b' || f === 'd' ? { ...item, face: f, w: item.h, h: item.w, fit: item.fitB ?? item.fit } : { ...item, face: f };
}
/**
 * The next facing, a quarter turn on: a, b, c, d round for four-sided items, a and b for the rest.
 * `sides: 1` never turns (an item whose other sides were painted wrong can be kept to one).
 */
export const turned = (face, sides = 2) => {
  const n = Math.max(1, Math.min(4, sides));
  return FACES[(Math.max(0, FACES.indexOf(face)) + 1) % n];
};

/** The items this athlete has to place: gifts, and anything their inventory gives (in rooms they have). The
 *  statue (`plot`) only on the base; what's part of the town (`town`: the huts, the coffee and gel shops) never. On the single-plot base there are no run, bike or other
 *  rooms any more: what used to live in one (the treadmill, the bike) belongs to the plot and starts in the stash,
 *  to be set down where you like (`onPlot`). */
export const placeablesFor = (inventory, rooms = null, { plot = false } = {}) => PLACEABLES.filter((p) => (p.gift || p.owned?.(inventory))
  && (!p.needsRoom || !rooms || rooms.includes(p.needsRoom)) && (!p.plot || plot) && !(plot && (p.roomsOnly || p.town)))
  .map((p) => (plot && p.home !== 'locker' && p.home !== 'club' ? { ...p, home: 'locker', stashFirst: true, onPlot: true } : p));

/** Is this item in the stash? Saved there, or never set down and made to start there. An item moved onto the
 *  plot whose saved spot is still in an old room is in the stash too. */
export const isStashed = (item, saved) => {
  if (item.core || item.fixed) return false;   // the statue, and what every club has, always stand
  const s = saved?.[item.id];
  if (item.onPlot && s && s.room !== 'locker') return true;
  return s ? !!s.stashed : !!item.stashFirst;
};
/** The items waiting in the stash, of the ones you have. */
export const stashedItems = (items, saved) => items.filter((it) => isStashed(it, saved));

/** How many trophies you can show: the best cabinet standing in your base (0 with none). */
export const displaySlots = (placedItems) => Math.max(0, ...placedItems.map((it) => it?.slots || 0));
/** Add a trophy to the ones on show, or take it off. `full`: there's no slot left for it. */
export function toggleDisplay(list, id, slots) {
  const shown = (list || []).slice(0, slots);
  if (shown.includes(id)) return { list: shown.filter((x) => x !== id), full: false };
  if (shown.length >= slots) return { list: shown, full: true };
  return { list: [...shown, id], full: false };
}

/** How many tiles of the club room's floor are open, each way from the top corner (club-base.js sizeOf). */
export const setClubSize = (n) => { ROOM_GEOMETRY['club-48'].limit = n; };

/** The tiles an item covers with its back corner at (u, v). */
export function footprint(item, u, v) {
  const cells = [];
  for (let i = 0; i < item.w; i++) for (let j = 0; j < item.h; j++) cells.push([u + i, v + j]);
  return cells;
}

const inBox = ([u, v], [u0, v0, u1, v1]) => u >= u0 && u < u1 && v >= v0 && v < v1;

/**
 * Can `item` stand at (u, v) in `room` (geometry `geomKey`), given where the
 * others are (`placements`: { itemId: { room, u, v } }, the item itself
 * ignored)? { ok, cells, reason: 'bounds' | 'blocked' | 'occupied' }.
 */
export function canPlace(geomKey, room, item, u, v, placements = {}) {
  const g = ROOM_GEOMETRY[geomKey];
  const cells = footprint(item, u, v);
  if (!g || cells.some(([a, b]) => a < 0 || b < 0 || a >= (g.limit ?? g.cols) || b >= (g.limit ?? g.rows) || !Number.isInteger(a) || !Number.isInteger(b))) {
    return { ok: false, cells, reason: 'bounds' };
  }
  if (cells.some((c) => g.blocked.some((box) => inBox(c, box)))) return { ok: false, cells, reason: 'blocked' };
  const taken = new Set();
  for (const [id, p] of Object.entries(placements || {})) {
    if (id === item.id || p?.room !== room) continue;
    const other = orient(placeableById(id), p.face);
    if (other) footprint(other, p.u, p.v).forEach(([a, b]) => taken.add(`${a},${b}`));
  }
  if (cells.some(([a, b]) => taken.has(`${a},${b}`))) return { ok: false, cells, reason: 'occupied' };
  return { ok: true, cells };
}

/** The first spot an item fits in a room, scanning from the middle of the floor out (`busy(u, v)`: tiles to keep off, the walls). */
export function firstFree(geomKey, room, item, placements = {}, busy = null) {
  const g = ROOM_GEOMETRY[geomKey];
  const spots = [];
  for (let u = 0; u < g.cols; u++) for (let v = 0; v < g.rows; v++) spots.push([u, v]);
  const cu = ((g.limit ?? g.cols) - item.w) / 2; const cv = ((g.limit ?? g.rows) - item.h) / 2;
  spots.sort((a, b) => (Math.abs(a[0] - cu) + Math.abs(a[1] - cv)) - (Math.abs(b[0] - cu) + Math.abs(b[1] - cv)) || a[0] - b[0] || a[1] - b[1]);
  const hit = spots.find(([u, v]) => canPlace(geomKey, room, item, u, v, placements).ok && !(busy && footprint(item, u, v).some(([a, b]) => busy(a, b))));
  return hit ? { room, u: hit[0], v: hit[1] } : null;
}

/**
 * Where every item stands in this layout: saved spots that still fit, and a
 * free spot for the rest (in its home room, or the locker when that room isn't
 * in the compound). Doesn't change what's saved: an item only moves for good
 * when you move it. What's in the stash doesn't stand anywhere.
 */
export function resolvePlacements(layout, items, saved = {}) {
  const rooms = roomsOf(layout);
  const geomOf = (room) => rooms.find((r) => r.room === room)?.geom || null;
  const out = {};
  const pending = [];
  for (const it of items) {
    if (isStashed(it, saved)) continue;
    const s = saved?.[it.id];
    const geom = s && geomOf(s.room);
    const o = orient(it, s?.face);
    if (geom && canPlace(geom, s.room, o, s.u, s.v, out).ok) out[it.id] = { room: s.room, u: s.u, v: s.v, ...(o.faces ? { face: o.face } : {}) };
    else pending.push(it);
  }
  for (const it0 of pending) {
    const it = orient(it0, saved?.[it0.id]?.face);
    const room = geomOf(it.home) ? it.home : 'locker';
    const pref = it.spot && canPlace(geomOf(room), room, it, it.spot[0], it.spot[1], out).ok ? { room, u: it.spot[0], v: it.spot[1] } : null;
    const spot = pref || firstFree(geomOf(room), room, it, out) || firstFree(geomOf('locker'), 'locker', it, out);
    if (spot) out[it.id] = it.faces ? { ...spot, face: it.face } : spot;
  }
  return out;
}

/** Draw order: further back first (u + v), then left to right. */
export const depthOf = (item, p) => (p.u + p.v + (item.w + item.h) / 2) * 10;
