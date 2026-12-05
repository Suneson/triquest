// walls.js — Clash of Clans-style walls on the base and in the club room (docs/WALLS.md). Pure.
//
// A floor's walls are a sparse map of tile to style: { '12,30': 'brick' }. Each wall is one tile; walls on
// neighbouring tiles (side by side, not corner to corner) join up by themselves, so a run of them reads as one
// wall with posts. How many you can lay is the floor's budget: 5 at level 1, 5 more a level, 50 at most
// (the base's level is the locker room's; the club room's is the club house's).
// On the base a wall is a block of 2 x 2 tiles (the plot's tiles are small: one tile is shorter than the athlete
// is wide), keyed by its back corner, which is always on even tiles; in the club room a wall is one tile.
// A stroke lays a straight line (line()): along whichever way the finger has gone furthest from where it started.

import { keyOf } from './floor-paint.js';

/** The styles for each kind of floor, in the tray's order (wood only in the club room). */
export const STYLES = {
  garden: ['brick', 'glass', 'hedge'],
  club: ['panel', 'glass', 'brick'],
};
export const kindOf = (geom) => (String(geom).startsWith('club') ? 'club' : 'garden');

export const PER_LEVEL = 5;
export const MAX = 50;
/** How many tiles a wall is on a side, on this floor. */
export const unitOf = (geom) => (kindOf(geom) === 'club' ? 1 : 2);
/** The wall a tile is part of: its back corner. */
export const snap = (u, v, unit = 1) => [u - (((u % unit) + unit) % unit), v - (((v % unit) + unit) % unit)];
/** Walls a floor at this level can have. */
export const budget = (level) => Math.max(PER_LEVEL, Math.min(MAX, PER_LEVEL * Math.floor(Number(level) || 1)));

const parse = (k) => k.split(',').map(Number);

/** Can a wall stand on this tile (all `unit` x `unit` of it)? On the floor's grid and not blocked (the platform's body, the huts' pads). */
export function buildable(g, u, v, unit = 1) {
  if (unit > 1) {
    if (u % unit || v % unit) return false;
    for (let du = 0; du < unit; du++) for (let dv = 0; dv < unit; dv++) if (!buildable(g, u + du, v + dv)) return false;
    return true;
  }
  if (!g || !Number.isInteger(u) || !Number.isInteger(v)) return false;
  if (u < 0 || v < 0 || u >= (g.limit ?? g.cols) || v >= (g.limit ?? g.rows)) return false;
  const inBox = ([u0, v0, u1, v1]) => u >= u0 && u < u1 && v >= v0 && v < v1;
  return !(g.blocked || []).some(inBox);
}

/** A floor's walls made safe: known styles on buildable tiles, no more than the budget (the first ones kept). */
export function clean(walls, g, kind, max = MAX, unit = 1) {
  const ok = new Set(STYLES[kind] || []);
  const out = {};
  let n = 0;
  for (const [k, s] of Object.entries(walls || {})) {
    if (n >= max) break;
    if (!ok.has(s) || !/^-?\d+,-?\d+$/.test(k)) continue;
    const [u, v] = parse(k);
    if (!buildable(g, u, v, unit)) continue;
    out[k] = s; n++;
  }
  return out;
}

/** Each wall with the neighbours it joins: { u, v, style, e, s } (e: the wall at u + 1, s: at v + 1). Each join
 *  is listed once, by the wall nearer the back corner; walls of different styles still join (a gate in a hedge). */
export function pieces(walls, unit = 1) {
  return Object.entries(walls || {}).map(([k, style]) => {
    const [u, v] = parse(k);
    return { u, v, style, e: !!walls[keyOf(u + unit, v)], s: !!walls[keyOf(u, v + unit)] };
  });
}

/** Lay walls on these tiles, as far as the budget goes: { walls, full } (full: some didn't fit). */
export function lay(walls, tiles, style, g, max, unit = 1) {
  const out = { ...walls };
  let full = false;
  for (const [u, v] of tiles) {
    const k = keyOf(u, v);
    if (!buildable(g, u, v, unit)) continue;
    if (out[k]) { out[k] = style; continue; }
    if (Object.keys(out).length >= max) { full = true; continue; }
    out[k] = style;
  }
  return { walls: out, full };
}

/** Take walls off these tiles. */
export function erase(walls, tiles) {
  const out = { ...walls };
  for (const [u, v] of tiles) delete out[keyOf(u, v)];
  return out;
}

/** The walls' tiles of a straight stroke from `a` to `b` (whole tiles): locked to the way it has gone furthest,
 *  one wall every `unit` tiles, from a's wall to b's. */
export function line(a, b, unit = 1) {
  const [au, av] = snap(a.u, a.v, unit);
  const [bu, bv] = snap(b.u, b.v, unit);
  const across = Math.abs(bu - au) >= Math.abs(bv - av);
  const n = Math.abs(across ? bu - au : bv - av) / unit;
  const step = Math.sign(across ? bu - au : bv - av) * unit;
  const out = [];
  for (let i = 0; i <= n; i++) out.push(across ? [au + i * step, av] : [au, av + i * step]);
  return out;
}
