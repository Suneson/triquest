// events-view.js: Events, real races run anywhere (0061). The dock's first tab has two sides: Journal (ui.js renderHome,
// the one it opens on) and Events (this page). A race: join, get your number, run it where you live, hand in your watch's file.
// The edge function event-submit works out the fair time (supabase/functions/_shared/run-file.js).

import { esc } from './ui.js';
import { openLayer } from './nav.js';
import { sheetHead } from './sheet.js';
import { haptic } from './haptics.js';
import { toast } from './effects.js';
import { client, currentUser } from './auth.js';
import { CONFIG, functionsBaseUrl } from './config.js';
import { pendingChests, isChestAdmin } from './chests-state.js';
import { refreshGear } from './gear-state.js';
import { isDemo, demoEvents, DEMO_EVENT_BOARD } from './demo.js';
import { svg } from '../core/icons.js';
import { t, fmtDate, fmtNum } from '../core/i18n.js';

const COIN = '<img src="icons/Pixelart/GEAR/coin.png" width="64" height="64" alt="">';
/** The medal you win: the finisher's, or the star for the first three. (The results list keeps 1, 2, 3.) */
const WON = (place) => `icons/UI/events/medal-${place <= 3 ? 'podium' : 'finisher'}.webp`;
const MEDAL = (place) => `icons/UI/ranks/medal-${place}.webp`;

let side = 'training';
export const homeSide = () => side;
export const setHomeSide = (s) => { side = s === 'events' ? 'events' : 'training'; };

/** The two sides of the tab. Chests waiting put a dot on Journal. */
export function homeTabs() {
  const dot = side !== 'training' && pendingChests().length > 0;
  return `<div class="ev-sides" role="tablist" aria-label="${esc(t('nav.journal'))}">${[['training', 'nav/nav-journal'], ['events', 'events/nav-events']].map(([id, icon]) => `<button type="button" role="tab" class="ev-side" data-action="home-side" data-side="${id}" aria-selected="${id === side}"><img src="icons/UI/${icon}.webp" width="128" height="128" alt="" draggable="false"><span>${esc(t(`ev.${id}`))}</span>${id === 'training' && dot ? `<i class="ev-dot" role="img" aria-label="${esc(t('ev.waiting'))}"></i>` : ''}</button>`).join('')}</div>`;
}

// ---- data ----------------------------------------------------------------------------------------

let list = null;      // event_list()
let held = [];        // results waiting for an admin
let failed = false;
let loading = 0;

const ready = () => isDemo() || !!currentUser();
async function rpc(fn, args) {
  const { data, error } = await (await client()).rpc(fn, args);
  if (error) throw new Error(/ev:([a-z]+)/.exec(error.message)?.[1] || 'generic');
  return data;
}
async function load() {
  if (isDemo()) { list ||= demoEvents(); return; }
  const n = ++loading;
  try {
    const l = await rpc('event_list');
    if (n !== loading) return;
    list = l; failed = false;
    if (isChestAdmin()) held = await rpc('event_held').catch(() => []);
  } catch { failed = true; }
}
const errorText = (code, info) => { const k = `ev.err.${code}`; const s = t(k, info || {}); return s === k ? t('ev.err.generic') : s; };

// ---- words ---------------------------------------------------------------------------------------

/** 3:20:05, 24:13 */
export const clock = (s) => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
const km = (m) => fmtNum(Math.round(m / 100) / 10);
const date = (iso) => fmtDate(new Date(`${iso}T12:00:00`), { day: 'numeric', month: 'short' });
const daysTo = (iso) => Math.round((Date.parse(`${iso}T12:00:00`) - new Date().setHours(12, 0, 0, 0)) / 864e5);
function when(e) {
  if (e.testers) return t('ev.testers');
  if (e.phase === 'over') return t('ev.over');
  if (e.phase === 'late') return t('ev.late');
  const n = e.phase === 'soon' ? daysTo(e.from) : daysTo(e.to);
  if (e.phase === 'soon') return n > 1 ? t('ev.in', { n }) : t('ev.tomorrow');
  return n > 1 ? t('ev.left', { n }) : t(n === 1 ? 'ev.ends' : 'ev.last');
}
/** Top 1%, 10% or 25%, once the race is over. */
export const topOf = (place, finished) => [1, 10, 25].find((p) => place <= Math.ceil((finished * p) / 100)) || null;

