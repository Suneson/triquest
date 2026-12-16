// welcome.js: the first run, in four screens: your training fights for you, what you train, how it gets in, and your
// first battle or club. Shown once (localStorage 'moske-onboarded'). Leaving for Strava's own page and coming back goes
// on at the last screen. After it the coach doesn't explain the same things again (guide-view.js markSeen).

import { openLayer, closeLayer } from './nav.js';
import { esc } from './ui.js';
import { svg } from '../core/icons.js';
import { t } from '../core/i18n.js';
import { DUR, EASE_OUT } from '../core/spring.js';
import * as store from './store.js';
import { prefersReducedMotion } from './effects.js';
import { haptic } from './haptics.js';
import { currentUser, openAuthModal } from './auth.js';
import { STRAVA_ENABLED, SYNC_ENABLED } from './config.js';
import { openStravaConsent } from './privacy-view.js';
import { markSeen } from './guide-view.js';
import { goBattle } from './after-view.js';
import { healthOffered, healthOn, healthName, connectHealth } from './health.js';
import { toast } from './effects.js';

const DONE = 'moske-onboarded'; const AT = 'moske-welcome-at';
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const keep = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private mode */ } };

/** The sports, as settings.disciplines names them. */
const SPORTS = [['run', 'run'], ['bike', 'bike'], ['pool', 'swim'], ['gym', 'gym']];
const LAST = 3;

