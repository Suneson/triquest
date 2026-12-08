// seats.js: where you can sit in the club room (docs/CLUB-ROOM.md). Pure.
//
// Each seat is given for the item facing a (its front towards +v): `x` along its width and `y` from its back to its
// front, both as a share of its footprint, `h` the cushion's height in tiles and `turn` which way you face on it, in
// quarter turns from the item's own front (a corner sofa's other arm). A `stool` has no back: it's never drawn over you. Turning the item turns its seats with it.

const S = (x, y, h, turn = 0, stool = false) => ({ x, y, h, turn, stool });
export const SEATS = {
  'clan-chesterfield-sofa': [S(0.34, 0.6, 0.84), S(0.66, 0.6, 0.84)],
  'clan-chesterfield-armchair': [S(0.5, 0.6, 0.67)],
  'clan-wingback-chair': [S(0.5, 0.6, 0.62)],
  'clan-corner-sofa': [S(0.68, 0.3, 0.7), S(0.3, 0.68, 0.7, 1)],
  'clan-ottoman': [S(0.5, 0.5, 0.74, 0, true)],
  'clan-bar-stool': [S(0.5, 0.5, 1.41, 0, true)],
  'clan-leather-bench': [S(0.34, 0.6, 0.67), S(0.66, 0.6, 0.67)],
};
export const canSit = (id) => Object.hasOwn(SEATS, id);

const TURNS = { a: 0, b: 1, c: 2, d: 3 };
/**
 * A seat in the room: { u, v, y, yaw, back, stool }. `it` is the item as it stands (placement.js orient), `p` its corner.
 * yaw: radians, 0 facing +v. `back`: its back is to the camera, so the item is drawn over you.
 */
export function seatAt(it, p, n = 0) {
  const s = SEATS[it?.id]?.[n]; if (!s || !p) return null;
  let { x, y } = s;
  const k = TURNS[it.face] || 0;
  // a quarter turn takes the front from +v to +u: (x, y) to (y, 1 - x)
  for (let i = 0; i < k; i++) [x, y] = [y, 1 - x];
  const q = (k + s.turn) % 4;
  return { u: p.u + x * it.w, v: p.v + y * it.h, y: s.h, yaw: [0, Math.PI / 2, Math.PI, -Math.PI / 2][q], back: q >= 2 && !s.stool, stool: s.stool };
}
