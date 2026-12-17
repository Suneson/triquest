// voice-view.js: the club room's voice list (who's in the call, mute anyone for yourself, leave) and the help when the
// phone said no to the microphone (the steps differ: iPhone app, iPhone browser, Android app, any other browser).

import { esc } from './ui.js';
import { svg } from '../core/icons.js';
import { t } from '../core/i18n.js';
import { haptic } from './haptics.js';
import { clubSheet } from './club-sheet.js';
import { clubState } from './clubs-state.js';
import { voiceState, onVoice, hush, leaveVoice, setMuted, retryMic, micHelpKind } from './voice.js';

export const MIC_SVG = '<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11h-2z"/></svg>';
const MIC_OFF_SVG = '<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11h-2z"/><path d="M4 4l16 16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
/** Three bars that move while someone speaks (the name tags and the voice list). */
export const WAVE = '<i class="vc-wave" aria-hidden="true"><b></b><b></b><b></b></i>';

/** The mic button: grey before you join, green with your mic open, red muted or refused. */
export function micButton() {
  const v = voiceState(); const n = v.people.length;
  const state = v.denied ? 'is-denied' : !v.on ? '' : v.muted ? 'is-muted' : 'is-live';
  const label = v.denied ? t('voice.help.title') : !v.on ? t('voice.join') : v.muted ? t('voice.unmute') : t('voice.mute');
  return `<span class="cb-mic-wrap"><button type="button" class="cb-say cb-mic ${state}${v.joining ? ' is-joining' : ''}${v.on && !v.muted && v.talking.has('me') ? ' is-talking' : ''}"
      data-club-go="voice" aria-pressed="${v.on && !v.muted}" aria-label="${esc(label)}">${v.denied || v.muted ? MIC_OFF_SVG : MIC_SVG}</button>
    ${v.on ? `<button type="button" class="cb-mic-n" data-club-go="voice-list" aria-label="${esc(t('voice.list', { n: n + 1 }))}">${n + 1}</button>` : ''}</span>`;
}

/** What a tap on the mic does now. */
export function micTap(join) {
  const v = voiceState();
  if (v.denied) return openMicHelp(join);
  if (!v.on) return join().then((ok) => { if (!ok && voiceState().denied) openMicHelp(join); });
  haptic('tick'); setMuted(!v.muted);
  return null;
}

const nameOf = (id) => (clubState().board?.members || []).find((m) => m.user_id === id)?.display_name || t('pg.athlete');

/** Who's in the call: speaking now, muted for you; leave from here. */
export function openVoiceList() {
  const s = clubSheet('voice-list', { title: esc(t('voice.title')), onTap: (act, b) => {
    if (act === 'hush') { haptic('tick'); hush(b.dataset.id, b.getAttribute('aria-pressed') !== 'true'); }
    if (act === 'mute-me') { haptic('tick'); setMuted(!voiceState().muted); }
    if (act === 'leave') { haptic('tick'); leaveVoice(); s.close(); }
    return null;
  }, onClose: () => off() });
  const draw = () => {
    const v = voiceState();
    const row = (id, name, me) => {
      const talk = v.talking.has(me ? 'me' : id); const hushed = !me && v.hushed.has(id);
      return `<li class="${talk ? 'is-talking' : ''}"><span class="vc-av" aria-hidden="true">${esc(name.charAt(0).toUpperCase())}</span>
        <span class="vc-nm"><b>${esc(me ? t('voice.you') : name)}</b>${talk ? WAVE : ''}</span>
        ${me ? `<button type="button" class="b2 ${v.muted ? 'is-danger' : 'is-confirm'} vc-btn" data-cb="mute-me" aria-pressed="${v.muted}">${v.muted ? MIC_OFF_SVG : MIC_SVG}<span>${esc(t(v.muted ? 'voice.unmute' : 'voice.mute'))}</span></button>`
          : `<button type="button" class="b2 is-cream vc-btn${hushed ? ' is-hushed' : ''}" data-cb="hush" data-id="${esc(id)}" aria-pressed="${hushed}" aria-label="${esc(t(hushed ? 'voice.hear' : 'voice.hush', { name }))}">${svg('sound')}<span>${esc(t(hushed ? 'voice.hushed' : 'voice.hushBtn'))}</span></button>`}</li>`;
    };
    s.draw(`<p class="vc-how">${esc(t('voice.how'))}</p><ul class="vc-list">${row('me', t('voice.you'), true)}${v.people.map((id) => row(id, nameOf(id), false)).join('')}</ul>
      <button type="button" class="b2 is-danger cb-wide" data-cb="leave">${esc(t('voice.leave'))}</button>`);
  };
  const off = onVoice(() => { if (!s.open()) { off(); return; } if (!voiceState().on) { s.close(); return; } draw(); });
  draw();
}

/** The phone said no to the microphone: how to allow it here, then try again. */
export function openMicHelp(join) {
  const kind = micHelpKind();
  const steps = t(`voice.help.${kind}`).split('|');
  const s = clubSheet('mic-help', { title: esc(t('voice.help.title')), onTap: (act) => {
    if (act === 'settings') { try { window.location.href = 'app-settings:'; } catch { /* not on this phone */ } return null; }
    if (act === 'again') return retryMic().then((ok) => { if (ok) { haptic('success'); s.close(); } else draw(true); });
    return null;
  } });
  const draw = (still) => s.draw(`<div class="vc-help"><span class="vc-help-ic is-off">${MIC_OFF_SVG}</span>
      <p>${esc(t('voice.help.why'))}</p><ol>${steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
      ${still ? `<p class="cb-note">${svg('warn')} ${esc(t('voice.help.still'))}</p>` : ''}
      ${kind === 'iosApp' ? `<button type="button" class="b2 is-cream cb-wide" data-cb="settings">${esc(t('voice.help.open'))}</button>` : ''}
      <button type="button" class="b2 is-confirm cb-wide" data-cb="again">${MIC_SVG} ${esc(t('voice.help.again'))}</button></div>`);
  draw(false);
  return join;
}
