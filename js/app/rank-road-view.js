// rank-road-view.js: the Ranks road (the Ranks tab's "all ranks"): one path, Rookie at the bottom, Challenger at the
// top, scrolled to where you are. On the left a bar fills up to your best trophies with each rank's emblem on it; each
// rank is its arena (painted, ComfyUI: icons/UI/ranks/road), its name and what it unlocks (club race cards early, maps
// later, some still being built); between the ranks a slab a division, on that arena's own ground, with its chest to
// claim once you're there (0080_rank_road.sql). Rules: js/core/rank-road.js.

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
const ground = (tier, lane) => `${BL}/maps/${kit(tier, lane)}-ground.webp`;
/** The painted arena of a rank (falls back to its backdrop until it's painted). */
const diorama = (tier, lane) => `icons/UI/ranks/road/${tier}-${lane}.webp`;
const mapBanner = (id) => `icons/UI/ranks/maps/${id}.webp`;
const mapFallback = (id) => (['forest', 'summit', 'blizzard'].includes(id) ? `${BL}/maps/${id}-backdrop.webp` : '');
const RELIC = { forest: 'lantern', summit: 'rope', blizzard: 'snow-plough' };
const cardPic = (k) => `${BL}/cards/${k === 'relic' ? RELIC.forest : k}.webp`;

