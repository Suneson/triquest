// wardrobe-view.js: the wardrobe, full screen (the yellow button between the shop and the kit bag).
//
// The character stands at the top in 3D (wardrobe3d.js); below it three tabs, scrolling on their own:
//   Look         class, body, skin tone and eye colour
//   Outfits      every outfit: yours first, then the ones still to get, and how
//   Accessories  helmets, shoes, hats, glasses and watches, one per slot (hair is on Look)
// It rises almost to the top of the screen and has no Close button: pull it down (or tap its
// handle) to close it. The look is kept on this device for now (moske-look). Outfits and accessories without a model
// can't be put on yet: their cards say so. The rules are js/core/wardrobe.js's.

import { esc } from './ui.js';
import { svg } from '../core/icons.js';
import { t } from '../core/i18n.js';
import { openLayer } from './nav.js';
import { sheetHead } from './sheet.js';
import { haptic } from './haptics.js';
import { gearState } from './gear-state.js';
import {
  fitsBody, BODY_LOOKS, SKIN_TONES, EYE_COLOURS, HAIR_COLOURS, OUTFITS, SLOTS, ALL_OUTFITS, normaliseLook, outfitState, accessoryState, modelFor, clipsFor, gearFor,
} from '../core/wardrobe.js';
import { isChestAdmin } from './chests-state.js';
import { isDemo } from './demo.js';
import { kitById } from '../core/kit-shop.js';
import { BOSSES } from '../core/bosses.js';
import { revealAll, releaseDay } from '../core/releases.js';
import { SKINS } from '../core/skins.js';

// an outfit not out yet (releases.js) isn't shown unless you already have it: a shop outfit by its shop wave, a
// boss's set once that boss is out
const BOSS_SET_OUT = new Map(BOSSES.filter((b) => b.reward).map((b) => [b.reward, b.releaseOn]));
const outfitOut = (id, day) => revealAll() || (kitById(id)?.releaseOn ?? BOSS_SET_OUT.get(id) ?? '') <= day;

const LOOK_KEY = 'moske-look';
const TABS = ['look', 'outfits', 'skins', 'gear'];

// admins and the demo can try every outfit and accessory on, to check the models
const everything = () => { try { return isChestAdmin() || isDemo(); } catch { return false; } };
export const ownedIds = () => {
  let ids = [];
  try { ids = (gearState().inventory || []).map((r) => r.item_id); } catch { /* signed out */ }
  return everything() ? [...new Set([...ids, ...ALL_OUTFITS, ...SKINS.map((k) => k.id)])] : ids;
};
export function loadLook() {
  try { return normaliseLook(JSON.parse(localStorage.getItem(LOOK_KEY) || 'null'), ownedIds()); } catch { return normaliseLook(null); }
}
const saveLook = (look) => { try { localStorage.setItem(LOOK_KEY, JSON.stringify(look)); } catch { /* private mode */ } };

// ---- the little drawings on the cards (no outfit or accessory art yet) ----------------------

