// popup.js: a small window over a page (a card, a stake, the rules), with Close under it. Its look is css/popup.css.

import { esc } from './ui.js';
import { haptic } from './haptics.js';
import { t } from '../core/i18n.js';

/** Opens over `root`. Returns { box, close }; `onClick(e, close)` gets the taps inside. */
export function popUp(root, inner, { from = null, onClick = null, head = '', cls = '', onClose = null, label = '', closeText = '' } = {}) {
  const box = document.createElement('div');
  box.className = `sg-pop${cls ? ` ${cls}` : ''}`;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); if (label) box.setAttribute('aria-label', label);
  box.innerHTML = `${head}<div class="sg-pop-card"><div class="sg-pop-body">${inner}</div></div>
    <button type="button" class="b2 sg-pop-x" data-sg-pop-close>${esc(closeText || t('sheet.close'))}</button>`;
  const close = () => { onClose?.(); box.classList.add('is-out'); setTimeout(() => box.remove(), 160); from?.focus({ preventScroll: true }); };
  box.addEventListener('click', (e) => {
    e.stopPropagation();
    if (e.target === box || e.target.closest('[data-sg-pop-close]')) { haptic('tick'); close(); return; }
    onClick?.(e, close);
  });
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  root.append(box);
  (box.querySelector('.sg-pop-body button:not([disabled])') || box.querySelector('[data-sg-pop-close]')).focus({ preventScroll: true });
  return { box, close };
}
