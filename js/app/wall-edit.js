// wall-edit.js: your walls on the base and in the club room, edited where they stand (docs/WALLS.md).
//
// Tap a wall and it's picked up: see-through walls with green arrows show where it can grow. Drag from one (or tap
// it) to build that way; drag the wall itself to move it; Select row picks up its whole line to move or remove.
// diorama-view.js hands the fingers here; base-gl.js draws the walls, the ghosts and the picked-up ones' glow from
// the list drawWalls() puts on the room's picture. Saved in settings `walls: { [geom]: { 'u,v': style } }`.

import { visiting, guestSetting } from './visit-state.js';
import * as store from './store.js';
import { ROOM_GEOMETRY } from '../core/placement.js';
import * as W from '../core/walls.js';
import { clubDoc, putClubPart } from './club-room-state.js';

const WKEY = 'walls';
const all = () => (visiting() ? guestSetting(WKEY) || {} : store.getSettings()[WKEY] || {});
// the club room's are the club's (club-room-state.js)
const keep = (geom, walls) => (geom === 'club-48' && clubDoc() ? putClubPart('walls', walls) : store.setSetting(WKEY, { ...all(), [geom]: walls }));
const level = {};
export const setWallLevel = (geom, n) => { level[geom] = n; };
export const wallBudget = (geom) => W.budget(level[geom] || 1);
/** A floor's saved walls, made safe. */
export const wallsOf = (geom) => W.clean(geom === 'club-48' && clubDoc() ? clubDoc().walls : all()[geom], ROOM_GEOMETRY[geom], W.kindOf(geom), wallBudget(geom), W.unitOf(geom));

// sel: the walls picked up (keys); row: which line of it ('u' | 'v') when a whole row is; live: while a finger's down
const st = { geom: null, sel: [], row: null, live: null, undo: [], busy: () => false };
let last = null;
const redraw = () => { if (last) drawWalls(...last); };
const save = (geom, walls) => {
  st.undo.push({ geom, walls: wallsOf(geom) }); if (st.undo.length > 20) st.undo.shift();
  keep(geom, walls);
};

/** The walls picked up on this floor, or []. */
export const wallSel = (geom) => (st.geom === geom ? st.sel.filter((k) => (st.live?.walls || wallsOf(geom))[k]) : []);
export const wallRow = () => !!st.row;
export const canUndo = (geom) => st.undo.some((x) => x.geom === geom);
export const clearWall = () => { Object.assign(st, { sel: [], row: null, live: null }); redraw(); };
/** Which tiles have an item on them: (u, v) → bool, from the base. */
export const setBusy = (fn) => { st.busy = fn; };
export function selectWall(geom, key) { Object.assign(st, { geom, sel: [key], row: null, live: null }); redraw(); }

const open = (geom, walls) => ([u, v]) => W.roomFor(ROOM_GEOMETRY[geom], walls, u, v, W.unitOf(geom), st.busy);

/** The see-through walls round the one picked up: [{ dir, u, v }] (none with a row, or with no walls left). */
export function ghosts(geom) {
  const sel = wallSel(geom);
  if (sel.length !== 1 || st.row || st.live) return [];
  const walls = wallsOf(geom);
  if (Object.keys(walls).length >= wallBudget(geom)) return [];
  return W.sides(sel[0], W.unitOf(geom)).filter((s) => open(geom, walls)([s.u, s.v]));
}

/** The whole line through the picked-up wall; again, the line the other way (a corner has two); again, just it. */
export function selectRow(geom) {
  const walls = wallsOf(geom); const at = st.row ? st.from : st.sel[0];
  const run = { u: W.row(walls, at, 'u', W.unitOf(geom)), v: W.row(walls, at, 'v', W.unitOf(geom)) };
  const order = run.v.length > run.u.length ? ['v', 'u'] : ['u', 'v'];
  const next = order.slice(st.row ? order.indexOf(st.row) + 1 : 0).find((a) => run[a].length > 1);
  Object.assign(st, next ? { sel: run[next], row: next, from: at } : { sel: [at], row: null });
  redraw();
  return !!next;
}
export function removeSel(geom) {
  const walls = wallsOf(geom); for (const k of wallSel(geom)) delete walls[k];
  Object.assign(st, { sel: [], row: null });
  save(geom, walls);
}
/** The next style for what's picked up. */
export const nextStyle = (geom) => { const o = W.STYLES[W.kindOf(geom)]; return o[(o.indexOf(wallsOf(geom)[wallSel(geom)[0]]) + 1) % o.length]; };
export function restyle(geom) { const walls = wallsOf(geom); const s = nextStyle(geom); for (const k of wallSel(geom)) walls[k] = s; save(geom, walls); }
export function undoWall(geom) {
  const i = st.undo.findLastIndex((x) => x.geom === geom); if (i < 0) return;
  const [was] = st.undo.splice(i, 1);
  Object.assign(st, { sel: st.sel.filter((k) => was.walls[k]), row: null });
  keep(geom, was.walls);
}
/** A new wall on the free spot nearest (u, v), picked up: its key, or null when there's no room or none left. */
export function addWall(geom, style, u, v) {
  const walls = wallsOf(geom);
  if (Object.keys(walls).length >= wallBudget(geom)) return null;
  const spot = W.nearest(ROOM_GEOMETRY[geom], walls, u, v, W.unitOf(geom), st.busy);
  if (!spot) return null;
  const key = spot.join(',');
  Object.assign(st, { geom, sel: [key], row: null, live: null });
  save(geom, { ...walls, [key]: style });
  return key;
}

