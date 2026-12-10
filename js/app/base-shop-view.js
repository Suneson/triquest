// base-shop-view.js: the shop's Stall and Base tabs (js/core/base-shop.js, docs/SHOP.md).
//
//   Stall  what your base's level lets you build and you haven't yet, then today's decor, on a timer.
//   Base   everything you need, always there: train, recover, then the stands and the builders.
// Buying something sets it down on your base at once, as in a castle-builder. Then its card upgrades it (a builder's
// job, upgrade-sheet.js), or puts it back when it's in your stash.

import { esc } from './ui.js';
import { busy } from './motion.js';
import { toast, playAccept } from './effects.js';
import { haptic } from './haptics.js';
import { svg } from '../core/icons.js';
import { t } from '../core/i18n.js';
import { closeLayer } from './nav.js';
import { ESSENTIALS, decorFor, floorFor, baseShopItem } from '../core/base-shop.js';
import { swatch } from '../core/floor-paint.js';
import { HALL, isTarget, maxLevel, capOf } from '../core/jobs.js';
import { plotMode } from '../core/diorama.js';
import { placeableById, placeablesFor, stashedItems } from '../core/placement.js';
import { stallDay, msToNextStall } from '../core/stall.js';
import { cardState } from '../core/shop-cards.js';
import { shopCard, cardButton, actionButton } from './shop-ui.js';
import { buyBaseItem, gearError, serverNow, myBuilds, townPiece } from './gear-state.js';
import { TOWN_PIECES } from '../core/island.js';
import { savedPlacements, ownBaseRows } from './placement-state.js';
import { takeFromStash, itemLevels } from './diorama-view.js';
import { buildingLevel, buildingJob, openUpgrade, timeLeft } from './upgrade-sheet.js';

// each section's divider and ribbon: icons/UI/base-shop (tools/cut-sprint-ville.py); its quilt is in css/kit-shop.css
const STANDS = ['gel-stand', 'coffee-shop'];

const section = (id, cards, extra = '') => (cards.length ? `<section class="ks-sec bs-sec" data-sec="${id}" aria-labelledby="bs-${id}">
    <div class="ks-divider"><img class="ks-shelf" src="icons/UI/base-shop/shelf-${id}.webp" alt="" draggable="false">
      <div class="ks-banner" style="background-image:url('icons/UI/base-shop/banner-${id}.webp')"><h4 id="bs-${id}">${esc(t(`baseShop.${id}`))}</h4></div></div>
    ${extra}<div class="sc-grid">${cards.join('')}</div></section>` : '');

const name = (id) => (baseShopItem(id)?.floor ? t('baseShop.floor', { name: t(`floorPaint.mat.${baseShopItem(id).mat}`) }) : t(`cp.item.${id}`));
const artAt = (id, n = null) => {
  const l = itemLevels() || {}; const lv = n ?? (isTarget(id) ? buildingLevel(id) : 1);
  return placeableById(id).art({ levels: { ...l, gels: id === 'gel-stand' ? lv : l.gels, coffee: id === 'coffee-shop' ? lv : l.coffee, items: { ...l.items, ...(isTarget(id) ? { [id]: lv } : {}) } }, face: 'a' });
};
/** Yours: bought, won from a chest, everyone's, or standing on your base now (a tester's try-out set down counts:
 *  it shows its level and Upgrade, not a price for something you can see on your base). */
const owns = (id, s) => STANDS.includes(id) || id === 'treadmill' || [...s.inventory, ...ownBaseRows()].some((r) => r.item_id === id)
  || (() => { const p = savedPlacements()[id]; return !!p && !p.stashed && p.room !== 'club'; })();
/** Not standing anywhere: in the stash. */
const away = (id) => stashedItems(placeablesFor([{ item_id: id }], null, { plot: plotMode() }), savedPlacements()).some((p) => p.id === id);

