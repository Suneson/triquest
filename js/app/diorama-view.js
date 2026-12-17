// diorama-view.js — the Profile tab: one room at a time, standing in its plot
// on the generated terrain, under a bubbly game HUD (docs/COMPOUND.md).
//
//   top left      your badge: avatar, name, account level
//   top right     your coins
//   the stage     the room and the terrain in one world you pan and pinch;
//                 it never zooms out past the terrain (js/core/diorama.js)
//   bottom        a square button per sport and a wide Locker Room button
//
// Items stand on the room's 8×8 floor and move the way a base-building game
// moves them: tap to pick one up (it bounces, buzzes, shows its blue footprint
// and four arrows), drag it tile by tile (the footprint goes red over a wall,
// the pool's water or another item), let go to set it down (or it springs
// back), tap an arrow or press an arrow key to move it a tile, tap the floor
// to put it down. The floor rules are js/core/placement.js; positions are kept
// by placement-state.js. Under reduced motion nothing bounces, lifts or springs.

import { visiting, guestSetting } from './visit-state.js';
import { chestFloat } from './chest-view.js';
import { esc } from './ui.js';
import { svg } from '../core/icons.js';
import { t, fmtNum } from '../core/i18n.js';
import {
  roomArt, ROOM_SIZE, SPORT_OF, tileToPct, liftPctAt, pctToTile, boxCorners, footprint, canPlace, placeablesFor, placeableById, orient, turned,
  resolvePlacements, ROOM_GEOMETRY, firstFree, setClubSize, displaySlots, PLACEABLES, applySizes, townFit, TOWN_PEOPLE, fitShowcase,
} from '../core/placement.js';
import { ITEM_SIZES, localSizes, saveLocalSizes } from '../core/item-sizes.js';
import { STAGE_ROOMS, stageGeom, roomPlacement, roomPctToWorld, worldToRoomPct, clampView, homeView, minZoom, maxZoom, envFor, setPlotMode, plotMode, setClubOpen } from '../core/diorama.js';
import { expandedSize, EXPANDED_ART, bigArt, midArt, needsFull, tapedRoom } from '../core/expansions.js';
import { ROOM32 } from '../core/room32-art.js';
import { drillOfItem, recoveryOfItem, drillNow, recoveryNow } from '../core/drills.js';
import { openDrill, openRecovery, settleDrills, tellResult, runnerClip, drillsSaved } from './drill-view.js';
import { openGelStand, standLevel } from './gel-stand-view.js';
import { openCoffeeShop, shopLevel } from './coffee-view.js';
import { openUpgrade, buildingJob, buildingLevel, buildsChanged, timeLeft, face } from './upgrade-sheet.js';
import { isTarget, HALL, ITEM_UNLOCKS } from '../core/jobs.js';
import { loadLook, ownedIds } from './wardrobe-view.js';
import { modelFor, clipsFor, skinTint, eyeColour, gearFor, hairOf } from '../core/wardrobe.js';
import { floorGrid, entryTile, besideItem, freeByDistance, findPath } from '../core/walk.js';
import { mountWalker } from './walker.js';
import { petOfHouse } from '../core/club-pets.js';
import { openPet, openClubTrophies } from './club-pets-view.js';
import { clubDoc, canEditClub, clubPeople, clubHere, clubGone, myClubSpot, onClubEmote, onClubRoom, refreshClubRoom, roomFailure, sendEmote } from './club-room-state.js';
import { clubBase, clubLevel, clubItems, bankOpen, onClubBase, refreshClubBase, baseError, myBuffs, notesUnseen, clubZone, sendMyZone } from './club-base-state.js';
import { dayPeriod, myZone } from '../core/daylight.js';
import { clubVisit, endClubVisit, onClubVisit } from './club-visit-state.js';
import { openBank, openLevel, openClubShop, openCounter, openBag, openClubProfile, buildLeft } from './club-base-view.js';
import { openWhiteboard, openSay, openFalseStart } from './club-social-view.js';
import { openChess } from './chess-view.js';
import { talkOf, startTalk, onTalk } from './club-talk.js';
import { onVoice, joinVoice, leaveVoice, voiceSupported, inVoice } from './voice.js';
import { micButton, micTap, openVoiceList, WAVE } from './voice-view.js';

/** The club room's mic: join or leave the club's voice chat; a ring while you're in, a count of who else is. */
const micBtn = () => micButton();
import { sizeOf, machineLevel, counterTier } from '../core/club-base.js';
import { CLUB_WALLS } from '../core/club-walls.js';
import { crestArt } from '../core/clubs.js';
import { SPRING, springAt, springSettle } from '../core/spring.js';
import { clubState } from './clubs-state.js';
import { duelRankOf, rankArt, rankLabel } from '../core/club-rank.js';
import { SEATS, canSit, seatAt } from '../core/seats.js';
import { normaliseLook, ALL_OUTFITS } from '../core/wardrobe.js';
import { SKINS } from '../core/skins.js';
import { fitOf } from '../core/item-fit.js';
import { sceneFor, propById } from '../core/scenes.js';
import { featsFor } from '../core/feats.js';
import { gearById } from '../core/gear.js';
import { building } from '../core/base.js';
import { quadrantLevel } from '../core/workshop.js';
import { myBuilds, gearState, gearEnabled, serverNow, sportLevelOf, refreshGear, unseenFinished, walletNow, myExpansions } from './gear-state.js';
import { featAwards } from './feats-state.js';
import { clockLeft, openShop } from './gear-view.js';
import { EMOTE_IDS } from '../core/emotes.js';
import { openHotline, openNews, openPhotos } from './club-fixtures-view.js';
import { myEmotes, ownsEmote } from './emote-state.js';
import { savedPlacements, savePlacement, stashPlacement, baseItemRows } from './placement-state.js';
import { isTester, testBaseLevel, testItemLevels, openTestLevels } from './level-tester.js';
import { SHOWCASE, slotsOf, trophyArt, BOSS_TROPHIES } from '../core/showcase.js';
import { showcaseShown } from './showcase-state.js';
import { showcasePic } from './showcase-art.js';
import { openShowcase } from './showcase-view.js';
import { drawPaint, painting, paintMoves, openPaint, trayHtml, wireTray, strokeStart, strokeMove, strokeEnd, strokeCancel, paintLayer, closePaint } from './floor-paint-view.js';
import * as WE from './wall-edit.js';
import { unitOf, snap } from '../core/walls.js';
import { openTrophyDisplay, trophiesShown } from './trophy-display-view.js';
import { currentUser } from './auth.js';
import { haptic } from './haptics.js';
import { playPlace, prefersReducedMotion, toast } from './effects.js';
import { sfxBank } from './sfx-bank.js';

// moving things round the base (audio/base/, chest-base-sounds.csv): a heavy lift and a heavy drop; the old
// synth blip stands in till the files are there
// (base-sfx.csv, 2 Dec: softer and shorter; select, step and stash are new and stay silent till their files are in)
const baseSfx = sfxBank('audio/base', { 'item-select': 0.45, 'item-lift': 0.45, 'item-step': 0.16, 'item-step-2': 0.16, 'item-step-3': 0.16, 'item-drop': 0.6, 'item-drop-small': 0.5, 'item-turn': 0.3, 'item-refuse': 0.4, 'item-stash': 0.45 });
// the tick from tile to tile, quiet and at most 8 a second, so a fast drag doesn't rattle
let lastStep = 0; let stepTake = 0;
const stepSound = () => { const now = performance.now(); if (now - lastStep < 120) return; lastStep = now; stepTake = (stepTake + 1) % 3; baseSfx.play(['item-step', 'item-step-2', 'item-step-3'][stepTake]); };
const dropSound = (it) => baseSfx.play(it && it.w * it.h >= 4 ? 'item-drop' : 'item-drop-small', {}, playPlace);
import * as store from './store.js';
import { boardCount, openMissionBoard, BOARD_ART } from './missions-view.js';
import { mountRunner, webglOk, RUNNER_SPOT } from './runner3d.js';
import { mountBaseGL } from './base-gl.js';
import { bootTier, crashedLast } from './boot-guard.js';
import { isChestAdmin } from './chests-state.js';
import { isDemo } from './demo.js';
import { roomCopy } from '../core/room-art.js';
import { passMonthAt } from '../core/battle-pass.js';
import { passMonth as passMonthSkins } from '../core/skins.js';
import { VILLE } from '../core/ville-art.js';
import { setScenery, scenery, townArt, clubArt } from '../core/scenery.js';
import { KTX } from '../core/ktx-list.js';
import { mountTown, closeMenu, townPieces, layPieces } from './town-view.js';
const TAP_TARGETS = '.dg-isl-hit, .dg-isl-spot, .dg-shop-hit, .dg-mk-hit, .dg-mk-coin, .dg-shop-warn, .dg-sign-hit';

// The base's first pictures come in a few at a time (base-gl.js), behind this screen with its bar, so the
// phone never decodes them all at once; it lifts once they are in, or after 12 seconds whatever happens.
// The season's picture behind it (loading-screens.csv: the battle pass month's heroes on their way to the boss that
// comes out that month), icons/loading/loading-<month>-<skin>.webp; the plain blue until it's in.
function loadingArt(now = Date.now()) {
  const { month } = passMonthAt(now);
  const key = passMonthSkins(month).m?.key || 'gingerbread';
  return `icons/loading/loading-${String(month).padStart(2, '0')}-${key}.webp`;
}
function loadingScreen(gl, quick = false) {
  // quick: the cover over the club room opening or a new scenery going up (no picture, gone as soon as the tiles are in)
  if (quick && document.querySelector('.dg-loading:not(.is-out)')) return;
  const el = document.createElement('div');
  el.className = `dg-loading${quick ? ' is-quick' : ''}`;
  el.innerHTML = `${quick ? '' : `<img class="dg-loading-art" src="${loadingArt()}" alt="" draggable="false" onload="this.parentNode.classList.add('has-art')" onerror="this.remove()">`}<div class="dg-loading-box"><img class="dg-loading-logo" src="icons/UI/brand/logo-line.webp" width="560" height="120" alt="" draggable="false"><div class="dg-loading-title">${t('boot.loading')}</div><div class="dg-loading-bar"><i></i></div></div>`;
  document.body.appendChild(el);
  // an iPhone that keeps its status bar above the page paints it in the page's colour: here, the top of the picture
  const art = el.querySelector('.dg-loading-art') || new Image(); const doc = document.documentElement;
  const tint = () => { try {
    const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d');
    x.drawImage(art, 0, 0, art.naturalWidth, 12, 0, 0, 1, 1); const top = `rgb(${[...x.getImageData(0, 0, 1, 1).data].slice(0, 3).join(',')})`;
    el.style.setProperty('--top', top); doc.style.backgroundColor = document.body.style.backgroundColor = top;
  } catch { /* the page's own colour */ } };
  if (!quick) { if (art.complete && art.naturalWidth) tint(); else art.addEventListener('load', tint, { once: true }); }
  const untint = () => { art.removeEventListener('load', tint); doc.style.backgroundColor = document.body.style.backgroundColor = ''; };
  const bar = el.querySelector('.dg-loading-bar i');
  const t0 = Date.now(); let seen = false;
  const tick = () => {
    const { done, total } = gl.loading();
    if (total) seen = true;
    bar.style.transform = `scaleX(${total ? Math.max(0.05, done / total) : seen ? 1 : 0.05})`;
    const over = (!total && Date.now() - t0 > (seen ? (quick ? 150 : 600) : quick ? 400 : 2500)) || Date.now() - t0 > 12000 || !gl.on();
    if (over && Date.now() - t0 > 300) { untint(); el.classList.add('is-out'); setTimeout(() => el.remove(), 350); return; }
    setTimeout(tick, 150);
  };
  gl.ready.then((ok) => { if (!ok) { untint(); el.remove(); return; } tick(); });
}
const coverLoading = () => { if (stage.gl?.on()) loadingScreen(stage.gl, true); };

/**
 * The scenery's pictures kept on the phone: once the base has settled, every tile of the town and the club room in
 * the scenery chosen is fetched once, quietly, two at a time, so the service worker keeps them (sw.js ASSETS_CACHE).
 * Panning to a corner or opening the club room then reads them from the phone instead of the network.
 */
const warmed = new Set();
function warmScenery(id) {
  if (warmed.has(id) || navigator.connection?.saveData || !('caches' in window)) return;
  warmed.add(id);
  const ktx = (src) => (KTX.has(src) ? src.replace(/\.webp$/, '.ktx2') : src);
  const list = [...new Set([...townArt().tiles.flatMap((p) => [p.small, p.src]), ...clubArt().tiles.map((p) => p.src)].filter(Boolean).map(ktx))];
  const next = () => { const u = list.shift(); if (u) fetch(u, { priority: 'low' }).catch(() => {}).finally(() => setTimeout(next, 30)); };
  setTimeout(() => { next(); next(); }, 6000);
}
let lastScenery = null;

const COIN = 'icons/Pixelart/GEAR/coin.png';
const ROOM_KEY = 'moske-room';
const roomName = (room) => t(`cp.room.${room}`);
const itemName = (id) => t(`cp.item.${id}`);

// the rooms you can be in: the tower's floors, and the club room (in the club house: tap it)
const ALL_ROOMS = [...STAGE_ROOMS, 'club'];
// The club is the only base (15 Dec): the stage is always the club room. A player's own base stays in the code and
// the database, but nothing opens it any more.
let inClub = true;
const towerRoom = () => {
  try { const r = localStorage.getItem(ROOM_KEY); if (STAGE_ROOMS.includes(r)) return r; } catch { /* private mode */ }
  return 'bike';
};
/** The room on the stage: the club room while it's open, else the tower floor remembered on the device. */
// the single-plot base (docs/PLOT.md) is the base for everyone now: the locker room is the only room, and it
// is the whole plot, the map's lawn with the platform on it. (The old tower of rooms is no longer shown.)
try { localStorage.removeItem('moske-plot'); } catch { /* private mode */ }
setPlotMode(true);
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
export function activeRoom() { return inClub ? 'club' : plotMode() ? 'locker' : towerRoom(); }
export function setActiveRoom(room) {
  if (!STAGE_ROOMS.includes(room)) return;
  try { localStorage.setItem(ROOM_KEY, room); } catch { /* private mode */ }
  view.sel = null;
  view.v = null; // a new room opens at its home view
}

function levelOf(room, ctx) {
  if (room === 'club') return clubLevel();
  if (room === 'locker') return Math.max(1, Math.min(10, ctx.acct?.level || 1));
  const sport = SPORT_OF[room];
  return Math.min(10, sportLevelOf(sport, ctx.boost?.sportXp?.[sport] || 0).artLevel);
}

// a room expanded (expansions.js) shows its big picture in place of its painted 8 × 8 room
const expansionSize = (room) => (EXPANDED_ART[room] ? expandedSize(myExpansions(), room) : 8);
const expanded = (room) => expansionSize(room) > 8;
// the taped-off 8 × 8 inside the 16 × 16 picture (expansions.js): admins can preview it, even in a room they've expanded
const TAPE_KEY = 'moske-tape-preview';
export const tapePreview = () => { try { return (isChestAdmin() || isDemo()) && localStorage.getItem(TAPE_KEY) === '1'; } catch { return false; } };
export const setTapePreview = (on) => { try { localStorage.setItem(TAPE_KEY, on ? '1' : '0'); } catch { /* private mode */ } };
const taped = (room) => (tapePreview() ? tapedRoom(room, true) : tapedRoom(room) && !expanded(room));
// the new 32 × 32 rooms, for checking them in place: ?rooms32=1 turns them on for this device, ?rooms32=0 off
const ROOMS32_KEY = 'moske-rooms32';
const rooms32Preview = () => {
  try {
    const q = new URLSearchParams(location.search).get('rooms32');
    if (q != null) localStorage.setItem(ROOMS32_KEY, q === '1' ? '1' : '0');
    return localStorage.getItem(ROOMS32_KEY) === '1';
  } catch { return false; }
};
// the base is always drawn by three.js (base-gl.js): one canvas instead of hundreds of big pictures the phone
// has to keep composited while you pan (an iPhone ran out of memory and closed the app). Since 2026-12-05 there's
// no way back to the old picture-by-picture base: a phone that crashed on start gets the light 3D base
// (boot-guard.js), and only a phone with no WebGL at all is left with the pictures.
const bigRoom = (room) => (rooms32Preview() ? ROOM32[room] : null);
const geomOf = (room) => (room === 'club' ? 'club-48' : plotMode() && room === 'locker' ? 'plot-48' : bigRoom(room) ? `${room}-big` : stageGeom(room, expanded(room) && expansionSize(room), taped(room)));
// every room, for working out where items stand
const stageLayout = () => ({ rows: [ALL_ROOMS.map((room, i) => ({ room, geom: geomOf(room), col: i, span: 1, landscape: false }))] });

// ---- the HUD -----------------------------------------------------------------------------

function hud(ctx, avatarBtn) {
  const g = visiting();
  if (g) {
    // someone else's base: whose it is, and the way home (their coins are theirs)
    return `<header class="dg-hud is-visit">
    <div class="dg-badge"><span class="dg-who"><b>${esc(g.name || t('pg.athlete'))}</b><i>${esc(t('visit.visiting'))}</i></span></div>
    <button type="button" class="dg-visit-home" data-action="end-visit">${svg('home')}<span>${esc(t('visit.home'))}</span></button>
  </header>`;
  }
  const cv = clubVisit();
  if (cv) {
    return `<header class="dg-hud is-visit">
    <button type="button" class="dg-badge cb-visit" data-club-go="profile" aria-label="${esc(t('clubBase.visit.about', { name: cv.name }))}"><img src="${crestArt(cv.crest)}" width="44" height="44" alt=""><span class="dg-who"><b>${esc(cv.name)}</b><i>${esc(t('visit.visiting'))}</i></span></button>
    <button type="button" class="dg-visit-home" data-club-go="home">${svg('home')}<span>${esc(t('clubBase.visit.home'))}</span></button>
  </header>`;
  }
  const u = currentUser?.();
  const name = (u?.user_metadata?.display_name || u?.email?.split('@')[0] || t('pg.athlete')).trim();
  const w = gearEnabled() ? walletNow(ctx.workouts) : { coins: 0 };
  settleDrills();
  return `<header class="dg-hud">
    <div class="dg-badge">${avatarBtn}<span class="dg-who"><b>${esc(name)}</b><i>${t('cp.lvl', { n: ctx.acct?.level || 1 })}</i></span></div>
    <span class="dg-coins" aria-label="${esc(t('cp.coinsAria', { n: fmtNum(w.coins) }))}"><img src="icons/Pixelart/GEAR/coin.png" alt="" width="64" height="64" draggable="false"><b>${fmtNum(w.coins)}</b></span>
  </header>`;
}

