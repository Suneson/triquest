// club-base-state.js: your club's base as the server last told it (0083_club_base.sql): its level, its things, the bank,
// the gels and coffees working for you, the whiteboard, the chess games and the day's starts. The rules are
// js/core/club-base.js and club-buffs.js. ?demo=1 plays it all on the device.

import { client, currentUser } from './auth.js';
import { SYNC_ENABLED } from './config.js';
import { isDemo, demoClubBase } from './demo.js';
import { clubState, clubLead, onClub, clubError, myClubRole } from './clubs-state.js';
import { clubDoc } from './club-room-state.js';
import { clubVisit } from './club-visit-state.js';
import { refreshGear, gearState, gearError, demoCredit, serverNow } from './gear-state.js';
import * as R from '../core/club-base.js';
import { buffById, whyNotBuff, working, counterOf, COUNTERS } from '../core/club-buffs.js';

const KEY = 'moske-club-base';
const listeners = new Set();
export const onClubBase = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = () => listeners.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });

const uid = () => currentUser()?.id || null;
let base = null; let owner = null; let dead = false;   // dead: a server without 0083 yet
let demo = null;

function raw() {
  if (isDemo()) { demo ||= demoClubBase(serverNow()); return demo.base; }
  if (owner !== uid()) {
    owner = uid(); base = null;
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.uid === owner) base = s.base; } catch { /* none yet */ }
  }
  return base;
}
const set = (b) => {
  if (isDemo()) { demo.base = b; emit(); return b; }
  base = b; owner = uid();
  try { localStorage.setItem(KEY, JSON.stringify({ uid: owner, base })); } catch { /* private mode */ }
  emit(); return b;
};

/**
 * The club whose room is on the stage: { level, coins, items, buffs, chess }. A visit's is the visited club's. Until the
 * server has answered, or before it knows club levels: the whole floor and whatever stands in the room.
 */
export function clubBase() {
  const v = clubVisit();
  if (v) return { level: v.level || 1, coins: null, items: v.things || [], buffs: { held: [], week: {} }, chess: 0, visit: true };
  const b = raw(); const id = clubState().board?.id ?? clubDoc()?.club;
  // a build that has run out is done here too, before the server's next answer says so
  if (b?.build && Date.parse(b.build.until) <= serverNow()) { const done = { ...b, level: b.build.to, build: null }; if (isDemo()) demo.base = done; else base = done; return done; }
  if (b && (id == null || b.club === id)) return b;
  const d = clubDoc();
  return { level: d ? R.levelForSize(R.reach(d)) : 1, coins: 0, items: Object.keys(d?.items || {}).filter((x) => !R.GIVEN[x]), buffs: { held: [], week: {} }, chess: 0, waiting: true };
}
export const clubLevel = () => clubBase().level;
/** Is there a bank to open here (a club, and a server that knows it)? */
export const bankOpen = () => !clubVisit() && !!clubState().board && !dead;
export const clubItems = () => R.clubPlaceables(clubBase().items, clubLevel());

const rpc = async (fn, args = {}) => {
  if (!SYNC_ENABLED || !currentUser()) throw new Error('club:not_signed_in');
  const c = await client(); const { data, error } = await c.rpc(fn, args);
  if (error) throw error;
  return data;
};
let asking = null;
/** Read the club's base again. */
export function refreshClubBase() {
  if (isDemo()) { raw(); emit(); return Promise.resolve(demo.base); }
  if (!SYNC_ENABLED || !currentUser() || !clubState().board) return Promise.resolve(null);
  return (asking ||= rpc('club_base').then((b) => { dead = false; return b ? set(b) : null; })
    .catch((e) => { if (/club_base|PGRST202|function/.test(`${e?.code} ${e?.message}`)) dead = true; console.warn('club base', e); return null; })
    .finally(() => { asking = null; }));
}
let lastClub = null;
onClub((s) => { const id = s.board?.id || null; if (id !== lastClub) { lastClub = id; if (id) refreshClubBase(); else emit(); } });

/** Any error of this file in words. */
export const baseError = (e) => (/gear:/.test(String(e?.message || e)) ? gearError(e) : clubError(e));
const fail = (why) => { if (why) throw new Error(why); };
const me = () => ({ user_id: 'demo', name: demo.name });

// ---- the bank ----

