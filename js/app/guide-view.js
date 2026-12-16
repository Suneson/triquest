// guide-view.js: the first-run guide on screen (rules in js/core/guide.js, docs/GUIDE.md).
//
// - A part of the game that isn't open yet keeps its tab or building, with a lock: a tap says what opens it.
// - When a part opens, the coach says so; the first time the player goes in, the coach walks them through it in a
//   few lines (a dialogue box over the screen, tap to go on). Settings → "Coach's tips again" shows them all again.
// - render() hands the guide the player each time (syncGuide); the guide's state is kept in settings.guide.

import * as store from './store.js';
import { dialogue, esc } from './ui.js';
import { toast, typeLines } from './effects.js';
import { haptic } from './haptics.js';
import { mountCoach, COACHES } from './coach3d.js';
import { svg } from '../core/icons.js';
import { t, tList } from '../core/i18n.js';
import { clubState } from './clubs-state.js';
import { isOpen, blocker, start, newlyOpen, nextUp, stepOfTab, wantsIntro, guideState } from '../core/guide.js';

let player = { level: 1, workouts: 0, club: false };
let showing = null;   // the intro on screen: a promise
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const raw = () => store.getSettings()?.guide || null;
const keep = (g) => store.setSetting('guide', g);
const state = () => guideState(raw());
export const stepName = (id) => t(`guide.${id}.name`);

/** The player now, from the app's ctx (render). Saves the guide's first state, and announces what has opened. */
export function syncGuide(ctx) {
  const club = !!clubState().board || !!raw()?.club;
  player = { level: ctx.acct?.level || 1, workouts: (ctx.workouts || []).filter((w) => w.completed).length, club };
  let g = raw();
  if (!g?.v) { g = start(g, player); keep(g); return; }
  g = guideState(g);
  if (club && !g.club) { g.club = true; keep(g); return; }
  const fresh = newlyOpen(player, g);
  if (fresh.length) {
    for (const id of fresh) g.told[id] = 1;
    keep(g);
    // after the first workout the coach comes straight in (chests are shown on Home), the rest is a line
    setTimeout(() => {
      const first = fresh.includes('chests') ? quiet().then(() => introFor('chests')) : null;
      // the "it's open" lines wait for the coach to finish, so they don't cover his box
      wait(900).then(() => first).then(() => showing).then(() => {
        for (const id of fresh.filter((x) => x !== 'chests')) {
          haptic('levelUp');
          toast(`<b>${esc(t('guide.unlocked', { name: stepName(id) }))}</b>`, { icon: svg('star'), duration: 4200 });
        }
      });
    }, 600);
  }
  paintTabs(g);
}

/** Locks on the tabs that aren't open yet. */
function paintTabs(g = state()) {
  document.querySelectorAll('.tab[data-tab]').forEach((tab) => {
    const id = stepOfTab(tab.dataset.tab);
    const locked = !!id && !isOpen(id, player, g);
    tab.classList.toggle('is-locked', locked);
    let pad = tab.querySelector('.tab-lock');
    if (locked && !pad) { pad = document.createElement('i'); pad.className = 'tab-lock'; pad.setAttribute('aria-hidden', 'true'); pad.innerHTML = svg('lock'); tab.append(pad); }
    if (!locked) pad?.remove();
    const lbl = tab.querySelector('.tab-lbl')?.textContent || '';
    if (locked) tab.setAttribute('aria-label', `${lbl}, ${lockedLine(id, g)}`); else tab.removeAttribute('aria-label');
  });
}

/** Why `id` is shut, in a sentence. */
export function lockedLine(id, g = state()) {
  const b = blocker(id, player, g);
  if (!b) return '';
  const name = stepName(id);
  if (b.kind === 'level') return t('guide.locked.level', { name, n: b.n, level: player.level });
  if (b.kind === 'workouts') return t('guide.locked.workouts', { name });
  if (b.kind === 'club') return t('guide.locked.club', { name });
  return t('guide.locked.siege', { name });
}

/** Whether part `id` of the game is open to the player now. */
export const guideOpen = (id) => isOpen(id, player, state());

/** The tab a saved or tapped tab may show: a shut one falls back to Home. */
export const tabAllowed = (tab) => { const id = stepOfTab(tab); return !id || guideOpen(id); };

/**
 * Going into part `id`: shut, the coach says what opens it and it returns false. Open, it returns true, and the
 * first time the coach's intro plays over it.
 */
export function gate(id) {
  if (!guideOpen(id)) {
    haptic('refuse');
    toast(esc(lockedLine(id)), { icon: svg('lock'), duration: 3600 });
    return false;
  }
  if (wantsIntro(id, state())) setTimeout(() => introFor(id), 450);
  return true;
}

