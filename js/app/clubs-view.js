// clubs-view.js — the Club side of the Chat tab, and the club board
// (docs/LOOP.md §6). In a club: its banner (crest, name, trophies and rank, the way
// into the club room) and the club's own room (General's plumbing, room-view.js).
// Not in one: your invites, every club there is (search by any part of the name; join, ask to join, or see it's
// invite only), and starting your own. The board is
// laid out like a clan screen: the club's banner and numbers, then every member with
// their Ranked (1v1) badge and trophies, best first. Leaving is one tap, costs
// nothing and tells no one.

import { esc, dialogue } from './ui.js';
import { svg } from '../core/icons.js';
import { t, fmtNum } from '../core/i18n.js';
import { toast, playAccept } from './effects.js';
import { haptic } from './haptics.js';
import { busy } from './motion.js';
import { openLayer, closeLayer } from './nav.js';
import { sheetHead } from './sheet.js';
import { mountRoom, unmountRoom } from './room-view.js';
import {
  clubState, refreshClub, onClub, clubRoom, clubsEnabled, clubError, createClub, inviteToClub, respondInvite, leaveClub,
  browseClubs, joinClub, cancelClubRequest, setClubPrivacy, setClubRole, removeMember, myClubRole,
} from './clubs-state.js';
import { CLUB_RULES, crestArt } from '../core/clubs.js';
import { tierOf } from '../core/ranked.js';
import { clubRankOf, duelRankOf, rankLabel, rankArt } from '../core/club-rank.js';
import { socialState } from './social.js';
import { onlineClass } from './presence.js';
import { clubRanking } from './lobby-state.js';

// the club ranking lives on the club's own sheet (it used to be a side of the Ranks tab)
let ranking = null; let rankingAt = 0;
const rankRow = (r, pin = false) => `<li class="cl-rk-row${r.mine ? ' is-me' : ''}${pin ? ' is-pin' : ''}"><span class="cl-rk-n data-num">${fmtNum(Number(r.place) || 0)}</span><img src="${crestArt(r.crest)}" width="32" height="32" alt="" loading="lazy"><b>${esc(r.name)}</b><img class="cl-rk-em" src="${rankArt(clubRankOf(r.points))}" width="24" height="24" alt="${esc(rankLabel(clubRankOf(r.points)))}"><em class="data-num">${fmtNum(Number(r.points) || 0)}</em></li>`;
function rankingCard() {
  if (!ranking) return `<section class="cl-card cl-rk"><header class="cl-rk-h"><h3>${t('board.clubsTitle')}</h3></header><p class="cl-note">${t('lb.loading')}</p></section>`;
  const { rows, me } = ranking; const shown = rows.some((r) => r.mine);
  return `<section class="cl-card cl-rk"><header class="cl-rk-h"><h3>${t('board.clubsTitle')}</h3><p>${esc(t('board.clubsHow'))}</p></header>
    ${rows.length ? `<ol class="cl-rk-list">${rows.map((r) => rankRow(r)).join('')}${me && !shown ? rankRow(me, true) : ''}</ol>` : `<p class="cl-note">${t('board.noClubs')}</p>`}</section>`;
}

let pickedCrest = CLUB_RULES.crests[0];

const BADGE = (tier) => new URL(`../../icons/UI/ranks/rank-${tier}.webp`, import.meta.url).href;
const tierOfMember = (m) => m.tier || tierOf(Number(m.trophies) || 0, Number(m.duels) || 0);
const clubTrophies = (b) => (b.trophies != null ? Number(b.trophies) : b.members.reduce((n, m) => n + (Number(m.trophies) || 0), 0));

/** Into the club room: the curtains draw, the base comes up in the club room, they open. */
async function enterClubRoom() {
  haptic('tick');
  const go = () => {
    document.dispatchEvent(new CustomEvent('dg-show-base'));
  };
  try {
    const { cover, uncover } = await import('./transition.js');
    await cover('curtain');
    go();
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(uncover, 260)));
  } catch { go(); }
}

