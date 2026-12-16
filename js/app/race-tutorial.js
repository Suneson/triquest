// race-tutorial.js: the club race's tutorial, played over a practice race (bluff-view.js openPractice({ tutorial })).
//
// The coach walks you through one made-up weekend: pick a sport, call your km, train, open your box, Sunday's
// reveal. The first step is the coach, big, on his own; then each step is a small card with a ring round the real
// control. Every step moves on with Next (Next presses the step's button for you: the call, the box, Sunday's
// answer). While it runs only the ringed control takes touches, so nobody can jump ahead and leave the card behind.
// Films and pop-ups hide the card. Seen once (settings.raceTut), it comes back from the rules pop-up.

import * as store from './store.js';
import { esc } from './ui.js';
import { haptic } from './haptics.js';
import { mountCoach } from './coach3d.js';
import { t } from '../core/i18n.js';

const ART = 'icons/UI/bluff';
const q = (s) => document.querySelector(s);
const on = (s) => { const el = q(s); return !!el && el.getClientRects().length > 0; };

/**
 * The steps, in order. `when`: on screen now (the card waits for it), `done`: what moves it on (else Next),
 * `at`: the ring's target, `pic`: a scene card over the text, `move`: the coach's move,
 * `touch`: what you may tap on this step, `press`: the button Next presses, `intro`: the coach big on his own.
 */
const STEPS = [
  { id: 'hello', when: () => on('[data-rc-call]'), intro: true, move: 'wave' },
  { id: 'sport', when: () => on('[data-rc-call]'), at: '.bl-screen .rc-q', move: 'point' },
  { id: 'call', when: () => on('[data-rc-call]'), done: () => !on('[data-rc-call]'), at: '.bl-screen .rc-pick', touch: '.bl-screen .rc-pick', press: '.bl-screen [data-rc-call]', pic: 'tut-call', move: 'talk' },
  { id: 'sealed', when: () => on('.rc-callout'), done: () => !on('.rc-callout'), at: '.rc-callout', press: '.bl-screen [data-rc-next]', move: 'thumbs' },
  { id: 'board', when: () => on('.bl-screen .rc-score'), done: () => on('.bl-screen .rc-mine .is-done'), at: '.bl-screen .rc-score', press: '.bl-screen [data-rc-next]', move: 'point' },
  { id: 'part', when: () => on('.bl-screen .rc-mine .is-done'), at: '.bl-screen .rc-mine', pic: 'tut-train', move: 'talk' },
  { id: 'box', when: () => on('[data-rc-box]'), done: () => !on('[data-rc-box]'), at: '[data-rc-box]', touch: '[data-rc-box]', press: '[data-rc-box]', pic: 'tut-box', move: 'point' },
  { id: 'team', when: () => on('.bl-screen .rc-teams') && !on('[data-rc-box]'), at: '.bl-screen .rc-teams', move: 'talk' },
  { id: 'sunday', when: () => on('.bl-screen [data-rc-next]') && !on('[data-rc-ask]'), done: () => on('[data-rc-ask]') || on('.rc-score.is-over'), at: '.bl-screen [data-rc-next]', press: '.bl-screen [data-rc-next]', move: 'point' },
  { id: 'ask', when: () => on('[data-rc-ask]'), done: () => !on('[data-rc-ask]'), at: '[data-rc-ask]', touch: '[data-rc-ask] [data-rc-next]', press: '[data-rc-ask] [data-rc-next]', move: 'think' },
  { id: 'result', when: () => on('.rc-score.is-over'), at: '.rc-score.is-over', move: 'talk' },
  { id: 'bye', when: () => on('.rc-score.is-over'), pic: 'tut-ready', move: 'thumbs', last: true },
];

export const raceTutSeen = () => !!store.getSettings()?.raceTut;
const markSeen = () => store.setSetting('raceTut', 1);

