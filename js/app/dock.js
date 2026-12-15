// dock.js: the floating bar of tabs. One highlight glides between our painted icons.
//
//  - Tap a tab: the highlight springs to it. Tap another while it's moving and it turns round from where it is,
//    at the speed it has: there is one spring, never a queue of animations.
//  - Put a finger down and slide: the highlight is the finger, one to one, and each icon swells as it passes.
//    Let go and it carries on at the finger's speed to the tab it was heading for; only then does the tab change.
//  - Swipe the page itself (tab-swipe.js) and the highlight goes along with it (peek).
// Everything is a transform on the thing that moves. Reduced motion: the highlight is simply there.

import { TAB_ORDER } from './motion.js';
import { prefersReducedMotion } from './effects.js';
import { haptic } from './haptics.js';
import { springAt } from '../core/spring.js';
import { project, held, nearest, cover, stretch } from '../core/dock-math.js';

const TAP = { stiffness: 620, damping: 50, mass: 1 };      // lands without a bounce, about 260 ms
const FLICK = { stiffness: 560, damping: 36, mass: 1 };    // thrown: one small overshoot
const SLOP = 8;                                            // px before a press is a slide

let nav = null; let pill = null; let tabs = []; let icons = [];
let centres = []; let step = 72;
let x = 0; let v = 0;            // the highlight's middle (px in the bar) and its speed (px/ms): always the live ones
let run = null;                  // the spring on its way: { from, to, v0, cfg, t0 }
let swallow = 0;                 // until then a click is the tail of a slide, not a tap
let raf = 0; let grab = null; let on = 0; let go = () => {}; let ready = false;

const still = () => prefersReducedMotion() || document.body.classList.contains('rm');

function measure() {
  if (!nav) return;
  const r = nav.getBoundingClientRect();
  if (!r.width) return;
  centres = tabs.map((b) => { const q = b.getBoundingClientRect(); return q.left - r.left + q.width / 2; });
  step = centres.length > 1 ? centres[1] - centres[0] : 72;
  if (run) run.to = centres[on]; else if (!grab) { x = centres[on]; v = 0; }
  paint();
}

function paint() {
  if (!centres.length) return;
  const s = stretch(v);
  pill.style.transform = `translateX(${x.toFixed(2)}px) translateX(-50%) scale(${s.x.toFixed(3)}, ${s.y.toFixed(3)})`;
  icons.forEach((img, i) => {
    const k = cover(x, centres[i], step);
    const press = grab?.press === i && !grab.slide ? 0.93 : 1;
    img.style.transform = `translateY(${(-3 * k).toFixed(2)}px) scale(${((1 + 0.2 * k) * press).toFixed(3)})`;
  });
}

function tick(now) {
  raf = 0;
  if (!run) return;
  const t = now - run.t0;
  const s = springAt(t, { ...run.cfg, from: run.from, to: run.to, v0: run.v0 });
  x = s.x; v = s.v;
  if (t > 60 && Math.abs(x - run.to) < 0.4 && Math.abs(v) < 0.02) { x = run.to; v = 0; run = null; }
  paint();
  if (run) raf = requestAnimationFrame(tick);
}

/** Spring the highlight to `to` from where it is now, with the speed it has now. */
function spring(to, cfg = TAP) {
  if (still() || !ready) { run = null; x = to; v = 0; paint(); return; }
  run = { from: x, to, v0: v, cfg, t0: performance.now() };
  if (!raf) raf = requestAnimationFrame(tick);
}
const stop = () => { run = null; if (raf) cancelAnimationFrame(raf); raf = 0; };

/** The tab that's open now (main.js render). */
export function dockTo(tab) {
  const i = TAB_ORDER.indexOf(tab);
  if (!nav || i < 0) return;
  const same = i === on;
  on = i;
  if (!centres.length) measure();
  if (grab?.slide) return;
  if (!same || Math.abs((run ? run.to : x) - centres[i]) > 0.5) spring(centres[i], run?.cfg || TAP);
  ready = true;
}