/** The room's own plate: name and level, its trophies, and what's building for it. */
function roomPill(room, ctx) {
  const lvl = levelOf(room, ctx);
  if (room === 'locker') return '';   // its level and upgrade are on the statue (placement.js hall-statue)
  if (room === 'club') {
    const name = clubState().board?.name || roomName('club');
    const b = clubBase();
    const crest = crestArt(clubState().board?.crest);
    const build = b.build ? `<small class="cb-plaque-build">${svg('clock')}${esc(t('clubBase.level.plaque', { n: b.build.to, left: buildLeft(b.build) }))}</small>` : '';
    return `<div class="dg-pill cb-pill"><button type="button" class="cb-plaque" data-action="open-club-board" aria-label="${esc(t('club.room.aria', { name }))}"><img src="${crest}" width="44" height="44" alt="" draggable="false"><span><b>${esc(name)}</b><i>${t('loop.quad.lv', { n: lvl })}</i>${build}</span></button>
      ${bankOpen() && !b.waiting ? `<button type="button" class="cb-bank" data-club-go="bank" aria-label="${esc(t('clubBase.bank.aria', { n: fmtNum(b.coins) }))}"><img src="icons/UI/club/bank2.webp" width="56" height="56" alt="" draggable="false"><b class="data-num">${fmtNum(b.coins)}</b><span class="cb-bank-plus">${svg('plus')}</span></button>` : ''}</div>`;
  }
  const s = gearState();
  const sport = SPORT_OF[room];
  const q = quadrantLevel(sport, s.inventory);
  const now = serverNow();
  const job = building(s.jobs, now).find((j) => (gearById(j.item_id)?.sport || propById(j.item_id)?.sport) === sport);
  const end = job ? Date.parse(job.finishes_at) : 0;
  return `<div class="dg-pill">
    <button class="dg-pill-name" data-action="open-sport-levels" data-sport="${sport}" aria-label="${esc(t('cp.roomAria', { room: roomName(room), n: lvl, q: q.level }))}"><b>${esc(roomName(room))}</b><i>${t('loop.quad.lv', { n: q.level })}</i></button>
    ${job ? `<span class="dg-pill-chip is-job" aria-label="${esc(t('loop.base.buildingAria', { name: gearById(job.item_id)?.name || propById(job.item_id)?.name || '' }))}">${svg('wrench')}<b data-ws-left="${end}">${clockLeft(end - now)}</b></span>` : ''}
  </div>`;
}

// the round buttons: a glossy ring (icons/UI/side/ring-<tone>.webp: gold for the shop and the
// kit bag down the left, navy for the next goal and the trophies in a row under the name) over
// a face of its own colour, a shade darker, and the icon standing in it: its lower half inside
// the rim, its top rising out past it, like the buttons round a game's home screen
const orb = (tone, src, attrs, extra = '', cls = '') => `<button class="dg-orb is-${tone}${cls}" ${attrs}><span class="dg-orb-ico"><img src="${src}" width="128" height="128" alt="" draggable="false"></span>${extra}</button>`;

/** The room's trophies (its feats won); in the locker room, the ones for all three together. */
function trophyOrb(room) {
  const sport = room === 'locker' ? 'cross' : SPORT_OF[room];
  const wonIds = new Set(featAwards().map((a) => a.featId));
  const feats = room === 'locker' ? featsFor('cross') : [...featsFor(sport), ...featsFor('cross')];
  const won = feats.filter((f) => wonIds.has(f.id)).length;
  return orb('navy', 'icons/UI/side/side-trophy.webp', `data-action="open-trophies" data-sport="${sport}" aria-label="${esc(t('feat.ui.boardAria', { n: won, total: feats.length }))}"`,
    `<b class="dg-orb-n data-num" aria-hidden="true">${won}</b>`);
}



/** The GYM tab (it was Profile). */
export function renderDiorama(ctx, avatarBtn = '') {
  const guest = visiting();
  setScenery(guest ? guestSetting('scenery') : store.getSettings().scenery);
  if (lastScenery && lastScenery !== scenery()) coverLoading();
  lastScenery = scenery(); warmScenery(lastScenery);
  const room = activeRoom();
  const ready = unseenFinished().length;
  const club = room === 'club';
  const paintOn = painting(geomOf(room));
  if (club && !paintOn) view.sel = null;   // things are only picked up while the layout is being edited
  return `<section class="dg-screen${guest || (club && clubVisit()) ? ' is-visit' : ''}${club ? ' is-club' : ''}${plotMode() && !club ? ' is-plot' : ''}${paintOn ? ' is-painting' : ''}" data-dg>
    <div class="dg-viewport" data-dg-vp tabindex="0" role="application" aria-roledescription="${esc(t('cp.roledesc'))}" aria-label="${esc(t('cp.vpAria'))}">
      <div class="dg-world" data-dg-world style="width:${envFor(room).w}px;height:${envFor(room).h}px"></div>
    </div>
    ${hud(ctx, avatarBtn)}
    ${roomPill(room, ctx)}
    <p class="dg-hint" data-dg-hint aria-live="polite"></p>
    <div class="dg-menu" data-dg-menu hidden>
      <h3 class="dg-menu-name" data-dg-menu-name></h3>
      <div class="dg-menu-btns">
        <button class="dg-sq" data-dg-open hidden><img alt="" width="64" height="64" draggable="false"><span></span><b class="dg-sq-n"></b></button>
        <button class="dg-sq" data-dg-sit hidden><img src="icons/Items/clan-chesterfield-armchair-a.webp" alt="" width="64" height="64" draggable="false"><span>${esc(t('clubRoom.sit'))}</span></button>
        <button class="dg-sq" data-dg-up hidden><img src="icons/Builders/face-blue.webp" alt="" width="64" height="64" draggable="false"><span>${esc(t('jobs.upgrade'))}</span><b class="dg-sq-n"></b></button>
        <button class="dg-sq" data-dg-scene hidden><img src="icons/UI/base/scenery.webp" alt="" width="64" height="64" draggable="false"><span>${esc(t('scenery.btn'))}</span></button>
        <button class="dg-sq" data-dg-rot hidden aria-label="${esc(t('cp.rotate'))}"><img src="icons/UI/rotate.webp" alt="" width="64" height="64" draggable="false"><span>${esc(t('cp.menu.rotate'))}</span></button>
        <button class="dg-sq" data-dg-stash aria-label="${esc(t('cp.menu.stashAria'))}"><img src="icons/UI/stash.webp" alt="" width="64" height="64" draggable="false"><span>${esc(t('cp.menu.stash'))}</span></button>
        ${isTester() ? `<button class="dg-sq" data-dg-size aria-label="${esc(t('cp.size.title'))}"><span class="dg-sq-i" aria-hidden="true">⇲</span><span>${esc(t('cp.size.btn'))}</span></button>` : ''}
      </div>
      ${isTester() ? `<div class="dg-size" data-dg-sizebox hidden>
        <div class="dg-size-row"><span>${esc(t('cp.size.w'))}</span><button type="button" data-dg-sz="0,-1" aria-label="−">−</button><b data-dg-szv="0"></b><button type="button" data-dg-sz="0,1" aria-label="+">+</button></div>
        <div class="dg-size-row"><span>${esc(t('cp.size.h'))}</span><button type="button" data-dg-sz="1,-1" aria-label="−">−</button><b data-dg-szv="1"></b><button type="button" data-dg-sz="1,1" aria-label="+">+</button></div>
        <div class="dg-size-row"><button type="button" data-dg-sz-reset>${esc(t('cp.size.reset'))}</button><button type="button" data-dg-sz-copy>${esc(t('cp.size.copy'))}</button></div>
      </div>` : ''}
    </div>
    <div class="dg-row"${club ? ' hidden' : ''}>
      ${orb('navy', 'icons/UI/side/side-target.webp', `data-action="open-next" aria-label="${esc(t('loop.base.next'))}"`)}
      ${trophyOrb(room)}
      ${orb('navy', 'icons/UI/side/side-settings.svg', `data-action="open-game-settings" aria-label="${esc(t('gameSet.title'))}"`, '', ' is-cog')}
      <button type="button" class="dg-friends" data-action="open-friends" aria-label="${esc(t('friends.title'))}">${svg('friend')}</button>
    </div>
    ${club ? `<div class="dg-side is-left">
      ${bankOpen() ? orb('gold', 'icons/Pixelart/GEAR/btn-shop.png', `data-club-go="shop" aria-label="${esc(t('clubBase.shop.title'))}"`) : ''}
      ${orb('gold', 'icons/Pixelart/GEAR/btn-wardrobe.webp', `data-club-go="bag" aria-label="${esc(t('clubBase.bag.title'))}"`)}
    </div>` : `<div class="dg-side is-left">
      ${orb('gold', 'icons/Pixelart/GEAR/btn-shop.png', `data-action="open-gear" aria-label="${esc(t('gear.shop'))}"`, ready ? `<i class="pg-dot" aria-label="${esc(t('loop.ws.readyN', { n: ready }))}">${ready}</i>` : '')}
      ${orb('gold', 'icons/Pixelart/GEAR/btn-wardrobe.webp', `data-action="open-wardrobe" aria-label="${esc(t('wardrobe.title'))}"`)}
      ${orb('gold', 'icons/Pixelart/GEAR/btn-inventory.png', `data-action="open-inventory" aria-label="${esc(t('gear.inventory'))}"`)}
    </div>`}
    ${club ? '' : `<div class="cx-float-slot" data-cx-float>${chestFloat()}</div>`}
    <div class="dg-side is-right">
      ${club ? '' : orb('gold', 'icons/UI/base/battle-pass2.webp', `data-action="open-battle-pass" aria-label="${esc(t('bp.title'))}"`)}
      ${club && clubState().board ? `<button type="button" class="cb-say" data-club-go="say" aria-label="${esc(t('clubBase.say.title'))}">${svg('chat')}</button>` : ''}
      ${club && clubState().board && !clubVisit() && voiceSupported() ? `<span data-mic-slot>${micBtn()}</span>` : ''}
      ${club && clubState().board && !clubVisit() ? emoteBtn() : ''}
      ${club && !canEditClub() ? '' : orb('gold', 'icons/UI/base/edit-base.webp', `data-dg-edit aria-label="${esc(t(club ? 'clubBase.edit' : 'walls.editOpen'))}"`)}
      ${!club && isTester() ? orb('navy', 'icons/UI/side/side-expand.webp', `data-dg-levels aria-label="${esc(t('testLevels.title'))}"`) : '<i class="dg-orb-gap"></i>'}
    </div>
    <div class="dg-menu" data-dg-tmenu hidden></div>
    <div class="dg-menu dg-wmenu" data-dg-wmenu hidden>
      <h3 class="dg-menu-name" data-dg-wname></h3>
      <div class="dg-menu-btns">
        <button class="dg-sq" data-dg-w="row"><img src="icons/UI/base/wall-row.webp" alt="" width="64" height="64" draggable="false"><span>${esc(t('walls.row'))}</span></button>
        <button class="dg-sq" data-dg-w="style"><img src="icons/UI/base/wall-style.webp" alt="" width="64" height="64" draggable="false"><i class="wl-sw" data-dg-wsw aria-hidden="true"></i><span>${esc(t('walls.style1'))}</span></button>
        <button class="dg-sq" data-dg-w="undo"><img src="icons/UI/base/undo.webp" alt="" width="64" height="64" draggable="false"><span>${esc(t('floorPaint.undo'))}</span></button>
        <button class="dg-sq" data-dg-w="remove"><img src="icons/UI/base/wall-remove.webp" alt="" width="64" height="64" draggable="false"><span>${esc(t('walls.remove'))}</span></button>
      </div>
    </div>
    ${trayHtml(geomOf(room))}
  </section>`;
}

// ---- the 3D runner on the treadmill (runner3d.js) -----------------------------------------

const YAW_KEY = 'moske-runner-yaw';
const runnerYaw = () => { try { return Number(localStorage.getItem(YAW_KEY)) || 0; } catch { return 0; } };

/** Your athlete as the wardrobe dressed them: the model, its clips, the tints and the accessories. */
function athlete(look = loadLook(), owned = ownedIds()) {
  const model = modelFor(look, owned); const gear = gearFor(look, owned);
  const clips = clipsFor(look);
  // the club race's moves too (race-<body>-clips.glb): the pool's freestyle, and 'win' after a level
  const race = /\/(male|female)-clips\.glb$/.exec(clips);
  return { model, clips, moves: race ? `models/chars/race-${race[1]}-clips.glb` : null, skin: skinTint(look.skin), eye: eyeColour(look.eyes), gear, hair: hairOf(look),
    // what makes it a different figure: a change here loads it again
    key: `${model}|${look.hairColour}|${gear.map((g) => g.id).join(',')}` };
}

/** Where the athlete stands on a machine (its `runner` spot), in the room's tiles, for base-gl.js. */
function machineSpot(it, p) {
  const s = { ...RUNNER_SPOT, yaw: 0, ...(it.runner?.[it.face] || {}) };
  // the machine is drawn bigger in the gym (townFit), round its footprint's middle: the spot grows with it
  const k = townFit(it) / (it.fit ?? 0.8); const cu = it.w / 2; const cv = it.h / 2;
  return { u: p.u + cu + (s.u - cu) * k, v: p.v + cv + (s.v - cv) * k, y: s.y * k, yaw: s.yaw + (runnerYaw() * Math.PI) / 180, scale: s.scale * k, pose: s.pose || null, ...(s.cut ? { cut: s.cut, id: it.id } : {}),
    // the bike: ridden on the 3D race bike of this level, its picture hidden meanwhile (base-gl.js)
    ...(s.bike ? { bike: s.bike, hide: it.id } : {}) };
}

/** What's running on an item, for its tag: { left, share } or null. */
function busyOn(it, now = Date.now()) {
  const d = drillsSaved();
  if (it.opens === 'drill' && d.active?.kind === drillOfItem(it.id)) { const s = drillNow(d.active, now); return { left: s.left, share: s.share }; }
  if (it.opens === 'recovery' && d.recovering?.tool === recoveryOfItem(it.id)) return recoveryNow(d.recovering, now);
  return null;
}
const mmss = (ms) => { const m = Math.ceil(ms / 1000); return m >= 3600 ? `${Math.floor(m / 3600)}h${String(Math.floor((m % 3600) / 60)).padStart(2, '0')}` : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };

/**
 * Put the runner on a treadmill item's element (once), sized by the room's floor:
 * the canvas lives inside the element, so it moves and stacks with it.
 */
function placeRunner(el, it, p, geom, src, still) {
  if (el._r3d && el._r3dFace === it.face) return;
  el._r3d?.dispose(); el._r3d = null;
  if (!webglOk()) return;
  const a = toWorld_(geom, ...Object.values(tileToPct(geom, p.u, p.v)));
  const b1 = toWorld_(geom, ...Object.values(tileToPct(geom, p.u + 1, p.v)));
  const c = toWorld_(geom, ...Object.values(tileToPct(geom, p.u + it.w / 2, p.v + it.h / 2)));
  const box = itemBox(it, p, geom, src);
  const img = el.querySelector('img');
  const aspect = img?.naturalWidth ? img.naturalHeight / img.naturalWidth : 609 / 768;
  const H = box.w * aspect;
  // the footprint's centre, in the element's own px (its box is the picture's)
  const anchor = { x: c[0] - (box.x - box.w / 2), y: c[1] - (box.y - H * (1 - box.pad)) };
  el._r3d = mountRunner(el, { tile: { ux: Math.abs(b1[0] - a[0]), uy: b1[1] - a[1] }, anchor, yaw: (runnerYaw() * Math.PI) / 180, still,
    spot: it.runner?.[it.face] || null, foot: { w: it.w, h: it.h }, char: athlete(), clip: runnerClip() });
  el._r3dFace = it.face;
}

/** The club screen's own buttons. */
// emotes (Tripo clips on the race bodies, tools/retarget-tripo.mjs): played where you stand, then back to idle
const EMOTES = EMOTE_IDS;   // wave is free, the rest are bought in the shop (js/core/emotes.js)
const EMOTE_S = 3;
const emoteBtn = () => `<span class="cb-emote-wrap"><button type="button" class="cb-say cb-emote" data-club-go="emote" aria-haspopup="true" aria-expanded="false" aria-label="${esc(t('clubBase.emote.title'))}"><img src="icons/UI/bluff/cheer.webp" alt=""></button>
  <span class="cb-emotes" data-cb-emotes hidden></span></span>`;
const emoteList = () => `${myEmotes().map((e) => `<button type="button" class="b2 is-cream" data-club-emote="${e}"><img src="icons/UI/emotes/${e}.webp" alt="">${esc(t(`clubBase.emote.${e}`))}</button>`).join('')}
  ${myEmotes().length < EMOTES.length ? `<button type="button" class="b2 is-mint cb-emote-more" data-club-emote-shop>${esc(t('emoteShop.more'))}</button>` : ''}`;
function emoteTray(open) {
  const tray = document.querySelector('[data-cb-emotes]'); const b = document.querySelector('.cb-emote');
  if (!tray) return;
  const on = open ?? tray.hidden;
  if (on) tray.innerHTML = emoteList();
  tray.hidden = !on; b?.setAttribute('aria-expanded', String(on));
}
function playEmote(e) {
  emoteTray(false);
  if (!ownsEmote(e)) return;
  if (!walk.w || walk.w.walking() || walk.w.seated()) { toast(esc(t('clubBase.emote.stand'))); return; }
  haptic('select'); walk.w.cheer(e, EMOTE_S); sendEmote(e);
}
onClubEmote(({ id, e }) => { if (EMOTES.includes(e)) mates.get(id)?.w?.cheer?.(e, EMOTE_S); });
document.addEventListener('click', (ev) => {
  const b = ev.target.closest?.('[data-club-emote]'); if (b) { playEmote(b.dataset.clubEmote); return; }
  if (ev.target.closest?.('[data-club-emote-shop]')) { emoteTray(false); openShop({}, { tab: 'clothes', focus: 'emotes' }); return; }
  if (!ev.target.closest?.('.cb-emote-wrap')) emoteTray(false);
});
const CLUB_GO = { emote: () => emoteTray(), voice: () => micTap(() => joinVoice()), 'voice-list': () => openVoiceList(), shop: () => openClubShop(), bag: () => openBag(), bank: () => openBank(), say: () => openSay(), home: () => endClubVisit(), profile: () => openClubProfile(clubVisit()) };
/** What the club's own things open. */
const CLUB_OPENS = { level: () => openLevel(), whiteboard: () => openWhiteboard(), chess: () => openChess(), falsestart: () => openFalseStart(), gels: () => openCounter('gel-stand'), coffee: () => openCounter('coffee-shop') };