// ---- the page ------------------------------------------------------------------------------------

const bib = (e) => `<span class="ev-bib" aria-label="${esc(t('ev.bib', { n: e.me.bib }))}"><i></i><i></i><small>${esc(km(e.distance))} km</small><b>${e.me.bib}</b></span>`;
const go = (e) => {
  if (e.phase === 'over' || e.me?.pending) return '';
  if (!e.me) return `<button type="button" class="b2 is-confirm ev-go" data-ev-join="${esc(e.id)}">${esc(t('ev.join'))}</button>`;
  return e.phase === 'soon' ? '' : `<button type="button" class="b2 ${e.me.fair ? 'is-cream' : 'is-confirm'} ev-go" data-ev-file="${esc(e.id)}">${svg('upload')}${esc(t(e.me.fair ? 'ev.better' : 'ev.handIn'))}</button>`;
};
/** The race's picture (css/events.css): the Christmas ones by id, the seaside for the rest. */
const pic = (e) => /^xmas-\d+k/.exec(e.id)?.[0] || 'race';
const hero = (e) => `<div class="ev-hero" data-pic="${pic(e)}"><span class="ev-km"><b>${esc(km(e.distance))}</b><small>km</small></span>
  <span class="ev-name"><b>${esc(e.name)}</b><span>${e.testers ? '' : `${esc(date(e.from))} – ${esc(date(e.to))}`}</span><em class="is-${esc(e.phase)}">${esc(when(e))}</em></span></div>`;

function card(e) {
  return `<article class="ev-card" data-ev-phase="${esc(e.phase)}"><button type="button" class="ev-open" data-ev-open="${esc(e.id)}" aria-label="${esc(e.name)}">${hero(e)}
      <span class="ev-facts"><span>${svg('friend')}${fmtNum(e.joined)}</span><span>${COIN}${fmtNum(e.coins)}</span><span><img src="${WON(9)}" width="64" height="64" alt="">${esc(t('ev.medal'))}</span>${svg('chevron')}</span></button>
    ${e.me?.fair ? `<button type="button" class="ev-mine" data-ev-open="${esc(e.id)}"><img src="${WON(e.me.place)}" width="64" height="64" alt=""><b>${clock(e.me.fair)}</b><span>${esc(t('ev.place', { n: fmtNum(e.me.place) }))}</span></button>` : ''}
    ${e.me?.pending ? `<p class="ev-hold">${svg('clock')}${esc(t('ev.hold'))}</p>` : ''}
    ${(e.me && !e.me.fair) || go(e) ? `<div class="ev-act">${e.me && !e.me.fair ? bib(e) : ''}${go(e)}</div>` : ''}</article>`;
}

