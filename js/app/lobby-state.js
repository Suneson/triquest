// lobby-state.js: your lobby (the profile's backdrop, platform and banner), your country, other players' cards, the
// leaderboards and reports, over 0084_profiles_and_boards.sql. Signed out, or before the server has 0084, your picks
// stay on the device; the demo answers everything itself.

import { client, currentUser } from './auth.js';
import { SYNC_ENABLED } from './config.js';
import { isDemo, demoLeaderboard, demoPublicProfile, demoClubList, DEMO_ME } from './demo.js';
import { gearState, refreshGear, demoCredit, walletNow } from './gear-state.js';
import { trophiesWon } from './showcase-state.js';
import { accepted } from './social.js';
import { DEFAULT_LOBBY, cleanLobby, lobbyOwned, gearIdOf, BACKDROPS, PLATFORMS } from '../core/backdrops.js';
import { isCountry } from '../core/countries.js';
import { LADDERS } from '../core/ranked.js';
import * as store from './store.js';

const KEY = 'moske-lobby';
const EMPTY = { uid: null, ...DEFAULT_LOBBY, country: null, rank: 0, boss: false };
const demo = { ...EMPTY, rank: 4, boss: true, owned: ['backdrop-mountain-pass'], backdrop: 'club-hall', platform: 'rank-04', banner: 'rank-04' };
const uidNow = () => currentUser()?.id || null;
const online = () => SYNC_ENABLED && !!uidNow();
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); return s && typeof s === 'object' ? { ...EMPTY, ...s, ...cleanLobby(s) } : { ...EMPTY }; } catch { return { ...EMPTY }; }
}
let state = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode */ } };
const rpc = async (fn, args) => {
  const c = await client();
  const { data, error } = await c.rpc(fn, args);
  if (error) throw error;
  return data;
};

/** Yours: { backdrop, platform, banner, country, rank (the highest you've reached, 0..9), boss (one beaten) }. */
export const myLobby = () => (isDemo() ? demo : state.uid && state.uid !== uidNow() ? { ...EMPTY } : state);
/** What you can use: your inventory, rank and boss wins, as lobbyOwned() reads them. */
export function lobbyHave() {
  const l = myLobby();
  return isDemo() ? { owned: demo.owned, rank: demo.rank, boss: demo.boss }
    : { owned: (gearState().inventory || []).map((r) => r.item_id), rank: l.rank, boss: l.boss || (online() && trophiesWon().length > 0) };
}
export const ownsLobby = (x) => lobbyOwned(x, lobbyHave());

const take = (d) => { state = { ...EMPTY, ...state, uid: uidNow(), ...cleanLobby(d), country: isCountry(d?.country) ? d.country : null, rank: Number(d?.rank) || 0, boss: !!d?.boss }; save(); return state; };
/** Read yours from the server; without 0084 there (or offline) what the device has stays. */
export async function refreshMyLobby() {
  if (isDemo() || !online()) return myLobby();
  try { return take(await rpc('my_lobby')); } catch { return myLobby(); }
}
/** Show this backdrop, platform or banner (it must be yours). Throws with a `gear:` code. */
export async function pickLobby(x) {
  if (!ownsLobby(x)) throw new Error('gear:lobby_locked');
  if (isDemo()) { demo[x.slot] = x.id; return demo; }
  if (!online()) { state = { ...state, uid: null, [x.slot]: x.id }; save(); return state; }
  return take(await rpc('set_lobby', { p_slot: x.slot, p_id: x.id }));
}
/** Buy one with coins. Throws with a `gear:` code. */
export async function buyLobby(x) {
  if (isDemo()) {
    if (walletNow(store.getWorkouts()).coins < x.cost) throw new Error('gear:insufficient');
    demoCredit(-x.cost, 0); demo.owned = [...demo.owned, gearIdOf(x)]; return;
  }
  if (!online()) throw new Error('gear:not_signed_in');
  await rpc('buy_lobby_item', { p_slot: x.slot, p_id: x.id });
  await refreshGear();
}
export async function saveCountry(code) {
  const v = isCountry(code) ? code : null;
  if (isDemo()) { demo.country = v; return v; }
  if (!online()) throw new Error('gear:not_signed_in');
  state = { ...myLobby(), uid: uidNow(), country: await rpc('set_country', { p_country: v }) }; save();
  return state.country;
}

let sent = '';
/** Let others see the character you wear now: sent once for each change. */
export function shareLook(look) {
  const j = JSON.stringify(look);
  if (isDemo() || !online() || j === sent) return;
  sent = j;
  rpc('save_look', { p_look: look }).catch(() => { sent = ''; });
}

// ---- players --------------------------------------------------------------------------------------------------

