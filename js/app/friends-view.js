// friends-view.js: your friends, apart from the chat. Visit each one's base, and choose for each whether they may walk
// round yours and recover in your machines (0070 friend_perms; both on until you switch one off).

import { openLayer, closeLayer } from './nav.js';
import { sheetHead } from './sheet.js';
import { esc } from './ui.js';
import { svg } from '../core/icons.js';
import { t } from '../core/i18n.js';
import { toast } from './effects.js';
import { haptic } from './haptics.js';
import { accepted, refreshSocial } from './social.js';
import { myFriendPerms, setFriendPerms } from './visit-state.js';
import { onlineClass } from './presence.js';

const avatar = (r) => `<span class="lb-avatar" aria-hidden="true">${r?.avatar
  ? `<img src="${esc(r.avatar)}" alt="" loading="lazy">`
  : esc((r?.display_name || 'A').trim().charAt(0).toUpperCase())}</span>`;

/** Open the friends list. */
export async function openFriends() {
  const root = openLayer('friends', { reuse: false });
  let perms = {};
  const permOf = (uid) => ({ walk: true, machines: true, ...(perms[uid] || {}) });
  const draw = () => {
    const list = accepted();
    root.innerHTML = `<div class="fr-screen" role="dialog" aria-modal="true" aria-label="${esc(t('friends.title'))}">
      ${sheetHead({ lead: 'back', title: esc(t('friends.title')), closeAttr: 'data-fr-close' })}
      <p class="fr-note muted">${esc(t('friends.note'))}</p>
      ${list.length ? `<ul class="fr-list">${list.map((f) => {
    const p = permOf(f.user_id);
    return `<li class="fr-row">
          <div class="fr-who"><span class="on-dot-host${onlineClass(f.user_id)}" data-online-uid="${esc(f.user_id)}" title="${esc(t('online.now'))}">${avatar(f)}</span><span class="fr-name"><b>${esc(f.display_name)}</b>${f.username ? `<small class="muted">@${esc(f.username)}</small>` : ''}</span>
            <button type="button" class="fr-visit" data-action="visit-base" data-uid="${esc(f.user_id)}" data-name="${esc(f.display_name)}">${esc(t('visit.btn'))}</button></div>
          <label class="toggle fr-tgl"><span>${esc(t('friends.walk'))}</span><input type="checkbox" data-fr-perm="walk" data-uid="${esc(f.user_id)}" ${p.walk ? 'checked' : ''}></label>
          <label class="toggle fr-tgl"><span>${esc(t('friends.machines'))}</span><input type="checkbox" data-fr-perm="machines" data-uid="${esc(f.user_id)}" ${p.machines ? 'checked' : ''}></label>
        </li>`;
  }).join('')}</ul>` : `<p class="fr-empty muted">${svg('friend')} ${esc(t('friends.none'))}</p>`}
    </div>`;
    root.querySelector('[data-fr-close]').addEventListener('click', () => closeLayer(root));
  };
  draw();
  root.addEventListener('change', async (e) => {
    const box = e.target.closest('[data-fr-perm]');
    if (!box) return;
    const uid = box.dataset.uid;
    const next = { ...permOf(uid), [box.dataset.frPerm]: box.checked };
    haptic('tick');
    try {
      await setFriendPerms(uid, next.walk, next.machines);
      perms[uid] = next;
    } catch {
      box.checked = !box.checked;
      toast(esc(t('friends.failed')), { icon: svg('warn') });
    }
  });
  try { await refreshSocial(); } catch { /* the list we have */ }
  perms = await myFriendPerms();
  if (root.isConnected) draw();
}