/** The club's numbers: trophies, its rank among clubs, members. */
function clubStats(b) {
  const cell = (label, value) => `<div class="cl-stat"><small>${label}</small><b class="data-num">${value}</b></div>`;
  return `<div class="cl-stats">
    ${cell(t('club.cr.trophies'), `<img src="${BADGE('champion')}" width="22" height="22" alt="">${fmtNum(clubTrophies(b))}`)}
    ${b.league != null ? cell(t('club.cr.league'), `<img src="${rankArt(clubRankOf(b.league))}" width="${24 + clubRankOf(b.league).rank * 2}" height="${24 + clubRankOf(b.league).rank * 2}" alt="">${esc(rankLabel(clubRankOf(b.league)))}`) : ''}
    ${cell(t('club.cr.place'), b.place ? esc(t('club.cr.placeOf', { n: fmtNum(b.place), of: fmtNum(b.clubs || b.place) })) : '–')}
    ${cell(t('club.cr.members'), esc(t('club.cr.membersOf', { n: b.members.length, max: CLUB_RULES.maxMembers })))}
  </div>`;
}

// ---- the club finder: every club with people in it, searched as you type --------------------------------

const PRIVACY = ['open', 'request', 'private'];
const ui3 = (name) => `<img class="ui3" src="icons/UI/club/${name}.webp" width="220" height="220" alt="" loading="lazy" draggable="false">`;
const ROLE_BAND = { owner: 'leader', co_leader: 'co-leader' };

function clubRow(c, i) {
  const mineId = clubState().board?.id;
  const full = c.members >= CLUB_RULES.maxMembers;
  const act = c.id === mineId ? `<span class="clf-tag is-mine">${t('club.f.yours')}</span>`
    : c.requested ? `<button class="clf-btn is-quiet" data-cf="cancel" data-id="${c.id}" aria-label="${esc(t('club.f.cancelAria', { name: c.name }))}">${t('club.f.asked')}</button>`
      : full ? `<span class="clf-tag">${t('club.f.full')}</span>`
        : c.privacy === 'private' ? `<span class="clf-tag">${ui3('door-private')} ${t('club.f.private')}</span>`
          : mineId ? `<span class="clf-tag">${ui3(`door-${c.privacy}`)} ${t(`club.f.door.${c.privacy}`)}</span>`
            : `<button class="clf-btn" data-cf="join" data-id="${c.id}" aria-label="${esc(t(c.privacy === 'open' ? 'club.f.joinAria' : 'club.f.askAria', { name: c.name }))}">${t(c.privacy === 'open' ? 'club.join' : 'club.f.ask')}</button>`;
  return `<li class="clf-row${c.id === mineId ? ' is-mine' : ''}" style="--i:${Math.min(i, 8)}">
    <img src="${crestArt(c.crest)}" width="40" height="40" alt="" loading="lazy">
    <span class="clf-txt"><b>${esc(c.name)}</b><small>${svg('friend')} ${c.members}/${CLUB_RULES.maxMembers}<i></i>${svg('trophy')} ${fmtNum(Number(c.trophies) || 0)}</small></span>
    ${act}</li>`;
}

/** The finder's markup; wireFinder() fills it and keeps it live. */
const finder = () => `<section class="clf" aria-labelledby="clf-h">
    <header class="clf-head"><h3 id="clf-h">${ui3('clubs')} ${t('club.find')}</h3><small data-clf-n></small></header>
    <label class="clf-search">${svg('search')}<input type="search" data-clf-q enterkeyhint="search" autocomplete="off" maxlength="40" aria-label="${esc(t('club.f.search'))}"></label>
    <ul class="clf-list" data-clf-list aria-live="polite" aria-busy="true"><li class="clf-none">${t('club.f.loading')}</li></ul>
  </section>`;

