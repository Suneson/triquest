// town-view.js: the town round the gym (ville-art.js). Its buildings are part of the painting: each gets a tap
// area cut to its shape and its name for a moment after a tap. The club house opens the club room,
// the shops their screens, the coffee and gel shops a small menu (open, upgrade), a friend's hut their info sheet
// (or the shop while they're not hired). What isn't built yet (island.js) lies over the painting as a ruin or an empty
// plot: a tap offers to build it, and while it's being built a clock stands over it. And the delivery van: it waits at the gym's side door while boxes are
// unopened; a tap opens them, and once the last is opened it has turned round and drives off up the road.

import { visiting } from './visit-state.js';
import { esc } from './ui.js';
import { t, fmtNum } from '../core/i18n.js';
import { svg } from '../core/icons.js';
import { VILLE } from '../core/ville-art.js';
import { townArt } from '../core/scenery.js';
import { placeableById } from '../core/placement.js';
import { builderById, hasBuilder } from '../core/builders.js';
import { ISLAND_RULES, TOWN_PIECES } from '../core/island.js';
import { gearState, townPiece, startIslandBuild, gearError } from './gear-state.js';
import { pendingChests, onChests, roadWaiting } from './chests-state.js';
import { openGelStand } from './gel-stand-view.js';
import { openCoffeeShop } from './coffee-view.js';
import { openUpgrade, buildingJob, timeLeft } from './upgrade-sheet.js';
import { haptic } from './haptics.js';
import { chestArt } from '../core/rewards.js';
import { prefersReducedMotion, toast } from './effects.js';

let ctx = { levels: () => ({}), screen: null, world: null, front: null, shop: () => {}, deselect: () => {} };
const SHOPS = { 'coffee-shop': { icon: 'icons/Coffee/cup-cappuccino.webp', label: 'coffee.title', open: openCoffeeShop }, 'gel-stand': { icon: 'icons/Gels/gel-classic.webp', label: 'gels.menu', open: openGelStand } };
const nameOf = (id) => (['club', 'gear', 'store', 'van'].includes(id) ? t(`town.${id}`) : t(`cp.item.${id}`));
const box = (pts) => {
  const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
  const x = Math.min(...xs); const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
};

/** Put the town's tap areas, names and van in the world (once), and bring its clocks up to date. */
export function mountTown(worldEl, front, opts) {
  ctx = { ...opts, world: worldEl, front };
  if (!worldEl.querySelector('.dg-isl-hit.is-plot')) {
    for (const { id, pts } of VILLE.places) {
      const b = box(pts);
      area(id, b, `polygon(${pts.map(([x, y]) => `${(((x - b.x) / b.w) * 100).toFixed(1)}% ${(((y - b.y) / b.h) * 100).toFixed(1)}%`).join(',')})`, () => tap(id));
    }
    mountVan();
  }
  refresh();
}
function refresh() { layPieces(ctx.world, townPieces(ctx.levels()?.hall), !!ctx.world.querySelector('.dg-env .gl-on')); syncCover(); clocks(); }

// ---- what isn't built yet ------------------------------------------------------------------------------

const standing = (id) => (TOWN_PIECES[id] ? townPiece(TOWN_PIECES[id]).state === 'built' : hasBuilder(builderById(id), gearState().inventory));
/** The ruins and empty plots to lay over the painting. A row with a gap in it is its empty ground, with those that stand drawn on it, back to front. */
export function townPieces(hall = 1) {
  const { ruins, rows, walls } = { ...townArt().unbuilt, walls: townArt().walls };
  // the gym's two back walls in the base level's style (cut-ville.py; the painting's own are level 1's shape)
  const lv = Math.max(1, Math.min(10, Math.floor(Number(hall) || 1)));
  const out = [...(walls?.[lv] || [])];
  out.push(...Object.keys(ruins).filter((id) => !standing(id)).map((id) => ruins[id].pic));
  for (const r of rows) if (!r.on.every((o) => standing(o.id))) out.push(r.empty, ...r.on.filter((o) => standing(o.id)).map((o) => o.pic));
  return out;
}
/** Pictures straight on the map, under the gym and its items (diorama-view.js calls it too). */
export function layPieces(worldEl, pieces, gl) {
  const el = worldEl.querySelector('.dg-tower'); if (!el) return;
  const key = pieces.map((p) => `${p.src}@${p.x},${p.y}`).join('|');
  if (el.dataset.key === key) return;
  el.dataset.key = key;
  // drawn by three.js from its own (GPU) copy: the page's copy is never loaded, or the phone would download both
  el.innerHTML = pieces.map((p) => `<img ${gl ? 'class="gl-on" data-gl-src' : 'src'}="${p.src}" width="${p.w}" height="${p.h}" alt="" draggable="false"
    style="left:${p.x.toFixed(1)}px;top:${p.y.toFixed(1)}px;width:${p.w}px;height:${p.h}px">`).join('');
}
async function build(id) {
  try {
    await startIslandBuild(TOWN_PIECES[id]);
    haptic('record'); refresh();
  } catch (e) { toast(esc(gearError(e))); }
}
// the minutes go by: the clocks count down, and a finished building stands there at once
let wasUp = '';
setInterval(() => {
  if (!ctx.world?.isConnected || document.hidden || visiting()) return;
  const up = Object.keys(TOWN_PIECES).concat(VILLE.places.filter((p) => builderById(p.id)).map((p) => p.id)).filter(standing).join();
  ctx.front.querySelectorAll('[data-town-clock]').forEach((el) => { el.querySelector('span').textContent = timeLeft(townPiece(TOWN_PIECES[el.dataset.townClock]).left); });
  if (up === wasUp) return;
  const done = [...ctx.front.querySelectorAll('[data-town-clock]')].map((el) => el.dataset.townClock).filter(standing);
  wasUp = up; refresh();
  for (const id of done) { haptic('levelUp'); showTag(id); toast(esc(t('town.done', { name: nameOf(id) })), { icon: svg('wrench') }); }
}, 1000);