export async function clubBank() {
  if (isDemo()) return { ...demo.bank, coins: raw().coins, level: raw().level };
  return rpc('club_bank');
}
export async function giveCoins(n) {
  if (isDemo()) {
    const b = raw(); const bank = demo.bank;
    fail(!(n >= 1) ? 'club:bad_amount' : bank.given_week + n > R.GIVE_WEEK ? 'club:give_week' : (gearState().wallet?.coins || 0) < n ? 'gear:insufficient' : null);
    demoCredit(-n, 0); bank.given_week += n;
    for (const k of ['week', 'all']) {
      const row = bank[k].find((x) => x.user_id === 'demo') || (bank[k].push({ ...me(), coins: 0 }), bank[k][bank[k].length - 1]);
      row.coins += n; bank[k].sort((x, y) => y.coins - x.coins);
    }
    bank.recent.unshift({ kind: 'gift', item: null, coins: n, at: new Date(serverNow()).toISOString(), name: demo.name });
    set({ ...b, coins: b.coins + n });
    return clubBank();
  }
  const bank = await rpc('club_give', { p_coins: n });
  refreshGear(); if (base) set({ ...base, coins: bank.coins });
  return bank;
}
const spent = (kind, item, coins) => demo.bank.recent.unshift({ kind, item, coins: -coins, at: new Date(serverNow()).toISOString(), name: demo.name });
export async function buyForClub(id) {
  if (isDemo()) {
    const b = raw(); fail(R.whyNotBuy({ id, level: b.level, coins: b.coins, owned: b.items, lead: clubLead() }));
    const { cost } = R.shopItem(id); spent('item', id, cost);
    return set({ ...b, coins: b.coins - cost, items: [...b.items, id] });
  }
  return set(await rpc('club_buy', { p_item: id }));
}
export async function levelUpClub() {
  if (isDemo()) {
    const b = raw(); fail(R.whyNotLevel({ level: b.level, coins: b.coins, lead: clubLead(), build: b.build }));
    const cost = R.costOf(b.level + 1); spent('level', String(b.level + 1), cost);
    const until = new Date(serverNow() + R.hoursOf(b.level + 1) * 36e5).toISOString();
    return set({ ...b, coins: b.coins - cost, build: { to: b.level + 1, until } });
  }
  return set(await rpc('club_level_up'));
}

// ---- the gel stand and the coffee shop ----

export async function buyBuff(id) {
  if (isDemo()) {
    const b = raw(); const now = serverNow(); const x = buffById(id);
    fail(whyNotBuff({ id, level: b.level, coins: gearState().wallet?.coins || 0, held: b.buffs.held, week: b.buffs.week[x?.kind] || 0, now }));
    demoCredit(-x.cost, 0);
    const held = [...working(b.buffs.held, now), { id, kind: x.kind, bp: x.bp, from: new Date(now).toISOString(), until: new Date(now + x.hours * 36e5).toISOString() }];
    return set({ ...b, buffs: { held, week: { ...b.buffs.week, [x.kind]: (b.buffs.week[x.kind] || 0) + 1 } } });
  }
  const buffs = await rpc('club_counter_buy', { p_item: id });
  refreshGear();
  return set({ ...base, buffs });
}
/** What's working for you now, and how many of a kind you've had this week out of how many. */
export const myBuffs = () => working(raw()?.buffs?.held, serverNow());
export const buffWeek = (kind) => ({ had: raw()?.buffs?.week?.[kind] || 0, of: COUNTERS[counterOf(kind)].perWeek });

// ---- the whiteboard ----

const notesOf = () => [...demo.notes].sort((a, b) => b.pinned - a.pinned || Date.parse(b.at) - Date.parse(a.at));
export async function clubNotes() { const n = isDemo() ? (raw(), notesOf()) : await rpc('club_notes'); noteCheck(n); return n; }

// a note someone else wrote since you last opened the board: the board shows an alert in the room until you open it
const seenKey = () => `cb-notes-seen:${uid() || 'demo'}:${clubState().board?.id ?? ''}`;
let newNotes = false; let lastLook = 0;
const newest = (notes) => notes.filter((n) => n.user_id !== myId()).reduce((m, n) => Math.max(m, Date.parse(n.at) || 0), 0);
function noteCheck(notes) {
  let seen = 0; try { seen = Number(localStorage.getItem(seenKey())) || 0; } catch { /* private mode */ }
  const was = newNotes; newNotes = newest(notes || []) > seen;
  if (was !== newNotes) emit();
}
/** Is there a note on the board you haven't seen? (Looks again at most once a minute.) */
export function notesUnseen() {
  if (!clubVisit() && clubState().board && Date.now() - lastLook > 60000) { lastLook = Date.now(); clubNotes().catch(() => {}); }
  return newNotes;
}
/** You've read the board. */
export function notesSeen(notes) {
  try { localStorage.setItem(seenKey(), String(Math.max(newest(notes || []), serverNow()))); } catch { /* private mode */ }
  if (newNotes) { newNotes = false; emit(); }
}
export async function addNote(body, pin = false) {
  if (isDemo()) {
    const text = String(body || '').trim().replace(/\s+/g, ' ');
    fail(!text ? 'club:note_empty' : text.length > 140 ? 'club:note_long' : null);
    if (pin) demo.notes.forEach((n) => { n.pinned = false; });
    demo.notes.push({ id: Date.now(), ...me(), body: text, pinned: pin, at: new Date(serverNow()).toISOString() });
    return notesOf();
  }
  return rpc('club_note_add', { p_body: body, p_pin: pin });
}
const dropNote = (id) => { demo.notes = demo.notes.filter((n) => n.id !== id); return notesOf(); };
export const removeNote = async (id) => (isDemo() ? dropNote(id) : rpc('club_note_remove', { p_id: id }));
export const reportNote = async (id) => (isDemo() ? dropNote(id) : rpc('club_note_report', { p_id: id }));