function wireFinder(box) {
  const q = box.querySelector('[data-clf-q]'); const list = box.querySelector('[data-clf-list]');
  let clubs = []; let timer = null; let turn = 0;
  const draw = () => {
    list.innerHTML = clubs.length ? clubs.map(clubRow).join('') : `<li class="clf-none">${t(q.value.trim() ? 'club.noneFound' : 'club.f.none')}</li>`;
    box.querySelector('[data-clf-n]').textContent = clubs.length ? t('club.f.n', { n: clubs.length }) : '';
  };
  const load = async () => {
    const n = ++turn;
    try { const r = await browseClubs(q.value); if (n !== turn) return; clubs = r; draw(); } catch (err) { if (n === turn) list.innerHTML = `<li class="clf-none">${esc(clubError(err))}</li>`; }
    list.removeAttribute('aria-busy');
  };
  q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(load, 220); });
  list.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-cf]');
    const c = b && clubs.find((x) => x.id === Number(b.dataset.id));
    if (!c) return;
    haptic('tick');
    await busy(b, async () => {
      try {
        if (b.dataset.cf === 'cancel') { await cancelClubRequest(c.id); c.requested = false; draw(); return; }
        const r = await joinClub(c);
        if (r === 'joined') { playAccept(); haptic('record'); toast(t('club.joined'), { icon: svg('friend') }); return; }
        c.requested = true; draw();
        toast(esc(t('club.f.sent', { name: c.name })), { icon: svg('check') });
      } catch (err) { toast(esc(clubError(err)), { icon: svg('warn') }); }
    });
  });
  load();
}

/** Every club, searched by name (from the club board, and the Ranks tab's clubs). */
export function openFinder() {
  const root = openLayer('club-finder');
  root.innerHTML = `<div class="modal-backdrop" data-layer-close></div>
    <div class="modal cl-modal" role="dialog" aria-modal="true" aria-labelledby="cfs-h">
      ${sheetHead({ icon: 'search', title: t('club.f.all'), id: 'cfs-h' })}
      <div class="modal-body">${finder()}</div></div>`;
  wireFinder(root.querySelector('.clf'));
}

// ---- the Club side of the Chat tab ------------------------------------------------------

function noClub(st) {
  const inv = st.invites || [];
  const crests = CLUB_RULES.crests.map((c) => `<label class="cl-crest-opt">
      <input type="radio" name="crest" value="${c}"${c === pickedCrest ? ' checked' : ''}>
      <img src="${crestArt(c)}" width="56" height="56" alt="${esc(t(`club.crest.${c}`))}"></label>`).join('');
  return `
    ${inv.length ? `<section class="cl-sec" aria-labelledby="cl-inv-h"><h3 id="cl-inv-h" class="cl-h">${t('club.invites')}</h3>
      <ul class="cl-list">${inv.map((i) => `<li class="cl-row">
        <img src="${crestArt(i.crest)}" width="44" height="44" alt="">
        <span class="cl-row-txt"><b>${esc(i.name)}</b><small>${t('club.invitedBy', { name: esc(i.invited_by), n: i.members })}</small></span>
        <span class="cl-row-act"><button class="btn tiny primary" data-cl="accept" data-id="${i.id}">${t('club.join')}</button>
          <button class="icon-btn tiny" data-cl="decline" data-id="${i.id}" aria-label="${esc(t('club.declineAria', { name: i.name }))}">${svg('close')}</button></span>
      </li>`).join('')}</ul></section>` : ''}
    ${dialogue({ who: t('club.title'), icon: 'friend', text: t('club.pitch', { n: CLUB_RULES.maxMembers }), cls: 'cl-pitch' })}
    ${finder()}
    <details class="cl-newbox"><summary>${svg('plus')} ${t('club.start')}</summary>
    <form class="cl-sec cl-new" data-cl-form="create" autocomplete="off">
      <label class="cl-field"><span>${t('club.name')}</span>
        <input name="name" maxlength="${CLUB_RULES.nameMax}" minlength="${CLUB_RULES.nameMin}" required placeholder="${esc(t('club.namePh'))}"></label>
      <fieldset class="cl-crests"><legend>${t('club.crestPick')}</legend>${crests}</fieldset>
      <button class="btn primary" type="submit">${t('club.create')}</button>
    </form></details>`;
}

function inClub(b) {
  return `<section class="cl-banner">
      <button class="cl-head" data-cl="board" aria-label="${esc(t('club.boardAria', { name: b.name }))}">
        <img src="${crestArt(b.crest)}" width="56" height="56" alt="">
        <span class="cl-head-txt"><b>${esc(b.name)}</b>
          <small><img src="${BADGE('champion')}" width="16" height="16" alt=""> ${esc(fmtNum(clubTrophies(b)))}${b.place ? ` · ${esc(t('club.cr.placeOf', { n: fmtNum(b.place), of: fmtNum(b.clubs || b.place) }))}` : ''}</small></span>
        <span class="cl-head-go">${t('club.board')} ${svg('chevron')}</span>
      </button>
      <button class="cl-enter" data-cl="room" aria-label="${esc(t('club.cr.enterAria'))}">${svg('home')} ${t('club.cr.enter')}</button>
    </section>
    <div class="rm" id="club-room"></div>`;
}

