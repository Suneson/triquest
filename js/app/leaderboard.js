// leaderboard.js: the Ranks tab. Players or clubs. Players: who (friends, your club, your country, everyone), what (the
// level, or 1v1 trophies in a sport), and for the level this week, this season or all time. The boards come in pages
// from the server (player_board and club_ranking, 0084); your own place is always there, pinned at the foot of the
// screen while your row isn't in sight. The numbers are the game's: XP, levels and trophies.

import { currentUser } from './auth.js';
import { SYNC_ENABLED } from './config.js';
import { levelFromTotalXp } from '../core/scoring.js';
import { esc, dialogue } from './ui.js';
import { svg } from '../core/icons.js';
import { isDemo, DEMO_ME } from './demo.js';
import { podium, rankDelta, chaseOf } from '../core/ranks.js';
import { clubRankOf, duelRankOf, rankLabel, rankArt } from '../core/club-rank.js';
import { crestArt } from '../core/clubs.js';
import { countryName } from '../core/countries.js';
import { t, fmtNum } from '../core/i18n.js';
import { playerBoard, clubRanking, myLobby } from './lobby-state.js';
import { openCountryPicker } from './lobby-view.js';
import { haptic } from './haptics.js';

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

const PAGE = 30;
const WHO = ['friends', 'country', 'global'];          // people: your friends, your country, the world
const CWHO = ['friends', 'country', 'global'];         // clubs: the ones you saved (and yours), your country's, the world's
const SIDES = ['players', 'clubs'];
const WHAT = ['level', 'run', 'bike', 'swim', 'tri'];
const SPAN = ['season', 'all'];
const KEY = 'moske-board';
const B = { side: 'players', who: 'global', cwho: 'global', what: 'level', span: 'season' };   // the board on screen
try {
  const s = JSON.parse(localStorage.getItem(KEY)) || {};
  if (WHO.includes(s.who)) B.who = s.who; if (WHAT.includes(s.what)) B.what = s.what; if (SPAN.includes(s.span)) B.span = s.span;
  if (CWHO.includes(s.cwho)) B.cwho = s.cwho; if (SIDES.includes(s.side)) B.side = s.side;
} catch { /* a first visit */ }
const remember = () => { try { localStorage.setItem(KEY, JSON.stringify(B)); } catch { /* private mode */ } };
const boardKey = () => (B.side === 'clubs' ? `clubs:${B.cwho}` : `${B.who}:${B.what}:${B.what === 'level' ? B.span : 'all'}`);
const isLevel = () => B.side === 'players' && B.what === 'level';

let today = '';      // the day main.js last drew it for
let data = null;     // { key, rows, me, total, need }
let seq = 0;         // the newest load; an older answer is dropped
let spy = null;      // watches your own row

const seg = (attr, list, on, label, text, cls = '') => `<div class="bd-seg ${cls}" role="group" aria-label="${esc(label)}">${list.map((k) =>
  `<button type="button" data-bd-${attr}="${k}" aria-pressed="${k === on}">${text(k)}</button>`).join('')}</div>`;
const WHAT_ICON = { level: 'lvl', run: 'run', bike: 'bike', swim: 'swim', tri: 'tri' };
/** The what-tabs wear the glossy sport coins (icons/UI/ranked/coin-*.webp), never flat line icons. */
const coin = (k) => `<img class="rb-coin" src="icons/UI/ranked/coin-${WHAT_ICON[k]}.webp" width="64" height="64" alt="" draggable="false">`;
// two levels: the sport coins on top, then one slim row with who and (for levels) since when, so the podium sits high
const spanBtn = () => { const next = SPAN[(SPAN.indexOf(B.span) + 1) % SPAN.length];
  return `<button type="button" class="rb-span" data-bd-span="${next}" aria-label="${esc(`${t('board.spanAria')}: ${t(`board.span.${B.span}`)}`)}">${svg('clock')}<span>${esc(t(`board.span.${B.span}`))}</span>${svg('chevron')}</button>`; };
