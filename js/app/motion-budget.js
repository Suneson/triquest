// motion-budget.js: when the base's figures (your athlete, the builders) may move.
//
// A phone left on the base drew it 30 times a second for as long as it stayed open, to keep the figures
// breathing. Now, after SLEEP_MS with no touch, key or scroll, they hold still and the base isn't redrawn
// at all (base-gl.js, walker.js); the first touch wakes them where they stood.

export const SLEEP_MS = 40000;
let touched = typeof performance !== 'undefined' ? performance.now() : 0;
const wakers = new Set();

/** No input for SLEEP_MS: the figures stand still. */
export const asleep = () => performance.now() - touched > SLEEP_MS;

/** Call `fn` when input wakes the figures; returns a function that stops it. */
export function onWake(fn) { wakers.add(fn); return () => wakers.delete(fn); }

function poke() {
  const was = asleep();
  touched = performance.now();
  if (was) for (const fn of [...wakers]) { try { fn(); } catch { /* a figure that's gone */ } }
}

if (typeof window !== 'undefined') {
  for (const ev of ['pointerdown', 'keydown', 'wheel']) window.addEventListener(ev, poke, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poke(); });
}