/** `best`: your best ladder's trophies; `ladder`: whose arenas to show (run, bike, swim; tri shows run's). */
export async function openRankRoad({ best = 0, ladder = 'run', placing = false, perks = [] } = {}) {
  const root = openLayer('rank-road', { className: 'gear-layer', instant: true, reuse: false });
  const lane = laneOf(ladder);
  let claimed = [];
  let me = best;
  const draw = () => {
    const at = roadRank(me);
    const blocks = CLUB_RANKS.map((rk, i) => {
      const from = ROAD.find((x) => x[1] === i)[0];
      const tier = arenaOf(tierAt(from));
      const { cards, maps } = unlocksAt(i);
      const steps = REWARDS.filter((r) => r.rank === i).sort((a, b) => b.trophies - a.trophies);
      const arenaNew = i === 0 || tierAt(ROAD.find((x) => x[1] === i - 1)[0]) !== tierAt(from);
      const slab = (r) => {
        const got = claimed.includes(r.step); const can = !got && me >= r.trophies;
        return `<li class="rr-slab${got ? ' is-got' : can ? ' is-can' : ' is-locked'}${r.div === 3 || r.div == null ? ' is-big' : ''}" style="--rr-ground:url('${ground(tier, lane)}')" data-tr="${r.trophies}">
          <span class="rr-tr data-num">${fmtNum(r.trophies)}</span>
          <span class="rr-slab-top"><img class="rr-chest" src="${chestArt(r.chest).still}" alt="" width="96" height="96" loading="lazy">
            ${got ? `<b class="rr-state">${svg('check')}</b>` : can ? `<button type="button" class="b2 is-confirm rr-claim" data-rr-claim="${r.step}" data-tier="${r.chest}">${esc(t('road.claim'))}</button>` : `<b class="rr-state is-lock">${svg('lock')}</b>`}</span>
          <span class="rr-slab-side" aria-hidden="true"></span>
          <span class="rr-sr">${esc(t('road.chestAria', { tier: t(`chest.tier.${r.chest}`), n: fmtNum(r.trophies) }))}</span></li>`;
      };
      const unlockRow = cards.length || maps.length ? `<div class="rr-unlocks"><h4>${esc(t('road.unlocks'))}</h4><ul>
          ${cards.map((k) => `<li><button type="button" class="rr-card${i <= at ? '' : ' is-locked'}" data-rr-card="${k}" aria-label="${esc(t(`bl.item.${k}`))}"><img src="${cardPic(k)}" alt="" loading="lazy"><b>${esc(t(`bl.item.${k}`))}</b>${i <= at ? '' : `<i>${svg('lock')}</i>`}</button></li>`).join('')}
          ${maps.map((m) => `<li class="rr-map${m.soon ? ' is-soon' : ''}${i <= at ? '' : ' is-locked'}"><span class="rr-map-art"><img src="${mapBanner(m.id)}" alt="" loading="lazy" onerror="${mapFallback(m.id) ? `this.onerror=null;this.src='${mapFallback(m.id)}'` : 'this.remove()'}"></span><b>${esc(t(`road.map.${m.id}`))}</b>${m.soon ? `<em>${esc(t('road.soon'))}</em>` : ''}</li>`).join('')}
        </ul></div>` : '';
      return `<section class="rr-rank${i === at ? ' is-me' : ''}${i > at ? ' is-ahead' : ''}" data-rank="${i}" aria-label="${esc(rk.name)}">
        <ol class="rr-slabs">${steps.map(slab).join('')}</ol>
        <div class="rr-head">
          <img class="rr-emblem" src="${rankArt({ ...rk, rank: i })}" alt="" width="64" height="64">
          <span class="rr-tr is-rank data-num">${fmtNum(from)}</span>
          ${arenaNew ? `<div class="rr-arena"><img src="${diorama(tier, lane)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${backdrop(tier, lane)}';this.classList.add('is-flat')"></div>` : ''}
          <div class="rr-plate"><h3>${esc(rk.name)}</h3><p>${svg('trophy')}<span class="data-num">${fmtNum(from)}</span>${arenaNew ? ` · ${esc(t(`ranked.arena.${tier}.${lane}`))}` : ''}</p>
            ${i === at ? `<em>${esc(t(placing ? 'ranked.startHere' : 'ranked.youHere'))}</em>` : ''}${perks[i] || ''}</div>
          ${unlockRow}
        </div></section>`;
    }).reverse().join('');
    root.innerHTML = `<div class="fh-screen gw-screen rk-screen rr-screen" role="dialog" aria-modal="true" aria-labelledby="rr-title">
      ${sheetHead({ lead: 'back', title: t('ranked.ranks'), id: 'rr-title', action: '' })}
      <div class="rr-scroll" tabindex="0"><div class="rr-road"><div class="rr-bar" aria-hidden="true"><i class="rr-fill"></i></div>${blocks}</div></div>
      <p class="rr-best">${svg('trophy')}${esc(t('road.best', { n: fmtNum(me) }))}</p>
    </div>`;
    fill();
  };
  // the bar: from the road's bottom up to your trophies, between the trophy marks either side of them
  const fill = () => {
    const road = root.querySelector('.rr-road'); const bar = root.querySelector('.rr-fill');
    if (!road || !bar) return;
    const marks = [...road.querySelectorAll('.rr-tr')].map((el) => ({ tr: Number(el.closest('[data-tr]')?.dataset.tr ?? ROAD.find((x) => x[1] === +el.closest('[data-rank]').dataset.rank)[0]), y: el.getBoundingClientRect().top + el.offsetHeight / 2 - road.getBoundingClientRect().top }))
      .sort((a, b) => a.tr - b.tr);
    const h = road.offsetHeight;
    let y = marks[0]?.y ?? h;
    for (let k = 0; k < marks.length; k++) {
      const a = marks[k]; const b = marks[k + 1];
      if (!b || me < b.tr) { y = b ? a.y + (b.y - a.y) * ((me - a.tr) / (b.tr - a.tr)) : a.y; break; }
    }
    bar.style.height = `${Math.max(0, h - y)}px`;
    // open on you: your rank in the middle of the screen
    const sc = root.querySelector('.rr-scroll'); const mine = root.querySelector('.rr-rank.is-me .rr-head');
    if (sc && mine && !sc.dataset.placed) { sc.dataset.placed = '1'; sc.scrollTop = Math.max(0, mine.offsetTop - 60); }
  };
  draw();
  root.addEventListener('click', async (e) => {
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
  if (r.best != null) me = Math.max(me, r.best);
  draw();
}
