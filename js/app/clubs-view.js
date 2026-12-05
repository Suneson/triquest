// clubs-view.js — the Club side of the Chat tab, and the club board
// (docs/LOOP.md §6). In a club: its banner (crest, name, trophies and rank, the way
// into the club room) and the club's own room (General's plumbing, room-view.js).
// Not in one: your invites, starting a club, and finding one by name. The board is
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
  clubState, refreshClub, onClub, clubRoom, clubsEnabled, clubError, listClubs, createClub, inviteToClub, respondInvite, leaveClub,
} from './clubs-state.js';
import { CLUB_RULES, crestArt } from '../core/clubs.js';
import { tierOf } from '../core/ranked.js';
import { socialState } from './social.js';

let pickedCrest = CLUB_RULES.crests[0];
let found = null; // the last search's clubs

const BADGE = (tier) => new URL(`../../icons/UI/ranks/rank-${tier}.webp`, import.meta.url).href;
const tierOfMember = (m) => m.tier || tierOf(Number(m.trophies) || 0, Number(m.duels) || 0);
const clubTrophies = (b) => (b.trophies != null ? Number(b.trophies) : b.members.reduce((n, m) => n + (Number(m.trophies) || 0), 0));

/** Into the club room: the curtains draw, the base comes up in the club room, they open. */
async function enterClubRoom() {
  haptic('tick');
  const go = () => {
    document.dispatchEvent(new CustomEvent('dg-enter-room', { detail: { room: 'club' } }));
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
    ${cell(t('club.cr.place'), b.place ? esc(t('club.cr.placeOf', { n: fmtNum(b.place), of: fmtNum(b.clubs || b.place) })) : '–')}
    ${cell(t('club.cr.members'), esc(t('club.cr.membersOf', { n: b.members.length, max: CLUB_RULES.maxMembers })))}
  </div>`;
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
    <form class="cl-sec cl-new" data-cl-form="create" autocomplete="off">
      <h3 class="cl-h">${t('club.start')}</h3>
      <label class="cl-field"><span>${t('club.name')}</span>
        <input name="name" maxlength="${CLUB_RULES.nameMax}" minlength="${CLUB_RULES.nameMin}" required placeholder="${esc(t('club.namePh'))}"></label>
      <fieldset class="cl-crests"><legend>${t('club.crestPick')}</legend>${crests}</fieldset>
      <button class="btn primary" type="submit">${svg('plus')} ${t('club.create')}</button>
    </form>
    <section class="cl-sec" aria-labelledby="cl-find-h">
      <h3 id="cl-find-h" class="cl-h">${t('club.find')}</h3>
      <form class="cl-search" data-cl-form="find" role="search"><input name="q" placeholder="${esc(t('club.findPh'))}" aria-label="${esc(t('club.findPh'))}">
        <button class="btn secondary tiny" type="submit">${svg('search')}</button></form>
      ${found ? (found.length ? `<ul class="cl-list">${found.map((c) => `<li class="cl-row">
        <img src="${crestArt(c.crest)}" width="44" height="44" alt=""><span class="cl-row-txt"><b>${esc(c.name)}</b>
        <small>${t('club.membersN', { n: c.members, max: CLUB_RULES.maxMembers })}</small></span></li>`).join('')}</ul>
        <p class="cl-note">${t('club.inviteOnly', { me: esc(socialState().me?.username ? `@${socialState().me.username}` : t('club.yourUsername')) })}</p>`
    : `<p class="cl-note">${t('club.noneFound')}</p>`) : ''}
    </section>`;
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
  if (!clubsEnabled()) { host.innerHTML = `<p class="cl-note">${t('club.signIn')}</p>`; return; }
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
    unmountRoom();
    host.innerHTML = noClub(st);
  }
  wire(host, view);
}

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
    if (f.dataset.clForm === 'find') {
      found = await listClubs(f.q.value.trim());
      drawClub(document.getElementById('chat-root'), view);
      return;
    }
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
function memberRow(m, i, meId) {
  const tier = tierOfMember(m);
  const role = m.role === 'owner' ? t('club.cr.role.owner') : t('club.cr.role.member');
  const name = m.display_name || 'Athlete';
  const mine = meId && m.user_id === meId;
  return `<li class="cl-mem${i < 3 ? ` is-top${i + 1}` : ''}${mine ? ' is-me' : ''}" aria-label="${esc(t('club.cr.rankAria', { name, role, tier: t(`ranked.tier.${tier}`), n: fmtNum(Number(m.trophies) || 0) }))}">
    <span class="cl-mem-n data-num" aria-hidden="true">${i + 1}</span>
    <span class="lb-avatar" aria-hidden="true">${m.avatar ? `<img src="${esc(m.avatar)}" alt="">` : esc(name.charAt(0).toUpperCase())}</span>
    <span class="cl-mem-txt" aria-hidden="true"><b>${esc(name)}${mine ? ` <i>${t('club.cr.you')}</i>` : ''}</b><small>${esc(role)}${m.username ? ` · @${esc(m.username)}` : ''}</small></span>
    <img class="cl-mem-badge" src="${BADGE(tier)}" width="40" height="40" alt="" aria-hidden="true">
    <span class="cl-mem-tr data-num" aria-hidden="true">${svg('trophy')}${fmtNum(Number(m.trophies) || 0)}</span>
  </li>`;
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
          <button class="btn primary cl-enter is-big" data-cb="room">${svg('home')} ${t('club.cr.enter')}</button>
          <section class="cl-card cl-roster">
            <header class="cl-roster-h"><span><small>${t('club.cr.members')}</small><b class="data-num">${esc(t('club.cr.membersOf', { n: b.members.length, max: CLUB_RULES.maxMembers }))}</b></span>
              <button class="cl-leave-btn" data-cb="leave">${t('club.cr.leave')}</button></header>
            <ol class="cl-mems">${b.members.map((m, i) => memberRow(m, i, meId)).join('')}</ol>
          </section>
          <p class="cl-note">${svg('trophy')} ${t('club.cr.note')}</p>
          ${b.members.length < CLUB_RULES.maxMembers ? `<form class="cl-invite" data-cb-form="invite" autocomplete="off">
            <label><span>${t('club.inviteLabel')}</span><input name="u" placeholder="@username" required></label>
            <button class="btn primary tiny" type="submit">${t('club.invite')}</button></form>` : `<p class="cl-note">${t('club.full', { n: CLUB_RULES.maxMembers })}</p>`}
          <p class="cl-note">${svg('lock')} ${t('club.privacy')}</p>
        </div>
      </div>`;
  };
  draw();
  off = onClub(() => { if (root.isConnected) draw(); else off?.(); });
  root.onclick = async (e) => {
    if (e.target.closest('[data-cb-close]')) { closeLayer(root); return; }
    const b = e.target.closest('[data-cb]');
    if (!b) return;
    if (b.dataset.cb === 'room') { closeLayer(root); enterClubRoom(); return; }
    if (b.dataset.cb === 'leave') {
      if (!confirm(t('club.leaveConfirm'))) return;
      try { await leaveClub(); closeLayer(root); toast(t('club.left'), { icon: svg('check') }); } catch (err) { toast(esc(clubError(err)), { icon: svg('warn') }); }
    }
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
