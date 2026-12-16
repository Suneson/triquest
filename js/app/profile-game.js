// profile-game.js — the Profile tab as a full-screen, level-reactive game scene
// for each sport. Cycling stacks three layers (background / platform / animated
// character); Run, Gym and Swim frame a single still on its own edge colours and
// add code-driven motion (clouds, leaves, light, water) from the scene manifest
// in core/scenes.js. The avatar opens the full-screen Fitness hub (activity
// calendar, trend, strain, cardio drill-down).

import { isDemo, DEMO_ME } from './demo.js';
import { profileFlair } from './flair-view.js';
import { stageHtml, mountStage, guestLook, bestRank, levelsCard, ranksBlock, winsCard, openLobbyPicker, openCountryPicker } from './lobby-view.js';
import { myLobby, refreshMyLobby, playerCard, shareLook } from './lobby-state.js';
import { playerMenu, wirePlayerMenu, isBlocked } from './safety.js';
import { loadLook, ownedIds } from './wardrobe-view.js';
import { trophiesWon } from './showcase-state.js';
import { featAwards } from './feats-state.js';
import { sportProgress, levelFromTotalXp } from '../core/scoring.js';
import { computeStreaks } from '../core/streaks.js';
import { BADGES, evaluateBadges } from '../core/badges.js';
import { sessionLoad, acwr, weekHours } from '../core/load.js';
import { svg } from '../core/icons.js';
import { rollNum } from './motion.js';
import { esc, mondayOf, meter, stillCorners } from './ui.js';
import { sceneFor, backdropCss, timeOfDay, scenePropsFor } from '../core/scenes.js';
import { quadrantLevel } from '../core/workshop.js';
import { addDays, parseISO, shortLabel, todayISO } from '../core/dates.js';
import { currentUser } from './auth.js';
import * as store from './store.js';
import { PAD, snap, wavePath, stepBand, telemetryGrid, square, blockBars } from './pixel-chart.js';
import { recordsShelfHtml, wireRecords, gymCardHtml, wireGymCard } from './gym-history.js';
import { friendButton, wireFriendButton } from './chat.js';
import { onSwipe, nextSport } from './swipe.js';
import { openLayer, closeLayer } from './nav.js';
import { sheetHead } from './sheet.js';
import { langToggle } from './lang-toggle.js';
import { t, tList, fmtDate, fmtNum } from '../core/i18n.js';
import { planTitle } from '../core/plan-i18n.js';
import { DISCIPLINES } from '../core/disciplines.js';
import { gelChip } from './gel-chip.js';
import { resourceBars } from './gear-view.js';
import { kitSprite, featItemById } from '../core/gear.js';
import { gearState, gearEnabled, unseenFinished, sportLevelOf } from './gear-state.js';
import { trophyBoard } from './feats-view.js';
import { ownsFeatItem } from './feats-state.js';
import { myRanked } from './challenges-state.js';
import { clubState, clubsEnabled, refreshClub } from './clubs-state.js';

// Circular avatar slot: uploaded photo if set, otherwise the initial letter.
function avatarInner(ctx, initial) {
  const src = ctx?.settings?.avatar;
  return src ? `<img src="${esc(src)}" alt="">` : initial;
}

function athleteName() {
  const u = currentUser?.();
  return (u?.user_metadata?.display_name || u?.email?.split('@')[0] || t('pg.athlete')).trim();
}

// ---- scene overlays (code-driven motion on top of the art) --------------------
// Everything is positioned in % of the stage, so it scales with the art. All
// motion is CSS with steps() timing; CSS removes it under reduced motion.

const pct = (v) => `${Math.round(v * 100) / 100}%`;
const boxStyle = (b) => `--x:${pct(b.x)};--y:${pct(b.y)};--w:${pct(b.w)};--h:${pct(b.h)}`;
// tiny deterministic jitter so overlays don't march in lockstep
const jitter = (i, n) => ((i * 7919 + n * 104729) % 1000) / 1000;

function cloudsFx(box) {
  return [0, 1, 2].map((i) => {
    const dur = 48 + i * 17;
    return `<span class="fx-cloud" style="--y:${pct(box.y + (box.h - 4) * jitter(i, 3))};--dur:${dur}s;--steps:${dur * 3};--delay:-${Math.round(dur * jitter(i, 5))}s"><i></i><i></i><i></i></span>`;
  }).join('');
}

function leavesFx(leaves) {
  let out = '';
  leaves.from.forEach((tree, ti) => {
    for (let i = 0; i < 4; i++) {
      const dur = 6 + Math.round(jitter(i, ti + 11) * 4);
      out += `<span class="fx-leaf" style="--leaf:${leaves.color};--x:${pct(tree.x + tree.w * jitter(i, ti))};--y:${pct(tree.y + tree.h * jitter(i, ti + 7))};--dur:${dur}s;--steps:${dur * 2};--delay:-${(dur * jitter(i, ti + 3)).toFixed(1)}s"></span>`;
    }
  });
  return out;
}

function glowFx(boxes, dust) {
  let out = boxes.map((b, i) => `<span class="fx-glow" style="${boxStyle(b)};--delay:-${(i * 0.8).toFixed(1)}s"></span>`).join('');
  (dust || []).forEach((b, bi) => {
    for (let i = 0; i < 2; i++) {
      const dur = 4 + Math.round(jitter(i, bi) * 3);
      out += `<span class="fx-dust" style="--x:${pct(b.x + b.w * (0.25 + 0.5 * jitter(i, bi + 5)))};--y:${pct(b.y + b.h * 0.2)};--dur:${dur}s;--steps:${dur * 3};--delay:-${(dur * jitter(i, bi + 9)).toFixed(1)}s"></span>`;
    }
  });
  return out;
}

// night sky: a dozen 1-art-pixel stars that twinkle in steps, only where the
// scene has open sky (the run track's cloud band, the top of the bike world)
function starsFx(box) {
  return Array.from({ length: 12 }, (_, i) => {
    const big = i % 4 === 0;
    return `<span class="fx-star${big ? ' big' : ''}" style="--x:${pct(box.x + box.w * jitter(i, 21))};--y:${pct(box.y + box.h * jitter(i, 33))};--delay:-${(4 * jitter(i, 41)).toFixed(1)}s"></span>`;
  }).join('');
}

