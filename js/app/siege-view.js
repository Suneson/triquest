// siege-view.js: the club's hex board: the weekend Siege against a boss (PvE) and the midweek Club Wars against
// another club (PvP). The rules are js/core/siege.js; the design MOSKE APP/SIEGE-AND-CHALLENGES.md.
//
// One screen, through the stadium's gates:
//   - the top bar: the boss's HP (filled by the club in sport colours) or, in Club Wars, both forts;
//   - the board: the painted hex tiles (icons/siege, tools/cut-siege.py) laid out in the page, with the club's
//     athletes and the boss standing on them in 3D (siege3d.js);
//   - the foot: your moves left, the terrain you may step on (what you trained in the last 48 hours), and the
//     bonuses where you stand, capped at +60% together.
// Touch your athlete and the hexes you can reach light up; touch one and it hops there. "Hit" sends your
// latest workout at the boss: its bonuses pop up and fly into a ball of your sport's colour, which arcs to the
// boss; the number lands, the bar fills.
//
// Until the server keeps the board (a later migration), this is the practice board: everything on it stays on
// this phone, nothing on it gives or takes anything, and the other pieces are a demo club. Your own moves and
// terrain come from your real Strava workouts this weekend when you have some, else a practice set.

import { openLayer } from './nav.js';
import { sheetHead } from './sheet.js';
import { esc } from './ui.js';
import { haptic } from './haptics.js';
import { prefersReducedMotion, toast, typeLines } from './effects.js';
import { svg } from '../core/icons.js';
import { t, fmtNum } from '../core/i18n.js';
import { BOSSES, bossOfWeek } from '../core/bosses.js';
import { BODY_CLIPS, ALL_OUTFITS, modelFor, clipsFor, gearFor, skinTint, eyeColour, hairOf } from '../core/wardrobe.js';
import { loadLook } from './wardrobe-view.js';
import { getWorkouts } from './store.js';
import { EASE_OUT, EASE_IN, springEasing, SPRING } from '../core/spring.js';
import * as S from '../core/siege.js';
import { isTester } from './level-tester.js';
import { liveSiege, siegeCall, startSiege } from './siege-live.js';

const ART = 'icons/siege';
const TERRAIN_ART = { grass: 'grass', road: 'road', hill: 'hill', water: 'water', aid: 'aid', arena: 'arena', camp: 'camp', flag: 'flag', fort: 'arena' };
// a tile's picture: the forts get their side's colours, a flag the other club stands on turns red
const artOf = (x, foeOn) => (x.terrain === 'fort' ? (x.c === S.FORT_HEX.home[0] && x.r === S.FORT_HEX.home[1] ? 'fort-home' : 'fort-away')
  : x.terrain === 'flag' && foeOn ? 'flag-red' : TERRAIN_ART[x.terrain]);
/** Where each tile's top face has its centre, as a share of the tile's width from its top (the art differs). */
const FACE_Y = { grass: 0.325, road: 0.355, hill: 0.32, water: 0.33, aid: 0.27, arena: 0.333, camp: 0.3, flag: 0.29, fort: 0.333 };
const WIN = { siege: 'siege.bossDown', war: 'siege.fortDown' };
const SPORT_ICON = { swim: 'swim', bike: 'bike', run: 'run' };
const BONUS_ICON = { depth: 'depth', weakness: 'stance', stance: 'stance', draft: 'draft', relay: 'relay', aid: 'aid', clubHour: 'club-hour', breakaway: 'breakaway', flag: 'flag' };
const icon = (n) => `${ART}/icon-${n}.webp`;
const H = 3600e3;
const reduced = () => prefersReducedMotion() || document.body.classList.contains('rm');
const SAVE = 'moske-siege-practice';
const INTRO = 'moske-siege-intro';   // the bosses who have introduced themselves on this phone

// ---- the demo club (until the server sends the real one) -----------------------------------------------

/** The other six on the practice board: their outfit, last workout and where they stand. */
const DEMO = {
  siege: [
    { id: 'ana', name: 'Ana', model: 'race-swimsuit-female', body: 'female', sport: 'swim', km: 2.6, ago: 5, at: [1, 3] },
    { id: 'ben', name: 'Ben', model: 'road-racer-male', body: 'male', sport: 'bike', km: 54, ago: 3, at: [3, 3] },
    { id: 'cara', name: 'Cara', model: 'trail-kit-female', body: 'female', sport: 'run', km: 11, ago: 4, at: [3, 4] },
    { id: 'dev', name: 'Dev', model: 'swim-jammers-male', body: 'male', sport: 'swim', km: 1.8, ago: 7, at: [2, 4] },
    { id: 'eli', name: 'Eli', model: 'grand-tour-leader-male', body: 'male', sport: 'bike', km: 71, ago: 2, at: [0, 2] },
    { id: 'fay', name: 'Fay', model: 'distance-male', body: 'male', sport: 'bike', km: 40, ago: 8, at: [0, 3] },
  ],
  // in Club Wars ours start in the bottom half, theirs in the top
  war: [
    { id: 'ana', name: 'Ana', model: 'race-swimsuit-female', body: 'female', sport: 'swim', km: 2.6, ago: 5, at: [1, 4] },
    { id: 'ben', name: 'Ben', model: 'road-racer-male', body: 'male', sport: 'bike', km: 54, ago: 3, at: [3, 4] },
    { id: 'cara', name: 'Cara', model: 'trail-kit-female', body: 'female', sport: 'run', km: 11, ago: 4, at: [0, 5] },
    { id: 'dev', name: 'Dev', model: 'swim-jammers-male', body: 'male', sport: 'swim', km: 1.8, ago: 7, at: [4, 5] },
    { id: 'x1', name: 'Rook', model: 'iron-gym-male', body: 'male', sport: 'run', km: 9, ago: 6, at: [1, 2], foe: true, km24: 30 },
    { id: 'x2', name: 'Vale', model: 'aero-skinsuit-male', body: 'male', sport: 'bike', km: 60, ago: 9, at: [3, 1], foe: true, km24: 8 },
    { id: 'x3', name: 'Juno', model: 'race-swimsuit-female', body: 'female', sport: 'swim', km: 3, ago: 11, at: [4, 0], foe: true, km24: 4 },
    { id: 'x4', name: 'Pike', model: 'distance-male', body: 'male', sport: 'run', km: 14, ago: 4, at: [0, 1], foe: true, km24: 14 },
  ],
};
const ROADBLOCKS = [[2, 2]];
const modelUrl = (m) => `models/chars/${m}.glb`;

export { bossOfWeek };
const BOSS_SPORT = { running: 'run', cycling: 'bike', swimming: 'swim' };

// ---- what this phone keeps (the practice board) --------------------------------------------------------

function loadSave(mode, key) {
  try {
    const all = JSON.parse(localStorage.getItem(SAVE) || '{}');
    const s = all[mode];
    return s && s.key === key ? s : null;
  } catch { return null; }
}
function store(mode, data) {
  try {
    const all = JSON.parse(localStorage.getItem(SAVE) || '{}');
    all[mode] = data; localStorage.setItem(SAVE, JSON.stringify(all));
  } catch { /* private mode: the board just forgets */ }
}

// ---- entering ------------------------------------------------------------------------------------------

/** Through the fortress's gates (transition.js) into the lobby: the weekend Siege and Club Wars. */
export async function enterSiege() {
  const { cover, uncover } = await import('./transition.js');
  await cover('gate');
  openSiegeLobby();
  requestAnimationFrame(() => requestAnimationFrame(() => uncover()));
}

// ---- the lobby -----------------------------------------------------------------------------------------
// Two cards, PvE and PvP. Only the club's leader or a co-leader starts a fight (0046 siege_start); everyone
// else enters once it's on, and anyone can try the practice board meanwhile. The board opens over the lobby,
// so its back arrow comes back here.

