// scenery-view.js: "Change scenery" on the statue: a big picture of each scenery, a tap puts it up. It changes the
// town round the gym and what lies round the club room; saved in the settings.

import { esc } from './ui.js';
import { t } from '../core/i18n.js';
import { SCENERIES, scenery, setScenery } from '../core/scenery.js';
import * as store from './store.js';
import { openLayer, closeLayer } from './nav.js';
import { haptic } from './haptics.js';

export function openScenery() {
  const root = openLayer('scenery', { className: 'mk-layer scn-layer', reuse: false });
  root.innerHTML = `<div class="modal-backdrop" data-layer-close></div>
    <div class="mk-info scn" role="dialog" aria-modal="true" aria-labelledby="sc-h">
      <header class="mk-info-head"><h2 id="sc-h">${esc(t('scenery.title'))}</h2>
        <button class="mk-x" data-layer-close aria-label="${esc(t('city.market.close'))}">×</button></header>
      <div class="scn-list">${SCENERIES.map((id) => `<button class="scn-card" data-sc="${id}" aria-pressed="${id === scenery()}">
        <img src="icons/Scenery/${id}.webp" alt="" width="720" height="440" draggable="false"><b>${esc(t(`scenery.${id}`))}</b><i aria-hidden="true">✓</i></button>`).join('')}</div>
    </div>`;
  root.addEventListener('click', async (e) => {
    const id = e.target.closest('[data-sc]')?.dataset.sc; if (!id) return;
    if (id === scenery()) { closeLayer('scenery'); return; }
    haptic('place');
    const go = () => { closeLayer('scenery'); setScenery(id); store.setSetting('scenery', id); };
    try {   // behind the curtains, so the new town isn't seen coming in piece by piece
      const { cover, uncover } = await import('./transition.js');
      await cover('curtain');
      go();
      setTimeout(uncover, 700);
    } catch { go(); }
  });
}