/** Top and bottom colours, from each outfit's line in BUILD-PLAN.md. */
const OUTFIT_COLOURS = {
  base: ['#EEC9B2', '#EEC9B2'], tracksuit: ['#C9CED6', '#3B4250'], 'starter-tee': ['#FFFFFF', '#16264D'],
  'navy-training': ['#16264D', '#6B7488'], 'white-gold': ['#F6F4EE', '#FFFFFF'], 'blue-half-zip': ['#0C4CAE', '#1D2433'],
  'sky-club': ['#6EA8FF', '#16264D'], 'road-racer': ['#FFFFFF', '#6EA8FF'], distance: ['#2C3E6B', '#22304F'],
  'iron-gym': ['#7E8592', '#16264D'], 'heavy-day': ['#16264D', '#7E8592'], 'aero-suit': ['#16264D', '#6EA8FF'],
  'tri-pro': ['#16264D', '#F2C14E'], 'storm-shell': ['#1E2E57', '#1E2E57'], 'gold-line': ['#15171C', '#15171C'],
  'marathon-elite': ['#FFFFFF', '#FFFFFF'], forge: ['#3A3F4A', '#0C4CAE'], 'first-finisher': ['#FFFFFF', '#16264D'],
  'streak-keeper': ['#123A8A', '#123A8A'], 'blomvelt-set': ['#D7263D', '#FFFFFF'], 'clan-champion': ['#1F4FC4', '#F2C14E'],
  'kipchomba-set': ['#1F9A5E', '#1F9A5E'], 'ledrick-set': ['#167C86', '#167C86'], 'mcintosh-set': ['#F07A2A', '#3A3D45'],
  'pogaro-set': ['#F2D23C', '#15171C'], 'barkley-set': ['#16264D', '#6EA8FF'], 'ingebrecht-set': ['#C8323C', '#15171C'], 'vanderpool-set': ['#F2D23C', '#15171C'], 'sjoberg-set': ['#2F86D6', '#16264D'], 'iden-set': ['#16264D', '#6EA8FF'], 'kipyeko-set': ['#C8323C', '#15171C'], 'cantador-set': ['#F2D23C', '#15171C'], 'marchetti-set': ['#2F86D6', '#16264D'], 'bellegrand-set': ['#16264D', '#6EA8FF'], 'twomey-set': ['#7B4FD0', '#3B4250'], 'jornada-set': ['#C8323C', '#15171C'], 'vollenberg-set': ['#F2D23C', '#15171C'], 'phelpman-set': ['#2F86D6', '#16264D'], 'frodemann-set': ['#16264D', '#6EA8FF'], 'volt-set': ['#C8323C', '#15171C'], 'vingeby-set': ['#F2D23C', '#15171C'], 'belmar-set': ['#2F86D6', '#16264D'], 'charlesworth-set': ['#16264D', '#6EA8FF'], 'haul-set': ['#7B4FD0', '#3B4250'], 'vlieten-set': ['#F2D23C', '#15171C'], 'gomera-set': ['#16264D', '#6EA8FF'], 'endurano-set': ['#F2D23C', '#15171C'], 'ruff-set': ['#16264D', '#6EA8FF'], 'brownlow-set': ['#16264D', '#6EA8FF'], 'mula-set': ['#16264D', '#6EA8FF'],
  /* CASUAL colours */ 'bomber-cargo': ['#22252B', '#6E7F5A'], 'diamond-tank': ['#E86FA8', '#9DB8D9'], 'blue-hoodie': ['#2F63C4', '#1C1F26'], 'teal-singlet': ['#1F9A9A', '#C9CED6'], 'long-coat': ['#1C1F26', '#2A2F3A'], 'moske-tracksuit': ['#15171C', '#15171C'], 'leather-camo': ['#6B4A33', '#6E7254'], 'green-leather': ['#3D8A4A', '#15171C'], 'striped-shirt': ['#EDE6D3', '#1C1F26'], 'stone-set': ['#B8AE92', '#B8AE92'], 'maroon-hoodie': ['#7A2333', '#C9CED6'], 'oversized-hoodie-joggers': ['#9AA0AA', '#3B4250'], 'skate-tee-cargo': ['#2A2D33', '#B8A77E'], 'flannel-layers': ['#B33A3A', '#8FB3D9'], 'puffer-sweats': ['#6EA8FF', '#22304F'], 'varsity-jacket': ['#16264D', '#15171C'], 'coach-jacket-shorts': ['#5E6B45', '#15171C'], 'basketball-jersey': ['#F4F6FA', '#16264D'], 'overalls': ['#D9A94A', '#7FA3CC'], 'track-jacket-wide': ['#1F9A9A', '#15171C'], 'anorak': ['#E8792E', '#7E8592'], 'knit-sweater-chinos': ['#EDE6D3', '#C9BEA0'], 'camp-shirt-shorts': ['#1F9A9A', '#D8C9A6'], 'zip-fleece': ['#F1ECE1', '#6B4A33'], 'windbreaker-colourblock': ['#16264D', '#15171C'], 'longsleeve-layer': ['#2A2D33', '#7E8592'], 'shacket': ['#7A5236', '#3D5236'], 'rugby-shirt': ['#16264D', '#C9CED6'], 'tie-dye': ['#6A5ACD', '#15171C'], 'quarter-zip': ['#8FAF8A', '#3B4250'], 'denim-jacket-sweats': ['#8FB3D9', '#15171C'], 'gilet-layer': ['#15171C', '#7A2333'], 'bowling-shirt': ['#EDE6D3', '#15171C'], 'cropped-hoodie-cargo-shorts': ['#6EA8FF', '#5E6B45'], 'graphic-tee-parachute': ['#F4F6FA', '#A9AEB6'], 'workwear-jacket': ['#B89466', '#22304F'], 'mesh-jersey-layer': ['#C8323C', '#15171C'], 'hiking-fleece': ['#1F9A9A', '#C9BEA0'], 'sweater-vest': ['#16264D', '#7E8592'], 'full-sweatsuit': ['#B9A3D6', '#B9A3D6'], 'kimono-jacket': ['#16264D', '#15171C'], 'boyfriend-tee-cargo': ['#F4F6FA', '#6E7F5A'], 'flannel-wide-jeans': ['#3D8A4A', '#8FB3D9'], 'track-set': ['#7A2333', '#7A2333'], 'knit-sweater-wide': ['#8FAF8A', '#EDE6D3'], 'sherpa-fleece': ['#F1ECE1', '#6B4A33'], 'windbreaker': ['#1F9A9A', '#15171C'], 'shacket-hoodie': ['#7E8592', '#2A2D33'], 'tie-dye-sweatsuit': ['#E86FA8', '#6EA8FF'], 'quarter-zip-wide': ['#F1ECE1', '#16264D'], 'anorak-cargo': ['#E8C02E', '#7E8592'], 'gym-tank-shorts': ['#9AA0AA', '#16264D'], 'compression-set': ['#15171C', '#6EA8FF'], 'lifting-singlet': ['#16264D', '#6EA8FF'], 'cutoff-hoodie': ['#3B4250', '#15171C'], 'red-training': ['#C8323C', '#9AA0AA'], 'swim-jammers': ['#16264D', '#6EA8FF'], 'race-swimsuit': ['#15171C', '#F4F6FA'], 'rash-guard': ['#1F9A9A', '#16264D'], 'tri-wetsuit': ['#15171C', '#6EA8FF'], 'swim-parka': ['#16264D', '#16264D'], 'road-kit': ['#16264D', '#15171C'], 'chevron-kit': ['#F4F6FA', '#1F9A9A'], 'winter-cycling': ['#3B4250', '#E8792E'], 'mtb-kit': ['#6E7F5A', '#9AA0AA'], 'sprint-skinsuit': ['#C8323C', '#F4F6FA'], 'race-singlet': ['#F4F6FA', '#16264D'], 'trail-kit': ['#E8792E', '#6EA8FF'], 'winter-run': ['#15171C', '#6EA8FF'], 'teal-tempo': ['#1F9A9A', '#15171C'], 'rain-shell-run': ['#B5D334', '#15171C'], 'club-blazer': ['#16264D', '#C9BEA0'], 'linen-summer': ['#F4F6FA', '#8FB3D9'], 'cable-polo': ['#EDE6D3', '#16264D'], 'harrington': ['#C9B48A', '#22304F'], 'club-cardigan': ['#16264D', '#3B4250'], 'grand-tour-leader': ['#F2D23C', '#15171C'], 'climber-polka': ['#F4F6FA', '#15171C'], 'aero-skinsuit': ['#16264D', '#6EA8FF'], 'gravel-kit': ['#B5562B', '#5E6B45'], 'national-champ': ['#F4F6FA', '#15171C'], 'rain-cape-kit': ['#4F8FD9', '#15171C'], 'track-pursuit': ['#6EA8FF', '#16264D'], 'retro-wool': ['#EDE6D3', '#15171C'], 'sprint-jammers': ['#EEC9B2', '#16264D'], 'swim-brief-classic': ['#EEC9B2', '#16264D'], 'open-water-sleeveless': ['#15171C', '#15171C'], 'swim-deck-hoodie': ['#16264D', '#15171C'], 'lifeguard': ['#C8323C', '#C8323C'], 'water-polo': ['#EEC9B2', '#16264D'], 'coastal-rash': ['#6EA8FF', '#16264D'], 'tri-suit-navy': ['#16264D', '#16264D'], 'tri-suit-tropic': ['#1F9A9A', '#1F9A9A'], 'ironman-finisher': ['#15171C', '#15171C'], 'track-singlet': ['#6EA8FF', '#16264D'], 'marathon-mesh': ['#F07A2A', '#15171C'], 'club-blazer-skirt': ['#16264D', '#EDE6D3'], 'summer-dress': ['#6EA8FF', '#6EA8FF'], 'tennis-dress': ['#F4F6FA', '#F4F6FA'], 'wrap-dress': ['#16264D', '#16264D'], 'knit-dress': ['#EDE6D3', '#EDE6D3'], /* /CASUAL colours */
};
const ITEM_COLOUR = (id) => (/gold/.test(id) ? '#F2C14E' : /white|starter|cycling/.test(id) ? '#F4F6FA' : /blue|sky|visor|runner/.test(id) ? '#6EA8FF'
  : /aero|navy|beanie|lifter|casual|trail/.test(id) ? '#16264D' : /bucket|trainer|grey/.test(id) ? '#8A93A3' : '#2A2F3A');