function sceneFx(fx = {}, tod = 'day') {
  let out = '';
  if (tod === 'night' && fx.clouds) out += starsFx(fx.clouds);
  if (fx.clouds) out += cloudsFx(fx.clouds);
  if (fx.leaves) out += leavesFx(fx.leaves);
  if (fx.clock) out += `<span class="fx-clock" style="${boxStyle(fx.clock)}"></span>`;
  if (fx.glow) out += glowFx(fx.glow, fx.dust);
  if (fx.shimmer) out += `<span class="fx-shimmer" style="--poly:polygon(${fx.shimmer.map(([x, y]) => `${x}% ${y}%`).join(', ')})"></span>`;
  if (fx.ripples) out += [0, 1].map((i) => `<span class="fx-ripple" style="--x:${pct(fx.ripples.x)};--y:${pct(fx.ripples.y)};--delay:-${i * 1.2}s"></span>`).join('');
  return out;
}

// ---- props you built (docs/LOOP.md §2) -------------------------------------------
// Drawn over the art by the scene's anchors: 'back' ones under the athlete
// layer, 'front' ones over it, both under the time-of-day tint so they're lit
// like the rest of the scene. Floodlights glow from dusk.
export function propsHtml(sport, tod) {
  const owned = new Set(gearState().inventory.map((r) => r.item_id));
  // rare props (built from blueprints) stand in the scene like the rest
  const mine = scenePropsFor(sport).filter((p) => owned.has(p.id));
  const one = (p) => `<img class="pg-prop" src="${esc(p.art)}" width="128" height="128" alt="" aria-hidden="true" loading="lazy"
      style="--x:${pct(p.anchor.x)};--y:${pct(p.anchor.y)};--w:${pct(p.anchor.w)}">`;
  const lit = tod === 'dusk' || tod === 'night';
  return {
    back: mine.filter((p) => p.z === 'back').map(one).join(''),
    front: mine.filter((p) => p.z === 'front').map(one).join(''),
    glow: lit ? mine.filter((p) => p.glow).map((p) => `<i class="pg-prop-glow" aria-hidden="true" style="--x:${pct(p.anchor.x)};--y:${pct(p.anchor.y)};--w:${pct(p.anchor.w)}"></i>`).join('') : '',
  };
}

function stillStage(scene, tod, board = '', props = { back: '', front: '', glow: '' }) {
  const e = scene.entry;
  const corners = stillCorners(e);
  return `<div class="pg-stage-wrap"><div class="pg-stage" style="--ar:${e.w} / ${e.h};--bands:${backdropCss(e.backdrop)}">
    <div class="pg-art">
      ${e.plate && e.char
        ? `<img class="pg-still-img" src="${esc(e.plate)}" width="${e.w}" height="${e.h}" fetchpriority="high" alt="${esc(t('pg.sceneAlt', { sport: scene.label, n: scene.artLevel }))}">
      ${props.back}<img class="pg-still-img pg-still-char" src="${esc(e.char)}" width="${e.w}" height="${e.h}" alt="" aria-hidden="true">`
        : `<img class="pg-still-img" src="${esc(e.src)}" width="${e.w}" height="${e.h}" fetchpriority="high" alt="${esc(t('pg.sceneAlt', { sport: scene.label, n: scene.artLevel }))}">${props.back}`}
      ${props.front}
      <div class="pg-tod" aria-hidden="true"></div>
      ${props.glow}
      <div class="pg-fx" aria-hidden="true">${sceneFx(e.fx, tod)}</div>
      ${corners}
      ${board}
    </div>
  </div></div>`;
}

function layeredWorld(scene, tod, kit = null, board = '', props = { back: '', front: '', glow: '' }) {
  const e = scene.entry;
  return `<div class="pg-world">
      <img class="pg-layer pg-bg" src="${esc(e.bg)}" alt="" aria-hidden="true">
      <img class="pg-layer pg-platform" src="${esc(e.platform)}" alt="" aria-hidden="true">
      ${props.back}
      <img class="pg-char" src="${esc(kitSprite(e.char, kit))}" alt=""${esc(t('pg.charAlt', { sport: scene.label, n: scene.artLevel }))}">
      ${props.front}
      <div class="pg-tod" aria-hidden="true"></div>
      ${props.glow}
      ${tod === 'night' ? `<div class="pg-fx" aria-hidden="true">${starsFx({ x: 4, y: 3, w: 92, h: 22 })}</div>` : ''}
      ${board}
    </div>`;
}

// ---- main full-screen view --------------------------------------------------

// The screen above / below the stage takes the first / last edge band.
function edgeColor(bd, which) {
  const cols = (bd.bands || '').match(/.{6}/g);
  if (!cols) return which === 0 ? bd.top : bd.bottom;
  return `#${which === 0 ? cols[0] : cols[cols.length - 1]}`;
}

// [sport, label key under sport.*]
export const SWITCH = [['bike', 'cycling'], ['swim', 'swim'], ['run', 'run'], ['gym', 'gym']];
export const SPORT_ORDER = SWITCH.map(([s]) => s);

/**
 * One sport's scene, switcher and level HUD. Your own Profile tab shows it
 * full screen; another athlete's profile embeds it (`embed`) above their stats,
 * with their levels and a read-only HUD.
 */
