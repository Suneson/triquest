// leaderboard.js — global Supabase leaderboard with seasonal (3-month, resets)
// and all-time (cumulative) tracks. Reads the aggregated `leaderboard` RPC.

import { client, currentUser } from './auth.js';
import { SYNC_ENABLED } from './config.js';
import { levelFromTotalXp } from '../core/scoring.js';
import { esc, dialogue } from './ui.js';
import { svg } from '../core/icons.js';
import { isDemo, demoLeaderboard, DEMO_ME } from './demo.js';
import { podium, rankDelta, chaseOf } from '../core/ranks.js';
import { t, fmtNum } from '../core/i18n.js';

const SEASON_EPOCH = new Date('2026-01-01T00:00:00'); // monthly seasons
const SEASON_MONTHS = 1;

export function seasonInfo(todayIso) {
  const now = new Date(`${todayIso}T12:00:00`);
  const months = (now.getFullYear() - SEASON_EPOCH.getFullYear()) * 12 + (now.getMonth() - SEASON_EPOCH.getMonth());
  const idx = Math.max(0, Math.floor(months / SEASON_MONTHS));
  const start = new Date(SEASON_EPOCH); start.setMonth(SEASON_EPOCH.getMonth() + idx * SEASON_MONTHS);
  const end = new Date(start); end.setMonth(start.getMonth() + SEASON_MONTHS);
  return { start, end, number: idx + 1, daysRemaining: Math.max(0, Math.ceil((end - now) / 86400000)) };
}

// The tab is one scoreboard: the season line and the switch, the top three on their steps, who's just ahead of you
// and just behind, then everyone as a table (place, name, level, XP), built to hold a hundred rows. Your own row
// stays in sight at the bottom of the screen.
export function leaderboardShell(view, today) {
  const s = seasonInfo(today);
  return `<div class="rb-top"><h2>${t('lb.ranks')}</h2>
      <div class="rb-switch" role="group" aria-label="${t('lb.ranks')}">
        <button aria-pressed="${view === 'season'}" data-action="lb-toggle" data-view="season">${t('lb.season')}</button>
        <button aria-pressed="${view !== 'season'}" data-action="lb-toggle" data-view="all">${t('lb.allTime')}</button></div></div>
    <section class="rb">
      ${view === 'season' ? `<p class="rb-season"><img src="icons/UI/ranks/season.webp" width="256" height="256" alt="" draggable="false">
        <span><b>${t('lb.prizeShort')}</b><small>${t('lb.daysLeft', { n: s.daysRemaining, s: s.number })}</small></span></p>` : ''}
      <div id="lb-body" aria-busy="true">${skeletonRows()}</div>
    </section>
    <p class="lb-legend muted small">${STRAVA_LOGO} ${esc(t('xp.lbLegend'))} ${esc(t('xp.lbBase'))}</p>`;
}

const HEAD = () => `<div class="rb-h" aria-hidden="true"><span>#</span><span></span><span>${t('lb.col.name')}</span><span>${t('lb.col.level')}</span><span>XP</span></div>`;

// Loading tiles shaped like the real rows (same classes, same heights), so the
// list doesn't jump when the data lands.
function skeletonRows(n = 8) {
  const pod = (rank, i) => `<span class="rb-pod is-r${rank} is-sk" style="--sk-i:${i}"><span class="lb-avatar sk-tile"></span><b><i class="sk-line" style="width:5ch"></i></b><span class="rb-step"></span></span>`;
  const row = (i) => `<li class="rb-row is-sk" aria-hidden="true" style="--sk-i:${i}"><span class="rb-n"></span><span class="lb-avatar sk-tile"></span>
      <span class="rb-name"><i class="sk-line" style="width:${[62, 48, 70, 55, 66, 44][i % 6]}%"></i></span></li>`;
  return `<span class="sr">${t('lb.loading')}</span><div class="rb-stage" aria-hidden="true">${pod(2, 0)}${pod(1, 1)}${pod(3, 2)}</div>${HEAD()}<ol class="rb-list">${Array.from({ length: n }, (_, i) => row(i + 3)).join('')}</ol>`;
}

