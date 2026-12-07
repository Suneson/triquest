// clubs-state.js — your club (docs/LOOP.md §6), as the server last told it:
// the club board (names, this week's total, the relay), your invites, and the
// clubs anyone can find by name. Every change goes through a 0026_clubs.sql
// function; nothing here can see another member's days, because the server
// never sends them. ?demo=1 plays it all locally.

import { client, currentUser } from './auth.js';
import { SYNC_ENABLED } from './config.js';
import { isDemo, demoClubBoard, demoClubList, demoClubDoor } from './demo.js';
import { onSocial, socialState } from './social.js';
import { createRoom, dropRoom } from './room.js';
import { CLUB_RULES, checkClubName, nextRoute } from '../core/clubs.js';
import { t } from '../core/i18n.js';

const state = { ready: false, loading: false, board: null, invites: [], door: null, error: '' };
const listeners = new Set();
let room = null;
let demo = null;

const emit = () => listeners.forEach((fn) => { try { fn(state); } catch (e) { console.error(e); } });
export const onClub = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const clubState = () => state;
export const clubsEnabled = () => isDemo() || (SYNC_ENABLED && !!currentUser());

/** Your club's room (made once per club), or null outside a club. */
export function clubRoom() {
  const id = state.board?.id || null;
  if (room && room.clubId !== id) { dropRoom(room); room = null; }
  if (id && !room) room = createRoom(id);
  return room;
}

/** Read your club and invites again. */
export async function refreshClub() {
  if (!clubsEnabled()) return state;
  if (isDemo()) {
    demo ||= { board: demoClubBoard(), invites: [], door: demoClubDoor(), asked: new Set() };
    Object.assign(state, { ready: true, board: demo.board, invites: demo.invites, door: demo.board ? demo.door : null, error: '' });
    emit();
    return state;
  }
  state.loading = true;
  try {
    const c = await client();
    const [b, i, d] = await Promise.all([c.rpc('club_board'), c.rpc('my_club_invites'), c.rpc('club_door')]);
    if (b.error) throw b.error;
    Object.assign(state, { ready: true, board: b.data || null, invites: i.error ? [] : i.data || [], door: d.error ? null : d.data || null, error: '' });
  } catch (e) {
    // before 0026 is live there are no clubs: say nothing, show the empty state
    Object.assign(state, { ready: true, error: /club_board|function/.test(e?.message || '') ? '' : e?.message || t('club.err.generic') });
  } finally { state.loading = false; }
  emit();
  return state;
}

export function stopClub() {
  if (room) { dropRoom(room); room = null; }
  Object.assign(state, { ready: false, board: null, invites: [], door: null, error: '' });
  demo = null;
  emit();
}

/** A server error ('club:full') in words. */
export function clubError(e) {
  const c = String(e?.message || e || '').match(/club:([a-z_]+)/)?.[1];
  return c ? t(`club.err.${c}`, { n: CLUB_RULES.maxMembers }) : t('club.err.generic');
}

async function call(fn, args = {}) {
  const c = await client();
  const { data, error } = await c.rpc(fn, args);
  if (error) throw error;
  return data;
}

// someone asked to join, or your own request was answered: the notification says so, the club is read again
let lastNote = 0;
onSocial(() => {
  const n = socialState().notifications.find((x) => /^club_/.test(x.kind));
  if (!n || n.id <= lastNote) return;
  const first = !lastNote;
  lastNote = n.id;
  if (!first && state.ready) refreshClub();
});

/** 'owner' | 'co_leader' | 'member' | null: your role, and whether you answer join requests. */
export const myClubRole = () => state.board?.me || null;
export const clubLead = () => ['owner', 'co_leader'].includes(myClubRole());
/** Join requests waiting for you (none unless you lead the club). */
export const clubRequests = () => (clubLead() ? state.door?.requests || [] : []);

/** Every club with people in it, by any part of its name: { id, name, crest, members, privacy, trophies, requested }. */
export async function browseClubs(q = '') {
  const words = String(q).toLowerCase().trim().split(/\s+/);
  if (isDemo()) return demoClubList().filter((c) => words.every((w) => c.name.toLowerCase().includes(w))).map((c) => ({ ...c, requested: demo?.asked.has(c.id) }));
  if (!clubsEnabled()) return [];
  return (await call('browse_clubs', { p_query: String(q || '') })) || [];
}

