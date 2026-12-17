// race-howto.js: the club race's "i" (Call the bluff), in the Siege how-to's look. Two tabs:
//   Rules  a little film of the weekend in four steps (Call, Train, Cards, Finish), the step buttons under it light up
//          as it plays and jump to their step when tapped; the tutorial and the fine print under that.
//   Cards  every card of the box in order, like a collection. Tap one: it spins up out of its back (the Siege card
//          window's spin), then its own film shows it played, with one line of what you're seeing.
// The films are acted on the race's own 3D road (bluff3d.js mountRoad: your athlete and a rival on this weekend's map),
// with the card, the badges and the numbers over it. No WebGL: the map's picture, with the same things over it.

import { t } from '../core/i18n.js';
import { esc } from './ui.js';
import { haptic } from './haptics.js';
import { EASE_OUT } from '../core/spring.js';
import { openLayer, closeLayer } from './nav.js';

const ART = 'icons/UI/bluff';
/** The box's cards, in the order the collection shows them. */
export const RACE_CARDS = ['banana', 'gel', 'fog', 'flare', 'poker', 'buddy', 'horn', 'envelope', 'mark', 'recall', 'relic', 'espresso', 'draft', 'drone', 'headwind'];
const RELIC = { forest: 'lantern', summit: 'rope', blizzard: 'snow-plough' };
const cardArt = (k, map) => `${ART}/cards/${k === 'relic' ? RELIC[map] || 'lantern' : k}.webp`;
/** The map a relic is shown for: this weekend's, or the forest's on the village (it has none). */
const relicMap = (map) => (RELIC[map] ? map : 'forest');
const mapArt = (m) => (m === 'village' || !m ? `${ART}/backdrop.webp` : `${ART}/maps/${m}-backdrop.webp`);
const reduced = () => document.body.classList.contains('rm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const STEP_PICS = [`${ART}/call.webp`, `${ART}/tut-train.webp`, `${ART}/box.webp`, `${ART}/made.webp`];

// ---- the scenes -------------------------------------------------------------------------------------------------
// A scene is beats; a beat is { ms, cap (the line under the film), ahead (-1..1, your lead), fog, moving,
// me / them / mid: what shows over you, over the rival, or in the middle }. A thing: { pic?, txt?, cls? }
// (cls: 'fly' comes in from below, 'pop' pops, 'bad' red, 'good' green, 'big' bigger).
const P = (k, map) => cardArt(k, map);
const item = (pic, txt = '', cls = 'pop') => ({ pic, txt, cls });
const word = (txt, cls = 'pop') => ({ txt, cls });

function rulesScenes(map) {
  const s = (i) => t(`rh.step.${i}`);
  return [
    [{ ms: 1500, cap: s(0), moving: false, mid: [item(`${ART}/call.webp`, '', 'pop big')] },
      { ms: 1700, cap: s(0), moving: false, me: [word('12 km ?', 'pop')], mid: [item(`${ART}/call.webp`, '', 'still big')] }],
    [{ ms: 1500, cap: s(1), ahead: 0.1, me: [word('+5 km', 'fly good')] },
      { ms: 1500, cap: s(1), ahead: 0.45, me: [word('+7 km', 'fly good')] }],
    [{ ms: 1300, cap: s(2), ahead: 0.3, mid: [item(`${ART}/box.webp`, '', 'pop big')] },
      { ms: 1500, cap: s(2), ahead: 0.3, mid: [item(`${ART}/box-open.webp`, '', 'still big')], them: [item(P('banana', map), '', 'fly card')] }],
    [{ ms: 1400, cap: s(3), ahead: 0.3, fog: true },
      { ms: 2000, cap: s(3), ahead: 0.5, me: [item(`${ART}/made.webp`, '+10%', 'pop good')], them: [item(`${ART}/caught.webp`, '−20%', 'pop bad')] }],
  ];
}

function cardScene(k, map) {
  const b = (i) => t(`rh.beat.${k}.${i}`, { name: t(`bl.relic.${relicMap(map)}`) });
  const card = item(P(k, map), '', 'fly card');
  const S = {
    banana: [{ ms: 1500, cap: b(0), ahead: 0.1, them: [card] },
      { ms: 1600, cap: b(1), ahead: 0.4, them: [item(`${ART}/caught.webp`, '−20%', 'pop bad')] },
      { ms: 1600, cap: b(2), ahead: -0.2, them: [item(`${ART}/banana.webp`, '+10%', 'pop good')] }],
    gel: [{ ms: 1500, cap: b(0), ahead: 0.1, me: [card] },
      { ms: 1700, cap: b(1), ahead: 0.35, me: [item(`${ART}/made.webp`, '+5%', 'pop good')] }],
    fog: [{ ms: 1500, cap: b(0), ahead: 0, mid: [card] },
      { ms: 1500, cap: b(0), ahead: 0.2, fog: true, me: [word('? km', 'pop')] },
      { ms: 1700, cap: b(1), ahead: 0.5, me: [word('+18 km', 'pop good big')] }],
    flare: [{ ms: 1500, cap: b(0), ahead: -0.2, fog: true },
      { ms: 1000, cap: b(1), ahead: -0.2, fog: true, mid: [card] },
      { ms: 1700, cap: b(1), ahead: -0.1, them: [word('21 km', 'pop')] }],
    poker: [{ ms: 1500, cap: b(0), ahead: 0.1, mid: [card] },
      { ms: 1500, cap: b(0), ahead: 0.2, me: [word('? km', 'pop big')] },
      { ms: 1700, cap: b(1), ahead: 0.4, me: [word('15 km', 'pop good big')] }],
    buddy: [{ ms: 1500, cap: b(0), ahead: 0.1, mid: [card] },
      { ms: 1700, cap: b(1), ahead: 0.35, me: [word('+5%', 'pop good big')], mid: [word(t('rh.mate'), 'still')] }],
    horn: [{ ms: 1400, cap: b(0), ahead: 0.1, mid: [card] },
      { ms: 1800, cap: b(1), ahead: 0.25, me: [item(`${ART}/box.webp`, '4 h', 'pop')] }],
    envelope: [{ ms: 1500, cap: b(0), ahead: 0, me: [card] },
      { ms: 1400, cap: b(0), ahead: 0.25, me: [word('? km', 'pop')] },
      { ms: 1700, cap: b(1), ahead: 0.5, me: [word('+20 km', 'pop good big')] }],
    mark: [{ ms: 1500, cap: b(0), ahead: 0, them: [card] },
      { ms: 1700, cap: b(1), ahead: 0.55, me: [word('+10%', 'pop good big')] }],
    recall: [{ ms: 1400, cap: b(0), ahead: 0.1, me: [word('15 km', 'pop')] },
      { ms: 1300, cap: b(0), ahead: 0.1, me: [card] },
      { ms: 1700, cap: b(1), ahead: 0.2, me: [word('12 km', 'pop big')], them: [word('?', 'pop')] }],
    draft: [{ ms: 1500, cap: b(0), ahead: 0.1, mid: [card] },
      { ms: 1700, cap: b(1), ahead: 0.35, me: [word('+6%', 'pop good big')], mid: [word(t('rh.mate'), 'still')] }],
    espresso: [{ ms: 1500, cap: b(0), ahead: 0, me: [card] },
      { ms: 1700, cap: b(1), ahead: 0.3, me: [word('+5%', 'pop good big')] }],
    headwind: [{ ms: 1500, cap: b(0), ahead: -0.3, them: [card] },
      { ms: 1700, cap: b(1), ahead: 0.1, them: [word('½', 'pop bad big')] }],
    drone: [{ ms: 1400, cap: b(0), ahead: 0, fog: true },
      { ms: 1200, cap: b(0), ahead: 0, fog: true, mid: [card] },
      { ms: 1700, cap: b(1), ahead: -0.1, them: [word('21 km', 'pop')] }],
    relic: [{ ms: 1400, cap: b(0), ahead: 0, fog: true },
      { ms: 1200, cap: b(0), ahead: 0, fog: true, mid: [card] },
      { ms: 1800, cap: t(`bl.relicWhat.${relicMap(map)}`), ahead: -0.15, them: [word('24 km', 'pop')] }],
  };
  return S[k] || S.banana;
}

// ---- the film ---------------------------------------------------------------------------------------------------
/**
 * Into `host` (.cd-host): the stage, then the line under it. `scenes`: a list of scenes played one after another and
 * looped; `onScene(i)` as each starts. `cast`: [you, rival] for the road ({ key, sport, body, char }), may be empty.
 */
function mountFilm(host, scenes, { map = 'village', cast = [], onScene = null } = {}) {
  host.innerHTML = `<div class="rh-stage"><img class="rh-bg" src="${mapArt(map)}" alt="" draggable="false"><div class="rh-road"></div>
      <div class="rh-pins"><span class="rh-pin is-me" data-pin="me"><span class="bl-call is-us"><i>${esc(t('rh.you'))}</i></span></span><span class="rh-pin is-them" data-pin="them"><span class="bl-call is-them"><i>${esc(t('rh.rival'))}</i></span></span></div>
      <div class="rh-mid" data-pin="mid"></div><div class="rh-fogcloth"></div></div>
    <p class="cd-cap"><span class="cd-step data-num" aria-hidden="true"></span><span class="cd-line" aria-live="polite"></span></p>`;
  const stage = host.querySelector('.rh-stage');
  const line = host.querySelector('.cd-line'); const num = host.querySelector('.cd-step');
  let road = null; let dead = false; let timer = 0; let si = 0; let bi = 0;
  const still = reduced();
  const teams = cast.length === 2 ? [[{ ...cast[0], tag: `<span class="bl-call"><i>${esc(t('rh.you'))}</i></span>` }], [{ ...cast[1], tag: `<span class="bl-call"><i>${esc(t('rh.rival'))}</i></span>` }]] : null;
  // where things show over a racer: the road's own name tag over them, else the pins on the picture
  const anchor = (who) => {
    if (who === 'mid') return stage.querySelector('[data-pin="mid"]');
    const tag = road && teams ? road.tag(teams[who === 'me' ? 0 : 1][0].key) : null;
    if (tag && !tag.hidden) { let a = tag.querySelector('.rh-at'); if (!a) { a = document.createElement('span'); a.className = 'rh-at'; tag.prepend(a); } return a; }
    return stage.querySelector(`[data-pin="${who}"]`);
  };
  const clear = () => stage.querySelectorAll('.rh-thing').forEach((el) => el.remove());
  const put = (who, list = []) => {
    const at = anchor(who);
    for (const x of list) {
      const el = document.createElement('span');
      el.className = `rh-thing ${x.cls || ''}`;
      el.innerHTML = `${x.pic ? `<img src="${x.pic}" alt="" draggable="false">` : ''}${x.txt ? `<b>${esc(x.txt)}</b>` : ''}`;
      at.append(el);
    }
  };
  // in the 3D road's tags too (they live in the road's own layer): clear those as well
  const clearAll = () => { clear(); host.querySelectorAll('.rh-at').forEach((a) => { a.innerHTML = ''; }); };
  const beat = () => {
    if (dead) return;
    const scene = scenes[si]; const b = scene[bi];
    if (bi === 0) onScene?.(si);
    clearAll();
    if (road && teams) road.show(teams, { on: [teams[0][0].key, teams[1][0].key], ahead: b.ahead ?? 0, fog: !!b.fog });
    stage.classList.toggle('is-fog', !!b.fog);
    stage.classList.toggle('is-stopped', b.moving === false);
    put('me', b.me); put('them', b.them); put('mid', b.mid);
    if (line.textContent !== b.cap) line.textContent = b.cap;
    num.textContent = scenes.length > 1 ? String(si + 1) : String(bi + 1);
    const next = () => { bi += 1; if (bi >= scene.length) { bi = 0; si = (si + 1) % scenes.length; } beat(); };
    timer = setTimeout(next, still ? b.ms * 1.6 : b.ms);
  };
  // the road, when this phone can draw it: until it's up (or if it can't be), the map's picture
  if (teams) {
    import('./bluff3d.js').then((m) => m.mountRoad(host.querySelector('.rh-road'), { still, map })).then((r) => {
      if (!r) return;
      if (dead) { r.dispose(); return; }
      road = r;
      road.show(teams, { on: [teams[0][0].key, teams[1][0].key], wait: [false, false] });
      road.ready().then(() => { if (!dead) { stage.classList.add('has-road'); clearTimeout(timer); bi = 0; beat(); } });
    }).catch(() => {});
  }
  beat();
  return {
    go(i) { clearTimeout(timer); si = i % scenes.length; bi = 0; beat(); },
    dispose() { dead = true; clearTimeout(timer); road?.dispose(); road = null; host.innerHTML = ''; },
  };
}

// ---- the window -------------------------------------------------------------------------------------------------
/**
 * The how-to over the race (`root`: a layer). `cast`: [you, rival] for the films (bluff-view.js man()), `map`: this
 * weekend's, `onTutorial` plays the practice tutorial, `fine`: the fine print lines.
 */
export async function openRaceHowTo(root, { from = null, map = 'village', cast = [], onTutorial = null, onClose = null, fine = [] } = {}) {
  const { popUp } = await import('./popup.js');
  let film = null; let tab = 'rules';
  const tabs = `<div class="rh-tabs" role="tablist">${['rules', 'cards'].map((k) => `<button type="button" role="tab" data-rh-tab="${k}" aria-selected="${k === tab}">${esc(t(`rh.tabs.${k}`))}</button>`).join('')}</div>`;
  const rules = `<div class="rh-panel" data-rh-panel="rules" role="tabpanel">
      <div class="cd-host is-play rh-film" data-rh-film aria-hidden="true"></div>
      <ol class="sg-steps">${STEP_PICS.map((p, i) => `<li><button type="button" class="rh-stepbtn" data-rh-step="${i}"><i class="data-num" aria-hidden="true">${i + 1}</i><img src="${p}" alt=""><b>${esc(t(`rh.steps.${i}`))}</b></button></li>`).join('')}</ol>
      <button type="button" class="b2 is-cream bl-wide" data-rh-tut>${esc(t('raceTut.again'))}</button>
      <details class="sg-more"><summary>${esc(t('rh.more'))}</summary><ul class="sg-more-all">${fine.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details></div>`;
  const cards = `<div class="rh-panel" data-rh-panel="cards" role="tabpanel" hidden>
      <p class="sg-pop-note">${esc(t('rh.cardsNote'))}</p>
      <ul class="rh-deck">${RACE_CARDS.map((k, i) => `<li><button type="button" class="rh-card" data-rh-card="${k}" aria-label="${esc(t(`bl.item.${k}`))}"><span class="rh-card-n data-num">${i + 1}</span><img src="${cardArt(k, map)}" alt="" loading="lazy" draggable="false"><b>${esc(k === 'relic' ? t(`bl.relic.${relicMap(map)}`) : t(`bl.item.${k}`))}</b></button></li>`).join('')}</ul></div>`;
  const { box } = popUp(root, `<h3>${esc(t('bl.title'))}</h3><p class="sg-pop-note">${esc(t('rh.note'))}</p>${tabs}${rules}${cards}`, {
    from, cls: 'is-rules rh', label: t('bl.title'),
    onClose: () => { film?.dispose(); film = null; onClose?.(); },
    onClick: (e, shut) => {
      const tb = e.target.closest('[data-rh-tab]');
      if (tb) { setTab(tb.dataset.rhTab); return; }
      const st = e.target.closest('[data-rh-step]');
      if (st) { haptic('tick'); film?.go(+st.dataset.rhStep); return; }
      if (e.target.closest('[data-rh-tut]')) { shut(); onTutorial?.(); return; }
      const c = e.target.closest('[data-rh-card]');
      if (c) cardWindow(root, c.dataset.rhCard, c, { map, cast, popUp });
    },
  });
  const steps = [...box.querySelectorAll('.sg-steps li')];
  const startRules = () => { film = mountFilm(box.querySelector('[data-rh-film]'), rulesScenes(map), { map, cast, onScene: (i) => steps.forEach((s, k) => s.classList.toggle('is-on', k === i)) }); };
  function setTab(k) {
    if (k === tab) return;
    haptic('select'); tab = k;
    box.querySelectorAll('[data-rh-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.rhTab === k)));
    box.querySelectorAll('[data-rh-panel]').forEach((p) => { p.hidden = p.dataset.rhPanel !== k; });
    film?.dispose(); film = null;
    if (k === 'rules') startRules();
  }
  requestAnimationFrame(() => { if (box.isConnected) startRules(); });
  return box;
}

/** A card of the collection, up close: it spins in from its back, then its film, its name and what it does. */
function cardWindow(root, k, from, { map, cast, popUp, onClose = null }) {
  haptic('select');
  const name = k === 'relic' ? t(`bl.relic.${relicMap(map)}`) : t(`bl.item.${k}`);
  const what = k === 'relic' ? t(`bl.relicWhat.${relicMap(map)}`) : t(`bl.what.${k}`);
  const head = `<div class="sg-cv rh-cv" aria-hidden="true"><span class="sg-cv-rays"></span><div class="sg-cv-flip">
      <span class="sg-cv-face rh-face"><img src="${cardArt(k, map)}" alt="" draggable="false"><b>${esc(name)}</b></span>
      <span class="sg-cv-back rh-back"><img src="${ART}/card-back.webp" alt="" draggable="false"></span></div></div>`;
  let film = null;
  const { box } = popUp(root, `<h3>${esc(name)}</h3><p class="sg-pop-note">${esc(what)}</p><div class="cd-host rh-film" data-rh-cardfilm></div>`,
    { from, head, cls: 'is-card rh-cardwin', label: name, onClose: () => { film?.dispose(); film = null; onClose?.(); } });
  const start = () => { if (box.isConnected && !box.classList.contains('is-out')) film = mountFilm(box.querySelector('[data-rh-cardfilm]'), [cardScene(k, map)], { map, cast }); };
  if (reduced()) { requestAnimationFrame(start); return; }
  // the spin: from its back, two and a half turns, slowing into place with a little overshoot (the Siege card's)
  box.querySelector('.sg-cv-flip').animate([
    { transform: 'rotateY(-900deg) scale(.25)', opacity: 0 },
    { transform: 'rotateY(-200deg) scale(1.06)', opacity: 1, offset: 0.7 },
    { transform: 'rotateY(12deg) scale(1.02)', offset: 0.88 },
    { transform: 'rotateY(0deg) scale(1)' },
  ], { duration: 900, easing: 'cubic-bezier(.16,.84,.3,1)' });
  box.querySelector('.sg-cv-rays').animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.4) rotate(0deg)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(60deg)' }],
    { duration: 900, easing: EASE_OUT, fill: 'backwards' });
  setTimeout(start, 650);
}

/** A card up close on its own (the Ranks road's unlocks): its spin, its film, what it does. */
export async function openRaceCard(k, from = null, { map = 'forest' } = {}) {
  const { popUp } = await import('./popup.js');
  const over = openLayer('race-card', { className: 'sg-rules-layer', instant: true, reuse: false });
  cardWindow(over, k, from, { map, cast: [], popUp, onClose: () => setTimeout(() => closeLayer(over), 150) });
}
