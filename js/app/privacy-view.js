// privacy-view.js: the consent screen before connecting Strava, the support form, and deleting your account
// (Strava API policy 2.1, 2.4, 2.5; docs/STRAVA-AUDIT.md). The privacy policy itself is privacy.html.

import { openLayer, closeLayer } from './nav.js';
import { sheetHead } from './sheet.js';
import { esc } from './ui.js';
import { toast } from './effects.js';
import { svg } from '../core/icons.js';
import { client, currentUser } from './auth.js';
import { t, getLang } from '../core/i18n.js';

export const privacyUrl = () => `privacy.html${getLang() === 'es' ? '#es' : ''}`;

function sheet(name, title, icon, body, foot) {
  const root = openLayer(name, { reuse: false });
  root.innerHTML = `<div class="modal-backdrop" data-pv-close></div>
    <div class="modal pv-modal" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      ${sheetHead({ title: esc(title), icon, closeAttr: 'data-pv-close' })}
      <div class="modal-body">${body}</div>
      <footer class="modal-foot pv-foot">${foot}</footer>
    </div>`;
  root.querySelectorAll('[data-pv-close]').forEach((b) => b.addEventListener('click', () => closeLayer(root)));
  return root;
}

/** What we read, how, and how to take it back; Strava's own page opens only after you agree. */
export function openStravaConsent() {
  const row = (ico, k) => `<li><span class="pv-ico" aria-hidden="true">${svg(ico)}</span><div><b>${esc(t(`privacy.c.${k}`))}</b><p>${esc(t(`privacy.c.${k}D`))}</p></div></li>`;
  const root = sheet('strava-consent', t('privacy.c.title'), 'check',
    `<ul class="pv-list">${row('route', 'what')}${row('sync', 'how')}${row('lock', 'who')}${row('clock', 'keep')}${row('trash', 'stop')}</ul>
     <p class="pv-more"><a href="${privacyUrl()}" target="_blank" rel="noopener">${esc(t('privacy.policy'))}</a></p>
     <label class="pv-agree"><input type="checkbox" data-pv-agree><span>${esc(t('privacy.c.agree'))}</span></label>`,
    `<button class="strava-connect-btn" data-pv-go disabled aria-label="${esc(t('main.connectStrava'))}"><img src="icons/strava/btn_strava_connect_with_orange.svg" width="237" height="48" alt="" draggable="false"></button>`);
  const go = root.querySelector('[data-pv-go]');
  root.querySelector('[data-pv-agree]').addEventListener('change', (e) => { go.disabled = !e.target.checked; });
  go.addEventListener('click', () => {
    go.disabled = true;
    import('./strava-client.js').then((m) => m.connectStrava()).catch((e) => { go.disabled = false; toast(esc(e.message || t('main.stravaConnectFailed'))); });
  });
}

/** Disconnect, after a word about what goes and what stays; then the written confirmation. */
export function openStravaDisconnect(after) {
  const root = sheet('strava-off', t('privacy.d.title'), 'warn', `<p class="pv-text">${esc(t('privacy.d.text'))}</p>`,
    `<button class="btn ghost" data-pv-close>${esc(t('privacy.cancel'))}</button><button class="btn danger" data-pv-go>${esc(t('main.disconnect'))}</button>`);
  const go = root.querySelector('[data-pv-go]');
  go.addEventListener('click', async () => {
    go.disabled = true;
    try {
      const { disconnectStrava } = await import('./strava-client.js');
      await disconnectStrava();
      root.querySelector('.modal-body').innerHTML = `<p class="pv-done" role="status">${svg('check')} <b>${esc(t('privacy.d.done'))}</b></p><p class="pv-text">${esc(t('privacy.d.doneD'))}</p>`;
      root.querySelector('.pv-foot').innerHTML = `<button class="btn primary" data-pv-ok>${esc(t('main.done'))}</button>`;
      root.querySelector('[data-pv-ok]').addEventListener('click', () => { closeLayer(root); after?.(); });
    } catch (e) { go.disabled = false; toast(esc(e.message || t('main.disconnectFailed'))); }
  });
}

export function openSupport() {
  const u = currentUser?.();
  const root = sheet('support', t('privacy.s.title'), 'chat', u
    ? `<form id="pv-form" class="pv-form">
        <label class="field"><span>${esc(t('privacy.s.topic'))}</span><select name="topic">${['help', 'bug', 'privacy', 'other'].map((k) => `<option value="${k}">${esc(t(`privacy.s.t.${k}`))}</option>`).join('')}</select></label>
        <label class="field"><span>${esc(t('privacy.s.body'))}</span><textarea name="body" rows="5" minlength="5" maxlength="2000" required></textarea></label>
        <label class="field"><span>${esc(t('privacy.s.reply'))}</span><input type="email" name="reply" autocomplete="email" maxlength="200" value="${esc(u.email || '')}"></label>
        <p class="pv-note">${esc(t('privacy.s.replyNote'))}</p></form>`
    : `<p class="pv-text">${esc(t('privacy.s.signIn'))}</p>`,
  u ? `<button class="btn primary" type="submit" form="pv-form">${esc(t('privacy.s.send'))}</button>` : `<button class="btn primary" data-pv-close>${esc(t('main.done'))}</button>`);
  root.querySelector('#pv-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target); const btn = root.querySelector('[form="pv-form"]');
    btn.disabled = true;
    try {
      const { error } = await (await client()).rpc('send_support', { p_topic: f.get('topic'), p_body: f.get('body'), p_reply: f.get('reply') });
      if (error) throw error;
      closeLayer(root); toast(esc(t('privacy.s.sent')), { icon: svg('check') });
    } catch (err) { btn.disabled = false; toast(esc(t(/support:many/.test(err?.message) ? 'privacy.s.many' : 'privacy.s.failed'))); }
  });
}

/** Delete the account: type the word, then everything goes. */
export function openDeleteAccount() {
  const word = t('privacy.x.word');
  const root = sheet('delete-account', t('privacy.x.title'), 'trash',
    `<p class="pv-text">${esc(t('privacy.x.text'))}</p><label class="field"><span>${esc(t('privacy.x.type', { word }))}</span><input data-pv-word autocomplete="off" autocapitalize="characters" spellcheck="false"></label>`,
    `<button class="btn ghost" data-pv-close>${esc(t('privacy.cancel'))}</button><button class="btn danger" data-pv-go disabled>${esc(t('privacy.x.go'))}</button>`);
  const go = root.querySelector('[data-pv-go]');
  root.querySelector('[data-pv-word]').addEventListener('input', (e) => { go.disabled = e.target.value.trim().toUpperCase() !== word; });
  go.addEventListener('click', async () => {
    go.disabled = true;
    try {
      const { stravaStatus, disconnectStrava } = await import('./strava-client.js');
      if ((await stravaStatus())?.connected) await disconnectStrava();   // Strava is told too
      const c = await client();
      const { error } = await c.rpc('delete_account');
      if (error) throw error;
      await c.auth.signOut({ scope: 'local' }).catch(() => {});
      try { localStorage.clear(); } catch { /* private mode */ }
      alert(t('privacy.x.done'));
      location.reload();
    } catch { go.disabled = false; toast(esc(t('privacy.x.failed'))); }
  });
}
