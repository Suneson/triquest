// battle-pass-view.js: the battle pass screen (js/core/battle-pass.js). A fixed header with the month's banner
// (its two skins) in the window, the timer and your progress; a track that climbs bottom-up, a blue free plate on
// the left of each level and a gold pass plate on the right; a fixed bottom bar. Art: tools/cut-battle-pass.py.
// Claiming and buying wait on the server, so for now the green button only previews the track with the pass.
// Open with openBattlePass() or ?bp=1.

import { t, fmtNum } from '../core/i18n.js';
import { esc } from './ui.js';
import { haptic } from './haptics.js';
import { openLayer, closeLayer } from './nav.js';
import * as store from './store.js';
import { xpLedger } from '../core/xp-rules.js';
import { trackFor, rewardArt, passLevel, passMonthAt } from '../core/battle-pass.js';
import { passMonth as skinsOf } from '../core/skins.js';

const ART = 'icons/battle-pass/';

/** Workout XP earned in the calendar month that `ms` is in. */
function monthXp(ms) {
  const d = new Date(ms);
  const pre = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  return xpLedger(store.getWorkouts() || []).filter((e) => String(e.w.date || '').startsWith(pre)).reduce((s, e) => s + e.xp, 0);
}

const left = (ms) => {
  const d = Math.floor(ms / 864e5); const h = Math.floor((ms % 864e5) / 36e5);
  return d > 0 ? `${d}d ${h}h` : `${h}h ${Math.floor((ms % 36e5) / 6e4)}m`;
};

function reward(r, { locked, got }) {
  const art = rewardArt(r);
  const name = t(`bp.reward.${r.kind}`);
  const label = r.n > 1 || ['coins', 'carbs', 'medals'].includes(r.kind) ? `${fmtNum(r.n)}` : '';
  return `<span class="bp-reward${locked ? ' is-locked' : ''}${got ? ' is-got' : ''}" title="${esc(name)}">
    ${art ? `<img src="${art}" alt="" loading="lazy" decoding="async" onerror="this.replaceWith(Object.assign(document.createElement('i'),{className:'bp-stand-in',textContent:'${esc(r.kind.slice(0, 2).toUpperCase())}'}))">`
      : `<i class="bp-stand-in">${esc(r.kind.slice(0, 2).toUpperCase())}</i>`}
    ${label ? `<b class="bp-n">${label}</b>` : ''}
    ${locked ? '<i class="bp-lock" aria-hidden="true"></i>' : ''}
    <span class="sr-only">${esc(name)}${label ? ` ${label}` : ''}</span>
  </span>`;
}

