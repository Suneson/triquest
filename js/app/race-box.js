// race-box.js: the box of a club race: its cards, then who they're for (race_throw, 0082). Over the race's screen.

import { esc } from './ui.js';
import { openLayer, closeLayer } from './nav.js';
import { haptic } from './haptics.js';
import { svg } from '../core/icons.js';
import { t, fmtNum } from '../core/i18n.js';
import { BLUFF, RACE, madeCall } from '../core/bluff.js';
import { ART, cardArt, markArt, sportArt, pic, nameOf, amt } from './race-cast.js';

/** `s`: the race's state. `play(kind, target, value)` plays the card and says whether it went. */
/** A card's family, for its trim: sabotage crimson, boosts emerald, hiding and seeing indigo. */
const FAMILY = { sab: ['banana', 'fog', 'headwind', 'mark'], intel: ['poker', 'envelope', 'flare', 'drone'] };
export const kindOf = (k) => (FAMILY.sab.includes(k) ? 'sab' : FAMILY.intel.includes(k) ? 'intel' : 'boost');

export async function openRaceBox(s, from, play) {
  const { popUp } = await import('./popup.js');
  const over = openLayer('bluff-pop', { className: 'sg-rules-layer', instant: true, reuse: false });
  const [us, them] = s.race.teams; let kind = null; let sport = null; let n = null; let busy = false;
  const hides = !!them.fx?.fog || them.players.some((p) => p.fx?.envelope);
  const off = (k) => (k === 'flare' && !them.fx?.fog) || (k === 'drone' && !hides) || (k === 'fog' && !!us.fx?.fog) || (['gel', 'buddy', 'draft'].includes(k) && us.players.filter((p) => p.spot === 'in').length < 2);
  const why = (k) => (k === 'flare' ? t('bl.err.nofog') : k === 'drone' ? t('bl.err.nohide') : t(`bl.what.${k}`));
  const pick = () => `<h3>${esc(t('bl.pick'))}</h3><div class="bl-pick is-cards">${(s.me.hand?.length ? s.me.hand : ['banana', 'gel']).map((k) => `<button type="button" class="is-${kindOf(k)}" data-bl-kind="${k}"${off(k) ? ' disabled' : ''}>${pic(cardArt(k), 'bl-cardart')}<b>${esc(t(`bl.item.${k}`))}</b><span>${esc(off(k) ? why(k) : t(`bl.what.${k}`))}</span></button>`).join('')}</div>`;
  const back = `<button type="button" class="b2 is-cream bl-wide" data-bl-back>${esc(t('sheet.back'))}</button>`;
  const head = (k) => `<div class="bl-played is-${kindOf(k)}">${pic(cardArt(k), 'bl-cardart')}<div><h3>${esc(t(`bl.item.${k}`))}</h3><p>${esc(t(`bl.what.${k}`))}</p></div></div>`;
  const people = (k) => {
    const taken = (p) => ((k === 'banana' || k === 'gel') && !!p[k]) || (k === 'headwind' && (!!p.fx?.headwind || (!!p.calls && madeCall(p.calls, p.km || {}))));
    const list = (['banana', 'mark', 'headwind'].includes(k) ? them : us).players.filter((p) => p.spot === 'in' && p.key !== s.me.key);
    const called = (p) => (p.calls ? Object.entries(p.calls).map(([x, v]) => amt(v, x)).join(' + ') : '?');
    return `<h3>${esc(t(`bl.who.${k}`))}</h3><ul class="bl-who">${list.map((p) => `<li><button type="button" data-bl-at="${esc(p.key)}"${taken(p) ? ' disabled' : ''}><span>${esc(nameOf(p, s.me.key))}<small>${esc(t('rc.calledDone', { called: called(p), done: Object.entries(p.km || {}).filter(([x, v]) => v > 0 || p.calls?.[x]).map(([x, v]) => amt(v, x)).join(' + ') || '0' }))}</small></span>${taken(p) ? pic(markArt(k), '', t('bl.err.taken')) : svg('chevron')}</button></li>`).join('') || `<li>${esc(t('bl.nobody'))}</li>`}</ul>${back}`;
  };
  const inner = () => {
    if (!kind) return pick();
    if (['banana', 'gel', 'mark', 'buddy', 'draft', 'headwind'].includes(kind)) return head(kind) + people(kind);
    if (kind === 'envelope') return `${head(kind)}<h3>${esc(t('bl.who.envelope'))}</h3><div class="bl-legs">${BLUFF.cards.seal.map((h) => `<button type="button" data-bl-val="${h}"><b>${esc(t('bl.hours', { n: h }))}</b></button>`).join('')}</div>${back}`;
    if (kind === 'recall') {
      const mine = Object.keys(s.me.calls); sport ||= mine[0]; n ??= s.me.calls[sport];
      const tabs = mine.length > 1 ? `<div class="bl-legs">${mine.map((x) => `<button type="button" data-bl-sport="${x}" aria-pressed="${x === sport}">${pic(sportArt(x))}<b>${esc(t(`bl.sport.${x}`))}</b></button>`).join('')}</div>` : '';
      return `${head(kind)}<h3>${esc(t('bl.who.recall'))}</h3>${tabs}<div class="bl-dial"><button type="button" data-bl-n="-1" aria-label="${esc(t('bl.less'))}">${svg('minus')}</button><output class="bl-big">${fmtNum(n)}<small>km</small></output><button type="button" data-bl-n="1" aria-label="${esc(t('bl.more'))}">${svg('plus')}</button></div>
        <button type="button" class="b2 is-confirm bl-wide" data-bl-val="${n}"${n === s.me.calls[sport] ? ' disabled' : ''}>${esc(t('bl.play'))}</button>${back}`;
    }
    return `${head(kind)}<button type="button" class="b2 is-confirm bl-wide" data-bl-val="">${esc(t('bl.play'))}</button>${back}`;
  };
  const { box } = popUp(over, inner(), { from, cls: 'is-bluff', label: t('bl.open'), head: pic(`${ART}/box-open.webp`, 'bl-opened'), onClose: () => setTimeout(() => closeLayer(over), 150), onClick: async (e, shut) => {
    const hit = (k) => e.target.closest(`[data-bl-${k}]`); const k = hit('kind'); const at = hit('at'); const val = hit('val'); const step = hit('n'); const sp = hit('sport');
    const redraw = () => { const b = box.querySelector('.sg-pop-body'); b.innerHTML = inner(); b.querySelector('button:not([disabled])')?.focus({ preventScroll: true }); };
    if (k || hit('back')) { haptic('select'); kind = k ? k.dataset.blKind : null; n = null; sport = null; redraw(); return; }
    if (sp) { haptic('select'); sport = sp.dataset.blSport; n = null; redraw(); return; }
    if (step) { haptic('tick'); n = Math.min(RACE.cap[sport], Math.max(Number(s.me.floors?.[sport]) || RACE.min[sport], n + Number(step.dataset.blN) * RACE.step[sport])); redraw(); return; }
    if ((!at && !val) || busy) return;
    busy = true;
    if (await play(kind, at ? at.dataset.blAt : kind === 'recall' ? sport : null, val && val.dataset.blVal !== '' ? Number(val.dataset.blVal) : null)) haptic('win');
    shut();
  } });
}