// ---- a finger on a ghost (build) or on the wall itself (move) ----

export function growStart(geom, dir) {
  const before = wallsOf(geom);
  st.live = { kind: 'grow', dir, key: st.sel[0], before, n: -1 };
  growTo(geom, 1);
}
function growTo(geom, n) {
  const l = st.live; if (l.n === n) return false;
  l.n = n;
  const r = W.grow(l.before, l.key, l.dir, n, ROOM_GEOMETRY[geom], wallBudget(geom), W.unitOf(geom), st.busy);
  const changed = r.end !== l.end;
  Object.assign(l, { walls: r.walls, end: r.end, full: r.full }); st.sel = [r.end];
  redraw();
  return changed;
}
export function moveStart(geom, tile) { st.live = { kind: 'move', before: wallsOf(geom), sel: [...st.sel], from: st.from, a: tile, du: 0, dv: 0, ok: true }; }
/** The finger's on this tile now: true when something moved. */
export function wallMove(geom, tile) {
  const l = st.live; if (!l || !tile) return false;
  const n = W.unitOf(geom);
  if (l.kind === 'grow') {
    const [u, v] = l.key.split(',').map(Number);
    const along = l.dir[1] === 'u' ? tile.u - u : tile.v - v;
    return growTo(geom, Math.max(0, l.dir[0] === '+' ? Math.floor(along / n) : Math.ceil(-along / n)));
  }
  l.a ||= tile;
  const step = (d) => Math.round(d / n) * n;
  const du = step(tile.u - l.a.u); const dv = step(tile.v - l.a.v);
  if (du === l.du && dv === l.dv) return false;
  const r = W.shift(l.before, l.sel, du, dv, ROOM_GEOMETRY[geom], n, st.busy);
  Object.assign(l, { du, dv, ok: r.ok, walls: r.walls }); st.sel = r.keys;
  redraw();
  return true;
}
export const wallBad = () => st.live?.kind === 'move' && !st.live.ok;
/** The finger's up: { changed, bad, full }. */
export function wallEnd(geom) {
  const l = st.live; if (!l) return {};
  st.live = null;
  if (l.kind === 'move') {
    const moved = !!(l.du || l.dv);
    if (!moved || !l.ok) { st.sel = l.sel; redraw(); return { bad: moved }; }
    if (st.row) st.from = W.moved(l.from, l.du, l.dv);
  } else if (Object.keys(l.walls).length === Object.keys(l.before).length) { redraw(); return { full: l.full }; }
  save(geom, l.walls);
  return { changed: true, full: l.full };
}
export function wallCancel() {
  const l = st.live; if (!l) return;
  st.live = null; st.sel = l.sel || [l.key]; redraw();
}

/** The walls for base-gl.js (buildWalls), on the room's picture: each one's tile, style, the neighbours it joins and
 *  whether it's picked up (u,v,style,e,s,sel;...); the ghosts the same way, with their side. */
export function drawWalls(artEl, geom) {
  last = [artEl, geom];
  const walls = (st.geom === geom && st.live?.walls) || wallsOf(geom);
  const unit = W.unitOf(geom);
  const sel = new Set(wallSel(geom));
  const list = W.pieces(walls, unit).map((p) => `${p.u},${p.v},${p.style},${p.e ? 1 : 0},${p.s ? 1 : 0},${sel.has(`${p.u},${p.v}`) ? (wallBad() ? 2 : 1) : 0}`).join(';');
  const gh = ghosts(geom).map((g) => `${g.u},${g.v},${g.dir}`).join(';');
  let el = artEl.querySelector('.dg-walls');
  if (!list) { el?.remove(); return; }
  if (!el) { el = document.createElement('div'); el.className = 'dg-walls'; el.hidden = true; artEl.append(el); }
  const want = { w: list, g: gh, geom, unit: String(unit) };
  for (const [k, v] of Object.entries(want)) if (el.dataset[k] !== v) el.dataset[k] = v;
}