const SIDE_ART = { players: 'icons/UI/ranked/coin-lvl.webp', clubs: 'icons/UI/ranks/season.webp' };
const controls = () => `<div class="rb-top"><h2>${t('lb.ranks')}</h2>
      ${seg('side', SIDES, B.side, t('board.sideAria'), (k) => `<img src="${SIDE_ART[k]}" width="64" height="64" alt="" draggable="false"><span>${esc(t(`board.side.${k}`))}</span>`, 'is-side')}</div>
    ${B.side === 'clubs' ? `<div class="rb-sub">${seg('cwho', CWHO, B.cwho, t('board.whoAria'), (k) => esc(t(`board.who.${k}`)), 'is-who')}
      <button type="button" class="rb-span" data-bd-find aria-label="${esc(t('club.f.all'))}">${svg('search')}<span>${esc(t('board.find'))}</span></button></div>`
    : `${seg('what', WHAT, B.what, t('board.whatAria'), (k) => `${coin(k)}<span>${esc(k === 'level' ? t('lb.col.level') : t(`board.what.${k}`))}</span>`, 'is-what')}
    <div class="rb-sub">${seg('who', WHO, B.who, t('board.whoAria'), (k) => esc(t(`board.who.${k}`)), 'is-who')}${isLevel() ? spanBtn() : ''}</div>`}`;

// the line over the board: the season and its prize, or the country and the way to change it
function banner() {
  if (B.side === 'clubs') return `<p class="rb-season"><img src="icons/UI/ranks/season.webp" width="256" height="256" alt="" draggable="false"><span><b>${esc(t('board.clubsTitle'))}</b><small>${esc(t('board.clubsHow'))}</small></span></p>`;
  const s = seasonInfo(today);
  const prize = B.who === 'global' && isLevel() && B.span === 'season' ? `<p class="rb-season"><img src="icons/UI/ranks/season.webp" width="256" height="256" alt="" draggable="false">
        <span><b>${t('lb.prizeShort')}</b><small>${t('lb.daysLeft', { n: s.daysRemaining, s: s.number })}</small></span></p>` : '';
  const land = B.who === 'country' && myLobby().country ? `<p class="bd-land"><b>${myLobby().country}</b><span>${esc(countryName(myLobby().country))}</span><button type="button" data-bd-country>${esc(t('board.change'))}</button></p>` : '';
  return `${prize}${land}`;
}

/** The tab. `view` is main.js's old season switch; the board remembers its own choices now. */
export function leaderboardShell(view, day) {
  today = day;
  const ready = data?.key === boardKey();
  return `<div class="bd" data-bd>${controls()}
    <section class="rb">${banner()}<div id="lb-body"${ready ? '' : ' aria-busy="true"'}>${ready ? boardHtml() : skeletonRows()}</div></section>
    <p class="lb-legend muted small">${esc(t(B.side === 'clubs' ? 'board.clubNote' : 'board.note'))}</p></div>`;
}

const HEAD = () => `<div class="rb-h" aria-hidden="true"><span>#</span><span></span><span>${esc(t(B.side === 'clubs' ? 'board.club' : 'lb.col.name'))}</span><span>${esc(B.side === 'clubs' || !isLevel() ? t('board.rank') : t('lb.col.level'))}</span><span>${isLevel() ? 'XP' : esc(t(B.side === 'clubs' ? 'board.points' : 'board.trophies'))}</span></div>`;

// Loading tiles shaped like the real rows (same classes, same heights), so the
// list doesn't jump when the data lands.
function skeletonRows(n = 8) {
  const pod = (rank, i) => `<span class="rb-pod is-r${rank} is-sk" style="--sk-i:${i}"><span class="lb-avatar sk-tile"></span><b><i class="sk-line" style="width:5ch"></i></b><span class="rb-step"></span></span>`;
  const row = (i) => `<li class="rb-row is-sk" aria-hidden="true" style="--sk-i:${i}"><span class="rb-n"></span><span class="lb-avatar sk-tile"></span>
      <span class="rb-name"><i class="sk-line" style="width:${[62, 48, 70, 55, 66, 44][i % 6]}%"></i></span></li>`;
  return `<span class="sr">${t('lb.loading')}</span>${B.side === 'clubs' ? '' : `<div class="rb-stage" aria-hidden="true">${pod(2, 0)}${pod(1, 1)}${pod(3, 2)}</div>`}${HEAD()}<ol class="rb-list">${Array.from({ length: n }, (_, i) => row(i + 3)).join('')}</ol>`;
}

const meId = () => (isDemo() ? DEMO_ME : currentUser()?.id);
// a row as the profile and ranks.js read it: `xp` is all time (their level), `score` what this board counts
const toRow = (r) => ({ ...r, rank: Number(r.place), xp: Number(r.total) || 0, score: Number(r.score) || 0, level: levelFromTotalXp(Number(r.total) || 0).level });

