// club-room-state.js: your club's one room (0060_club_room_and_base_shop.sql, docs/CLUB-ROOM.md).
//
// The room (what stands in it, its painted floor, its walls) belongs to the club: every member sees the same one, the
// leader and co-leaders change it. Who's in it, where they stand or sit and what they wear comes live from
// club_room_people. With no club, the room is your own, as it was (placement-state.js, settings).

import { client, currentUser } from './auth.js';
import { SYNC_ENABLED } from './config.js';
import { isDemo, demoClubDoc } from './demo.js';
import { clubVisit, onClubVisit } from './club-visit-state.js';
import { clubState, clubLead, onClub, refreshClub } from './clubs-state.js';

const KEY = 'moske-club-room';
const LIVE_MS = 75e3;            // not heard from for this long: not here now
const KEEP_MS = 14 * 864e5;      // they stay where they last stood or sat this long
export const MAX_PEOPLE = 7;     // figures besides yours

const uid = () => currentUser()?.id || null;
const on = () => !isDemo() && SYNC_ENABLED && !!uid();
let doc = null;      // { club, items, floor, walls }
let docUid = null;
let people = new Map();
let channel = null; let subbed = null;
let pending = 0; let lastFail = null;
/** Why the last change didn't stay (the server's error). */
export const roomFailure = () => lastFail;
const listeners = new Set();
export const onClubRoom = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = (why) => listeners.forEach((fn) => { try { fn(why); } catch (e) { console.error(e); } });

const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ uid: uid(), doc })); } catch { /* private mode */ } };
/** The club's room as last read, or null (no club, signed out). During a visit: the visited club's. */
export function clubDoc() {
  const v = clubVisit();
  if (v) return { club: v.id, items: {}, floor: {}, walls: {}, ...(v.room || {}) };
  if (isDemo()) { const id = clubState().board?.id; if (!id) return null; if (doc?.club !== id) doc = { ...demoClubDoc(), club: id }; return doc; }
  if (!on()) return null;
  if (docUid !== uid()) {
    docUid = uid(); doc = null; people = new Map();
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.uid === docUid) doc = s.doc; } catch { /* none yet */ }
  }
  const st = clubState();
  if (st.ready && !st.error && (st.board?.id ?? null) !== (doc?.club ?? null)) return null;
  return doc;
}
/** Am I in a club whose room this is (read yet or not)? */
const inAClub = () => (on() || isDemo()) && !!(clubState().board?.id || clubDoc());
/** May I change the club room? Your own room (no club): yes. A visited club's: never. */
export const canEditClub = () => !clubVisit() && (!inAClub() || (clubLead() && !!clubDoc()));

