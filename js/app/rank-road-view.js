// rank-road-view.js: the Ranks road (the Ranks tab's "all ranks"): one path, Rookie at the bottom, Challenger at the
// top. On the left a bar fills up to your best trophies, each rank's emblem on it. Each rank: its arena (a painted
// island, icons/UI/ranks/road), its name on a banner in its emblem's colours (icons/UI/ranks/banner-NN) that sticks to
// the top while you look at the rewards below it (the next rank to reach), and what it unlocks; between the ranks a
// plinth a division in that rank's colours (icons/UI/ranks/plat-NN) with its chest to claim (0080_rank_road.sql).
// Opening it, the road runs from where you last saw it up to where you are now. Rules: js/core/rank-road.js.

import { openLayer } from './nav.js';
import { sheetHead } from './sheet.js';
import { esc } from './ui.js';
import { toast } from './effects.js';
import { haptic } from './haptics.js';
import { svg } from '../core/icons.js';
import { t, fmtNum } from '../core/i18n.js';
import { CLUB_RANKS, rankArt } from '../core/club-rank.js';
import { RANKED_RULES } from '../core/ranked.js';
import { ROAD, REWARDS, unlocksAt, roadRank } from '../core/rank-road.js';
import { chestArt } from '../core/rewards.js';
import { roadMe, claimRoadChest } from './chests-state.js';
import { openChestModal } from './chest-view.js';
import { openRaceCard } from './race-howto.js';

const BL = 'icons/UI/bluff';
/** The arena tier a rank plays in (the board its first trophies are on). */
const tierAt = (tr) => RANKED_RULES.tiers.filter(([, from]) => from <= tr).at(-1)[0];
const arenaOf = (tier) => (['bronze', 'silver', 'gold', 'platinum', 'diamond', 'champion'].includes(tier) ? tier : 'bronze');
const laneOf = (ladder) => (['bike', 'swim'].includes(ladder) ? ladder : 'run');
// each tier's first kit was one sport's (tools/cut-arenas.py): its pictures have no sport in their name
const BASE_LANE = { bronze: 'bike', silver: 'bike', gold: 'run', platinum: 'bike', diamond: 'run', champion: 'run' };
const kit = (tier, lane) => `arena-${tier}${lane === BASE_LANE[tier] ? '' : `-${lane}`}`;
const backdrop = (tier, lane) => `${BL}/maps/${kit(tier, lane)}-backdrop.webp`;
/** The painted arena of a rank (falls back to its backdrop until it's painted). */
const diorama = (tier, lane) => `icons/UI/ranks/road/${tier}-${lane}.webp`;
const mapBanner = (id) => `icons/UI/ranks/maps/${id}.webp`;
const mapFallback = (id) => (['forest', 'summit', 'blizzard'].includes(id) ? `${BL}/maps/${id}-backdrop.webp` : '');
const RELIC = { forest: 'lantern', summit: 'rope', blizzard: 'snow-plough' };
const cardPic = (k) => `${BL}/cards/${k === 'relic' ? RELIC.forest : k}.webp`;

/** Each rank's emblem colour (the banner and plinth until their pictures are in, and the glow). */
const RANK_HUE = ['#7d8aa3', '#1fa39a', '#3fae4a', '#2f86d6', '#d23a3a', '#7d4bd1', '#4a4f6e', '#b3182a', '#1c2f6e', '#e0a92a'];
const nn = (i) => String(i + 1).padStart(2, '0');
const SEEN = 'moske-road-seen';
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('rm');

