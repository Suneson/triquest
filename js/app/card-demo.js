// card-demo.js: a card's "how it works", played out on a little board in its window (js/app/siege-view.js cardWindow).
//
// Not a video: the Siege's own pieces (your athlete, a teammate, a rival) on the board's own hex tiles, drawn by
// siege3d.js, act the card out in two or three beats, each with a line under it, and loop. So it always shows the
// rules as they are, in your own kit, in the player's language, and weighs nothing to download.
//
// Every scene is written on a strip of 5 columns × 2 rows, laid out like the board (odd columns half a row down),
// so a row is a path: (0,1) (1,1) (2,1) (3,1) (4,1) are each next to the one before.

import { t } from '../core/i18n.js';
import { EASE_OUT, EASE_IN } from '../core/spring.js';
import { prefersReducedMotion } from './effects.js';
import { ALL_OUTFITS, BODY_CLIPS, modelFor, outfitModel, clipsFor, gearFor, skinTint, eyeColour, hairOf } from '../core/wardrobe.js';
import { loadLook } from './wardrobe-view.js';

const ART = 'icons/siege';
const CART = 'icons/siege/cards';
const FACE_Y = { grass: 0.325, road: 0.355, hill: 0.32, water: 0.33, aid: 0.27, arena: 0.333, camp: 0.3, flag: 0.29, fort: 0.333 };
const TILE_ART = { fort: 'fort-home', flag: 'flag' };
const CLUB = '#ffffff';
const FOE = '#ff5a5f';
const HIT = '#6EA8FF';
const COLS = 5;
const ROWS = 2;   // a card's scene; the fights' own (PLAY) have 3

/** The cards with a demo. */
export const DEMO_CARDS = ['sprint', 'shield', 'rally', 'baton', 'aid-drop', 'weak-spot', 'draft-line', 'second-wind', 'ring-entry', 'fort-wall', 'scout', 'shove', 'flag-grab'];
export const hasDemo = (id) => DEMO_CARDS.includes(id);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Each scene: its tiles (grass unless said), who stands where (me, mate, mate2, foe; a guard bot), and its beats.
 * A beat is the line it shows and what happens, given the stage's helpers (`d`).
 */