/** Draw the Club side into the Chat tab's `root` (below the General | Direct | Club switch). */
export function drawClub(root, view) {
  const host = root.querySelector('#club-root');
  if (!host) return;
  if (!clubsEnabled()) { host.innerHTML = `<section class="bt-locked"><img src="icons/UI/club/clubs.webp" alt="" width="128" height="128"><h2>${t('club.invite.t')}</h2><p>${t('club.invite.d')}</p><button type="button" class="b2 is-confirm bl-wide" data-cl-sign>${t('club.invite.btn')}</button></section>`;
    host.querySelector('[data-cl-sign]').onclick = () => import('./auth.js').then((m) => m.openAuthModal());
    return; }
  const st = clubState();
  if (!st.ready) { host.innerHTML = `<p class="cl-note" aria-busy="true">${t('club.loading')}</p>`; refreshClub(); return; }
  if (st.board) {
    // the room keeps itself live; only draw it once per club
    const cur = host.querySelector('#club-room');
    if (cur && Number(cur.dataset.club) === st.board.id) {
      host.querySelector('.cl-banner')?.replaceWith(Object.assign(document.createElement('div'), { innerHTML: inClub(st.board) }).firstElementChild);
      return;
    }
    host.innerHTML = inClub(st.board);
    host.querySelector('#club-room').dataset.club = st.board.id;
    mountRoom(host.querySelector('#club-room'), view, clubRoom());
  } else {
    // redrawn only when there's something new, so a search being typed isn't wiped
    const key = (st.invites || []).map((i) => i.id).join();
    if (host.querySelector('.clf') && host.dataset.inv === key) return;
    unmountRoom();
    host.dataset.inv = key;
    host.innerHTML = noClub(st);
    wireFinder(host.querySelector('.clf'));
  }
  wire(host, view);
}

/** The Club tab when you're not in a club: invites, every club there is, or start your own. In one, the tab is the room. */
export function mountClubTab(view) {
  let root = view.querySelector('#club-tab');
  if (!root) { view.innerHTML = '<div class="club-tab" id="club-tab"><div id="club-root"></div></div>'; root = view.querySelector('#club-tab'); }
  drawClub(root, view);
}
onClub(() => { const root = document.getElementById('club-tab'); if (root && !clubState().board) drawClub(root, document.getElementById('view')); });

function wire(host, view) {
  host.onclick = async (e) => {
    const b = e.target.closest('[data-cl]');
    if (!b) return;
    const act = b.dataset.cl;
    if (act === 'board') { openClubBoard(); return; }
    if (act === 'room') { enterClubRoom(); return; }
    if (act === 'accept' || act === 'decline') {
      await busy(b, async () => {
        try {
          await respondInvite(Number(b.dataset.id), act === 'accept');
          if (act === 'accept') { playAccept(); haptic('record'); toast(t('club.joined'), { icon: svg('friend') }); }
        } catch (err) { toast(esc(clubError(err)), { icon: svg('warn') }); }
      });
    }
  };
  host.onchange = (e) => { if (e.target.name === 'crest') pickedCrest = e.target.value; };
  host.onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.dataset.clForm === 'create') {
      const btn = f.querySelector('[type="submit"]');
      await busy(btn, async () => {
        try {
          await createClub(f.name.value, pickedCrest);
          playAccept(); haptic('levelUp');
          toast(t('club.created'), { icon: svg('friend') });
        } catch (err) { toast(esc(clubError(err)), { icon: svg('warn') }); }
      });
    }
  };
}

// ---- the club board ----------------------------------------------------------------------

/** One member, the clan-screen way: their place, face, name and role, rank badge and trophies. */
/** What the one looking may do to this member: the leader promotes, demotes, hands over and removes; a co-leader removes members. */
function memberMenu(m, name, mine) {
  const me = myClubRole();
  if (mine || (me !== 'owner' && !(me === 'co_leader' && m.role === 'member'))) return '';
  const items = me === 'owner' ? [m.role === 'co_leader' ? ['member', t('club.m.demote')] : ['co_leader', t('club.m.promote')], ['owner', t('club.m.lead')], ['remove', t('club.m.remove')]]
    : [['remove', t('club.m.remove')]];
  return `<label class="cl-mem-more" title="${t('chat.more')}">${svg('more')}
    <select data-cb-mem="${esc(m.user_id)}" data-name="${esc(name)}" aria-label="${esc(t('chat.moreFor', { name }))}">
      <option value="" selected disabled hidden>${t('chat.more')}</option>${items.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select></label>`;
}

