// club-sheet.js: the sheet every window of the club uses (css/club.css): the shared header, cream cards, one body that
// is drawn again in place. `say(e)` shows a server error in words.

import { openLayer, closeLayer } from './nav.js';
import { sheetHead } from './sheet.js';
import { esc } from './ui.js';
import { svg } from '../core/icons.js';
import { fmtNum } from '../core/i18n.js';
import { toast } from './effects.js';
import { haptic } from './haptics.js';
import { busy } from './motion.js';
import { baseError } from './club-base-state.js';

export const COIN = 'icons/Pixelart/GEAR/coin.png';
export const coins = (n) => `<span class="cb-coins"><img src="${COIN}" width="64" height="64" alt="" draggable="false"><b class="data-num">${fmtNum(n)}</b></span>`;
export const say = (e) => { haptic('refuse'); toast(esc(baseError(e)), { icon: svg('warn') }); };

/**
 * @param {string} name    the layer's name
 * @param {object} o
 * @param {string} o.title   title HTML
 * @param {string} [o.before] HTML before it
 * @param {string} [o.cls]   extra class on the sheet
 * @param {(act: string, btn: HTMLElement) => any} [o.onTap]  a button with data-cb was tapped (kept busy while a promise runs)
 * @param {(form: HTMLFormElement) => any} [o.onSubmit]
 */
export function clubSheet(name, { title, before = '', cls = '', onTap = null, onSubmit = null, onClose = null }) {
  const root = openLayer(name, { onClose });
  root.innerHTML = `<div class="modal-backdrop" data-layer-close></div>
    <div class="modal cl-modal cb-modal ${cls}" role="dialog" aria-modal="true" aria-labelledby="${name}-h">
      ${sheetHead({ title, id: `${name}-h`, before })}
      <div class="modal-body" aria-busy="true"></div></div>`;
  const box = root.querySelector('.modal-body');
  // (the layer may be one opened before under this name: its handlers are replaced, not added to)
  root.onclick = async (e) => {
    const b = e.target.closest('[data-cb]');
    if (!b || b.disabled || !onTap) return;
    const r = onTap(b.dataset.cb, b);
    if (r?.then) { try { await busy(b, () => r); } catch (err) { say(err); } }
  };
  root.onsubmit = async (e) => {
    e.preventDefault(); if (!onSubmit) return;
    try { await busy(e.target.querySelector('[type="submit"]'), () => onSubmit(e.target)); } catch (err) { say(err); }
  };
  return {
    root, box, open: () => root.isConnected, close: () => closeLayer(root),
    draw(html) { if (!root.isConnected) return; const top = box.scrollTop; box.innerHTML = html; box.removeAttribute('aria-busy'); box.scrollTop = top; },
    fail(err) { if (root.isConnected) { box.innerHTML = `<p class="cb-none">${esc(baseError(err))}</p>`; box.removeAttribute('aria-busy'); } },
  };
}