/** Read the board on screen again (opening the tab, pulling down, after a choice). */
export async function loadLeaderboard(view, day = today) {
  today = day;
  const root = document.querySelector('[data-bd]');
  if (!root) return;
  wire(root);
  if (data?.key === boardKey()) watchMe();
  const body = () => document.getElementById('lb-body');
  const say = (text, btn = '') => { const el = body(); if (el) { el.removeAttribute('aria-busy'); el.innerHTML = dialogue({ who: t('lb.ranks'), icon: 'trophy', text, cls: 'empty-dlg', body: btn }); } };
  if (!SYNC_ENABLED && !isDemo()) { say(t('lb.noSync')); return; }
  if (!isDemo() && !currentUser()) { say(t('board.signIn'), `<button class="b2" data-action="open-auth">${esc(t('chat.signIn'))}</button>`); return; }
  const key = boardKey(); const mine = ++seq;
  try {
    const d = B.side === 'clubs' ? await clubRanking({ who: B.cwho, limit: PAGE }) : await playerBoard({ ...B, span: isLevel() ? B.span : 'all', limit: PAGE });
    if (mine !== seq) return;
    data = fold(key, d);
    paint();
  } catch (e) {
    console.warn('board failed', e);
    if (mine === seq && data?.key !== key) say(t('lb.failed'), `<button type="button" class="b2" data-bd-again>${esc(t('room.tryAgain'))}</button>`);
  }
}
function fold(key, d) {
  const clubs = key.startsWith('clubs'); const map = clubs ? (r) => ({ ...r, rank: Number(r.place) }) : toRow;
  const out = { key, rows: (d?.rows || []).map(map), me: d?.me ? map(d.me) : null, total: Number(d?.total) || 0, need: d?.need || null };
  if (!clubs) { for (const r of [...out.rows, out.me]) if (r) _athletes.set(r.user_id, r); }
  out.delta = out.me ? rankDelta(previousRank(key, meId()), out.me.rank) : null;
  if (out.me) rememberRank(key, meId(), out.me.rank);
  return out;
}
async function more(btn) {
  const key = data.key; btn.disabled = true; btn.setAttribute('aria-busy', 'true');
  const at = { offset: data.rows.length, limit: PAGE };
  try {
    const d = B.side === 'clubs' ? await clubRanking({ who: B.cwho, ...at }) : await playerBoard({ ...B, span: isLevel() ? B.span : 'all', ...at });
    if (data?.key !== key) return;
    const f = fold(key, d); const id = (r) => r.user_id ?? r.id; const have = new Set(data.rows.map(id));
    data.rows.push(...f.rows.filter((r) => !have.has(id(r)))); data.total = f.rows.length ? f.total : data.rows.length;
    paint();
  } catch { btn.disabled = false; btn.removeAttribute('aria-busy'); haptic('refuse'); }
}
function paint() {
  const el = document.getElementById('lb-body');
  if (!el) return;
  el.innerHTML = boardHtml(); el.removeAttribute('aria-busy');
  watchMe();
}
// your line at the foot shows only while your row in the list is out of sight
function watchMe() {
  spy?.disconnect(); spy = null;
  const row = document.querySelector('#lb-body :is(.rb-row, .rb-pod).is-me'); const bar = document.querySelector('#lb-body .rb-me');
  if (!row || !bar || !('IntersectionObserver' in window)) return;
  spy = new IntersectionObserver(([e]) => { bar.classList.toggle('is-away', e.isIntersecting); bar.inert = e.isIntersecting; }, { root: document.getElementById('view'), rootMargin: '0px 0px -120px 0px', threshold: 0.6 });
  spy.observe(row);
}

