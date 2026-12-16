// friends-view.js: your friends, apart from the chat. A row opens the friend's profile; the bubble writes to them; ⋮
// has the rest (remove, report, block).

import { openLayer, closeLayer } from './nav.js';
import { sheetHead } from './sheet.js';
import { esc } from './ui.js';
import { svg } from '../core/icons.js';
import { t } from '../core/i18n.js';
import { toast } from './effects.js';
import { accepted, refreshSocial, removeFriend, onSocial, friendRow } from './social.js';
import { onlineClass } from './presence.js';
import { playerMenu, wirePlayerMenu } from './safety.js';

const avatar = (r) => `<span class="lb-avatar" aria-hidden="true">${r?.avatar
  ? `<img src="${esc(r.avatar)}" alt="" loading="lazy">`
  : esc((r?.display_name || 'A').trim().charAt(0).toUpperCase())}</span>`;

/** Open the friends list. */
export async function openFriends() {
  let off = () => {};
  const root = openLayer('friends', { reuse: false, onClose: () => off() });
  const draw = () => {
    const list = accepted();
    root.innerHTML = `<div class="fr-screen" role="dialog" aria-modal="true" aria-label="${esc(t('friends.title'))}">
      ${sheetHead({ lead: 'back', title: esc(t('friends.title')), closeAttr: 'data-fr-close' })}
      ${list.length ? `<ul class="fr-list">${list.map((f) => `<li class="fr-row">
          <button type="button" class="fr-who" data-fr-open="${esc(f.user_id)}" aria-label="${esc(t('chat.viewProfileOf', { name: f.display_name }))}"><span class="on-dot-host${onlineClass(f.user_id)}" data-online-uid="${esc(f.user_id)}" title="${esc(t('online.now'))}">${avatar(f)}</span><span class="fr-name"><b>${esc(f.display_name)}</b>${f.username ? `<small class="muted">@${esc(f.username)}</small>` : ''}</span></button>
          <button type="button" class="icon-btn tiny" data-fr-chat="${esc(f.user_id)}" aria-label="${esc(t('chat.messagePh', { name: f.display_name }))}">${svg('chat')}</button>
          ${playerMenu(f.user_id, f.display_name, { extra: [['remove', t('chat.removeFriend')]] })}
        </li>`).join('')}</ul>` : `<p class="fr-empty muted">${svg('friend')} ${esc(t('friends.none'))}</p>`}
    </div>`;
  };
  draw();
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-fr-close]')) { closeLayer(root); return; }
    const who = e.target.closest('[data-fr-open]'); const chat = e.target.closest('[data-fr-chat]');
    if (who) {
      const f = friendRow(who.dataset.frOpen);
      if (f) document.dispatchEvent(new CustomEvent('moske:open-athlete', { detail: { uid: f.user_id, name: f.display_name, avatar: f.avatar, from: who.querySelector('.lb-avatar') } }));
    } else if (chat) { closeLayer(root); document.dispatchEvent(new CustomEvent('moske:open-chat', { detail: chat.dataset.frChat })); }
  });
  wirePlayerMenu(root, {
    onPick: async (v, uid) => {
      const f = friendRow(uid);
      if (v !== 'remove' || !f || !confirm(t('chat.removeConfirm', { name: f.display_name }))) return;
      try { await removeFriend(uid); } catch { toast(esc(t('friends.failed')), { icon: svg('warn') }); }
      if (root.isConnected) draw();
    },
  });
  off = onSocial((why) => { if (root.isConnected && why !== 'message' && why !== 'read') draw(); });
  try { await refreshSocial(); } catch { /* the list we have */ }
  if (root.isConnected) draw();
}