export function openSiegeLobby() {
  const root = openLayer('siege-lobby', { className: 'gear-layer sg-lobby-layer', instant: true, reuse: false });
  const state = { siege: null, war: null, busy: null, status: {} };
  const now = Date.now();
  const boss = bossOfWeek(now);
  const left = (ms) => (ms >= 864e5 ? `${Math.floor(ms / 864e5)}d ${Math.floor((ms % 864e5) / 36e5)}h` : clock(ms));
  const card = (mode) => {
    const war = mode === 'war';
    const l = state[mode];
    const w = war ? S.warWindow(now) : S.siegeWindow(now);
    const when = w.live ? t('siege.lobby.live', { t: left(w.end - now) }) : t('siege.lobby.opens', { t: left((w.start > now ? w.start : w.start + 7 * 864e5) - now) });
    let status = ''; let btn = '';
    const practice = `<button type="button" class="btn sg-lb-btn b2 is-cream" data-sg-open="${mode}">${esc(t('siege.lobby.practice'))}</button>`;
    if (!l) btn = `<button type="button" class="btn sg-lb-btn b2 is-cream" disabled>…</button>`;
    else if (l.board) {
      if (war && l.foe?.club) status = t('siege.lobby.foe', { club: l.foe.club });
      btn = `<button type="button" class="btn primary sg-plate b2 sg-lb-btn" data-sg-open="${mode}">${esc(t('siege.lobby.enter'))}</button>`;
    } else if (l.off === 'notStarted' && l.canStart) {
      btn = `<button type="button" class="btn primary sg-plate b2 sg-lb-btn" data-sg-start="${mode}"${state.busy === mode ? ' disabled' : ''}>${esc(t(state.busy === mode ? 'siege.lobby.starting' : war ? 'siege.lobby.find' : 'siege.lobby.start'))}</button>`;
      status = t('siege.lobby.leaderOnly');
    } else {
      status = t({ notStarted: 'siege.lobby.waitLeader', waiting: 'siege.lobby.waitingFoe', closed: 'siege.off.closed', noClub: 'siege.lobby.noClub',
        signedOut: 'siege.lobby.signedOut', demo: 'siege.lobby.demo' }[l.off] || 'siege.lobby.server');
      btn = practice;
    }
    state.status[mode] = status;
    return `<article class="sg-lb-card is-${mode}" aria-labelledby="sg-lb-${mode}">
      <div class="sg-lb-art">
        <span class="sg-lb-tag" aria-hidden="true">${esc(t(war ? 'siege.lobby.pvpTag' : 'siege.lobby.pveTag'))}</span>
        <button type="button" class="sg-lb-i" data-sg-info="${mode}" aria-haspopup="dialog" aria-label="${esc(t('siege.lobby.info'))}"><b aria-hidden="true">i</b></button>
      </div>
      <div class="sg-lb-body">
        <h3 id="sg-lb-${mode}">${svg(war ? 'flag' : 'trophy')} ${esc(t(war ? 'siege.lobby.pvp' : 'siege.lobby.pve'))}</h3>
        <p class="sg-lb-when${w.live ? ' is-live' : ''}">${svg('clock')} ${esc(when)}</p>
        ${btn}
      </div>
    </article>`;
  };
  const draw = () => {
    root.innerHTML = `<div class="fh-screen sg-lobby">
      ${sheetHead({ lead: 'back', icon: 'trophy', title: esc(t('siege.lobby.title')) })}
      ${card('siege')}${card('war')}
    </div>`;
  };
  const load = () => Promise.all(['siege', 'war'].map((m) => liveSiege(m, loadLook()).then((l) => { state[m] = l; })))
    .then(() => { if (root.isConnected) draw(); });
  root.onclick = async (e) => {
    const i = e.target.closest('[data-sg-info]');
    if (i) { haptic('select'); rulesWindow(root, i.dataset.sgInfo, { boss, status: state.status[i.dataset.sgInfo], from: i }); return; }
    const o = e.target.closest('[data-sg-open]');
    if (o) { haptic('tick'); openSiege(o.dataset.sgOpen); return; }
    const s = e.target.closest('[data-sg-start]');
    if (s && !state.busy) {
      const mode = s.dataset.sgStart;
      haptic('select'); state.busy = mode; draw();
      const res = await startSiege(mode);
      state.busy = null;
      if (res.error) { haptic('refuse'); toast(esc(t(`siege.err.${res.error}`) || t('siege.err.server')), { icon: svg('warn') }); draw(); return; }
      await load();
      if (state[mode]?.board) openSiege(mode);
    }
  };
  draw(); load();
  return root;
}

// The rules, as the lobby's i shows them: a tile each (its picture, a short name, one line). Later the picture
// on top becomes the fight's tutorial video.
// what one km of each sport hits for (S.WEIGHT), as the HUD prints it under the sport icons
const MULT = { swim: '3', bike: '⅓', run: '1' };

const RULE_TILES = {
  siege: [['moves', icon('moves')], ['terrain', `${ART}/hex-water.webp`], ['hit', icon('depth')], ['bonus', icon('relay')], ['strike', icon('strike')], ['shield', icon('shield')]],
  war: [['when', icon('fort')], ['flags', icon('flag')], ['push', icon('push')], ['defend', icon('defend')], ['fog', icon('fog')]],
};
function rulesWindow(root, mode, { boss, status = '', from = null }) {
  const war = mode === 'war';
  const box = document.createElement('div');
  box.className = 'sg-pop';
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'sg-pop-t');
  box.innerHTML = `<div class="sg-pop-card">
    <div class="sg-pop-pic is-${mode}"><span class="sg-lb-tag">${esc(t(war ? 'siege.lobby.pvpTag' : 'siege.lobby.pveTag'))}</span></div>
    <div class="sg-pop-body">
      <h3 id="sg-pop-t">${esc(t(war ? 'siege.lobby.pvp' : 'siege.lobby.pve'))}</h3>
      <p class="sg-pop-note">${esc(t(war ? 'siege.lobby.pvpNote' : 'siege.lobby.pveNote', { name: boss.name }))}</p>
      <ul class="sg-pop-tiles">${RULE_TILES[mode].map(([k, pic]) => `<li><img src="${pic}" alt="" loading="lazy"><div><b>${esc(t(`siege.tiles.${k}.t`))}</b><span>${esc(t(`siege.tiles.${k}.d`))}</span></div></li>`).join('')}</ul>
      ${status ? `<p class="sg-pop-status">${esc(status)}</p>` : ''}
    </div>
  </div>
  <button type="button" class="b2 sg-pop-x" data-sg-pop-close>${esc(t('sheet.close'))}</button>`;
  const close = () => { box.classList.add('is-out'); setTimeout(() => box.remove(), 160); from?.focus({ preventScroll: true }); };
  box.addEventListener('click', (e) => { e.stopPropagation(); if (e.target === box || e.target.closest('[data-sg-pop-close]')) { haptic('tick'); close(); } });
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  root.append(box);
  box.querySelector('[data-sg-pop-close]').focus({ preventScroll: true });
}

export function openSiege(startMode = 'siege') {
  let g = null;   // the mounted game: { dispose() }
  const root = openLayer('siege', { className: 'gear-layer sg-layer', instant: true, reuse: false, onClose: () => g?.dispose() });
  let asked = 0;
  // your club's real board when there is one (siege-live.js), else the practice board
  const open = async (mode) => {
    const n = ++asked;
    g?.dispose(); g = null;
    const live = await liveSiege(mode, loadLook());
    if (n !== asked || !root.isConnected) return;
    g = mountGame(root, mode, open, live);
  };
  open(startMode);
  return root;
}

// ---- the game ------------------------------------------------------------------------------------------