function sceneScreen({ sport, p, action, avatarBtn = '', embed = false, slide = '', gearXp = 0, kit = null, extras = '', lead = '' }) {
  // the scenery follows the highest level reached, so a prestige reset keeps it (docs/LOOP.md §4.3)
  const art = p.artLevel ?? p.level;
  const scene = sceneFor(sport, art) || sceneFor('bike', art);
  const still = scene.kind === 'still';
  // lighting follows the viewer's local clock: dawn, day, dusk, night
  const tod = timeOfDay(new Date().getHours());
  const indoor = scene.sport === 'gym' || scene.sport === 'swim';
  const bd = still ? `--bd-top:${edgeColor(scene.entry.backdrop, 0)};--bd-bot:${edgeColor(scene.entry.backdrop, -1)}` : '';
  const key = embed ? `ap-${scene.sport}` : scene.sport;
  // your own scene carries the trophy board (another athlete's doesn't)
  const board = embed ? '' : trophyBoard(scene.sport, scene.board);
  // and what you've built in it
  const props = embed ? undefined : propsHtml(scene.sport, tod);

  const sportBtn = ([s, key]) => {
    const label = t(`sport.${key}`);
    const on = s === scene.sport;
    return `<button class="pg-sport ${on ? 'active' : ''}" data-action="${action}" data-sport="${s}"${on ? ' aria-current="true"' : ''}>
       ${svg(s)}<span>${label}</span></button>`;
  };
  const lvl = `LVL ${rollNum(p.level, `lvl-${key}`)}${p.stars ? `<span class="lvl-stars" aria-hidden="true">${'★'.repeat(p.stars)}</span>` : ''}`;

  return `
  <section class="pg-screen ${still ? 'pg-still' : ''} tod-${tod}${indoor ? ' indoor' : ''}${embed ? ' pg-embed' : ''}" style="${bd}" data-pg-swipe>
    <div class="pg-scene ${slide ? `pg-slide-${slide}` : ''}">${still ? stillStage(scene, tod, board, props) : layeredWorld(scene, tod, kit, board, props)}</div>
    ${extras}

    <div class="pg-topbar">
      ${lead}
      <div class="pg-sports" role="group" aria-label="${t('pg.sportGroup')}">${SWITCH.map(sportBtn).join('')}</div>
      ${avatarBtn}
    </div>

    <div class="pg-hud">
      <div class="pg-hud-top">
        <span class="pg-sport-name">${svg(scene.sport, `tint-${scene.sport}`)} ${esc(scene.label)}</span>
        ${embed ? '' : gelChip(undefined, { cls: 'in-hud' })}
        ${embed
          ? `<span class="lvl-chip" aria-label="${t('pg.levelN', { n: p.level })}">${lvl}</span>`
          : `<button class="lvl-chip is-hero" data-action="open-sport-levels" data-sport="${scene.sport}" aria-label="${t('pg.levelSeeAll', { n: p.level })}">${lvl}</button>`}
      </div>
      ${meter(p.progress, { segments: 20, label: t('pg.toLevel', { pct: Math.round(p.progress * 100), n: p.level + 1 }), key: `hud-${key}` })}
      <div class="pg-xptext">${t('pg.xpLine', { into: rollNum(p.into, `into-${key}`), span: fmtNum(p.span), toNext: rollNum(p.toNext, `next-${key}`), next: p.level + 1 })}</div>
      ${gearXp > 0 ? `<div class="pg-xpgear">${svg('wrench')} ${t('pg.xpGear', { n: fmtNum(gearXp) })}</div>` : ''}
    </div>
  </section>`;
}

/** The round avatar that opens the Fitness hub (the scene and the base both carry it). */
export function avatarButton(ctx) {
  const initial = esc((athleteName() || 'A').charAt(0).toUpperCase());
  return `<button class="pg-avatar" data-action="pg-profile" aria-label="${t('pg.openProfile')}">${avatarInner(ctx, initial)}</button>`;
}

export function renderProfileGame(ctx, sport = 'bike', slide = '') {
  // your own levels count gear and gels (docs/GEAR.md); the HUD says how much of it is gear.
  // A prestige reset counts the level from the reset; the stars ride on the level chip.
  const boosted = ctx.boost?.sportXp?.[sport];
  const p = sportLevelOf(sport, boosted ?? sportProgress(ctx.workouts, sport).totalXp);
  return sceneScreen({
    sport,
    p,
    action: 'pg-sport',
    slide,
    gearXp: boosted == null ? 0 : boosted - (ctx.boost.sportBase[sport] || 0),
    avatarBtn: avatarButton(ctx),
    // back to the home base (the system back does the same)
    lead: `<button class="pg-home" data-action="pg-base" aria-label="${esc(t('loop.base.back'))}">${svg('home')}</button>`,
    // the kit you wear shows on the character where a recoloured sprite exists
    kit: ownedKit(ctx.settings?.kit),
    // coins and carbs top right; the inventory bottom left and the shop bottom right of the scene
    extras: `${resourceBars(ctx.workouts, { cls: 'on-scene' })}
      <button class="pg-scene-btn is-inv" data-action="open-inventory" aria-label="${t('gear.openInventory')}"><img src="icons/Pixelart/GEAR/btn-inventory.png" width="128" height="128" alt=""></button>
      ${quadPlate(sport)}
      ${shopButton()}`,
  });
}

// the shop button, with a dot when something in the workshop has finished since you looked
function shopButton() {
  const ready = unseenFinished().length;
  const label = ready ? `${t('gear.openShop')}. ${t('loop.ws.readyN', { n: ready })}` : t('gear.openShop');
  return `<button class="pg-scene-btn is-shop" data-action="open-gear" aria-label="${esc(label)}"><img src="icons/Pixelart/GEAR/btn-shop.png" width="128" height="128" alt="">${ready ? `<i class="pg-dot data-num" aria-hidden="true">${ready}</i>` : ''}</button>`;
}

// the quadrant's level: what you've built here, not your XP (docs/LOOP.md §2.3)
function quadPlate(sport) {
  if (!gearEnabled()) return '';
  const q = quadrantLevel(sport, gearState().inventory);
  return `<button class="pg-quad" data-action="open-base" data-sport="${sport}" aria-label="${esc(t('loop.quad.aria', { name: t(`loop.quad.${sport}`), n: q.level }))}">
    <span>${esc(t(`loop.quad.${sport}`))}</span><b class="data-num">${t('loop.quad.lv', { n: q.level })}</b></button>`;
}

// a kit you bought, or a feat kit you won that the rider can wear
const ownedKit = (id) => (id && (gearState().inventory.some((r) => r.item_id === id)
  || (featItemById(id)?.wearable && ownsFeatItem(id))) ? id : null);