export function openBattlePass({ now = Date.now() } = {}) {
  const root = openLayer('battle-pass', { className: 'bp-layer', instant: true, reuse: false });
  const pm = passMonthAt(now);
  const { m } = skinsOf(pm.month);
  const key = m?.key || 'gingerbread';
  const track = trackFor(key);
  const xp = monthXp(now);
  const at = passLevel(xp);
  const state = { pass: false };

  const mm = String(pm.month > 12 ? pm.month - 12 : pm.month).padStart(2, '0');
  const bannerSrc = `${ART}month-${mm}-${key}.webp`;
  const bannerAlt = t('bp.bannerAlt', { name: t(`skin.${key}`) });
  // the month's tall backdrop (battle-pass-seasons.csv), scrolled as you climb; the tiled blue until it's painted
  const season = `${ART}seasons/season-${String(pm.month).padStart(2, '0')}-${key}.webp`;
  const probe = new Image();
  probe.onload = () => { root.style.setProperty('--bp-season', `url('${new URL(season, location.href).href}')`); root.classList.add('has-season'); };
  probe.src = season;

  const draw = () => {
    const rows = track.map((row) => {
      const reached = row.level <= at.level;
      return `<li class="bp-row${reached ? ' is-reached' : ''}${row.level === at.level + 1 ? ' is-next' : ''}">
        <div class="bp-plate is-free">${reward(row.free, { locked: false, got: reached })}</div>
        <div class="bp-node"><b>${row.level}</b></div>
        <div class="bp-plate is-pass">${reward(row.pass, { locked: !state.pass, got: reached && state.pass })}</div>
      </li>`;
    }).join('');
    const pct = Math.round((at.into / at.need) * 100);
    root.innerHTML = `<div class="bp-screen" style="--bp-art:url('../${ART}')">
      <header class="bp-top">
        <button type="button" class="bp-banner-btn" data-bp-banner aria-label="${esc(t('bp.bannerOpen', { name: t(`skin.${key}`) }))}">
          <img class="bp-banner" src="${esc(bannerSrc)}" alt="${esc(bannerAlt)}" onerror="this.style.visibility='hidden'"></button>
        <img class="bp-frame" src="${ART}top.webp" alt="">
        <span class="bp-timer">${esc(left(pm.ends - now))}</span>
        <span class="bp-bar"><i style="width:${pct}%"></i><em>${fmtNum(at.into)} / ${fmtNum(at.need)}</em></span>
        <b class="bp-level" aria-label="${esc(t('bp.level', { n: at.level }))}">${at.level}</b>
      </header>
      <div class="bp-heads"><span>${esc(t('bp.free'))}</span><span>${esc(t('bp.pass'))}</span></div>
      <ol class="bp-track" aria-label="${esc(t('bp.title'))}">${rows}</ol>
      <footer class="bp-bottom">
        <img src="${ART}bottom.webp" alt="">
        <button type="button" class="bp-buy" data-bp-buy>${esc(t(state.pass ? 'bp.previewOff' : 'bp.preview'))}</button>
        <button type="button" class="bp-ok" data-bp-ok>${esc(t('bp.ok'))}</button>
      </footer>
    </div>`;
    // start at your level: the track climbs, so scroll up to where you are
    const track_ = root.querySelector('.bp-track');
    const mine = root.querySelector('.bp-row.is-next') || root.querySelector('.bp-row.is-reached');
    // the backdrop climbs with you: 0 at level 1 (the bottom), 1 at the top
    let bottomAt = 0;
    const climb = () => {
      const max = track_.scrollHeight - track_.clientHeight;
      root.style.setProperty('--bp-climb', max > 0 ? String(Math.min(1, Math.abs(track_.scrollTop - bottomAt) / max)) : '0');
    };
    requestAnimationFrame(() => {
      track_.scrollTop = track_.scrollHeight; bottomAt = track_.scrollTop;   // the bottom, whichever way this browser counts
      if (mine) track_.scrollTop = mine.offsetTop - track_.clientHeight / 2;
      climb();
    });
    track_.addEventListener('scroll', climb, { passive: true });
  };
  // the month's two skins, big, in a frame: tap the banner
  const openBanner = () => {
    haptic('select');
    const box = document.createElement('div');
    box.className = 'bp-view';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', bannerAlt);
    box.innerHTML = `<figure class="bp-view-frame"><img src="${esc(bannerSrc)}" alt="${esc(bannerAlt)}">
      <figcaption>${esc(t('bp.viewTitle', { name: t(`skin.${key}`) }))}<small>${esc(t('bp.viewNote'))}</small></figcaption></figure>
      <button type="button" class="bp-view-x" data-bp-view-close aria-label="${esc(t('sheet.close'))}">${esc(t('sheet.close'))}</button>`;
    const close = () => { box.classList.add('is-out'); setTimeout(() => box.remove(), 160); root.querySelector('[data-bp-banner]')?.focus(); };
    box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('[data-bp-view-close]')) { haptic('tick'); close(); } });
    box.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    root.appendChild(box);
    box.querySelector('[data-bp-view-close]').focus();
  };
  root.onclick = (e) => {
    if (e.target.closest('[data-bp-banner]')) { openBanner(); return; }
    if (e.target.closest('[data-bp-ok]')) { haptic('tick'); closeLayer(); return; }
    if (e.target.closest('[data-bp-buy]')) { haptic('select'); state.pass = !state.pass; draw(); }
  };
  draw();
  return root;
}