const SCENES = {
  sprint: {
    cast: { me: [0, 1] },
    tiles: { '1,1': 'road', '2,1': 'road' },
    beats: [
      async (d) => { await d.card('me'); },
      async (d) => { d.lit([[1, 1], [2, 1]]); d.float('me', '−1', 'drop'); await wait(500); await d.hop('me', [[1, 1], [2, 1]], { ms: 170 }); d.unlit(); },
    ],
  },
  shield: {
    cast: { me: [1, 1], mate: [2, 1] },
    beats: [
      async (d) => { await d.card('mate'); d.shield('mate'); },
      async (d) => { await d.strike([2, 1], true); },
    ],
  },
  rally: {
    cast: { me: [2, 1], mate: [1, 1], mate2: [3, 1] },
    guard: [4, 0],
    beats: [
      async (d) => { await d.card('me'); d.play('me', 'victory'); d.ring('me', 2.4); await wait(250); d.pulse('mate'); d.pulse('mate2'); d.float('mate', '+10%'); d.float('mate2', '+10%'); await wait(500); },
      async (d) => { await d.hit('mate2', 110, true); },
    ],
  },
  baton: {
    cast: { me: [1, 1], mate: [3, 1] },
    beats: [
      async (d) => { await d.card('mate'); },
      async (d) => { await d.drops('me', 'mate', 2); d.float('mate', '+2', 'drop'); await wait(300); },
    ],
  },
  'aid-drop': {
    cast: { me: [1, 1], mate: [3, 1] },
    beats: [
      async (d) => { await d.card([2, 0]); d.aid([2, 0]); await wait(400); },
      async (d) => { await d.hop('mate', [[3, 0], [2, 0]]); d.pulse('mate'); d.float('mate', '+', 'aid'); await wait(300); },
    ],
  },
  'weak-spot': {
    cast: { me: [1, 1] },
    guard: [3, 0],
    beats: [
      async (d) => { await d.card('me'); d.float('me', '', 'stance'); await wait(300); },
      async (d) => { await d.hit('me', 150, true); },
    ],
  },
  'draft-line': {
    cast: { me: [2, 1], mate: [1, 1], mate2: [0, 1] },
    guard: [4, 0],
    beats: [
      async (d) => { await d.card('me'); d.float('mate', '×2', 'draft'); d.float('mate2', '×2', 'draft'); await wait(400); },
      async (d) => { d.hit('mate2', 120, true); await wait(260); await d.hit('mate', 120, true); },
    ],
  },
  'second-wind': {
    cast: { me: [2, 1] },
    beats: [
      async (d) => { await d.card('me'); },
      async (d) => { await d.drops(null, 'me', 2); d.float('me', '+2', 'drop'); await wait(300); },
    ],
  },
  'ring-entry': {
    cast: { me: [1, 1] },
    tiles: { '2,1': 'water', '2,0': 'hill', '3,0': 'arena', '3,1': 'arena' },
    beats: [
      async (d) => { await d.card('me'); d.lit([[3, 0]]); await wait(300); },
      async (d) => { await d.hop('me', [[3, 0]], { ms: 620, lift: 1.4 }); d.unlit(); d.play('me', 'victory'); await wait(500); },
    ],
  },
  'fort-wall': {
    cast: { foe: [4, 1] },
    tiles: { '2,0': 'fort' },
    beats: [
      async (d) => { await d.card([2, 0]); d.shield([2, 0]); },
      async (d) => { for (let i = 0; i < 3; i++) { d.hit('foe', 80, false, [2, 0]); await wait(420); } await wait(300); },
    ],
  },
  scout: {
    cast: { me: [1, 1], foe: [4, 0] },
    fog: true,
    beats: [
      async (d) => { await d.card('me'); },
      async (d) => { await d.clearFog([1, 1], 3); d.pulse('foe'); await wait(300); },
    ],
  },
  shove: {
    cast: { me: [1, 1], foe: [2, 1] },
    beats: [
      async (d) => { await d.card('foe'); d.play('me', 'taunt1'); await wait(350); },
      async (d) => { d.flinch('foe'); d.burst('foe', FOE); await d.hop('foe', [[3, 1]], { ms: 300, lift: 0.3 }); },
    ],
  },
  'flag-grab': {
    cast: { me: [1, 1], foe: [2, 1] },
    tiles: { '2,1': 'flag' },
    beats: [
      async (d) => { await d.card([2, 1]); },
      async (d) => { d.hop('foe', [[3, 1]], { ms: 300, lift: 0.3 }); d.flinch('foe'); await d.hop('me', [[2, 1]], { ms: 300 }); d.play('me', 'victory'); await wait(400); },
    ],
  },
};

/**
 * The two fights in four beats (the rules window's video, siege-view.js): up the board, as on the real one.
 * Keep them to the real rules (js/core/siege.js): drops pay for hexes and cards, the workout itself is the hit.
 */
const PLAY = {
  siege: {
    rows: 3, pad: 1.42, hold: 1500, boss: [2, 0], hp: [2, 0],
    cast: { me: [0, 2], mate: [4, 2] },
    tiles: { '2,0': 'arena' },
    beats: [
      async (d) => { d.play('me', 'run'); d.play('mate', 'run'); await wait(700); await d.drops(null, 'me', 3); d.float('me', '+3', 'drop'); await wait(400); },
      async (d) => { d.lit([[1, 1]]); d.float('me', '−1', 'drop'); await wait(450); await d.hop('me', [[1, 1]]); d.unlit(); await wait(250); await d.card('me', 'rally'); d.float('me', '+10%'); await wait(300); },
      async (d) => { d.lit([[2, 1]]); d.float('me', '−1', 'drop'); await wait(350); await d.hop('me', [[2, 1]]); d.unlit(); d.pulse('me'); d.ring('me', 2); d.float('me', '+20%', 'depth'); await wait(500); },
      async (d) => { d.play('me', 'taunt1'); await d.hit('me', 13, true, 'boss'); d.hp(0.45); d.flinch('boss'); await wait(350); await d.hit('mate', 8, false, 'boss'); d.hp(0); d.flinch('boss'); await wait(300); d.play('me', 'victory'); d.play('mate', 'victory'); await wait(700); },
    ],
  },
  war: {
    rows: 3, pad: 1.42, hold: 1500, fort: [2, 0], hp: [2, 0],
    cast: { me: [0, 2], mate: [4, 2], foe: [3, 0] },
    tiles: { '2,0': 'fort-away', '2,1': 'flag' },
    fog: (c, r) => r < 1 || (r === 1 && c % 2 === 0),
    beats: [
      async (d) => { d.play('me', 'run'); d.play('mate', 'run'); await wait(700); await d.drops(null, 'me', 3); d.float('me', '+3', 'drop'); await wait(400); },
      async (d) => { d.lit([[1, 1]]); d.float('me', '−1', 'drop'); await wait(350); await d.hop('me', [[1, 1]]); d.unlit(); await d.clearFog([1, 1], 3); d.pulse('foe'); await wait(300); },
      async (d) => { d.lit([[2, 1]]); d.float('me', '−1', 'drop'); await wait(350); await d.hop('me', [[2, 1]]); d.unlit(); d.ring('me', 2.4); d.float('me', '+8%', 'flag'); d.pulse('mate'); d.float('mate', '+8%', 'flag'); await wait(500); },
      async (d) => { d.play('me', 'taunt1'); await d.hit('me', 12, true, [2, 0]); d.hp(0.45); await wait(350); await d.hit('mate', 8, false, [2, 0]); d.hp(0); d.burst([2, 0], FOE); await wait(300); d.play('me', 'victory'); d.play('mate', 'victory'); await wait(700); },
    ],
  },
};