function choose(attr, v) {
  if (B[attr] === v) return;
  B[attr] = v; remember(); haptic('tick');
  const root = document.querySelector('[data-bd]'); if (!root) return;
  const at = document.activeElement?.closest?.('[data-bd]') && (attr === 'span' ? '.rb-span' : `[data-bd-${attr}="${v}"]`);
  spy?.disconnect();
  root.outerHTML = leaderboardShell(null, today);
  if (at) document.querySelector(at)?.focus({ preventScroll: true });
  loadLeaderboard();
}
function wire(root) {
  root.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-bd-find')) { import('./clubs-view.js').then((m) => m.openFinder()); return; }
    if (b.dataset.bdClub) { import('./club-base-view.js').then((m) => m.openClubProfile(Number(b.dataset.bdClub))); return; }
    for (const k of ['side', 'cwho', 'who', 'what', 'span']) { const v = b.getAttribute(`data-bd-${k}`); if (v) { choose(k, v); return; } }
    if (b.hasAttribute('data-bd-more')) more(b);
    else if (b.hasAttribute('data-bd-again')) { b.disabled = true; loadLeaderboard(); }
    else if (b.hasAttribute('data-bd-country')) openCountryPicker(() => { data = null; const r = document.querySelector('[data-bd]'); if (r) { r.outerHTML = leaderboardShell(null, today); loadLeaderboard(); } });
    else if (b.hasAttribute('data-bd-tab')) document.querySelector(`.tab[data-tab="${b.dataset.bdTab}"]`)?.click();
    else if (b.hasAttribute('data-bd-friends')) document.dispatchEvent(new CustomEvent('moske:open-chat', { detail: null }));
  };
}

// ---- the board ----------------------------------------------------------------------------------------------------

const empty = (text, btn = '') => dialogue({ who: t('lb.ranks'), icon: 'trophy', text, cls: 'empty-dlg', body: btn });
function boardHtml() {
  const { rows, me, total, need, delta } = data;
  if (need === 'country') return empty(t('board.needCountry'), `<button type="button" class="b2" data-bd-country>${esc(t('board.pickCountry'))}</button>`);
  if (need === 'club') return empty(t('board.needClub'), `<button type="button" class="b2" data-bd-tab="club">${esc(t('board.findClub'))}</button>`);
  const foot = rows.length < total ? `<button type="button" class="b2 is-cream bd-more" data-bd-more>${esc(t('board.more'))}</button>` : '';
  if (B.side === 'clubs') {
    const few = B.cwho === 'friends' && rows.length < 3 ? `<div class="bd-alone"><p>${esc(t('board.saveClubs'))}</p><button type="button" class="b2" data-bd-find>${svg('search')} ${esc(t('board.find'))}</button></div>` : '';
    return rows.length ? `${HEAD()}<ol class="rb-list">${rows.map((r) => clubRow(r)).join('')}</ol>${foot}${me && !rows.some((r) => r.mine) ? clubRow(me, true) : ''}${few}` : few || empty(t('board.noClubs'));
  }
  const alone = B.who === 'friends' && rows.every((r) => r.user_id === meId())
    ? `<div class="bd-alone"><p>${esc(t('board.alone'))}</p><button type="button" class="b2" data-bd-friends>${esc(t('chat.addFriend'))}</button></div>` : '';
  if (!rows.length) return alone || empty(t(isLevel() ? (B.span === 'all' ? 'lb.empty' : 'board.emptySpan') : 'board.emptyDuels'));
  const id = meId(); const scored = rows.map((r) => ({ ...r, xp: r.score }));
  return podiumBlock(rows, id) + chaseBlock(scored, id) + list(rows.slice(3), id) + foot + alone + meBar(me, delta);
}

const num = (n) => fmtNum(n);
const unit = () => (isLevel() ? 'XP' : '');
const cup = () => (isLevel() ? '' : svg('trophy'));
const duelArt = (r, px = 26) => `<img class="bd-em" src="${rankArt(duelRankOf(r.score))}" width="${px}" height="${px}" alt="${esc(rankLabel(duelRankOf(r.score)))}" loading="lazy">`;

// Athletes by id, as last loaded: lets the profile view reuse avatar/xp/rank
// without stuffing large base64 photos into data attributes.
const _athletes = new Map();
export const athleteByUid = (uid) => _athletes.get(uid) || null;

// ---- rank memory: "since my last visit" ----------------------------------------
// The rank stored at the previous visit is read once per session, so every
// re-render in this visit compares against the same baseline.
const _baseline = {};
const rankKey = (board, me) => `moske-rank:${board}:${me}`;
function previousRank(board, me) {
  if (!me) return null;
  const k = rankKey(board, me);
  if (!(k in _baseline)) {
    try { _baseline[k] = Number(localStorage.getItem(k)) || null; } catch { _baseline[k] = null; }
  }
  return _baseline[k];
}
function rememberRank(board, me, rank) {
  try { localStorage.setItem(rankKey(board, me), String(rank)); } catch { /* private mode */ }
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
    <button class="rb-pod is-r${r.rank}${r.user_id === me ? ' is-me' : ''}" role="listitem" ${rowAttrs(r)} aria-label="${esc(t('lb.podAria', { rank: r.rank, name: r.display_name, xp: num(r.score) }))}">
      <span class="rb-face">${avatar(r)}<img src="icons/UI/ranks/medal-${r.rank}.webp" width="256" height="256" alt="" draggable="false"></span>
      <b>${esc(r.display_name || '')}</b>
      <span class="rb-step"><span>${cup()}${num(r.score)} <i>${unit()}</i></span><small>${isLevel() ? t('lb.lv', { n: r.level }) : esc(rankLabel(duelRankOf(r.score)))}</small></span>
    </button>`).join('')}</div>`;
}

