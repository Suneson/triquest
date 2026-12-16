// battle-view.js: the dock's middle tab, Battle, the main one. Two pages, each with a tab at the top:
//   1v1  Ranked (ranked-view.js mountRanked): your rank, Find match, the duels
//   PvP  the club race, your club against another (bluff-view.js)
// (The PvE hexagon board is out of the game since 15 Dec; bosses come back on the club race's own scoreboard.)
// Over them the lobby row: your coins, the battle pass, a waiting chest, the closet and your friends. A page that isn't open to the player yet
// (js/core/guide.js) says what opens it.

import { esc } from './ui.js';
import { haptic } from './haptics.js';
import { svg } from '../core/icons.js';
import { t, fmtNum } from '../core/i18n.js';
import * as store from './store.js';
import { gearEnabled, walletNow } from './gear-state.js';
import { chestArt, topTier } from '../core/rewards.js';
import { pendingChests } from './chests-state.js';
import { gate, guideOpen, lockedLine } from './guide-view.js';

const PAGES = [
  { id: 'duel', step: 'ranked', art: 'icons/UI/battle/tab-1v1.webp' },
  { id: 'war', step: 'war', art: 'icons/UI/battle/tab-pvp.webp' },
];
let page = 'duel';
let stop = null;      // the page's clean-up
let drawn = '';       // what's on screen: a page that opens (a level, a club) is drawn again

/** Open the Battle tab on this page next time it's drawn (the race alert in the bell opens the club race). */
export function setBattlePage(id) { if (PAGES.some((x) => x.id === id)) page = id; }
export function leaveBattle() { stop?.(); stop = null; drawn = ''; }

/** The row over the pages: what a player opens between races. */
function lobby() {
  const w = gearEnabled() ? walletNow(store.getWorkouts()) : { coins: 0 };
  const waiting = pendingChests().filter((c) => c.source !== 'rank'); const chests = waiting.length;
  const btn = (action, img, label, n = 0) => `<button type="button" class="lobby-btn" data-action="${action}" aria-label="${esc(label)}">${img}${n ? `<i aria-hidden="true">${n}</i>` : ''}</button>`;
  const pic = (src) => `<img src="${src}" alt="" width="64" height="64" draggable="false">`;
  return `<span class="lobby-coins" aria-label="${esc(t('lobby.coins', { n: fmtNum(w.coins) }))}">${pic('icons/Pixelart/GEAR/coin.png')}<b>${fmtNum(w.coins)}</b></span>
    ${chests ? btn('open-chests', pic(chestArt(topTier(waiting)).still), t('lobby.chest', { n: chests }), chests) : ''}
    ${btn('open-battle-pass', pic('icons/UI/base/battle-pass.webp'), t('lobby.pass'))}
    ${btn('open-wardrobe', pic('icons/Pixelart/GEAR/btn-wardrobe.webp'), t('lobby.closet'))}
    ${btn('open-friends', svg('friend'), t('lobby.friends'))}`;
}
/** Coins or chests changed: only the row is drawn again. */
export function refreshLobby() {
  const el = document.querySelector('[data-lobby]');
  if (!el) return;
  const html = lobby();
  if (el.dataset.was !== html) { el.dataset.was = html; el.innerHTML = html; }
}

export function mountBattle(view) {
  const p = PAGES.find((x) => x.id === page);
  document.body.dataset.bt = page;   // which backdrop: lanes for 1v1, the split for the club race (css/dock.css)
  const open = guideOpen(p.step);
  const key = `${page}:${open}:${t('nav.battle')}`;
  if (drawn === key && view.querySelector('#battle-root')) { refreshLobby(); return; }
  leaveBattle();
  drawn = key;
  view.innerHTML = `<div id="battle-root" class="bt-root">
    <div class="lobby" data-lobby>${lobby()}</div>
    <div class="bt-tabs" style="--bt-n:${PAGES.length}" role="tablist" aria-label="${esc(t('nav.battle'))}">${PAGES.map((x) => `<button type="button" class="game-tab${x.id === page ? ' active' : ''}" role="tab" id="bt-tab-${x.id}" data-bt="${x.id}"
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
    host.innerHTML = `<div class="bt-locked"><img src="${p.art}" alt="" width="128" height="128">${svg('lock')}<p>${esc(lockedLine(p.step))}</p>${p.id === 'war' ? `<button type="button" class="b2 is-confirm bl-wide" data-war-club>${esc(t('club.find'))}</button><button type="button" class="b2 is-cream bl-wide" data-war-try>${esc(t('bl.practice'))}</button>` : ''}</div>`;
    host.querySelector('[data-war-club]')?.addEventListener('click', () => document.querySelector('.tab[data-tab="club"]')?.click());
    host.querySelector('[data-war-try]')?.addEventListener('click', () => import('./bluff-view.js').then((m) => m.openPractice({ tutorial: true })));
    return;
  }
  const mine = drawn;
  const here = () => drawn === mine && host.isConnected;
  if (page === 'duel') import('./ranked-view.js').then((m) => { if (here()) stop = m.mountRanked(host, { page: true }); });
  else import('./bluff-view.js').then((m) => { if (here()) stop = m.mountBluff(host); });
}
