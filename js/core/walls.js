// walls.js — Clash of Clans-style walls on the base and in the club room (docs/WALLS.md). Pure.
//
// A floor's walls are a sparse map of tile to style: { '12,30': 'brick' }. Each wall is one tile; walls on
// neighbouring tiles (side by side, not corner to corner) join up by themselves, so a run of them reads as one
// wall with posts. How many you can lay is the floor's budget: 5 at level 1, 5 more a level, 50 at most
// (the base's level is the locker room's; the club room's is the club house's).
// On the base a wall is a block of 2 x 2 tiles (the plot's tiles are small: one tile is shorter than the athlete
// is wide), keyed by its back corner, which is always on even tiles; in the club room a wall is one tile.
// They're edited where they stand: picked up, grown from their sides, moved, a whole row at a time (below).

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

// ---- editing them where they stand (wall-edit.js) ----

const STEP = { '+u': [1, 0], '-u': [-1, 0], '+v': [0, 1], '-v': [0, -1] };
/** A wall's key, this many tiles over. */
export const moved = (key, du, dv) => { const [u, v] = parse(key); return keyOf(u + du, v + dv); };
/** The four spots beside a wall: [{ dir, u, v }]. */
export const sides = (key, unit = 1) => Object.entries(STEP).map(([dir, [a, b]]) => { const [u, v] = parse(moved(key, a * unit, b * unit)); return { dir, u, v }; });
/** Room for a new wall here: buildable, no wall yet, and nothing standing on it (`busy(u, v)`). */
export function roomFor(g, walls, u, v, unit = 1, busy = () => false) {
  if (walls[keyOf(u, v)] || !buildable(g, u, v, unit)) return false;
  for (let a = 0; a < unit; a++) for (let b = 0; b < unit; b++) if (busy(u + a, v + b)) return false;
  return true;
}
/** The unbroken line of walls through this one along an axis ('u' or 'v'), in order. */
export function row(walls, key, axis, unit = 1) {
  const step = (k, d) => moved(k, axis === 'u' ? d * unit : 0, axis === 'v' ? d * unit : 0);
  const out = [key];
  for (let k = step(key, -1); walls[k]; k = step(k, -1)) out.unshift(k);
  for (let k = step(key, 1); walls[k]; k = step(k, 1)) out.push(k);
  return out;
}
/** Build `n` walls out from `key`: past walls already there, up to the first thing in the way or the budget.
 *  { walls, end (the last one reached), full (the budget stopped it) } */
export function grow(walls, key, dir, n, g, max, unit = 1, busy = undefined) {
  const out = { ...walls }; const [a, b] = STEP[dir];
  let end = key; let full = false;
  for (let i = 0; i < n; i++) {
    const k = moved(end, a * unit, b * unit);
    if (!out[k]) {
      if (!roomFor(g, out, ...parse(k), unit, busy)) break;
      if (Object.keys(out).length >= max) { full = true; break; }
      out[k] = walls[key];
    }
    end = k;
  }
  return { walls: out, end, full };
}
/** These walls moved over together: { walls, keys, ok } (ok: they all fit there). */
export function shift(walls, keys, du, dv, g, unit = 1, busy = undefined) {
  const rest = { ...walls }; for (const k of keys) delete rest[k];
  const to = keys.map((k) => moved(k, du, dv));
  const ok = to.every((k) => roomFor(g, rest, ...parse(k), unit, busy));
  const out = { ...rest }; to.forEach((k, i) => { out[k] = walls[keys[i]]; });
  return { walls: out, keys: to, ok };
}
/** The free spot for a wall nearest (u, v), or null. */
export function nearest(g, walls, u, v, unit = 1, busy = undefined) {
  let best = null; let d0 = Infinity;
  for (let a = 0; a < (g.limit ?? g.cols); a += unit) for (let b = 0; b < (g.limit ?? g.rows); b += unit) {
    const d = Math.hypot(a + unit / 2 - u, b + unit / 2 - v);
    if (d < d0 && roomFor(g, walls, a, b, unit, busy)) { best = [a, b]; d0 = d; }
  }
  return best;
}