// ---- decluttered avatar modal (core stats only) -----------------------------

function accountAge(ctx) {
  const u = currentUser?.();
  const dates = [u?.created_at, ...ctx.workouts.map((w) => w.date)].filter(Boolean).sort();
  if (!dates.length) return t('pg.ageNew');
  const start = new Date(dates[0]);
  const days = Math.max(0, Math.floor((Date.now() - start.getTime()) / 86400000));
  if (days < 1) return t('pg.ageNew');
  if (days < 31) return t('pg.ageDays', { n: days });
  if (days < 365) return t('pg.ageMonths', { n: Math.round(days / 30) });
  return t('pg.ageYears', { n: fmtNum(days / 365, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) });
}

// ---- full-screen Fitness & Cardio performance hub ---------------------------

// Per-day completed minutes + TRIMP-like load for the last n days (oldest first).
function lastDays(ctx, n) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const iso = addDays(ctx.today, -i);
    const done = ctx.workouts.filter((w) => w.completed && w.date === iso);
    out.push({
      iso,
      min: done.reduce((a, w) => a + (Number(w.durationMin) || 0), 0),
      load: done.reduce((a, w) => a + sessionLoad(w), 0),
    });
  }
  return out;
}

// Two-month chronological calendar matrix (previous + current month side by
// side, reference-exact). Chips colour by daily session count; today gets a
// distinct blue stroke ring + corner dot.
function monthMatrix(counts, today, year, month /* 0-based */) {
  const first = new Date(Date.UTC(year, month, 1));
  const label = fmtDate(first, { month: 'short', year: 'numeric', timeZone: 'UTC' });
  const startDow = (first.getUTCDay() + 6) % 7;                       // Mon = 0
  const daysIn = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const weeks = Math.ceil((startDow + daysIn) / 7);
  const head = tList('date.dayLetters').map((L) => `<i class="cal-head">${L}</i>`).join('');
  let cells = '';
  for (let i = 0; i < weeks * 7; i++) {
    const dayNum = i - startDow + 1;
    if (dayNum < 1 || dayNum > daysIn) { cells += '<i class="cal-chip pad"></i>'; continue; }
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    const n = counts.get(iso) || 0;
    const future = iso > today;
    const cls = future ? 'future' : n >= 3 ? 'hi' : n === 2 ? 'mid' : n === 1 ? 'lo' : '';
    cells += `<i class="cal-chip ${cls} ${iso === today ? 'is-today' : ''}"
      title="${esc(t('pg.calTitle', { date: shortLabel(iso), n }))}"></i>`;
  }
  return `<div class="cal-month"><h5>${esc(label)}</h5><div class="cal-grid">${head}${cells}</div></div>`;
}

function calendarGrid(ctx) {
  const counts = new Map();
  ctx.workouts.forEach((w) => { if (w.completed) counts.set(w.date, (counts.get(w.date) || 0) + 1); });
  const d = parseISO(ctx.today);
  const y = d.getFullYear();
  const m = d.getMonth();
  const [py, pm] = m === 0 ? [y - 1, 11] : [y, m - 1];
  return `<section class="card fh-block">
    <div class="cal-months">
      ${monthMatrix(counts, ctx.today, py, pm)}
      ${monthMatrix(counts, ctx.today, y, m)}
    </div>
    <div class="cal-legend">
      <span><i class="cal-chip lo"></i> ${t('pg.act1')}</span>
      <span><i class="cal-chip mid"></i> ${t('pg.act2')}</span>
      <span><i class="cal-chip hi"></i> ${t('pg.act3')}</span>
    </div>
  </section>`;
}

const STRAVA_ICO = () => `<svg class="strava-ico" viewBox="0 0 24 24" aria-label="${t('pg.fromStrava')}">
  <path fill="#FC4C02" d="M10.463 0L3.463 13.828h4.169l2.836-5.598 2.83 5.598h4.164L10.463 0zm4.924 13.828l-2.089 4.116-2.095-4.116H8.138L13.298 24l5.15-10.172h-3.061z"/></svg>`;

// Activity Summary: big hours total + orange dotted cumulative trend line.
function trendGraph(ctx) {
  const days = lastDays(ctx, 30);
  let acc = 0;
  const cum = days.map((d) => (acc += d.min));
  const { d, pts, W, H } = wavePath(cum, 320, 96);
  const area = `${d} V ${H - PAD} H ${PAD} Z`;
  const dots = pts.filter((_, i) => i % 5 === 0 || i === pts.length - 1)
    .map(([px, py], k, arr) => square(px, py, k === arr.length - 1 ? 8 : 4, `class="fh-dot ${k === arr.length - 1 ? 'end' : ''}"`)).join('');
  const h = Math.floor(acc / 60);
  const m = Math.round(acc % 60);
  return `<section class="card fh-block fh-tap" data-fh-activity role="button" tabindex="0">
    <h4>${t('pg.activitySummary')} <span class="fh-arrow">${svg('chevron')}</span></h4>
    <div class="fh-big data-num">${h}<small class="data-unit">h</small> ${m}<small class="data-unit">m</small></div>
    <div class="fh-range">${esc(shortLabel(days[0].iso))} – ${esc(shortLabel(ctx.today))}</div>
    <svg class="fh-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      ${telemetryGrid(W, H)}
      <path class="fh-area" d="${area}" fill="var(--acc-orange)"/>
      <path class="fh-line" d="${d}" stroke="var(--acc-orange)"/>
      ${dots}
    </svg>
  </section>`;
}