export async function loadLeaderboard(view, today) {
  const body = document.getElementById('lb-body');
  if (!body) return;
  const done = () => body.removeAttribute('aria-busy');
  if (!SYNC_ENABLED && !isDemo()) { body.innerHTML = dialogue({ who: t('lb.ranks'), icon: 'trophy', text: t('lb.noSync'), cls: 'empty-dlg' }); return; }
  try {
    let data;
    if (isDemo()) {
      data = demoLeaderboard(view);
    } else {
      const c = await client();
      const since = view === 'season' ? seasonInfo(today).start.toISOString() : null;
      // the proof share is a separate call so the board still loads if it fails
      // a season's XP isn't your level: that comes from the all-time board
      const [res, proof, all] = await Promise.all([
        c.rpc('leaderboard', { p_since: since }),
        Promise.resolve(c.rpc('leaderboard_proof', { p_since: since })).catch(() => ({ data: null })),
        since ? Promise.resolve(c.rpc('leaderboard', { p_since: null }).select('user_id,xp')).catch(() => ({ data: null })) : { data: null },
      ]);
      if (res.error) throw res.error;
      const pct = new Map((proof?.data || []).map((p) => [p.user_id, p.verified_pct]));
      data = (res.data || []).map((r) => ({ ...r, verified_pct: pct.get(r.user_id) ?? null }));
      const total = new Map((all?.data || []).map((r) => [r.user_id, r.xp]));
      data = data.map((r) => ({ ...r, total: total.get(r.user_id) ?? r.xp }));
    }
    const me = isDemo() ? DEMO_ME : currentUser()?.id;
    const rows = (data || []).map((r, i) => ({ ...r, rank: i + 1, level: levelFromTotalXp(Number(r.total ?? r.xp)).level }));
    _athletes = new Map(rows.map((r) => [r.user_id, r]));
    const myRank = rows.find((r) => r.user_id === me)?.rank || null;
    const delta = rankDelta(previousRank(view, me), myRank);
    if (myRank) rememberRank(view, me, myRank);
    body.innerHTML = rows.length
      ? podiumBlock(rows, me) + chaseBlock(rows, me) + list(rows.slice(3), me) + meBar(rows, me, delta)
      : dialogue({ who: t('lb.ranks'), icon: 'trophy', text: t('lb.empty'), cls: 'empty-dlg' });
  } catch (e) {
    body.innerHTML = dialogue({ who: t('lb.ranks'), icon: 'trophy', text: t('lb.failed'), cls: 'empty-dlg' });
  }
  done();
}

const xp = (n) => fmtNum(n);

// the Strava logo and the share of the athlete's XP that Strava verified, on
// its own line under the XP (nothing when none)
const STRAVA_LOGO = '<svg class="strava-ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="#FC4C02" d="M10.463 0L3.463 13.828h4.169l2.836-5.598 2.83 5.598h4.164L10.463 0zm4.924 13.828l-2.089 4.116-2.095-4.116H8.138L13.298 24l5.15-10.172h-3.061z"/></svg>';
const proofChip = (r) => (r.verified_pct > 0
  ? `<span class="lb-proof" aria-label="${esc(t('xp.lbAria', { pct: r.verified_pct }))}" title="${esc(t('xp.lbAria', { pct: r.verified_pct }))}">${STRAVA_LOGO}${t('xp.lbChip', { pct: r.verified_pct })}</span>` : '');

// Last-loaded athletes by id — lets the profile view reuse avatar/xp/rank
// without stuffing large base64 photos into data attributes.
let _athletes = new Map();
export const athleteByUid = (uid) => _athletes.get(uid) || null;

// ---- rank memory: "since my last visit" ----------------------------------------
// The rank stored at the previous visit is read once per session, so every
// re-render in this visit compares against the same baseline.
const _baseline = {};
const rankKey = (view, me) => `moske-rank:${view}:${me}`;
function previousRank(view, me) {
  if (!me) return null;
  const k = rankKey(view, me);
  if (!(k in _baseline)) {
    try { _baseline[k] = Number(localStorage.getItem(k)) || null; } catch { _baseline[k] = null; }
  }
  return _baseline[k];
}
function rememberRank(view, me, rank) {
  try { localStorage.setItem(rankKey(view, me), String(rank)); } catch { /* private mode */ }
}