/** `best`: your best ladder's trophies; `ladder`: whose arenas to show (run, bike, swim; tri shows run's). */
export async function openRankRoad({ best = 0, ladder = 'run', placing = false, perks = [] } = {}) {
  const root = openLayer('rank-road', { className: 'gear-layer', instant: true, reuse: false });
  const lane = laneOf(ladder);
  let claimed = [];
  let me = best;
  let shown = me;   // what the bar shows (it runs up to `me` as the road opens)
  const startOf = (i) => ROAD.find((x) => x[1] === i)[0];

  const slab = (r) => {
    const got = claimed.includes(r.step); const can = !got && me >= r.trophies;
    return `<li class="rr-row${got ? ' is-got' : can ? ' is-can' : ' is-locked'}${r.div === 3 || r.div == null ? ' is-big' : ''}" data-tr="${r.trophies}" style="--rk:${RANK_HUE[r.rank]}">
      <span class="rr-tr data-num">${fmtNum(r.trophies)}</span>
      <div class="rr-plinth"><img class="rr-plat" src="icons/UI/ranks/plat-${nn(r.rank)}.webp" alt="" loading="lazy" onerror="this.remove()">
        <img class="rr-chest" src="${chestArt(r.chest).still}" alt="" width="112" height="112" loading="lazy">
        <span class="rr-act">${got ? `<b class="rr-state">${svg('check')}</b>` : can ? `<button type="button" class="b2 is-confirm rr-claim" data-rr-claim="${r.step}" data-tier="${r.chest}">${esc(t('road.claim'))}</button>` : `<b class="rr-state is-lock">${svg('lock')}</b>`}</span></div>
      <span class="rr-sr">${esc(t('road.chestAria', { tier: t(`chest.tier.${r.chest}`), n: fmtNum(r.trophies) }))}</span></li>`;
  };
  const slabsOf = (i) => (i < 0 ? '' : `<ol class="rr-rows">${REWARDS.filter((r) => r.rank === i).sort((a, b) => b.trophies - a.trophies).map(slab).join('')}</ol>`);

  const headOf = (i, at) => {
    const rk = CLUB_RANKS[i]; const from = startOf(i);
    const tier = arenaOf(tierAt(from));
    const arenaNew = i === 0 || tierAt(startOf(i - 1)) !== tierAt(from);
    const { cards, maps } = unlocksAt(i);
    const open = i <= at;
    const unlocks = cards.length || maps.length ? `<div class="rr-unlocks"><h4>${esc(t('road.unlocks'))}</h4><ul>
        ${cards.map((k) => `<li><button type="button" class="rr-card${open ? '' : ' is-locked'}" data-rr-card="${k}" aria-label="${esc(t(`bl.item.${k}`))}"><img src="${cardPic(k)}" alt="" loading="lazy"><b>${esc(t(`bl.item.${k}`))}</b>${open ? '' : `<i>${svg('lock')}</i>`}</button></li>`).join('')}
        ${maps.map((m) => `<li class="rr-map${m.soon ? ' is-soon' : ''}${open ? '' : ' is-locked'}"><span class="rr-map-art"><img src="${mapBanner(m.id)}" alt="" loading="lazy" onerror="${mapFallback(m.id) ? `this.onerror=null;this.src='${mapFallback(m.id)}'` : 'this.remove()'}"></span><b>${esc(t(`road.map.${m.id}`))}</b>${m.soon ? `<em>${esc(t('road.soon'))}</em>` : ''}</li>`).join('')}
      </ul></div>` : '';
    return `<div class="rr-head${i === at ? ' is-me' : ''}${i > at ? ' is-ahead' : ''}" data-rank="${i}" data-tr="${from}" style="--rk:${RANK_HUE[i]}">
        ${arenaNew ? `<div class="rr-arena"><img src="${diorama(tier, lane)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${backdrop(tier, lane)}';this.classList.add('is-flat')"></div>` : ''}
        <span class="rr-bar-em" aria-hidden="true"><img src="${rankArt(rk)}" alt="" width="52" height="52"><b class="data-num">${fmtNum(from)}</b></span>
        <div class="rr-banner" role="heading" aria-level="3">
          <img class="rr-ban-art" src="icons/UI/ranks/banner-${nn(i)}.webp" alt="" onerror="this.remove()">
          <img class="rr-emblem" src="${rankArt(rk)}" alt="" width="84" height="84">
          <span class="rr-ban-text"><b>${esc(rk.name)}</b><small>${svg('trophy')}<span class="data-num">${fmtNum(from)}</span>${arenaNew ? ` · ${esc(t(`ranked.arena.${tier}.${lane}`))}` : ''}</small></span>
        </div>
        ${i === at ? `<em class="rr-here">${esc(t(placing ? 'ranked.startHere' : 'ranked.youHere'))}</em>` : ''}
        ${perks[i] || ''}
        ${unlocks}
      </div>`;
  };

  const draw = () => {
    const at = roadRank(me);
    // top down: Challenger's rewards, then each rank's banner with the rewards of the rank below it (so the banner
    // that sticks is the next rank up), down to Rookie
    let html = slabsOf(CLUB_RANKS.length - 1);
    for (let i = CLUB_RANKS.length - 1; i >= 0; i--) html += `<section class="rr-block" data-block="${i}">${headOf(i, at)}${slabsOf(i - 1)}</section>`;
    const sc0 = root.querySelector('.rr-scroll'); const keep = sc0?.scrollTop;
    root.innerHTML = `<div class="fh-screen gw-screen rk-screen rr-screen" role="dialog" aria-modal="true" aria-labelledby="rr-title">
      ${sheetHead({ lead: 'back', title: t('ranked.ranks'), id: 'rr-title', action: '' })}
      <div class="rr-scroll" tabindex="0"><div class="rr-road"><div class="rr-track" aria-hidden="true"><i class="rr-fill"></i></div>${html}</div></div>
      <button type="button" class="rr-jump" data-rr-jump hidden aria-label="${esc(t('ranked.youHere'))}">${svg('chevron')}</button>
      <p class="rr-best">${svg('trophy')}${esc(t('road.best', { n: fmtNum(me) }))}</p>
    </div>`;
    const sc = root.querySelector('.rr-scroll');
    if (keep != null) sc.scrollTop = keep;
    sc.addEventListener('scroll', onScroll, { passive: true });
    paint(shown); onScroll();
  };

  // ---- the bar: its track from Rookie's 0 up to the top, filled up to `v` trophies ----
  let marks = [];
  const measure = () => {
    const road = root.querySelector('.rr-road'); if (!road) return;
    const top = road.getBoundingClientRect().top;
    // each head's emblem on the bar sits level with where its banner starts out (the banner itself sticks)
    for (const h of road.querySelectorAll('.rr-head')) {
      const a = h.querySelector('.rr-arena'); const em = h.querySelector('.rr-bar-em');
      if (em) em.style.top = `${(a ? a.offsetTop + a.offsetHeight + 8 : 14) + 48}px`;
    }
    marks = [...road.querySelectorAll('[data-tr] > .rr-tr, .rr-head > .rr-bar-em')].map((el) => {
      const b = el.getBoundingClientRect();
      return { tr: +el.closest('[data-tr]').dataset.tr, y: b.top - top + b.height / 2 };
    }).sort((a, b) => a.tr - b.tr || b.y - a.y);
  };
  const yAt = (v) => {
    for (let k = 0; k < marks.length; k++) {
      const a = marks[k]; const b = marks[k + 1];
      if (!b || v < b.tr) return b ? a.y + (b.y - a.y) * Math.max(0, (v - a.tr) / Math.max(1, b.tr - a.tr)) : a.y;
    }
    return 0;
  };
  const paint = (v) => {
    measure();
    const track = root.querySelector('.rr-track'); const fill = root.querySelector('.rr-fill');
    if (!track || !marks.length) return;
    const y0 = marks[0].y; const yTop = marks.at(-1).y;
    Object.assign(track.style, { top: `${yTop}px`, height: `${y0 - yTop}px` });
    fill.style.height = `${Math.max(0, y0 - yAt(v))}px`;
    // a chest the bar hasn't reached yet waits, and unlocks with a pop as the bar goes past it
    for (const li of root.querySelectorAll('.rr-row.is-can')) {
      const ahead = +li.dataset.tr > v + 0.5;
      if (li.classList.contains('is-ahead') && !ahead) li.classList.add('is-reach');
      li.classList.toggle('is-ahead', ahead);
    }
  };

  // ---- scrolling: the arenas grow as they come to the middle; the jump-back button when you're off screen ----
  let raf = 0;
  const onScroll = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const sc = root.querySelector('.rr-scroll'); if (!sc) return;
      const box = sc.getBoundingClientRect(); const mid = box.top + box.height / 2;
      if (!reduced()) for (const a of sc.querySelectorAll('.rr-arena')) {
        const r = a.getBoundingClientRect();
        if (r.bottom < box.top - 100 || r.top > box.bottom + 100) continue;
        const k = Math.min(1, Math.abs(r.top + r.height / 2 - mid) / (box.height * 0.7));
        a.style.setProperty('--rr-s', (1.06 - 0.18 * k).toFixed(3));
      }
      const mine = sc.querySelector('.rr-head.is-me .rr-banner');
      const jump = root.querySelector('[data-rr-jump]');
      if (mine && jump) {
        const r = mine.getBoundingClientRect();
        const off = r.bottom < box.top || r.top > box.bottom;
        jump.hidden = !off; jump.classList.toggle('is-down', r.top > box.bottom);
      }
    });
  };
  const scrollToTr = (v, smooth) => {
    const sc = root.querySelector('.rr-scroll'); if (!sc) return;
    measure();
    const road = root.querySelector('.rr-road');
    const y = yAt(v) + road.offsetTop - sc.clientHeight * 0.55;
    sc.scrollTo({ top: Math.max(0, y), behavior: smooth && !reduced() ? 'smooth' : 'auto' });
  };

  /** The road opening: from where you last saw it up to now (the bar runs, the view follows). */
  const run = (from) => {
    shown = from; paint(shown); scrollToTr(from, false);
    if (from >= me || reduced()) { shown = me; paint(me); scrollToTr(me, false); return; }
    const t0 = performance.now(); const ms = Math.min(2200, 700 + (me - from) * 4);
    setTimeout(() => scrollToTr(me, true), 250);
    const step = (now) => {
      const k = Math.min(1, (now - t0) / ms); const e = 1 - (1 - k) ** 3;
      shown = from + (me - from) * e; paint(shown);
      if (k < 1 && root.isConnected) requestAnimationFrame(step);
      else { shown = me; haptic('success'); }
    };
    requestAnimationFrame(step);
  };

  draw();
  let seen = Number(localStorage.getItem(SEEN));
  if (!Number.isFinite(seen)) seen = me;
  requestAnimationFrame(() => run(Math.min(seen, me)));

  root.addEventListener('click', async (e) => {
    if (e.target.closest('[data-rr-jump]')) { haptic('tick'); scrollToTr(me, true); return; }
    const card = e.target.closest('[data-rr-card]');
    if (card) { openRaceCard(card.dataset.rrCard, card); return; }
    const b = e.target.closest('[data-rr-claim]');
    if (!b || b.disabled) return;
    b.disabled = true; haptic('select');
    try {
      const chest = await claimRoadChest(+b.dataset.rrClaim, b.dataset.tier);
      claimed = [...claimed, +b.dataset.rrClaim];
      draw();
      openChestModal(chest);
    } catch (err) { b.disabled = false; haptic('refuse'); const k = `road.err.${String(err.message || '').replace(/^gear:/, '')}`; const s = t(k); toast(esc(s === k ? t('road.err.generic') : s), { icon: svg('warn') }); }
  });
  // what the server says (claimed steps, your best): the road again with it
  const r = await roadMe();
  if (!root.isConnected) return;
  claimed = r.claimed || [];
  if (r.best != null && r.best > me) { const was = me; me = r.best; draw(); run(was); } else draw();
  try { localStorage.setItem(SEEN, String(me)); } catch { /* private mode */ }
}
