// kit-shop-view.js: the kit shop, at the top of the shop's Kit tab (js/app/gear-view.js, docs/KIT-SHOP.md).
//
// A sign with the time left on today's shelf, then five sections (cycling, running, gym, swimming,
// casual), each opened by its painted shelf with a ribbon banner naming it, and its outfits two to a row on
// the section's card plate. Today's 4 per section are the server's (kit_shop_today), for your body.
// Touching a card opens it big with its price; buying takes the coins and the outfit is yours to wear.
// The art is icons/kit/ (tools/cut-kit-shop.py): the dividers, and each outfit's mannequin or 3D still.

import { esc } from './ui.js';
import { svg } from '../core/icons.js';
import { t, fmtNum } from '../core/i18n.js';
import { SECTIONS, shelves, nextTurn, kitById } from '../core/kit-shop.js';
import { kitShelf, buyOutfit, gearError, serverNow } from './gear-state.js';
import { openShopInfo, cardButton, actionButton, priceText, CUR_ART } from './shop-ui.js';
import { cardState } from '../core/shop-cards.js';
import { closeLayer } from './nav.js';
import { haptic } from './haptics.js';
import { toast } from './effects.js';
import { loadLook, openWardrobe, openTryOn } from './wardrobe-view.js';
import { clockLeft } from './gear-view.js';

const ART = 'icons/kit';
export const kitArt = (id) => `${ART}/${id}.webp`;
const name = (id) => t(`wardrobe.outfit.${id}`);

// today's shelf, asked once per body and day
let cache = null;
let asking = null;
function shelfFor(body, redraw) {
  const day = new Date(serverNow()).toISOString().slice(0, 10);
  if (cache && cache.body === body && cache.day === day) return cache;
  if (!asking) {
    asking = kitShelf(body).then((s) => { cache = { body, day, ...s }; }).finally(() => { asking = null; redraw(); });
  }
  return null;
}

const owns = (inventory, id) => (inventory || []).some((r) => r.item_id === id);

function card(item, s, w, fresh) {
  const owned = owns(s.inventory, item.id);
  const st = cardState({ cost: item.cost, balance: w.coins, owned });
  const title = name(item.id);
  const price = owned
    ? `${svg('check')}<b>${esc(t('shop.owned'))}</b>`
    : `<b class="data-num">${priceText(item.cost, 'coins')}</b><img src="${CUR_ART.coins}" width="64" height="64" alt="">`;
  const tone = owned ? 'is-owned' : st.state === 'short' ? 'is-short' : 'is-buy';
  return `<div class="ks-cell"><button type="button" class="ks-card ${tone}${fresh === item.id ? ' is-fresh' : ''}" data-ks-card="${esc(item.id)}"
      style="background-image:url('${ART}/ui/card-gym-cream.webp')" aria-label="${esc(owned ? `${title} · ${t('shop.owned')}` : t('kit.buyAria', { name: title, n: fmtNum(item.cost) }))}">
    <span class="ks-pic"><img src="${esc(kitArt(item.id))}" width="200" height="300" loading="lazy" alt="" draggable="false"></span>
    <span class="ks-name">${esc(title)}</span>
    <span class="ks-price">${price}</span>
  </button><button type="button" class="ks-try" data-ks-try="${esc(item.id)}" aria-label="${esc(t('kit.tryAria', { name: title }))}"></button></div>`;
}

function skeleton(sec) {
  return [0, 1, 2, 3].map(() => `<span class="ks-card is-sk" style="background-image:url('${ART}/ui/card-gym-cream.webp')" aria-hidden="true"></span>`).join('');
}

/** The kit shop's part of the Kit tab. `fresh`: the outfit just bought (its card pops). */
export function kitShopPanel(s, w, redraw, fresh = null) {
  const body = loadLook().body;
  const shelf = shelfFor(body, redraw);
  const end = nextTurn(serverNow());
  const groups = shelf ? shelves(shelf.items) : SECTIONS.map((x) => ({ ...x, items: null }));
  return `<section class="ks-shop" aria-labelledby="ks-h">
    <div class="ks-sign"><img src="${ART}/ui/sign.webp" width="1000" height="300" alt="" draggable="false">
      <h3 id="ks-h">${esc(t('kit.title'))}</h3></div>
    <p class="ks-turn" role="status">${svg('clock')} ${esc(t('kit.turns'))} <b class="data-num" data-st-left="${end}">${clockLeft(end - serverNow())}</b></p>
    ${groups.map((g) => (g.items && !g.items.length ? '' : `<section class="ks-sec" data-sec="${g.id}" aria-labelledby="ks-${g.id}">
      <div class="ks-divider">
        <img class="ks-shelf" src="${ART}/ui/shelf-${g.id}.webp" width="1000" height="420" alt="" draggable="false" loading="lazy">
        <div class="ks-banner" style="background-image:url('${ART}/ui/banner-${g.id}.webp')"><h4 id="ks-${g.id}">${esc(t(`kit.section.${g.id}`))}</h4></div>
      </div>
      <div class="ks-grid"${g.items ? '' : ' aria-busy="true"'}>${g.items ? g.items.map((i) => card(i, s, w, fresh)).join('') : skeleton(g.id)}</div>
    </section>`)).join('')}
    <p class="gw-note">${svg('user')} ${esc(t('kit.note'))}</p>
  </section>`;
}

/**
 * The Kit tab's clicks for the kit shop: a card opens big, with the buy button. Returns true when it
 * handled the click. `onBought(id)` redraws with the card popping.
 */
export function kitShopClick(e, s, w, onBought) {
  const tryOn = e.target.closest('[data-ks-try]');
  if (tryOn) { openTryOn(tryOn.dataset.ksTry); return true; }
  const el = e.target.closest('[data-ks-card]');
  if (!el) return false;
  const id = el.dataset.ksCard;
  const item = (cache?.items || []).find((i) => i.id === id) || kitById(id);
  if (!item) return true;
  const owned = owns(s.inventory, id);
  const st = cardState({ cost: item.cost, balance: w.coins, owned });
  const title = name(id);
  const button = owned
    ? actionButton(t('kit.wear'), 'data-ks-wear', { icon: 'user' })
    : cardButton(item, 'coins', st, { buyAttr: 'data-ks-buy', label: t('kit.buyAria', { name: title, n: fmtNum(item.cost) }) });
  haptic('select');
  openShopInfo({
    title, art: kitArt(id),
    rows: [[t('kit.sectionLabel'), esc(t(`kit.section.${item.section}`))], [t('shop.fact.price'), `<b class="data-num">${priceText(item.cost, 'coins')}</b>`]],
    lore: owned ? t('kit.ownedNote') : t('kit.note'),
    button,
    onClick: async (ev, layer) => {
      if (ev.target.closest('[data-ks-wear]')) {
        closeLayer(layer);
        openWardrobe();
        return;
      }
      const b = ev.target.closest('[data-ks-buy]');
      if (!b || b.disabled) return;
      b.disabled = true;
      try {
        await buyOutfit(id, loadLook().body);
        haptic('place');
        closeLayer(layer);
        onBought(id);
        toast(t('kit.bought', { name: title }), { icon: svg('check') });
      } catch (err) {
        b.disabled = false;
        toast(gearError(err), { icon: svg('warn') });
      }
    },
  });
  return true;
}