// ---- the stage ---------------------------------------------------------------------------

const view = { v: null, sel: null, tick: null };

// ---- your athlete on the floor (walker.js, docs/WALKING.md) -------------------------------
// The athlete lives in one room and stays there when you look at another. It wanders the floor
// between rests; start training on a machine and it walks to it (coming into that room at the
// middle of the floor first), then gets on. Where it is stays on this device.

const ATH_KEY = 'moske-athlete';
const athSaved = () => {
  try {
    const a = JSON.parse(localStorage.getItem(ATH_KEY));
    // on the single-plot base there's only the plot: one left in an old room (the run room's treadmill) comes back to it
    if (a && STAGE_ROOMS.includes(a.room) && (!plotMode() || a.room === 'locker')) return a;
  } catch { /* none yet */ }
  return { room: 'locker', u: null, v: null, at: null, use: null };
};
// a treadmill is got on from the back of its belt: away from where the runner faces
const getOnSide = (it) => { const y = it?.runner?.[it.face]?.yaw; return y == null ? null : [-Math.round(Math.sin(y)), -Math.round(Math.cos(y))]; };
const athSave = (a) => { try { localStorage.setItem(ATH_KEY, JSON.stringify(a)); } catch { /* private mode */ } };
// the builders at work on the base (syncBuilders): who → { w: their walker, target, gl }
const crewWalk = new Map();
/** A builder's model and clips (tools/build-characters.mjs; green plays the blue one's clips). */
const builderChar = (who) => ({ key: `mech-${who}`, model: `models/chars/mechanic-${who}.glb`, clips: `models/chars/mechanic-${who === 'green' ? 'blue' : who}-clips.glb` });

// the clubmates in the club room (syncPeople): user → { w: their walker, tag, at }
const mates = new Map();
const pets = new Map();   // the club's pets in the room: house id -> { w, tag, gl, key }
const EVERYTHING = [...ALL_OUTFITS, ...SKINS.map((k) => k.id)];
// the club room changed, or someone in it moved
let roomTimer = 0;
onClubRoom((why) => {
  if (why === 'failed') toast(esc(/club:/.test(String(roomFailure()?.message)) ? baseError(roomFailure()) : t('clubRoom.failed')));
  else if (why === 'people') { if (inClub) walk.redraw?.(); }
  else { clearTimeout(roomTimer); roomTimer = setTimeout(redrawClub, 0); }
});
const goRoom = () => document.dispatchEvent(new CustomEvent('dg-room', { bubbles: true }));
// its level, its things or its bank; a visit begun or over
const redrawClub = () => { if (view.held) { view.late = true; return; } if (inClub) goRoom(); };
onClubBase(() => { clearTimeout(roomTimer); roomTimer = setTimeout(redrawClub, 0); });
onClubVisit(() => { view.v = null; view.sel = null; walk.club = null; walk.w?.dispose(); walk.w = null; closePaint(); coverLoading(); });
onTalk(() => { if (inClub) walk.redraw?.(); });
// voice: redraw only the mic, and ring the name tags of whoever is talking
onVoice((v) => {
  const slot = document.querySelector('[data-mic-slot]');
  if (slot) { slot.innerHTML = micBtn(); slot.querySelectorAll('[data-club-go]').forEach((b) => b.addEventListener('click', () => { haptic('tick'); CLUB_GO[b.dataset.clubGo]?.(); })); }
  // a moving wave by the name of whoever is speaking (not those you've muted)
  document.querySelectorAll('.dg-name[data-uid]').forEach((el) => el.classList.toggle('is-talking', v.talking.has(el.dataset.uid)));
  document.querySelector('.dg-name.is-me')?.classList.toggle('is-talking', v.talking.has('me'));
});

// the walker on screen, and what the stage it's on looks like now (kept fresh on every render)
const walk = { w: null, room: null, going: null, grid: null, redraw: null };
// the room's level per room, as the stage last worked it out (the stash's pictures use it)
let lastLevels = {};
export const itemLevels = () => lastLevels;
const itemsOwned = () => (inClub ? clubItems() : placeablesFor([...(visiting() ? visiting().gear || [] : gearState().inventory), ...baseItemRows()], ALL_ROOMS, { plot: plotMode() }));
/** The levels everything of the club is drawn at: they all go up with the club. */
const clubArtLevels = (n = clubLevel()) => ({ locker: n, run: n, bike: n, gels: counterTier('gel-stand', n), coffee: counterTier('coffee-shop', n), hall: n, items: new Proxy({}, { get: (_, id) => machineLevel(String(id), n), has: () => true }) });

/** Is there a wall on this tile of a floor? (u, v) → bool */
function wallBusy(geom) {
  const walls = WE.wallsOf(geom); const n = unitOf(geom);
  return (u, v) => !!walls[snap(u, v, n).join(',')];
}
/** The base's walls (2 x 2) look about half a tile wider than their squares: items keep one tile off them, or they'd
 *  stand in the wall. A wall's own squares plus the ring round them. (The club room's walls are thin: no ring.) */
const GAP = (geom) => (unitOf(geom) > 1 ? 1 : 0);
function wallNear(geom) {
  const wall = wallBusy(geom); const d = GAP(geom);
  if (!d) return wall;
  return (u, v) => { for (let a = -d; a <= d; a++) for (let b = -d; b <= d; b++) if (wall(u + a, v + b)) return true; return false; };
}
/** The base's machines at the level their builders' jobs have taken them to. */
const machineLevels = () => Object.fromEntries(Object.keys(ITEM_UNLOCKS).map((id) => [id, buildingLevel(id)]));
// what a builder's job on this item is for: the statue's is the hall's (jobs.js)
const jobTarget = (it) => (it.core ? HALL : it.id);

/** Rooms whose items only ever stand there: taken from the stash anywhere, they go to that room. */
const OWN_ROOM = new Set(['run']);

/**
 * Set an item from the stash down on the first free spot (the middle of the floor first), pick it
 * up, and take the camera to it. It goes in the room on the stage, unless it belongs to a room of
 * its own (OWN_ROOM): then it goes there, and the stage flies over to it under the clouds.
 * False when it doesn't fit.
 */
export function takeFromStash(id) {
  let here = activeRoom();
  const base = itemsOwned().find((x) => x.id === id);
  if (!base || !canEditClub()) return false;   // nothing of the old base has anywhere to stand
  // on the single-plot base there are no other rooms: what lived in one (the treadmill) goes on the plot
  const room = base && !plotMode() && OWN_ROOM.has(base.home) && geomOf(base.home) ? base.home : here;
  const geom = geomOf(room);
  const saved = savedPlacements();
  const it = orient(base, saved[id]?.face);
  if (!it || !geom) return false;
  const spot = firstFree(geom, room, it, resolvePlacements(stageLayout(), itemsOwned(), saved), wallNear(geom));
  if (!spot) return false;
  savePlacement(id, { ...spot, ...(it.faces ? { face: it.face } : {}) });
  view.sel = id;
  view.focus = id;
  view.travel = room !== here ? { from: here, to: room, id } : null;
  return true;
}
// the world's DOM, kept between renders (see wireDiorama)
const stage = { world: null, gen: 0, env: envFor('locker') };
// a point of a room's art in the world it stands in now
const toWorld_ = (geom, x, y) => roomPctToWorld(geom, x, y, stage.env);

const pt = (p) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`;
const poly = (corners, cls, extra = '') => `<polygon class="${cls}" points="${corners.map(pt).join(' ')}"${extra}/>`;

/**
 * The four arrows round a footprint, flat on the floor: chunky arrows one tile
 * out from each side, pointing away along the floor's axes (NE, SE, SW, NW).
 */
function arrows(geom, it, p) {
  const { u, v } = p; const w = it.w; const h = it.h; const ref = [u + w / 2, v + h / 2];
  // an arrow in floor units along axis a (the other axis b), from `from` outwards by `dir`
  const arrow = (axis, dir, mid) => {
    const out = geom === 'plot-48' && !it.flat && !it.divider ? 0.6 : 0.2;   // clear of the gym's bigger pictures (townFit)
    const base = dir > 0 ? (axis === 'u' ? u + w : v + h) + out : (axis === 'u' ? u : v) - out;
    const shape = [[0, -0.18], [0.45, -0.18], [0.45, -0.42], [0.95, 0], [0.45, 0.42], [0.45, 0.18], [0, 0.18]];
    return shape.map(([a, b]) => {
      const along = base + a * dir;
      // drawn at the item's height (on the raised platform an arrow past the floor's edge would drop to the lawn)
      return axis === 'u' ? tileToPct(geom, along, mid + b, ref) : tileToPct(geom, mid + b, along, ref);
    });
  };
  const set = [['+u', arrow('u', 1, v + h / 2)], ['-u', arrow('u', -1, v + h / 2)], ['+v', arrow('v', 1, u + w / 2)], ['-v', arrow('v', -1, u + w / 2)]];
  return set.map(([dir, pts]) => poly(pts, 'dg-arrow', ` data-nudge="${dir}" role="button" aria-label="${esc(t(`cp.nudge.${dir}`))}"`)).join('');
}

/** The green arrow past a ghost wall (wall-edit.js), flat on the floor, pointing the way it grows. */
function growArrow(geom, g, n) {
  const ref = [g.u + n / 2, g.v + n / 2];
  const d = g.dir[0] === '+' ? 1 : -1; const alongU = g.dir[1] === 'u';
  const base = (alongU ? g.u : g.v) + (d > 0 ? n : 0) + 0.1 * n * d;
  const mid = alongU ? ref[1] : ref[0];
  const pts = [[0, -0.22], [0.35, -0.22], [0.35, -0.5], [0.95, 0], [0.35, 0.5], [0.35, 0.22], [0, 0.22]].map(([a, b]) => (alongU
    ? tileToPct(geom, base + a * n * d, mid + b * n, ref) : tileToPct(geom, mid + b * n, base + a * n * d, ref)));
  return poly(pts, 'dg-arrow is-grow', ` data-grow="${g.dir}"`);
}

/**
 * Where an item stands in the world. Its picture is set down inside its
 * footprint, concentric with it: the object's base covers `fit` of the
 * footprint (0.8 by default), so it sits within the blue lines, its foot on the
 * front corner of that smaller diamond. The picture's own measures (item-fit.js)
 * say how wide the object is inside the file and how much empty space is under it.
 * Returns the picture's box (x, y = the object's foot, w) and the floor shadow.
 */
function itemBox(it, p, geom, src) {
  const pts = boxCorners(geom, p.u, p.v, it.w, it.h).map((c) => toWorld_(geom, c.x, c.y));
  const xs = pts.map((q) => q[0]); const ys = pts.map((q) => q[1]);
  const minX = Math.min(...xs); const maxX = Math.max(...xs);
  const minY = Math.min(...ys); const maxY = Math.max(...ys);
  const cx = (minX + maxX) / 2; const cy = (minY + maxY) / 2;
  const fit = geom === 'plot-48' ? townFit(it) : it.fit ?? 0.8;
  const f = fitOf(src);
  const w = ((maxX - minX) * fit) / f.w;
  return { x: cx + (0.5 - f.mid) * w, y: cy + ((maxY - minY) / 2) * fit, w, pad: f.pad, cx, cy, sw: (maxX - minX) * fit, sh: (maxY - minY) * fit };
}

// a wall's depth among the items: the world y of its footprint's front corner (items are stacked the same way)

/** The world's pictures that aren't drawn while far off the screen (cull, in render). */
const CULLED = '.dg-env > img, .dg-tower > img, .dg-plots > img:not(.dg-truck)';

// ---- the tape round a room's 8 × 8, until it's expanded (docs/ROOMS-16-NEXT.md) ----------------

const TAPE_W = 0.42; // the tape's width, in tiles
const TAPE_H = 48; const TAPE_L = 256; // icons/UI/tape.webp: one repeat a tile

/** Lay the tape along the limit's two open sides and dim the floor outside it. */
function drawTape(artEl, geom, rw, rh) {
  let el = artEl.querySelector('.dg-tape');
  const lim = ROOM_GEOMETRY[geom]?.limit;
  if (!lim) { el?.remove(); return; }
  const key = `${geom}:${rw}x${rh}`;
  if (el?.dataset.key === key) return;
  el?.remove();
  el = document.createElement('div');
  el.className = 'dg-tape'; el.dataset.key = key;
  const g = ROOM_GEOMETRY[geom];
  const at = (u, v) => { const p = tileToPct(geom, u, v); return [p.x / 100 * rw, p.y / 100 * rh]; };
  const pctAt = (u, v) => { const p = tileToPct(geom, u, v); return `${p.x.toFixed(3)},${p.y.toFixed(3)}`; };
  // the floor beyond the tape, dimmed: everything but the back corner
  const beyond = [[lim, 0], [g.cols, 0], [g.cols, g.rows], [0, g.rows], [0, lim], [lim, lim]];
  const strip = (from, to, across) => {
    const [x0, y0] = at(...from); const [x1, y1] = at(...to); const [cx, cy] = at(from[0] + across[0], from[1] + across[1]);
    const len = TAPE_L * lim;
    const m = [(x1 - x0) / len, (y1 - y0) / len, (cx - x0) / TAPE_H, (cy - y0) / TAPE_H, x0, y0];
    return `<i style="width:${len}px;height:${TAPE_H}px;transform:matrix(${m.map((n) => +n.toFixed(5)).join(',')})"></i>`;
  };
  const w = TAPE_W; const h = w / 2;
  el.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="${beyond.map(([u, v]) => pctAt(u, v)).join(' ')}"/></svg>
    ${strip([lim - h, 0], [lim - h, lim + h], [w, 0])}${strip([0, lim - h], [lim + h, lim - h], [0, w])}`;
  artEl.querySelector('.dg-floor').before(el);
}

const ENTER = 'cubic-bezier(0.16, 1, 0.3, 1)';   // js/core/spring.js: things arriving