// Strain Performance: big ±% vs baseline on the left, colourful waveform right.
function strainWave(ctx) {
  const days = lastDays(ctx, 14);
  const loads = days.map((d) => d.load);
  const cs = cardioState(ctx);
  const pct = cs.zone === 'unknown' ? null : Math.round((cs.ratio - 1) * 100);
  const [label, color] = pct == null ? [t('pg.strainCalibrating'), 'var(--muted)']
    : pct < -10 ? [t('pg.strainBelow'), 'var(--acc-peri)']
    : pct > 10 ? [t('pg.strainAbove'), 'var(--acc-orange)']
    : [t('pg.strainOn'), 'var(--acc-green)'];
  const W = 210;
  const H = 96;
  const avg = loads.reduce((a, b) => a + b, 0) / Math.max(1, loads.length);
  const max = Math.max(1, ...loads, avg * 1.3);
  const y = (v) => snap(H - PAD - (v / max) * (H - PAD * 2));
  const bandTop = y(avg * 1.25);
  const bandBot = y(avg * 0.75);
  // one block per day: inside the ±25% band green, above orange, below violet
  const bars = blockBars(loads, W, H, max, (i, v) => (!v ? 'zero' : v > avg * 1.25 ? 'over' : v < avg * 0.75 ? 'under' : 'in'));
  return `<section class="card fh-block">
    <h4>${t('pg.strain')}</h4>
    <div class="fh-strain">
      <div class="fh-strain-stat">
        <div class="fh-big" style="color:${color}">${pct == null ? '—' : `${pct > 0 ? '+' : ''}${pct}%`}</div>
        <div class="fh-strain-lbl" style="color:${color}">${label}</div>
      </div>
      <svg class="fh-svg fh-strain-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
        ${telemetryGrid(W, H)}
        <rect class="fh-band" x="${PAD}" y="${bandTop}" width="${W - PAD * 2}" height="${Math.max(2, bandBot - bandTop)}"/>
        ${bars}
      </svg>
    </div>
  </section>`;
}

// Trophy cabinet: every badge on pixel shelves, four to a shelf. Earned ones are
// lit gold on a plinth; locked ones are dark silhouettes. Tapping one shows how
// to earn it in the line under the shelves.
function trophyCabinet(ctx) {
  const earned = new Set([...(ctx.unlockedBadges || []), ...evaluateBadges(ctx.workouts, ctx.today)]);
  const shelves = [];
  for (let i = 0; i < BADGES.length; i += 4) shelves.push(BADGES.slice(i, i + 4));
  const cup = (b) => {
    const on = earned.has(b.id);
    return `<button class="tc-cup ${on ? 'is-on' : 'is-off'}" data-tc="${esc(b.id)}" aria-pressed="false"
        aria-label="${esc(t(on ? 'pg.cupAria.earned' : 'pg.cupAria.locked', { name: b.name }))}">
        <span class="tc-ico">${svg(b.icon)}</span><span class="tc-plinth" aria-hidden="true"></span></button>`;
  };
  return `<section class="card fh-block tc">
    <h4>${t('pg.trophies')} <span class="tc-count"><span class="data-num">${earned.size}</span> / ${BADGES.length}</span></h4>
    ${shelves.map((row) => `<div class="tc-shelf">${row.map(cup).join('')}</div>`).join('')}
    <p class="tc-info" aria-live="polite">${t('pg.trophyTap')}</p>
    ${recordsShelfHtml(ctx.workouts)}
  </section>`;
}

function wireTrophies(root, ctx) {
  const info = root.querySelector('.tc-info');
  if (!info) return;
  const earned = new Set([...(ctx.unlockedBadges || []), ...evaluateBadges(ctx.workouts, ctx.today)]);
  root.querySelectorAll('[data-tc]').forEach((btn) => btn.addEventListener('click', () => {
    const b = BADGES.find((x) => x.id === btn.dataset.tc);
    if (!b) return;
    root.querySelectorAll('[data-tc]').forEach((o) => o.setAttribute('aria-pressed', String(o === btn)));
    info.innerHTML = `<b>${esc(b.name)}</b> ${earned.has(b.id) ? `<span class="tag good">${t('pg.earned')}</span>` : `<span class="tag">${t('pg.locked')}</span>`}<br>${esc(b.desc)}.`;
  }));
}

// Acute:chronic ratio → a named cardio status (WHOOP-style vocabulary).
const CARDIO_STATUSES = ['Calibrating', 'Detraining', 'Maintaining', 'Productive', 'Peaking', 'Fatigued'];
const STATUS_COLOR = {
  Calibrating: '#9AA0A8', Detraining: '#E8A54B', Maintaining: '#B4A6EF',
  Productive: '#63C97B', Peaking: '#4FB8E8', Fatigued: '#E06A6A',
};
function cardioStateAt(workouts, iso) {
  const a = acwr(workouts, iso);
  const r = a.ratio;
  const status = a.zone === 'unknown' ? 'Calibrating'
    : r < 0.8 ? 'Detraining' : r < 1.0 ? 'Maintaining'
    : r <= 1.3 ? 'Productive' : r <= 1.5 ? 'Peaking' : 'Fatigued';
  return { ...a, status };
}
const cardioState = (ctx) => cardioStateAt(ctx.workouts, ctx.today);

// Hub entry card: big load number + coloured status + purple mini wave.
function cardioCard(ctx) {
  const cs = cardioState(ctx);
  const thisMonday = mondayOf(ctx.today);
  const hrs = Array.from({ length: 12 }, (_, i) => weekHours(ctx.workouts, addDays(thisMonday, -7 * (11 - i))));
  const W = 190;
  const H = 72;
  // twelve weeks of hours as blocks; this week takes the status colour
  const bars = blockBars(hrs, W, H, Math.max(1, ...hrs), (i, v) => (i === hrs.length - 1 ? 'now' : v ? 'wk' : 'zero'));
  return `<button class="card fh-block fh-cardio" data-fh-cardio>
    <div class="fh-cardio-body">
      <small>${t('pg.cardioLoad')}</small>
      <b class="fh-big">${cs.acute}</b>
      <span class="fh-status" style="color:${STATUS_COLOR[cs.status]}">${esc(t(`pg.status.${cs.status}`))}</span>
    </div>
    <svg class="fh-cardio-mini" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <g style="--now:${STATUS_COLOR[cs.status]}">${bars}</g>
    </svg>
    <span class="fh-chev">${svg('chevron')}</span>
  </button>`;
}

// Account & sync controls (mirrors the top of Settings) + the settings entry.
const myClub = () => { const b = clubState()?.board; return b ? { name: b.name, crest: b.crest, league: b.league } : null; };
const myLadders = () => myRanked()?.ladders || {};

