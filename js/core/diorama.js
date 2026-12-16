// diorama.js — the base's stage: the single plot (the base), or the club room on its own screen. Pure.
//
// The world is the terrain image (sky, grass round a foundation plot, the dirt
// cutaway). The room's art is scaled, never skewed, and centred on the plot.
// The viewport may never show anything outside the world: the smallest zoom
// covers the viewport, the largest is MAX_ZOOM times that, and panning keeps
// the world's edges outside the viewport's.

import { ROOM_GEOMETRY, ROOM_SIZE } from './placement.js';
import { VILLE } from './ville-art.js';
import { townArt, clubArt } from './scenery.js';

export const ENV = {
  src: 'icons/Pixelart/NEW/env-ground-sky.webp',
  w: 848, h: 1264,
  // the foundation plot's rim, in px of the terrain (measured)
  plot: { top: [426, 510], right: [810, 730], bottom: [430, 950], left: [36, 740] },
  roomWidth: 0.86, // the room's art width, as a share of the terrain's
};
/** The world a room stands in: the plot for the base, the club's own screen, or the terrain. */
// The club room is a screen of its own (opened from the club house on the map): the open top floor of the club house,
// the town round it (club-art.js). The smallest zoom shows about 27 tiles across on a phone.
// how far in you can zoom: until one tile of the room is this many px across on the screen
const TILE_ZOOM = 60;   // 9 Dec: closer than this the painting looks soft
const CLUB_OPEN = 20;   // it opens this many tiles across
/** The club's open floor, `n` tiles from the top corner: what the screen opens on. */
let openTiles = 48;
export const setClubOpen = (n) => { openTiles = n; };
const clubEnv = () => {
  const { world, tiles, floor: f, tileW } = clubArt();
  const at = (u, v) => [0, 1].map((k) => f.back[k] + (u * (f.right[k] - f.back[k]) + v * (f.left[k] - f.back[k])) / 48);
  const n = openTiles;
  return { src: tiles[0].src, tiles, w: world.w, h: world.h, home: at(n / 2, n / 2), plot: { top: f.back, right: f.right, bottom: f.front, left: f.left }, floorShare: 1,
    club: true, slabView: 48 / CLUB_OPEN, maxS: TILE_ZOOM / tileW, tower: [], rail: null };
};
// The base: the Ville (ville-art.js), a town on one level with the gym in the middle, its floor the locker room's
// 48 x 48 (placement.js 'plot-48'). You swipe along it: the smallest zoom fills the screen's height with the town.
// It opens a little closer, on the gym: `openH` world px fill the screen's height. `pickS`: how close the camera comes when you pick something up.
let plotOn = false;
export const setPlotMode = (on) => { plotOn = !!on; };
export const plotMode = () => plotOn;
const TOWN_ZOOM = 46;   // as TILE_ZOOM: the painting has fewer px than the old map had
const mid = [(VILLE.floor.left[0] + VILLE.floor.right[0]) / 2, (VILLE.floor.back[1] + VILLE.floor.front[1]) / 2];
const far = (p) => Math.hypot(p.x + p.w / 2 - mid[0], p.y + p.h / 2 - mid[1]);
const townEnv = () => {
  const { world, floor: f, tileW, tiles } = townArt();
  const near = [...tiles].sort((p, q) => far(p) - far(q));   // the gym's first
  return { src: near[0].src, tiles: near, w: world.w, h: world.h,
    plot: { top: f.back, right: f.right, bottom: f.front, left: f.left }, floorShare: 1,
    maxS: TOWN_ZOOM / tileW, pickS: 26 / tileW, sharpAt: 0.46, openH: 5800, tower: [], rail: null, plotBase: true };
};
export const envFor = (room, geom = stageGeom(room)) => (geom === 'plot-48' ? townEnv() : room === 'club' ? clubEnv() : ENV);

export const MAX_ZOOM = 2.5; // × the smallest zoom, in a world with no zoom of its own (the terrain)

/** The rooms you can visit, in the bottom bar's order (the locker last, on its own row). */
export const STAGE_ROOMS = ['bike', 'pool', 'run', 'gym', 'locker'];
/**
 * A room's art geometry on the stage: the painted 8 × 8 room (the locker's is the square one), or
 * once the room is expanded (expansions.js) its 32 × 32 picture, all of
 * it when `size` is 32 and taped off to its back 16 × 16 when it isn't; `taped` shows it taped off
 * to the back 8 × 8.
 */
export const stageGeom = (room, size = false, taped = false) => {
  if (room === 'club') return 'club-48';
  if (plotOn && room === 'locker') return 'plot-48';
  if (taped) return `${room}-16-tape`;
  if (size) return size === 32 ? `${room}-32` : `${room}-16`;
  return room === 'locker' ? 'locker-square' : room;
};

