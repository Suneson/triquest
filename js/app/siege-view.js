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

import { battleMusic } from './village-music.js';
import { openLayer, closeLayer } from './nav.js';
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
import { currentUser } from './auth.js';
import * as C from '../core/siege-cards.js';
import { mountCardDemo, mountPlayDemo, hasDemo } from './card-demo.js';
import { gate, markSiegePlayed } from './guide-view.js';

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
const HOWTO = 'moske-siege-howto';   // the fights whose how-to-play has been shown ('siege', 'war'), and 'played' after a first move and hit
const SEEN = 'moske-siege-seen';     // the last event you've seen on each board (the replay starts after it)
const howTo = (k) => { try { return JSON.parse(localStorage.getItem(HOWTO) || '[]').includes(k); } catch { return true; } };
const howToSeen = (k) => { try { if (!howTo(k)) localStorage.setItem(HOWTO, JSON.stringify([...JSON.parse(localStorage.getItem(HOWTO) || '[]'), k])); } catch { /* private mode */ } };
const CART = 'icons/siege/cards';    // the cards, drops and square buttons (tools/cut-siege-cards.py)
const today = () => new Date().toISOString().slice(0, 10);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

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
  mountLobby(root);
  return root;
}

/** The lobby's cards inside `root`: both in the fortress's layer, or one of them as a page of the Battle tab. */
export function mountLobby(root, { modes = ['siege', 'war'], page = false } = {}) {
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
    root.innerHTML = `<div class="${page ? 'sg-lobby is-page' : 'fh-screen sg-lobby'}">
      ${page ? '' : sheetHead({ lead: 'back', icon: 'trophy', title: esc(t('siege.lobby.title')) })}
      ${modes.map(card).join('')}
    </div>`;
  };
  const load = () => Promise.all(modes.map((m) => liveSiege(m, loadLook()).then((l) => { state[m] = l; })))
    .then(() => { if (root.isConnected) draw(); });
  root.onclick = async (e) => {
    const i = e.target.closest('[data-sg-info]');
    if (i) {
      haptic('select');
      // on a page the rules get a layer of their own, over the dock
      const over = page ? openLayer('siege-rules', { className: 'sg-rules-layer', instant: true, reuse: false }) : root;
      rulesWindow(over, i.dataset.sgInfo, { boss, status: state.status[i.dataset.sgInfo], from: i, onClose: page ? () => setTimeout(() => closeLayer(over), 150) : null });
      return;
    }
    const o = e.target.closest('[data-sg-open]');
    if (o) { if (!gate(o.dataset.sgOpen)) return; haptic('tick'); openSiege(o.dataset.sgOpen); return; }
    const s = e.target.closest('[data-sg-start]');
    if (s && !state.busy) {
      const mode = s.dataset.sgStart;
      if (!gate(mode)) return;
      haptic('select'); state.busy = mode; draw();
      const res = await startSiege(mode);
      state.busy = null;
      if (res.error) { haptic('refuse'); toast(esc(t(`siege.err.${res.error}`) || t('siege.err.server')), { icon: svg('warn') }); draw(); return; }
      await load();
      if (state[mode]?.board) openSiege(mode);
    }
  };
  draw(); load();
}

// what one km of each sport hits for (S.WEIGHT), as the HUD prints it under the sport icons
const MULT = { swim: '3', bike: '⅓', run: '1' };

const hitRows = () => `<dl class="sg-hit-rows">${Object.entries(MULT).map(([sp, m]) => `<div><dt>${svg(`g-${sp}`)}${esc(t(`siege.hitSport.${sp}`))}</dt><dd>×${m}</dd></div>`).join('')}</dl>`;

const RULE_TILES = {
  siege: [['moves', icon('moves')], ['terrain', `${ART}/hex-water.webp`], ['hit', icon('depth')], ['bonus', icon('relay')], ['strike', icon('strike')], ['shield', icon('shield')]],
  war: [['when', icon('fort')], ['flags', icon('flag')], ['push', icon('push')], ['defend', icon('defend')], ['fog', icon('fog')]],
};
// How to play, from the i in the lobby and on the board, and by itself the first time: the fight in four steps,
// acted out (card-demo.js mountPlayDemo). The finer points wait in a fold under it, a tile each.
const STEPS = {
  siege: [`${CART}/drop.webp`, `${CART}/btn-move.webp`, icon('depth'), `${CART}/btn-hit.webp`],
  war: [`${CART}/drop.webp`, icon('fog'), icon('flag'), `${CART}/btn-hit.webp`],
};
const RULE_LINES = { siege: ['rule1', 'rule2', 'rule3', 'rule4', 'rule5', 'rule6'], war: ['war1', 'war2', 'war3', 'war4', 'war5'] };
function rulesWindow(root, mode, { boss, status = '', from = null, first = false, onClose = null, talk = null }) {
  if (root.querySelector('.sg-pop.is-rules')) return;
  const war = mode === 'war'; const still = reduced();
  let demo = null;
  const { box, close } = popUp(root, `
      <h3>${esc(t(war ? 'siege.lobby.pvp' : 'siege.lobby.pve'))}</h3>
      <p class="sg-pop-note">${esc(t(war ? 'siege.lobby.pvpNote' : 'siege.lobby.pveNote', { name: boss.name }))}</p>
      ${still ? '' : '<div class="cd-host is-play" data-sg-demo aria-hidden="true"></div>'}
      <ol class="sg-steps${still ? ' is-still' : ''}">${STEPS[mode].map((pic, i) => `<li><i class="data-num" aria-hidden="true">${i + 1}</i><img src="${pic}" alt=""><b>${esc(t(`siege.play.${mode}Steps.${i}`))}</b><span class="${still ? '' : 'sg-sr'}">${esc(t(`siege.play.${mode}.${i}`))}</span></li>`).join('')}</ol>
      ${status ? `<p class="sg-pop-status">${esc(status)}</p>` : ''}
      <details class="sg-more"><summary>${esc(t('siege.play.more'))}</summary>
        <ul class="sg-pop-tiles">${RULE_TILES[mode].map(([k, pic]) => `<li><img src="${pic}" alt="" loading="lazy"><div><b>${esc(t(`siege.tiles.${k}.t`))}</b><span>${esc(t(`siege.tiles.${k}.d`))}</span>${k === 'hit' ? hitRows() : ''}</div></li>`).join('')}</ul>
        <ul class="sg-more-all">${RULE_LINES[mode].map((k) => `<li>${esc(t(`siege.${k}`))}</li>`).join('')}</ul>
      </details>
      ${talk ? `<button type="button" class="sg-talk" data-sg-talk>${esc(t('siege.intro.replay'))}</button>` : ''}`, {
    from, cls: 'is-rules', label: t(war ? 'siege.lobby.pvp' : 'siege.lobby.pve'), closeText: first ? t('siege.play.go') : '',
    onClick: (e, shut) => { if (e.target.closest('[data-sg-talk]')) { haptic('select'); shut(); talk(); } },
    onClose: () => { demo?.dispose(); demo = null; howToSeen(mode); onClose?.(); },
  });
  box.querySelector('[data-sg-pop-close]').focus({ preventScroll: true });
  const steps = box.querySelectorAll('.sg-steps li');
  const host = box.querySelector('[data-sg-demo]');
  if (host) requestAnimationFrame(() => { if (box.isConnected && !box.classList.contains('is-out')) demo = mountPlayDemo(host, mode, { boss, onStep: (i) => steps.forEach((s, k) => s.classList.toggle('is-on', k === i)) }); });
  return close;
}

// A window over the board (the shop, a wager's stake): the rules window's look, a Close under it.
function popUp(root, inner, { from = null, onClick = null, head = '', cls = '', onClose = null, label = '', closeText = '' } = {}) {
  const box = document.createElement('div');
  box.className = `sg-pop${cls ? ` ${cls}` : ''}`;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); if (label) box.setAttribute('aria-label', label);
  box.innerHTML = `${head}<div class="sg-pop-card"><div class="sg-pop-body">${inner}</div></div>
    <button type="button" class="b2 sg-pop-x" data-sg-pop-close>${esc(closeText || t('sheet.close'))}</button>`;
  const close = () => { onClose?.(); box.classList.add('is-out'); setTimeout(() => box.remove(), 160); from?.focus({ preventScroll: true }); };
  box.addEventListener('click', (e) => {
    e.stopPropagation();
    if (e.target === box || e.target.closest('[data-sg-pop-close]')) { haptic('tick'); close(); return; }
    onClick?.(e, close);
  });
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  root.append(box);
  (box.querySelector('.sg-pop-body button:not([disabled])') || box.querySelector('[data-sg-pop-close]')).focus({ preventScroll: true });
  return { box, close };
}