function accountBlock() {
  const u = currentUser?.();
  return `<section class="card fh-block">
    <h4>${esc(t('pg.accountSync'))}</h4>
    ${u
      ? `<div class="fh-acct">
           <div class="fh-acct-id"><b>${esc(u.email || t('pg.signedIn'))}</b><small>${svg('cloud')} ${t('pg.syncing')}</small></div>
           <button class="btn tiny ghost danger" data-action="hub-signout">${t('main.signOut')}</button>
         </div>
         <div class="fh-strava-row">
           <button class="strava-connect-btn" data-action="hub-strava-connect" aria-label="${t('main.connectStrava')}"><img src="icons/strava/btn_strava_connect_with_orange.svg" width="237" height="48" alt="" draggable="false"></button>
           <button class="btn tiny ghost" data-action="hub-strava-sync">${svg('sync')} ${t('main.syncNow')}</button>
           <button class="btn tiny ghost danger" data-action="hub-strava-disconnect">${t('main.disconnect')}</button>
         </div>
         <img class="powered-by-strava" src="icons/strava/api_logo_pwrdBy_strava_horiz_orange.svg" width="130" height="13" alt="Powered by Strava">`
      : `<button class="btn primary block" data-action="open-auth">${svg('cloud')} ${t('main.signInSync')}</button>`}
    ${langToggle()}
    <button class="btn ghost block fh-settings" data-action="open-settings">${svg('gear')} ${t('pg.allSettings')}</button>
  </section>`;
}

/** Activity history drill-down: trend graph + recent sessions (Strava-badged). */
export function openActivityDetail(ctx) {
  const root = openLayer('activity', { reuse: false });
  const recent = ctx.workouts.filter((w) => w.completed)
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 25);
  const rows = recent.map((w) => {
    const km = Number(w.metrics?.distanceKm) || Number(w.actual?.distanceKm) || 0;
    const meta = [shortLabel(w.date), w.faded ? '' : `${w.durationMin || 0} min`, km ? `${fmtNum(km, { maximumFractionDigits: 1 })} km` : '']
      .filter(Boolean).join(' · ');
    return `<div class="ah-row" data-action="open-workout" data-id="${esc(w.id)}" role="button" tabindex="0">
      <span class="sport-dot type-${esc(w.type)}"></span>
      <div class="ah-body"><b>${esc(planTitle(w.title) || (DISCIPLINES[w.type] || DISCIPLINES.other).label)}</b><small>${esc(meta)}</small></div>
      ${w.strava_activity_id || w.source === 'strava' ? STRAVA_ICO() : ''}
    </div>`;
  }).join('') || `<p class="fh-foot">${t('pg.noCompleted')}</p>`;

  root.innerHTML = `
  <div class="fh-screen" role="dialog" aria-modal="true" aria-label="${t('pg.activityHistory')}">
    ${sheetHead({ lead: 'back', label: t('pg.backToFitness'), title: t('pg.activity'), closeAttr: 'data-fh-hub' })}
    ${trendGraph(ctx)}
    <section class="card fh-block">
      <h4>${t('pg.history')}</h4>
      <div class="ah-list">${rows}</div>
    </section>
  </div>`;
  root.querySelector('[data-fh-hub]').addEventListener('click', () => closeLayer(root));
  // the inner trend card is not a drill-down here
  root.querySelector('[data-fh-activity]')?.removeAttribute('data-fh-activity');
}

/** Your last seven days, for you alone: time, sessions, and the km of each sport you did. */
function weekCard(ctx) {
  const from = addDays(ctx.today, -6);
  const done = ctx.workouts.filter((w) => w.completed && w.date >= from && w.date <= ctx.today);
  const min = done.reduce((a, w) => a + (Number(w.durationMin) || 0), 0);
  const km = (s) => done.filter((w) => w.type === s).reduce((a, w) => a + (Number(w.metrics?.distanceKm) || Number(w.actual?.distanceKm) || 0), 0);
  const cells = [[fmtNum(done.length), t('prof.sessions')], [`${Math.floor(min / 60)} h ${Math.round(min % 60)} min`, t('prof.time')],
    ...['run', 'bike', 'swim'].map((s) => [km(s), t(`sport.${s}`)]).filter(([n]) => n > 0).map(([n, l]) => [`${fmtNum(n, { maximumFractionDigits: 1 })} km`, l])];
  return `<section class="pr-card"><h4>${esc(t('prof.week'))}</h4><div class="pr-tiles is-3">${cells.map(([v, l]) => `<div class="pr-tile"><b>${esc(v)}</b><small>${esc(l)}</small></div>`).join('')}</div>
    <p class="pr-note">${esc(t('pg.accountAge'))}: ${esc(accountAge(ctx))}</p></section>`;
}

// Your training numbers live on Strava: a link there, not a copy of them here (docs/STRAVA-AUDIT.md)
function stravaCard() {
  return `<section class="card fh-block fh-strava">
    <p>${esc(t('pg.onStrava'))}</p>
    <a class="btn block fh-strava-btn" href="https://www.strava.com/dashboard" target="_blank" rel="noopener noreferrer">${esc(t('pg.viewOnStrava'))}</a>
    <img class="powered-by-strava" src="icons/strava/api_logo_pwrdBy_strava_horiz_orange.svg" width="130" height="13" alt="Powered by Strava">
  </section>`;
}


// Photo upload: pick → centre-crop to 192px JPEG → persist in settings
// (synced to Supabase profiles.settings when signed in).
function wireAvatarUpload(root) {
  const fileInput = root.querySelector('[data-pc-file]');
  const btn = root.querySelector('[data-pc-photo]');
  if (!fileInput || !btn) return;
  btn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    const f = fileInput.files[0];
    if (!f) return;
    const img = new Image();
    img.onload = () => {
      const S = 192;
      const c = document.createElement('canvas');
      c.width = S; c.height = S;
      const g = c.getContext('2d');
      const side = Math.min(img.width, img.height);
      g.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, S, S);
      URL.revokeObjectURL(img.src);
      const url = c.toDataURL('image/jpeg', 0.85);
      store.setSetting('avatar', url);            // persists + syncs + re-renders header
      btn.innerHTML = `<img src="${url}" alt="">`;
    };
    img.src = URL.createObjectURL(f);
  });
}