// ---- chess ----

export const myId = () => (isDemo() ? 'demo' : uid());
const count = (games) => { const b = raw(); const mine = games.filter((g) => !g.ended_at && (g.moves.length % 2 ? g.black : g.white) === myId()).length; if (b && b.chess !== mine) set({ ...b, chess: mine }); return games; };
export async function chessGames() { return count(isDemo() ? (raw(), [...demo.chess]) : await rpc('club_chess_games')); }
export async function chessStart(who, name) {
  if (isDemo()) {
    raw(); fail(demo.chess.some((g) => !g.ended_at && [g.white, g.black].includes(who)) ? 'club:chess_on' : null);
    demo.chess.unshift({ id: Date.now(), white: 'demo', black: who, white_name: demo.name, black_name: name, moves: [], draw_by: null, result: null, how: null, moved_at: new Date(serverNow()).toISOString(), ended_at: null });
    return count([...demo.chess]);
  }
  return count(await rpc('club_chess_start', { p_with: who }));
}
export async function chessMove(g, move, end = null) {
  if (isDemo()) {
    const x = demo.chess.find((y) => y.id === g.id); const at = new Date(serverNow()).toISOString();
    const white = x.moves.length % 2 === 0;
    Object.assign(x, { moves: [...x.moves, move], moved_at: at, draw_by: null, ...(end ? { ended_at: at, how: end, result: end === 'mate' ? (white ? 'white' : 'black') : 'draw' } : {}) });
    return count([...demo.chess]);
  }
  return count(await rpc('club_chess_move', { p_game: g.id, p_move: move, p_count: g.moves.length, p_end: end }));
}
export async function chessEnd(g, how) {
  if (isDemo()) {
    const x = demo.chess.find((y) => y.id === g.id); const at = new Date(serverNow()).toISOString();
    if (how === 'resign') Object.assign(x, { ended_at: at, how, result: x.white === 'demo' ? 'black' : 'white' }); else if (how === 'draw') x.draw_by = 'demo'; else throw new Error('club:not_yet');
    return count([...demo.chess]);
  }
  return count(await rpc('club_chess_end', { p_game: g.id, p_how: how }));
}

// ---- False start ----

export async function clubStarts() { return isDemo() ? (raw(), [...demo.starts]) : rpc('club_starts'); }
export async function putStart(ms) {
  if (isDemo()) {
    const row = demo.starts.find((x) => x.user_id === 'demo');
    if (row) row.ms = Math.min(row.ms, ms); else demo.starts.push({ ...me(), ms });
    demo.starts.sort((a, b) => a.ms - b.ms);
    return [...demo.starts];
  }
  return rpc('club_start_put', { p_ms: ms });
}

// ---- the club's clock (0094): the room's time of day follows its leader's time zone ----

const zones = new Map();   // club id -> its time zone (null: not set: the room follows your own clock)
const zoneAsked = new Set(); let zoneSent = false;
/** The time zone of the club on the stage (yours, or the one you visit), or null while unknown. */
export function clubZone() {
  const id = clubVisit()?.id ?? clubState().board?.id;
  if (id == null || isDemo()) return null;
  if (!zones.has(id) && !zoneAsked.has(id) && SYNC_ENABLED && currentUser()) {
    zoneAsked.add(id);
    rpc('club_tz', { p_club: id }).then((z) => { zones.set(id, z || null); if (z) emit(); }).catch(() => zones.set(id, null));
  }
  return zones.get(id) ?? null;
}
/** The leader opened the app: their phone tells the club its time zone (once a session, and only if it changed). */
export function sendMyZone(tz) {
  const b = clubState().board;
  if (zoneSent || !tz || !b || isDemo() || !SYNC_ENABLED || !currentUser() || myClubRole() !== 'owner') return;
  zoneSent = true;
  if (zones.get(b.id) === tz) return;
  rpc('club_set_tz', { p_tz: tz }).then((z) => { zones.set(b.id, z); emit(); }).catch((e) => console.warn('club tz', e?.message));
}
