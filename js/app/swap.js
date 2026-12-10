// swap.js — the Journal's state changes move instead of jumping.
//
// The Journal redraws itself on every tap (render() in main.js), so a CSS transition never sees the
// old state. These run right after the redraw, from where things were a moment before:
//  - Journal / Events: the cream pill slides over from the side it was on;
//  - a day in the week strip: the picked day pops up on a spring and its ribbon lifts;
//  - whatever the tap brought in (the day's session, the other side's page) rises in, a hair apart.
// Each tap starts from the live position, a slide still in flight included, so quick taps never jump.
// Compositor only (translate, scale, opacity). Under reduced motion only the fade is left.

import { DUR, EASE_OUT, SPRING, springSamples } from '../core/spring.js';
import { prefersReducedMotion } from './effects.js';

const still = () => prefersReducedMotion() || document.body.classList.contains('rm');
const play = (el, frames, opts) => { try { return el?.animate(frames, opts) || null; } catch { return null; } };

/** Where the Journal/Events pill is right now, mid-slide included. Call it before the redraw. */
export function pillFrom() {
  const on = document.querySelector('.ev-side[aria-selected="true"]');
  if (!on) return null;
  const moved = parseFloat(getComputedStyle(on, '::before').translate) || 0;
  return on.getBoundingClientRect().left + moved;
}

/** After the redraw: the pill slides from `from` (pillFrom) to the side now picked. */
export function slidePill(from) {
  const to = document.querySelector('.ev-side[aria-selected="true"]');
  if (!to || from == null || still()) return;
  const dx = from - to.getBoundingClientRect().left;
  if (Math.abs(dx) < 1) return;
  play(to, [{ translate: `${dx.toFixed(1)}px 0` }, { translate: '0 0' }], { duration: DUR.enter, easing: EASE_OUT, pseudoElement: '::before' });
}

/** What a tap brought in rises a few px and fades in, one after another (30 ms apart). */
export function riseIn(els) {
  const list = [...els].filter(Boolean);
  const calm = still();
  list.forEach((el, i) => play(el, calm
    ? [{ opacity: 0 }, { opacity: 1 }]
    : [{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }],
  { duration: calm ? DUR.toggle : DUR.enter, easing: EASE_OUT, delay: calm ? 0 : Math.min(i * DUR.stagger, DUR.staggerMax), fill: 'backwards' }));
}

/** After a day is picked and the Journal redrawn: the day pops, its ribbon lifts, its plan rises in. */
export function dayPicked(date) {
  const chip = document.querySelector(`.jh-day[data-date="${CSS.escape(date || '')}"]`);
  riseIn(document.querySelectorAll('.jh > .home-date, .jh > .jh-card'));
  if (!chip || still()) return;
  const { values, duration } = springSamples({ ...SPRING.pop, from: 0, to: 1 }, { rest: 0.01 });
  play(chip, values.map((p) => ({ scale: (0.9 + 0.1 * p).toFixed(4), transformOrigin: '50% 100%' })), { duration, easing: 'linear' });
  play(chip.parentElement?.querySelector('.jh-flap'), [{ translate: '0 6px' }, { translate: '0 0' }], { duration: DUR.enter, easing: EASE_OUT });
}
