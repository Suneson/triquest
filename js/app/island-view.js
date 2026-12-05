// island-view.js: the club's buildings behind the base's lawn (plot-art.js, diorama.js plotEnv).
//
// The stadium, the club house and the war fortress stand on the map as pictures. Each gets a button over its picture
// and a name tag that shows for a moment after a tap. The stadium is Ranked, the 1v1 arena (ranked-view.js); the fortress opens the Siege and Club Wars board (siege-view.js);
// the club house opens the club room once it's rebuilt, and till then a tap offers the rebuild (a bar
// with its price), and while it's being rebuilt says how long is left.

import { esc } from './ui.js';
import { svg } from '../core/icons.js';
import { t, fmtNum } from '../core/i18n.js';
import { ISLAND_RULES, pieceState } from '../core/island.js';
import { myIsland, islandOpen, startIslandBuild, serverNow, walletNow, gearError, onGear } from './gear-state.js';
import { haptic } from './haptics.js';
import { toast } from './effects.js';
import { gate } from './guide-view.js';

const COIN = 'icons/Pixelart/GEAR/coin.png';

let ctx = { workouts: () => [], screen: null, world: null, front: null };

const clock = (ms) => {
  const m = Math.max(1, Math.ceil(ms / 60e3));
  return m >= 60 ? t('city.market.hm', { h: Math.floor(m / 60), m: m % 60 }) : t('city.market.m', { m });
};
const name = (plot) => t(`island.name.${plot}`);

/**
 * The single-plot base's club buildings (plot-art.js): the stadium and the club house stand behind the lawn as
 * pictures of the map. Each gets a button over its picture and a name tag. `club` is PLOT_ART.club.
 */
export function mountPlotClub(worldEl, front, club, { workouts, screen }) {
  ctx = { workouts: workouts || (() => []), screen, world: worldEl, front };
  const PLOT_OF = { stadium: 'stadium', clubhouse: 'club', fort: 'fort' };
  for (const c of club) {
    const p = PLOT_OF[c.who]; const a = c.pic;
    if (!p) continue;
    if (!front.querySelector(`.dg-isl-tag[data-isl="${p}"]`)) {
      const tag = document.createElement('div');
      // its name shows only when it's tapped, as plain outlined words over it (styles.css .is-plot)
      tag.className = 'dg-isl-tag is-plot'; tag.dataset.isl = p; tag.setAttribute('aria-hidden', 'true');
      tag.innerHTML = `<b>${esc(name(p))}</b>`;
      Object.assign(tag.style, { left: `${a.x + a.w / 2}px`, top: `${a.y + a.h * 0.08}px` });
      front.append(tag);
    }
    if (worldEl.querySelector(`.dg-isl-hit[data-isl="${p}"]`)) continue;
    const hit = document.createElement('button');
    hit.className = 'dg-isl-hit is-plot'; hit.dataset.isl = p;
    hit.setAttribute('aria-label', name(p));
    Object.assign(hit.style, { left: `${a.x}px`, top: `${a.y}px`, width: `${a.w}px`, height: `${a.h}px` });
    hit.addEventListener('click', (e) => {
      e.stopPropagation();
      showTag(p);
      // the first-run guide: Ranked opens at level 6, the fortress once you're in a club (guide-view.js)
      if (p === 'stadium') { if (gate('ranked')) { haptic('tick'); import('./ranked-view.js').then((m) => m.enterRanked()); } }
      else if (p === 'fort') { if (gate('siege')) { haptic('tick'); import('./siege-view.js').then((m) => m.enterSiege()); } }
      else tap(p);
    });
    worldEl.querySelector('.dg-items').before(hit);
  }
  if (!mountPlotClub.watching) { mountPlotClub.watching = true; onGear(() => refreshBar()); }
}

// a club building's name over it for a few seconds after a tap (the other's goes)
let tagTimer = 0;
function showTag(p) {
  ctx.front?.querySelectorAll('.dg-isl-tag.is-plot').forEach((el) => el.classList.toggle('is-shown', el.dataset.isl === p));
  clearTimeout(tagTimer);
  tagTimer = setTimeout(() => ctx.front?.querySelectorAll('.dg-isl-tag.is-plot.is-shown').forEach((el) => el.classList.remove('is-shown')), 3200);
}

// ---- tapping the club house ------------------------------------------------------------------------

function tap(plot) {
  haptic('tick');
  const { state, left } = pieceState(myIsland(), plot, serverNow());
  if (state === 'building') { closeBar(); toast(esc(t('island.building', { name: name(plot), left: clock(left) })), { icon: svg('wrench') }); return; }
  if (state === 'built' && plot === 'club') {
    // the club room opens on its own screen (diorama-view.js); the club's chat is on the Chat tab
    // behind its curtains: they draw shut, the room comes up behind them, they open
    closeBar();
    import('./transition.js').then(async ({ cover, uncover }) => {
      await cover('curtain');
      document.dispatchEvent(new CustomEvent('dg-enter-room', { detail: { room: 'club' } }));
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(uncover, 260)));
    }).catch(() => document.dispatchEvent(new CustomEvent('dg-enter-room', { detail: { room: 'club' } })));
    return;
  }
  if (barPlot === plot && bar?.isConnected) { closeBar(); return; }
  openBar(plot);
}

let bar = null; let barPlot = null;

function openBar(plot) {
  closeBar();
  barPlot = plot;
  bar = document.createElement('div');
  bar.className = 'mk-bar';
  bar.setAttribute('role', 'dialog');
  (ctx.screen || document.body).append(bar);
  refreshBar();
  requestAnimationFrame(() => bar?.classList.add('is-in'));
  setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);
}
function outside(e) {
  if (!bar || bar.contains(e.target) || e.target.closest?.('.dg-isl-hit')) return;
  closeBar();
}
export function closeBar() {
  document.removeEventListener('pointerdown', outside, true);
  bar?.remove();
  bar = null; barPlot = null;
}

const priceTag = (cost, coins) => `<span class="mk-btn-price data-num${coins < cost ? ' is-short' : ''}">${fmtNum(cost)}<img src="${COIN}" alt=""></span>`;

function refreshBar() {
  if (!bar?.isConnected) return;
  const plot = barPlot;
  const { state } = pieceState(myIsland(), plot, serverNow());
  if (state !== 'ruin') { closeBar(); return; }
  const coins = walletNow(ctx.workouts()).coins;
  const open = islandOpen();
  const cost = ISLAND_RULES.pieces[plot];
  const title = t('island.ruined', { name: name(plot) });
  const btn = `<button class="mk-btn is-buy" data-isl-go="rebuild" ${open ? '' : 'disabled'}>${priceTag(cost, coins)}
      <span class="mk-btn-ico">${svg('wrench')}</span><b>${esc(t('island.rebuild'))}</b></button>`;
  const note = open ? t('island.takes', { h: ISLAND_RULES.buildHours }) : t('island.soon');
  bar.innerHTML = `<h2 class="mk-bar-h">${esc(title)}</h2><p class="mk-bar-note">${esc(note)}</p>
    <div class="mk-bar-btns">${btn}</div>`;
  bar.querySelector('[data-isl-go]').addEventListener('click', () => go(plot));
}

async function go(plot) {
  try {
    await startIslandBuild(plot);
    haptic('record');
    closeBar();
    toast(esc(t('island.started', { h: ISLAND_RULES.buildHours })), { icon: svg('wrench') });
  } catch (e) { toast(esc(gearError(e))); }
}