/** Played a Siege board: Club Wars opens. */
export function markSiegePlayed() {
  const g = state();
  if (g.siegePlayed) return;
  g.siegePlayed = true; keep(g);
}

/** The player has been told about `ids` already (welcome.js): no coach's intro for them. */
export function markSeen(...ids) {
  const g = state(); ids.forEach((id) => { g.seen[id] = 1; }); keep(g);
}

/** Settings: every intro again, the next time each part is opened. */
export function replayIntros() {
  const g = state(); g.seen = {}; keep(g);
}

/** The next part to open, for Home's line under the week ("Next up: the shop at level 3"). */
export function nextUpLine() {
  const n = nextUp(player, state());
  if (!n) return '';
  const b = n.blocker; const name = stepName(n.id);
  if (b.kind === 'level') return t('guide.next.level', { name, n: b.n });
  if (b.kind === 'workouts') return t('guide.next.workouts', { name });
  if (b.kind === 'club') return t('guide.next.club', { name });
  return t('guide.next.siege', { name });
}

/** Once nothing is open over the page: the coach never talks over a level up or a chest. */
const quiet = () => new Promise((ok) => { const look = () => (document.querySelector('.layer, .cx-banner') ? setTimeout(look, 500) : ok()); look(); });

/** The coach's intro to `id`: his lines one at a time in a dialogue box over the screen. Resolves when done. */
export function introFor(id) {
  const g = state();
  if (!wantsIntro(id, g)) return Promise.resolve();
  g.seen[id] = 1; keep(g);
  const lines = tList(`guide.${id}.lines`);
  if (!lines.length) return Promise.resolve();
  const run = () => new Promise((done) => {
    let i = 0;
    const root = document.createElement('div');
    root.className = 'gd-layer';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', stepName(id));
    // one of the two coaches, the same one each time for a part
    const who = COACHES[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % COACHES.length];
    const coachName = `${t('scene.coach')} ${who[0].toUpperCase()}${who.slice(1)}`;
    root.innerHTML = '<div class="gd-panel"><canvas class="gd-coach" aria-hidden="true"></canvas><div class="gd-body" data-gd-body></div></div>';
    let coach = null;
    const move = () => {
      if (!coach) return;
      const last = i === lines.length - 1;
      coach.play(i === 0 ? 'wave' : last ? 'thumbs' : ['talk', 'point', 'think'][i % 3], { once: true, then: 'talk' });
      // talking while the line types, then standing
      clearTimeout(move.t); move.t = setTimeout(() => coach?.play('idle'), 900 + lines[i].length * 35);
    };
    mountCoach(root.querySelector('.gd-coach'), who).then((c) => {
      if (!c) return; if (!root.isConnected) { c.dispose(); return; }
      coach = c; root.classList.add('has-coach'); move();
    });
    const draw = () => {
      const last = i === lines.length - 1;
      root.querySelector('[data-gd-body]').innerHTML = `
          <div class="gd-head"><b>${esc(stepName(id))}</b><span class="gd-dots" aria-hidden="true">${lines.map((_, k) => `<i${k === i ? ' class="is-on"' : ''}></i>`).join('')}</span></div>
          ${dialogue({ who: coachName, text: lines[i], type: true, cls: 'gd-dlg' })}
          <div class="gd-row">
            ${last ? '' : `<button type="button" class="gd-skip" data-gd-skip>${esc(t('guide.skip'))}</button>`}
            <button type="button" class="b2 gd-next" data-gd-next>${esc(t(last ? 'guide.gotIt' : 'guide.next.btn'))}</button>
          </div>`;
      typeLines(root); move();
      root.querySelector('[data-gd-next]').focus({ preventScroll: true });
    };
    const close = () => {
      root.classList.add('is-out');
      document.removeEventListener('keydown', onKey, true);
      clearTimeout(move.t); setTimeout(() => { coach?.dispose(); coach = null; root.remove(); done(); }, 180);
    };
    const next = () => { haptic('tick'); if (i < lines.length - 1) { i += 1; draw(); } else close(); };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-gd-skip]')) { close(); return; }
      if (e.target.closest('[data-gd-next], .gd-panel')) next();
    });
    document.addEventListener('keydown', onKey, true);
    document.body.append(root);
    draw();
  });
  // one at a time: a second intro waits for the first
  showing = (showing || Promise.resolve()).then(run);
  return showing;
}

/** Going to a tab: false (and a line saying why) when it's shut; the first time in, the coach's intro. */
export function gateTab(tab) {
  const id = stepOfTab(tab);
  return id ? gate(id) : true;
}