function page() {
  if (!ready()) return `<p class="ev-note">${esc(t('ev.signIn'))}</p>`;
  if (!list) return failed ? `<div class="ev-note"><p>${esc(t('ev.err.generic'))}</p><button type="button" class="b2 is-cream" data-ev-again>${esc(t('ev.again'))}</button></div>` : `<div class="ev-card is-wait" aria-busy="true"></div><div class="ev-card is-wait"></div>`;
  const won = list.filter((e) => e.me?.fair);
  const open = list.filter((e) => e.phase !== 'over');
  return `${isChestAdmin() && held.length ? `<section class="ev-held"><h3>${esc(t('ev.check'))}</h3>${held.map((h, i) => `<div><span><b>${esc(h.name)}</b><small>${esc(h.event)} · ${clock(h.r.secs)} · ${esc((h.r.review || []).join(', '))}</small></span>
      <button type="button" data-ev-ok="${i}" aria-label="${esc(t('ev.ok'))}">${svg('check')}</button><button type="button" data-ev-no="${i}" aria-label="${esc(t('ev.no'))}">${svg('close')}</button></div>`).join('')}</section>` : ''}
    ${open.length ? open.map(card).join('') : `<p class="ev-note">${esc(t('ev.none'))}</p>`}
    ${won.length ? `<section class="ev-shelf"><h3>${esc(t('ev.shelf'))}</h3><div>${won.map((e) => { const top = e.phase === 'over' && topOf(e.me.place, e.finished); return `<button type="button" data-ev-open="${esc(e.id)}"><img src="${WON(e.me.place)}" width="128" height="128" alt=""><b>${esc(e.name)}</b><span>${clock(e.me.fair)}</span>${top ? `<em>${esc(t('ev.top', { n: top }))}</em>` : ''}</button>`; }).join('')}</div></section>` : ''}`;
}

let root = null;
const draw = () => { if (root?.isConnected) root.querySelector('.ev-page').innerHTML = page(); drawEvent(); };

/** Events inside the tab. Re-renders for training data leave it alone, apart from the dot. */
export function mountEvents(view) {
  const had = view.querySelector('#events-root');
  if (had) { had.querySelector('.ev-sides').outerHTML = homeTabs(); if (ready() && !list && !failed) load().then(draw); return; }
  view.innerHTML = `<div id="events-root" class="ev-root">${homeTabs()}<div class="ev-page"></div></div>`;
  root = view.querySelector('#events-root');
  root.querySelector('.ev-page').onclick = onTap;
  if (isDemo()) list ||= demoEvents();
  draw();
  if (ready()) load().then(draw);
}

async function onTap(ev) {
  const b = ev.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.evOpen) return openEvent(d.evOpen);
  if (d.evFile) return pick(d.evFile);
  if ('evAgain' in d) { failed = false; draw(); await load(); return draw(); }
  if (!d.evJoin && d.evLeave == null && d.evOk == null && d.evNo == null) return;
  b.disabled = true;
  try {
    if (d.evOk != null || d.evNo != null) {
      const h = held[Number(d.evOk ?? d.evNo)];
      await rpc('event_review', { p_event: h.event_id, p_user: h.user_id, p_ok: d.evOk != null });
      await load(); board = null; loadBoard();
    } else {
      const id = d.evJoin || d.evLeave;
      if (isDemo()) list = list.map((e) => (e.id === id ? { ...e, joined: e.joined + (d.evJoin ? 1 : -1), me: d.evJoin ? { bib: e.joined + 1 } : null } : e));
      else list = await rpc(d.evJoin ? 'event_join' : 'event_leave', { p_event: id });
      haptic('success');
    }
    draw();
  } catch (e) { b.disabled = false; toast(esc(errorText(e.message))); }
}

// ---- one race ------------------------------------------------------------------------------------

let layer = null, shown = '', club = false, board = null, how = false, busy = false, out = null, boardOff = false;

function openEvent(id) {
  shown = id; club = false; board = null; boardOff = false; how = false; out = null;
  layer = openLayer('event', { className: 'gear-layer', instant: true, reuse: false, onClose: () => { layer = null; out = null; } });
  layer.onclick = (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.evBoard) { club = b.dataset.evBoard === 'club'; board = null; boardOff = false; drawEvent(); loadBoard(); }
    else if ('evHow' in b.dataset) { how = !how; drawEvent(); layer.querySelector('[data-ev-how]')?.focus({ preventScroll: true }); }
    else if ('evDone' in b.dataset) { out = null; drawEvent(); }
    else onTap(ev);
  };
  drawEvent(); loadBoard();
}

