// dock-math.js: the sums behind the dock (js/app/dock.js). Pure: no DOM, no timers, so they can be tested.

/** Where a flick comes to rest (px from where it was let go), as a scroll slows down. `v` in px/ms. */
export const project = (v, d = 0.99) => (v * d) / (1 - d);

/** Past the first or last tab the highlight gives less and less, instead of stopping dead. */
export function rubber(over, dim, c = 0.55) {
  const a = Math.abs(over);
  return Math.sign(over) * ((a * dim * c) / (dim + c * a));
}

/** The highlight's middle for a finger at `x`, between the first and last tab's middles. */
export function held(x, centres) {
  const lo = centres[0]; const hi = centres[centres.length - 1]; const step = centres.length > 1 ? centres[1] - lo : 60;
  if (x < lo) return lo + rubber(x - lo, step);
  if (x > hi) return hi + rubber(x - hi, step);
  return x;
}

/** The tab nearest to `x`. */
export function nearest(x, centres) {
  let best = 0;
  centres.forEach((c, i) => { if (Math.abs(c - x) < Math.abs(centres[best] - x)) best = i; });
  return best;
}

/** How much the highlight covers a tab: 1 right on it, 0 a whole tab away. Smooth at both ends. */
export function cover(x, centre, step) {
  const k = Math.max(0, 1 - Math.abs(x - centre) / step);
  return k * k * (3 - 2 * k);
}

/** The highlight stretches the way it moves (px/ms), and is as much thinner: at most an eighth. */
export function stretch(v) {
  const s = Math.min(0.125, Math.abs(v) * 0.09);
  return { x: 1 + s, y: 1 - s * 0.7 };
}