const kitSvg = ([top, bottom]) => `<svg class="wr-kit" viewBox="0 0 64 64" aria-hidden="true">
  <path d="M22 8l-12 7 5 11 6-3v19h22V23l6 3 5-11-12-7c-2 4-6 6-10 6s-8-2-10-6z" fill="${top}" stroke="#0B1630" stroke-width="2" stroke-linejoin="round"/>
  <path d="M21 44h22l2 14H34l-2-8-2 8H19z" fill="${bottom}" stroke="#0B1630" stroke-width="2" stroke-linejoin="round"/></svg>`;
const SLOT_PATH = {
  helmet: 'M10 40c0-14 10-24 24-24 12 0 20 8 22 20l-8 2H10z M18 30h8 M30 22l4 8',
  shoes: 'M8 40l4-14h12c2 5 8 8 16 9l14 3c3 1 4 3 4 6v2H8z M8 46h50',
  hat: 'M12 38c0-12 8-20 20-20s20 8 20 20z M10 38h44c4 0 6 2 6 4H8c0-2 1-4 2-4z',
  glasses: 'M6 28h52 M10 28c0 8 4 12 10 12s10-4 10-12 M34 28c0 8 4 12 10 12s10-4 10-12',
  watch: 'M24 6h16v12H24z M24 46h16v12H24z M20 18h24v28H20z M32 26v7l5 3',
  hair: 'M14 40c-2-16 6-28 18-28s20 12 18 28c-3-8-8-12-10-18-6 6-14 8-22 8-2 3-3 6-4 10z',
};
const slotSvg = (slot, colour) => `<svg class="wr-kit" viewBox="0 0 64 64" aria-hidden="true"><path d="${SLOT_PATH[slot]}" fill="${slot === 'glasses' ? 'none' : colour}"
  stroke="${slot === 'glasses' ? colour : '#0B1630'}" stroke-width="${slot === 'glasses' ? 4 : 2}" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
const noneSvg = `<svg class="wr-kit" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="18" fill="none" stroke="currentColor" stroke-width="4"/><path d="M19 45L45 19" stroke="currentColor" stroke-width="4"/></svg>`;

// ---- the panels -------------------------------------------------------------------------------

const chip = (attr, value, on, label) => `<button type="button" class="wr-chip${on ? ' is-on' : ''}" ${attr}="${value}" aria-pressed="${on}">${esc(label)}</button>`;
const swatch = (attr, s, on, label) => `<button type="button" class="wr-swatch${on ? ' is-on' : ''}" ${attr}="${s.id}" aria-pressed="${on}" aria-label="${esc(label)}" title="${esc(label)}" style="--sw:${s.hex}"></button>`;

function lookPanel(look) {
  // no class picker: endurance is the only class
  return `<section class="wr-sec"><h3>${esc(t('wardrobe.body'))}</h3>
      <div class="wr-chips">${BODY_LOOKS.map((b) => chip('data-wr-body', b, look.body === b, t(`wardrobe.bodies.${b}`))).join('')}</div></section>
    <section class="wr-sec"><h3>${esc(t('wardrobe.skin'))}</h3>
      <div class="wr-swatches">${SKIN_TONES.map((s) => swatch('data-wr-skin', s, look.skin === s.id, t(`wardrobe.skins.${s.id}`))).join('')}</div></section>
    <section class="wr-sec"><h3>${esc(t('wardrobe.eyes'))}</h3>
      <div class="wr-swatches is-eyes">${EYE_COLOURS.map((e) => swatch('data-wr-eyes', e, look.eyes === e.id, t(`wardrobe.eyeColours.${e.id}`))).join('')}</div></section>
    <section class="wr-sec"><h3>${esc(t('wardrobe.slot.hair'))}</h3>
      <div class="wr-swatches">${HAIR_COLOURS.map((h) => swatch('data-wr-hair', h, look.hairColour === h.id, t(`wardrobe.hairColours.${h.id}`))).join('')}</div>
      <div class="wr-grid">${slotCards(SLOTS.find((s) => s.id === 'hair'), look, [])}</div></section>`;
}

const STATE_ORDER = { owned: 0, soon: 1, locked: 2, class: 3 };
function stateLine(state, kind, look) {
  if (state === 'owned') return '';
  if (state === 'soon') return `<small class="wr-state is-soon">${esc(t('wardrobe.state.soon'))}</small>`;
  return `<small class="wr-state">${svg('lock')}${esc(t(`wardrobe.how.${kind}`))}</small>`;
}

/** The kit shop's picture of an outfit (icons/kit); the few without one (the boss sets) keep the drawing. */
const NO_PIC = /-set$/;
const NO_PICS = new Set(['base', 'aero-suit', 'tri-pro', 'storm-shell', 'gold-line', 'marathon-elite', 'forge', 'first-finisher', 'streak-keeper', 'clan-champion']);
const outfitPic = (id) => (NO_PICS.has(id) || (NO_PIC.test(id) && BOSS_SET_OUT.has(id)) ? kitSvg(OUTFIT_COLOURS[id] || ['#8A93A3', '#16264D'])
  : `<span class="wr-outfit"><img src="icons/kit/${id}.webp" alt="" loading="lazy" decoding="async" draggable="false"></span>`);

function outfitsPanel(look, owned) {
  // an outfit made only for the other body isn't shown at all (the casual wear is per body)
  const rows = OUTFITS.filter((o) => o.id === 'base' || !o.only || o.models[look.body])
    .map((o) => ({ o, state: outfitState(o.id, look, owned) }))
    .filter(({ o, state }) => state === 'owned' || outfitOut(o.id, releaseDay()))
    .sort((a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state]);
  const card = ({ o, state }) => {
    const on = look.outfit === o.id;
    return `<button type="button" class="wr-card is-${state}${on ? ' is-on' : ''}" data-wr-outfit="${o.id}" aria-pressed="${on}" ${state === 'owned' ? '' : 'aria-disabled="true"'}>
      ${outfitPic(o.id)}
      <b>${esc(t(`wardrobe.outfit.${o.id}`))}</b>
      <span class="wr-tag is-${o.kind}">${esc(t(`wardrobe.kind.${o.kind}`))}</span>
      ${on ? `<small class="wr-state is-on">${svg('check')}${esc(t('wardrobe.state.wearing'))}</small>` : stateLine(state, o.kind, look)}
    </button>`;
  };
  return `<p class="wr-note">${esc(t('wardrobe.outfitsNote'))}</p><div class="wr-grid">${rows.map(card).join('')}</div>`;
}

/** The premium skins: the ones you own to wear (admins and the demo: all of them, to check the models). */
function skinsPanel(look, owned) {
  const mine = SKINS.filter((k) => owned.includes(k.id));
  const off = `<button type="button" class="wr-card is-owned${look.premium ? '' : ' is-on'}" data-wr-premium="" aria-pressed="${!look.premium}">
      ${noneSvg}<b>${esc(t('wardrobe.skinsOff'))}</b></button>`;
  const card = (k) => {
    const on = look.premium === k.id;
    return `<button type="button" class="wr-card is-owned${on ? ' is-on' : ''}" data-wr-premium="${k.id}" aria-pressed="${on}">
      <img class="wr-kit wr-skinpic" src="art/skins/${k.id}.webp" alt="" loading="lazy" decoding="async">
      <b>${esc(t(`skin.${k.key}`))}</b>
      <span class="wr-tag is-skin">${esc(k.month ? t('wardrobe.skinPass', { n: k.month }) : t('wardrobe.skinSpecial'))}</span>
      ${on ? `<small class="wr-state is-on">${svg('check')}${esc(t('wardrobe.state.wearing'))}</small>` : ''}
    </button>`;
  };
  return `<p class="wr-note">${esc(t(mine.length ? 'wardrobe.skinsNote' : 'wardrobe.skinsNone'))}</p><div class="wr-grid">${off}${mine.map(card).join('')}</div>`;
}

/** A slot's cards: none, then each item. Hairstyles show their picture, the rest an icon in the item's colour. */
function slotCards(slot, look, owned) {
  const cur = look.gear[slot.id];
  const none = `<button type="button" class="wr-card is-owned${cur ? '' : ' is-on'}" data-wr-gear="${slot.id}:" aria-pressed="${!cur}">
      ${noneSvg}<b>${esc(t('wardrobe.none'))}</b></button>`;
  return none + slot.items.filter((id) => fitsBody(id, look.body)).map((id) => {
    const state = accessoryState(id, owned);
    const on = cur === id;
    return `<button type="button" class="wr-card is-${state}${on ? ' is-on' : ''}" data-wr-gear="${slot.id}:${id}" aria-pressed="${on}" ${state === 'owned' ? '' : 'aria-disabled="true"'}>
        ${slot.id === 'hair' ? `<img class="wr-kit wr-hairpic" src="art/hair/${id}.webp" alt="" loading="lazy" decoding="async">` : slotSvg(slot.id, ITEM_COLOUR(id))}<b>${esc(t(`wardrobe.item.${id}`))}</b>
        ${state === 'soon' ? `<small class="wr-state is-soon">${esc(t('wardrobe.state.soon'))}</small>` : state === 'locked' ? `<small class="wr-state">${svg('lock')}${esc(t('wardrobe.how.shop'))}</small>` : ''}
      </button>`;
  }).join('');
}

function gearPanel(look, owned) {
  const tool = everything() ? `<button type="button" class="fe-open" data-wr-fit>${esc(t('wardrobe.fit.open'))}</button>
    <button type="button" class="fe-open" data-wr-bikefit>${esc(t('wardrobe.bikeFit.open'))}</button>` : '';
  return tool + SLOTS.filter((slot) => !slot.free).map((slot) =>
    `<section class="wr-sec"><h3>${esc(t(`wardrobe.slot.${slot.id}`))}${slot.buff ? ` <span class="wr-buff">${svg('bolt')}${esc(t('wardrobe.buff'))}</span>` : ''}</h3>
      <div class="wr-grid">${slotCards(slot, look, owned)}</div></section>`).join('');
}

// ---- the screen ------------------------------------------------------------------------------

export function openWardrobe() {
  let stage = null, closed = false;
  const root = openLayer('wardrobe', { className: 'gear-layer wr-layer', sheet: true, onClose: () => { closed = true; stage?.dispose(); } });
  let look = loadLook();
  let tab = 'look';
  const owned = ownedIds();

  root.innerHTML = `<div class="fh-screen gw-screen is-shop wr-screen" role="dialog" aria-modal="true" aria-labelledby="wr-title">
    ${sheetHead({ title: esc(t('wardrobe.title')), lead: 'back', noLead: true, id: 'wr-title' })}
    <div class="wr-stage" data-wr-stage>
      <p class="wr-stage-msg" data-wr-msg>${esc(t('wardrobe.loading'))}</p>
      <span class="wr-hint" aria-hidden="true">${esc(t('wardrobe.dragHint'))}</span>
    </div>
    <div class="wr-tabs" role="tablist" aria-label="${esc(t('wardrobe.title'))}">${TABS.map((v) =>
      `<button type="button" class="wr-tab" role="tab" id="wr-tab-${v}" data-wr-tab="${v}" aria-controls="wr-panel">${esc(t(`wardrobe.tab.${v}`))}</button>`).join('')}</div>
    <div class="wr-panel" id="wr-panel" role="tabpanel" data-wr-panel></div>
  </div>`;
  const panelEl = root.querySelector('[data-wr-panel]');
  const msg = root.querySelector('[data-wr-msg]');

  const draw = () => {
    for (const b of root.querySelectorAll('[data-wr-tab]')) {
      const on = b.dataset.wrTab === tab;
      b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
    }
    panelEl.setAttribute('aria-labelledby', `wr-tab-${tab}`);
    panelEl.innerHTML = tab === 'look' ? lookPanel(look) : tab === 'outfits' ? outfitsPanel(look, owned) : tab === 'skins' ? skinsPanel(look, owned) : gearPanel(look, owned);
  };
  // a new tab's panel slides in; a pick only redraws it, so the class comes off again
  let inTimer = 0;
  const slideIn = () => {
    panelEl.classList.remove('is-in'); void panelEl.offsetWidth; panelEl.classList.add('is-in');
    clearTimeout(inTimer); inTimer = setTimeout(() => panelEl.classList.remove('is-in'), 300);
  };
  const dress = () => {
    if (!stage) return;
    stage.show(modelFor(look, owned), clipsFor(look), look, gearFor(look, owned)).then(() => { msg.hidden = true; })
      .catch(() => { msg.hidden = false; msg.textContent = t('wardrobe.loadFailed'); });
  };
  const update = (next) => {
    look = normaliseLook(next, owned);
    saveLook(look);
    haptic('tick');
    draw(); dress();
  };

  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !root.contains(b)) return;
    if (b.dataset.wrTab) { if (b.dataset.wrTab !== tab) { tab = b.dataset.wrTab; draw(); panelEl.scrollTop = 0; slideIn(); haptic('tick'); } return; }
    if (b.hasAttribute('data-wr-bikefit')) {
      import('./bike-fit.js').then(({ openBikeFit }) => openBikeFit(look));
      return;
    }
    if (b.hasAttribute('data-wr-fit')) {
      import('./fit-editor.js').then(({ openFitEditor }) => openFitEditor(look, { onClose: () => stage?.refit() }));
      return;
    }
    if (b.dataset.wrBody) return update({ ...look, body: b.dataset.wrBody });
    if (b.dataset.wrSkin) return update({ ...look, skin: b.dataset.wrSkin });
    if (b.dataset.wrEyes) return update({ ...look, eyes: b.dataset.wrEyes });
    if (b.dataset.wrHair) return update({ ...look, hairColour: b.dataset.wrHair });
    if (b.dataset.wrOutfit && b.getAttribute('aria-disabled') !== 'true') return update({ ...look, outfit: b.dataset.wrOutfit, premium: null });
    if (b.dataset.wrPremium !== undefined) return update({ ...look, premium: b.dataset.wrPremium || null });
    if (b.dataset.wrGear && b.getAttribute('aria-disabled') !== 'true') {
      const [slot, id] = b.dataset.wrGear.split(':');
      return update({ ...look, gear: { ...look.gear, [slot]: id || null } });
    }
  });
  // arrow keys move between the tabs, as in the app's other tab rows
  root.querySelector('.wr-tabs').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    tab = TABS[(TABS.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
    draw(); slideIn(); root.querySelector(`[data-wr-tab="${tab}"]`).focus();
  });

  draw();
  import('./wardrobe3d.js').then(({ mountWardrobe }) => mountWardrobe(root.querySelector('[data-wr-stage]'))).then((s) => {
    if (closed) { s?.dispose(); return; }
    stage = s;
    if (!stage) { msg.textContent = t('wardrobe.noGl'); return; }
    dress();
  }).catch(() => { msg.textContent = t('wardrobe.loadFailed'); });
  return root;
}

/**
 * The kit shop's try-on ("i" on an outfit card): your own character (body, skin, hair, shoes and the rest of
 * what you wear) in that outfit, in the dressing room, before you buy it. Nothing is saved.
 */
export function openTryOn(outfitId) {
  let stage = null, closed = false;
  const root = openLayer('wardrobe-try', { className: 'wr-try-layer', reuse: false, onClose: () => { closed = true; stage?.dispose(); } });
  const owned = [...ownedIds(), outfitId];
  const look = { ...loadLook(), outfit: outfitId, premium: null };
  const name = t(`wardrobe.outfit.${outfitId}`);
  root.innerHTML = `<div class="wr-try" role="dialog" aria-modal="true" aria-labelledby="wr-try-h">
    <div class="wr-try-head">
      <div style="flex:1"><h2 id="wr-try-h">${esc(name)}</h2><p>${esc(t('wardrobe.tryNote'))}</p></div>
      <button type="button" class="wr-try-close" data-layer-close aria-label="${esc(t('wardrobe.tryClose'))}">${svg('close')}</button>
    </div>
    <div class="wr-stage" data-wr-stage>
      <p class="wr-stage-msg" data-wr-msg>${esc(t('wardrobe.loading'))}</p>
      <span class="wr-hint" aria-hidden="true">${esc(t('wardrobe.dragHint'))}</span>
    </div>
  </div>`;
  const msg = root.querySelector('[data-wr-msg]');
  haptic('select');
  import('./wardrobe3d.js').then(({ mountWardrobe }) => mountWardrobe(root.querySelector('[data-wr-stage]'))).then((s) => {
    if (closed) { s?.dispose(); return; }
    stage = s;
    if (!stage) { msg.textContent = t('wardrobe.noGl'); return; }
    return stage.show(modelFor(look, owned), clipsFor(look), look, gearFor(look, owned)).then(() => { msg.hidden = true; });
  }).catch(() => { msg.hidden = false; msg.textContent = t('wardrobe.loadFailed'); });
  return root;
}