function mountGame(root, mode, switchTo, live = null) {
  const now = Date.now();
  const war = mode === 'war';
  const win = war ? S.warWindow(now) : S.siegeWindow(now);
  // real: your club's board on the server (0046); otherwise the practice board, kept on this phone
  const real = !!live?.board && (!war || !!live.foe);
  const off = real ? null : live?.off || null;
  const boss = (real && !war && BOSSES.find((b) => b.id === live.board.boss)) || bossOfWeek(now);
  const seed = real ? live.board.seed : war ? S.warSeed(win.start) : boss.id;
  const board = S.makeBoard(seed, war ? 'war' : 'siege');
  const saveKey = `${seed}:${win.start}`;
  const saved = real ? null : loadSave(mode, saveKey);
  const unused = real ? [...live.unused] : [];

  // you: your real Strava workouts since the window opened (moves, terrain), else the practice set
  const look = loadLook();
  const mine = S.countedIn(getWorkouts?.() || [], Math.min(win.start, now - 48 * H), now + H);
  const inWindow = mine.filter((w) => w.at >= win.start);
  const practice = !real && !inWindow.length;
  // the workout your next hit uses: on the real board the newest one not used yet
  const fromServer = (w) => w && { id: w.id, sport: w.sport, km: Number(w.km), wkm: Number(w.wkm), at: Date.parse(w.at) };
  let myLast = real ? fromServer(unused[0]) || { sport: 'run', km: 0, wkm: 0, at: now, none: true }
    : mine[mine.length - 1] || { sport: 'run', km: 8, wkm: 8, at: now - 2 * H, min: 42 };
  const sports = real ? new Set(live.me.sports || []) : practice ? new Set(['swim', 'bike', 'run']) : S.access(mine, now);
  const earned = real ? live.me.earned : practice ? 6 : S.movesEarned(inWindow);
  const st = {
    used: real ? live.me.used : saved?.used || 0,
    at: real ? [live.me.c, live.me.r] : saved?.at || [2, 5],
    hp: null, max: null, shieldUp: false, shieldLeft: S.RULES.shieldKm,
    selected: false, busy: false,
  };
  const movesLeft = () => Math.max(0, earned - st.used);

  // the club on the board
  const fromPiece = (p, foe) => {
    const lk = { body: p.look?.body === 'female' ? 'female' : 'male', outfit: p.look?.outfit, gear: {} };
    const last = p.last ? { sport: p.last.sport, at: Date.parse(p.last.at), km: Number(p.last.km) } : { sport: 'run', at: now - 72 * H, km: 0 };
    return { id: p.user_id, name: p.name, url: modelFor(lk, ALL_OUTFITS), body: lk.body, at: [p.c, p.r], foe, km24: Number(p.km24 || 0),
      sport: last.sport, km: last.km, ago: Math.max(0, Math.round((now - last.at) / H)), last };
  };
  const others = real ? [...live.pieces.map((p) => fromPiece(p, false)), ...(war ? live.foe.pieces.map((p) => fromPiece(p, true)) : [])]
    : DEMO[mode].map((d) => ({ ...d, last: { sport: d.sport, at: now - d.ago * H, km: d.km } }));
  const me = { id: 'me', name: t('siege.you'), mine: true, last: { sport: myLast.sport, at: myLast.at, km: myLast.km } };
  const pieces = () => [{ ...me, c: st.at[0], r: st.at[1] }, ...others.map((o) => ({ ...o, c: o.at[0], r: o.at[1] }))];
  const friends = () => pieces().filter((p) => !p.foe);
  const foes = () => pieces().filter((p) => p.foe);
  const seen = war ? S.visible(friends(), 'home') : null;

  // HP: the boss's (7 in the club), or the two forts
  const members = friends().length;
  if (real && war) {
    st.max = Number(live.foe.max); st.hp = Number(live.foe.hp);
    st.ourMax = Number(live.board.max); st.ourHp = Number(live.board.hp);
  } else if (real) {
    st.max = Number(live.board.max); st.hp = Number(live.board.hp);
    st.shieldUp = live.board.shieldUp; st.shieldLeft = Number(live.board.shieldLeft); st.shieldBroken = live.board.shieldBroken;
  } else if (war) {
    st.max = S.fortHp(6, 7); st.hp = saved?.hp ?? Math.round(st.max * 0.71);
    st.ourMax = S.fortHp(members, 6); st.ourHp = Math.round(st.ourMax * 0.83);
  } else {
    st.max = S.bossHp(members); st.hp = saved?.hp ?? Math.round(st.max * 0.62 * 10) / 10;
  }
  // the bar's colours: what each sport has done so far (the club's real damage, or the demo's share; your hits on top)
  const dealt = real ? { swim: 0, bike: 0, run: 0, ...Object.fromEntries(Object.entries(live.dealt || {}).map(([k, v]) => [k, Number(v)])) }
    : saved?.dealt || { swim: 0.38, bike: 0.36, run: 0.26 };
  const stance = S.stanceOf(boss.id, now);
  const strikes = war ? [] : real ? (live.board.strikes || []).map((k) => k.split(',').map(Number)) : S.strikesOf(board, boss.id, now);
  const strikeAt = Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), new Date(now).getUTCDate() + 1);

  // ---- the layout ----
  // a game screen, like a card battle's: no header or Close button. The back arrow sits top left, the board
  // scrolls when it must, and your turn (moves, terrain, bonuses, Move and Hit) stays pinned to the bottom.
  root.innerHTML = `<div class="fh-screen sg-screen" data-mode="${mode}" role="dialog" aria-modal="true" aria-labelledby="sg-title">
    <div class="sg-scroll">
      <div class="sg-topbar">
        <button type="button" class="sg-back" data-layer-close aria-label="${esc(t('sheet.back'))}">${svg('back')}</button>
        <h2 class="sg-title" id="sg-title">${esc(t(war ? 'siege.warTitle' : 'siege.title'))}</h2>
        ${!war ? `<button type="button" class="sg-back sg-intro-btn" data-sg-intro aria-label="${esc(t('siege.intro.replay'))}">${svg('info')}</button>` : ''}
      </div>
      <section class="sg-top">${war ? fortBars() : bossBar()}</section>
      <div class="sg-stage-wrap"><div class="sg-stage" data-sg-stage></div></div>
      <p class="sg-note">${real ? `${svg('check')} ${esc(t('siege.live', { n: unused.length }))}`
        : `${svg('info')} ${off && off !== 'demo' ? `${esc(t(`siege.off.${off}`))} ` : ''}${esc(t(practice ? 'siege.practice' : 'siege.real', { n: inWindow.length }))}`}</p>
      <details class="cho-rules sg-rules"><summary>${esc(t('siege.how'))}</summary><ul>
        ${(war ? ['war1', 'war2', 'war3', 'war4', 'war5'] : ['rule1', 'rule2', 'rule3', 'rule4', 'rule5', 'rule6']).map((k) => `<li>${esc(t(`siege.${k}`))}</li>`).join('')}
      </ul>${isTester() && !real ? `<button type="button" class="btn sg-reset" data-sg-reset>${svg('sync')} ${esc(t('siege.reset'))}</button>` : ''}</details>
    </div>
    <section class="sg-hud" aria-label="${esc(t('siege.yourTurn'))}">
      <div class="sg-row">
        <div class="sg-access" aria-label="${esc(t('siege.access'))}">${['swim', 'bike', 'run'].map((sp) => `<span class="sg-sport-col"><span class="sg-sport${sports.has(sp) ? ' is-on' : ''}" style="--c:${S.SPORT_COLOUR[sp]}" title="${esc(t(`siege.terrainOf.${sp}`))}">${svg(SPORT_ICON[sp])}</span><small class="sg-mult data-num" aria-label="${esc(t('siege.multAria', { x: MULT[sp] }))}">×${MULT[sp]}</small></span>`).join('')}</div>
        <div class="sg-bonus" data-sg-bonus aria-live="off"></div>
      </div>
      <div class="sg-actions">
        <button class="btn sg-move b2 is-cream" data-sg-select>${svg('route')} ${esc(t('siege.move'))}</button>
        <button class="btn primary sg-plate b2 sg-hit" data-sg-hit>${esc(t(war ? 'siege.hitFort' : 'siege.hit'))}</button>
      </div>
      <div class="sg-steps" data-sg-pips role="meter" aria-valuemin="0"></div>
    </section>
    <p class="sg-sr" role="status" data-sg-live></p>
  </div>`;
  const $ = (sel) => root.querySelector(sel);
  const stage = $('[data-sg-stage]');
  const srLive = $('[data-sg-live]');
  const say = (text) => { srLive.textContent = ''; requestAnimationFrame(() => { srLive.textContent = text; }); };

  function bossBar() {
    const weak = BOSS_SPORT[boss.sport];
    return `<div class="sg-boss">
      <div class="sg-hp" data-sg-hp>
        <img class="sg-hp-frame" src="${ART}/hp-frame.webp" width="900" height="159" alt="" draggable="false">
        <span class="sg-hp-face" style="--c:${weak ? S.SPORT_COLOUR[weak] : '#E9ECF2'}">${weak ? svg(SPORT_ICON[weak]) : `<img src="${icon('stance')}" alt="">`}</span>
        <span class="sg-hp-track" data-sg-track>${segs()}<i class="sg-hp-ghost" data-sg-ghost></i></span>
        <b class="sg-hp-num data-num" data-sg-hpnum>${fmtNum(Math.ceil(st.hp))}</b>
      </div>
      <div class="sg-boss-line"><b>${esc(boss.name)}</b>
        <span>${weak ? esc(t('siege.weakTo', { sport: t(`siege.sport.${weak}`) })) : esc(t('siege.noWeak'))}</span>
</div>
      <div class="sg-boss-line is-chips">
        <span class="sg-chip-s"><img src="${icon('stance')}" alt=""> ${esc(t('siege.stance', { terrain: t(`siege.terrain.${stance}`) }))}</span>
        <span class="sg-chip-s is-strike" aria-label="${esc(`${t('siege.strikes', { n: strikes.length })} ${clock(strikeAt - now)}`)}"><img src="${icon('strike')}" alt=""> ${esc(t('siege.strikesShort', { n: strikes.length }))} <b class="data-num" data-sg-clock>${clock(strikeAt - now)}</b></span></div>
    </div>`;
  }
  function fortBars() {
    return `<div class="sg-forts">
      <div class="sg-hp is-red" data-sg-hp>
        <img class="sg-hp-frame" src="${ART}/hp-frame-red.webp" width="900" height="158" alt="" draggable="false">
        <span class="sg-hp-face is-fort"><img src="${icon('fort')}" alt=""></span>
        <span class="sg-hp-track" data-sg-track><i class="sg-seg" style="--c:#D9443B;width:${(st.hp / st.max) * 100}%"></i><i class="sg-hp-ghost" data-sg-ghost></i></span>
        <b class="sg-hp-num data-num" data-sg-hpnum>${fmtNum(Math.ceil(st.hp))}</b>
      </div>
      <div class="sg-vs"><span>${esc(t('siege.theirFort'))}</span><img src="${ART}/vs-crest.webp" width="240" height="174" alt="" draggable="false"><span>${esc(t('siege.ourFort'))}</span></div>
      ${fortBar('home', t('siege.ourFort'), st.ourHp, st.ourMax)}
      <div class="sg-boss-line">
        <span class="sg-chip-s"><img src="${icon('flag')}" alt=""> ${esc(t('siege.flagsHeld', { n: S.flagsHeld(board, friends()) }))}</span>
        <span class="sg-chip-s"><img src="${icon('defend')}" alt=""> ${esc(t('siege.defence', { n: Math.round(S.defence(foes(), 'away') * 100) }))}</span></div>
    </div>`;
  }
  function fortBar(side, label, hp, max) {
    return `<div class="sg-fort is-${side}"><span class="sg-k"><img src="${icon('fort')}" alt=""> ${esc(label)}</span>
      <span class="sg-fort-track"><i style="width:${(hp / max) * 100}%"></i></span>
      <b class="data-num">${fmtNum(Math.ceil(hp))}</b></div>`;
  }
  function segs() {
    const done = 1 - st.hp / st.max;
    const tot = dealt.swim + dealt.bike + dealt.run || 1;
    return ['swim', 'bike', 'run'].map((sp) => `<i class="sg-seg" data-sp="${sp}" style="--c:${S.SPORT_COLOUR[sp]};width:${(done * dealt[sp] / tot) * 100}%"></i>`).join('');
  }

  // ---- the board's geometry ----
  let T = 80, RS = 48, PAD = 64, BW = 320, BH = 480;
  const centre = (c, r) => [c * 0.75 * T + T / 2, PAD + r * RS + (c % 2) * RS / 2];
  const layout = () => {
    const w = Math.min(stage.parentElement.clientWidth || 360, 460);
    T = w / 4; RS = T * 0.62; PAD = T * (war ? 0.5 : 0.95);
    BW = w; BH = PAD + (S.ROWS - 1) * RS + RS / 2 + T * 0.75;
    stage.style.width = `${BW}px`; stage.style.height = `${BH}px`;
    stage.style.setProperty('--tile', `${T}px`);
    for (const el of stage.querySelectorAll('[data-tile]')) {
      const [c, r] = el.dataset.tile.split(',').map(Number);
      const [x, y] = centre(c, r);
      const fy = FACE_Y[el.dataset.terrain] || 0.34;
      el.style.left = `${x - T / 2}px`; el.style.top = `${y - fy * T}px`;
      el.style.zIndex = String(Math.round(y));
    }
    for (const el of stage.querySelectorAll('[data-mark]')) placeMark(el);
    if (stage.querySelector('.sg-you')) placeYou();
    for (const el of stage.querySelectorAll('[data-hex]')) {
      const [c, r] = el.dataset.hex.split(',').map(Number);
      const [x, y] = centre(c, r);
      el.style.left = `${x}px`; el.style.top = `${y}px`;
    }
  };
  const placeMark = (el) => {
    const [c, r] = el.dataset.mark.split(',').map(Number);
    const [x, y] = centre(c, r);
    el.style.left = `${x}px`; el.style.top = `${y}px`; el.style.zIndex = String(Math.round(y) + 1);
  };

  // tiles, in drawing order
  const cells = [...board.cells.values()];
  const foeAt = (k) => foes().some((f) => S.key(...f.at) === k);
  stage.innerHTML = `${cells.map((x) => {
    const k = S.key(x.c, x.r);
    const fog = seen && !seen.has(k);
    const need = S.TERRAIN_SPORT[x.terrain];
    const label = `${t(`siege.terrain.${x.terrain}`)}${need ? ` · ${t(`siege.needs.${need}`)}` : ''}`;
    return `<span class="sg-tile${fog ? ' is-fog' : ''}" data-tile="${k}" data-terrain="${x.terrain}" aria-hidden="true"><img src="${ART}/hex-${artOf(x, foeAt(k))}.webp" width="360" height="320" alt="" draggable="false" decoding="async">${war ? `<img class="sg-cloud" src="${ART}/mark-fog.webp" width="360" height="314" alt="" draggable="false" decoding="async">` : ''}</span>
      <button type="button" class="sg-hex" data-hex="${k}" aria-label="${esc(label)}"></button>`;
  }).join('')}
    ${strikes.map(([c, r]) => `<span class="sg-mark is-strike" data-mark="${S.key(c, r)}" aria-hidden="true"><img src="${ART}/mark-strike.webp" alt=""></span>`).join('')}
    <div class="sg-fx" data-sg-fx aria-hidden="true"></div>`;
  const fx = $('[data-sg-fx]');
  // you: the arrow over your athlete
  const you = document.createElement('img');
  you.className = 'sg-you'; you.src = `${ART}/mark-you.webp`; you.alt = ''; you.draggable = false;
  fx.append(you);
  function placeYou() { const [x, y] = centre(...st.at); Object.assign(you.style, { left: `${x}px`, top: `${y - T * 0.5}px` }); }
  layout();
  // the boss's shield: a glass dome over him while it's up
  let dome = null;
  const shieldDome = () => {
    if (war) return;
    if (st.shieldUp && !dome) {
      dome = document.createElement('img');
      dome.className = 'sg-dome'; dome.src = `${ART}/fx-shield.webp`; dome.alt = ''; dome.draggable = false;
      const [x, y] = centre(...S.BOSS_HEX);
      Object.assign(dome.style, { left: `${x}px`, top: `${y + T * 0.12}px` });
      fx.prepend(dome);
      if (!reduced()) { const pop = springEasing(SPRING.pop); dome.animate([{ transform: 'translate(-50%,-100%) scale(.2)', opacity: 0 }, { transform: 'translate(-50%,-100%) scale(1)', opacity: 1 }], { duration: pop.duration, easing: pop.easing }); }
    } else if (!st.shieldUp && dome) {
      const d = dome; dome = null;
      if (reduced()) d.remove();
      else d.animate([{ opacity: 1, transform: 'translate(-50%,-100%) scale(1)' }, { opacity: 0, transform: 'translate(-50%,-100%) scale(1.25)' }], { duration: 220, easing: EASE_IN, fill: 'forwards' }).finished.then(() => d.remove());
    }
  };
  shieldDome();

  // the tiles drop in row by row, a wave from the boss down to the camp (a spring each: a small overshoot)
  if (!reduced()) {
    const pop = springEasing(SPRING.pop);
    for (const el of stage.querySelectorAll('.sg-tile')) {
      const [c, r] = el.dataset.tile.split(',').map(Number);
      el.animate([{ transform: 'translateY(-46px) scale(.86)', opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: Math.max(pop.duration, 320), easing: pop.easing, delay: 40 + r * 55 + c * 18, fill: 'backwards' });
    }
    for (const el of stage.querySelectorAll('.sg-mark')) {
      el.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.4)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }],
        { duration: 300, easing: EASE_OUT, delay: 560, fill: 'backwards' });
    }
  }

  // ---- the 3D pieces ----
  let d3 = null; let gone = false;
  const ringOf = (p) => (p.foe ? '#ff5a5f' : S.SPORT_COLOUR[p.last?.sport] || '#ffffff');
  const hidden = (p) => p.foe && seen && !seen.has(S.key(p.at[0], p.at[1]));
  import('./siege3d.js').then(({ mountSiege3d }) => mountSiege3d(stage, { tile: T })).then(async (v) => {
    if (gone || !v) { v?.dispose(); return; }
    d3 = v;
    const camp = centre(...(war ? S.FORT_HEX.home : S.CAMP_HEX));
    // the props (tools/build-siege-props.mjs): they drop onto their tiles as the board lands
    const P = (n) => `models/siege/${n}.glb`;
    const late = reduced() ? null : 640;
    if (war) {
      d3.addProp('fort-them', { url: P('fort-red'), at: centre(...S.FORT_HEX.away), width: T * 0.82, delay: late });
      d3.addProp('fort-us', { url: P('fort-navy'), at: centre(...S.FORT_HEX.home), width: T * 0.7, turn: Math.PI, delay: late && late + 90 });
      ROADBLOCKS.forEach(([c, r], i) => d3.addProp(`block${i}`, { url: P('roadblock'), at: centre(c, r), width: T * 0.62, delay: late && late + 180 }));
    } else {
      d3.addProp('tent', { url: P('camp-tent'), at: centre(...S.CAMP_HEX), width: T * 0.6, turn: Math.PI, delay: late });
    }
    // the boss on his round arena: the pedestal first, he stands on top of it
    const lift = war ? 0 : await d3.addProp('arena', { url: P('boss-arena'), at: centre(...S.BOSS_HEX), width: T * 0.86 });
    if (gone) return;
    if (!war) d3.add('boss', { at: centre(...S.BOSS_HEX), model: boss.model, clips: boss.clips, scale: 1.45, base: false, raise: lift, face: 0 });
    d3.add('me', { at: centre(...st.at), model: modelFor(look, ALL_OUTFITS), clips: clipsFor(look), gear: gearFor(look, ALL_OUTFITS), ring: ringOf(me), hair: hairOf(look), tint: { skin: skinTint(look.skin), eye: eyeColour(look.eyes) } });
    const SKINS = ['warm', 'brown', 'light', 'tan', 'fair', 'deep', 'medium', 'ebony'];
    others.forEach((o, i) => {
      const lk = { body: o.body, gear: {}, hairColour: ['black', 'brown', 'blonde', 'dark'][i % 4] };
      d3.add(o.id, {
        at: centre(...o.at), model: o.url || modelUrl(o.model), clips: BODY_CLIPS[o.body], ring: ringOf(o), hidden: hidden(o),
        gear: gearFor(lk, ALL_OUTFITS), hair: hairOf(lk), tint: { skin: skinTint(SKINS[i % SKINS.length]), eye: eyeColour('brown') },
      });
    });
    if (reduced()) return;
    // the boss lands, then the club flies in from the camp one by one
    if (!war) d3.drop('boss', { delay: 520 }).then(() => { shake(); haptic('place'); d3.play('boss', boss.warmup?.[1] || 'taunt1'); });
    const order = ['me', ...others.filter((o) => !hidden(o)).map((o) => o.id)];
    order.forEach((id, i) => d3.flyIn(id, camp, { delay: 900 + i * 110 }).then(() => { if (i === order.length - 1) haptic('select'); }));
  });

  // ---- the foot: moves and bonuses ----
  // the steps bar, like a card battle's elixir bar: a badge with the moves you have left, then one segment
  // per move earned this weekend; the ones you just spent drain out
  const drawPips = (spent = 0) => {
    const el = $('[data-sg-pips]');
    const n = Math.max(earned, 1); const left = movesLeft();
    el.setAttribute('aria-valuemax', String(earned)); el.setAttribute('aria-valuenow', String(left));
    el.setAttribute('aria-label', t('siege.movesLeft', { n: left }));
    el.innerHTML = `<span class="sg-steps-badge"><b class="data-num">${left}</b></span>
      <span class="sg-steps-bar${n > 9 ? ' is-tall' : ''}" style="--n:${n}">${Array.from({ length: n }, (_, i) => `<i class="${i < left ? 'is-on' : ''}${i >= left && i < left + spent ? ' is-lost' : ''}"></i>`).join('')}</span>
      <span class="sg-steps-of data-num">${left}/${earned}</span>`;
  };
  const context = () => {
    const ps = pieces();
    const meP = ps[0];
    const dr = S.drafts(friends());
    const rel = S.relays(friends());
    const aids = cells.filter((x) => x.terrain === 'aid');
    const held = aids.filter((a) => friends().some((p) => p.c === a.c && p.r === a.r));
    return {
      piece: meP, sport: myLast.sport, wkm: myLast.wkm, board,
      boss: war ? null : boss, stance: war ? null : stance,
      drafting: dr.some((d) => d.riders.includes('me')),
      relay: rel.some((r) => r.includes('me')),
      nearAid: held.some((a) => S.distance([a.c, a.r], st.at) <= S.RULES.aidRange && !(a.c === st.at[0] && a.r === st.at[1])),
      onAid: S.cellAt(board, ...st.at)?.terrain === 'aid',
      clubHour: S.clubHour(others.map((o) => o.last.at), myLast.at),
      flags: war ? S.flagsHeld(board, friends()) : 0,
      shieldUp: st.shieldUp,
      bonked: real ? !!live.me.bonked : false,
    };
  };
  const drawBonus = (fresh = false) => {
    const h = S.hit(context());
    const el = $('[data-sg-bonus]');
    const capPct = Math.round(h.bonusPct * 100);
    el.innerHTML = `<div class="sg-chips">${h.bonuses.length ? h.bonuses.map((b) => `<span class="sg-chip" data-b="${b.id}"><img src="${icon(BONUS_ICON[b.id])}" alt=""><b>${esc(t(`siege.bonus.${b.id}`))}</b><em class="data-num">+${Math.round(b.pct * 100)}%</em></span>`).join('') : ''}</div>
      <div class="sg-cap" role="meter" aria-valuemin="0" aria-valuemax="60" aria-valuenow="${capPct}" aria-label="${esc(t('siege.capAria', { n: capPct }))}">
        <i style="width:${(h.bonusPct / S.CAP) * 100}%"></i><span class="data-num">+${capPct}%${h.capped ? ` · ${esc(t('siege.capped'))}` : ''}</span></div>
      <p class="sg-hitline">${svg(SPORT_ICON[myLast.sport])} ${esc(t('siege.yourHit', { km: fmtNum(Math.round(myLast.km * 10) / 10), sport: t(`siege.sport.${myLast.sport}`), dmg: fmtNum(h.dmg) }))}${context().onAid ? ` · ${esc(t('siege.onAid'))}` : ''}</p>`;
    if (fresh && !reduced()) {
      const pop = springEasing(SPRING.pop);
      el.querySelectorAll('.sg-chip').forEach((c, i) => c.animate([{ transform: 'scale(.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: pop.duration, easing: pop.easing, delay: i * 40, fill: 'backwards' }));
    }
    return h;
  };
  drawPips(); drawBonus();

  // ---- moving ----
  const blocked = () => new Set([
    ...pieces().filter((p) => !p.mine).map((p) => S.key(p.c, p.r)),
    ...(war ? ROADBLOCKS.map(([c, r]) => S.key(c, r)) : []),
  ]);
  let reach = new Map();
  const clearMarks = (animate = true) => {
    for (const el of stage.querySelectorAll('.sg-mark.is-move')) {
      if (animate && !reduced()) el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(.7)' }], { duration: 120, easing: EASE_IN, fill: 'forwards' }).finished.then(() => el.remove());
      else el.remove();
    }
    stage.querySelectorAll('.sg-tile.is-reach').forEach((el) => el.classList.remove('is-reach'));
  };
  const select = (on) => {
    st.selected = on;
    $('[data-sg-select]').setAttribute('aria-pressed', String(on));
    clearMarks();
    if (!on) return;
    if (!movesLeft()) { toast(esc(t('siege.noMoves')), { icon: svg('clock') }); st.selected = false; return; }
    d3?.pulse('me');
    haptic('select');
    reach = S.reachable(board, st.at, movesLeft(), sports, blocked());
    // war: a foe you could push stands on a hex next to you
    if (war) for (const f of foes()) if (S.distance(st.at, f.at) === 1 && !hidden(f)) reach.set(S.key(...f.at), { c: f.at[0], r: f.at[1], cost: 1, path: [f.at], push: f });
    const pop = springEasing(SPRING.pop);
    for (const v of reach.values()) {
      const k = S.key(v.c, v.r);
      const m = document.createElement('span');
      m.className = `sg-mark is-move${v.push ? ' is-push' : ''}`; m.dataset.mark = k; m.setAttribute('aria-hidden', 'true');
      m.innerHTML = `<img src="${ART}/mark-move.webp" alt="">${v.push ? `<img class="sg-push" src="${icon('push')}" alt="">` : `<b class="data-num">${v.cost}</b>`}`;
      stage.insertBefore(m, fx);
      placeMark(m);
      stage.querySelector(`[data-tile="${k}"]`)?.classList.add('is-reach');
      if (!reduced()) m.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.3)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: pop.duration, easing: pop.easing, delay: (v.cost - 1) * 45, fill: 'backwards' });
    }
    say(t('siege.reachSay', { n: reach.size }));
  };
  const moveTo = async (k) => {
    const v = reach.get(k);
    if (!v || st.busy) return;
    st.busy = true;
    clearMarks();
    st.selected = false;
    if (real) {
      const res = await siegeCall('siege_move', { p_mode: mode, p_c: v.c, p_r: v.r, p_push: v.push ? v.push.id : null });
      if (res.error) {
        d3?.flinch('me', 0.12); haptic('refuse');
        toast(esc(t(`siege.err.${res.error}`, { name: v.push?.name || '' }) || t('siege.err.server')), { icon: svg('warn') });
        st.busy = false; return;
      }
      if (v.push && res.data.pushed) {
        const o = others.find((x) => x.id === v.push.id); o.at = [res.data.pushed.c, res.data.pushed.r];
        d3?.hop(o.id, [centre(...o.at)], { lift: 0.25, ms: 260, squash: 0.2 });
      }
      st.used = res.data.used - v.cost;   // the pips drop below as usual
    } else if (v.push) {
      // only if your last 24 hours weighed more
      const mine24 = S.countedIn(getWorkouts?.() || [], now - 24 * H, now + H).reduce((s, w) => s + w.wkm, 0) || (practice ? 20 : 0);
      const f = v.push;
      if (!S.canPush(mine24, f.km24 || 0)) {
        d3?.flinch('me', 0.12); haptic('refuse');
        toast(esc(t('siege.cantPush', { name: f.name })), { icon: svg('warn') });
        st.busy = false; return;
      }
      const back = [f.at[0], Math.max(0, f.at[1] - 1)];
      const free = !pieces().some((p) => p.c === back[0] && p.r === back[1]) && S.cellAt(board, ...back)?.terrain !== 'fort';
      if (free) {
        const o = others.find((x) => x.id === f.id); o.at = back;
        d3?.hop(f.id, [centre(...back)], { lift: 0.25, ms: 260, squash: 0.2 });
      }
    }
    st.used += v.cost;
    st.at = [v.c, v.r];
    drawPips(v.cost);
    haptic('tick');
    you.classList.add('is-away');
    await (d3 ? d3.hop('me', v.path.map((p) => centre(...p))) : Promise.resolve());
    placeYou(); you.classList.remove('is-away');
    haptic('place');
    if (!real) store(mode, { key: saveKey, used: st.used, at: st.at, hp: st.hp, dealt });
    drawBonus(true);
    if (war) refog();
    const strike = strikes.some(([c, r]) => c === st.at[0] && r === st.at[1]);
    say(t('siege.movedSay', { terrain: t(`siege.terrain.${S.cellAt(board, ...st.at).terrain}`), n: movesLeft() }) + (strike ? ` ${t('siege.onStrike')}` : ''));
    if (strike) toast(esc(t('siege.onStrike')), { icon: `<img src="${icon('strike')}" alt="" width="20" height="20">` });
    st.busy = false;
  };
  const refog = () => {
    const vis = S.visible(friends(), 'home');
    for (const x of cells.filter((c) => c.terrain === 'flag')) {
      const img = stage.querySelector(`[data-tile="${S.key(x.c, x.r)}"] > img`);
      const src = `${ART}/hex-${artOf(x, foeAt(S.key(x.c, x.r)))}.webp`;
      if (img && !img.src.endsWith(src)) img.src = src;
    }
    for (const el of stage.querySelectorAll('.sg-tile')) {
      const was = el.classList.contains('is-fog');
      const now2 = !vis.has(el.dataset.tile);
      if (was && !now2 && !reduced()) el.animate([{ filter: 'brightness(.4) saturate(.3)' }, { filter: 'none' }], { duration: 420, easing: EASE_OUT });
      el.classList.toggle('is-fog', now2);
    }
    for (const f of foes()) {
      const show = vis.has(S.key(...f.at));
      d3?.show(f.id, show);
    }
  };

  // ---- the hit ----
  const hitNow = async () => {
    if (st.busy) return;
    if (st.hp <= 0) { banner('victory', t(WIN[mode]), t('siege.mvpYou')); return; }
    st.busy = true;
    select(false);
    if (real && myLast.none) { st.busy = false; toast(esc(t('siege.err.no_workout')), { icon: svg('info') }); return; }
    const h = S.hit(context());
    let dmg = h.dmg;
    if (war) dmg = Math.round(dmg * (1 - S.defence(foes(), 'away')) * 10) / 10;
    const onRing = !war && S.isArenaRing(board, ...st.at);
    const weak = !war && BOSS_SPORT[boss.sport] === myLast.sport;
    let after;
    if (real) {
      const res = await siegeCall('siege_hit', { p_mode: mode, p_workout: myLast.id, p_bonus: h.bonusPct });
      if (res.error) {
        st.busy = false; haptic('refuse');
        toast(esc(t(`siege.err.${res.error}`, { name: '' }) || t('siege.err.server')), { icon: svg('warn') });
        return;
      }
      const r = res.data;
      after = { hp: Number(r.hp), taken: Number(r.taken), shieldUp: r.shieldUp, shieldLeft: Number(r.shieldLeft ?? st.shieldLeft), shieldBroken: r.shieldBroken };
      unused.shift();
      if (r.reward) import('./gear-state.js').then((m) => m.refreshGear?.()).catch(() => {});
    } else {
      after = war ? { hp: Math.max(0, Math.round((st.hp - dmg) * 10) / 10), taken: Math.min(st.hp, dmg) }
        : S.applyHit({ hp: st.hp, max: st.max, shieldUp: st.shieldUp, shieldLeft: st.shieldLeft, shieldBroken: st.shieldBroken }, { ...h, dmg }, { onRing, weak });
    }
    const target = war ? (([x, y]) => [x, y - T * (d3 ? 0.45 : 0)])(centre(...S.FORT_HEX.away)) : (d3?.chest('boss') || centre(...S.BOSS_HEX));
    const from = d3?.chest('me') || centre(...st.at);
    const colour = S.SPORT_COLOUR[myLast.sport];
    haptic('select');
    if (!reduced()) {
      d3?.play('me', 'taunt1');
      await chipsToOrb(h, from);
      await orb(from, target, colour, h.bonuses.length);
      burst(target, colour);
      shake();
      if (!war) d3?.flinch('boss', 0.18);
      haptic('place');
      number(target, after.taken, h.capped);
    }
    st.hp = after.hp; st.shieldUp = !!after.shieldUp; st.shieldLeft = after.shieldLeft ?? st.shieldLeft; st.shieldBroken = after.shieldBroken;
    dealt[myLast.sport] += real ? after.taken : (after.taken / st.max) * 3;
    fillBar();
    if (!real) store(mode, { key: saveKey, used: st.used, at: st.at, hp: st.hp, dealt });
    const floorHeld = !war && !onRing && after.taken < dmg && st.hp <= st.max * S.RULES.finishShare;
    say(t('siege.hitSay', { dmg: fmtNum(after.taken), hp: fmtNum(Math.ceil(st.hp)), max: fmtNum(st.max) }));
    if (floorHeld) toast(esc(t('siege.ringOnly')), { icon: `<img src="${icon('mvp')}" alt="" width="20" height="20">` });
    else if (st.shieldUp) toast(esc(t('siege.shieldUp')), { icon: `<img src="${icon('shield')}" alt="" width="20" height="20">` });
    shieldDome();
    // the next hit uses your next unused workout (or none till you train again)
    if (real) { myLast = fromServer(unused[0]) || { ...myLast, none: true }; drawBonus(); }
    if (st.hp <= 0) {
      if (!war) d3?.play('me', 'victory', { hold: true });
      banner('victory', t(WIN[mode]), t('siege.mvpYou'));
    }
    st.busy = false;
  };

  // the bonuses pop over your athlete one by one, then fly into the ball's starting point and are gone
  const chipsToOrb = (h, at) => new Promise((done) => {
    if (!h.bonuses.length) { done(); return; }
    const pop = springEasing(SPRING.pop);
    const els = h.bonuses.map((b, i) => {
      const el = document.createElement('span');
      el.className = 'sg-fly-chip';
      el.innerHTML = `<img src="${icon(BONUS_ICON[b.id])}" alt=""><b class="data-num">+${Math.round(b.pct * 100)}%</b>`;
      const x = at[0] + (i - (h.bonuses.length - 1) / 2) * T * 0.62; const y = at[1] - T * 0.75 - (i % 2) * T * 0.18;
      Object.assign(el.style, { left: `${x}px`, top: `${y}px` });
      fx.append(el);
      el.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }],
        { duration: pop.duration, easing: pop.easing, delay: i * 70, fill: 'backwards' });
      return { el, x, y };
    });
    const hold = 260 + h.bonuses.length * 70;
    setTimeout(() => {
      const all = els.map(({ el, x, y }, i) => el.animate([
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${at[0] - x}px), calc(-50% + ${at[1] - y}px)) scale(.25)`, opacity: 0.2 },
      ], { duration: 220, easing: EASE_IN, delay: i * 30, fill: 'forwards' }).finished.then(() => el.remove()));
      Promise.all(all).then(() => done());
    }, hold);
  });

  // a ball of the sport's colour arcs from you to the boss (bigger for each bonus it took in), leaving sparks
  const orb = (a, b, colour, power) => new Promise((done) => {
    const el = document.createElement('span');
    el.className = 'sg-orb'; el.style.setProperty('--c', colour);
    el.style.setProperty('--s', String(1 + Math.min(4, power) * 0.12));
    fx.append(el);
    const apex = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - T * 1.6];
    const dur = 560; const t0 = performance.now();
    let lastSpark = 0;
    const frame = (now2) => {
      const k = Math.min(1, (now2 - t0) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const x = (1 - e) ** 2 * a[0] + 2 * (1 - e) * e * apex[0] + e * e * b[0];
      const y = (1 - e) ** 2 * a[1] + 2 * (1 - e) * e * apex[1] + e * e * b[1];
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%,-50%)`;
      if (now2 - lastSpark > 28) { lastSpark = now2; spark(x, y, colour); }
      if (k < 1) requestAnimationFrame(frame); else { el.remove(); done(); }
    };
    el.animate([{ scale: '.3' }, { scale: '1' }], { duration: 160, easing: EASE_OUT });
    requestAnimationFrame(frame);
  });
  const spark = (x, y, colour) => {
    const s = document.createElement('i');
    s.className = 'sg-spark'; s.style.setProperty('--c', colour);
    Object.assign(s.style, { left: `${x}px`, top: `${y}px` });
    fx.append(s);
    s.animate([{ opacity: 0.9, transform: 'translate(-50%,-50%) scale(1)' }, { opacity: 0, transform: `translate(calc(-50% + ${(Math.random() - 0.5) * 14}px), calc(-50% + ${6 + Math.random() * 10}px)) scale(.2)` }],
      { duration: 340, easing: EASE_OUT, fill: 'forwards' }).finished.then(() => s.remove());
  };
  const burst = ([x, y], colour) => {
    const ring = document.createElement('i');
    ring.className = 'sg-ring'; ring.style.setProperty('--c', colour);
    Object.assign(ring.style, { left: `${x}px`, top: `${y}px` });
    fx.append(ring);
    ring.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.6)', opacity: 0 }], { duration: 420, easing: EASE_OUT, fill: 'forwards' }).finished.then(() => ring.remove());
    for (let i = 0; i < 14; i++) {
      const p = document.createElement('i');
      p.className = 'sg-bit'; p.style.setProperty('--c', i % 3 ? colour : '#ffffff');
      Object.assign(p.style, { left: `${x}px`, top: `${y}px` });
      fx.append(p);
      const ang = (i / 14) * Math.PI * 2 + Math.random() * 0.4; const dist = T * (0.45 + Math.random() * 0.5);
      const dx = Math.cos(ang) * dist; const dy = Math.sin(ang) * dist * 0.7;
      p.animate([
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.9)`, opacity: 1, offset: 0.55 },
        { transform: `translate(calc(-50% + ${dx * 1.1}px), calc(-50% + ${dy + T * 0.35}px)) scale(.3)`, opacity: 0 },
      ], { duration: 560 + Math.random() * 160, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' }).finished.then(() => p.remove());
    }
  };
  const number = ([x, y], dmg, capped) => {
    const n = document.createElement('b');
    n.className = `sg-num data-num${capped ? ' is-capped' : ''}`;
    n.textContent = `-${fmtNum(dmg)}`;
    Object.assign(n.style, { left: `${x}px`, top: `${y - T * 0.3}px` });
    fx.append(n);
    const pop = springEasing(SPRING.press);
    n.animate([{ transform: 'translate(-50%,-50%) scale(.3)' }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: pop.duration, easing: pop.easing });
    n.animate([{ opacity: 1, translate: '0 0' }, { opacity: 1, translate: '0 -10px', offset: 0.6 }, { opacity: 0, translate: '0 -34px' }], { duration: 1200, easing: EASE_OUT, fill: 'forwards' })
      .finished.then(() => n.remove());
  };
  // the ribbon when it falls (victory | defeat, icons/siege), the MVP one under it: they drop in over the board, then go
  const banner = (kind, title, mvp) => {
    fx.querySelectorAll('.sg-banner').forEach((b) => b.remove());
    const make = (k, text, y) => {
      const b = document.createElement('div');
      b.className = `sg-banner is-${k}`; b.style.top = `${y}px`;
      b.innerHTML = `<img src="${ART}/banner-${k}.webp" alt="" draggable="false"><b>${esc(text)}</b>`;
      fx.append(b);
      return b;
    };
    const top = make(kind, title, BH * 0.34);
    const low = mvp ? make('mvp', mvp, BH * 0.34 + T * 1.05) : null;
    say(mvp ? `${title}. ${mvp}` : title);
    haptic(kind === 'victory' ? 'record' : 'refuse');
    if (reduced()) { setTimeout(() => { top.remove(); low?.remove(); }, 2600); return; }
    const pop = springEasing(SPRING.pop);
    [top, low].filter(Boolean).forEach((b, i) => {
      b.animate([{ transform: 'translate(-50%,-50%) translateY(-60px) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }],
        { duration: Math.max(pop.duration, 380), easing: pop.easing, delay: i * 220, fill: 'backwards' });
      b.animate([{ opacity: 1 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(.94)' }], { duration: 220, easing: EASE_IN, delay: 2600 + i * 80, fill: 'forwards' })
        .finished.then(() => b.remove());
    });
  };
  const shake = () => {
    if (reduced()) return;
    stage.animate([{ translate: '0 0' }, { translate: '-3px 2px' }, { translate: '3px -1px' }, { translate: '-2px 1px' }, { translate: '0 0' }], { duration: 200, easing: 'linear' });
  };
  // the bar: a white lead jumps to the new mark, the colour catches up behind it (and the number rolls)
  const fillBar = () => {
    const track = $('[data-sg-track]');
    const num = $('[data-sg-hpnum]');
    const ghost = $('[data-sg-ghost]');
    const done = 1 - st.hp / st.max;
    if (war) {
      const fill = track.querySelector('.sg-seg');
      ghost.style.left = `${(st.hp / st.max) * 100}%`; ghost.style.width = `${parseFloat(fill.style.width) - (st.hp / st.max) * 100}%`;
      fill.style.width = `${(st.hp / st.max) * 100}%`;
    } else {
      const was = [...track.querySelectorAll('.sg-seg')].reduce((s, el) => s + parseFloat(el.style.width || '0'), 0);
      ghost.style.left = `${was}%`; ghost.style.width = `${Math.max(0, done * 100 - was)}%`;
      const tot = dealt.swim + dealt.bike + dealt.run;
      for (const el of track.querySelectorAll('.sg-seg')) el.style.width = `${(done * dealt[el.dataset.sp] / tot) * 100}%`;
    }
    if (!reduced()) ghost.animate([{ opacity: 1 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], { duration: 700, easing: EASE_OUT, fill: 'forwards' });
    // the number rolls down
    const from = Number(num.dataset.v || num.textContent.replace(/\D/g, '')) || 0; const to = Math.ceil(st.hp);
    num.dataset.v = String(to);
    if (reduced()) { num.textContent = fmtNum(to); return; }
    const t0 = performance.now();
    const roll = (n2) => { const k = Math.min(1, (n2 - t0) / 600); const e = 1 - (1 - k) ** 3; num.textContent = fmtNum(Math.round(from + (to - from) * e)); if (k < 1) requestAnimationFrame(roll); };
    requestAnimationFrame(roll);
    num.animate([{ scale: '1' }, { scale: '1.25' }, { scale: '1' }], { duration: 260, easing: EASE_OUT });
  };

  // ---- the boss introduces himself, the first time you meet him ----
  // His talk sits where your turn is, over the foot; he plays a pose for each line (bosses.js `poses`).
  const introSeen = () => { try { return JSON.parse(localStorage.getItem(INTRO) || '[]').includes(boss.id); } catch { return true; } };
  const introDone = () => {
    try { const a = JSON.parse(localStorage.getItem(INTRO) || '[]'); if (!a.includes(boss.id)) localStorage.setItem(INTRO, JSON.stringify([...a, boss.id])); } catch { /* private mode */ }
  };
  const intro = () => {
    const scr = $('.sg-screen');
    if (war || !scr || scr.querySelector('.sg-intro')) return;
    select(false);
    const word = t(`siege.intro.sport.${boss.sport}`);
    const lines = [1, 2, 3, 4, 5].map((k) => t(`siege.intro.l${k}`, { name: boss.name, Sport: word.charAt(0).toUpperCase() + word.slice(1) }));
    let i = 0;
    const el = document.createElement('section');
    el.className = 'sg-intro'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', boss.name);
    // he stands big over the board on his own canvas (boss-stage.js), his talk in the card below
    el.innerHTML = '<div class="sg-intro-stage" data-sg-intro-stage></div><div class="sg-intro-foot"></div>';
    scr.append(el);
    const foot = el.querySelector('.sg-intro-foot');
    let big = null; let bigGone = false;
    const pose = () => big?.play(boss.poses?.[i] || 'idle');
    import('./boss-stage.js').then(({ mountBossStage }) => mountBossStage(el.querySelector('[data-sg-intro-stage]'), { model: boss.model, clips: boss.clips })).then((b) => {
      if (bigGone) { b?.dispose(); return; }
      big = b; introStage = b;
      b?.ready.then(() => { if (!bigGone) pose(); });
    });
    const show = () => {
      const last = i === lines.length - 1;
      foot.innerHTML = `<div class="sg-intro-panel">
        <div class="sg-intro-who"><b>${esc(boss.name)}</b><span class="sg-intro-dots" aria-hidden="true">${lines.map((_, k) => `<i class="${k <= i ? 'is-on' : ''}"></i>`).join('')}</span></div>
        <p class="coach-line" data-type>${esc(lines[i])}</p>
        <div class="sg-intro-btns">${last ? '<span></span>' : `<button type="button" class="btn sg-intro-skip b2 is-cream" data-sg-intro-skip>${esc(t('siege.intro.skip'))}</button>`}
          <button type="button" class="btn primary sg-plate b2" data-sg-intro-next>${esc(t(last ? 'siege.intro.go' : 'siege.intro.next'))}</button></div></div>`;
      typeLines(foot);
      pose();
      d3?.play('boss', boss.poses?.[i] || 'idle');
      el.querySelector('[data-sg-intro-next]').focus({ preventScroll: true });
    };
    const close = () => {
      introDone(); haptic('select');
      const end = () => { bigGone = true; big?.dispose(); big = null; introStage = null; el.remove(); };
      if (reduced()) { end(); return; }
      el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(24px)' }], { duration: 180, easing: EASE_IN, fill: 'forwards' });
      setTimeout(end, 190);   // by the clock: an animation in a hidden tab never finishes
    };
    el.onclick = (e) => {
      e.stopPropagation();
      if (e.target.closest('[data-sg-intro-skip]')) { close(); return; }
      if (e.target.closest('[data-sg-intro-next]')) { if (i >= lines.length - 1) close(); else { i += 1; haptic('tick'); show(); } }
    };
    show();
    if (!reduced()) {
      const pop = springEasing(SPRING.pop);
      foot.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: Math.max(pop.duration, 360), easing: pop.easing });
      el.querySelector('[data-sg-intro-stage]').animate([{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EASE_OUT });
    }
  };
  let introStage = null;   // the big boss while he talks
  // after the boss has landed and the club has flown in
  const introTimer = !war && !introSeen() ? setTimeout(() => { if (!gone) intro(); }, reduced() ? 300 : 2200) : 0;

  // ---- taps ----
  const sgClick = (e) => {
    if (e.target.closest('[data-sg-intro]')) { haptic('select'); intro(); return; }
    if (e.target.closest('[data-sg-select]')) { select(!st.selected); return; }
    if (e.target.closest('[data-sg-hit]')) { hitNow(); return; }
    // testers: the practice board back to the start (full moves, the boss's HP as it was)
    if (e.target.closest('[data-sg-reset]')) { haptic('select'); store(mode, null); switchTo(mode); return; }
    const hex = e.target.closest('[data-hex]');
    if (!hex) return;
    const k = hex.dataset.hex;
    if (k === S.key(...st.at)) { select(!st.selected); return; }
    if (st.selected && reach.has(k)) { moveTo(k); return; }
    const who = pieces().find((p) => S.key(p.c, p.r) === k && !p.mine && !hidden(p));
    if (who) { haptic('select'); d3?.pulse(who.id); toast(esc(t(who.foe ? 'siege.foeInfo' : 'siege.mateInfo', { name: who.name, sport: t(`siege.sport.${who.last.sport}`), km: fmtNum(who.last.km), h: who.ago })), { icon: svg(SPORT_ICON[who.last.sport]), duration: 2400 }); return; }
    if (st.selected) { select(false); return; }
    const cell = S.cellAt(board, ...k.split(',').map(Number));
    const need = S.TERRAIN_SPORT[cell.terrain];
    toast(esc(`${t(`siege.terrain.${cell.terrain}`)}${need ? ` · ${t(`siege.needs.${need}`)}` : ''}`), { duration: 1800 });
  };
  root.onclick = sgClick;
  const ro = new ResizeObserver(() => { layout(); d3?.relayout(T); });
  ro.observe(stage.parentElement);
  const timer = setInterval(() => { const c = $('[data-sg-clock]'); if (c) c.textContent = clock(strikeAt - Date.now()); }, 30e3);

  return {
    dispose() {
      gone = true; ro.disconnect(); clearInterval(timer); clearTimeout(introTimer);
      introStage?.dispose(); introStage = null;
      d3?.dispose(); d3 = null;
    },
  };
}

function clock(ms) {
  const m = Math.max(1, Math.ceil(ms / 60e3));
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
}