/** The middle of a world's plot (or slab). */
const plotCentre = (env) => (env.floorShare
  ? [(env.plot.left[0] + env.plot.right[0]) / 2, (env.plot.top[1] + env.plot.bottom[1]) / 2]
  : [(env.plot.top[0] + env.plot.bottom[0]) / 2, (env.plot.top[1] + env.plot.bottom[1]) / 2]);

/**
 * How a room's art sits in the world: a uniform scale and a shift (a CSS
 * matrix [s, 0, 0, s, tx, ty]) putting its floor's centre on the plot's.
 */
export function roomPlacement(geom, env = ENV) {
  const [w, h] = ROOM_SIZE[geom];
  const g = ROOM_GEOMETRY[geom];
  // scaled by the art's width, or (on a slab) so the floor takes its share of the slab's: an
  // 8 × 8 room half of it, a 16 × 16 room (its own `share`) all of it inside the railing
  const share = g.share ?? env.floorShare;
  const s = env.floorShare
    ? (share * (env.plot.right[0] - env.plot.left[0])) / ((g.right[0] - g.left[0]) * w / 100)
    : (env.roomWidth * env.w) / w;
  const fx = ((g.right[0] + g.left[0]) / 2) * w / 100;
  const fy = ((g.right[1] + g.left[1]) / 2) * h / 100;
  const [cx, cy] = plotCentre(env);
  return [s, 0, 0, s, cx - s * fx, cy - s * fy];
}

/** A point of a room's art (% of it) in the world. */
export function roomPctToWorld(geom, xPct, yPct, env = ENV) {
  const [w, h] = ROOM_SIZE[geom];
  const [s, , , , tx, ty] = roomPlacement(geom, env);
  return [tx + s * (xPct * w / 100), ty + s * (yPct * h / 100)];
}

/** A world point in a room's art, in % of it. */
export function worldToRoomPct(geom, x, y, env = ENV) {
  const [w, h] = ROOM_SIZE[geom];
  const [s, , , , tx, ty] = roomPlacement(geom, env);
  return { x: ((x - tx) / s) / w * 100, y: ((y - ty) / s) / h * 100 };
}

/** The smallest zoom: the world covers the viewport. */
export const minZoom = (vw, vh, env = ENV) => (env.fitW ? Math.min(Math.max(vw / env.w, vh / env.h), vw / env.fitW) : Math.max(vw / env.w, vh / env.h));
/** The largest zoom: the room's own (a tile a good size on the screen), or MAX_ZOOM × the smallest. */
export const maxZoom = (vw, vh, env = ENV) => { const lo = minZoom(vw, vh, env); return env.maxS ? Math.max(lo, env.maxS) : lo * MAX_ZOOM; };

/**
 * A view { s, tx, ty } (screen = world × s + t) held inside the limits: zoom
 * between minZoom and maxZoom, and no world edge inside the viewport.
 */
export function clampView(v, vw, vh, env = ENV) {
  const lo = minZoom(vw, vh, env);
  const s = Math.min(maxZoom(vw, vh, env), Math.max(lo, v.s));
  const x0 = (env.x0 || 0) * s; const y0 = (env.y0 || 0) * s;   // the world's top-left corner
  const w = env.w * s; const h = env.h * s;
  // a world smaller than the screen one way (the plot zoomed out on a phone held upright) is centred that way
  const fit = (t, size, view, o) => (size < view - 1e-6 ? (view - size) / 2 - o : Math.min(-o, Math.max(view - size - o, t)));
  // env.padB: px along the bottom that a tray covers (floor painting): the world's bottom can come up above it
  return { s, tx: fit(v.tx, w, vw, x0), ty: fit(v.ty, h, vh - (env.padB || 0), y0) };
}

/** The opening view: the smallest zoom (on a slab, enough to fill the screen with it; in the town, `openH`), centred on the plot. */
export function homeView(vw, vh, env = ENV) {
  // on a slab: zoomed so the slab is a little wider than the screen (swipe to see its corners)
  const fit = env.slabView ? (env.slabView * vw) / (env.plot.right[0] - env.plot.left[0]) : 0;
  const s = Math.max(minZoom(vw, vh, env), fit, env.openH ? vh / env.openH : 0);
  const [cx, cy] = env.home || [(env.plot.left[0] + env.plot.right[0]) / 2, (env.plot.top[1] + env.plot.bottom[1]) / 2];
  return clampView({ s, tx: vw / 2 - cx * s, ty: vh / 2 - cy * s }, vw, vh, env);
}
