// walls.js — Clash of Clans-style walls on the base and in the club room (docs/WALLS.md). Pure.
//
// A floor's walls are a sparse map of tile to style: { '12,30': 'brick' }. Each wall is one tile; walls on
// neighbouring tiles (side by side, not corner to corner) join up by themselves, so a run of them reads as one
// wall with posts. How many you can lay is the floor's budget: 3 at level 1, 3 more a level, 30 at most
// (the base's level is the locker room's; the club room's is the club house's).

import { keyOf } from './floor-paint.js';

/** The styles for each kind of floor, in the tray's order (wood only in the club room). */
export const STYLES = {
  garden: ['brick', 'glass', 'hedge'],
  club: ['panel', 'glass', 'brick'],
};
export const kindOf = (geom) => (String(geom).startsWith('club') ? 'club' : 'garden');

export const PER_LEVEL = 3;
export const MAX = 30;
/** Walls a floor at this level can have. */
export const budget = (level) => Math.max(PER_LEVEL, Math.min(MAX, PER_LEVEL * Math.floor(Number(level) || 1)));

const parse = (k) => k.split(',').map(Number);

/** Can a wall stand on this tile? On the floor's grid and not blocked (the platform's body, the huts' pads). */
export function buildable(g, u, v) {
  if (!g || !Number.isInteger(u) || !Number.isInteger(v)) return false;
  if (u < 0 || v < 0 || u >= (g.limit ?? g.cols) || v >= (g.limit ?? g.rows)) return false;
  const inBox = ([u0, v0, u1, v1]) => u >= u0 && u < u1 && v >= v0 && v < v1;
  return !(g.blocked || []).some(inBox);
}

/** A floor's walls made safe: known styles on buildable tiles, no more than the budget (the first ones kept). */
export function clean(walls, g, kind, max = MAX) {
  const ok = new Set(STYLES[kind] || []);
  const out = {};
  let n = 0;
  for (const [k, s] of Object.entries(walls || {})) {
    if (n >= max) break;
    if (!ok.has(s) || !/^-?\d+,-?\d+$/.test(k)) continue;
    const [u, v] = parse(k);
    if (!buildable(g, u, v)) continue;
    out[k] = s; n++;
  }
  return out;
}

/** Each wall with the neighbours it joins: { u, v, style, e, s } (e: the wall at u + 1, s: at v + 1). Each join
 *  is listed once, by the wall nearer the back corner; walls of different styles still join (a gate in a hedge). */
export function pieces(walls) {
  return Object.entries(walls || {}).map(([k, style]) => {
    const [u, v] = parse(k);
    return { u, v, style, e: !!walls[keyOf(u + 1, v)], s: !!walls[keyOf(u, v + 1)] };
  });
}

/** Lay walls on these tiles, as far as the budget goes: { walls, full } (full: some didn't fit). */
export function lay(walls, tiles, style, g, max) {
  const out = { ...walls };
  let full = false;
  for (const [u, v] of tiles) {
    const k = keyOf(u, v);
    if (!buildable(g, u, v)) continue;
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
