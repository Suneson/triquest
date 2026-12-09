// race-tutorial.js: the club race's tutorial, played over a practice race (bluff-view.js openPractice({ tutorial })).
//
// The coach walks you through one made-up weekend: pick a sport, call your km, train, open your box, Sunday's
// reveal. Each step is a small card with the 3D coach and a ring round the real button. A step either waits for
// Next or for you to do the thing (the call, the box, Sunday's answer). Films and pop-ups hide the card. Seen once
// (settings.raceTut), it comes back from the rules pop-up.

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
 * `at`: the ring's target, `pic`: a scene card over the text, `move`: the coach's move.
 */
const STEPS = [
  { id: 'hello', when: () => on('[data-bl-call]'), pic: 'tut-ready', move: 'wave' },
  { id: 'sport', when: () => on('[data-bl-call]'), at: '.bl-screen .bl-card .bl-legs', move: 'point' },
  { id: 'call', when: () => on('[data-bl-call]'), done: () => !on('[data-bl-call]'), at: '.bl-dial', pic: 'tut-call', move: 'talk', act: true },
  { id: 'sealed', when: () => on('.bl-mine'), done: () => !on('.bl-mine'), at: '.bl-mine', move: 'thumbs', act: true },
  { id: 'train', when: () => on('.bl-lead'), at: '.bl-lead', pic: 'tut-train', move: 'point' },
  { id: 'bars', when: () => on('.bl-teams'), at: '.bl-teams', move: 'think' },
  { id: 'box', when: () => on('[data-bl-box]'), done: () => !on('[data-bl-box]'), at: '[data-bl-box]', pic: 'tut-box', move: 'point', act: true },
  { id: 'cards', when: () => on('.bl-teams') && !on('[data-bl-box]'), at: '.bl-teams', move: 'talk' },
  { id: 'sunday', when: () => on('[data-bl-next]') && on('.bl-lead'), done: () => on('.bl-ask') || !on('.bl-lead'), at: '[data-bl-next]', move: 'point', act: true },
  { id: 'ask', when: () => on('.bl-ask'), done: () => !on('.bl-ask'), at: '.bl-ask', move: 'think', act: true },
  { id: 'reveal', when: () => on('.bl-adds'), at: '.bl-sum', move: 'talk' },
  { id: 'why', when: () => on('.bl-adds'), at: '.bl-why, .bl-teams', move: 'point' },
  { id: 'bye', when: () => on('.bl-adds'), pic: 'tut-ready', move: 'thumbs', last: true },
];

export const raceTutSeen = () => !!store.getSettings()?.raceTut;
const markSeen = () => store.setSetting('raceTut', 1);

/** Starts over `layer` (the practice race's layer). Returns { stop }. */
export function runRaceTutorial(layer) {
  let i = 0; let shownId = null; let coach = null; let gone = false;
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
    const el = s.at && [...document.querySelectorAll(s.at)].find((x) => x.getClientRects().length);
    if (!el) { ring.hidden = true; card.classList.remove('is-up'); return; }
    if (!place.scrolled) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); place.scrolled = true; }
    const r = el.getBoundingClientRect(); const pad = 6;
    Object.assign(ring.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
    ring.hidden = false;
    // the card goes where the target isn't
    card.classList.toggle('is-up', r.top + r.height / 2 > innerHeight * 0.55);
  };
  const show = (s) => {
    shownId = s.id; place.scrolled = false;
    const n = STEPS.filter((x) => !x.last).length;
    root.querySelector('[data-rt-pic]').innerHTML = s.pic ? `<img src="${ART}/${s.pic}.webp" alt="" draggable="false">` : '';
    card.classList.toggle('has-pic', !!s.pic);
    root.querySelector('[data-rt-body]').innerHTML = `
      <p class="rt-who">${esc(t('scene.coach'))} Alberto${s.last ? '' : `<span class="rt-step">${STEPS.indexOf(s) + 1}/${n}</span>`}</p>
      <h3>${esc(t(`raceTut.${s.id}.t`))}</h3><p>${esc(t(`raceTut.${s.id}.d`))}</p>
      <div class="rt-btns">${s.last ? '' : `<button type="button" class="rt-skip" data-rt-skip>${esc(t('raceTut.skip'))}</button>`}
        ${s.act ? `<span class="rt-do">${esc(t('raceTut.yourTurn'))}</span>` : `<button type="button" class="b2 is-confirm rt-next" data-rt-next>${esc(t(s.last ? 'rt.go' : 'guide.next.btn'))}</button>`}</div>`;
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
    if (busy || !s.when()) { root.classList.add('is-hidden'); return; }
    // a step whose moment has passed (the race moved on) is skipped
    if (shownId !== s.id) show(s);
    root.classList.remove('is-hidden');
    place(s);
  };
  const timer = setInterval(tick, 250);
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-rt-skip]')) { haptic('tick'); finish(); return; }
    if (e.target.closest('[data-rt-next]')) {
      const s = STEPS[i]; i += 1; shownId = null;
      if (s?.last) { haptic('win'); finish(); return; }
      tick();
    }
  });
  function stop() {
    if (gone) return; gone = true; clearInterval(timer);
    coach?.dispose(); coach = null; root.classList.add('is-out'); setTimeout(() => root.remove(), 200);
  }
  tick();
  return { stop };
}