function card(id, s, w, fresh) {
  const it = baseShopItem(id); const title = name(id);
  const hall = buildingLevel(HALL);
  let button; let counter = null; let st = { state: 'buy', short: 0, storage: null };
  if (!owns(id, s)) {
    if (it.level > hall) button = actionButton(t('baseShop.locked', { n: it.level }), '', { icon: 'lock', variant: 'locked' });
    else { st = cardState({ cost: it.cost, balance: w.coins }); button = cardButton(it, 'coins', st, { buyAttr: 'data-base-buy', label: t('stall.buyAria', { name: title, cost: it.cost }) }); }
  } else {
    const job = isTarget(id) ? buildingJob(id) : null;
    const lv = isTarget(id) ? buildingLevel(id) : 0;
    if (lv) counter = { label: t('baseShop.level'), text: `${lv}/${maxLevel(id)}`, full: lv >= maxLevel(id) };
    if (job) button = { kind: 'wait', tone: 'action', tray: `${svg('wrench')}<b>${esc(timeLeft(Date.parse(job.finishes_at) - serverNow()))}</b>`, label: t('shop.building') };
    else if (away(id)) button = actionButton(t('gear.place'), `data-base-place="${esc(id)}"`, { aria: t('gear.placeAria', { name: title }) });
    else if (lv && lv < maxLevel(id)) button = actionButton(t('baseShop.upgrade'), `data-base-up="${esc(id)}"`, { variant: capOf(myBuilds(), id, serverNow()) > lv ? 'gold' : 'mint', aria: t('baseShop.upgradeAria', { name: title }) });
    else { st = { state: 'owned', short: 0, storage: null }; button = cardButton({ id }, 'coins', st, { owned: t(lv ? 'shop.maxShort' : 'shop.owned') }); }
  }
  return shopCard({ id, kind: 'base', title, art: it.floor ? swatch(it.mat) : artAt(id), st, counter, button, info: false, fresh: fresh === id });
}

/** The Stall tab. */
export function stallPanel(s, w, fresh) {
  const now = serverNow(); const hall = buildingLevel(HALL); const left = msToNextStall(now);
  const build = ESSENTIALS.filter((e) => e.level <= hall && !owns(e.id, s));
  const decor = [...decorFor(stallDay(now)), floorFor(stallDay(now))];
  return `<div class="ks-shop">${section('build', build.map((e) => card(e.id, s, w, fresh)))}
    ${section('decor', decor.map((d) => card(d.id, s, w, fresh)), `<p class="bs-turn">${svg('clock')} <b data-st-left="${now + left}" class="data-num"></b></p>`)}</div>`;
}

/** The Base tab: `builders` are gear-view.js's cards. */
export function basePanel(s, w, fresh, builders) {
  const of = (g) => ESSENTIALS.filter((e) => e.group === g).sort((a, b) => a.level - b.level).map((e) => card(e.id, s, w, fresh));
  return `<div class="ks-shop">${section('train', of('train'))}${section('recover', of('recover'))}${section('show', of('show'))}
    ${section('stands', STANDS.filter((id) => townPiece(TOWN_PIECES[id]).state === 'built').map((id) => card(id, s, w, fresh)))}${section('builders', builders)}</div>`;
}

/** A tap on one of these cards. Resolves true when it was one. */
export async function baseShopClick(e, root, draw) {
  const up = e.target.closest('[data-base-up]');
  if (up) { const id = up.dataset.baseUp; haptic('tick'); openUpgrade({ target: id, name: name(id), art: (n) => artAt(id, n) }); return true; }
  // set down on the base, picked up and ready to move
  const place = (id) => {
    if (!takeFromStash(id)) return false;
    haptic('place'); closeLayer(root);
    document.dispatchEvent(new CustomEvent('dg-show-base', { bubbles: true }));
    return true;
  };
  const put = e.target.closest('[data-base-place]');
  if (put) { if (!place(put.dataset.basePlace)) { haptic('refuse'); toast(esc(t('gear.noRoomForIt'))); } return true; }
  const buy = e.target.closest('[data-base-buy]');
  if (!buy) return false;
  const id = buy.dataset.baseBuy; let ok = false;
  await busy(buy, async () => {
    try { await buyBaseItem(id); ok = true; playAccept(); haptic('record'); } catch (err) { toast(esc(gearError(err)), { icon: svg('warn') }); }
  });
  if (ok && baseShopItem(id)?.floor) toast(`<b>${esc(name(id))}</b><br>${esc(t('baseShop.floorHow'))}`, { icon: svg('check') });
  else if (ok && !place(id)) toast(`<b>${esc(name(id))}</b><br>${esc(t('baseShop.inStash'))}`, { icon: svg('backpack') });
  if (root.isConnected) draw(id);
  return true;
}