/** A page being swiped: the highlight goes the same share of the way. `share`: -1 (the tab before) to 1 (the next). */
export function dockPeek(share) {
  if (!centres.length || grab) return;
  stop(); v = 0;
  x = held(centres[on] + share * step, centres);
  paint();
}
/** The swipe didn't make it: back to the open tab. */
export const dockBack = () => { if (centres.length) spring(centres[on], FLICK); };

function down(e) {
  if (e.button || !e.isPrimary) return;
  const b = e.target.closest('.tab');
  const left = nav.getBoundingClientRect().left;
  grab = { id: e.pointerId, x0: e.clientX, left, off: 0, slide: false, press: tabs.indexOf(b), hist: [[e.clientX, e.timeStamp]], near: on };
  paint();
}
function move(e) {
  if (!grab || e.pointerId !== grab.id) return;
  const at = e.clientX - grab.left;
  if (!grab.slide) {
    if (Math.abs(e.clientX - grab.x0) < SLOP) return;
    grab.slide = true;
    stop();
    // taken by the highlight: it keeps the spot it was held by. Taken elsewhere: it comes over to the finger
    const d = x - at;
    grab.off = Math.abs(d) < step * 0.6 ? d : 0;
    grab.catch = grab.off ? 0 : d;
    grab.t0 = e.timeStamp;
    nav.classList.add('is-sliding');
    try { nav.setPointerCapture(grab.id); } catch { /* the pointer is gone already */ }
  }
  grab.hist.push([e.clientX, e.timeStamp]); if (grab.hist.length > 6) grab.hist.shift();
  // the gap to a finger that landed elsewhere closes in the first 120 ms of the slide
  const gap = grab.catch ? grab.catch * Math.max(0, 1 - (e.timeStamp - grab.t0) / 120) ** 3 : 0;
  x = held(at + grab.off + gap, centres);
  v = speed(grab.hist) * 0.6;   // how much it stretches while held
  const n = nearest(x, centres);
  if (n !== grab.near) { grab.near = n; haptic('tick'); }
  paint();
}
function speed(h) {
  const a = h[0]; const b = h[h.length - 1];
  return b[1] - a[1] > 0 ? (b[0] - a[0]) / (b[1] - a[1]) : 0;
}
function up(e) {
  if (!grab || e.pointerId !== grab.id) return;
  const g = grab; grab = null;
  nav.classList.remove('is-sliding');
  if (!g.slide) { paint(); return; }   // a tap: the button's own click changes the tab
  // the finger had stopped before it lifted: no speed to carry
  const last = g.hist[g.hist.length - 1];
  v = e.type === 'pointercancel' || e.timeStamp - last[1] > 80 ? 0 : speed(g.hist);
  const to = e.type === 'pointercancel' ? on : nearest(x + Math.max(-step, Math.min(step, project(v))), centres);
  // the click that follows a slide isn't a tap
  swallow = performance.now() + 80;
  spring(centres[to], Math.abs(v) > 0.25 ? FLICK : TAP);
  if (to !== on) {
    go(TAB_ORDER[to]);
    // a tab that isn't open yet stays shut: the highlight comes home
    requestAnimationFrame(() => { if (on !== to) spring(centres[on], FLICK); });
  }
}

/** Wire the bar. `change(tab)`: main.js goTab. */
export function wireDock(el, change) {
  nav = el; go = change;
  tabs = TAB_ORDER.map((id) => el.querySelector(`.tab[data-tab="${id}"]`));
  icons = tabs.map((b) => b.querySelector('.tab-img'));
  pill = el.querySelector('.dock-pill');
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('click', (e) => { if (performance.now() < swallow) { e.stopPropagation(); e.preventDefault(); } }, true);
  new ResizeObserver(measure).observe(el);
  measure();
}