const seedOf = (uid) => (Number(String(uid).replace(/\D/g, '').slice(-4)) || 3) % 97 || 3;
const DEMO_LAND = ['ES', 'SE', 'ES', 'SE', 'GB', 'ES', 'ES', 'JP', 'SE', 'ES', 'DE', 'TR'];
const demoLand = (uid) => (uid === DEMO_ME ? demo.country : DEMO_LAND[(seedOf(uid) - 1) % DEMO_LAND.length]);
const DEMO_CLUBS = ['Tempo Crew', 'Harbour Milers', 'Los Domingueros'];   // i18n-ignore: demo club names
const demoLadder = (uid, l) => { const n = (seedOf(uid) * 137 + LADDERS.indexOf(l) * 211) % 1400; return { trophies: n, duels: n ? 4 + (n % 23) : 0 }; };
const DEMO_OUTFITS = ['road-racer', 'distance', 'sky-club', 'navy-training', 'blue-half-zip', 'iron-gym'];
function demoCard(uid) {
  const s = seedOf(uid); const me = uid === DEMO_ME;
  const p = demoPublicProfile(uid);
  return { user_id: uid, display_name: p.display_name, quest_xp: s * 60, sport_xp: p.sport_xp, avatar: null,
    lobby: me ? cleanLobby(demo) : { backdrop: BACKDROPS[s % BACKDROPS.length].id, platform: PLATFORMS[s % 7].id, banner: PLATFORMS[s % 7].id },
    look: me ? null : { outfit: DEMO_OUTFITS[s % 6], body: s % 2 ? 'female' : 'male', skin: ['fair', 'tan', 'brown'][s % 3], gear: { shoes: 'shoe-runner' } },
    country: demoLand(uid), club: { id: s % 3, name: DEMO_CLUBS[s % 3], crest: 'wave', league: 80 + s * 40 },
    ladders: Object.fromEntries(LADDERS.map((l) => [l, demoLadder(uid, l)])), races_won: 2 + (s % 9), bosses: ['blomvelt', 'kipchomba', 'pogaro', 'ledrick'].slice(0, s % 5), medals: s % 12,
    flair: s % 4 === 1 ? { banner: 2, frame: 2 } : {}, blocked: false };
}
/** A player's profile for others (player_card, 0084): game numbers only. Falls back to public_profile (0052). */
export async function playerCard(uid) {
  if (isDemo()) return demoCard(uid);
  try { return await rpc('player_card', { p_user: uid }); } catch (e) {
    if (!missing(e)) throw e;
    return rpc('public_profile', { p_user: uid });
  }
}
/** The server doesn't have this function yet (the migration isn't applied). */
export const missing = (e) => e?.code === 'PGRST202' || e?.code === '42883' || /could not find the function/i.test(e?.message || '');

/** Report a player, or one direct message of theirs. Throws. */
export async function reportPlayer({ uid, reason, note = '', message = null }) {
  if (isDemo()) return;
  await rpc('report_player', { p_user: uid, p_reason: reason, p_note: note || null, p_message: message });
}

// ---- boards ---------------------------------------------------------------------------------------------------

const page = (all, mine, offset, limit) => ({ rows: all.slice(offset, offset + limit), me: all.find(mine) || null, total: all.length });
function demoBoard({ who, what, span, offset, limit }) {
  if (who === 'country' && !demo.country) return { need: 'country' };
  const friends = new Set([DEMO_ME, ...accepted().map((f) => f.user_id)]);
  const total = new Map(demoLeaderboard('all').map((r) => [r.user_id, r.xp]));
  const all = demoLeaderboard(span === 'all' ? 'all' : 'season').map((r) => ({ ...r, total: total.get(r.user_id), country: demoLand(r.user_id), club: DEMO_CLUBS[seedOf(r.user_id) % 3],
    ...(what === 'level' ? { score: span === 'week' ? Math.round(r.xp / 4) : r.xp, duels: 0 } : { score: demoLadder(r.user_id, what).trophies, duels: demoLadder(r.user_id, what).duels }) }))
    .filter((r) => who === 'global' || (who === 'friends' && friends.has(r.user_id)) || (who === 'country' && r.country === demo.country) || (who === 'club' && r.club === DEMO_CLUBS[seedOf(DEMO_ME) % 3]))
    .sort((a, b) => b.score - a.score).map((r, i) => ({ ...r, place: i + 1 }));
  return page(all, (r) => r.user_id === DEMO_ME, offset, limit);
}
/** A board's page: { rows, me, total } or { need: 'country' | 'club' }. `who` friends|club|country|global, `what` level|run|bike|swim|tri, `span` week|season|all. */
export async function playerBoard({ who, what, span = 'all', offset = 0, limit = 30 }) {
  if (isDemo()) return demoBoard({ who, what, span, offset, limit });
  return rpc('player_board', { p_who: who, p_what: what, p_span: span, p_offset: offset, p_limit: limit });
}
/** The clubs' page: { rows: [{ place, id, name, crest, members, points, trophies, mine }], me, total }. */
export async function clubRanking({ who = 'global', offset = 0, limit = 30 } = {}) {
  if (!isDemo()) return rpc('club_ranking', { p_offset: offset, p_limit: limit, p_who: who });
  const all = demoClubList().map((c, i) => ({ id: c.id, name: c.name, crest: c.crest, members: c.members, trophies: Number(c.trophies) || 0, points: c.points, mine: c.id === 9 }))
    .filter((r, i) => who === 'global' || r.mine || (who === 'country' ? i % 2 === 0 : i < 3)).map((r, i) => ({ ...r, country: who === 'global' && i % 3 ? 'SE' : 'ES' }))
    .sort((a, b) => b.points - a.points).map((r, i) => ({ ...r, points: Math.max(0, r.points), place: i + 1 }));
  return page(all, (r) => r.mine, offset, limit);
}
