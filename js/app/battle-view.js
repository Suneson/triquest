// battle-view.js: the dock's second tab, Battle. Three pages, each with a tab at the top:
//   1v1  Ranked (ranked-view.js mountRanked): your rank, Find match, the duels
//   PvP  the club race, your club against another (bluff-view.js)
//   PvE  the Siege, your club against the week's boss (mountLobby 'siege')
// The stadium and the fortress on the map still open the same screens. A page that isn't open to the player yet
// (js/core/guide.js) says what opens it.

import { esc } from './ui.js';
import { haptic } from './haptics.js';
import { svg } from '../core/icons.js';
import { t } from '../core/i18n.js';
import { gate, guideOpen, lockedLine } from './guide-view.js';

const PAGES = [
  { id: 'duel', step: 'ranked', art: 'icons/UI/battle/tab-1v1.webp' },
  { id: 'war', step: 'war', art: 'icons/UI/battle/tab-pvp.webp' },
  { id: 'siege', step: 'siege', art: 'icons/UI/battle/tab-pve.webp' },
];
let page = 'duel';
let stop = null;      // the page's clean-up
let drawn = '';       // what's on screen: a page that opens (a level, a club) is drawn again

/** Open the Battle tab on this page next time it's drawn (the race alert in the bell opens the club race). */
export function setBattlePage(id) { if (['duel', 'war', 'siege'].includes(id)) page = id; }
export function leaveBattle() { stop?.(); stop = null; drawn = ''; }

export function mountBattle(view) {
  const p = PAGES.find((x) => x.id === page);
  const open = guideOpen(p.step);
  const key = `${page}:${open}:${t('nav.battle')}`;
  if (drawn === key && view.querySelector('#battle-root')) return;
  leaveBattle();
  drawn = key;
  view.innerHTML = `<div id="battle-root" class="bt-root">
    <div class="bt-tabs" role="tablist" aria-label="${esc(t('nav.battle'))}">${PAGES.map((x) => `<button type="button" class="game-tab${x.id === page ? ' active' : ''}" role="tab" id="bt-tab-${x.id}" data-bt="${x.id}"
      aria-selected="${x.id === page}" aria-controls="bt-page"${x.id === page ? '' : ' tabindex="-1"'}><img src="${x.art}" alt="" width="128" height="128" draggable="false"><span>${esc(t(`battle.${x.id}`))}</span></button>`).join('')}</div>
    <div id="bt-page" class="bt-page" role="tabpanel" aria-labelledby="bt-tab-${page}"></div></div>`;
  const root = view.querySelector('#battle-root');
  const host = root.querySelector('#bt-page');
  const show = (id) => { page = id; haptic('tick'); mountBattle(view); view.scrollTo(0, 0); view.querySelector(`[data-bt="${id}"]`)?.focus({ preventScroll: true }); const s = PAGES.find((x) => x.id === id).step; if (guideOpen(s)) gate(s); };
  root.querySelector('.bt-tabs').onclick = (e) => { const b = e.target.closest('[data-bt]'); if (b && b.dataset.bt !== page) show(b.dataset.bt); };
  root.querySelector('.bt-tabs').onkeydown = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (step) { e.preventDefault(); show(PAGES[(PAGES.findIndex((x) => x.id === page) + step + PAGES.length) % PAGES.length].id); }
  };
  if (!open) {
    host.innerHTML = `<div class="bt-locked"><img src="${p.art}" alt="" width="128" height="128">${svg('lock')}<p>${esc(lockedLine(p.step))}</p></div>`;
    return;
  }
  const mine = drawn;
  const here = () => drawn === mine && host.isConnected;
  if (page === 'duel') import('./ranked-view.js').then((m) => { if (here()) stop = m.mountRanked(host, { page: true }); });
  else if (page === 'war') import('./bluff-view.js').then((m) => { if (here()) stop = m.mountBluff(host); });
  else import('./siege-view.js').then((m) => { if (here()) m.mountLobby(host, { page: true }); });
}