// Who's just ahead of you and who's just behind: the name, their level and the XP between you.
function chaseBlock(rows, me) {
  const { ahead, behind } = chaseOf(rows, me);
  const cell = (kind, r) => (r ? `<button class="rb-ch is-${kind}" ${rowAttrs(r)}>
      ${avatar(r)}<span><small>${t(`lb.${kind}`)}</small><b>${esc(r.display_name)}</b><span>${isLevel() ? `${t('lb.lv', { n: r.level })} ` : ''}<em>${kind === 'ahead' ? '+' : '−'}${num(r.gap)} ${isLevel() ? 'XP' : esc(t('board.trophies').toLowerCase())}</em></span></span></button>` : '');
  return ahead || behind ? `<div class="rb-chase${ahead && behind ? '' : ' is-one'}">${cell('ahead', ahead)}${cell('behind', behind)}</div>` : '';
}

const under = (r) => { const bits = [r.country && B.who !== 'country' ? `<b>${esc(r.country)}</b>` : '', r.club && B.who !== 'club' ? esc(r.club) : ''].filter(Boolean); return bits.length ? `<small class="bd-under">${bits.join(' ')}</small>` : ''; };
const cells = (r, badge = '') => `<span class="rb-n">${num(r.rank)}</span>${avatar(r)}
      <span class="rb-name"><b>${esc(r.display_name)}</b>${badge || under(r)}</span>
      <span class="rb-lv">${isLevel() ? `<span class="sr">${t('lb.col.level')} </span>${r.level}` : duelArt(r)}</span><span class="rb-xp">${num(r.score)}</span>`;

// Everyone below the podium, a line each; a row opens the athlete's profile.
function list(rows, me) {
  if (!rows.length) return '';
  return `${HEAD()}<ol class="rb-list" start="4">${rows.map((r) => `
    <li class="rb-row${r.user_id === me ? ' is-me' : ''}" role="button" tabindex="0" ${rowAttrs(r)}>${cells(r)}</li>`).join('')}</ol>`;
}

// Your own line above the tabs, with how you've moved since your last visit; not on the board yet: how to get on it.
function meBar(r, delta) {
  if (!r) return `<p class="rb-me is-none">${esc(t(isLevel() ? 'board.notOn' : 'board.notOnDuels'))}</p>`;
  return `<div class="rb-me" role="button" tabindex="0" ${rowAttrs(r)} aria-label="${esc(t('lb.podAria', { rank: r.rank, name: r.display_name, xp: num(r.score) }))}">${cells(r, `<span class="rb-you">${t('club.cr.you')} ${deltaBadge(delta)}</span>`)}</div>`;
}

// A club's line: its crest, name and members, its rank, its points. `pin`: yours, at the foot.
function clubRow(r, pin = false) {
  const k = clubRankOf(r.points); const tag = pin ? 'div' : 'li';
  return `<${tag} class="${pin ? 'rb-me' : `rb-row${r.mine ? ' is-me' : ''}`} is-club"><button type="button" class="rb-club" data-bd-club="${Number(r.id)}" aria-label="${esc(r.name)}"></button><span class="rb-n">${num(r.rank)}</span><img class="bd-crest" src="${crestArt(r.crest)}" width="32" height="32" alt="" loading="lazy">
      <span class="rb-name"><b>${esc(r.name)}</b><small class="bd-under">${r.country && B.cwho !== 'country' ? `<b>${esc(r.country)}</b> ` : ''}${esc(t('board.members', { n: Number(r.members) || 0 }))}</small></span>
      <span class="rb-lv"><img class="bd-em" src="${rankArt(k)}" width="26" height="26" alt="${esc(rankLabel(k))}"></span><span class="rb-xp">${num(Number(r.points) || 0)}</span></${tag}>`;
}