/** Starts over `layer` (the practice race's layer). Returns { stop }. */
export function runRaceTutorial(layer) {
  let i = 0; let shownId = null; let coach = null; let gone = false; let pressing = false; let missSince = 0;
  const seen = (sel) => sel && [...document.querySelectorAll(sel)].find((x) => x.getClientRects().length);
  const root = document.createElement('div');
  root.className = 'rt-layer';
  root.innerHTML = `<div class="rt-ring" aria-hidden="true"></div><section class="rt-card" role="dialog" aria-live="polite" aria-label="${esc(t('raceTut.title'))}">
      <div class="rt-pic" data-rt-pic></div>
      <div class="rt-row"><canvas class="rt-coach" aria-hidden="true"></canvas><div class="rt-body" data-rt-body></div></div></section>`;
  document.body.append(root);
  const ring = root.querySelector('.rt-ring'); const card = root.querySelector('.rt-card');
  mountCoach(root.querySelector('.rt-coach'), 'alberto').then((c) => {
    if (!c) return; if (gone) { c.dispose(); return; }
    coach = c; root.classList.add('has-coach'); coach.play(STEPS[i]?.move || 'idle', { once: true, then: 'idle' });
  });

  const finish = () => { markSeen(); stop(); };
  const place = (s) => {
    const el = !s.intro && seen(s.at);
    if (!el) { ring.hidden = true; card.classList.remove('is-up'); return; }
    // once per step, straight to the middle (a smooth scroll leaves the ring behind)
    if (!place.scrolled) { el.scrollIntoView({ block: 'center' }); place.scrolled = true; }
    // the ring hugs what's drawn: the union of the children (an element can reach under its neighbours)
    const kids = [...el.children].map((x) => x.getBoundingClientRect()).filter((b) => b.width && b.height);
    const box = el.getBoundingClientRect();
    const r = { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
    if (kids.length) {
      r.top = Math.max(box.top, Math.min(...kids.map((b) => b.top)) - 8);
      r.bottom = Math.min(box.bottom, Math.max(...kids.map((b) => b.bottom)) + 8);
    }
    r.width = r.right - r.left; r.height = r.bottom - r.top;
    // the card goes where the target isn't, and drops its picture when they'd overlap
    const up = r.top + r.height / 2 > innerHeight * 0.5;
    card.classList.toggle('is-up', up);
    const c = card.getBoundingClientRect();
    if (up ? c.bottom > r.top - 8 : c.top < r.bottom + 8) card.classList.add('no-pic');
    const pad = 6;
    Object.assign(ring.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
    ring.hidden = false;
  };
  const show = (s) => {
    shownId = s.id; place.scrolled = false;
    const n = STEPS.filter((x) => !x.last).length;
    root.querySelector('[data-rt-pic]').innerHTML = s.pic ? `<img src="${ART}/${s.pic}.webp" alt="" draggable="false">` : '';
    card.classList.toggle('has-pic', !!s.pic); card.classList.remove('no-pic');
    root.classList.toggle('is-intro', !!s.intro);
    root.querySelector('[data-rt-body]').innerHTML = `
      <p class="rt-who">${esc(t('scene.coach'))} Alberto${s.last ? '' : `<span class="rt-step">${STEPS.indexOf(s) + 1}/${n}</span>`}</p>
      <h3>${esc(t(`raceTut.${s.id}.t`))}</h3><p>${esc(t(`raceTut.${s.id}.d`))}</p>
      <div class="rt-btns">${s.last ? '' : `<button type="button" class="rt-skip" data-rt-skip>${esc(t('raceTut.skip'))}</button>`}
        <button type="button" class="b2 is-confirm rt-next" data-rt-next>${esc(t(s.last ? 'raceTut.go' : 'guide.next.btn'))}</button></div>`;
    card.classList.remove('is-in'); void card.offsetWidth; card.classList.add('is-in');
    coach?.play(s.move || 'talk', { once: true, then: 'idle' });
    haptic('tick');
  };
  const tick = () => {
    if (gone) return;
    if (!layer.isConnected) { stop(); return; }
    const s = STEPS[i];
    if (!s) { finish(); return; }
    // a film or a pop-up over the race: out of the way
    const busy = on('[data-bl-skip]') || !!q('.sg-rules-layer, .bluff-pop, .sg-pop');
    if (s.done && shownId === s.id && s.done()) { i += 1; shownId = null; root.classList.add('is-hidden'); return; }
    if (busy) { missSince = 0; root.classList.add('is-hidden'); return; }
    if (!s.when()) {
      root.classList.add('is-hidden');
      // the race got ahead of the card: after a moment, catch up with it rather than wait for ever
      missSince ||= Date.now();
      if (Date.now() - missSince > 1500) {
        const j = STEPS.findIndex((x, k) => k > i && x.when());
        if (j > i) { i = j; shownId = null; missSince = 0; }
      }
      return;
    }
    missSince = 0;
    // a step whose moment has passed (the race moved on) is skipped
    if (shownId !== s.id) show(s);
    root.classList.remove('is-hidden');
    place(s);
  };
  const timer = setInterval(tick, 250);
  // the ring follows its target every frame (the race scrolls and grows under it)
  const follow = () => {
    if (gone) return;
    const s = STEPS[i]; if (s && shownId === s.id && !root.classList.contains('is-hidden')) place(s);
    requestAnimationFrame(follow);
  };
  requestAnimationFrame(follow);
  // only the ringed control takes touches while the coach talks; films and pop-ups are free
  const guard = (e) => {
    if (gone || pressing || root.contains(e.target) || !layer.contains(e.target)) return;
    if (on('[data-bl-skip]') || q('.sg-rules-layer, .bluff-pop, .sg-pop')) return;
    const s = STEPS[i];
    if (s?.touch && shownId === s.id && e.target.closest(s.touch)) return;
    e.preventDefault(); e.stopPropagation();
  };
  const KINDS = ['click', 'pointerdown', 'mousedown', 'touchstart'];
  for (const k of KINDS) window.addEventListener(k, guard, { capture: true, passive: false });
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-rt-skip]')) { haptic('tick'); finish(); return; }
    if (e.target.closest('[data-rt-next]')) {
      const s = STEPS[i];
      if (s?.last) { haptic('win'); finish(); return; }
      // a step that waits on the race: Next presses its button, and the step ends when the race moves on
      const b = s?.press && seen(s.press);
      if (b) { pressing = true; try { b.click(); } finally { pressing = false; } root.classList.add('is-hidden'); return; }
      // Next never does nothing: with no button to press (the race already moved on), it just moves on too
      i += 1; shownId = null; tick();
    }
  });
  function stop() {
    if (gone) return; gone = true; clearInterval(timer);
    for (const k of KINDS) window.removeEventListener(k, guard, { capture: true });
    coach?.dispose(); coach = null; root.classList.add('is-out'); setTimeout(() => root.remove(), 200);
  }
  tick();
  return { stop };
}