/** Join an open club, or ask to: 'joined' | 'requested'. */
export async function joinClub(club) {
  if (isDemo()) {
    if (club.privacy !== 'open') { demo.asked.add(club.id); return 'requested'; }
    demo.board = { ...demoClubBoard(), id: club.id, name: club.name, crest: club.crest, me: 'member' };
    await refreshClub();
    return 'joined';
  }
  const r = await call('join_club', { p_club: club.id });
  if (r === 'joined') await refreshClub();
  return r;
}
export async function cancelClubRequest(id) {
  if (isDemo()) { demo.asked.delete(id); return; }
  await call('cancel_club_request', { p_club: id });
}

/** The leader or a co-leader answers a request: 'accepted' | 'declined' | 'gone'. */
export async function respondRequest(id, accept) {
  if (isDemo()) {
    const r = demo.door.requests.find((x) => x.id === id);
    demo.door = { ...demo.door, requests: demo.door.requests.filter((x) => x.id !== id) };
    if (accept && r) demo.board = { ...demo.board, members: [...demo.board.members, { ...r, role: 'member' }] };
    await refreshClub();
    return accept ? 'accepted' : 'declined';
  }
  const r = await call('respond_club_request', { p_request: id, p_accept: !!accept });
  await refreshClub();
  return r;
}

/** Who can join: 'open' | 'request' | 'private' (the leader sets it). */
export async function setClubPrivacy(privacy) {
  if (isDemo()) { demo.door = { ...demo.door, privacy }; return refreshClub(); }
  await call('set_club_privacy', { p_privacy: privacy });
  return refreshClub();
}

/** Promote, demote or hand over the lead (the leader only). */
export async function setClubRole(userId, role) {
  if (isDemo()) {
    demo.board = { ...demo.board, me: role === 'owner' ? 'co_leader' : demo.board.me,
      members: demo.board.members.map((m) => (m.user_id === userId ? { ...m, role } : role === 'owner' && m.role === 'owner' ? { ...m, role: 'co_leader' } : m)) };
    return refreshClub();
  }
  await call('club_set_role', { p_user: userId, p_role: role });
  return refreshClub();
}
export async function removeMember(userId) {
  if (isDemo()) { demo.board = { ...demo.board, members: demo.board.members.filter((m) => m.user_id !== userId) }; return refreshClub(); }
  await call('club_remove', { p_user: userId });
  return refreshClub();
}

export async function createClub(name, crest) {
  const chk = checkClubName(name);
  if (chk.error) throw new Error(`club:name_${chk.error}`);
  if (isDemo()) {
    demo.board = { ...demoClubBoard(), id: 99, name: chk.name, crest, me: 'owner', members: [{ user_id: 'd-07', display_name: 'Lucía Fernández', role: 'owner' }], week_minutes: 0, relay: { route_id: 'gc-cumbre', started_at: new Date().toISOString(), km: 0 }, relays_done: 0 };
    return refreshClub();
  }
  await call('create_club', { p_name: chk.name, p_crest: crest });
  return refreshClub();
}

export async function inviteToClub(username) {
  if (isDemo()) return { invited: true };
  return call('invite_to_club', { p_username: String(username || '').trim() });
}

export async function respondInvite(id, accept) {
  if (isDemo()) { demo.invites = demo.invites.filter((i) => i.id !== id); return refreshClub(); }
  await call('respond_club_invite', { p_invite: id, p_accept: !!accept });
  return refreshClub();
}

export async function leaveClub() {
  if (isDemo()) { demo.board = null; if (room) { dropRoom(room); room = null; } return refreshClub(); }
  await call('leave_club');
  if (room) { dropRoom(room); room = null; }
  return refreshClub();
}

export async function setClubTarget(hours) {
  if (isDemo()) { demo.board = { ...demo.board, target_minutes: Math.round(hours) * 60 }; return refreshClub(); }
  await call('set_club_target', { p_hours: Math.round(hours) });
  return refreshClub();
}

export async function startRelay() {
  if (isDemo()) {
    const next = nextRoute(demo.board.relay.route_id);
    demo.board = { ...demo.board, relay: { route_id: next.id, started_at: new Date().toISOString(), pct: 0 }, relays_done: demo.board.relays_done + 1 };
    return refreshClub();
  }
  await call('start_relay');
  return refreshClub();
}
