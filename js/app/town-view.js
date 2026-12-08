// town-view.js: the town round the gym (ville-art.js). Its buildings are part of the painting: each gets a tap
// area cut to its shape and its name for a moment after a tap. The club house opens the club room,
// the shops their screens, the coffee and gel shops a small menu (open, upgrade), a friend's hut their info sheet
// (or the shop while they're not hired). And the delivery van: it waits at the gym's side door while boxes are
// unopened; a tap opens them, and once the last is opened it has turned round and drives off up the road.

import { esc } from './ui.js';
import { t } from '../core/i18n.js';
import { VILLE } from '../core/ville-art.js';
import { placeableById } from '../core/placement.js';
import { builderById, hasBuilder } from '../core/builders.js';
import { gearState } from './gear-state.js';
import { pendingChests, onChests } from './chests-state.js';
import { openGelStand } from './gel-stand-view.js';
import { openCoffeeShop } from './coffee-view.js';
import { openUpgrade, buildingJob, timeLeft } from './upgrade-sheet.js';
import { haptic } from './haptics.js';
import { prefersReducedMotion } from './effects.js';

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
  clocks();
}

function area(id, b, shape, onTap) {
  const hit = document.createElement('button');
  hit.className = 'dg-isl-hit is-plot'; hit.dataset.isl = id;
  hit.setAttribute('aria-label', nameOf(id));
  Object.assign(hit.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px`, clipPath: shape });
  hit.addEventListener('click', (e) => { e.stopPropagation(); onTap(); });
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

/** A friend at work on a shop: their face and the time left over it (kept going by the base's own tick). */
function clocks() {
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
  const { vans, cover, road } = VILLE;
  const layer = document.createElement('div');
  layer.className = 'dg-town';
  const pic = (p, cls, w, h) => `<img class="${cls} gl-on" data-gl-src="${p.src}" alt="" draggable="false" style="left:${p.x || 0}px;top:${p.y || 0}px;width:${w}px;height:${h}px"${cls === 'is-roof' ? '' : ' hidden'}>`;
  layer.innerHTML = `${pic(vans.in, 'is-in', vans.in.w, Math.round(vans.in.w * vans.in.ar))}${pic(vans.out, 'is-out', vans.out.w, Math.round(vans.out.w * vans.out.ar))}${pic(cover, 'is-roof', cover.w, cover.h)}`;
  ctx.world.querySelector('.dg-items').after(layer);
  van.el = layer; van.state = 'away';
  const w = vans.in.w; const h = w * vans.in.ar;
  van.hit = area('van', { x: road.stop[0] - w / 2, y: road.stop[1] + w * 0.21 - h, w, h }, 'none', () => { showTag('van'); haptic('tick'); import('./chest-view.js').then((m) => m.openChestQueue()); });
  van.hit.hidden = true;
  if (!mountVan.on) { mountVan.on = true; onChests(() => syncVan()); }
  syncVan();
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
function syncVan() {
  if (!van.el) return;
  const boxes = pendingChests().length > 0;
  if (boxes && (van.state === 'away' || van.state === 'leaving')) {
    van.state = 'coming';
    drive('in', ARRIVE, (k) => (1 - k) ** 2, () => { van.state = 'here'; at('in', 0); show('in'); syncVan(); });
  } else if (!boxes && van.state === 'here') {
    van.state = 'leaving';
    drive('out', LEAVE, (k) => k * k * (1.6 - 0.6 * k), () => { van.state = 'away'; show(null); });
  }
}