function memberRow(m, i, meId) {
  const tier = tierOfMember(m); const rk = duelRankOf(m.trophies, tier === 'placement');
  const role = t(`club.cr.role.${m.role === 'owner' || m.role === 'co_leader' ? m.role : 'member'}`);
  const name = m.display_name || 'Athlete';
  const mine = meId && m.user_id === meId;
  return `<li class="cl-mem${i < 3 ? ` is-top${i + 1}` : ''}${mine ? ' is-me' : ''}" aria-label="${esc(t('club.cr.rankAria', { name, role, tier: rk.placement ? t('ranked.tier.placement') : rankLabel(rk), n: fmtNum(Number(m.trophies) || 0) }))}">
    <span class="cl-mem-n data-num" aria-hidden="true">${i + 1}</span>
    ${mine ? '' : `<button type="button" class="cl-mem-open" data-athlete="${esc(m.user_id)}" data-name="${esc(name)}" aria-label="${esc(t('room.openProfile', { name }))}"></button>`}
    <span class="lb-avatar on-dot-host${mine ? '' : onlineClass(m.user_id)}" aria-hidden="true"${mine ? '' : ` data-online-uid="${esc(m.user_id)}"`}>${m.avatar ? `<img src="${esc(m.avatar)}" alt="">` : esc(name.charAt(0).toUpperCase())}</span>
    <span class="cl-mem-txt" aria-hidden="true"><b>${esc(name)}${mine ? ` <i>${t('club.cr.you')}</i>` : ''}</b><small>${ROLE_BAND[m.role] ? ui3(ROLE_BAND[m.role]) : ''}${esc(role)}${m.username ? ` · @${esc(m.username)}` : ''}</small></span>
    <img class="cl-mem-badge" src="${rankArt(rk)}" width="40" height="40" alt="" aria-hidden="true">
    <span class="cl-mem-tr data-num" aria-hidden="true">${svg('trophy')}${fmtNum(Number(m.trophies) || 0)}</span>
    ${memberMenu(m, name, mine)}
  </li>`;
}

/** Who can join: the leader picks, everyone else reads it. */
function doorCard() {
  const door = clubState().door;
  if (!door) return '';
  const cur = PRIVACY.includes(door.privacy) ? door.privacy : 'request';
  if (myClubRole() !== 'owner') return `<p class="cl-note">${ui3(`door-${cur}`)} ${t(`club.door.${cur}Note`)}</p>`;
  return `<section class="cl-card cl-door"><h4 id="cl-door-h">${t('club.door.title')}</h4>
    <div class="cl-door-opts" role="group" aria-labelledby="cl-door-h">${PRIVACY.map((p) => `<button type="button" data-cb="door" data-v="${p}" aria-pressed="${p === cur}">${ui3(`door-${p}`)}<b>${t(`club.door.${p}`)}</b></button>`).join('')}</div>
    <p>${t(`club.door.${cur}Note`)}</p></section>`;
}