export async function refreshClubRoom() {
  if (!clubState().ready) { await refreshClub(); if (isDemo()) emit('load'); }
  const id = on() ? clubState().board?.id : null;
  if (!id) return;
  try {
    const c = await client();
    const [r, p] = await Promise.all([
      c.from('club_rooms').select('items, floor, walls').eq('club_id', id).maybeSingle(),
      c.from('club_room_people').select('*').eq('club_id', id),
    ]);
    if (r.error) throw r.error;
    clubDoc();
    if (!pending) { doc = { club: id, items: r.data?.items || {}, floor: r.data?.floor || {}, walls: r.data?.walls || {} }; keep(); }
    if (!p.error) people = new Map((p.data || []).map((x) => [x.user_id, x]));
    subscribe(c, id);
    emit('load');
  } catch (e) { console.warn('club room', e); }
}
let again = 0;
function subscribe(c, id) {
  if (subbed === id) return;
  if (channel) c.removeChannel(channel);
  subbed = id;
  const filter = `club_id=eq.${id}`;
  channel = c.channel(`club-room:${id}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'club_rooms', filter }, () => { clearTimeout(again); again = setTimeout(refreshClubRoom, 250); })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'club_room_people', filter }, (p) => {
      if (!p.new?.user_id) return;
      people.set(p.new.user_id, p.new);
      if (p.new.user_id !== uid()) emit('people');
    })
    .on('broadcast', { event: 'emote' }, ({ payload }) => { if (payload?.id && payload.id !== uid()) emoters.forEach((f) => f(payload)); })
    .subscribe();
}
// emotes: sent to whoever is in the room right now (a broadcast, nothing kept)
const emoters = new Set();
/** fn({ id, e }) when a clubmate in the room plays an emote. */
export const onClubEmote = (fn) => { emoters.add(fn); return () => emoters.delete(fn); };
/** Show the room my emote (not while looking round another club). */
export async function sendEmote(e) {
  if (isDemo() || !channel || clubVisit()) return;
  try { await channel.send({ type: 'broadcast', event: 'emote', payload: { id: uid(), e } }); } catch { /* only a wave */ }
}

async function put(part, value, key = null) {
  if (isDemo()) return;
  pending++; keep();
  try {
    const c = await client();
    const { error } = await c.rpc('club_room_put', { p_part: part, p_value: value, p_key: key });
    if (error) throw error;
    pending--;
  } catch (e) {
    pending--;
    console.warn('club room not saved', e);
    lastFail = e; emit('failed');
    if (!pending) refreshClubRoom();   // back to what the club has
  }
}
/** Set an item down, move it, or take it out (null). */
export function putClubItem(id, p) {
  const d = clubDoc(); if (!d || !canEditClub()) return;
  const items = { ...d.items };
  const name = items[id]?.name;   // a pet's name stays with its house
  if (p) items[id] = { ...items[id], u: p.u, v: p.v, face: p.face || null }; else delete items[id];
  doc = { ...d, items };
  put('item', p ? { u: p.u, v: p.v, face: p.face || null, ...(name ? { name } : {}) } : null, id);
}
/** Name the pet in this house ('' takes the name off). */
export function namePet(id, name) {
  const d = clubDoc(); const it = d?.items?.[id]; if (!it || !canEditClub()) return;
  const { name: _was, ...rest } = it;
  const next = name ? { ...rest, name } : rest;
  doc = { ...d, items: { ...d.items, [id]: next } };
  put('item', { u: next.u, v: next.v, face: next.face || null, ...(name ? { name } : {}) }, id);
  emit('load');
}
/** The whole floor paint, or all the walls. */
export function putClubPart(part, value) {
  const d = clubDoc(); if (!d || !canEditClub()) return;
  doc = { ...d, [part]: value };
  put(part, value);
  emit('load');
}

// ---- who's there ----

let DEMO = [
  { user_id: 'd-01', u: 14, v: 17, sit: null, here: true, look: { body: 'female', skin: 'tan', outfit: 'blue-hoodie', hairColour: 'brown' } },
  { user_id: 'd-05', u: 19, v: 14, sit: null, here: true, look: { body: 'male', skin: 'deep', outfit: 'tracksuit', hairColour: 'black' } },
];
/** Tests: who's in the demo's club room. */
export const demoPeople = (rows) => { if (isDemo()) { DEMO = rows; emit('people'); } };
/** The clubmates in the room, newest first: { id, name, u, v, sit, look, live }. */
export function clubPeople(now = Date.now()) {
  const v = clubVisit();
  if (v) {
    const who = new Map((v.members || []).map((m) => [m.user_id, m.display_name]));
    return (v.people || []).filter((r) => who.has(r.user_id)).slice(0, MAX_PEOPLE)
      .map((r) => ({ id: r.user_id, name: String(who.get(r.user_id) || '').split(' ')[0], u: r.u, v: r.v, sit: r.sit, look: r.look || {}, live: true }));
  }
  const names = new Map((clubState().board?.members || []).map((m) => [m.user_id, m.display_name]));
  const rows = isDemo() ? DEMO.map((r) => ({ ...r, seen_at: new Date(now).toISOString() })) : clubDoc() ? [...people.values()] : [];
  return rows.filter((r) => r.user_id !== uid() && names.has(r.user_id) && now - Date.parse(r.seen_at) < KEEP_MS)
    .sort((a, b) => Date.parse(b.seen_at) - Date.parse(a.seen_at)).slice(0, MAX_PEOPLE)
    .map((r) => ({ id: r.user_id, name: String(names.get(r.user_id) || '').split(' ')[0], u: r.u, v: r.v, sit: r.sit, look: r.look || {}, live: r.here && now - Date.parse(r.seen_at) < LIVE_MS }));
}
/** Where I was last in the room, or null. */
export const myClubSpot = () => people.get(uid()) || null;

let me = null; let beat = 0;
async function say(here = true) {
  if (!me || !on() || !clubState().board) return;
  try { const c = await client(); await c.rpc('club_room_here', { p_u: me.u, p_v: me.v, p_sit: me.sit || null, p_look: me.look, p_here: here }); } catch { /* the next one */ }
}
/** I'm here now (a new tile, a seat, a new look): told to the club, and again every half minute while I stay. */
export function clubHere(spot) {
  if (clubVisit()) return;   // looking round: nobody there sees you
  const was = me; me = spot;
  if (!was || ['u', 'v', 'sit'].some((k) => was[k] !== spot[k]) || JSON.stringify(was.look) !== JSON.stringify(spot.look)) say();
  if (!beat) beat = setInterval(() => { if (!document.hidden) say(); emit('people'); }, 30e3);
}
export function clubGone() { if (!beat) return; clearInterval(beat); beat = 0; say(false); me = null; }
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (beat) say(!document.hidden); });

let lastClub = null;
onClub((s) => { const id = s.board?.id || null; if (id !== lastClub) { lastClub = id; if (id) refreshClubRoom(); else emit('load'); } });
onClubVisit((v) => { if (v) clubGone(); emit('load'); });