const avatar = (r) => `<span class="lb-avatar">${r.avatar
  ? `<img src="${esc(r.avatar)}" alt="" loading="lazy">`
  : esc((r.display_name || 'A').trim().charAt(0).toUpperCase())}</span>`;
const rowAttrs = (r) => `data-action="view-athlete-profile" data-uid="${esc(r.user_id)}" data-name="${esc(r.display_name)}" data-rank="${r.rank}" data-xp="${r.xp}"`;

/** ▲2 / ▼1 / NEW / — : movement since the last visit. */
function deltaBadge(d) {
  if (!d) return '';
  if (d.dir === 'up') return `<span class="lb-delta up" aria-label="${t('lb.up', { n: d.by })}"><i></i>${d.by}</span>`;
  if (d.dir === 'down') return `<span class="lb-delta down" aria-label="${t('lb.down', { n: d.by })}"><i></i>${d.by}</span>`;
  if (d.dir === 'new') return `<span class="lb-delta new">${t('lb.new')}</span>`;
  return `<span class="lb-delta same" aria-label="${t('lb.same')}">=</span>`;
}

// The top three on their steps, at the head of the board: second, first, third.
function podiumBlock(rows, me) {
  const top = podium(rows);
  if (!top.length) return '';
  return `<div class="rb-stage" role="list" aria-label="${t('lb.top3')}">${top.map((r) => `
    <button class="rb-pod is-r${r.rank}${r.user_id === me ? ' is-me' : ''}" role="listitem" ${rowAttrs(r)} aria-label="${esc(t('lb.podAria', { rank: r.rank, name: r.display_name, xp: xp(r.xp) }))}">
      <span class="rb-face">${avatar(r)}<img src="icons/UI/ranks/medal-${r.rank}.webp" width="256" height="256" alt="" draggable="false"></span>
      <b>${esc(r.display_name || '')}</b>
      <span class="rb-step"><span>${xp(r.xp)} <i>XP</i></span><small>${t('lb.lv', { n: r.level })}</small></span>
    </button>`).join('')}</div>`;
}

// Who's just ahead of you and who's just behind: the name, their level and the XP between you.
function chaseBlock(rows, me) {
  const { ahead, behind } = chaseOf(rows, me);
  const cell = (kind, r) => (r ? `<button class="rb-ch is-${kind}" ${rowAttrs(r)}>
      ${avatar(r)}<span><small>${t(`lb.${kind}`)}</small><b>${esc(r.display_name)}</b><span>${t('lb.lv', { n: r.level })} <em>${kind === 'ahead' ? '+' : '−'}${xp(r.gap)} XP</em></span></span></button>` : '');
  return ahead || behind ? `<div class="rb-chase${ahead && behind ? '' : ' is-one'}">${cell('ahead', ahead)}${cell('behind', behind)}</div>` : '';
}

const cells = (r, badge = '') => `<span class="rb-n">${r.rank}</span>${avatar(r)}
      <span class="rb-name"><b>${esc(r.display_name)}</b>${badge || proofChip(r)}</span>
      <span class="rb-lv"><span class="sr">${t('lb.col.level')} </span>${r.level}</span><span class="rb-xp">${xp(r.xp)}</span>`;

// Everyone below the podium, a line each; a row opens the athlete's profile.
function list(rows, me) {
  if (!rows.length) return '';
  return `${HEAD()}<ol class="rb-list" start="4">${rows.map((r) => `
    <li class="rb-row${r.user_id === me ? ' is-me' : ''}" role="button" tabindex="0" ${rowAttrs(r)}>${cells(r)}</li>`).join('')}</ol>`;
}

// Your own line, always in sight above the tabs, with how you've moved since your last visit.
function meBar(rows, me, delta) {
  const r = rows.find((x) => x.user_id === me);
  return r ? `<div class="rb-me" role="button" tabindex="0" ${rowAttrs(r)} aria-label="${esc(t('lb.podAria', { rank: r.rank, name: r.display_name, xp: xp(r.xp) }))}">${cells(r, `<span class="rb-you">${t('club.cr.you')} ${deltaBadge(delta)}</span>`)}</div>` : '';
}
