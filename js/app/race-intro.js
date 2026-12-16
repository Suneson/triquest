// race-intro.js: the club race's hype intro, full screen: both clubs slide in, every call is shown, go. When the calls
// lock on Thursday, and when the race starts on Friday: once each, per race and phone. A tap anywhere skips it.
// With reduced motion everything simply fades in, all at once.

import { esc } from './ui.js';
import { openLayer, closeLayer } from './nav.js';
import { haptic } from './haptics.js';
import { prefersReducedMotion } from './effects.js';
import { EASE_OUT, EASE_IN, DUR, SPRING, springEasing } from '../core/spring.js';
import { t } from '../core/i18n.js';
import { pic, short, nameOf, teamName, teamArt, sportArt, amt } from './race-cast.js';

const SEEN = 'moske-race-intros';   // the intros this phone has shown: ["12:ready", "12:race"]
const read = () => { try { return JSON.parse(localStorage.getItem(SEEN) || '[]'); } catch { return []; } };
/** Which intro this race is due on this phone: 'ready', 'race' or null. Someone who first looks on Saturday afternoon has missed it. */
export function introDue(s, seen = read()) {
  const kind = ['ready', 'race'].includes(s?.phase) ? s.phase : null;
  if (!kind || !s.race || s.race.v < 3 || (kind === 'race' && new Date(s.now) - new Date(s.go) > 36 * 36e5)) return null;
  return seen.includes(`${s.race.id}:${kind}`) ? null : kind;
}
const keep = (id, kind) => { try { localStorage.setItem(SEEN, JSON.stringify([...read(), `${id}:${kind}`].slice(-12))); } catch { /* private mode */ } };

/** Plays it. `again`: the practice's, so it isn't kept as seen. Resolves when it's gone. */
export function playIntro(s, kind, { again = false } = {}) {
  if (!again) keep(s.race.id, kind);
  const still = prefersReducedMotion() || document.body.classList.contains('rm'); let out = false; let done; let timer = 0;
  const ended = new Promise((ok) => { done = ok; });
  const root = openLayer('race-intro', { className: 'gear-layer rc-intro-layer', instant: true, reuse: false, onClose: () => { out = true; clearTimeout(timer); done(); } });
  const { teams, sport, size } = s.race;
  const list = (x) => x.players.filter((p) => p.spot === 'in');
  const call = (p) => (p.calls ? Object.entries(p.calls).map(([k, n]) => `<span>${sport === 'tri' ? pic(sportArt(k), '', t(`bl.sport.${k}`)) : ''}${esc(amt(n, k))}</span>`).join('') : '<span>?</span>');
  const side = (x, i) => `<section class="rc-in-side is-${i ? 'them' : 'us'}"><header>${pic(teamArt(x))}<h2>${esc(teamName(x))}</h2></header>
    <ul class="${size > 3 ? 'is-many' : ''}">${list(x).map((p) => `<li data-in="call"><b>${esc(short(nameOf(p, s.me?.key)))}</b><em>${call(p)}</em></li>`).join('')}</ul></section>`;
  root.innerHTML = `<div class="rc-intro" role="dialog" aria-modal="true" aria-label="${esc(t(`rc.intro.${kind}`))}">
    ${side(teams[0], 0)}<div class="rc-in-mid"><span data-in="vs">${pic('icons/siege/vs-crest.webp')}</span><p data-in="sport">${pic(sportArt(sport))}<b>${esc(t('rc.queueName', { sport: t(`rc.sport.${sport}`), n: size }))}</b></p></div>${side(teams[1], 1)}
    <p class="rc-in-go" data-in="go">${esc(t(`rc.intro.${kind}`))}</p><button type="button" class="rc-in-skip">${esc(t('rc.intro.tap'))}</button></div>`;
  const box = root.firstElementChild; const all = (k, el = box) => [...el.querySelectorAll(`[data-in="${k}"]`)];
  const leave = () => {
    if (out) return; out = true; clearTimeout(timer);
    box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DUR.sheetOut, easing: EASE_IN, fill: 'forwards' }).finished.catch(() => {}).then(() => closeLayer(root));
  };
  box.onclick = () => { haptic('tick'); leave(); };
  box.querySelector('button').focus({ preventScroll: true });
  if (still) { box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUR.enter }); timer = setTimeout(leave, 6000); return ended; }

  // the clubs from their own sides, the crest between them, every call in turn (both clubs at once), then go
  const pop = springEasing(SPRING.pop); const put = (el, frames, delay, o = {}) => el.animate(frames, { duration: DUR.sheetIn, easing: EASE_OUT, ...o, delay, fill: 'backwards' });
  const [us, them] = box.querySelectorAll('.rc-in-side');
  put(us, [{ transform: 'translateX(-100%)' }, { transform: 'none' }], 0); put(them, [{ transform: 'translateX(100%)' }, { transform: 'none' }], 0);
  put(all('vs')[0], [{ opacity: 0, transform: 'scale(1.7)' }, { opacity: 1, transform: 'scale(1)' }], 260, pop); setTimeout(() => { if (!out) haptic('win'); }, 300);
  put(all('sport')[0], [{ opacity: 0 }, { opacity: 1 }], 480);
  const most = Math.max(...teams.map((x) => list(x).length)); const gap = most > 3 ? 150 : 240;
  for (const el of [us, them]) all('call', el).forEach((li, i) => put(li, [{ opacity: 0, transform: `translateX(${el === us ? -28 : 28}px)` }, { opacity: 1, transform: 'none' }], 700 + i * gap));
  for (let i = 0; i < most; i++) setTimeout(() => { if (!out) haptic('tick'); }, 700 + i * gap);
  const last = 700 + most * gap + 350;
  put(all('go')[0], [{ opacity: 0, transform: 'scale(.9, .8)' }, { opacity: 1, transform: 'none' }], last, pop);
  timer = setTimeout(leave, last + (kind === 'ready' ? 2600 : 1900));
  return ended;
}
