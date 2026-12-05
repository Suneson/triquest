// profile.js — public profile preview overlay opened from the leaderboard.
import { client } from './auth.js';
import { computeStreaks } from '../core/streaks.js';
import { levelFromTotalXp, formatDuration } from '../core/scoring.js';
import { esc, fmtKm } from './ui.js';
import { svg } from '../core/icons.js';

import { todayISO } from '../core/dates.js';
import { openLayer, closeLayer } from './nav.js';
import { sheetHead } from './sheet.js';
import { t, fmtNum } from '../core/i18n.js';

export async function fetchPublicUserProfile(targetUserId) {
  const { isDemo, demoPublicProfile } = await import('./demo.js');
  if (isDemo()) return demoPublicProfile(targetUserId);
  const c = await client();
  const { data, error } = await c.rpc('public_profile', { p_user: targetUserId });
  if (error) throw error;
  return data; // { display_name, quest_xp, sport_xp }
}


export function openPublicProfile({ uid, name, rank, xp }) {
  const root = openLayer('profile-preview', { reuse: false });
  const level = levelFromTotalXp(Number(xp) || 0).level;
  const close = () => closeLayer(root);
  root.innerHTML = `
    <div class="modal-backdrop" data-pp-close></div>
    <div class="modal pp-modal" role="dialog" aria-modal="true" aria-label="${t('pp.profile')}">
      ${sheetHead({ icon: 'user', title: t('pp.profile'), closeAttr: 'data-pp-close' })}
      <div class="modal-body">
        <div class="pp-header">
          <div class="pp-avatar">${esc((name || 'A').trim().charAt(0).toUpperCase())}</div>
          <div><div class="pp-name">${esc(name || t('pp.athlete'))}</div>
            <div class="pp-tier">${rank ? esc(t('pp.rank', { rank })) : ''}${t('pp.level', { n: level })}</div></div>
        </div>
        <div id="pp-body">${skeleton()}</div>
      </div>
    </div>`;
  root.querySelectorAll('[data-pp-close]').forEach((b) => b.addEventListener('click', close));

  // their game numbers only (level and XP per sport): never their workouts, km, hours or streak, which are
  // their Strava data (docs/STRAVA-AUDIT.md)
  fetchPublicUserProfile(uid).then((p) => {
    const sx = p.sport_xp || {};
    const stats = `<div class="pp-stats">
      ${['swim', 'bike', 'run', 'gym'].map((k) => `<div class="total"><small>${esc(t(`pp.sportLv.${k}`))}</small><b>${levelFromTotalXp(Number(sx[k]) || 0).level}</b></div>`).join('')}
    </div>`;
    const body = document.getElementById('pp-body');
    if (body) body.innerHTML = stats;
  }).catch(() => {
    const body = document.getElementById('pp-body');
    if (body) body.innerHTML = `<p class="muted">${t('pp.failed')}</p>`;
  });
}

function skeleton() {
  const total = (i) => `<div class="total is-sk" style="--sk-i:${i}"><small><i class="sk-line" style="width:70%"></i></small><b><i class="sk-line" style="width:3ch"></i></b></div>`;
  return `<span class="sr">${t('pp.loading')}</span>
    <div class="pp-stats" aria-hidden="true">${[0, 1, 2, 3].map(total).join('')}</div>
    <h4 class="pp-h4">${t('pp.achievements')}</h4>
    <div class="badge-wall" aria-hidden="true">${[0, 1, 2, 3, 4, 5].map((i) => `<div class="badge sk-tile" style="--sk-i:${i + 4}"></div>`).join('')}</div>`;
}