/** Wire the stage in `root` (the view). */
export function wireDiorama(root, ctx) {
  const vp = root.querySelector('[data-dg-vp]');
  let worldEl = root.querySelector('[data-dg-world]');
  const hint = root.querySelector('[data-dg-hint]');
  if (!vp || !worldEl) return;
  const reduced = () => prefersReducedMotion() || document.body.classList.contains('rm');
  const room = activeRoom();
  const geom = geomOf(room);
  const s = gearState();
  const inv = s.inventory;
  // the size editor's sizes on this device (testers), or the ones in item-sizes.js
  applySizes(isTester() ? localSizes() : {});
  fitShowcase({ ...machineLevels(), ...testItemLevels() }[SHOWCASE]);   // its footprint grows with its level
  const inTheClub = room === 'club';
  if (inTheClub) { setClubSize(sizeOf(clubLevel())); setClubOpen(sizeOf(clubLevel())); startTalk(); }
  const items = itemsOwned();
  const artOpts = { inventory: inv, rider: sceneFor('bike', levelOf('bike', ctx))?.entry?.char || '',
    levels: { locker: levelOf('locker', ctx), run: levelOf('run', ctx), bike: levelOf('bike', ctx), gels: standLevel(), coffee: shopLevel(), hall: testBaseLevel() || buildingLevel(HALL), items: { ...machineLevels(), ...testItemLevels() } } };
  if (inTheClub) artOpts.levels = clubArtLevels();
  lastLevels = artOpts.levels;
  // an item as it stands now: in its facing (placement.js orient), its footprint turned with it
  const itemAt = (id) => orient(items.find((x) => x.id === id) || placeableById(id), placements[id]?.face);
  // a builder can take it up a level (the old base; the club's things go up with the club)
  const upTarget = (it) => !inTheClub && isTarget(jobTarget(it));
  const editing = () => !inTheClub || painting(geom);
  // a building a builder's on shows its construction picture (placement.js `build`), once it's painted
  const artOf = (it) => (!inTheClub && it.build && buildingJob(it.id) ? it.build(it.face) : it.art({ ...artOpts, face: it.face }));
  let placements = resolvePlacements(stageLayout(), items, savedPlacements());
  if (view.sel && placements[view.sel]?.room !== room) view.sel = null;
  const [rw, rh] = ROOM_SIZE[geom];
  const env = envFor(room, geom);
  stage.env = env;
  const M = roomPlacement(geom, env);

  // The world is built once and kept across renders (the app re-renders the
  // whole tab often): the terrain and the room stay painted, the floor's lines
  // are redrawn, items are moved in place and a new room's art only goes up
  // once it's decoded. Nothing ever flashes to the background colour.
  if (stage.world && stage.world !== worldEl) { worldEl.replaceWith(stage.world); worldEl = stage.world; }
  stage.world = worldEl;
  const gen = ++stage.gen;
  if (!worldEl.querySelector('.dg-env')) {
    worldEl.innerHTML = `<div class="dg-env"></div>
      <div class="dg-room-art"><img alt="" draggable="false">
        <svg class="dg-floor" viewBox="0 0 100 100" preserveAspectRatio="none"><g class="dg-cells"></g><g class="dg-arrows"></g></svg>
      </div>
      <div class="dg-shadows"></div>
      <div class="dg-items"></div>
      <div class="dg-sky" aria-hidden="true"></div>`;
  }
  // ?three=1: the base is drawn by three.js (base-gl.js); the item buttons stay, see-through, for
  // their tags and keyboard focus, and a finger finds its item by the pixels drawn (itemUnder)
  if (webglOk() && !stage.gl) {
    const gl = stage.gl = mountBaseGL(worldEl.querySelector('.dg-items'), { reduced: () => prefersReducedMotion() || document.body.classList.contains('rm'), lite: bootTier >= 1 });
    loadingScreen(gl);
    globalThis.__baseGL = gl;   // for checking the loading from the console
    if (crashedLast) setTimeout(() => toast(t('boot.lite')), 1200);
    gl.ready.then((ok) => {
      // no three.js after all: the map's tiles load in the page
      if (!ok) { for (const im of worldEl.querySelectorAll('img[data-gl-src]:not([src])')) im.src = im.dataset.glSrc; return; }
      walk.w?.dispose(); walk.w = null;   // its own canvas goes; it comes back drawn by three.js
      walk.redraw?.();
    });
  }
  const glOn = () => !!stage.gl?.on();
  stage.gl?.setRoom(`${geom}|${M.join(',')}`, (u, v) => toWorld_(geom, ...Object.values(tileToPct(geom, u, v))), ROOM_GEOMETRY[geom].cols, ROOM_GEOMETRY[geom].rows,
    // the ground's height at a tile, in world px (the plot's raised platform), for the 3D athlete
    ROOM_GEOMETRY[geom].raised ? (u, v) => toWorld_(geom, 0, liftPctAt(geom, u, v))[1] - toWorld_(geom, 0, 0)[1] : null, geom === 'plot-48' ? TOWN_PEOPLE : 1);
  // the world this room stands in (a floor of the city tower, or the terrain)
  worldEl.style.width = `${env.w}px`; worldEl.style.height = `${env.h}px`;
  const envImg = worldEl.querySelector('.dg-env');
  // the picture of the world: the city in tiles, or the terrain in one
  const parts = env.tiles || [{ src: env.src, x: 0, y: 0, w: env.w, h: env.h }];
  // the club's walls at its level, and the floor it hasn't opened yet, over the painted floor (club-walls.js)
  const wallSet = inTheClub ? CLUB_WALLS[clubLevel()]?.tiles || [] : [];
  const envKey = [...parts, ...wallSet].map((p) => p.src).join('|');
  if (envImg.dataset.key !== envKey) {
    envImg.dataset.key = envKey;
    // each tile starts as its small copy; cull() swaps in the full one once zoomed in on it
    // with three.js on, the page's copy never loads: three.js loads the picture itself (base-gl.js srcOf)
    const glSrc = stage.gl ? 'class="gl-on" data-gl-src' : 'src';
    envImg.innerHTML = parts.map((p) => `<img ${glSrc}="${p.small || p.src}" data-full="${p.src}" data-small="${p.small || p.src}" alt="" draggable="false" decoding="async"
      style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px">`).join('')
      + wallSet.map((p) => `<img ${stage.gl ? 'class="gl-on dg-wallset" data-gl-src' : 'class="dg-wallset" src'}="${p.src}" alt="" draggable="false" decoding="async" style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px">`).join('');
  }
  // the tower's storeys and its roof slab, stacked on the street floor for this room's floor
  let towerEl = worldEl.querySelector('.dg-tower');
  if (!towerEl) { towerEl = document.createElement('div'); towerEl.className = 'dg-tower'; envImg.after(towerEl); }
  layPieces(worldEl, env.plotBase ? townPieces(lastLevels.hall) : env.tower || [], !!stage.gl);
  // the railing round the slab: its back half behind the room, its front half in front of it
  // (over the room and what stands in it), so the room stands inside it
  // (a part is one picture, or a list of them: the base's walls, a picture a side)
  for (const part of ['back', 'front']) {
    const want = [env.rail?.[part]].flat().filter(Boolean);
    const els = [...worldEl.querySelectorAll(`.dg-rail.is-${part}`)];
    els.slice(want.length).forEach((e) => e.remove());
    want.forEach((r, i) => {
      let el = els[i];
      if (!el) {
        el = document.createElement('img');
        el.className = `dg-rail is-${part}`; el.alt = ''; el.draggable = false; el.decoding = 'async';
        const prev = worldEl.querySelectorAll(`.dg-rail.is-${part}`);
        if (prev.length) prev[prev.length - 1].after(el);
        else if (part === 'back') worldEl.querySelector('.dg-room-art').before(el); else worldEl.querySelector('.dg-items').after(el);
      }
      // as the tower's: three.js loads its own copy, so the page's isn't fetched as well
      if (stage.gl) { if ((el.getAttribute('src') || el.dataset.glSrc) !== r.src) { el.removeAttribute('src'); el.classList.add('gl-on'); el.dataset.glSrc = r.src; } }
      else if (el.getAttribute('src') !== r.src) el.src = r.src;
      Object.assign(el.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
    });
  }
  // the layer over the 3D canvas for what floats over the map (the club buildings' name tags). It has no size
  // of its own, so it costs only what's in it.
  let front = stage.front;
  if (!front) { front = stage.front = document.createElement('div'); front.className = 'dg-front'; }
  vp.append(front);
  // an item's picture and its shadow on the floor move together
  const moveEl = (el, it, u, v) => {
    const b = itemBox(it, { u, v }, geom, artOf(it));
    el.style.left = `${b.x.toFixed(1)}px`; el.style.top = `${b.y.toFixed(1)}px`; el.style.width = `${b.w.toFixed(1)}px`;
    el.style.setProperty('--lift', b.pad);
    el.style.zIndex = String(it.flat ? 1 : Math.round(b.y));
    // for base-gl.js: the footprint's middle (its depth among the others), and whether it lies flat
    el.dataset.uv = `${u + it.w / 2},${v + it.h / 2}`;
    if (it.flat) el.dataset.flat = '1';
    const sh = worldEl.querySelector(`.dg-shadow[data-for="${it.id}"]`);
    if (sh) Object.assign(sh.style, { left: `${b.cx.toFixed(1)}px`, top: `${b.cy.toFixed(1)}px`, width: `${b.sw.toFixed(1)}px`, height: `${b.sh.toFixed(1)}px` });
  };
  const board = boardCount(ctx.workouts);
  // what's on show in the trophy cabinets, out of the best cabinet standing
  const shelf = () => {
    const slots = displaySlots(Object.keys(placements).map(placeableById));
    return { slots, n: Math.min(trophiesShown().length, slots) };
  };
  const openItem = (it) => {
    if (inTheClub && it?.opens === 'clubtrophies') { openClubTrophies(clubVisit()?.id ?? clubVisit() ?? clubState().board?.id); return; }
    if (inTheClub && it?.opens === 'hotline') { openHotline({ member: !clubVisit() }); return; }
    if (inTheClub && it?.opens === 'news') { openNews(); return; }
    if (inTheClub && it?.opens === 'photos') { openPhotos(clubVisit()?.id ?? clubVisit() ?? clubState().board?.id, { lead: !clubVisit() && canEditClub(), member: !clubVisit() }); return; }
    if (inTheClub && it?.opens === 'pet') { openPet(it.id, { lead: !clubVisit() && canEditClub() }); return; }
    if (inTheClub && clubVisit()) { if (it?.opens === 'level') openClubProfile(clubVisit()); return; }
    if (inTheClub && CLUB_OPENS[it?.opens]) { CLUB_OPENS[it.opens](); return; }
    if (it?.opens === 'missions') openMissionBoard(ctx);
    else if (it?.opens === 'trophies') openTrophyDisplay();
    else if (it?.opens === 'showcase') openShowcase(artOpts.levels.items[SHOWCASE]);
    else if (it?.opens === 'gels') openGelStand();   // each says so and stays shut while it's being upgraded
    else if (it?.opens === 'coffee') openCoffeeShop();
    if (it?.opens === 'drill' || it?.opens === 'recovery') athSave({ ...athSaved(), use: it.id });
    if (it?.opens === 'drill') openDrill(drillOfItem(it.id));
    else if (it?.opens === 'recovery') openRecovery(recoveryOfItem(it.id));
  };
  // the item the athlete is using: the treadmill during a drill, the ice bath while recovering
  const inUse = () => {
    const d = drillsSaved();
    const kind = d.active ? 'drill' : d.recovering ? 'recovery' : null;
    if (!kind) return null;
    const ok = (id) => !!placements[id] && itemAt(id)?.opens === kind
      && (kind === 'drill' ? drillOfItem(id) === d.active.kind : recoveryOfItem(id) === d.recovering.tool);
    const use = athSaved().use;
    const id = ok(use) ? use : Object.keys(placements).find(ok);
    return id ? { id, kind, p: placements[id] } : null;
  };
  const hideAthlete = () => { walk.w?.dispose(); walk.w = null; walk.going = null; worldEl.querySelector('.dg-name.is-me')?.remove(); };
  /** The note while your athlete is out training: 'Your athlete is swimming on your base'. */
  const awayNote = (kind) => {
    let el = root.querySelector('.dg-away');
    if (!kind) { el?.remove(); return; }
    if (!el) { el = document.createElement('p'); el.className = 'dg-away'; el.setAttribute('role', 'status'); root.appendChild(el); }
    const txt = t(`drill.away.${kind}`);
    if (el.textContent !== txt) el.textContent = txt;
  };
  const gridFor = (r) => floorGrid(geomOf(r), r, placements);
  // the same floor with your walls in the way
  const walled = (g) => { const wall = wallBusy(geom); return { ...g, free: (u, v) => g.free(u, v) && !wall(u, v) }; };
  /** The way there: round the walls, or through them when they close it off (nobody's ever shut in). */
  const wayTo = (from, to) => { const g = gridFor(room); return findPath(walled(g), from, to) || findPath(g, from, to); };
  /** The nearest tile to (u, v) that can be walked to, and the way: { tile, way }, or null. */
  const nearTile = (from, u, v, far = 3) => {
    // a tile off the walls if there's one near, else any free one (a wall can stand right where you tapped)
    const g0 = gridFor(room); const gw = walled(g0);
    const g = (() => { for (let a = u - far; a <= u + far; a++) for (let b = v - far; b <= v + far; b++) if (gw.free(a, b)) return gw; return g0; })();
    const near = [];
    for (let a = u - far; a <= u + far; a++) for (let b = v - far; b <= v + far; b++) if (g.free(a, b)) near.push([a, b]);
    near.sort((p, q) => Math.hypot(p[0] - u, p[1] - v) - Math.hypot(q[0] - u, q[1] - v));
    for (const tile of near.slice(0, 12)) { const way = wayTo(from, tile); if (way) return { tile, way }; }
    return null;
  };
  /** A seat by its name ('clan-ottoman:0'), where it stands now. */
  const seatOf = (key) => { const [id, n] = String(key || '').split(':'); return placements[id]?.room === room ? seatAt(itemAt(id), placements[id], Number(n) || 0) : null; };
  const tell = () => { const [u, v] = walk.w.tile(); clubHere({ u, v, sit: walk.sit || null, look: lookNow() }); };
  const lookNow = () => { const { cls, ...l } = loadLook(); return l; };
  const namesLayer = () => {
    let layer = worldEl.querySelector('.dg-names');
    if (!layer) { layer = document.createElement('div'); layer.className = 'dg-names'; worldEl.querySelector('.dg-items').after(layer); }
    return layer;
  };
  /** A figure's body with its tag going along over its head. */
  const tagged = (body, tag) => {
    const { ux } = tileVec();
    // the top of the figure's head where the renderer draws it (standing, or on its cushion sitting), so zooming or
    // sitting never puts the name on the face; the 6px gap stays 6px on screen at any zoom
    let wait = 0;
    const over = (u, v, seat, n = 0) => {
      const head = stage.gl?.headAt?.(u, v, seat);
      clearTimeout(wait);   // the renderer's view not in yet: place it again in a moment (a still figure isn't moved again)
      if (!head && n < 20) wait = setTimeout(() => { if (tag.isConnected) over(u, v, seat, n + 1); }, 150);
      const [x, y] = head || (() => { const [a, b] = toWorld_(geom, ...Object.values(tileToPct(geom, u, v))); return [a, b - (seat == null ? 2.3 : seat + 2.45) * ux * 1.225]; })();
      tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(var(--job-inv, 1)) translate(-50%, calc(-100% - 6px))`;
    };
    return { ...body, at: (u, v) => { body.at(u, v); over(u, v, null); }, sit: (s) => { body.sit(s); if (s) over(s.u, s.v, s.y); } };
  };
  const myTag = () => { worldEl.querySelector('.dg-name.is-me')?.remove(); const tag = document.createElement('i'); tag.className = 'dg-name is-me'; namesLayer().append(tag); return tag; };
  /** What each one just said in the club chat, over their head (club-talk.js). */
  const syncTalk = () => {
    if (!inTheClub) return;
    const say = (tag, id) => {
      if (!tag) return;
      const text = clubVisit() ? '' : talkOf(id); let b = tag.querySelector('.cb-bubble');
      if (!text) { if (b && !b.classList.contains('is-out')) { b.classList.add('is-out'); setTimeout(() => b.remove(), 160); } return; }
      if (b && !b.classList.contains('is-out') && b.textContent === text) return;
      b?.remove(); b = document.createElement('em'); b.className = 'cb-bubble'; b.textContent = text; tag.prepend(b);
    };
    say(worldEl.querySelector('.dg-name.is-me'), 'me');
    for (const [id, m] of mates) say(m.tag, id);
  };
  /** A clubmate's name on a plate of their 1v1 rank (its emblem, its colours), with a wave by it while they speak. */
  const plate = (tag, id, name) => {
    const mem = (clubState().board?.members || clubVisit()?.members || []).find((x) => x.user_id === id);
    const rk = duelRankOf(Number(mem?.trophies) || 0);
    if (tag.dataset.rk !== rk.id || tag.dataset.nm !== name) {
      tag.dataset.rk = rk.id; tag.dataset.nm = name;
      tag.className = `dg-name rk-${rk.key}${tag.classList.contains('is-away') ? ' is-away' : ''}${tag.classList.contains('is-talking') ? ' is-talking' : ''}`;
      const bubble = tag.querySelector('.cb-bubble');
      tag.innerHTML = `<img class="dg-rk" src="${rankArt(rk)}" width="22" height="22" alt=""><span>${esc(name)}</span>${WAVE}`;
      tag.setAttribute('aria-label', `${name}, ${rankLabel(rk)}`);
      if (bubble) tag.prepend(bubble);
    }
  };
  /** You in the club room: where you last were, walked by your taps. */
  const syncMe = (shown) => {
    if (!shown || !webglOk()) return;
    const char = athlete();
    const g = gridFor(room);
    if (walk.w && (walk.room !== room || walk.w.model !== char.key)) { walk.w.dispose(); walk.w = null; }
    walk.grid = () => walled(gridFor(room)); walk.redraw = draw;   // wandering keeps off the walls
    if (!walk.w) {
      const was = walk.room === room && walk.club ? walk.club : myClubSpot();
      const start = was && g.free(was.u, was.v) ? [was.u, was.v] : freeByDistance(g, g.cols / 2, g.rows * 0.55).find(([u, v]) => !clubPeople().some((p) => p.u === u && p.v === v));
      if (!start) return;
      walk.room = room; walk.going = null; walk.sit = null;
      walk.w = mountWalker(worldEl.querySelector('.dg-items'), {
        at: start, tile: tileVec(), char, still: reduced(),
        toPx: (u, v) => toWorld_(geom, ...Object.values(tileToPct(geom, u, v))),
        grid: () => walk.grid(),
        body: glOn() ? tagged(stage.gl.body(char), myTag()) : null,
      });
      if (was?.sit && seatOf(was.sit)) { walk.sit = was.sit; walk.w.sit(seatOf(was.sit)); }
    } else if (glOn()) stage.gl.tint(char);
    walk.w.wander(false, true);
    // the seat was moved from under you, or taken away
    if (walk.sit) { const s = seatOf(walk.sit); walk.w.sit(s); if (!s) walk.sit = null; }
    if (!walk.w.walking() && !g.free(...walk.w.tile())) { const to = freeByDistance(g, ...walk.w.tile())[0]; if (to && !walk.sit) walk.w.jump(to); }
    walk.club = { u: walk.w.tile()[0], v: walk.w.tile()[1], sit: walk.sit };
    if (!walk.w.walking()) tell();
  };
  /** The clubmates in the room: each walks to where they are now, or sits there, with their name over them. */
  const syncPeople = (shown) => {
    const want = new Map(shown && glOn() && room === 'club' ? clubPeople().slice(0, bootTier >= 1 ? 2 : 99).map((p) => [p.id, p]) : []);
    const layer = want.size ? namesLayer() : null;
    for (const [id, m] of mates) if (!want.has(id) || m.gl !== stage.gl) { m.w.dispose(); m.tag.remove(); mates.delete(id); }
    for (const [id, p] of want) {
      const look = normaliseLook(p.look, EVERYTHING);
      const char = athlete(look, EVERYTHING);
      const key = `${char.key}|${look.skin}|${look.eyes}`;
      let m = mates.get(id);
      if (m && m.key !== key) { m.w.dispose(); m.tag.remove(); mates.delete(id); m = null; }
      const at = `${p.u},${p.v},${p.sit || ''}`;
      const g = gridFor(room);
      if (!m) {
        const body = stage.gl.worker(char); if (!body) continue;
        const tag = document.createElement('i'); tag.className = 'dg-name'; tag.dataset.uid = id; layer.append(tag);
        const named = tagged(body, tag);   // the name goes where the figure goes
        const start = g.free(p.u, p.v) ? [p.u, p.v] : freeByDistance(g, p.u, p.v)[0];
        if (!start) { body.dispose(); tag.remove(); continue; }
        m = { key, tag, gl: stage.gl, at: null, w: mountWalker(worldEl.querySelector('.dg-items'), { at: start, tile: tileVec(), char, still: reduced(), body: named,
          toPx: (u, v) => toWorld_(geom, ...Object.values(tileToPct(geom, u, v))), grid: () => gridFor(room) }) };
        m.w.wander(false);
        mates.set(id, m);
        if (seatOf(p.sit)) m.w.sit(seatOf(p.sit));
      } else if (m.at !== at) {
        const go = nearTile(m.w.tile(), p.u, p.v);
        const there = () => { const s = seatOf(p.sit); if (s) m.w.sit(s); };
        if (go) m.w.goTo(go.tile, there, go.way); else { m.w.jump(g.free(p.u, p.v) ? [p.u, p.v] : m.w.tile()); there(); }
      }
      m.at = at;
      plate(m.tag, id, p.name);
      m.tag.classList.toggle('is-away', !p.live);
    }
    syncTalk();
  };
  /** The club's pets (club-pets.js): one by each pet house set down in the club room, wandering round it, its name over it. */
  const syncPets = (shown) => {
    const doc = room === 'club' ? clubDoc() : null;
    const want = shown && glOn() && room === 'club' && stage.gl?.pet ? Object.keys(placements).filter((id) => placements[id]?.room === room && petOfHouse(id)) : [];
    const keyOf = (id) => `${placements[id].u},${placements[id].v},${placements[id].face || 'a'}`;
    for (const [id, m] of pets) if (!want.includes(id) || m.gl !== stage.gl || m.key !== keyOf(id)) { m.w.dispose(); m.tag.remove(); pets.delete(id); }
    for (const id of want) {
      const p = petOfHouse(id); let m = pets.get(id);
      if (!m) {
        const g = gridFor(room); const pl = placements[id];
        const fp = footprint(itemAt(id), pl.u, pl.v); const on = new Set(fp.map(([a, b]) => `${a},${b}`));
        const ring = []; for (const [a, b] of fp) for (let du = -2; du <= 2; du++) for (let dv = -2; dv <= 2; dv++) { const q = [a + du, b + dv]; if (!on.has(`${q[0]},${q[1]}`) && !ring.some((r) => r[0] === q[0] && r[1] === q[1])) ring.push(q); }
        const around = () => ring.filter(([a, b]) => g.free(a, b));
        const start = around()[0]; if (!start) continue;
        const body = stage.gl.pet(p.kind, p.size); if (!body) continue;
        const tag = document.createElement('i'); tag.className = 'dg-name dg-pet-name'; namesLayer().append(tag);
        const { ux } = tileVec(); const h = p.size * 1.5 + 0.4;
        const named = { ...body, at: (u, v) => { body.at(u, v); const [x, y] = toWorld_(geom, ...Object.values(tileToPct(geom, u, v))); tag.style.transform = `translate(${x.toFixed(1)}px, ${(y - h * ux).toFixed(1)}px) scale(var(--job-inv, 1)) translate(-50%, -100%)`; } };
        m = { key: keyOf(id), tag, gl: stage.gl, w: mountWalker(worldEl.querySelector('.dg-items'), { at: start, tile: tileVec(), char: { key: `pet-${p.kind}` }, still: reduced() || !p.walks, body: named,
          toPx: (u, v) => toWorld_(geom, ...Object.values(tileToPct(geom, u, v))), grid: () => gridFor(room), around }) };
        m.w.wander(p.walks);
        pets.set(id, m);
      }
      const name = doc?.items?.[id]?.name || '';
      m.tag.textContent = name; m.tag.hidden = !name;
    }
  };
  // a soft ring where you sent them
  const ping = (u, v) => {
    const el = worldEl.querySelector('.dg-cells'); if (!el) return;
    el.innerHTML = poly(boxCorners(geom, u, v), 'dg-cell is-ok is-go');
    clearTimeout(walk.ping); walk.ping = setTimeout(() => { el.querySelector('.is-go')?.remove(); }, 700);
  };
  /** Tap the floor: your athlete walks there. */
  const walkTo = (u, v) => {
    if (!walk.w || walk.room !== room || walk.going) return false;
    const go = nearTile(walk.w.tile(), u, v); if (!go) return false;
    walk.sit = null;
    haptic('tick'); ping(...go.tile);
    if (room === 'club') clubHere({ u: go.tile[0], v: go.tile[1], sit: null, look: lookNow() });   // clubmates see you set off
    walk.w.goTo(go.tile, () => { walk.w?.hold(40); if (room === 'club') draw(); }, go.way);
    return true;
  };
  /** Walk to a seat and sit on it: its first one nobody's on. */
  const sitOn = (id) => {
    const it = itemAt(id); const p = placements[id];
    if (!walk.w || !it || !p || !canSit(id)) return;
    const taken = new Set(clubPeople().map((x) => x.sit));
    const n = SEATS[id].findIndex((_, i) => !taken.has(`${id}:${i}`));
    if (n < 0) { haptic('refuse'); say(t('clubRoom.full')); return; }
    const key = `${id}:${n}`; const seat = seatAt(it, p, n);
    const go = nearTile(walk.w.tile(), Math.floor(seat.u), Math.floor(seat.v), 5);
    if (!go) { haptic('refuse'); return; }
    haptic('select');
    walk.sit = null;
    const down = () => { walk.sit = key; walk.w?.sit(seatOf(key)); draw(); };
    clubHere({ u: go.tile[0], v: go.tile[1], sit: key, look: lookNow() });
    walk.w.goTo(go.tile, down, go.way);
  };
  const tileVec = () => {
    const a = toWorld_(geom, ...Object.values(tileToPct(geom, 0, 0)));
    const b = toWorld_(geom, ...Object.values(tileToPct(geom, 1, 0)));
    return { ux: Math.abs(b[0] - a[0]), uy: b[1] - a[1] };
  };
  /** Put the athlete where it should be now; returns its state. */
  const syncAthlete = (shown, use) => {
    let a = athSaved();
    walk.grid = () => walled(gridFor(room)); walk.redraw = draw;   // wandering keeps off the walls
    // training in another room: the athlete goes there, coming in at the middle of its floor
    if (use && a.room !== use.p.room) {
      const spot = entryTile(gridFor(use.p.room));
      a = { ...a, room: use.p.room, u: spot?.[0] ?? null, v: spot?.[1] ?? null, at: null };
      athSave(a);
    }
    if (!use && a.at) { a = { ...a, at: null }; athSave(a); }   // done: it stands beside the machine
    const here = a.room === room;
    if (here && !shown) return a;   // the room's picture is still on its way
    const onMachine = !!use && a.at === use.id && !!itemAt(use.id)?.runner;   // training on it, or recovering in it
    if (!here || !webglOk() || onMachine) {
      walk.w?.dispose(); walk.w = null; walk.going = null;
      // nobody's watching it walk: it's at the machine at once
      if (use && a.at !== use.id) {
        const spot = besideItem(gridFor(a.room), itemAt(use.id), use.p, null, getOnSide(itemAt(use.id)));
        a = { ...a, at: use.id, u: spot?.[0] ?? a.u, v: spot?.[1] ?? a.v };
        athSave(a);
        if (here) return syncAthlete(shown, use);
      }
      return a;
    }
    const char = athlete();
    const g = gridFor(room);
    if (walk.w && (walk.room !== room || walk.w.model !== char.key)) { walk.w.dispose(); walk.w = null; }
    if (!walk.w) {
      const start = Number.isInteger(a.u) && g.free(a.u, a.v) ? [a.u, a.v] : entryTile(g);
      if (!start) return a;
      walk.room = room; walk.going = null;
      walk.w = mountWalker(worldEl.querySelector('.dg-items'), {
        at: start, tile: tileVec(), char, still: reduced(),
        toPx: (u, v) => toWorld_(geom, ...Object.values(tileToPct(geom, u, v))),
        grid: () => walk.grid(),
        onMove: ([u, v]) => athSave({ ...athSaved(), u, v }),
        body: glOn() ? stage.gl.body(char) : null,
      });
    }
    if (glOn()) stage.gl.tint(char);
    if (!walk.w.walking()) walk.w.wander(!use, true);
    if (use && a.at !== use.id && walk.going !== use.id) {
      walk.going = use.id;
      const spot = besideItem(g, itemAt(use.id), use.p, walk.w.tile(), getOnSide(itemAt(use.id)));
      const arrive = () => { walk.going = null; athSave({ ...athSaved(), at: use.id }); walk.redraw?.(); };
      if (spot) walk.w.goTo(spot, arrive); else arrive();
    }
    return a;
  };
  /**
   * The builders (your friends) at work: each comes out of their hut, walks round the gym's corner and in at its
   * door to what they're upgrading, works round it till the job's done, and walks home. Only drawn by three.js.
   */
  // the middle of what a builder's working on, in tiles (the hall's is the statue)
  const workMid = (target) => {
    const id = target === HALL ? 'hall-statue' : target;
    const it = itemAt(id); const p = placements[id];
    if (!it || !p) return null;
    const fp = footprint(it, p.u, p.v);
    return [fp.reduce((s, [a]) => s + a, 0) / fp.length + 0.5, fp.reduce((s, [, b]) => s + b, 0) / fp.length + 0.5];
  };
  const ringOf = (id) => {
    const it = itemAt(id); const p = placements[id];
    if (!it || !p) return [];
    const on = new Set(footprint(it, p.u, p.v).map(([a, b]) => `${a},${b}`));
    const ring = new Map();
    for (const k of on) {
      const [a, b] = k.split(',').map(Number);
      for (let du = -1; du <= 1; du++) for (let dv = -1; dv <= 1; dv++) {
        const nb = [a + du, b + dv]; const nk = `${nb[0]},${nb[1]}`;
        if (!on.has(nk)) ring.set(nk, nb);
      }
    }
    return [...ring.values()];
  };
  // what they work on outside the gym: in front of the shop's door, on the street behind the back wall
  const STREET = { 'coffee-shop': [17, -13], 'gel-stand': [34, -13] };
  const DOORWAY = VILLE.way[VILLE.way.length - 1];
  /** A friend's way from their hut's door: round the corner to the gym's door and on to `tile`, or up the street. */
  const wayFrom = (who, target, tile) => {
    const door = VILLE.doors[who];
    if (STREET[target]) return [door, [door[0], -13], STREET[target]];
    return [door, ...VILLE.way, ...((tile && (wayTo(freeByDistance(gridFor(room), ...DOORWAY)[0], tile) || [tile])) || [])];
  };
  const JUST = 90e3;   // a job this new: you see them set off; later they're there already
  const syncBuilders = (shown) => {
    const now = serverNow();
    const want = new Map();
    const on = shown && glOn() && room === 'locker';
    if (on) {
      for (const j of myBuilds()) {
        if (Date.parse(j.finishes_at) <= now) continue;
        if (j.target === HALL || STREET[j.target] || placements[j.target]?.room === room) want.set(j.builder, j);
      }
    }
    for (const [who, c] of crewWalk) {
      const same = c.gl === stage.gl;
      if (c.home) { if (on && same && !want.has(who)) continue; } else if (same && want.get(who)?.target === c.target) continue;
      // done: they walk back to their hut
      if (on && same && !c.home && !want.has(who) && !reduced()) {
        c.home = true; c.w.wander(false);
        const back = wayFrom(who, c.target, STREET[c.target] ? null : c.w.tile()).reverse();
        c.w.goTo(back[back.length - 1], () => { c.w.dispose(); if (crewWalk.get(who) === c) crewWalk.delete(who); }, [c.w.tile(), ...back]);
        continue;
      }
      c.w.dispose(); crewWalk.delete(who);
    }
    // a building moved while it's being worked on: its builder goes after it
    const spotOf = (target) => { const p = placements[target]; return target === HALL || !p ? '' : `${p.u},${p.v},${p.face ?? 0}`; };
    for (const [, c] of crewWalk) { const k = spotOf(c.target); if (!c.home && k !== c.spot) { c.spot = k; c.w.follow(); } }
    for (const [who, job] of want) {
      if (crewWalk.has(who)) continue;
      const { target } = job;
      const char = builderChar(who);
      const body = stage.gl.worker(char);
      if (!body) continue;
      const g = gridFor(room);
      // the statue's is worked on round its foot, like anything else
      const around = STREET[target] ? () => [] : () => ringOf(target === HALL ? 'hall-statue' : target);
      const there = STREET[target] || freeByDistance(g, ...DOORWAY).find(([a, b]) => around().some(([c, d]) => c === a && d === b)) || entryTile(g);
      if (!there) { body.dispose(); continue; }
      const walkIn = !reduced() && now - Date.parse(job.started_at) < JUST;
      const w = mountWalker(worldEl.querySelector('.dg-items'), {
        at: walkIn ? VILLE.doors[who] : there, tile: tileVec(), char, still: reduced(), body, around,
        workAt: () => (STREET[target] ? [STREET[target][0] + 0.5, -20] : workMid(target)),
        toPx: (u, v) => toWorld_(geom, ...Object.values(tileToPct(geom, u, v))),
        grid: () => gridFor(room),
      });
      if (walkIn) w.goTo(there, null, wayFrom(who, target, there));
      crewWalk.set(who, { w, target, gl: stage.gl, spot: spotOf(target) });
    }
  };
  // the picked-up wall's footprint, the arrows past its ghosts, and its buttons (wall-edit.js)
  WE.setBusy((() => {
    let key = null; let taken = null;
    return (u, v) => {
      if (key !== placements) {
        key = placements; taken = new Set();
        for (const [id, p] of Object.entries(placements)) { const it = p?.room === room && itemAt(id); if (it) footprint(it, p.u, p.v).forEach(([a, b]) => { for (let x = -GAP(geom); x <= GAP(geom); x++) for (let y = -GAP(geom); y <= GAP(geom); y++) taken.add(`${a + x},${b + y}`); }); }
      }
      return taken.has(`${u},${v}`);
    };
  })());
  const drawWallSel = () => {
    const sel = WE.wallSel(geom); const n = unitOf(geom);
    const menu = root.querySelector('[data-dg-wmenu]');
    if (menu) menu.hidden = !sel.length;
    if (!sel.length) return;
    worldEl.querySelector('.dg-cells').innerHTML = sel.map((k) => { const [u, v] = k.split(',').map(Number); return poly(boxCorners(geom, u, v, n, n), `dg-cell ${WE.wallBad() ? 'is-bad' : 'is-ok'}`); }).join('');
    const gs = WE.ghosts(geom);
    worldEl.querySelector('.dg-arrows').innerHTML = gs.map((g) => growArrow(geom, g, n)).join('');
    if (!menu) return;
    const max = WE.wallBudget(geom); const have = Object.keys(WE.wallsOf(geom)).length;
    menu.querySelector('[data-dg-wname]').textContent = `${sel.length > 1 ? t('walls.nameN', { n: sel.length }) : t('walls.name')} · ${have}/${max}`;
    menu.querySelector('[data-dg-w="row"]').classList.toggle('is-on', WE.wallRow());
    menu.querySelector('[data-dg-w="undo"]').disabled = !WE.canUndo(geom);
    menu.querySelector('[data-dg-wsw]').className = `wl-sw is-${WE.nextStyle(geom)}`;
    hint.textContent = t(sel.length > 1 ? 'walls.hintRow' : have >= max ? 'walls.hintFull' : 'walls.hint');
    hint.classList.add('on');
  };
  const draw = () => {
    // the room's picture is up: its first picture, or the sharp one it swaps to once you zoom in
    // (sharpen). Checking only the first made the first tap after a zoom take every item away.
    const shown = [src, full].includes(roomImg.getAttribute('src'));
    // visiting: your athlete walks round only a friend's base that lets you in
    const guest = visiting();
    const cv = inTheClub && !!clubVisit();
    const use = cv || (guest && !guest.can_walk) ? null : inUse();
    // training where you can't be seen (another club, a machine the room hasn't got): not here meanwhile, a note says where
    const d0 = drillsSaved().active; const away = d0 && d0.endAt > Date.now() && (cv || guest || (inTheClub && !use)) ? d0.kind : null;
    awayNote(away);
    let ath;
    if (inTheClub) {
      walk.redraw = draw;
      ath = athSaved();
      if (away) { hideAthlete(); clubGone(); } else if (use && itemAt(use.id).runner3d) {
        // on the club's machine: the others see you beside it
        hideAthlete(); ath = { ...ath, at: use.id };
        const spot = besideItem(gridFor(room), itemAt(use.id), use.p, null, getOnSide(itemAt(use.id)));
        if (spot) clubHere({ u: spot[0], v: spot[1], sit: null, look: lookNow() });
      } else syncMe(shown);
    } else ath = guest && (!guest.can_walk || away) ? (hideAthlete(), null) : syncAthlete(shown, use);
    if (!inTheClub) { clubGone(); if (inVoice()) leaveVoice(); }
    syncBuilders(shown);
    syncPeople(shown);
    syncPets(shown);
    const here = shown ? items.filter((it) => placements[it.id]?.room === room) : [];
    const chosen = shown && view.sel && placements[view.sel] ? itemAt(view.sel) : null;
    if (chosen) WE.clearWall();
    worldEl.querySelector('.dg-cells').innerHTML = chosen ? footprint(chosen, placements[view.sel].u, placements[view.sel].v).map(([a, b]) => poly(boxCorners(geom, a, b), 'dg-cell is-ok')).join('') : '';
    const ar = worldEl.querySelector('.dg-arrows');
    ar.innerHTML = chosen && (!inTheClub || canEditClub()) ? arrows(geom, chosen, placements[view.sel]) : '';
    ar.style.display = '';
    drawWallSel();
    root.querySelector('[data-dg]')?.classList.toggle('has-sel', !!chosen || WE.wallSel(geom).length > 0);
    // items: keep each one's node (and its decoded picture), update it in place
    const layer = worldEl.querySelector('.dg-items');
    const keep = new Set(here.map((it) => it.id));
    layer.querySelectorAll('[data-item]').forEach((el) => { if (!keep.has(el.dataset.item)) { el._r3d?.dispose(); el.remove(); } });
    const shadows = worldEl.querySelector('.dg-shadows');
    shadows.querySelectorAll('[data-for]').forEach((el) => { if (!keep.has(el.dataset.for)) el.remove(); });
    let onMachine = null;   // three.js: the treadmill the athlete is on
    for (const it0 of here) {
      const it = itemAt(it0.id);
      let el = layer.querySelector(`[data-item="${it.id}"]`);
      if (!el) {
        el = document.createElement('button');
        el.dataset.item = it.id;
        el.innerHTML = '<img alt="" draggable="false">';
        layer.append(el);
      }
      if (!it.flat && !shadows.querySelector(`[data-for="${it.id}"]`)) {
        const sh = document.createElement('i');
        sh.className = 'dg-shadow'; sh.dataset.for = it.id;
        shadows.append(sh);
      }
      const p = placements[it.id]; const sel = view.sel === it.id;
      el.className = `dg-item${sel ? ' is-sel' : ''}`;
      { const q = view.settle?.id === it.id ? view.settle : p; moveEl(el, it, q.u, q.v); }   // (on its way to its tile: where it is now)
      el.setAttribute('aria-pressed', String(sel));
      el.setAttribute('aria-label', t(sel ? 'cp.itemSelAria' : 'cp.itemAria', { name: itemName(it.id), room: roomName(p.room) }));
      // drawn from its room copy (tools/make-room-items.py): a fifth of the original's memory, and
      // still as sharp as the room ever shows it; `a` stays the item's own picture (its fit)
      const img = el.querySelector('img'); const a = artOf(it);
      // the showcase with the trophies on it (showcase-art.js), drawn over the empty one
      const pic = it.id === SHOWCASE ? showcasePic(a, artOpts.levels.items[SHOWCASE], it.face, showcaseShown(artOpts.levels.items[SHOWCASE])) : roomCopy(a);
      if (img.getAttribute('src') !== pic) img.src = pic;
      // its shape, for when three.js draws it and the page doesn't lay its picture out (styles.css)
      const shape = () => { const ar = img.naturalWidth ? `${img.naturalWidth} / ${img.naturalHeight}` : ''; if (ar && el.style.getPropertyValue('--ar') !== ar) el.style.setProperty('--ar', ar); };
      if (img.complete) shape(); else img.addEventListener('load', shape, { once: true });
      if (it.runner3d) {
        // your athlete is on the treadmill while it trains on it (and walks the floor the rest of the time)
        const on = !!use && use.id === it.id && ath.at === it.id;
        if (glOn()) { el._r3d?.dispose(); el._r3d = null; el._r3dFace = null; if (on) onMachine = { it, p }; } else if (on) {
          const go = () => placeRunner(el, it, p, geom, a, reduced());
          if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
        } else { el._r3d?.dispose(); el._r3d = null; el._r3dFace = null; }
      }
      if (it.opens === 'drill' || it.opens === 'recovery') {
        // time left on what's running on it
        const busy = busyOn(it);
        let tag = el.querySelector('.dg-tag');
        if (busy && !tag) { tag = document.createElement('i'); tag.className = 'dg-tag is-clock'; tag.dataset.dgBusy = it.id; el.append(tag); }
        if (!busy) tag?.remove(); else tag.textContent = mmss(busy.left);
      }
      if (upTarget(it)) {
        // a builder on it: their face and the time left
        const b = buildingJob(jobTarget(it));
        let tag = el.querySelector('.dg-tag.is-job');
        if (b && !tag) { tag = document.createElement('i'); tag.className = 'dg-tag is-clock is-job'; tag.dataset.dgBuild = jobTarget(it); tag.innerHTML = '<img alt=""><span></span>'; el.append(tag); }
        if (!b) tag?.remove();
        else { tag.querySelector('img').src = `icons/Builders/face-${b.who}.webp`; tag.querySelector('span').textContent = timeLeft(b.left); }
      }
      // only what you haven't seen gets an alert over it: a game waiting for your move, a note someone wrote on the board
      // (no counts on anything else: the room stays calm)
      const alert = it.opens === 'chess' && clubBase().chess ? 'turn' : it.opens === 'whiteboard' && notesUnseen() ? 'note' : null;
      let ping = el.querySelector('.dg-alert');
      if (alert && ping?.dataset.k !== alert) { ping?.remove(); ping = document.createElement('img'); ping.className = 'dg-alert'; ping.dataset.k = alert; ping.src = `icons/UI/alerts/${alert}.webp`; ping.alt = t(`clubBase.alert.${alert}`); el.append(ping); }
      if (!alert) ping?.remove();
    }
    // on a recovery machine: its pose (placement.js REST); on a drill machine: the level's clip
    const spotNow = onMachine && machineSpot(onMachine.it, onMachine.p);
    if (glOn()) stage.gl.machine(spotNow, spotNow?.pose && use?.kind === 'recovery' ? spotNow.pose : runnerClip(), athlete());
    // the picked-up item's menu: its name over square buttons for what it can do
    const menu = root.querySelector('[data-dg-menu]');
    if (menu) {
      menu.hidden = !chosen;
      if (chosen) {
        menu.querySelector('[data-dg-menu-name]').textContent = chosen.core ? `${itemName(chosen.id)} · ${t('loop.quad.lv', { n: buildingLevel(HALL) })}` : itemName(chosen.id);
        menu.querySelector('[data-dg-rot]').hidden = !chosen.faces || (inTheClub && !canEditClub());
        menu.querySelector('[data-dg-scene]').hidden = inTheClub || chosen.id !== 'hall-statue';
        menu.querySelector('[data-dg-sit]').hidden = !(inTheClub && canSit(chosen.id));
        const sizeBox = menu.querySelector('[data-dg-sizebox]');
        if (sizeBox) {
          sizeBox.hidden = !view.sizing;
          const base = placeableById(chosen.id);
          sizeBox.querySelectorAll('[data-dg-szv]').forEach((b) => { b.textContent = [base.w, base.h][+b.dataset.dgSzv]; });
        }
        const upBtn = menu.querySelector('[data-dg-up]');
        upBtn.hidden = !upTarget(chosen);
        menu.querySelector('[data-dg-stash]').hidden = !!chosen.core || !!chosen.fixed || !!visiting() || (inTheClub && !canEditClub());
        if (upTarget(chosen)) {
          const job = buildingJob(jobTarget(chosen));
          upBtn.querySelector('img').src = `icons/Builders/face-${job?.who || 'blue'}.webp`;
          upBtn.querySelector('b').textContent = job ? timeLeft(job.left) : '';
        }
        const open = menu.querySelector('[data-dg-open]');
        open.hidden = !chosen.opens || (inTheClub && !CLUB_OPENS[chosen.opens]);
        if (visiting()) {
          // a visitor only looks; a friend let in may recover in the host's machines
          for (const k of ['rot', 'scene', 'sit', 'up']) menu.querySelector(`[data-dg-${k}]`).hidden = true;
          menu.querySelector('[data-dg-sizebox]')?.setAttribute('hidden', '');
          menu.querySelector('[data-dg-size]')?.setAttribute('hidden', '');
          open.hidden = !((chosen.opens === 'recovery' && visiting().can_use) || chosen.opens === 'showcase');
        }
        // being upgraded: its Open button is greyed (a tap still says why)
        open.classList.toggle('is-off', !!(upTarget(chosen) && chosen.id !== HALL && buildingJob(chosen.id)));
        if (inTheClub && CLUB_OPENS[chosen.opens]) {
          const label = t('clubRoom.open'); const pic = worldEl.querySelector(`[data-item="${chosen.id}"] img`);
          open.querySelector('img').src = pic?.dataset.glSrc || pic?.getAttribute('src') || 'icons/UI/club/clubs.webp';
          open.querySelector('span').textContent = label; open.querySelector('b').textContent = ''; open.setAttribute('aria-label', label);
        } else if (chosen.opens === 'drill' || chosen.opens === 'recovery') {
          const label = t(chosen.opens === 'drill' ? 'drill.menu' : 'drill.menuRec');
          open.querySelector('img').src = chosen.opens === 'drill' ? `icons/UI/sports/sport-${{ swim: 'swim', bike: 'bike' }[drillOfItem(chosen.id)] || 'run'}.webp` : 'icons/UI/sports/sport-locker.webp';
          open.querySelector('span').textContent = label;
          const busy = busyOn(chosen);
          open.querySelector('b').textContent = busy ? mmss(busy.left) : '';
          open.setAttribute('aria-label', label);
        } else if (chosen.opens === 'showcase') {
          const label = t('cp.showcase.title'); const lv = artOpts.levels.items[SHOWCASE]; const on = showcaseShown(lv);
          open.querySelector('img').src = trophyArt(on[0] || BOSS_TROPHIES[0]);
          open.querySelector('span').textContent = label;
          open.querySelector('b').textContent = `${on.length}/${slotsOf(lv)}`;
          open.setAttribute('aria-label', label);
        } else if (chosen.opens === 'gels') {
          const label = t('gels.menu');
          open.querySelector('img').src = 'icons/Gels/gel-classic.webp';
          open.querySelector('span').textContent = label;
          open.querySelector('b').textContent = '';
          open.setAttribute('aria-label', label);
        } else if (chosen.opens === 'coffee') {
          const label = t('coffee.title');
          open.querySelector('img').src = 'icons/Coffee/cup-cappuccino.webp';
          open.querySelector('span').textContent = label;
          open.querySelector('b').textContent = '';
          open.setAttribute('aria-label', label);
        } else if (chosen.opens) {
          const isBoard = chosen.opens === 'missions';
          const { n, slots } = shelf();
          const label = t(isBoard ? 'mission.ui.open' : 'cp.menu.display');
          open.querySelector('img').src = isBoard ? BOARD_ART : 'icons/UI/side/side-trophy.webp';
          open.querySelector('span').textContent = label;
          open.querySelector('b').textContent = isBoard ? `${board.done}/${board.total}` : `${n}/${slots}`;
          open.setAttribute('aria-label', label);
        }
      }
    }
  };

  // the viewport's box, measured once and again only when the window changes or a touch starts:
  // reading it while the world is moving would make the browser work the page's layout out again
  let vpBox = null;
  const box = () => (vpBox ||= vp.getBoundingClientRect());
  if (view.onResize) window.removeEventListener('resize', view.onResize);
  view.onResize = () => { vpBox = null; apply(); };
  window.addEventListener('resize', view.onResize);
  // the island's plots; the markets live on its market plot now (island-view.js, shop-view.js),
  // so the old markets round the lobby (market-view.js) are no longer put in the city
  // the club room's screen shows the room alone: the map's buildings and their tags wait, hidden
  worldEl.querySelector('.dg-plots')?.toggleAttribute('hidden', !!env.club);
  stage.front?.toggleAttribute('hidden', !!env.club);
  if (env.plotBase) {
    // the town's buildings and the delivery van (town-view.js)
    mountTown(worldEl, stage.front, { screen: vp.closest('.dg-screen'), levels: () => artOpts.levels, shop: (tab) => openShop(ctx, { tab }), deselect: () => deselect() });
  }
  worldEl.querySelectorAll('.dg-isl-hit.is-plot, .dg-town').forEach((el) => el.classList.toggle('is-away', !env.plotBase));
  // The view changes at once; the screen follows once a frame, however many touch or wheel
  // events come in between (a phone sends 120 a second).
  let frameAsked = 0; let invAt = 0; let jobInv = 0;
  const paint = () => {
    frameAsked = 0;
    if (!worldEl.isConnected) return;
    const tf = `translate(${view.v.tx}px, ${view.v.ty}px) scale(${view.v.s})`;
    worldEl.style.transform = tf;
    stage.gl?.setView(view.v, box());   // three.js draws the same view, in this frame
    if (stage.front) {
      stage.front.style.transform = tf;
      // the labels' counter-scale: an inherited value, so it's only touched when the zoom changes
      if (invAt !== view.v.s) { invAt = view.v.s; stage.front.style.setProperty('--inv', (1 / view.v.s).toFixed(3)); }
    }
    // and the builders' clocks over the items keep theirs
    if (jobInv !== view.v.s) { jobInv = view.v.s; worldEl.style.setProperty('--job-inv', (1 / view.v.s).toFixed(3)); }
    cull();
    sharpen();
  };
  // The world's big pictures (the city's ground, the tower, the island's plots) that are far off
  // the screen aren't drawn (.is-culled: display none). The screen shows a few of the 30-odd at a
  // time; the rest needn't be painted, and the browser can let their decoded pixels go (each is
  // 4-15 MB). A margin of half a screen each side is kept drawn, so panning finds them ready,
  // and the check runs only when the view has moved a seventh of a screen or zoomed a tenth.
  let culledAt = null;
  // when the view last moved, and a re-check waiting for it to settle (see the tiles below)
  let movedAt = 0; let lastV = null; let settle = 0;
  const cull = () => {
    const r = box(); const v = view.v;
    if (!r.width || !v) return;
    const now = performance.now();
    if (!lastV || v.s !== lastV.s || v.tx !== lastV.tx || v.ty !== lastV.ty) movedAt = now;
    lastV = { ...v };
    const still = now - movedAt > 250;
    if (culledAt && Math.abs(v.tx - culledAt.tx) < r.width * 0.15 && Math.abs(v.ty - culledAt.ty) < r.height * 0.15
      && Math.abs(v.s - culledAt.s) < culledAt.s * 0.1) return;
    culledAt = { ...v };
    const mx = (r.width / v.s) * 0.5; const my = (r.height / v.s) * 0.5;
    const x0 = -v.tx / v.s - mx; const x1 = (r.width - v.tx) / v.s + mx;
    const y0 = -v.ty / v.s - my; const y1 = (r.height - v.ty) / v.s + my;
    // the small tiles hold 0.22 px per px of the world: enough till the screen shows more than that
    // (after a start that crashed, the small tiles only: boot-guard.js)
    const sharp = bootTier < 1 && v.s * (window.devicePixelRatio || 1) > (env.sharpAt || 0.26);
    for (const el of worldEl.querySelectorAll(CULLED)) {
      const st = el.style;
      const l = parseFloat(st.left); const tp = parseFloat(st.top); const w = parseFloat(st.width);
      if (Number.isNaN(l) || Number.isNaN(tp) || !w) continue;   // not placed yet
      // a height of auto (the markets): as tall as the picture's shape makes it, or square for now
      const h = parseFloat(st.height) || (el.naturalWidth ? (w * el.naturalHeight) / el.naturalWidth : w);
      const off = l > x1 || l + w < x0 || tp > y1 || tp + h < y0;
      if (el.classList.contains('is-culled') !== off) el.classList.toggle('is-culled', off);
      // a map tile: its full picture only on the screen and zoomed in enough to need it, else its
      // small copy (a tenth of the memory). Zoomed out the whole map is on the screen, and its 54
      // full tiles (some 150 MB decoded) were more than an iPhone lets a page keep.
      if (el.dataset.full) {
        const seen = !(l > x1 - mx || l + w < x0 + mx || tp > y1 - my || tp + h < y0 + my);   // on the screen itself
        let want = seen && sharp ? el.dataset.full : el.dataset.small;
        // the picture it shows: its src, or the one three.js drew it from once the page's copy went (base-gl.js)
        const cur = el.getAttribute('src') || el.dataset.glSrc;
        // a full tile waits till the camera has stood still a moment: a quick zoom out and swipe
        // otherwise starts a dozen big decodes at once, and that burst is what an iPhone can't take
        if (want !== el.dataset.small && cur !== want && !still) {
          want = cur;
          clearTimeout(settle);
          settle = setTimeout(() => { culledAt = null; cull(); }, 300);
        }
        if (cur !== want) el.setAttribute('src', want);
      }
    }
  };
  const apply = () => {
    const r = box();
    const tray = painting(geom) && document.querySelector('.fp-tray'); env.padB = tray?.offsetParent ? Math.max(0, r.bottom - tray.getBoundingClientRect().top) : 0;
    view.v = clampView(view.v || homeView(r.width, r.height, env), r.width, r.height, env);
    if (!frameAsked) frameAsked = requestAnimationFrame(paint);
  };
  const artEl = worldEl.querySelector('.dg-room-art');
  const roomImg = artEl.querySelector('img');
  // a big room's picture comes at half size first; its full size only once you've zoomed in far
  // enough to see the difference (and from then on, for this room)
  const onPlot = (r) => r === 'club' || (plotMode() && r === 'locker');   // their floor is the map itself: no room picture
  const isBig = (r) => !onPlot(r) && !!(bigRoom(r) || expanded(r) || taped(r));
  const fullOf = (r) => (onPlot(r) ? BLANK : isBig(r) ? bigArt(r, levelOf(r, ctx)) : roomArt(r, levelOf(r, ctx)));
  const roomSrc = (r) => (isBig(r) && !stage.sharp?.[fullOf(r)] ? midArt(r, levelOf(r, ctx)) : fullOf(r));
  const full = fullOf(room);
  const src = roomSrc(room);
  let checkedAt = 0;
  const sharpen = () => {
    if (src === full || stage.sharpening === full || !view.v) return;
    if (checkedAt && Math.abs(view.v.s - checkedAt) / checkedAt < 0.05) return;   // only when the zoom has really changed
    checkedAt = view.v.s;
    // the picture's width on screen, from numbers already known (no layout read)
    if (!needsFull((rw * Math.abs(M[0]) + rh * Math.abs(M[2])) * view.v.s * (window.devicePixelRatio || 1))) return;
    stage.sharpening = full;
    decoded(full).then(() => {
      stage.sharpening = null;
      (stage.sharp ||= {})[full] = true;
      if (stage.gen === gen && roomImg.getAttribute('src') === src) roomImg.src = full;
    });
  };
  const showRoom = () => {
    artEl.className = `dg-room-art is-${room}`;
    artEl.style.width = `${rw}px`; artEl.style.height = `${rh}px`;
    artEl.style.transform = `matrix(${M.map((n) => +n.toFixed(5)).join(',')})`;
    if (!inTheClub) drawTape(artEl, geom, rw, rh);   // the club's closed floor is painted (club-walls.js)
    WE.setWallLevel(geom, levelOf(room, ctx));
    drawPaint(artEl, geom, rw, rh);
    roomImg.alt = t('cp.roomAlt', { room: roomName(room), n: levelOf(room, ctx) });
    daylight();
  };
  // the time of day by the club leader's clock: the town takes the hour's light, the room keeps its lamps warm at night
  function daylight() {
    const sky = worldEl.querySelector('.dg-sky'); if (!sky) return;
    if (!inTheClub) { sky.hidden = true; if (stage.litFor && stage.litFor !== 'day') { stage.gl?.daylight?.('day'); stage.litFor = 'day'; } return; }
    sendMyZone(myZone());
    const force = new URLSearchParams(location.search).get('daytime');
    const period = ['morning', 'day', 'sunset', 'night'].includes(force) ? force : dayPeriod(clubZone());
    // the room's middle and size on the map (its floor's corners), for the lamp-lit pool
    const g = ROOM_GEOMETRY[geom];
    const nu = g.limit ?? g.cols; const nv = g.limit ?? g.rows;   // the room as built (the club's size), not the whole floor
    const pts = [[0, 0], [nu, 0], [0, nv], [nu, nv]].map(([u, v]) => toWorld_(geom, ...Object.values(tileToPct(geom, u, v))));
    const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2; const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    sky.style.setProperty('--sky-at', `${cx.toFixed(0)}px ${(cy - (Math.max(...ys) - Math.min(...ys)) * 0.08).toFixed(0)}px`);
    sky.style.setProperty('--sky-r', `${((Math.max(...xs) - Math.min(...xs)) * 0.62).toFixed(0)}px ${((Math.max(...ys) - Math.min(...ys)) * 0.75).toFixed(0)}px`);
    sky.hidden = false;
    sky.dataset.period = period;
    if (stage.litFor !== period && stage.gl?.daylight) { stage.gl.daylight(period); stage.litFor = period; }
    clearTimeout(stage.skyTimer); stage.skyTimer = setTimeout(() => { if (sky.isConnected) daylight(); }, 60000);
  }
  if (roomImg.getAttribute('src') !== src) {
    const next = new Image(); next.src = src;
    const swap = () => { if (stage.gen !== gen) return; roomImg.src = src; showRoom(); draw(); };
    (next.decode ? next.decode() : Promise.resolve()).then(swap, swap);
    if (!roomImg.getAttribute('src')) swap();
  } else showRoom();
  root.querySelector('[data-dg-edit]')?.addEventListener('click', () => { view.sel = null; WE.clearWall(); WE.setWallLevel(geom, levelOf(room, ctx)); haptic('tick'); openPaint(geom, inTheClub ? 'items' : 'walls'); });
  root.querySelectorAll('[data-club-go]').forEach((b) => b.addEventListener('click', () => { haptic('tick'); CLUB_GO[b.dataset.clubGo]?.(); }));
  root.querySelector('[data-dg-levels]')?.addEventListener('click', () => { view.sel = null; openTestLevels(); });
  // a new wall: in the middle of the screen, picked up
  wireTray(root, { onItem: (id) => {
    if (!takeFromStash(id)) { haptic('refuse'); toast(esc(t('gear.noRoomForIt'))); return; }
    haptic('select'); goRoom();
  }, onWall: (style) => {
    const r = box(); const at = paintTile({ clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.45 }) || { u: 0, v: 0 };
    view.wallNew = true;
    if (!WE.addWall(geom, style, at.u, at.v)) { view.wallNew = false; haptic('refuse'); toast(esc(t('walls.noRoom'))); return; }
    haptic('place'); baseSfx.play('item-drop-small', {}, playPlace);
    if (inTheClub) { view.wallNew = false; draw(); focusWall(); return; }
    view.wallNew = true; closePaint();
  } });

  draw();
  apply();
  paint();   // the first frame straight away, so the world never shows unplaced

  const say = (msg) => { hint.textContent = msg; hint.classList.toggle('on', !!msg); };
  const zoomAt = (ns, cx, cy, from = null) => {
    const r = box();
    const ox = cx - r.left; const oy = cy - r.top;
    const v0 = from || view.v;
    const s1 = Math.min(maxZoom(r.width, r.height, env), Math.max(minZoom(r.width, r.height, env), ns));
    view.v = { s: s1, tx: ox - (ox - v0.tx) * (s1 / v0.s), ty: oy - (oy - v0.ty) * (s1 / v0.s) };
    apply();
  };
  const select = (id) => {
    view.sel = id;
    draw();
    const el = worldEl.querySelector(`[data-item="${id}"]`);
    // picking something up from far away brings it closer
    const r = box(); const near = env.pickS || homeView(r.width, r.height, env).s;
    if (el && view.v.s < near * 0.8) {
      if (!reduced()) { [worldEl, stage.front].forEach((el) => el?.classList.add('is-easing')); setTimeout(() => [worldEl, stage.front].forEach((el) => el?.classList.remove('is-easing')), 280); }
      const e = el.getBoundingClientRect();
      zoomAt(near, e.left + e.width / 2, e.top + e.height / 2);
    }
    if (el && !reduced()) { el.classList.remove('bounce'); void el.offsetWidth; el.classList.add('bounce'); }
    haptic('select');
    baseSfx.warm();
    baseSfx.play('item-select');
    say(inTheClub && !canEditClub() ? itemName(id) : t('cp.selHint', { name: itemName(id) }));
    el?.focus({ preventScroll: true });
  };
  const dropWall = () => { if (!WE.wallSel(geom).length) return false; WE.clearWall(); draw(); say(''); return true; };
  const deselect = () => { dropWall(); if (!view.sel) return; view.sel = null; draw(); say(''); };

  const toWorld = (cx, cy) => { const r = box(); return { x: (cx - r.left - view.v.tx) / view.v.s, y: (cy - r.top - view.v.ty) / view.v.s }; };
  // the whole tile under a finger, for painting (null on the platform, which has its own floor)
  const paintTile = (e, walls = true) => {
    const p = toWorld(e.clientX, e.clientY);
    const q = worldToRoomPct(geom, p.x, p.y, env);
    const f = pctToTile(geom, q.x, q.y);
    // (walls stand on the platform too: it's where the base is)
    return f.raised && !walls ? null : { u: Math.floor(f.u), v: Math.floor(f.v) };
  };
  // the point of the floor under a finger, in tiles and parts of a tile
  const floorAt = (cx, cy) => { const p = toWorld(cx, cy); const q = worldToRoomPct(geom, p.x, p.y, env); return pctToTile(geom, q.x, q.y); };
  const showCells = (it, u, v, ok) => {
    const g = worldEl.querySelector('.dg-cells');
    if (g) g.innerHTML = it ? footprint(it, u, v).map(([a, b]) => poly(boxCorners(geom, a, b), `dg-cell ${ok ? 'is-ok' : 'is-bad'}`)).join('') : '';
  };
  // ---- an item on its way to its tile: a spring that starts at the speed it was let go with, and that can be caught ----
  const stopSettle = () => { const q = view.settle; if (q) cancelAnimationFrame(q.raf); view.settle = null; return q; };
  const settleTo = (id, from, v0, to, landed) => {
    stopSettle();
    const it = itemAt(id);
    if (reduced() || document.hidden || (from.u === to.u && from.v === to.v)) { landed?.(); return; }
    const t0 = performance.now(); const axis = (k) => ({ ...SPRING.sheetBack, from: from[k], to: to[k], v0: v0?.[k] || 0 });
    const ax = { u: axis('u'), v: axis('v') }; const ms = Math.max(springSettle(ax.u, 0.02), springSettle(ax.v, 0.02));
    const q = view.settle = { id, u: from.u, v: from.v, raf: 0 };
    const step = (now) => {
      if (view.settle !== q) return;
      const el = worldEl.querySelector(`[data-item="${id}"]`); const dt = now - t0;
      if (dt >= ms || !el) { view.settle = null; if (el) moveEl(el, it, to.u, to.v); landed?.(); return; }
      q.u = springAt(dt, ax.u).x; q.v = springAt(dt, ax.v).x;
      moveEl(el, it, q.u, q.v);
      q.raf = requestAnimationFrame(step);
    };
    q.raf = requestAnimationFrame(step);
  };
  // `from`, `v0`: where it's let go from (in tiles) and how fast (tiles a ms)
  const place = (id, to0, turn = false, from = null, v0 = null) => {
    const face = to0.face || placements[id]?.face;
    const to = face ? { ...to0, face } : to0;
    placements = { ...placements, [id]: to };
    savePlacement(id, to);
    haptic('place');
    if (turn) baseSfx.play('item-turn', {}, playPlace);
    if (from) settleTo(id, from, v0, to, () => { dropSound(itemAt(id)); const el = worldEl.querySelector(`[data-item="${id}"]`); if (el && !reduced()) { el.classList.remove('landed'); el.classList.add('landed'); } });
    draw();
    say(t('cp.placed', { name: itemName(id), room: roomName(room) }));
  };
  const refuse = (reason) => { haptic('refuse'); baseSfx.play('item-refuse'); say(t(`cp.why.${reason || 'bounds'}`)); };
  // an item can't go on a wall
  const fits = (it, u, v) => {
    const c = canPlace(geom, room, it, u, v, placements);
    if (!c.ok) return c;
    const wall = wallNear(geom);
    return c.cells.some(([a, b]) => wall(a, b)) ? { ...c, ok: false, reason: 'occupied' } : c;
  };
  const nudge = (dir) => {
    const id = view.sel; if (!id || (inTheClub && !canEditClub())) return;
    const it = itemAt(id); const p = placements[id];
    const to = { room, u: p.u + (dir === '+u' ? 1 : dir === '-u' ? -1 : 0), v: p.v + (dir === '+v' ? 1 : dir === '-v' ? -1 : 0) };
    const c = fits(it, to.u, to.v);
    if (c.ok) place(id, to, false, stopSettle() || p); else refuse(c.reason);
  };

  // ---- gestures ----
  const pts = new Map();
  let g = null;
  let panned = false;
  let swallow = false;   // a tap that went to an item drawn over a tap area: not a tap on that area too
  // a drag that started on a building isn't a tap on it
  vp.addEventListener('click', (e) => { if (panned || swallow) { panned = false; swallow = false; e.stopPropagation(); e.preventDefault(); } }, true);
  const isGl = () => glOn() && worldEl.classList.contains('is-gl');
  // the layer an element is painted in, in the world (its outermost z-index)
  const layerZ = (el) => { let z = 0; for (let n = el; n && n !== worldEl; n = n.parentElement) { const k = getComputedStyle(n).zIndex; if (k !== 'auto') z = Number(k) || 0; } return z; };
  const ITEMS_Z = 2;   // .dg-items
  // which item a finger is on: with three.js, by the pixels drawn, so a tap through a picture's
  // see-through corner reaches what's behind it; else by its button
  const itemUnder = (e) => {
    if (!isGl()) return e.target.closest('[data-item]');
    const tag = e.target.closest('[data-item]');   // only its tag takes taps now
    if (tag) return tag;
    // a tap area painted over the items (a market, the sign) keeps its tap
    const hit = e.target.closest(TAP_TARGETS);
    if (hit && layerZ(hit) > ITEMS_Z) return null;
    const p = toWorld(e.clientX, e.clientY);
    const id = stage.gl.pick(p.x, p.y, (e.pointerType === 'mouse' ? 2 : 8) / view.v.s);
    return id ? worldEl.querySelector(`[data-item="${CSS.escape(id)}"]`) : null;
  };
  // the wall (or ghost) under a finger, unless an item stands in front of it: { key } | { ghost }
  const wallUnder = (e, itemEl) => {
    if (!isGl() || (e.target.closest(TAP_TARGETS) && !itemEl && layerZ(e.target.closest(TAP_TARGETS)) > ITEMS_Z)) return null;
    const p = toWorld(e.clientX, e.clientY);
    let w = stage.gl.pickWall(p.x, p.y);
    const n = unitOf(geom);
    // the arrow past a ghost counts as the ghost
    const tile = paintTile(e, true);
    if (!w?.ghost && !w?.key && tile) {
      const g = WE.ghosts(geom).find((q) => {
        const k = snap(tile.u, tile.v, n); const d = (q.dir[0] === '+' ? 1 : -1) * n;
        const [bu, bv] = q.dir[1] === 'u' ? [q.u + d, q.v] : [q.u, q.v + d];
        return (k[0] === q.u && k[1] === q.v) || (k[0] === bu && k[1] === bv);
      });
      if (g) w = { ghost: g.dir };
    }
    if (w?.key && itemEl) {
      const it = itemAt(itemEl.dataset.item); const q = placements[itemEl.dataset.item];
      const [u, v] = w.key.split(',').map(Number);
      if (it && q && q.u + q.v + (it.w + it.h) / 2 > u + v + n) return null;
    }
    return w;
  };
  // A fling: let go of a pan while moving and the camera glides on, slowing like a native scroll
  // view (its speed falls by FRICTION each millisecond), till it stops or meets the world's edge.
  // Any new touch catches it.
  const FRICTION = 0.9965;
  let glide = 0;
  const stopGlide = () => { if (glide) cancelAnimationFrame(glide); glide = 0; };
  const fling = (vx, vy) => {
    stopGlide();
    if (reduced() || Math.hypot(vx, vy) < 0.25) return;
    let last = performance.now();
    const step = (now) => {
      if (!vp.isConnected) { glide = 0; return; }
      const dt = Math.min(40, now - last); last = now;
      const k = FRICTION ** dt;
      vx *= k; vy *= k;
      const want = { ...view.v, tx: view.v.tx + vx * dt, ty: view.v.ty + vy * dt };
      view.v = want; apply();
      // held at an edge: that way stops
      const r = box(); const c = clampView(want, r.width, r.height, env);
      if (Math.abs(c.tx - want.tx) > 0.5) vx = 0;
      if (Math.abs(c.ty - want.ty) > 0.5) vy = 0;
      glide = Math.hypot(vx, vy) > 0.02 ? requestAnimationFrame(step) : 0;
    };
    glide = requestAnimationFrame(step);
  };
  vp.onpointerdown = (e) => {
    stopGlide();
    if (!e.target.closest(TAP_TARGETS)) closeMenu();
    panned = false; swallow = false;
    if (e.button !== undefined && e.button > 0) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      if (g?.mode === 'drag') cancelDrag();
      if (g?.mode === 'paint') strokeCancel();
      if (g?.mode === 'wall') { WE.wallCancel(); draw(); }
      const [a, b] = [...pts.values()];
      g = { mode: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y), from: { ...view.v }, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
      return;
    }
    if (pts.size > 2) return;
    if (painting(geom) && paintLayer() === 'floor' && !paintMoves() && !e.target.closest('.fp-tray')) {
      try { vp.setPointerCapture?.(e.pointerId); } catch { /* a pointer that's already gone */ }
      g = { mode: 'paint' };
      strokeStart(geom, paintTile(e, false));
      return;
    }
    const nud = e.target.closest('[data-nudge]');
    if (nud) { g = { mode: 'nudge', dir: nud.dataset.nudge, x0: e.clientX, y0: e.clientY }; return; }
    let itemEl = itemUnder(e);
    const wall = e.target.closest('.fp-tray, .dg-menu') ? null : wallUnder(e, itemEl);
    if (wall) itemEl = null;
    if (wall && e.target.closest(TAP_TARGETS)) swallow = true;
    if (wall?.ghost || (wall?.key && WE.wallSel(geom).includes(wall.key))) {
      try { vp.setPointerCapture?.(e.pointerId); } catch { /* a pointer that's already gone */ }
      if (wall.ghost) { WE.growStart(geom, wall.ghost); haptic('select'); stepSound(); } else WE.moveStart(geom, paintTile(e));
      g = { mode: 'wall', key: wall.key, x0: e.clientX, y0: e.clientY, cx: e.clientX, cy: e.clientY, moved: false };
      draw();
      return;
    }
    if (itemEl && e.target.closest(TAP_TARGETS)) swallow = true;
    // a tap on a building has to reach its button, so the viewport takes the finger only once it moves
    if (!e.target.closest(TAP_TARGETS)) vp.setPointerCapture?.(e.pointerId);
    if (itemEl && itemEl.dataset.item === view.sel && !visiting() && (!inTheClub || canEditClub())) {
      // caught where it is, even on its way to its tile; the finger keeps the point it took it by
      const pos = stopSettle() || placements[view.sel]; const f = floorAt(e.clientX, e.clientY);
      g = { mode: 'drag', id: view.sel, it: itemAt(view.sel), el: itemEl, from: placements[view.sel], at: placements[view.sel], pos: { u: pos.u, v: pos.v }, off: { u: pos.u - f.u, v: pos.v - f.v }, trail: [], ok: true, x0: e.clientX, y0: e.clientY, moved: false };
      view.held = true;
      itemEl.classList.add('is-lift');
      return;
    }
    g = { mode: 'pan', tap: !!e.target.closest(TAP_TARGETS), item: itemEl?.dataset.item || null, wall: wall?.key || null, x0: e.clientX, y0: e.clientY, from: { ...view.v }, moved: false };
  };
  vp.addEventListener('pointerdown', () => { vpBox = null; }, { capture: true });
  vp.onpointermove = (e) => {
    // a mouse over an item: the hand, as over its button before
    if (!pts.has(e.pointerId)) { if (e.pointerType === 'mouse' && isGl()) vp.style.cursor = itemUnder(e) ? 'pointer' : ''; return; }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!g) return;
    if (g.mode === 'paint') { strokeMove(paintTile(e, false)); return; }
    if (g.mode === 'pinch' && pts.size === 2) {
      const [a, b] = [...pts.values()];
      zoomAt(g.from.s * (Math.hypot(a.x - b.x, a.y - b.y) / Math.max(1, g.d0)), g.mx, g.my, g.from);
      return;
    }
    const dx = e.clientX - g.x0; const dy = e.clientY - g.y0;
    if (Math.hypot(dx, dy) > 6 && !g.moved) {
      g.moved = true;
      if (g.mode === 'pan') { panned = true; if (!vp.hasPointerCapture?.(e.pointerId)) vp.setPointerCapture?.(e.pointerId); }
    }
    if (g.mode === 'pan' && g.moved) {
      view.v = { ...g.from, tx: g.from.tx + dx, ty: g.from.ty + dy }; apply();
      // the finger's last 80 ms, for the fling's speed
      (g.trail ||= []).push({ t: e.timeStamp, x: e.clientX, y: e.clientY });
      while (g.trail.length > 2 && e.timeStamp - g.trail[0].t > 80) g.trail.shift();
    } else if (g.mode === 'wall' && g.moved) {
      g.cx = e.clientX; g.cy = e.clientY;
      if (!g.edgeLoop) g.edgeLoop = requestAnimationFrame(edgePan);
      trackWall(g);
    } else if (g.mode === 'drag' && g.moved) {
      g.cx = e.clientX; g.cy = e.clientY;
      if (!g.edgeLoop) g.edgeLoop = requestAnimationFrame(edgePan);
      track(g);
    }
  };
  const trackWall = (d) => { if (WE.wallMove(geom, paintTile({ clientX: d.cx, clientY: d.cy }))) { haptic('tick'); stepSound(); drawWallSel(); } };
  const edgePan = () => {
    if (!g || (g.mode !== 'drag' && g.mode !== 'wall')) return;
    const r = box(); const m = 44; const k = 10;
    const dx = g.cx < r.left + m ? k : g.cx > r.right - m ? -k : 0;
    const dy = g.cy < r.top + m ? k : g.cy > r.bottom - m ? -k : 0;
    if (dx || dy) { view.v = { ...view.v, tx: view.v.tx + dx, ty: view.v.ty + dy }; apply(); (g.mode === 'wall' ? trackWall : track)(g); }
    g.edgeLoop = requestAnimationFrame(edgePan);
  };
  // the carried item is under the finger, point for point; the blue tiles show where it would land (red: it can't).
  // Past the edge of the floor it gives less and less, like an elastic.
  const GIVE = 4;   // tiles: the most it gives
  const give = (x, max) => { const in_ = Math.max(0, Math.min(max, x)); const over = x - in_; return in_ + Math.sign(over) * GIVE * (1 - 1 / ((Math.abs(over) * 0.55) / GIVE + 1)); };
  const track = (d) => {
    const gm = ROOM_GEOMETRY[geom]; const f = floorAt(d.cx, d.cy);
    const maxU = (gm.limit ?? gm.cols) - d.it.w; const maxV = (gm.limit ?? gm.rows) - d.it.h;
    const raw = { u: f.u + d.off.u, v: f.v + d.off.v };
    d.pos = { u: give(raw.u, maxU), v: give(raw.v, maxV) };
    // its last 80 ms, for the speed it's let go with
    const now = performance.now(); d.trail.push({ t: now, ...d.pos }); while (d.trail.length > 2 && now - d.trail[0].t > 80) d.trail.shift();
    const u = Math.max(0, Math.min(maxU, Math.round(raw.u))); const v = Math.max(0, Math.min(maxV, Math.round(raw.v)));
    const c = fits(d.it, u, v); const was = d.at;
    d.at = { room, u, v };
    // a soft tick each time it comes over a new tile
    if (was.u !== u || was.v !== v) { stepSound(); haptic('tick'); }
    d.ok = c.ok; d.why = c.reason;
    d.el.classList.toggle('is-bad', !c.ok);
    moveEl(d.el, d.it, d.pos.u, d.pos.v);
    showCells(d.it, u, v, c.ok);
    const ar = worldEl.querySelector('.dg-arrows'); if (ar) ar.style.display = 'none';
  };
  /** How fast it was going when the finger left it, in tiles a ms (held still first: not at all). */
  const speedOf = (d) => {
    const a = d.trail[0]; const b = d.trail[d.trail.length - 1];
    if (!a || b.t - a.t < 8 || performance.now() - b.t > 60) return { u: 0, v: 0 };
    const cap = (x) => Math.max(-0.04, Math.min(0.04, x));
    return { u: cap((b.u - a.u) / (b.t - a.t)), v: cap((b.v - a.v) / (b.t - a.t)) };
  };
  const letGo = () => { view.held = false; if (view.late) { view.late = false; setTimeout(redrawClub, 320); } };
  const end = (e) => {
    pts.delete(e.pointerId);
    if (!g) return;
    if (g.mode === 'pinch') { if (pts.size < 2) g = null; return; }
    const done = g; g = null;
    if (done.mode === 'paint') { strokeEnd(); return; }
    if (done.edgeLoop) cancelAnimationFrame(done.edgeLoop);
    if (done.mode === 'wall') {
      const r = WE.wallEnd(geom);
      if (r.bad) refuse('occupied'); else if (r.changed) { haptic('place'); baseSfx.play('item-drop-small', {}, playPlace); }
      draw();
      if (r.full) { haptic('refuse'); toast(esc(t('walls.full'))); }
      return;
    }
    if (done.mode === 'nudge') { nudge(done.dir); return; }
    if (done.mode === 'drag') {
      done.el.classList.remove('is-lift', 'is-bad'); letGo();
      // a second tap on a picked-up board opens it
      if (!done.moved) { if (done.pos.u !== done.from.u || done.pos.v !== done.from.v) settleTo(done.id, done.pos, null, done.from); draw(); if (!inTheClub) openItem(done.it); return; }
      const same = done.at.u === done.from.u && done.at.v === done.from.v; const v0 = speedOf(done);
      if (done.ok && !same) { place(done.id, done.at, false, done.pos, v0); return; }
      // back to where it was, on the same spring
      settleTo(done.id, done.pos, v0, done.from);
      showCells(done.it, done.from.u, done.from.v, true);
      if (!done.ok) refuse(done.why);
      draw();
      return;
    }
    if (done.mode === 'pan' && !done.moved) {
      if (!editing() && (done.wall || done.item)) {
        // the club's room: you use things; moving them is the leaders' Edit layout
        // a tap picks it up: its bounce and its menu (Open, Sit; and for owners and co-leaders the arrows to move it)
        const it = done.item && itemAt(done.item);
        if (it && inTheClub && !clubVisit()) { if (view.sel === it.id) deselect(); else { WE.clearWall(); select(it.id); } }
        else if (it?.opens) { haptic('tick'); openItem(it); } else if (it && canSit(it.id)) sitOn(it.id);
        else if (view.sel) deselect();
        else { const at = paintTile(e); walkTo(at.u, at.v); }
      } else if (done.wall) {
        view.sel = null; WE.selectWall(geom, done.wall); haptic('select'); baseSfx.warm(); baseSfx.play('item-select');
        if (painting(geom) && !inTheClub) { view.wallNew = true; closePaint(); } else { draw(); focusWall(); }
      } else if (done.item) { WE.clearWall(); select(done.item); } else if (view.sel || WE.wallSel(geom).length || done.tap || painting(geom)) deselect();
      else { const at = paintTile(e); walkTo(at.u, at.v); }
    }
    if (done.mode === 'pan' && done.moved && done.trail?.length > 1 && pts.size === 0) {
      const a = done.trail[0]; const b = done.trail[done.trail.length - 1];
      const dt = b.t - a.t;
      // a finger that stopped before letting go doesn't fling
      if (dt > 8 && e.timeStamp - b.t < 60) fling((b.x - a.x) / dt, (b.y - a.y) / dt);
    }
  };
  vp.onpointerup = end;
  vp.onpointercancel = (e) => { if (g?.mode === 'drag') cancelDrag(); if (g?.mode === 'wall') { WE.wallCancel(); draw(); } pts.delete(e.pointerId); g = null; };
  const cancelDrag = () => { const d = g; g = null; if (!d) return; if (d.edgeLoop) cancelAnimationFrame(d.edgeLoop); d.el.classList.remove('is-lift', 'is-bad'); letGo(); settleTo(d.id, d.pos, null, d.from); draw(); };
  vp.onwheel = (e) => { e.preventDefault(); zoomAt(view.v.s * Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); };
  vp.onkeydown = (e) => {
    const itemEl = e.target.closest?.('[data-item]');
    if ((e.key === 'Enter' || e.key === ' ') && itemEl) { e.preventDefault(); if (editing() || (inTheClub && !clubVisit())) select(itemEl.dataset.item); else openItem(itemAt(itemEl.dataset.item)); return; }
    if (e.key === 'Escape' && dropWall()) { e.preventDefault(); e.stopPropagation(); return; }
    if (!view.sel) return;
    const dir = { ArrowRight: '+u', ArrowLeft: '-u', ArrowDown: '+v', ArrowUp: '-v' }[e.key];
    if (dir) { e.preventDefault(); nudge(dir); worldEl.querySelector(`[data-item="${view.sel}"]`)?.focus({ preventScroll: true }); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); deselect(); }
  };
  worldEl.onclick = (e) => { const it = e.target.closest('[data-item]'); if (it && e.detail === 0) { if (editing() || (inTheClub && !clubVisit())) select(it.dataset.item); else openItem(itemAt(it.dataset.item)); } };

  root.querySelector('[data-dg-open]').onclick = (e) => { e.stopPropagation(); haptic('tick'); openItem(view.sel && itemAt(view.sel)); };
  root.querySelector('[data-dg-wmenu]').onclick = (e) => {
    const b = e.target.closest('[data-dg-w]'); if (!b) return;
    e.stopPropagation(); haptic('tick');
    const what = b.dataset.dgW;
    if (what === 'row') { const was = WE.wallRow(); if (!WE.selectRow(geom) && !was) toast(esc(t('walls.noRow'))); draw(); return; }
    if (what === 'style') WE.restyle(geom); else if (what === 'undo') WE.undoWall(geom); else { WE.removeSel(geom); baseSfx.play('item-stash', {}, playPlace); say(''); }
    draw();
  };
  root.querySelector('[data-dg-sit]').onclick = (e) => { e.stopPropagation(); const id = view.sel; deselect(); sitOn(id); };
  // the statue changes the scenery round the gym
  root.querySelector('[data-dg-scene]').onclick = (e) => { e.stopPropagation(); haptic('tick'); deselect(); import('./scenery-view.js').then((m) => m.openScenery()); };
  // a building's next level: the builders' upgrade sheet
  root.querySelector('[data-dg-up]').onclick = (e) => {
    e.stopPropagation(); haptic('tick');
    const it = view.sel && itemAt(view.sel); if (!it || !upTarget(it)) return;
    openUpgrade({ target: jobTarget(it), name: itemName(it.id), art: (n) => it.art({ ...artOpts, levels: { ...artOpts.levels, gels: n, coffee: n, hall: n, items: { ...artOpts.levels.items, [it.id]: n } }, face: 'a' }) });
  };
  // put the picked-up item away in the inventory's Stash tab
  root.querySelector('[data-dg-stash]').onclick = (e) => {
    e.stopPropagation();
    const id = view.sel; const p = placements[id]; if (!id || !p) return;
    stashPlacement(id, p);
    const rest = { ...placements }; delete rest[id];
    placements = rest;
    view.sel = null;
    haptic('place');
    baseSfx.play('item-stash', {}, playPlace);
    draw();
    say(t('cp.stashed', { name: itemName(id) }));
  };
  // the size editor (testers): the picked-up item's footprint facing a, a tile at a time, kept on this
  // device (item-sizes.js); "Copy all sizes" gives the lot to paste into js/core/item-sizes.js
  const sizeBtn = root.querySelector('[data-dg-size]');
  if (sizeBtn) {
    sizeBtn.onclick = (e) => { e.stopPropagation(); view.sizing = !view.sizing; haptic('tick'); draw(); };
    const box = root.querySelector('[data-dg-sizebox]');
    box.onclick = async (e) => {
      e.stopPropagation();
      const id = view.sel; const p = placements[id]; if (!id || !p) return;
      const local = localSizes();
      const base = placeableById(id);
      if (e.target.closest('[data-dg-sz-copy]')) {
        const all = Object.fromEntries(PLACEABLES.filter((q) => local[q.id] || ITEM_SIZES[q.id]).map((q) => [q.id, [q.w, q.h]]));
        const text = JSON.stringify(all).replace(/\],/g, '],\n  ');
        try { await navigator.clipboard.writeText(text); say(t('cp.size.copied')); } catch { say(t('cp.size.copyFail')); }
        return;
      }
      let next;
      if (e.target.closest('[data-dg-sz-reset]')) { delete local[id]; next = ITEM_SIZES[id] || base.size0; } else {
        const b = e.target.closest('[data-dg-sz]'); if (!b) return;
        const [k, d] = b.dataset.dgSz.split(',').map(Number);
        next = [base.w, base.h]; next[k] = Math.max(1, Math.min(12, next[k] + d));
      }
      const was = [base.w, base.h];
      applySizes({ ...local, [id]: next });
      const c = canPlace(geom, room, itemAt(id), p.u, p.v, placements);
      if (!c.ok) { applySizes(local); refuse(c.reason); return; }
      local[id] = next; if (next[0] === (ITEM_SIZES[id] || base.size0)[0] && next[1] === (ITEM_SIZES[id] || base.size0)[1]) delete local[id];
      saveLocalSizes(local);
      haptic('tick');
      if (was[0] !== next[0] || was[1] !== next[1]) goRoom();
    };
  }
  // turn the picked-up item round to face the other wall, on the spot it stands (if it still fits there)
  const rotBtn = root.querySelector('[data-dg-rot]');
  if (rotBtn) rotBtn.onclick = (e) => {
    e.stopPropagation();
    const id = view.sel; const p = placements[id]; if (!id || !p) return;
    const next = orient(placeableById(id), turned(itemAt(id).face, itemAt(id).sides));
    const c = canPlace(geom, room, next, p.u, p.v, placements);
    if (!c.ok) { refuse(c.reason); return; }
    place(id, { room, u: p.u, v: p.v, face: next.face }, true);
    if (!reduced()) { rotBtn.classList.remove('spin'); void rotBtn.offsetWidth; rotBtn.classList.add('spin'); }
  };

  // an item just taken from the stash: fly to its room if it's another, then bring it to the middle
  // of the screen, a little closer than the room's home view
  const focusOn = (id) => {
    const p = placements[id]; const it = itemAt(id);
    if (!p || !it || p.room !== room) return;
    const c = toWorld_(geom, ...Object.values(tileToPct(geom, p.u + it.w / 2, p.v + it.h / 2)));
    const r = box();
    const s = Math.min(maxZoom(r.width, r.height, env), Math.max(env.pickS || 0, homeView(r.width, r.height, env).s * 1.8));
    if (!reduced()) { [worldEl, stage.front].forEach((el) => el?.classList.add('is-easing')); setTimeout(() => [worldEl, stage.front].forEach((el) => el?.classList.remove('is-easing')), 300); }
    // the item a little above the middle: the bar under it stays clear
    view.v = { s, tx: r.width / 2 - c[0] * s, ty: r.height * 0.45 - c[1] * s };
    apply();
  };
  // a wall picked up from far away: the camera comes close enough to grab its arrows
  const focusWall = () => {
    const k = WE.wallSel(geom)[0]; if (!k) return;
    const [u, v] = k.split(',').map(Number); const n = unitOf(geom);
    const r = box(); const s = Math.min(maxZoom(r.width, r.height, env), homeView(r.width, r.height, env).s * 2.4);
    if (view.v.s > s * 0.6) return;
    const m = tileToPct(geom, u + n / 2, v + n / 2); const c = toWorld_(geom, m.x, m.y);
    if (!reduced()) { [worldEl, stage.front].forEach((el) => el?.classList.add('is-easing')); setTimeout(() => [worldEl, stage.front].forEach((el) => el?.classList.remove('is-easing')), 300); }
    view.v = { s, tx: r.width / 2 - c[0] * s, ty: r.height * 0.42 - c[1] * s };
    apply();
  };
  if (view.wallNew) { view.wallNew = false; requestAnimationFrame(() => requestAnimationFrame(() => { if (worldEl.isConnected) focusWall(); })); }
  if (view.travel?.from === room && view.travel.to !== room && !stage.moving) {
    // (the item isn't in this room, so it isn't picked up here: its id travels with the move)
    const { to, id } = view.travel;
    view.travel = null;
    root.querySelectorAll('[data-room-go]').forEach((x) => { const on = x.dataset.roomGo === to; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); });
    const go = () => { setActiveRoom(to); view.sel = id; view.focus = id; document.dispatchEvent(new CustomEvent('dg-room', { bubbles: true })); };
    view.landing = true; go();
  } else if (view.focus) {
    const id = view.focus; view.focus = null; view.travel = null;
    // after the first frame, so the room is laid out and the move eases from where it is
    requestAnimationFrame(() => requestAnimationFrame(() => { if (worldEl.isConnected) focusOn(id); }));
  }

  // a floor just switched to: its room drops onto the slab (the stage outlives the render, so the
  // lift's hiding class comes off here)
  worldEl.classList.remove('is-lifting'); stage.front?.classList.remove('is-lifting');
  if (view.landing) {
    view.landing = false;
    // (with three.js the items layer carries the canvas that draws the whole city: it stays put)
    if (!reduced() && !worldEl.classList.contains('is-gl')) {
      [worldEl.querySelector('.dg-room-art'), worldEl.querySelector('.dg-shadows'), worldEl.querySelector('.dg-items')]
        .forEach((el) => el?.animate([{ translate: '0 -70px', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 260, easing: ENTER }));
    }
  }


  // the clocks count down by the second
  clearInterval(view.tick);
  tellResult();
  const onDrills = () => {
    // the athlete runs the level's clip while a drill is on, idles when it's not
    worldEl.querySelectorAll('.dg-item').forEach((el) => el._r3d?.play(runnerClip(), { fade: 0.4 }));
    const r = tellResult();
    draw();   // the athlete walks to the machine, or steps off it
    // a level done: the race's win, once they're off the machine
    if (r?.kind) setTimeout(() => walk.w?.cheer?.('win', 3.4), 1200);
  };
  // the gel stand went up a level: its new picture
  const onGels = () => {
    if (inTheClub) return;
    artOpts.levels.gels = standLevel(); artOpts.levels.coffee = shopLevel();
    artOpts.levels.hall = testBaseLevel() || buildingLevel(HALL);
    artOpts.levels.items = { ...machineLevels(), ...testItemLevels() };
    fitShowcase(artOpts.levels.items[SHOWCASE]);
    if (env.plotBase) mountTown(worldEl, stage.front, { screen: vp.closest('.dg-screen'), levels: () => artOpts.levels, shop: (tab) => openShop(ctx, { tab }), deselect: () => deselect() });
    draw();
  };
  // a builder's job started or finished: the clocks and the pictures
  document.removeEventListener('builds-changed', view.onBuilds || (() => {}));
  view.onBuilds = onGels;
  document.addEventListener('builds-changed', onGels);
  const levelsNow = () => `${standLevel()}:${shopLevel()}:${buildingLevel(HALL)}:${Object.values(machineLevels()).join('')}`;
  let jobLevels = levelsNow();
  document.removeEventListener('gels-changed', view.onGels || (() => {}));
  view.onGels = onGels;
  document.addEventListener('gels-changed', onGels);
  document.removeEventListener('drills-changed', view.onDrills || (() => {}));
  view.onDrills = onDrills;
  document.addEventListener('drills-changed', onDrills);
  view.tick = setInterval(() => {
    if (!root.isConnected) { clearInterval(view.tick); document.removeEventListener('drills-changed', onDrills); return; }
    settleDrills();
    // the clocks on a running treadmill or ice bath
    root.querySelectorAll('[data-dg-busy]').forEach((tag) => {
      const it = itemAt(tag.dataset.dgBusy); const busy = it && busyOn(it);
      if (busy) tag.textContent = mmss(busy.left); else tag.remove();
    });
    // and the builders' jobs: their clocks, and a building's new level when one's done
    root.querySelectorAll('[data-dg-build]').forEach((tag) => {
      const b = buildingJob(tag.dataset.dgBuild);
      if (b) tag.querySelector('span').textContent = timeLeft(b.left); else tag.remove();
    });
    syncTalk();
    const lv = levelsNow();
    if (!inTheClub && lv !== jobLevels) { jobLevels = lv; haptic('levelUp'); buildsChanged(); }
    // and on the picked-up machine's Train / Recover button
    const sel = view.sel && itemAt(view.sel);
    const upB = sel && upTarget(sel) && root.querySelector('[data-dg-up] b');
    if (upB) { const j = buildingJob(jobTarget(sel)); upB.textContent = j ? timeLeft(j.left) : ''; }
    if (sel && (sel.opens === 'drill' || sel.opens === 'recovery')) {
      const b = root.querySelector('[data-dg-open] b'); const busy = busyOn(sel);
      if (b) b.textContent = busy ? mmss(busy.left) : '';
    }
    const now = serverNow();
    let fin = false;
    root.querySelectorAll('[data-ws-left]').forEach((el) => { const left = Number(el.dataset.wsLeft) - now; if (left <= 0) fin = true; el.textContent = clockLeft(left); });
    if (fin && gearEnabled()) refreshGear();
  }, 1000);
}

/** Forget the selection (leaving the tab). */
export const resetDiorama = () => { view.sel = null; WE.clearWall(); };