export function openSiege(startMode = 'siege') {
  let g = null;   // the mounted game: { dispose() }
  const root = openLayer('siege', { className: 'gear-layer sg-layer', instant: true, reuse: false, onClose: () => { battleMusic(null); g?.dispose(); } });
  let asked = 0;
  // your club's real board when there is one (siege-live.js), else the practice board
  const open = async (mode) => {
    const n = ++asked;
    g?.dispose(); g = null;
    battleMusic(mode === 'war' ? 'war' : 'siege');
    const live = await liveSiege(mode, loadLook());
    if (n !== asked || !root.isConnected) return;
    g = mountGame(root, mode, open, live);
    if (mode === 'siege') markSiegePlayed();   // a Siege board seen: Club Wars opens (guide-view.js)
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
  // drops, the board's one currency (siege-cards.js): one per 20 minutes of a workout, 6 at most a workout
  const earned = real ? Number(live.me.earned) : practice ? 12 : C.dropsEarned(inWindow);
  const st = {
    used: real ? Number(live.me.used) : saved?.used || 0,
    gift: real ? Number(live.me.gift || 0) : saved?.gift || 0,
    at: real ? [live.me.c, live.me.r] : saved?.at || [2, 5],
    hp: null, max: null, shieldUp: false, shieldLeft: S.RULES.shieldKm,
    selected: false, busy: false,
    // your hand's queue, the effects you've played and not used yet (fx), the battle's two specials
    queue: (real ? live.me.queue : saved?.queue) || C.queueFor(mode, seed),
    fx: { ...((real ? live.me.fx : saved?.fx) || {}) },
    shop: (real && live.board.shop) || C.shopOf(mode, seed),
    aids: real ? (live.board.aids || []).filter((a) => a.day === today()).map((a) => a.k) : (saved?.aids || []),
    card: null, targets: new Map(), target: 'boss', coach: howTo('played') ? 'done' : 'move',
  };
  const drops = () => Math.max(0, earned + st.gift - st.used);
  // what a move may spend: your drops, double time's free hexes, sprint's one off
  const movePoints = () => drops() + Number(st.fx.free || 0) + (st.fx.sprint ? 1 : 0);
  const payOf = (cost) => { let pay = Math.max(0, cost - Number(st.fx.free || 0)); if (st.fx.sprint && pay > 0) pay -= 1; return pay; };
  const fxMult = () => (st.fx.rally ? 1 + C.RALLY : 1) * (st.fx.overdrive ? C.OVERDRIVE : 1);
  const bankOf = () => Number(st.fx.bank || 0);

  // the club on the board
  const fromPiece = (p, foe) => {
    const lk = { body: p.look?.body === 'female' ? 'female' : 'male', outfit: p.look?.outfit, gear: {} };
    return { id: p.user_id, name: p.name, url: modelFor(lk, ALL_OUTFITS), body: lk.body, at: [p.c, p.r], foe, km24: Number(p.km24 || 0) };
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
  // the boss's guards, one on each arena ring hex: they block their hexes till they're broken
  st.guards = war ? {} : real ? { ...(live.board.guards || {}) } : (saved?.guards || C.guardsFor(st.max));
  // the bar's colours: what each sport has done so far (the club's real damage, or the demo's share; your hits on top)
  const dealt = real ? { swim: 0, bike: 0, run: 0, club: 0, ...Object.fromEntries(Object.entries(live.dealt || {}).map(([k, v]) => [k, Number(v)])) }
    : { club: 0, ...(saved?.dealt || { swim: 0.38, bike: 0.36, run: 0.26 }) };
  const save = () => {
    if (!real) store(mode, { key: saveKey, used: st.used, gift: st.gift, at: st.at, hp: st.hp, dealt, queue: st.queue, fx: st.fx, guards: st.guards, aids: st.aids });
  };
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
        <div class="sg-top-r">
          <button type="button" class="sg-shop-btn" data-sg-shop aria-haspopup="dialog" aria-label="${esc(t('siege.shop.title'))}"><img src="${CART}/card-back.webp" alt="" draggable="false"><b class="data-num">${st.shop.length}</b></button>
          <button type="button" class="sg-back sg-intro-btn" data-sg-info aria-haspopup="dialog" aria-label="${esc(t('siege.how'))}">${svg('info')}</button>
        </div>
      </div>
      <section class="sg-top">${war ? fortBars() : bossBar()}</section>
      <div class="sg-alerts" data-sg-alerts></div>
      <div class="sg-stage-wrap"><div class="sg-stage" data-sg-stage></div></div>
      <p class="sg-note">${real ? `${svg('check')} ${esc(t('siege.live', { n: unused.length }))}`
        : `${svg('info')} ${off && off !== 'demo' ? `${esc(t(`siege.off.${off}`))} ` : ''}${esc(t(practice ? 'siege.practice' : 'siege.real', { n: inWindow.length }))}`}</p>
      ${isTester() && !real ? `<button type="button" class="btn sg-reset" data-sg-reset>${svg('sync')} ${esc(t('siege.reset'))}</button>` : ''}
    </div>
    <section class="sg-hud" aria-label="${esc(t('siege.yourTurn'))}">
      <div class="sg-row">
        <div class="sg-access" aria-label="${esc(t('siege.access'))}">${['swim', 'bike', 'run'].map((sp) => `<span class="sg-sport-col"><span class="sg-sport${sports.has(sp) ? ' is-on' : ''}" style="--c:${S.SPORT_COLOUR[sp]}" title="${esc(t(`siege.terrainOf.${sp}`))}">${svg(SPORT_ICON[sp])}</span><small class="sg-mult data-num" aria-label="${esc(t('siege.multAria', { x: MULT[sp] }))}">×${MULT[sp]}</small></span>`).join('')}</div>
        <div class="sg-bonus" data-sg-bonus aria-live="off"></div>
      </div>
      <p class="sg-tip" data-sg-tip hidden></p>
      <div class="sg-deck">
        <button type="button" class="sg-sq sg-move" data-sg-select aria-pressed="false" aria-label="${esc(t('siege.move'))}"><img src="${CART}/btn-move.webp" alt="" draggable="false"><span>${esc(t('siege.move'))}</span></button>
        <div class="sg-hand" data-sg-hand role="group" aria-label="${esc(t('siege.cards.hand'))}"></div>
        <button type="button" class="sg-sq sg-hit" data-sg-hit aria-label="${esc(t(war ? 'siege.hitFort' : 'siege.hit'))}"><img src="${CART}/btn-hit.webp" alt="" draggable="false"><span>${esc(t('siege.hitShort'))}</span></button>
      </div>
      <div class="sg-drops" data-sg-pips role="meter" aria-valuemin="0"></div>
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
      <div class="sg-duel">
        ${fortBar('away', t('siege.theirFort'), st.hp, st.max, `<i class="sg-ghost sg-hp-ghost" data-sg-ghost></i>`)}
        <img src="${ART}/vs-crest.webp" width="240" height="174" alt="" draggable="false">
        ${fortBar('home', t('siege.ourFort'), st.ourHp, st.ourMax)}
      </div>
      <div class="sg-boss-line">
        <span class="sg-chip-s"><img src="${icon('flag')}" alt=""> ${esc(t('siege.flagsHeld', { n: S.flagsHeld(board, friends()) }))}</span>
        <span class="sg-chip-s"><img src="${icon('defend')}" alt=""> ${esc(t('siege.defence', { n: Math.round(S.defence(foes(), 'away') * 100) }))}</span></div>
    </div>`;
  }
  // theirs is the one your hits drain (fillBar)
  function fortBar(side, label, hp, max, ghost = '') {
    return `<div class="sg-fort is-${side}"${ghost ? ' data-sg-hp' : ''}><span>${esc(label)}</span><b class="data-num"${ghost ? ' data-sg-hpnum' : ''}>${fmtNum(Math.ceil(hp))}</b>
      <span class="sg-fort-track"${ghost ? ' data-sg-track' : ''}><i class="sg-seg" style="width:${(hp / max) * 100}%"></i>${ghost}</span></div>`;
  }
  function segs() {
    const done = 1 - st.hp / st.max;
    const tot = dealt.club + dealt.swim + dealt.bike + dealt.run || 1;
    return ['club', 'swim', 'bike', 'run'].map((sp) => `<i class="sg-seg" data-sp="${sp}" style="--c:${S.SPORT_COLOUR[sp]};width:${(done * dealt[sp] / tot) * 100}%"></i>`).join('');
  }

  // ---- the board's geometry ----
  let fitFor = ''; let fitT = 80;
  let T = 80, RS = 48, PAD = 64, BW = 320, BH = 480;
  const centre = (c, r) => [c * 0.75 * T + T / 2, PAD + r * RS + (c % 2) * RS / 2];
  const layout = () => {
    const w = Math.min(stage.parentElement.clientWidth || 360, 460);
    const pad = war ? 0.62 : 0.95;
    // the whole board on screen at once when it can be, tiles at 3/4 size at least; measured once a screen size, so a
    // line coming or going under it doesn't move the board
    const size = `${w}x${window.innerHeight}`;
    if (size !== fitFor) {
      fitFor = size;
      const sc = $('.sg-scroll');
      const room = sc.clientHeight - (stage.parentElement.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop) - 6;
      fitT = Math.max(w / 4 * 0.75, Math.min(w / 4, room / (pad + (S.ROWS - 0.5) * 0.62 + 0.62)));
    }
    T = fitT; RS = T * 0.62; PAD = T * pad;
    BW = T * 4; BH = PAD + (S.ROWS - 1) * RS + RS / 2 + T * 0.75;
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

  const aidMark = (k) => `<span class="sg-mark sg-aid" data-mark="${k}" aria-hidden="true"><img src="${icon('aid')}" alt=""></span>`;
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
    ${st.aids.map((k) => aidMark(k)).join('')}
    ${Object.entries(st.guards).map(([k, hp]) => (hp > 0
    ? `<span class="sg-mark sg-guard" data-mark="${k}" aria-hidden="true"><img src="${ART}/guard-bot.webp" alt=""><b class="data-num">${fmtNum(Math.ceil(hp))}</b></span>`
    : `<span class="sg-mark sg-guard is-broken" data-mark="${k}" aria-hidden="true"><img src="${ART}/guard-bot-broken.webp" alt=""></span>`)).join('')}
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
  // never another player's sport (Strava data, docs/STRAVA-AUDIT.md): your club white, theirs red
  const ringOf = (p) => (p.foe ? '#ff5a5f' : '#ffffff');
  // in the fog: a rival none of yours can see now (round where your athletes stand)
  const hidden = (p) => p.foe && war && !S.visible(friends(), 'home').has(S.key(p.at[0], p.at[1]));
  const d3Ready = import('./siege3d.js').then(({ mountSiege3d }) => mountSiege3d(stage, { tile: T })).then(async (v) => {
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
  // the drops bar, like a card battle's elixir bar: the drop with how many you have, ten segments that drain
  // as you spend (drops pile up past ten; the number says how many)
  const drawPips = (spent = 0) => {
    const el = $('[data-sg-pips]');
    const n = 10; const left = drops();
    el.setAttribute('aria-valuemax', String(Math.max(n, left))); el.setAttribute('aria-valuenow', String(left));
    el.setAttribute('aria-label', t('siege.dropsLeft', { n: left }));
    el.innerHTML = `<span class="sg-drop-bar">${Array.from({ length: n }, (_, i) => `<i class="${i < Math.min(left, n) ? 'is-on' : ''}${i >= left && i < left + spent ? ' is-lost' : ''}"></i>`).join('')}</span>
      <span class="sg-drop-badge"><img src="${CART}/drop.webp" alt="" draggable="false"><b class="data-num">${left}</b></span>`;
  };
  const context = () => {
    const ps = pieces();
    const meP = ps[0];
    const dr = S.drafts(friends());
    const rel = S.relays(friends());
    const aids = [...cells.filter((x) => x.terrain === 'aid'), ...st.aids.map((k) => { const [c, r] = k.split(',').map(Number); return { c, r }; })];
    const held = aids.filter((a) => friends().some((p) => p.c === a.c && p.r === a.r));
    return {
      piece: meP, sport: myLast.sport, wkm: myLast.wkm, board,
      boss: war ? null : boss, stance: war ? null : stance,
      drafting: dr.some((d) => d.riders.includes('me')),
      relay: rel.some((r) => r.includes('me')),
      nearAid: held.some((a) => S.distance([a.c, a.r], st.at) <= S.RULES.aidRange && !(a.c === st.at[0] && a.r === st.at[1])),
      onAid: S.cellAt(board, ...st.at)?.terrain === 'aid',
      clubHour: S.clubHour(real ? Number(live.hour || 0) : 0),
      flags: war ? S.flagsHeld(board, friends()) : 0,
      shieldUp: st.shieldUp,
      bonked: real ? !!live.me.bonked : false,
      weakSpot: !war && !!st.fx.weak,
    };
  };
  const drawBonus = (fresh = false) => {
    const h = S.hit(context());
    const el = $('[data-sg-bonus]');
    const capPct = Math.round(h.bonusPct * 100);
    el.innerHTML = `<div class="sg-chips">${h.bonuses.length ? h.bonuses.map((b) => `<span class="sg-chip" data-b="${b.id}"><img src="${icon(BONUS_ICON[b.id])}" alt=""><b>${esc(t(`siege.bonus.${b.id}`))}</b><em class="data-num">+${Math.round(b.pct * 100)}%</em></span>`).join('') : ''}</div>
      <div class="sg-cap" role="meter" aria-valuemin="0" aria-valuemax="60" aria-valuenow="${capPct}" aria-label="${esc(t('siege.capAria', { n: capPct }))}">
        <i style="width:${(h.bonusPct / S.CAP) * 100}%"></i><span class="data-num">+${capPct}%${h.capped ? ` · ${esc(t('siege.capped'))}` : ''}</span></div>
      <p class="sg-hitline">${svg(SPORT_ICON[myLast.sport])} ${esc(t('siege.yourHitNoKm', { sport: t(`siege.sport.${myLast.sport}`), dmg: fmtNum(Math.round((h.dmg * fxMult() + bankOf()) * 10) / 10) }))}${context().onAid ? ` · ${esc(t('siege.onAid'))}` : ''}</p>
      ${fxChips()}`;
    if (fresh && !reduced()) {
      const pop = springEasing(SPRING.pop);
      el.querySelectorAll('.sg-chip').forEach((c, i) => c.animate([{ transform: 'scale(.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: pop.duration, easing: pop.easing, delay: i * 40, fill: 'backwards' }));
    }
    return h;
  };
  // what you've played and not used yet, under your hit
  function fxChips() {
    const on = [];
    if (st.fx.sprint) on.push(['sprint', t('siege.cards.sprint.t')]);
    if (st.fx.weak) on.push(['weak-spot', t('siege.cards.weak-spot.t')]);
    if (st.fx.rally) on.push(['rally', `${t('siege.cards.rally.t')} +10%`]);
    if (st.fx.overdrive) on.push([null, `${t('siege.specials.overdrive.t')} ×1.5`]);
    if (st.fx.tower) on.push([null, t('siege.specials.siege-tower.t')]);
    if (Number(st.fx.free)) on.push([null, t('siege.cards.free', { n: st.fx.free })]);
    if (bankOf()) on.push([null, t('siege.cards.banked', { n: fmtNum(bankOf()) })]);
    if (!war && st.target !== 'boss') on.push([null, t('siege.cards.atGuard')]);
    return on.length ? `<div class="sg-fxs">${on.map(([id, label]) => `<span class="sg-fx-chip"><img src="${CART}/${id ? `card-${id}` : 'drop'}.webp" alt="">${esc(label)}</span>`).join('')}</div>` : '';
  }
  drawPips(); drawBonus();

  // ---- moving ----
  const blocked = () => new Set([
    ...pieces().filter((p) => !p.mine).map((p) => S.key(p.c, p.r)),
    ...(war ? ROADBLOCKS.map(([c, r]) => S.key(c, r)) : []),
    ...C.guardBlocks(st.guards),
  ]);
  let reach = new Map();
  const clearMarks = (animate = true) => {
    for (const el of stage.querySelectorAll('.sg-mark.is-move')) {
      if (animate && !reduced()) el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(.7)' }], { duration: 120, easing: EASE_IN, fill: 'forwards' }).finished.then(() => el.remove());
      else el.remove();
    }
    stage.querySelectorAll('.sg-tile.is-reach').forEach((el) => el.classList.remove('is-reach'));
  };
  // a lit hex: where you can go (its price), or where a card can be played
  const litHex = (k, inner, cls = '', delay = 0) => {
    const m = document.createElement('span');
    m.className = `sg-mark is-move${cls}`; m.dataset.mark = k; m.setAttribute('aria-hidden', 'true');
    m.innerHTML = `<img src="${ART}/mark-move.webp" alt="">${inner}`;
    stage.insertBefore(m, fx);
    placeMark(m);
    stage.querySelector(`[data-tile="${k}"]`)?.classList.add('is-reach');
    if (!reduced()) { const pop = springEasing(SPRING.pop); m.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.3)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: pop.duration, easing: pop.easing, delay, fill: 'backwards' }); }
  };
  const select = (on) => {
    st.selected = on;
    $('[data-sg-select]').setAttribute('aria-pressed', String(on));
    if (on && st.card) { st.card = null; st.targets = new Map(); tip(''); drawHand(); }
    clearMarks();
    tip('');
    if (!on) return;
    if (!movePoints()) { toast(esc(t('siege.noMoves')), { icon: svg('clock') }); st.selected = false; $('[data-sg-select]').setAttribute('aria-pressed', 'false'); tip(''); return; }
    d3?.pulse('me');
    haptic('select');
    reach = S.reachable(board, st.at, movePoints(), sports, blocked());
    // war: a foe you could push stands on a hex next to you
    if (war) for (const f of foes()) if (S.distance(st.at, f.at) === 1 && !hidden(f)) reach.set(S.key(...f.at), { c: f.at[0], r: f.at[1], cost: 1, path: [f.at], push: f });
    for (const v of reach.values()) {
      litHex(S.key(v.c, v.r), v.push ? `<img class="sg-push" src="${icon('push')}" alt="">` : `<b class="data-num">${payOf(v.cost)}</b>`, v.push ? ' is-push' : '', (v.cost - 1) * 45);
    }
    say(t('siege.reachSay', { n: reach.size }));
  };
  const moveTo = async (k) => {
    const v = reach.get(k);
    if (!v || st.busy) return;
    clearMarks();
    st.selected = false; $('[data-sg-select]').setAttribute('aria-pressed', 'false');
    // Club Wars: a push is a sealed wager of drops (siege-cards.js)
    if (v.push) { wager(v.push); return; }
    st.busy = true;
    let pay = payOf(v.cost);
    if (real) {
      const res = await siegeCall('siege_move', { p_mode: mode, p_c: v.c, p_r: v.r, p_push: null });
      if (res.error) {
        d3?.flinch('me', 0.12); haptic('refuse');
        toast(esc(t(`siege.err.${res.error}`, { name: '' }) || t('siege.err.server')), { icon: svg('warn') });
        st.busy = false; return;
      }
      pay = Number(res.data.cost); st.used = Number(res.data.used) - pay;
    }
    st.fx.free = Math.max(0, Number(st.fx.free || 0) - v.cost); delete st.fx.sprint;
    st.used += pay;
    st.at = [v.c, v.r];
    drawPips(pay); drawHand();
    haptic('tick');
    await hopMe(v.path);
    haptic('place');
    save();
    drawBonus(true);
    if (st.coach === 'move') st.coach = 'hit';
    tip('');
    if (war) refog();
    const strike = strikes.some(([c, r]) => c === st.at[0] && r === st.at[1]);
    say(t('siege.movedSay', { terrain: t(`siege.terrain.${S.cellAt(board, ...st.at).terrain}`), n: drops() }) + (strike ? ` ${t('siege.onStrike')}` : ''));
    if (strike) toast(esc(t('siege.onStrike')), { icon: `<img src="${icon('strike')}" alt="" width="20" height="20">` });
    st.busy = false;
  };
  const hopMe = async (path) => {
    you.classList.add('is-away');
    await (d3 ? d3.hop('me', path.map((p) => centre(...p))) : Promise.resolve());
    placeYou(); you.classList.remove('is-away');
  };
  // a rival pushed back a row toward their side (if it's free), and you step into their hex
  const pushThrough = async (f, back = null) => {
    const o = others.find((x) => x.id === f.id);
    if (!o) return;
    const was = [...o.at];
    const to = back || [was[0], Math.max(0, was[1] - 1)];
    const free = !pieces().some((p) => p.c === to[0] && p.r === to[1]) && S.cellAt(board, ...to)?.terrain !== 'fort';
    if (!free && !back) return;
    o.at = to;
    d3?.hop(o.id, [centre(...to)], { lift: 0.25, ms: 260, squash: 0.2 });
    st.at = was;
    await hopMe([was]);
    if (war) refog();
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
  // You pick its target first: the boss, or one of his guards (tap it). What a guard didn't need goes on to the
  // boss; what the boss couldn't take (his last 10% falls only from the ring) is banked for your next hit.
  const guardAt = (k) => (([x, y]) => [x, y - T * 0.32])(centre(...k.split(',').map(Number)));
  const hitNow = async () => {
    if (st.busy) return;
    if (st.hp <= 0) { banner('victory', t(WIN[mode]), t('siege.mvpYou')); return; }
    st.busy = true;
    select(false); if (st.card) pickCard(null);
    if (real && myLast.none) { st.busy = false; toast(esc(t('siege.err.no_workout')), { icon: svg('info') }); return; }
    const h = S.hit(context());
    let dmg = Math.round(h.dmg * fxMult() * 10) / 10;
    if (war) dmg = Math.round(dmg * (st.fx.tower ? 1 : 1 - S.defence(foes(), 'away')) * 10) / 10;
    dmg = Math.round((dmg + bankOf()) * 10) / 10;
    const onRing = !war && S.isArenaRing(board, ...st.at);
    const weak = !war && (BOSS_SPORT[boss.sport] === myLast.sport || !!st.fx.weak);
    const aim = !war && st.guards[st.target] > 0 ? st.target : 'boss';
    let after; let g = { onGuard: 0, broke: null, toBoss: dmg };
    if (real) {
      const res = await siegeCall('siege_hit', { p_mode: mode, p_workout: myLast.id, p_bonus: h.bonusPct, p_target: aim });
      if (res.error) {
        st.busy = false; haptic('refuse');
        toast(esc(t(`siege.err.${res.error}`, { name: '' }) || t('siege.err.server')), { icon: svg('warn') });
        return;
      }
      const r = res.data;
      after = { hp: Number(r.hp), taken: Number(r.taken), shieldUp: r.shieldUp, shieldLeft: Number(r.shieldLeft ?? st.shieldLeft), shieldBroken: r.shieldBroken };
      g = { onGuard: Number(r.guard || 0), broke: r.broke || null, toBoss: Number(r.taken) };
      if (aim !== 'boss') st.guards = { ...st.guards, [aim]: Math.max(0, Math.round((st.guards[aim] - g.onGuard) * 10) / 10) };
      if (g.broke) st.guards = { ...st.guards, [g.broke]: 0 };
      st.fx.bank = Number(r.banked || 0);
      unused.shift();
      if (r.reward) import('./gear-state.js').then((m) => m.refreshGear?.()).catch(() => {});
    } else {
      if (aim !== 'boss') { g = C.hitTarget(st.guards, aim, dmg); st.guards = g.guards; }
      const was = { hp: st.hp, max: st.max, shieldUp: st.shieldUp, shieldLeft: st.shieldLeft, shieldBroken: st.shieldBroken };
      after = war ? { hp: Math.max(0, Math.round((st.hp - g.toBoss) * 10) / 10), taken: Math.min(st.hp, g.toBoss) }
        : g.toBoss > 0 ? S.applyHit(was, { ...h, dmg: g.toBoss }, { onRing, weak }) : { ...was, taken: 0 };
      st.fx.bank = !war && after.hp > 0 ? Math.max(0, Math.round((g.toBoss - after.taken) * 10) / 10) : 0;
    }
    for (const k of ['weak', 'rally', 'overdrive', 'tower']) delete st.fx[k];
    if (g.broke && st.target === g.broke) st.target = 'boss';
    const bossAt = war ? (([x, y]) => [x, y - T * (d3 ? 0.45 : 0)])(centre(...S.FORT_HEX.away)) : (d3?.chest('boss') || centre(...S.BOSS_HEX));
    const from = d3?.chest('me') || centre(...st.at);
    const colour = S.SPORT_COLOUR[myLast.sport];
    haptic('select');
    if (!reduced()) {
      d3?.play('me', 'taunt1');
      await chipsToOrb(h, from);
      if (aim !== 'boss') {
        const at = guardAt(aim);
        await orb(from, at, colour, h.bonuses.length);
        burst(at, colour); haptic('place');
        number(at, g.onGuard, false);
        drawGuards(g.broke);
        if (g.broke) { haptic('record'); toast(esc(t('siege.cards.guardDown')), { icon: `<img src="${icon('guard')}" alt="" width="20" height="20">` }); }
        if (after.taken > 0) { await orb(at, bossAt, colour, 0); burst(bossAt, colour); shake(); d3?.flinch('boss', 0.18); number(bossAt, after.taken, h.capped); }
      } else {
        await orb(from, bossAt, colour, h.bonuses.length);
        burst(bossAt, colour);
        shake();
        if (!war) d3?.flinch('boss', 0.18);
        haptic('place');
        number(bossAt, after.taken, h.capped);
      }
    } else drawGuards(g.broke);
    st.hp = after.hp; st.shieldUp = !!after.shieldUp; st.shieldLeft = after.shieldLeft ?? st.shieldLeft; st.shieldBroken = after.shieldBroken;
    dealt[myLast.sport] += real ? after.taken : (after.taken / st.max) * 3;
    fillBar();
    save();
    const banked = bankOf();
    say(t('siege.hitSay', { dmg: fmtNum(after.taken + g.onGuard), hp: fmtNum(Math.ceil(st.hp)), max: fmtNum(st.max) }));
    if (banked) toast(esc(t('siege.cards.bankedSay', { n: fmtNum(banked) })), { icon: `<img src="${icon('mvp')}" alt="" width="20" height="20">` });
    else if (st.shieldUp) toast(esc(t('siege.shieldUp')), { icon: `<img src="${icon('shield')}" alt="" width="20" height="20">` });
    shieldDome();
    // the next hit uses your next unused workout (or none till you train again)
    if (real) myLast = fromServer(unused[0]) || { ...myLast, none: true };
    drawBonus();
    if (st.coach !== 'done') { st.coach = 'done'; howToSeen('played'); tip(''); }
    if (st.hp <= 0) {
      if (!war) d3?.play('me', 'victory', { hold: true });
      banner('victory', t(WIN[mode]), t('siege.mvpYou'));
    }
    st.busy = false;
  };
  // the guards' HP over their hexes (the one you're aiming at ringed); a broken one spins off
  const drawGuards = (broke = null) => {
    if (war) return;
    for (const el of stage.querySelectorAll('.sg-guard')) {
      const k = el.dataset.mark; const hp = st.guards[k] || 0;
      if (hp > 0) { el.querySelector('b').textContent = fmtNum(Math.ceil(hp)); el.classList.toggle('is-target', st.target === k); continue; }
      if (el.classList.contains('is-broken')) continue;
      // broken: the bot goes down where it stood (its HP chip goes)
      const down = () => { el.classList.remove('is-target'); el.classList.add('is-broken'); el.querySelector('b')?.remove(); el.querySelector('img').src = `${ART}/guard-bot-broken.webp`; };
      if (k === broke && !reduced()) {
        el.animate([{ translate: '0 0' }, { translate: '-5px 0' }, { translate: '5px 0' }, { translate: '-3px 0' }, { translate: '0 0' }], { duration: 260, easing: EASE_OUT })
          .finished.then(() => { down(); const pop = springEasing(SPRING.pop); el.animate([{ scale: '1.25', opacity: 0.4 }, { scale: '1', opacity: 1 }], { duration: pop.duration, easing: pop.easing }); });
      } else down();
    }
  };
  const setTarget = (k) => {
    st.target = k; haptic('select');
    drawGuards(); drawBonus();
    const text = k === 'boss' ? t('siege.cards.targetBoss') : t('siege.cards.targetGuard', { n: fmtNum(Math.ceil(st.guards[k])) });
    say(text);
    toast(esc(text), { icon: `<img src="${icon(k === 'boss' ? 'stance' : 'defend')}" alt="" width="20" height="20">`, duration: 2200 });
  };

  // ---- the hand: 3 cards and a peek at the next (siege-cards.js) ----
  // Tap a card to read it (cardWindow); drag it onto the board to play it. The window's Play button does the same
  // for those who can't drag: a card on yourself plays at once, one on a hex or teammate lights them to tap.
  const cardName = (id) => t(`siege.cards.${id}.t`);
  const tip = (html) => {
    const [line, btn] = html ? [html, null] : coachLine();
    const el = $('[data-sg-tip]'); if (!el) return;
    el.hidden = !line; el.innerHTML = line;
    $('.sg-screen').classList.toggle('is-coach', st.coach !== 'done' && howTo(mode));   // the numbers come after the first hit
    for (const b of ['select', 'hit']) $(`[data-sg-${b}]`).classList.toggle('is-nudge', btn === b);
  };
  // a newcomer's first turn: one line on what to do next and its button pulsing, till they've moved and hit once
  function coachLine() {
    if (st.coach === 'done' || !howTo(mode)) return ['', null];
    const say1 = (k, btn) => [`<b>${esc(t(`siege.coach.${k}`))}</b>`, btn];
    if (st.selected) return say1('hex', null);
    if (st.coach === 'move' && movePoints() > 0) return say1('move', 'select');
    return real && myLast.none ? say1('train', null) : say1('hit', 'hit');
  }
  const drawHand = () => {
    const { hand, next } = C.handOf(st.queue);
    $('[data-sg-hand]').innerHTML = `${next ? `<span class="sg-next" role="img" aria-label="${esc(t('siege.cards.next', { name: cardName(next) }))}"><img src="${CART}/card-${next}.webp" alt="" draggable="false"><small>${esc(t('siege.cards.nextShort'))}</small></span>` : ''}
      ${hand.map((id) => {
        const c = C.CARDS[id];
        return `<button type="button" class="sg-card${st.card === id ? ' is-on' : ''}${drops() < c.cost ? ' is-short' : ''}" data-sg-card="${id}" aria-pressed="${st.card === id}" aria-label="${esc(t('siege.cards.aria', { name: cardName(id), n: c.cost }))}">
          <img class="sg-card-pic" src="${CART}/card-${id}.webp" alt="" draggable="false"><img class="sg-card-frame" src="${CART}/card-frame.webp" alt="" draggable="false">
          <b class="sg-card-cost data-num">${c.cost}</b><span class="sg-card-name">${esc(cardName(id))}</span></button>`;
      }).join('')}`;
  };
  const targetsOf = (id) => {
    const c = C.CARDS[id]; const out = new Map();
    const taken = new Set((id === 'flag-grab' ? friends() : pieces()).map((p) => S.key(p.c, p.r)));
    if (c.on === 'hex') {
      for (const k of C.cardHexes(id, { board, at: st.at, taken, guards: st.guards })) {
        if (id === 'aid-drop' && st.aids.includes(k)) continue;
        const [hc, hr] = k.split(',').map(Number);
        out.set(k, { c: hc, r: hr });
      }
    }
    if (c.on === 'mate') for (const p of friends()) if (!(id === 'baton' && p.mine)) out.set(S.key(p.c, p.r), { user: p.mine ? null : p.id, name: p.name, mine: !!p.mine });
    if (c.on === 'foe') for (const f of foes()) if (S.distance(st.at, f.at) === 1 && !hidden(f)) out.set(S.key(...f.at), { user: f.id, name: f.name, foe: f });
    return out;
  };
  const pickCard = (id) => {
    if (st.selected) { st.selected = false; $('[data-sg-select]').setAttribute('aria-pressed', 'false'); }
    st.card = id; st.targets = new Map();
    clearMarks(false);
    if (!id) { tip(''); drawHand(); return; }
    haptic('select');
    const c = C.CARDS[id];
    const short = drops() < c.cost;
    if (!short && c.on !== 'none') {
      st.targets = targetsOf(id);
      [...st.targets.keys()].forEach((k, i) => litHex(k, `<img class="sg-push" src="${CART}/card-${id}.webp" alt="">`, ' is-card', i * 35));
    }
    const how = short ? t('siege.cards.short', { n: c.cost - drops() }) : c.on === 'none' ? t('siege.cards.tapAgain')
      : st.targets.size ? t(`siege.cards.pick.${c.on}`) : t('siege.cards.noTarget');
    tip(`<b>${esc(cardName(id))}</b> ${esc(t(`siege.cards.${id}.d`))} <em>${esc(how)}</em>`);
    say(`${cardName(id)}. ${how}`);
    drawHand();
  };
  // a card's picture pops up over a piece, then is gone (a card played, yours or a teammate's in the replay)
  const flyCard = (at, pic) => new Promise((done) => {
    const p = at || [BW / 2, BH / 2];
    const el = document.createElement('span');
    el.className = 'sg-fly-card';
    el.innerHTML = `<img src="${CART}/${pic}.webp" alt="">`;
    Object.assign(el.style, { left: `${p[0]}px`, top: `${p[1] - T * 0.55}px` });
    fx.append(el);
    if (reduced()) { setTimeout(() => { el.remove(); done(); }, 500); return; }
    const pop = springEasing(SPRING.pop);
    el.animate([{ transform: 'translate(-50%,-50%) scale(.3) rotate(-8deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', opacity: 1 }], { duration: pop.duration, easing: pop.easing });
    setTimeout(() => el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translate(-50%,-80%) scale(.6)' }], { duration: 200, easing: EASE_IN, fill: 'forwards' })
      .finished.then(() => { el.remove(); done(); }), 650);
  });
  const playCard = async (id, arg = {}) => {
    const c = C.CARDS[id];
    if (st.busy) return;
    const no = (code, name = '') => { haptic('refuse'); toast(esc(t(`siege.err.${code}`, { name }) || t('siege.err.server')), { icon: svg('warn') }); };
    if (drops() < c.cost) { no('no_drops'); return; }
    if (id === 'second-wind' && st.fx.wind_day === today()) { no('once_a_day'); return; }
    st.busy = true;
    let out = {};
    if (real) {
      const res = await siegeCall('siege_card', { p_mode: mode, p_card: id, p_user: arg.user || null, p_c: arg.c ?? null, p_r: arg.r ?? null });
      if (res.error) { st.busy = false; no(res.error, arg.name); return; }
      st.queue = res.data.queue || C.cycle(st.queue, id); out = res.data.out || {};
    } else st.queue = C.cycle(st.queue, id);
    st.used += c.cost;
    drawPips(c.cost); drawHand();
    haptic('place');
    await flyCard(d3?.chest('me') || centre(...st.at), `card-${id}`);
    if (id === 'sprint') st.fx.sprint = true;
    if (id === 'weak-spot') st.fx.weak = true;
    if (id === 'draft-line') st.fx.draft_day = today();
    if (id === 'second-wind') { st.gift += C.SECOND_WIND; st.fx.wind_day = today(); }
    if (id === 'shield' && arg.mine) st.fx[war ? 'shield_until' : 'shield_day'] = war ? new Date(Date.now() + 24 * H).toISOString() : today();
    if (id === 'scout') st.fx.scout_until = `${today()}T23:59:59Z`;
    if (id === 'aid-drop') {
      const k = S.key(arg.c, arg.r);
      st.aids = [...st.aids, k];
      const tpl = document.createElement('template'); tpl.innerHTML = aidMark(k);
      const m = tpl.content.firstElementChild; stage.insertBefore(m, fx); placeMark(m);
      if (!reduced()) { const pop = springEasing(SPRING.pop); m.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], { duration: pop.duration, easing: pop.easing }); }
    }
    if (id === 'ring-entry' || id === 'flag-grab') {
      const holder = id === 'flag-grab' ? foes().find((f) => f.at[0] === arg.c && f.at[1] === arg.r) : null;
      if (holder) await pushThrough(holder, out.back || null);
      else { st.at = [arg.c, arg.r]; await hopMe([st.at]); }
      if (war) refog();
    }
    if (id === 'shove') await pushThrough(arg.foe, out.back || null);
    drawPips(); drawHand();
    drawBonus(true);
    save();
    const done = t(`siege.cards.${id}.done`, { name: arg.mine ? t('siege.you') : arg.name || '' });
    say(done);
    toast(esc(done), { icon: `<img src="${CART}/drop.webp" alt="" width="20" height="20">` });
    st.busy = false;
  };

  // ---- a card big: it spins in, framed, with what it costs, what it's played on and where ----
  const ON_ICON = { none: `${ART}/mark-you.webp`, mate: icon('relay'), hex: `${ART}/mark-move.webp`, foe: icon('push') };
  const cardWindow = (id, from) => {
    const c = C.CARDS[id];
    if (!c) return;
    const short = drops() < c.cost;
    const game = c.modes.length > 1 ? t('siege.cards.view.both') : t(`siege.cards.view.${c.modes[0]}`);
    const how = short ? t('siege.cards.short', { n: c.cost - drops() }) : t(c.on === 'none' ? 'siege.cards.view.dragBoard' : 'siege.cards.view.dragHex');
    haptic('select');
    const head = `<div class="sg-cv" aria-hidden="true"><span class="sg-cv-rays"></span><div class="sg-cv-flip">
        <span class="sg-cv-face${short ? ' is-short' : ''}"><img class="sg-card-pic" src="${CART}/card-${id}.webp" alt="" draggable="false"><img class="sg-card-frame" src="${CART}/card-frame.webp" alt="" draggable="false">
          <b class="sg-card-cost data-num">${c.cost}</b><span class="sg-card-name">${esc(cardName(id))}</span></span>
        <span class="sg-cv-back"><img src="${CART}/card-back.webp" alt="" draggable="false"></span></div></div>`;
    const { box } = popUp(root, `<h3>${esc(cardName(id))}</h3>
        <p class="sg-pop-note">${esc(t(`siege.cards.${id}.d`))}</p>
        ${hasDemo(id) ? '<div class="cd-host" data-sg-demo></div>' : ''}
        <ul class="sg-cv-tiles">
          <li><img src="${CART}/drop.webp" alt=""><b>${esc(t('siege.cards.view.cost'))}</b><span class="data-num">${esc(t('siege.cards.view.drops', { n: c.cost }))}</span></li>
          <li><img src="${ON_ICON[c.on]}" alt=""><b>${esc(t('siege.cards.view.on'))}</b><span>${esc(t(`siege.cards.view.target.${c.on}`))}</span></li>
          <li><img src="${ART}/vs-crest.webp" alt=""><b>${esc(t('siege.cards.view.game'))}</b><span>${esc(game)}</span></li>
        </ul>
        <p class="sg-pop-status">${esc(how)}</p>
        <button type="button" class="b2 sg-cv-play" data-sg-cv-play${short ? ' disabled' : ''}>${esc(t('siege.cards.view.play'))}</button>`,
    { from, head, cls: 'is-card', onClose: () => demo?.dispose(), onClick: (e, close) => {
      if (!e.target.closest('[data-sg-cv-play]')) return;
      close();
      if (c.on === 'none') playCard(id); else pickCard(id);
    } });
    // how it works: the card acted out on a little board (card-demo.js), once the window has its width
    let demo = null;
    const host = box.querySelector('[data-sg-demo]');
    if (host) requestAnimationFrame(() => { if (box.isConnected) demo = mountCardDemo(host, id); });
    if (reduced()) return;
    // the spin: from its back, two and a half turns, slowing into place with a little overshoot
    box.querySelector('.sg-cv-flip').animate([
      { transform: 'rotateY(-900deg) scale(.25)', opacity: 0 },
      { transform: 'rotateY(-200deg) scale(1.06)', opacity: 1, offset: 0.7 },
      { transform: 'rotateY(12deg) scale(1.02)', offset: 0.88 },
      { transform: 'rotateY(0deg) scale(1)' },
    ], { duration: 900, easing: 'cubic-bezier(.16,.84,.3,1)' });
    box.querySelector('.sg-cv-rays').animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.4) rotate(0deg)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(60deg)' }],
      { duration: 900, easing: EASE_OUT, fill: 'backwards' });
  };

  // ---- dragging a card onto the board ----
  // It lifts off the hand once the finger has moved a little, the hexes it can go on light up, and it plays where
  // it's let go: a lit hex or teammate, or anywhere on the board for a card on yourself. Let go elsewhere and it
  // goes back to the hand.
  let drag = null; let dragEnd = 0;
  const cardDown = (e) => {
    const btn = e.target.closest('[data-sg-card]');
    if (!btn || st.busy || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag = { id: btn.dataset.sgCard, btn, x0: e.clientX, y0: e.clientY, pid: e.pointerId, on: false, ghost: null, over: null };
  };
  const dropAt = (id, x, y) => {
    const el = document.elementFromPoint(x, y);
    if (!el || !stage.contains(el)) return null;
    if (C.CARDS[id].on === 'none') return { k: 'board', arg: {} };
    const k = el.closest('[data-hex]')?.dataset.hex;
    const arg = k && st.targets.get(k);
    return arg ? { k, arg } : null;
  };
  const cardMove = (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    if (!drag.on) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 10) return;
      const c = C.CARDS[drag.id];
      if (drops() < c.cost) {
        haptic('refuse'); toast(esc(t('siege.cards.short', { n: c.cost - drops() })), { icon: `<img src="${CART}/drop.webp" alt="" width="20" height="20">` });
        drag = null; return;
      }
      drag.on = true;
      pickCard(drag.id);   // redraws the hand: the card's button is a new one
      drag.btn = $(`[data-sg-card="${drag.id}"]`) || drag.btn;
      try { root.setPointerCapture(e.pointerId); } catch { /* the pointer's gone */ }
      tip(`<b>${esc(cardName(drag.id))}</b> <em>${esc(t(c.on === 'none' ? 'siege.cards.view.dropBoard' : st.targets.size ? 'siege.cards.view.dropHex' : 'siege.cards.noTarget'))}</em>`);
      const r = drag.btn.getBoundingClientRect();
      const g = document.createElement('span');
      g.className = 'sg-drag-card';
      g.innerHTML = drag.btn.innerHTML;
      Object.assign(g.style, { width: `${r.width * 1.25}px`, height: `${r.height * 1.25}px` });
      root.append(g);   // the screen is in the top layer: anything on body would be under it
      drag.ghost = g; drag.btn.classList.add('is-lifted');
      stage.classList.toggle('is-drop-board', c.on === 'none');
    }
    e.preventDefault();
    const { ghost } = drag;
    const tilt = Math.max(-12, Math.min(12, (e.clientX - (drag.lx ?? e.clientX)) * 1.5));
    drag.lx = e.clientX;
    // held above the finger, so the finger doesn't hide where it's going
    ghost.style.transform = `translate(${e.clientX}px, ${e.clientY - 46}px) translate(-50%, -50%) rotate(${tilt}deg)`;
    const at = dropAt(drag.id, e.clientX, e.clientY - 46);
    const k = at?.k || null;
    if (k !== drag.over) {
      stage.querySelector('.sg-mark.is-over')?.classList.remove('is-over');
      if (k && k !== 'board') stage.querySelector(`.sg-mark.is-card[data-mark="${k}"]`)?.classList.add('is-over');
      stage.classList.toggle('is-drop-over', k === 'board');
      ghost.classList.toggle('is-over', !!k);
      if (k) haptic('tick');
      drag.over = k;
    }
    // near the top or bottom of the screen the board scrolls along
    const scr = $('.sg-screen'); const sr = scr.getBoundingClientRect();
    if (e.clientY < sr.top + 70) scr.scrollBy(0, -14); else if (e.clientY > sr.bottom - 160 && e.clientY < sr.bottom - 110) scr.scrollBy(0, 14);
  };
  const cardUp = (e, cancelled) => {
    if (!drag || e.pointerId !== drag.pid) return;
    const d = drag; drag = null;
    if (!d.on) return;   // a tap: the click opens the card
    dragEnd = Date.now();
    const at = cancelled ? null : dropAt(d.id, e.clientX, e.clientY - 46);
    stage.classList.remove('is-drop-board', 'is-drop-over');
    d.btn.classList.remove('is-lifted');
    tip('');
    const g = d.ghost;
    if (at) {
      pickCard(null);
      g.animate([{ opacity: 1 }, { opacity: 0, transform: `${g.style.transform} scale(.4)` }], { duration: reduced() ? 0 : 180, easing: EASE_IN, fill: 'forwards' }).finished.then(() => g.remove());
      playCard(d.id, at.arg);
      return;
    }
    pickCard(null);
    const r = ($(`[data-sg-card="${d.id}"]`) || d.btn).getBoundingClientRect();
    if (reduced()) { g.remove(); return; }
    g.animate([{ transform: g.style.transform }, { transform: `translate(${r.left + r.width / 2}px, ${r.top + r.height / 2}px) translate(-50%, -50%) scale(.8)` }],
      { duration: 240, easing: EASE_OUT, fill: 'forwards' }).finished.then(() => g.remove());
  };

  // ---- the battle shop: two specials, dear, for this fight only ----
  const shopWindow = (from) => popUp(root, `<h3>${esc(t('siege.shop.title'))}</h3>
      <p class="sg-pop-note">${esc(t('siege.shop.note'))}</p>
      <ul class="sg-shop">${st.shop.filter((id) => C.SPECIALS[id]).map((id) => {
        const sp = C.SPECIALS[id];
        return `<li><img class="sg-shop-pic" src="${CART}/special-${id}.webp" alt=""><div><b>${esc(t(`siege.specials.${id}.t`))}</b><span>${esc(t(`siege.specials.${id}.d`))}</span></div>
          <button type="button" class="sg-buy" data-sg-buy="${id}"${drops() < sp.cost ? ' disabled' : ''} aria-label="${esc(t('siege.shop.buy', { name: t(`siege.specials.${id}.t`), n: sp.cost }))}"><img src="${CART}/drop.webp" alt=""><b class="data-num">${sp.cost}</b></button></li>`;
      }).join('')}</ul>
      <p class="sg-pop-status">${esc(t('siege.dropsLeft', { n: drops() }))}</p>`, { from, onClick: (e, close) => {
    const b = e.target.closest('[data-sg-buy]');
    if (b && !b.disabled) { close(); buy(b.dataset.sgBuy); }
  } });
  const buy = async (id) => {
    const sp = C.SPECIALS[id];
    if (st.busy) return;
    const no = (code) => { haptic('refuse'); toast(esc(t(`siege.err.${code}`, { name: '' }) || t('siege.err.server')), { icon: svg('warn') }); };
    if (drops() < sp.cost) { no('no_drops'); return; }
    if (id === 'guard-breaker' && !C.weakestGuard(st.guards)) { no('no_target'); return; }
    st.busy = true;
    let out = {};
    if (real) {
      const res = await siegeCall('siege_buy', { p_mode: mode, p_special: id });
      if (res.error) { st.busy = false; no(res.error); return; }
      out = res.data.out || {};
    } else if (id === 'guard-breaker') out = { broke: C.weakestGuard(st.guards) };
    st.used += sp.cost;
    if (id === 'overdrive') st.fx.overdrive = true;
    if (id === 'siege-tower') st.fx.tower = true;
    if (id === 'double-time') st.fx.free = Number(st.fx.free || 0) + 3;
    drawPips(sp.cost); drawHand();
    await flyCard(d3?.chest('me') || centre(...st.at), `special-${id}`);
    if (out.broke) {
      st.guards = { ...st.guards, [out.broke]: 0 };
      if (st.target === out.broke) st.target = 'boss';
      const at = guardAt(out.broke); burst(at, '#ffffff'); shake(); drawGuards(out.broke);
    }
    drawBonus(true); save();
    haptic('place');
    toast(esc(t(`siege.specials.${id}.done`)), { icon: `<img src="${CART}/drop.webp" alt="" width="20" height="20">` });
    st.busy = false;
  };

  // ---- Club Wars wagers: a push is a sealed bet of drops ----
  const stakeWindow = ({ title, note, min, max }, onPick) => {
    let n = Math.min(max, Math.max(min, 1));
    const { box } = popUp(root, `<h3>${esc(title)}</h3><p class="sg-pop-note">${esc(note)}</p>
      <div class="sg-stake">
        <button type="button" class="sg-stake-btn" data-st="-1" aria-label="${esc(t('siege.wager.less'))}">−</button>
        <span class="sg-stake-n"><img src="${CART}/drop.webp" alt=""><b class="data-num" data-st-n aria-live="polite">${n}</b></span>
        <button type="button" class="sg-stake-btn" data-st="1" aria-label="${esc(t('siege.wager.more'))}">+</button>
      </div>
      <button type="button" class="btn primary sg-plate b2 sg-stake-ok" data-st-ok>${esc(t('siege.wager.lock'))}</button>`, { onClick: (e, close) => {
      const d = e.target.closest('[data-st]');
      if (d) { n = Math.max(min, Math.min(max, n + Number(d.dataset.st))); box.querySelector('[data-st-n]').textContent = String(n); haptic('tick'); return; }
      if (e.target.closest('[data-st-ok]')) { close(); onPick(n); }
    } });
  };
  const wager = (f) => {
    if (drops() < 1) { haptic('refuse'); toast(esc(t('siege.err.no_drops')), { icon: svg('warn') }); return; }
    stakeWindow({ title: t('siege.wager.title', { name: f.name }), note: t('siege.wager.note', { name: f.name, h: C.WAGER_HOURS }), min: 1, max: drops() }, async (stake) => {
      if (st.busy) return;
      st.busy = true;
      if (real) {
        const res = await siegeCall('siege_wager', { p_mode: mode, p_rival: f.id, p_stake: stake });
        st.busy = false;
        if (res.error) { haptic('refuse'); toast(esc(t(`siege.err.${res.error}`, { name: f.name }) || t('siege.err.server')), { icon: svg('warn') }); return; }
        st.used += stake; drawPips(stake); drawHand();
        haptic('place');
        toast(esc(t('siege.wager.sent', { name: f.name, h: C.WAGER_HOURS })), { icon: `<img src="${icon('push')}" alt="" width="20" height="20">` });
        return;
      }
      // practice: their side answers at once, with 0 to 3
      const answer = Math.floor(Math.random() * 4);
      const r = C.settleWager(stake, answer);
      st.used += r.paid; drawPips(r.paid); drawHand();
      if (r.result === 'through') await pushThrough(f);
      else d3?.flinch('me', 0.12);
      drawBonus(true); save();
      haptic(r.result === 'through' ? 'place' : 'refuse');
      toast(esc(t(r.result === 'through' ? 'siege.wager.through' : 'siege.wager.held', { name: f.name, a: stake, b: answer })), { icon: `<img src="${icon('push')}" alt="" width="20" height="20">` });
      st.busy = false;
    });
  };
  // wagers on you, waiting for your answer
  const nameOf = (id) => others.find((o) => o.id === id)?.name || t('siege.wager.someone');
  const incoming = real && war ? (live.wagers || []).filter((w) => !w.mine && Date.parse(w.due) > now) : [];
  const answerWager = (w) => {
    if (!w) return;
    const who = nameOf(w.user_id);
    stakeWindow({ title: t('siege.wager.inTitle', { name: who }), note: t('siege.wager.inNote', { h: clock(Date.parse(w.due) - Date.now()) }), min: 0, max: drops() }, async (stake) => {
      const res = await siegeCall('siege_answer', { p_wager: w.id, p_stake: stake });
      if (res.error) { haptic('refuse'); toast(esc(t(`siege.err.${res.error}`, { name: who }) || t('siege.err.server')), { icon: svg('warn') }); return; }
      st.used += stake; drawPips(stake); drawHand();
      incoming.splice(incoming.indexOf(w), 1); drawAlerts();
      const held = res.data.result === 'held';
      haptic(held ? 'record' : 'refuse');
      toast(esc(t(held ? 'siege.wager.youHeld' : 'siege.wager.youLost', { name: who })), { icon: `<img src="${icon('defend')}" alt="" width="20" height="20">` });
      if (!held) switchTo(mode);   // you've been pushed: the board from the server again
    });
  };

  // ---- since you last played: what the club did, played back ----
  const myId = real ? currentUser()?.id : null;
  const seenGet = () => { try { return JSON.parse(localStorage.getItem(SEEN) || '{}')[live.board.id] ?? null; } catch { return null; } };
  const seenSet = (id) => { try { const a = JSON.parse(localStorage.getItem(SEEN) || '{}'); a[live.board.id] = id; localStorage.setItem(SEEN, JSON.stringify(a)); } catch { /* private mode */ } };
  const events = real ? (live.events || []) : [];
  const lastId = events.reduce((m, e) => Math.max(m, Number(e.id)), 0);
  const seenBefore = real ? seenGet() : null;
  let missed = seenBefore == null ? [] : events.filter((e) => Number(e.id) > seenBefore && e.user_id !== myId);
  if (real && seenBefore == null && lastId) seenSet(lastId);
  // on the practice board, testers get a sample of the demo club's night to watch
  if (!real && isTester() && !saved) {
    const [a, b, c] = others;
    missed = [
      { id: 1, kind: 'move', user_id: a.id, name: a.name, data: { from: [a.at[0], Math.min(S.ROWS - 1, a.at[1] + 1)], to: a.at } },
      { id: 2, kind: 'card', user_id: b.id, name: b.name, data: { card: war ? 'scout' : 'rally' } },
      { id: 3, kind: 'hit', user_id: c.id, name: c.name, data: { target: 'boss', sport: c.last.sport, taken: 12.4 } },
    ];
  }
  const lineOf = (e) => {
    const name = e.foe ? `${e.name} (${t('siege.replay.theirs')})` : e.name;
    const card = e.data?.card ? (C.CARDS[e.data.card] ? cardName(e.data.card) : t(`siege.specials.${e.data.card}.t`)) : '';
    if (e.kind === 'settle') return t(e.data.result === 'through' ? 'siege.replay.through' : 'siege.replay.held', { name });
    return t(`siege.replay.${e.kind}`, { name, card, dmg: fmtNum(Number(e.data?.taken ?? e.data?.dmg ?? 0)) });
  };
  const drawAlerts = () => {
    $('[data-sg-alerts]').innerHTML = `${missed.length ? `<button type="button" class="sg-alert is-replay" data-sg-replay>${svg('play')}<span>${esc(t('siege.replay.pill', { n: missed.length }))}</span><b>${esc(t('siege.replay.play'))}</b></button>` : ''}
      ${incoming.map((w) => `<button type="button" class="sg-alert is-wager" data-sg-answer="${w.id}"><img src="${icon('push')}" alt=""><span>${esc(t('siege.wager.inPill', { name: nameOf(w.user_id), h: clock(Date.parse(w.due) - Date.now()) }))}</span><b>${esc(t('siege.wager.answer'))}</b></button>`).join('')}`;
  };
  const replay = async () => {
    if (st.busy || !missed.length) return;
    st.busy = true;
    select(false); if (st.card) pickCard(null);
    const list = missed; missed = []; drawAlerts();
    await d3Ready;
    haptic('select');
    // everyone back where they stood before their first move in it
    const first = new Map();
    for (const e of list) if (e.data?.from && !first.has(e.user_id)) first.set(e.user_id, e.data.from);
    for (const [id, at] of first) if (d3?.has(id)) d3.hop(id, [centre(...at)], { lift: 0, ms: 1, squash: 0 });
    await wait(60);
    const cap = document.createElement('p');
    cap.className = 'sg-replay-cap'; cap.setAttribute('role', 'status');
    fx.append(cap);
    for (const e of list) {
      const id = d3?.has(e.user_id) ? e.user_id : null;
      cap.textContent = lineOf(e);
      if (!reduced()) cap.animate([{ opacity: 0, transform: 'translate(-50%, 6px)' }, { opacity: 1, transform: 'translate(-50%, 0)' }], { duration: 180, easing: EASE_OUT });
      if (e.data?.to && id) await d3.hop(id, [centre(...e.data.to)]);
      if (e.kind === 'card' || e.kind === 'buy') await flyCard(id ? d3.chest(id) : null, C.CARDS[e.data.card] ? `card-${e.data.card}` : C.SPECIALS[e.data.card] ? `special-${e.data.card}` : 'card-back');
      if (e.kind === 'hit' && !e.foe) {
        const colour = S.SPORT_COLOUR[e.data.sport] || '#ffffff';
        const to = e.data.target && e.data.target !== 'boss' ? guardAt(e.data.target) : war ? centre(...S.FORT_HEX.away) : (d3?.chest('boss') || centre(...S.BOSS_HEX));
        const from = (id && d3.chest(id)) || centre(...S.CAMP_HEX);
        if (!reduced()) { await orb(from, to, colour, 0); burst(to, colour); if (!war) d3?.flinch('boss', 0.18); }
        number(to, Number(e.data.taken ?? e.data.dmg ?? 0), false);
      }
      await wait(reduced() ? 900 : 520);
    }
    // and where they are now
    for (const o of others) if (d3?.has(o.id)) d3.hop(o.id, [centre(...o.at)], { lift: 0, ms: 1, squash: 0 });
    cap.remove();
    if (real && lastId) seenSet(lastId);
    st.busy = false;
  };
  drawHand(); drawAlerts();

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
      const tot = dealt.club + dealt.swim + dealt.bike + dealt.run;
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
    const lines = [1, 2].map((k) => t(`siege.intro.l${k}`, { name: boss.name, Sport: word.charAt(0).toUpperCase() + word.slice(1) }));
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
      const end = () => { bigGone = true; big?.dispose(); big = null; introStage = null; el.remove(); if (!gone && !howTo(mode)) help(true); };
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
  const help = (first = false, from = null) => {
    select(false); if (st.card) pickCard(null);
    rulesWindow(root, mode, { boss, from, first, talk: war || first ? null : intro, onClose: () => tip('') });
  };
  // the first time: the boss says hello (the Siege), then how to play; after that the board itself points (coachLine)
  const hello = !war && !introSeen() ? intro : !howTo(mode) ? () => help(true) : null;
  const introTimer = hello ? setTimeout(() => { if (!gone) hello(); }, reduced() ? 300 : 2200) : 0;
  tip('');

  // ---- taps ----
  const sgClick = (e) => {
    const info = e.target.closest('[data-sg-info]');
    if (info) { haptic('select'); help(false, info); return; }
    if (e.target.closest('[data-sg-select]')) { select(!st.selected); return; }
    if (e.target.closest('[data-sg-hit]')) { hitNow(); return; }
    const shopBtn = e.target.closest('[data-sg-shop]');
    if (shopBtn) { haptic('select'); shopWindow(shopBtn); return; }
    if (e.target.closest('[data-sg-replay]')) { replay(); return; }
    const ans = e.target.closest('[data-sg-answer]');
    if (ans) { haptic('select'); answerWager(incoming.find((w) => String(w.id) === ans.dataset.sgAnswer)); return; }
    const cardBtn = e.target.closest('[data-sg-card]');
    if (cardBtn) {
      if (Date.now() - dragEnd < 450) return;   // the click after a drag
      if (st.card) pickCard(null);
      cardWindow(cardBtn.dataset.sgCard, cardBtn);
      return;
    }
    // testers: the practice board back to the start (full moves, the boss's HP as it was)
    if (e.target.closest('[data-sg-reset]')) { haptic('select'); store(mode, null); switchTo(mode); return; }
    const hex = e.target.closest('[data-hex]');
    if (!hex) return;
    const k = hex.dataset.hex;
    if (st.card) { const id = st.card; const arg = st.targets.get(k); pickCard(null); if (arg) playCard(id, arg); return; }
    if (k === S.key(...st.at)) { select(!st.selected); return; }
    if (st.selected && reach.has(k)) { moveTo(k); return; }
    // the Siege: tap a guard to aim your next hit at it, the boss to aim back at him
    if (!war && !st.selected && (st.guards[k] > 0 || k === S.key(...S.BOSS_HEX))) { setTarget(st.guards[k] > 0 && st.target !== k ? k : 'boss'); return; }
    const who = pieces().find((p) => S.key(p.c, p.r) === k && !p.mine && !hidden(p));
    if (who) { haptic('select'); d3?.pulse(who.id); toast(esc(t(who.foe ? 'siege.foeTap' : 'siege.mateTap', { name: who.name })), { icon: `<img src="${icon(who.foe ? 'push' : 'relay')}" alt="" width="20" height="20">`, duration: 2400 }); return; }
    if (st.selected) { select(false); return; }
    const cell = S.cellAt(board, ...k.split(',').map(Number));
    const need = S.TERRAIN_SPORT[cell.terrain];
    toast(esc(`${t(`siege.terrain.${cell.terrain}`)}${need ? ` · ${t(`siege.needs.${need}`)}` : ''}`), { duration: 1800 });
  };
  root.onclick = sgClick;
  root.onpointerdown = cardDown; root.onpointermove = cardMove;
  root.onpointerup = (e) => cardUp(e, false); root.onpointercancel = (e) => cardUp(e, true);
  const noPinch = (e) => { if (e.touches?.length > 1 || e.type === 'gesturestart') e.preventDefault(); };
  const scr = $('.sg-screen');
  scr.addEventListener('touchmove', noPinch, { passive: false });
  scr.addEventListener('gesturestart', noPinch);
  const ro = new ResizeObserver(() => { layout(); d3?.relayout(T); });
  ro.observe(stage.parentElement);
  const timer = setInterval(() => { const c = $('[data-sg-clock]'); if (c) c.textContent = clock(strikeAt - Date.now()); }, 30e3);

  return {
    dispose() {
      gone = true; ro.disconnect(); clearInterval(timer); clearTimeout(introTimer);
      if (real && lastId && !missed.length) seenSet(lastId);
      introStage?.dispose(); introStage = null;
      d3?.dispose(); d3 = null;
    },
  };
}

function clock(ms) {
  const m = Math.max(1, Math.ceil(ms / 60e3));
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
}