async function loadBoard() {
  if (!layer) return;
  const id = shown, c = club;
  let rows = null;
  if (isDemo()) {
    const me = list.find((e) => e.id === id)?.me;
    rows = DEMO_EVENT_BOARD.map(([name, secs, fair, climb]) => ({ name, secs, fair, climb, net: 0 })).filter((_, i) => !c || i % 2);
    if (me?.fair) rows.push({ name: t('ev.you'), ...me, me: true });
    rows = rows.sort((a, b) => a.fair - b.fair).map((r, i) => ({ ...r, place: i + 1 }));
  } else try { rows = await rpc('event_board', { p_event: id, p_club: c }); } catch { /* shown below */ }
  if (id !== shown || c !== club) return;
  board = rows; boardOff = !rows; drawEvent();
}

const row = (r) => `<li class="${r.me ? 'is-me' : ''}"><b class="ev-n">${r.place <= 3 ? `<img src="${MEDAL(r.place)}" width="64" height="64" alt="${r.place}">` : fmtNum(r.place)}</b>
  <span class="lb-avatar" aria-hidden="true">${r.avatar ? `<img src="${esc(r.avatar)}" alt="" loading="lazy">` : esc((r.name || '?').trim()[0] || '?')}</span>
  <span class="ev-who"><b>${esc(r.name)}</b><small>${clock(r.secs)} · ↑ ${fmtNum(r.climb)} m</small></span><b class="ev-t">${clock(r.fair)}</b></li>`;

/** Your result: the time you ran, what the hills did, and the fair time. */
function resultBox(e, r, fresh) {
  const diff = r.secs - r.fair;
  return `<section class="ev-result${fresh ? ' is-new' : ''}"${fresh ? ' role="status"' : ''}><img src="${WON(r.place || 9)}" width="128" height="128" alt="">
    <span><small>${esc(t('ev.fair'))}</small><b>${clock(r.fair)}</b>${r.place ? `<em>${esc(t('ev.place', { n: fmtNum(r.place) }))}</em>` : ''}</span>
    <dl><div><dt>${esc(t('ev.ran'))}</dt><dd>${clock(r.secs)}</dd></div><div><dt>${esc(t('ev.climb'))}</dt><dd>${fmtNum(r.climb)} m</dd></div><div><dt>${esc(t('ev.hills'))}</dt><dd>${diff > 0 ? '−' : diff < 0 ? '+' : ''}${clock(Math.abs(diff))}</dd></div></dl>
    ${fresh && r.paid ? `<p class="ev-paid">${COIN}+${fmtNum(r.paid)}</p>` : ''}</section>`;
}