let myStage = null;   // the character on your own profile, while it's open

/** Your profile: your lobby, your game numbers, then what only you see (training, badges, records) and your account. */
export function openFitnessHub(ctx) {
  const root = openLayer('fitness', { sheet: true, onClose: () => { myStage?.dispose(); myStage = null; } });
  const name = athleteName();
  const initial = esc((name || 'A').charAt(0).toUpperCase());
  const level = ctx.acct?.level ?? ctx.stats?.level ?? 1;
  const look = loadLook();
  const sport = ctx.boost?.sportXp || Object.fromEntries(SPORT_ORDER.map((s) => [s, sportProgress(ctx.workouts, s).totalXp]));
  let card = null;   // races won: from the server, like others see them
  let flair = null;
  const signedIn = !!currentUser?.();
  const stage = () => { const l = myLobby(); return stageHtml({ name, level, lobby: l, rank: bestRank(myLadders()), country: l.country, club: myClub(), flair, mine: true, avatarHtml: avatarInner(ctx, initial) }); };
  const wins = () => winsCard({ races: card?.races_won ?? null, bosses: trophiesWon(), medals: new Set(featAwards().map((a) => a.featId)).size });

  root.innerHTML = `
  <div class="fh-screen pr-screen" role="dialog" aria-modal="true" aria-label="${esc(t('prof.title'))}">
    ${sheetHead({ lead: 'back', title: esc(t('prof.title')), closeAttr: 'data-fh-close',
    action: `<button class="fh-avatar" data-pc-photo aria-label="${t('pg.changePhoto')}">${avatarInner(ctx, initial)}</button>
      <input type="file" accept="image/*" data-pc-file hidden>` })}
    ${stage()}
    ${signedIn ? '' : accountBlock()}
    ${levelsCard({ acct: ctx.acct, level, sport })}
    ${ranksBlock({ ladders: myLadders(), club: myClub() })}
    <div data-pr-wins>${wins()}</div>
    <h3 class="pr-only">${svg('lock')}${esc(t('prof.onlyYou'))}</h3>
    ${weekCard(ctx)}
    ${gymCardHtml(ctx)}
    ${trophyCabinet(ctx)}
    ${stravaCard()}
    ${signedIn ? accountBlock() : ''}
  </div>`;

  const put = () => { myStage?.dispose(); myStage = mountStage(root, loadLook(), ownedIds()); };
  // the stage again (a country, the club or your prizes came in): the character stays where it stands
  const redraw = () => {
    const old = root.querySelector('[data-plo]'); if (!old) return;
    const tmp = document.createElement('div'); tmp.innerHTML = stage();
    const next = tmp.firstElementChild;
    next.querySelector('[data-plo-char]').replaceWith(old.querySelector('[data-plo-char]'));
    old.replaceWith(next);
  };
  put();
  shareLook(look);
  root.onclick = (e) => {
    if (e.target.closest('[data-plo-edit]')) openLobbyPicker(root, { name, avatarHtml: avatarInner(ctx, initial), done: () => profileFlair(currentUser()?.id).then((f) => { flair = f; redraw(); }).catch(() => {}) });
    else if (e.target.closest('[data-plo-country]')) openCountryPicker(redraw);
  };
  wireTrophies(root, ctx);
  wireRecords(root);
  wireGymCard(root, ctx);
  wireAvatarUpload(root);
  // what the server knows: your lobby, prizes, wins, and the club if it hasn't loaded yet
  const uid = currentUser?.()?.id || (isDemo() ? DEMO_ME : null);
  if (!uid) return;
  const ok = (p) => p.catch(() => null);
  const club = !clubState()?.board && clubsEnabled() ? ok(refreshClub()) : null;
  Promise.all([ok(refreshMyLobby()), ok(profileFlair(uid)), ok(playerCard(uid)), club]).then(([, f, c]) => {
    if (!root.isConnected) return;
    flair = f; card = c; redraw();
    root.querySelector('[data-pr-wins]').innerHTML = wins();
    const r = root.querySelector('[data-pr-ranks]'); if (r) r.outerHTML = ranksBlock({ ladders: myLadders(), club: myClub() });
  });
}

// changed in the wardrobe: the character on the open profile dresses with it, and others see it
document.addEventListener('moske:look', (e) => { myStage?.dress(e.detail); shareLook(e.detail); });