/** The club board sheet: the banner and its numbers, the way into the room, who's in by rank, invite, leave. */
export function openClubBoard() {
  const root = openLayer('club-board');
  let off = null;
  const draw = () => {
    const b = clubState().board;
    if (!b) { closeLayer(root); return; }
    const meId = socialState().me?.id || socialState().me?.user_id || null;
    root.innerHTML = `<div class="modal-backdrop" data-cb-close></div>
      <div class="modal cl-modal" role="dialog" aria-modal="true" aria-labelledby="cb-h">
        ${sheetHead({ title: esc(b.name), id: 'cb-h', closeAttr: 'data-cb-close', before: `<img class="cl-sheet-crest" src="${crestArt(b.crest)}" width="36" height="36" alt="">` })}
        <div class="modal-body">
          <section class="cl-card cl-top">
            <div class="cl-flag"><img src="${crestArt(b.crest)}" width="88" height="88" alt=""></div>
            <div class="cl-top-txt"><h3>${esc(b.name)}</h3>
              <span class="cl-pill"><img src="${BADGE('champion')}" width="24" height="24" alt="">${fmtNum(clubTrophies(b))}</span></div>
          </section>
          ${clubStats(b)}
          ${rankingCard()}
          <button class="btn primary cl-enter is-big" data-cb="room">${svg('home')} ${t('club.cr.enter')}</button>
          <section class="cl-card cl-roster">
            <header class="cl-roster-h"><span><small>${t('club.cr.members')}</small><b class="data-num">${esc(t('club.cr.membersOf', { n: b.members.length, max: CLUB_RULES.maxMembers }))}</b></span>
              <button class="cl-leave-btn" data-cb="leave">${t('club.cr.leave')}</button></header>
            <ol class="cl-mems">${b.members.map((m, i) => memberRow(m, i, meId)).join('')}</ol>
          </section>
          ${doorCard()}
          <button class="clf-all" data-cb="all">${svg('search')} ${t('club.f.all')} ${svg('chevron')}</button>
          <p class="cl-note">${svg('trophy')} ${t('club.cr.note')}</p>
          ${b.members.length < CLUB_RULES.maxMembers ? `<form class="cl-invite" data-cb-form="invite" autocomplete="off">
            <label><span>${t('club.inviteLabel')}</span><input name="u" placeholder="@username" required></label>
            <button class="btn primary tiny" type="submit">${t('club.invite')}</button></form>` : `<p class="cl-note">${t('club.full', { n: CLUB_RULES.maxMembers })}</p>`}
          <p class="cl-note">${svg('lock')} ${t('club.privacy')}</p>
        </div>
      </div>`;
  };
  draw();
  if (!ranking || Date.now() - rankingAt > 6e4) clubRanking({ limit: 10 }).then((d) => { ranking = { rows: d?.rows || [], me: d?.me || null }; rankingAt = Date.now(); if (root.isConnected) draw(); }).catch(() => {});
  off = onClub(() => { if (root.isConnected) draw(); else off?.(); });
  root.onclick = async (e) => {
    if (e.target.closest('[data-cb-close]')) { closeLayer(root); return; }
    const b = e.target.closest('[data-cb]');
    if (!b) return;
    if (b.dataset.cb === 'room') { closeLayer(root); enterClubRoom(); return; }
    if (b.dataset.cb === 'all') { haptic('tick'); openFinder(); return; }
    if (b.dataset.cb === 'door') {
      if (b.getAttribute('aria-pressed') === 'true') return;
      haptic('tick');
      try { await setClubPrivacy(b.dataset.v); } catch (err) { toast(esc(clubError(err)), { icon: svg('warn') }); }
      return;
    }
    if (b.dataset.cb === 'leave') {
      if (!confirm(t('club.leaveConfirm'))) return;
      try { await leaveClub(); closeLayer(root); toast(t('club.left'), { icon: svg('check') }); } catch (err) { toast(esc(clubError(err)), { icon: svg('warn') }); }
    }
  };
  root.onchange = async (e) => {
    const s = e.target.closest('[data-cb-mem]');
    if (!s) return;
    const v = s.value; const name = s.dataset.name; s.value = '';
    if (v === 'owner' && !confirm(t('club.m.leadSure', { name }))) return;
    if (v === 'remove' && !confirm(t('club.m.removeSure', { name }))) return;
    try {
      if (v === 'remove') await removeMember(s.dataset.cbMem); else await setClubRole(s.dataset.cbMem, v);
      toast(esc(t(`club.m.done.${v}`, { name })), { icon: svg('check') });
    } catch (err) { toast(esc(clubError(err)), { icon: svg('warn') }); }
  };
  root.onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    const btn = f.querySelector('[type="submit"]');
    await busy(btn, async () => {
      try {
        if (f.dataset.cbForm === 'invite') {
          await inviteToClub(f.u.value);
          toast(esc(t('club.invited', { name: f.u.value.replace(/^@/, '') })), { icon: svg('friend') });
          f.reset();
        }
      } catch (err) { toast(esc(clubError(err)), { icon: svg('warn') }); }
    });
  };
  refreshClub();
  return root;
}