function drawEvent() {
  if (!layer?.isConnected) return;
  const e = list?.find((x) => x.id === shown); if (!e) return;
  const top = layer.querySelector('.fh-screen')?.scrollTop || 0;
  const note = out && (out.error ? `<p class="ev-bad" role="alert">${svg('warn')}<span>${esc(errorText(out.error, out.info))}</span></p>`
    : out.state === 'review' ? `<p class="ev-hold" role="status">${svg('clock')}${esc(t('ev.hold'))}</p>`
      : out.state === 'slower' ? `<p class="ev-hold" role="status">${svg('check')}${esc(t('ev.slower', { time: clock(out.fair) }))}</p>` : '');
  layer.innerHTML = `<div class="fh-screen gw-screen ev-screen" role="dialog" aria-modal="true" aria-labelledby="ev-title">
    ${sheetHead({ lead: 'back', icon: 'flag', title: esc(e.name), id: 'ev-title', action: `<button type="button" class="ev-i" data-ev-how aria-expanded="${how}" aria-controls="ev-how" aria-label="${esc(t('ev.how'))}">i</button>` })}
    <div class="ev-body">
      <ul id="ev-how" class="ev-how" ${how ? '' : 'hidden'}><li class="ev-course"><img src="icons/UI/events/course.webp" width="320" height="293" alt="" loading="lazy"></li>${['1', '2', '3', '4', '5', '6'].map((n) => `<li>${esc(t(`ev.rule.${n}`, { km: km(e.distance), drop: Math.round(e.distance * 100 / 42195) }))}</li>`).join('')}<li class="ev-credit">${esc(t('ev.credit'))}</li></ul>
      ${hero(e)}
      ${busy ? `<p class="ev-hold is-busy" role="status"><i></i>${esc(t('ev.reading'))}</p>` : note || ''}
      ${e.me?.fair ? resultBox(e, { ...e.me, paid: out?.paid }, out?.state === 'ok') : ''}
      ${e.me?.pending && !out ? `<p class="ev-hold">${svg('clock')}${esc(t('ev.hold'))}</p>` : ''}
      ${busy ? '' : `<div class="ev-act">${e.me && !e.me.fair ? bib(e) : ''}${go(e)}</div>`}
      <div class="ev-sides is-board" role="group" aria-label="${esc(t('ev.board'))}">${['all', 'club'].map((x) => `<button type="button" class="ev-side" data-ev-board="${x}" aria-pressed="${(x === 'club') === club}">${esc(t(`ev.${x}`))}</button>`).join('')}</div>
      ${board?.length ? `<ol class="ev-list">${board.map(row).join('')}</ol>` : `<p class="ev-note"${board || boardOff ? '' : ' aria-busy="true"'}>${board ? esc(t('ev.first')) : boardOff ? esc(t('ev.err.generic')) : '…'}</p>`}
      ${e.me && !e.me.fair && !e.me.pending && !busy ? `<button type="button" class="ev-leave" data-ev-leave="${esc(e.id)}">${esc(t('ev.leave'))}</button>` : ''}
    </div></div>`;
  layer.querySelector('.fh-screen').scrollTop = top;
}

// ---- handing in ----------------------------------------------------------------------------------

/** Pick the watch's file. No `accept`: iPhones grey out .fit files when there is one. */
function pick(id) {
  if (busy) return;
  const i = document.createElement('input');
  i.type = 'file'; i.style.display = 'none'; document.body.append(i);
  i.onchange = () => { const f = i.files?.[0]; i.remove(); if (f) send(id, f); };
  i.addEventListener('cancel', () => i.remove());
  i.click();
}

async function send(id, file) {
  if (!layer || shown !== id) openEvent(id);
  out = null; busy = true; drawEvent();
  if (layer) layer.querySelector('.fh-screen').scrollTop = 0;
  const before = list.find((e) => e.id === id)?.me?.coins || 0;
  let r;
  try {
    if (isDemo()) {
      await new Promise((ok) => setTimeout(ok, 900));
      r = { state: 'ok', secs: 1192, fair: 1171, climb: 61, net: 2 };
      list = list.map((e) => (e.id === id ? { ...e, finished: e.finished + 1, me: { ...e.me, ...r, place: 5, coins: e.coins } } : e));
    } else if (file.size > 12e6) r = { error: 'big' };
    else {
      const { data: { session } } = await (await client()).auth.getSession();
      const res = await fetch(`${functionsBaseUrl()}/event-submit?event=${encodeURIComponent(id)}`, { method: 'POST', body: file,
        headers: { Authorization: `Bearer ${session.access_token}`, apikey: CONFIG.supabaseAnonKey, 'Content-Type': 'application/octet-stream' } });
      r = await res.json();
      if (!res.ok && !r.error) r = { error: 'generic' };
      if (!r.error) { await load(); refreshGear(); }
    }
  } catch { r = { error: typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'generic' }; }
  busy = false;
  if (r.error === 'short') r.info = { km: km(r.info?.m || 0) };
  out = { ...r, paid: r.error ? 0 : (list.find((e) => e.id === id)?.me?.coins || 0) - before };
  haptic(r.error ? 'warning' : 'success');
  board = null; draw(); loadBoard();
}