/** Play a fight's four steps ('siege' | 'war') in `host`. `boss`: this week's. `onStep(i)`: the step now playing. */
export const mountPlayDemo = (host, mode, { boss = null, onStep = null } = {}) => mountScene(host, PLAY[mode], { lines: `siege.play.${mode}`, boss, onStep });

/**
 * Play card `id`'s demo in `host` (an empty element, as wide as the window). Returns { dispose }, or null when
 * there's no scene for it or the device moves nothing (reduced motion: the window's text says it all).
 */
export const mountCardDemo = (host, id) => mountScene(host, SCENES[id], { id, lines: `siege.cards.demo.${id}` });

function mountScene(host, scene, { id = null, lines, boss = null, onStep = null }) {
  if (!scene || prefersReducedMotion() || document.body.classList.contains('rm')) return null;
  const beats = scene.beats.map((_, i) => t(`${lines}.${i}`));
  const w = Math.max(240, Math.min(380, host.clientWidth || 320));
  const T = w / 4; const RS = T * 0.62; const PAD = T * (scene.pad || 0.8); const rows = scene.rows || ROWS;
  const H = PAD + (rows - 1) * RS + RS / 2 + T * 0.42;
  const centre = (c, r) => [c * 0.75 * T + T / 2, PAD + r * RS + (c % 2) * RS / 2];
  const terrain = (c, r) => scene.tiles?.[`${c},${r}`] || 'grass';
  const fogged = (c, r) => (typeof scene.fog === 'function' ? scene.fog(c, r) : !!scene.fog);
  const tiles = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) tiles.push([c, r]);
  host.innerHTML = `<div class="cd-stage" style="width:${w}px;height:${H}px;--tile:${T}px">
      ${tiles.map(([c, r]) => {
    const tr = terrain(c, r); const [x, y] = centre(c, r);
    return `<span class="sg-tile cd-tile${fogged(c, r) ? ' is-fog' : ''}" data-cd-tile="${c},${r}" style="left:${x - T / 2}px;top:${y - (FACE_Y[tr] || 0.33) * T}px;z-index:${Math.round(y)}"><img src="${ART}/hex-${TILE_ART[tr] || tr}.webp" alt="" draggable="false" decoding="async">${scene.fog ? `<img class="sg-cloud" src="${ART}/mark-fog.webp" alt="" draggable="false">` : ''}</span>`;
  }).join('')}
      <div class="sg-fx cd-fx"></div>
    </div>
    <div class="cd-cap"><span class="cd-step data-num"></span><span class="cd-line"></span></div>`;
  const stage = host.querySelector('.cd-stage');
  const fx = host.querySelector('.cd-fx');
  const step = host.querySelector('.cd-step');
  const line = host.querySelector('.cd-line');
  let d3 = null; let gone = false;
  const at = {};   // where each piece stands now: [c, r]
  const marks = [];

  // ---- the helpers a beat uses ----
  const pt = (who) => (Array.isArray(who) ? centre(...who) : centre(...at[who]));
  const chest = (who) => (Array.isArray(who) ? (([x, y]) => [x, y - T * 0.15])(centre(...who)) : d3?.chest(who) || (([x, y]) => [x, y - T * 0.45])(pt(who)));
  const el = (tag, cls, css = {}) => { const e = document.createElement(tag); e.className = cls; Object.assign(e.style, css); fx.append(e); return e; };
  const img = (src, cls, [x, y], size) => { const e = el('img', cls, { left: `${x}px`, top: `${y}px`, width: `${size}px` }); e.src = src; e.alt = ''; return e; };
  const burst = (who, colour = CLUB) => {
    const [x, y] = chest(who);
    const ring = el('i', 'sg-ring', { left: `${x}px`, top: `${y}px` }); ring.style.setProperty('--c', colour);
    ring.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.5)', opacity: 0 }], { duration: 420, easing: EASE_OUT, fill: 'forwards' }).finished.then(() => ring.remove());
  };
  const d = {
    /** The card flies up from the bottom and lands on a piece or a hex. */
    async card(who, cid = id) {
      const [x, y] = Array.isArray(who) ? centre(...who) : chest(who);
      const c = img(`${CART}/card-${cid}.webp`, 'cd-card', [w / 2, H + T * 0.4], T * 0.62);
      await c.animate([
        { transform: 'translate(-50%,-50%) scale(1) rotate(-8deg)', opacity: 0 },
        { transform: 'translate(-50%,-50%) scale(1.08) rotate(-4deg)', opacity: 1, offset: 0.25 },
        { transform: `translate(calc(-50% + ${x - w / 2}px), calc(-50% + ${y - H - T * 0.4}px)) scale(.35) rotate(0deg)`, opacity: 0.9 },
      ], { duration: 620, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' }).finished;
      c.remove();
      burst(who, Array.isArray(who) || who !== 'foe' ? CLUB : FOE);
      if (!Array.isArray(who)) d3?.pulse(who);
      await wait(260);
    },
    hop: (who, path, o) => { at[who] = path[path.length - 1]; return d3 ? d3.hop(who, path.map((p) => centre(...p)), o) : wait(300); },
    play: (who, clip) => d3?.play(who, clip),
    pulse: (who) => d3?.pulse(who),
    flinch: (who) => d3?.flinch(who),
    burst,
    ring(who, scale) {
      const [x, y] = pt(who);
      const r = el('i', 'sg-ring', { left: `${x}px`, top: `${y}px` }); r.style.setProperty('--c', '#FFE08A');
      r.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(-50%,-50%) scale(${scale})`, opacity: 0 }], { duration: 700, easing: EASE_OUT, fill: 'forwards' }).finished.then(() => r.remove());
    },
    /** A word (and maybe an icon) rising over a piece. */
    float(who, text, ico = null) {
      const [x, y] = chest(who);
      const b = el('b', 'cd-float data-num', { left: `${x}px`, top: `${y - T * 0.35}px` });
      b.innerHTML = `${ico ? `<img src="${ico === 'drop' ? `${CART}/drop.webp` : `${ART}/icon-${ico}.webp`}" alt="">` : ''}${text}`;
      b.animate([{ transform: 'translate(-50%,0) scale(.5)', opacity: 0 }, { transform: 'translate(-50%,-10px) scale(1.1)', opacity: 1, offset: 0.2 }, { transform: 'translate(-50%,-18px) scale(1)', opacity: 1, offset: 0.75 }, { transform: 'translate(-50%,-30px) scale(1)', opacity: 0 }],
        { duration: 1500, easing: 'linear', fill: 'forwards' }).finished.then(() => b.remove());
    },
    lit(list) { for (const [c, r] of list) stage.querySelector(`[data-cd-tile="${c},${r}"]`)?.classList.add('is-reach'); },
    unlit() { stage.querySelectorAll('.is-reach').forEach((e) => e.classList.remove('is-reach')); },
    shield(who) {
      const [x, y] = Array.isArray(who) ? centre(...who) : pt(who);
      const s = img(`${ART}/fx-shield.webp`, 'cd-shield', [x, y - T * 0.32], T * 0.95);
      marks.push(s);
      s.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.1)', opacity: 0.95, offset: 0.7 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0.85 }], { duration: 420, easing: EASE_OUT, fill: 'forwards' });
      return wait(450);
    },
    /** Tonight's strike falls on a hex; a shield sends it off. */
    async strike(hex, blocked) {
      const [x, y] = centre(...hex);
      const m = img(`${ART}/mark-strike.webp`, 'cd-strike', [x, y], T * 0.9);
      await m.animate([{ transform: `translate(-50%,-50%) translateY(${-T * 2}px)`, opacity: 0 }, { transform: 'translate(-50%,-50%)', opacity: 1 }], { duration: 380, easing: EASE_IN, fill: 'forwards' }).finished;
      if (blocked) {
        burst(hex, '#9fd0ff');
        await m.animate([{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: `translate(-50%,-50%) translate(${T * 0.9}px, ${-T * 1.2}px) rotate(40deg) scale(.6)`, opacity: 0 }], { duration: 480, easing: EASE_OUT, fill: 'forwards' }).finished;
      }
      m.remove();
      await wait(200);
    },
    /** Drops fly from one piece to another (`from` null: down from the sky). */
    async drops(from, to, n) {
      const b = chest(to);
      const a = from ? chest(from) : [b[0], -T * 0.4];
      await Promise.all(Array.from({ length: n }, (_, i) => {
        const e = img(`${CART}/drop.webp`, 'cd-drop', a, T * 0.3);
        const apex = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - T * 0.8];
        return e.animate([
          { transform: 'translate(-50%,-50%) scale(.4)', left: `${a[0]}px`, top: `${a[1]}px` },
          { transform: 'translate(-50%,-50%) scale(1.1)', left: `${apex[0]}px`, top: `${apex[1]}px`, offset: 0.5 },
          { transform: 'translate(-50%,-50%) scale(.7)', left: `${b[0]}px`, top: `${b[1]}px` },
        ], { duration: 640, delay: i * 140, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }).finished.then(() => e.remove());
      }));
      d3?.pulse(to);
    },
    aid(hex) {
      const [x, y] = centre(...hex);
      const m = img(`${ART}/icon-aid.webp`, 'cd-aid', [x, y - T * 0.2], T * 0.5);
      marks.push(m);
      m.animate([{ transform: `translate(-50%,-50%) translateY(${-T * 1.5}px)`, opacity: 0 }, { transform: 'translate(-50%,-50%)', opacity: 1 }], { duration: 420, easing: EASE_IN, fill: 'forwards' });
    },
    /** A hit: a ball arcs from the piece to the guard (or `to`), and a number comes off it. */
    async hit(who, n, big, to = null) {
      const a = chest(who); const target = to || scene.guard;
      const b = Array.isArray(target) ? (([x, y]) => [x, y - T * 0.35])(centre(...target)) : chest(target);
      const colour = who === 'foe' ? FOE : HIT;
      const o = el('span', 'sg-orb', {}); o.style.setProperty('--c', colour); o.style.setProperty('--s', big ? '1.4' : '1');
      const apex = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - T * 1.1];
      await o.animate([
        { transform: `translate(${a[0]}px, ${a[1]}px) translate(-50%,-50%)` },
        { transform: `translate(${apex[0]}px, ${apex[1]}px) translate(-50%,-50%)`, offset: 0.5 },
        { transform: `translate(${b[0]}px, ${b[1]}px) translate(-50%,-50%)` },
      ], { duration: 520, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }).finished;
      o.remove();
      burst(target, colour);
      const num = el('b', `sg-num data-num${big ? ' is-capped' : ''}`, { left: `${b[0]}px`, top: `${b[1] - T * 0.3}px` });
      num.textContent = `−${n}`;
      num.animate([{ transform: 'translate(-50%,0) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-14px) scale(1.15)', opacity: 1, offset: 0.25 }, { transform: 'translate(-50%,-30px) scale(1)', opacity: 0 }], { duration: 1100, easing: EASE_OUT, fill: 'forwards' }).finished.then(() => num.remove());
    },
    /** What's left of the boss's or the fort's HP (0 to 1). */
    hp(k) { const b = stage.querySelector('.cd-hp i'); if (b) b.style.transform = `scaleX(${k})`; },
    /** The fog lifts hex by hex out to `reach` round a hex. */
    async clearFog([c0, r0], reach) {
      const dist = ([c, r]) => { // odd-q offset to cube
        const cube = (c1, r1) => { const x = c1; const z = r1 - (c1 - (c1 & 1)) / 2; return [x, -x - z, z]; };
        const [a1, b1, c1] = cube(c, r); const [a2, b2, c2] = cube(c0, r0);
        return Math.max(Math.abs(a1 - a2), Math.abs(b1 - b2), Math.abs(c1 - c2));
      };
      for (let k = 0; k <= reach; k++) {
        stage.querySelectorAll('[data-cd-tile]').forEach((e) => { if (dist(e.dataset.cdTile.split(',').map(Number)) === k) e.classList.remove('is-fog'); });
        await wait(220);
      }
      if (d3) for (const who of Object.keys(at)) d3.show(who, true);
    },
  };

  // ---- the loop: the beats in turn, then everything back where it started ----
  const reset = async () => {
    for (const m of marks.splice(0)) m.remove();
    fx.querySelectorAll('.cd-float, .sg-num').forEach((e) => e.remove());
    d.unlit();
    d.hp(1);
    if (scene.fog) stage.querySelectorAll('[data-cd-tile]').forEach((e) => e.classList.toggle('is-fog', fogged(...e.dataset.cdTile.split(',').map(Number))));
    for (const [who, home] of Object.entries(scene.cast)) {
      if (String(at[who]) !== String(home)) { at[who] = home; await d3?.hop(who, [centre(...home)], { ms: 1, lift: 0, squash: 0 }); }
      if (scene.fog && who === 'foe') d3?.show(who, false);
    }
  };
  const run = async () => {
    await ready;
    await wait(700);   // the figures' models a moment to come in
    while (!gone) {
      for (let i = 0; i < scene.beats.length && !gone; i++) {
        if (!host.isConnected) { stop(); return; }   // its screen closed without a word
        step.textContent = String(i + 1);
        onStep?.(i);
        line.textContent = beats[i];
        line.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: EASE_OUT });
        await scene.beats[i](d);
        await wait(scene.hold || 900);
      }
      if (gone) return;
      stage.animate([{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }], { duration: 700, easing: 'ease-in-out' });
      await wait(320);
      await reset();
      await wait(600);
    }
  };

  if (scene.hp) {
    const [x, y] = centre(...scene.hp);
    const b = el('span', 'cd-hp', { left: `${x}px`, top: `${Math.max(4, y - T * 1.36)}px`, width: `${T * 0.95}px` });
    b.innerHTML = '<i></i>';
  }
  // the guard bot (a picture, as on the board)
  if (scene.guard) {
    const [x, y] = centre(...scene.guard);
    const g = img(`${ART}/guard-bot.webp`, 'cd-guard', [x, y - T * 0.22], T * 0.66);
    g.style.zIndex = '1';
  }
  // the pieces: you in your own kit, the others in a plain one
  const ready = import('./siege3d.js').then(({ mountSiege3d }) => mountSiege3d(stage, { tile: T })).then((v) => {
    if (gone) { v?.dispose(); return; }
    d3 = v;
    if (!d3) return;
    const prop = (n, hex, width) => d3.addProp(n, { url: `models/siege/${n}.glb`, at: centre(...hex), width: T * width }).catch(() => 0);
    if (scene.fort) prop('fort-red', scene.fort, 0.82);
    if (scene.boss && boss) {
      at.boss = scene.boss;
      prop('boss-arena', scene.boss, 0.86).then((raise) => { if (!gone) d3.add('boss', { at: centre(...scene.boss), model: boss.model, clips: boss.clips, scale: 1.3, base: false, raise, face: 0 }); });
    }
    const look = loadLook();
    const SKIN = { mate: 'tan', mate2: 'deep', foe: 'light' };
    const HAIR = { mate: 'black', mate2: 'brown', foe: 'blonde' };
    const KIT = { mate: 'road-racer', mate2: 'sky-club', foe: 'storm-shell' };
    for (const [who, home] of Object.entries(scene.cast)) {
      at[who] = home;
      if (who === 'me') {
        d3.add('me', { at: centre(...home), model: modelFor(look, ALL_OUTFITS), clips: clipsFor(look), gear: gearFor(look, ALL_OUTFITS), ring: CLUB, hair: hairOf(look), tint: { skin: skinTint(look.skin), eye: eyeColour(look.eyes) } });
      } else {
        const lk = { body: who === 'mate' ? 'female' : 'male', outfit: KIT[who], gear: {}, hairColour: HAIR[who] };
        d3.add(who, { at: centre(...home), model: outfitModel(lk.outfit, lk) || modelFor(lk, ALL_OUTFITS), clips: BODY_CLIPS[lk.body], gear: gearFor(lk, ALL_OUTFITS), ring: who === 'foe' ? FOE : CLUB, hair: hairOf(lk), tint: { skin: skinTint(SKIN[who]), eye: eyeColour('brown') }, hidden: scene.fog && who === 'foe' });
      }
    }
  }).catch(() => { /* no 3D: the beats still play their marks and lines */ });
  run();

  function stop() { gone = true; d3?.dispose(); d3 = null; host.innerHTML = ''; }
  return { dispose: stop };
}
