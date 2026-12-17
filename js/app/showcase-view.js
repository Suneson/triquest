// showcase-view.js: choose the trophies on your showcase (showcase.js). Opened by tapping it on the base.

import { openLayer } from './nav.js';
import { esc } from './ui.js';
import { t } from '../core/i18n.js';
import { BOSSES } from '../core/bosses.js';
import { slotsOf, trophyArt, toggleTrophy, BOSS_TROPHIES } from '../core/showcase.js';
import { fromTrophy } from '../core/boss-prizes.js';
import { trophiesWon, showcaseShown, setShowcase } from './showcase-state.js';
import { visiting } from './visit-state.js';
import { haptic } from './haptics.js';
import { toast } from './effects.js';

const nameOf = (id) => { const p = fromTrophy(id); const n = BOSSES.find((b) => b.id === p.boss)?.name || p.boss; return p.kind === 'statue' ? n : t(`bd.prize.${p.kind}`, { name: n }); };

/** `level`: the showcase's level now. */
export function openShowcase(level) {
  const root = openLayer('showcase', { className: 'mk-layer', reuse: false });
  const n = slotsOf(level);
  const draw = () => {
    const shown = showcaseShown(level); const won = trophiesWon(); const guest = !!visiting();
    const slot = (id) => (id
      ? `<button class="td-slot is-full" ${guest ? 'disabled' : `data-sc="${esc(id)}"`} aria-label="${esc(t('cp.showcase.remove', { name: nameOf(id) }))}"><img src="${trophyArt(id)}" alt="" draggable="false"></button>`
      : '<span class="td-slot" aria-hidden="true"></span>');
    const pick = (id) => {
      const have = won.includes(id); const on = shown.includes(id);
      return `<button class="td-pick${on ? ' is-on' : ''}${have ? '' : ' is-locked'}" ${have && !guest ? `data-sc="${esc(id)}"` : 'disabled'} aria-pressed="${on}">
        <img src="${trophyArt(id)}" alt="" loading="lazy" draggable="false"><span>${esc(nameOf(id))}</span>${have ? '' : `<small>${esc(t('cp.showcase.locked'))}</small>`}</button>`;
    };
    root.innerHTML = `<div class="modal-backdrop" data-layer-close></div>
      <div class="mk-info td" role="dialog" aria-modal="true" aria-labelledby="sc-h">
        <header class="mk-info-head">
          <h2 id="sc-h">${esc(t('cp.showcase.title'))}</h2>
          <button class="mk-x" data-layer-close aria-label="${esc(t('city.market.close'))}">×</button>
        </header>
        <div class="mk-info-body">
          <p class="mk-note">${esc(t(guest ? 'cp.showcase.theirs' : 'cp.showcase.about', { n }))}</p>
          <div class="td-shelf">${Array.from({ length: n }, (_, i) => slot(shown[i])).join('')}</div>
          ${n < 3 && !guest ? `<p class="mk-note">${esc(t('cp.showcase.more'))}</p>` : ''}
          ${guest ? '' : `<h3 class="td-h">${esc(t('cp.showcase.yours'))} <small class="data-num">${won.filter((x) => BOSS_TROPHIES.includes(x)).length}/${BOSS_TROPHIES.length}</small></h3>
          <div class="td-grid">${[...won.filter((x) => !BOSS_TROPHIES.includes(x)), ...BOSS_TROPHIES].map(pick).join('')}</div>`}
        </div>
      </div>`;
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sc]');
    if (!b) return;
    const r = toggleTrophy(showcaseShown(level), b.dataset.sc, level);
    if (r.full) { haptic('refuse'); toast(esc(t('cp.showcase.full', { n }))); return; }
    setShowcase(r.list); haptic('tick'); draw();
  });
  const again = () => { if (root.isConnected) draw(); else document.removeEventListener('builds-changed', again); };
  document.addEventListener('builds-changed', again);
  draw();
  return root;
}