/** Another player's profile: their lobby and their game numbers. Never their training (docs/STRAVA-AUDIT.md). */
export async function openPublicFitness({ uid, name, avatar, xp }) {
  let stage = null; let shut = false;
  const root = openLayer('athlete', { reuse: false, onClose: () => { shut = true; stage?.dispose(); } });
  const avatarHtml = avatar
    ? `<img src="${esc(avatar)}" alt="">`
    : esc((name || 'A').trim().charAt(0).toUpperCase());
  let blocked = isBlocked(uid);
  const shell = (body) => `
  <div class="fh-screen pr-screen" role="dialog" aria-modal="true" aria-label="${t('pg.athleteProfile')}">
    ${sheetHead({ lead: 'back', title: esc(name || t('pg.athlete')), closeAttr: 'data-fh-close',
    before: `<span class="sh-avatar" data-vt="athlete-avatar" aria-hidden="true">${avatarHtml}</span>`,
    action: `${blocked ? '' : friendButton(uid, { icon: true })}${playerMenu(uid, name || t('pg.athlete'), { blocked, cls: 'pr-more' })}` })}
    ${body}
  </div>`;
  wirePlayerMenu(root, { onBlock: (_, now) => { blocked = now; draw(); } });
  const skStat = (i) => `<div class="pr-tile is-sk" style="--sk-i:${i}"><b><i class="sk-line" style="width:3ch"></i></b><small><i class="sk-line" style="width:60%"></i></small></div>`;
  root.innerHTML = shell(`<span class="sr">${t('pg.loadingAthlete')}</span>
    <div class="plo is-sk" aria-hidden="true"></div><section class="pr-card" aria-hidden="true"><div class="pr-tiles is-4">${[0, 1, 2, 3].map(skStat).join('')}</div></section>`);
  wireFriendButton(root);

  let p = null;
  function draw() {
    if (shut || !p) return;
    stage?.dispose();
    const total = xp != null ? Number(xp) || 0 : (Number(p.quest_xp) || 0) + Object.values(p.sport_xp || {}).reduce((a, n) => a + (Number(n) || 0), 0);
    const level = levelFromTotalXp(total).level;
    const { look, owned } = guestLook(p.look);
    root.innerHTML = shell(`${stageHtml({ name: name || t('pg.athlete'), level, lobby: p.lobby, rank: bestRank(p.ladders), country: p.country, club: p.club, flair: p.flair, avatarHtml })}
      ${blocked ? `<p class="pr-blocked">${svg('lock')}${esc(t('safety.isBlocked', { name }))}</p>` : ''}
      ${levelsCard({ level, sport: p.sport_xp || {} })}
      ${p.ladders ? ranksBlock({ ladders: p.ladders, club: p.club }) : ''}
      ${p.ladders ? winsCard({ races: p.races_won, bosses: p.bosses || [], medals: p.medals }) : ''}`);
    wireFriendButton(root);
    stage = mountStage(root, look, owned);
  }
  // the screen slides in first; the heavy render waits until it has landed,
  // so a fast answer (demo, cache) can't stall the slide halfway
  const landed = new Promise((r) => setTimeout(r, 260));
  try {
    p = await playerCard(uid);
    name = name || p.display_name; blocked = blocked || !!p.blocked;
    await landed;
    draw();
  } catch {
    if (shut) return;
    root.innerHTML = shell(`<p class="pr-blocked">${t('pg.athleteFailed')}</p>`);
    wireFriendButton(root);
  }
}

// "Swipe for their other sports": shown for your first three athlete
// profiles, then retired. Screen readers always get it (it describes the
// sport group), and keyboard users see it while focus is inside the scene.
const HINT_KEY = 'moske-ap-hint-seen';
function swipeHint() {
  let seen = 0;
  try { seen = Number(localStorage.getItem(HINT_KEY)) || 0; localStorage.setItem(HINT_KEY, String(seen + 1)); } catch { /* private mode */ }
  return `<p class="ap-hint muted${seen >= 3 ? ' is-retired' : ''}" id="ap-hint">${svg('back')}<span>${t('pg.swipeHint')}</span>${svg('back', 'flip')}</p>`;
}

/** Layer B — Cardio Load drill-down: acute-load line inside the safe-zone band,
 *  per-day status dots, and a Status Breakdown table (days · bar · %). */
export function openCardioDetail(ctx) {
  const root = openLayer('cardio', { reuse: false });
  const cs = cardioState(ctx);
  const N = 30;
  const W = 320;
  const H = 130;

  // Per-day acute load + status over the last 30 days.
  const series = [];
  for (let i = N - 1; i >= 0; i--) {
    const iso = addDays(ctx.today, -i);
    series.push({ iso, ...cardioStateAt(ctx.workouts, iso) });
  }
  const maxVal = Math.max(1, ...series.map((s) => Math.max(s.acute, s.chronicWeekly * 1.3)));
  const { d, x, y, pts } = wavePath(series.map((s) => s.acute), W, H, maxVal);

  // Purple "sweet spot" band: 0.8–1.3 × that day's chronic weekly load.
  const band = stepBand(x, (i) => y(series[i].chronicWeekly * 1.3), (i) => y(series[i].chronicWeekly * 0.8), series.length);

  const dots = pts.map(([px, py], i) => (i % 2 === 0 || i === pts.length - 1)
    ? square(px, py, i === pts.length - 1 ? 8 : 4, `fill="${STATUS_COLOR[series[i].status]}"`) : '').join('');

  // Breakdown table: days spent in each status across the window.
  const counts = {};
  series.forEach((s) => { counts[s.status] = (counts[s.status] || 0) + 1; });
  const rows = CARDIO_STATUSES.map((label) => {
    const n = counts[label] || 0;
    const pct = Math.round((n / N) * 100);
    return `<div class="cs-row ${label === cs.status ? 'on' : ''}">
      <b style="color:${label === cs.status ? '#fff' : 'inherit'}">${esc(t(`pg.status.${label}`))}</b>
      <span class="cs-days">${t('pg.daysN', { n })}</span>
      <span class="cs-bar"><i class="cs-fill" style="width:${pct}%;background:${STATUS_COLOR[label]}"></i></span>
      <span class="cs-pct">${pct}%</span>
    </div>`;
  }).join('');

  root.innerHTML = `
  <div class="fh-screen" role="dialog" aria-modal="true" aria-label="${t('pg.cardioLoad')}">
    ${sheetHead({ lead: 'back', label: t('pg.backToFitness'), title: t('pg.cardioLoad'), closeAttr: 'data-fh-hub' })}
    <section class="card fh-block">
      <div class="fh-cardio-body" style="margin-bottom:10px">
        <b class="fh-big">${cs.acute}</b>
        <span class="fh-status" style="color:${STATUS_COLOR[cs.status]}">${esc(t(`pg.status.${cs.status}`))}</span>
      </div>
      <svg class="fh-svg" viewBox="0 0 ${W} ${H}" aria-hidden="true">
        ${telemetryGrid(W, H)}
        <path d="${band}" fill="var(--acc-purple)" opacity=".3"/>
        <path class="fh-line" d="${d}" stroke="var(--acc-peri)"/>
        ${dots}
      </svg>
      <p class="fh-foot">${esc(t('pg.cardioFoot', { from: shortLabel(series[0].iso), to: shortLabel(ctx.today) }))}</p>
    </section>
    <section class="card fh-block">
      <h4>${t('pg.cardioBreakdown')}</h4>
      <div class="cs-list">${rows}</div>
    </section>
  </div>`;

  root.querySelector('[data-fh-hub]').addEventListener('click', () => closeLayer(root));
}
