// game-settings.js: the game's own settings (the cog on the base, and a row in Settings): music, sound effects, the
// rest timer's beeps, vibration, motion, language, the coach's tips. A new switch is one more line in ROWS.
import * as store from './store.js';
import { esc } from './ui.js';
import { svg } from '../core/icons.js';
import { t } from '../core/i18n.js';
import { openLayer, closeLayer } from './nav.js';
import { sheetHead } from './sheet.js';
import { haptic, hapticsOn, setHaptics, hapticsSupported } from './haptics.js';
import { playAccept, playRestDone } from './effects.js';
import { musicOn, restOn } from './sound-levels.js';
import { refreshMusic } from './village-music.js';
import { langToggle } from './lang-toggle.js';
import { socialEnabled, socialState } from './social.js';
import { editUsername } from './chat.js';
import { showingOnline, setShowOnline } from './presence.js';

const S = () => store.getSettings();
// id, icon, whether it's on, how it's set, its volume's setting, what to play as a sample
const ROWS = {
  sound: [
    { id: 'music', icon: 'music', on: musicOn, set: (v) => store.setSetting('music', v), vol: 'musicVol' },
    { id: 'sfx', icon: 'sound', on: () => !!S().sound, set: setSfx, vol: 'sfxVol', sample: playAccept },
    { id: 'rest', icon: 'clock', on: restOn, set: (v) => store.setSetting('restSound', v), sample: playRestDone },
  ],
  feel: [
    { id: 'haptics', icon: 'vibrate', on: hapticsOn, set: setHaptics, sample: () => haptic('place'), hide: () => !hapticsSupported() },
    { id: 'motion', icon: 'motion', on: () => !!S().reduceMotion, set: (v) => store.setSetting('reduceMotion', v) },
    { id: 'online', icon: 'friend', on: showingOnline, set: setShowOnline, hide: () => !socialEnabled() },
  ],
};

// the music and the rest timer follow this switch until they've been set themselves: turning it is for effects only
function setSfx(v) {
  const keep = { music: musicOn(), restSound: restOn() };
  Object.assign(S(), keep);
  store.setSetting('sound', v);
}

const rowHtml = (r) => {
  if (r.hide?.()) return '';
  const on = r.on(); const name = esc(t(`gameSet.${r.id}`));
  return `<div class="gset-row">
    <label class="toggle"><span>${svg(r.icon)} <span class="gset-name"><b>${name}</b><small>${esc(t(`gameSet.${r.id}Note`))}</small></span></span><input type="checkbox" data-gset="${r.id}" ${on ? 'checked' : ''}></label>
    ${r.vol ? `<input type="range" min="5" max="100" step="5" value="${S()[r.vol] ?? 100}" data-gset-vol="${r.id}" aria-label="${esc(t('gameSet.volume', { name: t(`gameSet.${r.id}`) }))}" ${on ? '' : 'disabled'}>` : ''}
  </div>`;
};

export function openGameSettings() {
  const root = openLayer('game-settings');
  root.innerHTML = `
    <div class="modal-backdrop" data-gset-close></div>
    <div class="modal gset" role="dialog" aria-modal="true" aria-label="${esc(t('gameSet.title'))}">
      ${sheetHead({ icon: 'gear', title: esc(t('gameSet.title')), closeAttr: 'data-gset-close' })}
      <div class="modal-body">
        <h3>${esc(t('gameSet.soundH'))}</h3>${ROWS.sound.map(rowHtml).join('')}
        <h3>${esc(t('gameSet.feelH'))}</h3>${ROWS.feel.map(rowHtml).join('')}
        <h3>${esc(t('gameSet.moreH'))}</h3>
        ${langToggle()}
        ${socialEnabled() ? `<button type="button" class="row-btn" data-gset-name>${svg('friend')} <span>${esc(t('gameSet.username'))}</span><span class="spacer"></span><b>${socialState().me?.username ? `@${esc(socialState().me.username)}` : esc(t('chat.setUsername'))}</b></button>` : ''}
        <button class="btn ghost block" data-action="guide-replay">${svg('coach')} ${esc(t('guide.settings.replay'))}</button>
      </div>
      <footer class="modal-foot"><span class="spacer"></span><button class="btn primary" data-gset-close>${esc(t('main.done'))}</button></footer>
    </div>`;
  root.querySelectorAll('[data-gset-close]').forEach((b) => b.addEventListener('click', () => closeLayer(root)));
  root.querySelector('[data-gset-name]')?.addEventListener('click', (e) => { const b = e.currentTarget.querySelector('b'); editUsername(() => { b.textContent = `@${socialState().me?.username || ''}`; }); });
  const rows = [...ROWS.sound, ...ROWS.feel];
  const find = (id) => rows.find((r) => r.id === id);
  root.querySelectorAll('[data-gset]').forEach((el) => el.addEventListener('change', () => {
    const r = find(el.dataset.gset);
    r.set(el.checked); refreshMusic();
    if (el.checked) r.sample?.();
    const vol = root.querySelector(`[data-gset-vol="${r.id}"]`); if (vol) vol.disabled = !el.checked;
  }));
  root.querySelectorAll('[data-gset-vol]').forEach((el) => {
    const r = find(el.dataset.gsetVol);
    el.addEventListener('input', () => { S()[r.vol] = Number(el.value); refreshMusic(); });   // heard while sliding
    el.addEventListener('change', () => { store.setSetting(r.vol, Number(el.value)); r.sample?.(); });
  });
}