function area(id, b, shape, onTap) {
  const hit = document.createElement('button');
  hit.className = 'dg-isl-hit is-plot'; hit.dataset.isl = id;
  hit.setAttribute('aria-label', nameOf(id));
  Object.assign(hit.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px`, clipPath: shape });
  hit.addEventListener('click', (e) => { e.stopPropagation(); if (!visiting()) onTap(); });   // a visitor only looks
  ctx.world.querySelector('.dg-items').before(hit);
  if (!ctx.front.querySelector(`.dg-isl-tag[data-isl="${id}"]`)) {
    const tag = document.createElement('div');
    tag.className = 'dg-isl-tag is-plot'; tag.dataset.isl = id; tag.setAttribute('aria-hidden', 'true');
    tag.innerHTML = `<b>${esc(nameOf(id))}</b>`;
    Object.assign(tag.style, { left: `${b.x + b.w / 2}px`, top: `${b.y + b.h * 0.12}px` });
    ctx.front.append(tag);
  }
  return hit;
}

// a building's name over it for a few seconds after a tap (the other's goes)
let tagTimer = 0;
function showTag(id) {
  const tags = () => ctx.front?.querySelectorAll('.dg-isl-tag.is-plot') || [];
  tags().forEach((el) => el.classList.toggle('is-shown', el.dataset.isl === id));
  clearTimeout(tagTimer);
  tagTimer = setTimeout(() => tags().forEach((el) => el.classList.remove('is-shown')), 3200);
}

/** The club room opens on its own screen (diorama-view.js), behind its curtains. */
function enterClub() {
  const go = () => document.dispatchEvent(new CustomEvent('dg-enter-room', { detail: { room: 'club' } }));
  import('./transition.js').then(async ({ cover, uncover }) => {
    await cover('curtain');
    go();
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(uncover, 260)));
  }).catch(go);
}

function tap(id) {
  ctx.deselect();
  const same = menuFor() === id;
  closeMenu(); haptic('tick');
  if (TOWN_PIECES[id] && !standing(id)) { if (!same) openBuild(id); return; }
  if (SHOPS[id]) { if (!same) openMenu(id); return; }
  showTag(id);
  if (id === 'club') { enterClub(); return; }
  if (id === 'gear') { ctx.shop('stall'); return; }
  if (id === 'store') { ctx.shop('moske'); return; }
  const b = builderById(id);
  if (hasBuilder(b, gearState().inventory)) import('./builder-info.js').then((m) => m.openBuilderInfo(b.who)); else ctx.shop('base');
}

// ---- the coffee and gel shops' menu ----------------------------------------------------------------

const menuEl = () => ctx.screen?.querySelector('[data-dg-tmenu]');
const menuFor = () => { const m = menuEl(); return m && !m.hidden ? m.dataset.for : null; };
export function closeMenu() { const m = menuEl(); if (m) m.hidden = true; }
function openMenu(id) {
  const m = menuEl(); if (!m) return;
  const s = SHOPS[id]; const job = buildingJob(id);
  m.dataset.for = id;
  m.innerHTML = `<h3 class="dg-menu-name">${esc(nameOf(id))}</h3><div class="dg-menu-btns">
    <button class="dg-sq${job ? ' is-off' : ''}" data-town="open"><img src="${s.icon}" alt="" width="64" height="64" draggable="false"><span>${esc(t(s.label))}</span></button>
    <button class="dg-sq" data-town="up"><img src="icons/Builders/face-${job?.who || 'blue'}.webp" alt="" width="64" height="64" draggable="false"><span>${esc(t('jobs.upgrade'))}</span><b class="dg-sq-n">${job ? esc(timeLeft(job.left)) : ''}</b></button></div>`;
  m.hidden = false;
  m.onclick = (e) => {
    const b = e.target.closest('[data-town]'); if (!b) return;
    e.stopPropagation(); haptic('tick'); closeMenu();
    if (b.dataset.town === 'open') { s.open(); return; }   // being upgraded, it says so and stays shut
    openUpgrade({ target: id, name: nameOf(id), art: (n) => placeableById(id).art({ levels: { ...ctx.levels(), gels: n, coffee: n }, face: 'a' }) });
  };
}

/** The menu of a ruin or an empty plot: its price and how long it takes, or the time left. */
function openBuild(id) {
  const m = menuEl(); if (!m) return;
  const piece = TOWN_PIECES[id]; const s = townPiece(piece); const going = s.state === 'building';
  m.dataset.for = id;
  m.innerHTML = `<h3 class="dg-menu-name">${esc(nameOf(id))}</h3><div class="dg-menu-btns">
    <button class="dg-sq${going ? ' is-off' : ''}" data-town="build"><img src="icons/Builders/face-blue.webp" alt="" width="64" height="64" draggable="false"><span>${esc(t(id in VILLE.unbuilt.ruins ? 'town.rebuild' : 'town.build'))}</span>
      <b class="dg-sq-n">${going ? esc(timeLeft(s.left)) : `${fmtNum(ISLAND_RULES.pieces[piece])}<img class="dg-sq-coin" src="icons/Pixelart/GEAR/coin.png" alt="${esc(t('town.coins'))}">`}</b></button></div>
    <p class="dg-town-note">${esc(t('town.takes', { n: ISLAND_RULES.minutes[piece] }))}</p>`;
  m.hidden = false;
  m.onclick = (e) => { if (!e.target.closest('[data-town]')) return; e.stopPropagation(); closeMenu(); if (!going) build(id); };
}

/** A friend at work on a shop: their face and the time left over it (kept going by the base's own tick). */
function clocks() {
  for (const id of Object.keys(TOWN_PIECES)) {
    const s = townPiece(TOWN_PIECES[id]);
    let tag = ctx.front.querySelector(`[data-town-clock="${id}"]`);
    if (s.state !== 'building') { tag?.remove(); continue; }
    if (!tag) {
      const b = box(VILLE.places.find((p) => p.id === id).pts);
      tag = document.createElement('i'); tag.className = 'dg-tag is-clock is-job dg-town-job'; tag.dataset.townClock = id;
      tag.innerHTML = '<img src="icons/Builders/face-blue.webp" alt=""><span></span>';
      Object.assign(tag.style, { left: `${b.x + b.w / 2}px`, top: `${b.y + b.h * 0.45}px` });
      ctx.front.append(tag);
    }
    tag.querySelector('span').textContent = timeLeft(s.left);
  }
  for (const id of Object.keys(SHOPS)) {
    const job = buildingJob(id);
    let tag = ctx.front.querySelector(`.dg-town-job[data-dg-build="${id}"]`);
    if (!job) { tag?.remove(); continue; }
    if (!tag) {
      const b = box(VILLE.places.find((p) => p.id === id).pts);
      tag = document.createElement('i'); tag.className = 'dg-tag is-clock is-job dg-town-job'; tag.dataset.dgBuild = id;
      tag.innerHTML = '<img alt=""><span></span>';
      Object.assign(tag.style, { left: `${b.x + b.w / 2}px`, top: `${b.y + b.h * 0.3}px` });
      ctx.front.append(tag);
    }
    tag.querySelector('img').src = `icons/Builders/face-${job.who}.webp`;
    tag.querySelector('span').textContent = timeLeft(job.left);
  }
}

// ---- the delivery van --------------------------------------------------------------------------------

const ARRIVE = 9000; const LEAVE = 15000;   // ms, along the whole road
const van = { el: null, state: 'away', raf: 0 };

function mountVan() {
  const { vans, cover, road } = townArt();
  const layer = document.createElement('div');
  layer.className = 'dg-town';
  const pic = (p, cls, w, h) => `<img class="${cls} gl-on" data-gl-src="${p.src}" alt="" draggable="false" style="left:${p.x || 0}px;top:${p.y || 0}px;width:${w}px;height:${h}px"${cls === 'is-roof' ? '' : ' hidden'}>`;
  layer.innerHTML = `${pic(vans.in, 'is-in', vans.in.w, Math.round(vans.in.w * vans.in.ar))}${pic(vans.out, 'is-out', vans.out.w, Math.round(vans.out.w * vans.out.ar))}${pic(cover, 'is-roof', cover.w, cover.h)}`;
  ctx.world.querySelector('.dg-items').after(layer);
  van.el = layer; van.state = 'away';
  const w = vans.in.w; const h = w * vans.in.ar;
  van.hit = area('van', { x: road.stop[0] - w / 2, y: road.stop[1] + w * 0.21 - h, w, h }, 'none', () => { showTag('van'); haptic('tick'); openVan(); });
  van.box = { x: road.stop[0], y: road.stop[1] + w * 0.21 - h };
  van.hit.hidden = true;
  if (!mountVan.on) { mountVan.on = true; onChests(() => syncVan()); }
  syncVan();
}
/** The van drives behind the store, or behind what's left of it. */
function syncCover() {
  const im = van.el?.querySelector('.is-roof'); if (!im) return;
  const art = townArt();
  const c = standing('store') ? art.cover : art.unbuilt.ruins.store?.cover || art.cover;
  if ((im.getAttribute('src') || im.dataset.glSrc) === c.src) return;
  if (im.classList.contains('gl-on')) { im.removeAttribute('src'); im.dataset.glSrc = c.src; } else im.src = c.src;
  Object.assign(im.style, { left: `${c.x}px`, top: `${c.y}px`, width: `${c.w}px`, height: `${c.h}px` });
}
const at = (which, k) => {   // k: 0 at the gym's door, 1 off the map
  const { road, vans } = VILLE; const v = vans[which];
  const x = road.stop[0] + (road.far[0] - road.stop[0]) * k; const y = road.stop[1] + (road.far[1] - road.stop[1]) * k;
  van.el.querySelector(`.is-${which}`).style.transform = `translate(${(x - v.w / 2).toFixed(1)}px, ${(y + v.w * 0.21 - v.w * v.ar).toFixed(1)}px)`;
};
const show = (which) => { for (const k of ['in', 'out']) van.el.querySelector(`.is-${k}`).hidden = k !== which; van.hit.hidden = which !== 'in' || van.state !== 'here'; };
function drive(which, ms, ease, done) {
  cancelAnimationFrame(van.raf);
  at(which, which === 'in' ? 1 : 0); show(which);
  if (prefersReducedMotion() || document.body.classList.contains('rm')) { done(); return; }
  let k = 0; let last = performance.now();
  const step = (now) => {
    // it waits while something covers the base, so you see it go
    if (!document.body.classList.contains('base-covered') && !document.querySelector('.cx-layer')) k = Math.min(1, k + Math.min(200, now - last) / ms);
    last = now;
    at(which, ease(k));
    if (k < 1) van.raf = requestAnimationFrame(step); else done();
  };
  van.raf = requestAnimationFrame(step);
}
/** The van's load: the chests to open first, then the Ranks road's rewards (claimed and opened on the road). */
function openVan() {
  if (pendingChests().some((c) => c.source !== 'rank')) { import('./chest-view.js').then((m) => m.openChestQueue()); return; }
  if (roadWaiting()) import('./ranked-view.js').then((m) => m.openRanks());
}
/** Over the van while it waits: what it brought (a rank reward bubble when the road has some). */
function vanBubble() {
  let tag = ctx.front?.querySelector('[data-van-bubble]');
  const n = roadWaiting(); const boxes = pendingChests().filter((c) => c.source !== 'rank').length;
  if (van.state !== 'here' || (!n && !boxes) || visiting()) { tag?.remove(); return; }
  if (!tag) {
    tag = document.createElement('button'); tag.type = 'button'; tag.className = 'dg-van-bubble'; tag.dataset.vanBubble = '';
    tag.addEventListener('click', (e) => { e.stopPropagation(); haptic('tick'); openVan(); });
    ctx.front.append(tag);
  }
  Object.assign(tag.style, { left: `${van.box.x}px`, top: `${van.box.y}px` });
  tag.classList.toggle('is-rank', !boxes && n > 0);
  tag.innerHTML = boxes ? `<img src="${chestArt('rare').still}" alt=""><span>${esc(t('van.boxes', { n: boxes }))}</span>`
    : `<img src="${chestArt('legendary').still}" alt=""><span>${esc(t('van.rank', { n }))}</span>`;
}
function syncVan() {
  if (!van.el) return;
  vanBubble();
  const boxes = pendingChests().length > 0 || roadWaiting() > 0;
  if (boxes && (van.state === 'away' || van.state === 'leaving')) {
    van.state = 'coming';
    drive('in', ARRIVE, (k) => (1 - k) ** 2, () => { van.state = 'here'; at('in', 0); show('in'); syncVan(); });
  } else if (!boxes && van.state === 'here') {
    van.state = 'leaving';
    drive('out', LEAVE, (k) => k * k * (1.6 - 0.6 * k), () => { van.state = 'away'; show(null); });
  }
  vanBubble();
}
