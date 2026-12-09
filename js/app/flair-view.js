// flair-view.js: the boss board's prizes on profiles (0074). The members of the month's top 3 clubs on the boss
// board win that place's banner and crest frame; you choose which you show, and others see them on your profile.

import { client, currentUser } from './auth.js';
import { isDemo } from './demo.js';
import { esc } from './ui.js';
import { t } from '../core/i18n.js';
import { haptic } from './haptics.js';
import { toast } from './effects.js';

export const PLACES = [1, 2, 3];
export const bannerArt = (n) => `icons/UI/profile/banner-top${n}.webp`;
export const frameArt = (n) => `icons/UI/profile/frame-top${n}.webp`;

let demoPick = { banner: 1, frame: 1 };
/** What someone shows: { banner, frame } (places, or null). */
export async function profileFlair(uid) {
  if (isDemo()) return demoPick;
  const c = await client();
  const { data, error } = await c.rpc('profile_flair', { p_user: uid });
  if (error) throw error;
  return data || {};
}
async function myFlair() {
  if (isDemo()) return { won: PLACES.map((place) => ({ place })), ...demoPick };
  const c = await client();
  const { data, error } = await c.rpc('my_flair');
  if (error) throw error;
  return data;
}
async function setFlair(banner, frame) {
  if (isDemo()) { demoPick = { banner, frame }; return myFlair(); }
  const c = await client();
  const { data, error } = await c.rpc('set_flair', { p_banner: banner, p_frame: frame });
  if (error) throw error;
  return data;
}

/** The profile's head with them: the banner behind the name, the frame round the avatar. '' when they show neither. */
export function flairHead(f, name, avatarHtml) {
  if (!f?.banner && !f?.frame) return '';
  return `<div class="fl-head${f.banner ? '' : ' no-banner'}">
    ${f.banner ? `<img class="fl-banner" src="${bannerArt(f.banner)}" alt="" draggable="false">` : ''}
    <span class="fl-crest${f.frame ? ' has-frame' : ''}"><span class="fl-av">${avatarHtml}</span>${f.frame ? `<img class="fl-frame" src="${frameArt(f.frame)}" alt="" draggable="false">` : ''}</span>
    <b class="fl-name">${esc(name)}</b>
    <span class="sr">${esc(t('flair.aria', { banner: f.banner || '-', frame: f.frame || '-' }))}</span>
  </div>`;
}

/** Your own profile's card: what you show, and the ones you've won to choose from. */
export const flairCard = () => (isDemo() || currentUser() ? '<section class="fl-card" data-fl-card aria-busy="true"></section>' : '');
export function wireFlair(root, name, avatarHtml) {
  const card = root.querySelector('[data-fl-card]');
  if (!card) return;
  let f = null;
  const draw = () => {
    const won = new Set((f.won || []).map((w) => w.place));
    const row = (kind, art) => `<div class="fl-row" role="group" aria-label="${esc(t(`flair.${kind}`))}">
      <h4>${esc(t(`flair.${kind}`))}</h4>
      <button class="fl-pick${f[kind] ? '' : ' is-on'}" data-fl="${kind}:0" aria-pressed="${!f[kind]}"><span>${esc(t('flair.none'))}</span></button>
      ${PLACES.map((n) => `<button class="fl-pick${f[kind] === n ? ' is-on' : ''}${won.has(n) ? '' : ' is-locked'}" data-fl="${kind}:${n}" aria-pressed="${f[kind] === n}" ${won.has(n) ? '' : 'disabled'}>
        <img src="${art(n)}" alt="" loading="lazy" draggable="false"><span>${esc(t('flair.place', { n }))}</span></button>`).join('')}
    </div>`;
    card.removeAttribute('aria-busy');
    card.innerHTML = `<h3 class="fl-h">${esc(t('flair.title'))}</h3>
      ${flairHead(f, name, avatarHtml) || `<p class="fl-note">${esc(t('flair.empty'))}</p>`}
      <p class="fl-note">${esc(t('flair.how'))}</p>
      ${row('banner', bannerArt)}${row('frame', frameArt)}`;
  };
  card.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-fl]');
    if (!b || b.disabled || !f) return;
    const [kind, n] = b.dataset.fl.split(':'); const v = Number(n) || null;
    const next = { banner: f.banner ?? null, frame: f.frame ?? null, [kind]: v };
    haptic('tick');
    try { f = await setFlair(next.banner, next.frame); draw(); } catch { haptic('refuse'); toast(esc(t('flair.failed'))); }
  });
  myFlair().then((x) => { f = x; draw(); }).catch(() => { card.remove(); });
}