/** The first run, once. `force`: again (for testing). */
export function maybeWelcome({ force = false } = {}) {
  if (!force && read(DONE)) return;
  let i = Math.min(LAST, Math.max(0, Number(read(AT)) || 0));
  let watch = 0;
  const picked = new Set(store.getSettings()?.disciplines || []);
  const root = openLayer('welcome', { swipeBack: false, instant: true, reuse: false, onClose: () => { clearInterval(watch); keep(DONE, '1'); keep(AT, null); markSeen('journal'); } });

  const screens = [
    () => `<img class="wl-hero" src="icons/trainer/coaches.webp" width="760" height="633" alt="" draggable="false">
      <h1>${esc(t('welcome.fightT'))}</h1><p>${esc(t('welcome.fight'))}</p>`,
    () => `<h1>${esc(t('welcome.sportT'))}</h1><p>${esc(t('welcome.sport'))}</p>
      <div class="wl-sports">${SPORTS.map(([id, pic]) => `<button type="button" class="wl-sport" data-wl-sport="${id}" aria-pressed="${picked.has(id)}"><img src="icons/UI/sports/sport-${pic}.webp" width="128" height="128" alt="" draggable="false"><b>${esc(t(`welcome.s.${id}`))}</b><i aria-hidden="true">${svg('check')}</i></button>`).join('')}</div>`,
    () => {
      const strava = STRAVA_ENABLED ? (currentUser()
        ? `<button type="button" class="strava-connect-btn" data-wl="strava" aria-label="${esc(t('main.connectStrava'))}"><img src="icons/strava/btn_strava_connect_with_orange.svg" width="237" height="48" alt="" draggable="false"></button>`
        : `<button type="button" class="b2" data-wl="account">${esc(t('welcome.account'))}</button><small>${esc(t('welcome.accountWhy'))}</small>`) : '';
      const app = healthName();
      const health = healthOffered() ? `<div class="wl-card"><h2>${svg('sync')}${esc(app)}</h2><p>${esc(t('health.why'))}</p>${currentUser()
        ? `<button type="button" class="b2 is-confirm" data-wl="health"${healthOn() ? ' disabled' : ''}>${esc(healthOn() ? t('health.on') : t('health.connect', { app }))}</button>`
        : `<button type="button" class="b2" data-wl="account">${esc(t('welcome.account'))}</button>`}</div>` : '';
      return `<h1>${esc(t('welcome.logT'))}</h1>${health}
      <div class="wl-card"><h2>${svg('sync')}${esc(t('welcome.stravaT'))}</h2><p>${esc(t('welcome.strava'))}</p>${strava}</div>
      <div class="wl-card"><h2>${svg('edit')}${esc(t('welcome.handT'))}</h2><p>${esc(t('welcome.hand'))}</p></div>`;
    },
    () => `<h1>${esc(t('welcome.goT'))}</h1>
      <button type="button" class="wl-pick" data-wl="battle"><img src="icons/UI/battle/tab-1v1.webp" width="160" height="160" alt="" draggable="false"><span><b>${esc(t('welcome.duelT'))}</b><small>${esc(t('welcome.duel'))}</small></span>${svg('chevron')}</button>
      <button type="button" class="wl-pick" data-wl="club"><img src="icons/UI/nav/nav-club.webp" width="160" height="160" alt="" draggable="false"><span><b>${esc(t('welcome.clubT'))}</b><small>${esc(t('welcome.club'))}</small></span>${svg('chevron')}</button>`,
  ];

  const draw = (dir = 0) => {
    keep(AT, String(i));
    root.innerHTML = `<div class="wl" role="dialog" aria-modal="true" aria-label="${esc(t('welcome.aria'))}" tabindex="-1">
      <div class="wl-top">${i ? `<button type="button" class="wl-back" data-wl="back" aria-label="${esc(t('welcome.back'))}">${svg('chevron')}</button>` : '<span></span>'}
        <span class="wl-dots" role="img" aria-label="${esc(t('welcome.step', { n: i + 1, of: LAST + 1 }))}">${screens.map((_, k) => `<i${k === i ? ' class="is-on"' : ''}></i>`).join('')}</span>
        ${i < LAST ? `<button type="button" class="wl-skip" data-wl="skip">${esc(t('welcome.skip'))}</button>` : '<span></span>'}</div>
      <div class="wl-body" data-step="${i}">${screens[i]()}</div>
      <div class="wl-foot">${i < LAST ? `<button type="button" class="b2 ${i === 2 ? 'is-cream' : 'is-confirm'}" data-wl="next">${esc(t(i === 0 ? 'welcome.start' : i === 2 ? 'welcome.later' : 'welcome.next'))}</button>` : `<button type="button" class="b2 is-cream" data-wl="skip">${esc(t('welcome.journal'))}</button>`}</div></div>`;
    const box = root.querySelector('.wl'); box.focus({ preventScroll: true });
    const calm = prefersReducedMotion() || document.body.classList.contains('rm');
    [...root.querySelector('.wl-body').children].forEach((el, k) => el.animate(calm ? [{ opacity: 0 }, { opacity: 1 }]
      : [{ opacity: 0, translate: dir ? `${dir * 24}px 0` : '0 16px' }, { opacity: 1, translate: '0 0' }],
    { duration: calm ? DUR.toggle : DUR.enter, easing: EASE_OUT, delay: calm ? 0 : Math.min(k * DUR.stagger, DUR.staggerMax), fill: 'backwards' }));
    // signed in from here: the Strava button takes the account button's place
    clearInterval(watch);
    if (i === 2 && SYNC_ENABLED) { const was = !!currentUser(); watch = setInterval(() => { if (!!currentUser() !== was) draw(); }, 700); }
  };
  const leave = (then) => { closeLayer(root); then?.(); };
  const saveSports = () => { if (picked.size) store.setSetting('disciplines', SPORTS.map(([id]) => id).filter((id) => picked.has(id))); };

  root.addEventListener('click', (e) => {
    const sport = e.target.closest('[data-wl-sport]');
    if (sport) {
      const id = sport.dataset.wlSport; const on = !picked.has(id);
      if (on) picked.add(id); else picked.delete(id);
      sport.setAttribute('aria-pressed', String(on)); haptic('tick');
      return;
    }
    const act = e.target.closest('[data-wl]')?.dataset.wl; if (!act) return;
    haptic('tick');
    if (act === 'next') { if (i === 1) saveSports(); i += 1; draw(1); }
    else if (act === 'back') { i -= 1; draw(-1); }
    else if (act === 'skip') { if (i === 1) saveSports(); leave(); }
    else if (act === 'account') openAuthModal();
    else if (act === 'health') connectHealth().then(() => draw()).catch((err) => toast(esc(t(err?.code === 'unavailable' ? 'health.missing' : 'health.failed', { app: healthName() }))));
    else if (act === 'strava') { keep(AT, String(LAST)); openStravaConsent(); }   // back from Strava: the last screen
    else if (act === 'battle') leave(() => { markSeen('ranked'); goBattle('duel'); });
    else if (act === 'club') leave(() => { markSeen('clubs'); document.querySelector('.tabs .tab[data-tab="club"]')?.click(); });
  });
  draw();
}
