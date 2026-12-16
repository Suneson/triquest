// safety.js: report and block, the same two anywhere a player shows up (their profile, a direct message, the friends
// list). General's own message menu is room-view.js's.

import { esc } from './ui.js';
import { svg } from '../core/icons.js';
import { t } from '../core/i18n.js';
import { openLayer, closeLayer } from './nav.js';
import { sheetHead } from './sheet.js';
import { toast } from './effects.js';
import { haptic } from './haptics.js';
import { currentUser } from './auth.js';
import { isDemo, DEMO_ME } from './demo.js';
import { roomState, blockUser, unblockUser } from './room.js';
import { relationTo, removeFriend } from './social.js';
import { reportPlayer } from './lobby-state.js';

export const REASONS = ['messages', 'name', 'photo', 'cheating', 'other'];
export const isBlocked = (uid) => !!roomState().blocked?.has?.(uid);
const isMe = (uid) => uid === currentUser()?.id || (isDemo() && uid === DEMO_ME);
const canAct = (uid) => !!uid && !isMe(uid) && (isDemo() || !!currentUser());

/** The report sheet. `message`: the direct message it's about ({ id, body }). */
export function openReportPlayer({ uid, name, message = null }) {
  const root = openLayer('report', { reuse: false });
  root.innerHTML = `<div class="modal-backdrop" data-layer-close></div>
    <div class="modal pk-modal pk-small sf-report" role="dialog" aria-modal="true" aria-labelledby="sf-title">
      ${sheetHead({ icon: 'warn', title: esc(t('safety.reportName', { name })), id: 'sf-title' })}
      <form class="modal-body" data-sf-form>
        ${message ? `<blockquote class="sf-quote">${esc(message.body)}</blockquote>` : ''}
        <fieldset class="sf-reasons"><legend>${esc(t('safety.why'))}</legend>${REASONS.map((r, i) => `<label class="sf-reason"><input type="radio" name="reason" value="${r}"${i ? '' : ' checked'}><span>${esc(t(`safety.reason.${r}`))}</span></label>`).join('')}</fieldset>
        <label class="field"><span>${esc(t('safety.note'))}</span><textarea name="note" rows="2" maxlength="300"></textarea></label>
        <p class="sf-foot">${esc(t('safety.reportNote'))}</p>
        <button class="b2 sf-send" type="submit">${esc(t('safety.send'))}</button>
      </form>
    </div>`;
  root.querySelector('[data-sf-form]').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget; const b = f.querySelector('.sf-send');
    b.disabled = true; b.setAttribute('aria-busy', 'true');
    try {
      await reportPlayer({ uid, reason: f.reason.value, note: f.note.value.trim(), message: message?.id ?? null });
      closeLayer(root); toast(esc(t('safety.reported')), { icon: svg('check') });
    } catch (err) {
      haptic('refuse'); b.disabled = false; b.removeAttribute('aria-busy');
      toast(esc(t(/report:many/.test(err?.message) ? 'safety.tooMany' : 'safety.failed')), { icon: svg('warn') });
    }
  });
  return root;
}

/** Block (after a yes) or unblock. A friend you block stops being one. Resolves to true when it changed. */
export async function toggleBlock(uid, name, blocked = isBlocked(uid)) {
  if (!blocked && !confirm(t('safety.blockSure', { name }))) return false;
  try {
    if (blocked) await unblockUser(uid);
    else { await blockUser(uid); if (relationTo(uid) !== 'none') await removeFriend(uid).catch(() => {}); }
    toast(esc(t(blocked ? 'safety.unblocked' : 'safety.blocked', { name })), { icon: svg('check') });
    return true;
  } catch { haptic('refuse'); toast(esc(t('safety.failed')), { icon: svg('warn') }); return false; }
}

/** The ⋮ of a player: your own extra lines first ([value, text]), then Report and Block. '' for yourself. */
export function playerMenu(uid, name, { blocked = isBlocked(uid), extra = [], cls = '' } = {}) {
  if (!canAct(uid)) return '';
  return `<label class="icon-btn tiny gl-more ${cls}" title="${esc(t('chat.more'))}">${svg('more')}
    <select data-sf-menu data-uid="${esc(uid)}" data-name="${esc(name)}" data-blocked="${blocked ? 1 : ''}" aria-label="${esc(t('chat.moreFor', { name }))}">
      <option value="" selected disabled hidden>${esc(t('chat.more'))}</option>
      ${[...extra, ['sf-report', t('safety.report')], ['sf-block', t(blocked ? 'safety.unblock' : 'safety.block')]].map(([v, x]) => `<option value="${v}">${esc(x)}</option>`).join('')}
    </select></label>`;
}
/** Answers the menus inside `root`; `onPick(value, uid)` gets your extra lines, `onBlock(uid, blocked)` a change. */
export function wirePlayerMenu(root, { onPick = () => {}, onBlock = () => {} } = {}) {
  if (root._sf) return;   // the same root drawn again
  root._sf = true;
  root.addEventListener('change', async (e) => {
    const s = e.target.closest?.('[data-sf-menu]');
    if (!s) return;
    const v = s.value; const { uid, name } = s.dataset; const was = !!s.dataset.blocked; s.value = '';
    if (v === 'sf-report') openReportPlayer({ uid, name });
    else if (v === 'sf-block') { if (await toggleBlock(uid, name, was)) onBlock(uid, !was); } else onPick(v, uid);
  });
}
