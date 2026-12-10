// challenges-state.js — the challenges you can see (the room's, and ones you're
// in), their people, results and live standings, as last read from the server
// (0019_challenges.sql). The server decides everything that pays: creating,
// joining, leaving, cancelling and settling are its functions; this module
// asks, then reads back. Changes arrive live (realtime) and on pull.
//
// ?demo=1 plays a small set locally so the screens can be reviewed.

import { client, currentUser } from './auth.js';
import { SYNC_ENABLED } from './config.js';
import { isDemo } from './demo.js';
import { MATCH_RULES, daysOf } from '../core/ranked.js';
import { t } from '../core/i18n.js';
import { addDays, todayISO } from '../core/dates.js';
import { refreshGear } from './gear-state.js';

const EMPTY = { ready: false, list: [], people: [], results: [], standings: new Map(), rivals: [], ranked: null, searches: [], error: null };
let state = { ...EMPTY, standings: new Map() };
const listeners = new Set();
let channel = null;

export const onChallenges = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = (why, data) => listeners.forEach((fn) => { try { fn(why, data); } catch (e) { console.error(e); } });

// Results you've already been told about, per account on this device. A result
// that appears later (settled while the app was open, or since you last
// looked) is said once, as 'settled'. The first read on a device only records.
const SEEN_KEY = 'moske-ch-seen';
let demoSeen = null; // demo results are remembered for the session only
function seenFor(uid) {
  if (isDemo()) return demoSeen;
  try { const all = JSON.parse(localStorage.getItem(SEEN_KEY)) || {}; return Array.isArray(all[uid]) ? new Set(all[uid]) : null; } catch { return null; }
}
function saveSeen(uid, ids) {
  if (isDemo()) { demoSeen = ids; return; }
  try { const all = JSON.parse(localStorage.getItem(SEEN_KEY)) || {}; all[uid] = [...ids].slice(-200); localStorage.setItem(SEEN_KEY, JSON.stringify(all)); } catch { /* private mode */ }
}
function announceResults({ quiet = false } = {}) {
  const uid = me();
  if (!uid) return;
  const mine = state.results.filter((r) => state.people.some((p) => p.challenge_id === r.challenge_id && p.user_id === uid && p.status === 'joined'));
  const seen = seenFor(uid);
  const fresh = seen ? mine.filter((r) => !seen.has(r.challenge_id)) : [];
  saveSeen(uid, new Set([...(seen || []), ...mine.map((r) => r.challenge_id)]));
  if (fresh.length && !quiet) emit('settled', fresh.map((r) => ({ challenge: challengeById(r.challenge_id), result: r, row: r.rows?.find((x) => x.user === uid) || null })));
}

export const challengesEnabled = () => isDemo() || (SYNC_ENABLED && !!currentUser());
export const me = () => (isDemo() ? 'demo-me' : currentUser()?.id || null);
export const challengesState = () => state;
export const challengeById = (id) => state.list.find((c) => c.id === id) || null;
export const peopleOf = (id) => state.people.filter((p) => p.challenge_id === id);
export const resultOf = (id) => state.results.find((r) => r.challenge_id === id) || null;
export const standingsOf = (id) => state.standings.get(id) || null;
export const myStatus = (id) => peopleOf(id).find((p) => p.user_id === me())?.status || null;
/** Your Ranked standing ({ trophies, duels, tier, board }), or null till it's read (or the server hasn't Ranked yet). */
export const myRanked = () => state.ranked;
/** A started duel of yours: { mine, theirs (rounded), ahead }, or null. */
export const rivalOf = (id) => state.rivals?.find((r) => r.challenge_id === id) || null;
/** Your Find a match search ({ sport, since }), or null. */
/** Your search in a ladder (or the first of them): { sport, since }, or null. Every ladder can search at once (0078). */
export const mySearch = (sport) => (state.searches || []).find((x) => !sport || x.sport === sport) || null;
export const mySearches = () => state.searches || [];
/** The duels Find a match drew for you, newest first. */
export const myMatches = () => state.list.filter((c) => c.matched && myStatus(c.id) === 'joined').sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
/** The most people a challenge takes: a ranked duel is two. */
export const maxPeopleOf = (c) => (c?.visibility === 'ranked' ? 2 : null);

/** A server error ('ch:share') as words. */
export function challengeError(e) {
  const code = String(e?.message || e || '').match(/ch:([a-z_]+)/)?.[1];
  if (code) return t(`chx.err.${code}`);
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return t('chx.err.offline');
  return t('chx.err.generic');
}

// ---- demo --------------------------------------------------------------------------

function demoState() {
  const today = todayISO();
  const mk = (id, over) => ({
    id, creator: 'demo-me', kind: 'distance', sport: 'run', params: {}, starts_on: addDays(today, 1), ends_on: addDays(today, 7),
    stake: 50, payout: 'winner', visibility: 'room', state: 'open', created_at: new Date().toISOString(), ...over,
  });
  const list = [
    mk('demo-open', { creator: 'd-11', kind: 'fastest', params: { dist: '5k' }, stake: 40 }),
    mk('demo-run', { kind: 'distance', sport: 'bike', starts_on: addDays(today, -3), ends_on: addDays(today, 3), stake: 60, payout: 'top3' }),
    mk('demo-done', { creator: 'd-12', kind: 'sessions', sport: 'any', starts_on: addDays(today, -12), ends_on: addDays(today, -6), stake: 30, state: 'settled' }),
    mk('demo-invite', { creator: 'd-12', kind: 'longest', sport: 'bike', params: { targetMin: 180 }, visibility: 'direct', stake: 0 }),
    // Ranked (the stadium): one of yours running, two on your Silver board, one on Gold you never see
    mk('demo-rk-run', { kind: 'distance', sport: 'run', starts_on: addDays(today, -1), ends_on: addDays(today, 1), stake: 150, visibility: 'ranked', rank_tier: 'silver' }),
    mk('demo-rk-a', { creator: 'd-11', kind: 'fastest', sport: 'run', params: { dist: '5k' }, ends_on: addDays(today, 2), stake: 300, visibility: 'ranked', rank_tier: 'silver' }),
    mk('demo-rk-c', { creator: 'd-13', sport: 'run', ends_on: addDays(today, 4), stake: 40, visibility: 'ranked', rank_tier: 'silver' }),
    mk('demo-rk-b', { creator: 'd-14', sport: 'bike', ends_on: addDays(today, 1), stake: 0, visibility: 'ranked', rank_tier: 'silver' }),
    mk('demo-rk-gold', { creator: 'd-13', kind: 'distance', sport: 'swim', ends_on: addDays(today, 7), stake: 500, visibility: 'ranked', rank_tier: 'gold' }),
  ];
  const p = (challenge_id, user_id, status = 'joined', stake = 0) => ({ challenge_id, user_id, status, stake, display_name: { 'demo-me': t('chx.you'), 'd-11': 'Hannah', 'd-12': 'Yusuf', 'd-13': 'Leire', 'd-14': 'Marco' }[user_id] });
  const people = [
    p('demo-open', 'd-11', 'joined', 40), p('demo-open', 'd-13', 'joined', 40),
    p('demo-run', 'demo-me', 'joined', 60), p('demo-run', 'd-11', 'joined', 60), p('demo-run', 'd-12', 'joined', 60), p('demo-run', 'd-14', 'joined', 60),
    p('demo-done', 'd-12', 'joined', 30), p('demo-done', 'demo-me', 'joined', 30), p('demo-done', 'd-13', 'joined', 30),
    p('demo-invite', 'd-12', 'joined'), p('demo-invite', 'demo-me', 'invited'),
    p('demo-rk-run', 'demo-me', 'joined', 150), p('demo-rk-run', 'd-12', 'joined', 150),
    p('demo-rk-a', 'd-11', 'joined', 200), p('demo-rk-b', 'd-14', 'joined', 0), p('demo-rk-c', 'd-13', 'joined', 40), p('demo-rk-gold', 'd-13', 'joined', 500),
  ];
  const results = [{ challenge_id: 'demo-done', outcome: 'settled', pot: 90, fee: 4, prize: 86, burned: 4, rule: {}, rows: [
    { user: 'demo-me', stake: 30, score: 5, place: 1, payout: 86 }, { user: 'd-12', stake: 30, score: 4, place: 2, payout: 0 },
    { user: 'd-13', stake: 30, score: null, place: null, payout: 0 }] }];
  const standings = new Map([['demo-run', [
    { user_id: 'd-11', display_name: 'Hannah', score: 14230, place: 1, cut: false },
    { user_id: 'demo-me', display_name: t('chx.you'), score: 11850, place: 2, cut: false },
    { user_id: 'd-14', display_name: 'Marco', score: 9020, place: 3, cut: true },
    { user_id: 'd-12', display_name: 'Yusuf', score: null, place: null, cut: false }]],
  ['demo-rk-run', [
    { user_id: 'demo-me', display_name: t('chx.you'), score: 1240, place: 1, cut: false },
    { user_id: 'd-12', display_name: 'Yusuf', score: 980, place: 2, cut: false }]]]);
  const ranked = { trophies: 412, duels: 17, tier: 'silver', board: 'silver' };
  const rivals = [{ challenge_id: 'demo-rk-run', mine: 1240, theirs: 1000, ahead: 1 }];
  return { ready: true, list, people, results, standings, rivals, ranked, error: null };
}

/** ?demo=1 only: settle the running demo challenge now, as the server would (top 3: 114 / 68 / 45). */
export function demoSettle() {
  if (!isDemo() || !state.ready) return;
  const c = challengeById('demo-run');
  if (!c || c.state === 'settled') return;
  c.state = 'settled';
  state.results.push({ challenge_id: 'demo-run', outcome: 'settled', pot: 240, fee: 12, prize: 228, burned: 13, rule: {}, rows: [
    { user: 'd-11', stake: 60, score: 15120, place: 1, payout: 114 }, { user: 'demo-me', stake: 60, score: 13240, place: 2, payout: 68 },
    { user: 'd-14', stake: 60, score: 9650, place: 3, payout: 45 }, { user: 'd-12', stake: 60, score: null, place: null, payout: 0 }] });
  emit('load');
  announceResults();
}

// ---- reading -------------------------------------------------------------------------

/**
 * Read everything again (and settle anything that's due). quiet: after your own
 * action (a cancel says so itself), results are recorded without a toast.
 */
export async function refreshChallenges({ quiet = false } = {}) {
  if (isDemo()) { if (!state.ready) { state = demoState(); emit('load'); announceResults(); } return state; }
  if (!challengesEnabled()) return state;
  try {
    const c = await client();
    // (a query builder has `then` but no `catch`: calling it threw, and no signed-in player ever saw a challenge)
    await c.rpc('resolve_due').then(() => {}, () => {});
    const since = addDays(todayISO(), -30);
    // a search that's on looks again first, so a match it finds is in the list below (0057)
    const look = await c.rpc('ranked_search_look').then((r) => (r.error ? null : r.data), () => null);
    const [ch, rk, pp, rs, rme, rv] = await Promise.all([
      c.from('challenges').select('*').neq('visibility', 'ranked').gte('ends_on', since).order('starts_on', { ascending: true }).limit(60),
      c.from('challenges').select('*').eq('visibility', 'ranked').gte('ends_on', since).order('created_at', { ascending: false }).limit(120),
      c.rpc('challenge_people', { p_since: since }),
      c.rpc('my_challenge_results'),
      // Ranked (0044): until the server has it, there's simply no standing
      c.rpc('ranked_me').then((r) => r, () => ({ data: null })),
      c.rpc('ranked_rivals').then((r) => r, () => ({ data: null })),
    ]);
    const err = ch.error || pp.error || rs.error;
    if (err) throw err;
    const list = [...(ch.data || []), ...(rk.error ? [] : rk.data || [])];
    const ids = new Set(list.map((x) => x.id));
    const people = (pp.data || []).filter((p) => ids.has(p.challenge_id));
    state = {
      ...state, ready: true, error: null, list, ranked: rme.error ? null : rme.data || null, rivals: rv.error ? [] : rv.data || [], searches: (Array.isArray(look) ? look : look ? [look] : []).filter((x) => x?.state === 'searching'),
      people: people.map((p) => ({ ...p, display_name: p.user_id === me() ? t('chx.you') : p.display_name || t('chx.athlete') })),
      results: (rs.data || []).filter((r) => ids.has(r.challenge_id)),
    };
    subscribe(c);
    emit('load');
    announceResults({ quiet });
  } catch (e) {
    state = { ...state, ready: true, error: String(e?.message || e) };
    emit('error');
  }
  return state;
}

/** Live standings for one challenge (scores now, places, ceilings). */
export async function refreshStandings(id) {
  if (isDemo()) return standingsOf(id);
  try {
    const c = await client();
    const { data, error } = await c.rpc('challenge_standings', { p_id: id });
    if (error) throw error;
    state.standings.set(id, (data || []).map((r) => ({ ...r, display_name: r.user_id === me() ? t('chx.you') : r.display_name,
      score: r.score == null ? null : Number(r.score), place: r.place == null ? null : Number(r.place) })));
    emit('standings');
  } catch (e) { console.warn('standings failed', e); }
  return standingsOf(id);
}

function subscribe(c) {
  if (channel) return;
  let timer = null;
  const again = () => { clearTimeout(timer); timer = setTimeout(() => refreshChallenges(), 400); };
  channel = c.channel('challenges')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'challenges' }, again)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'challenge_participants' }, again)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'challenge_results' }, again)
    .subscribe();
}

export function stopChallenges() {
  channel?.unsubscribe?.(); channel = null;
  state = { ...EMPTY, standings: new Map() };
}

// ---- asking the server ---------------------------------------------------------------

async function call(fn, args) {
  if (isDemo()) return demoCall(fn, args);
  if (!challengesEnabled()) throw new Error('ch:not_signed_in');
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new Error('ch:offline');
  const c = await client();
  const { data, error } = await c.rpc(fn, args);
  if (error) throw error;
  await refreshChallenges({ quiet: true });
  refreshGear(); // a stake or a refund moved coins
  return data;
}

export const createChallenge = (p) => call('create_challenge', { p });
/** A ranked duel on your board: { kind, sport, days, stake, params } (it starts tomorrow). */
export const createRanked = (p) => call('create_ranked', { p });

/** Find a match (0057): search, look again, stop. `true` when a duel was found (it's the first of myMatches()). */
export async function searchMatch(sport) {
  if (isDemo()) { state.searches = [...mySearches().filter((x) => x.sport !== sport), { sport, since: new Date().toISOString(), looks: 0 }]; emit('load'); return false; }
  if (!challengesEnabled()) throw new Error('ch:not_signed_in');
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new Error('ch:offline');
  const c = await client();
  const { data, error } = await c.rpc('ranked_search', { p_sport: sport });
  if (error) throw error;
  if (data?.state === 'matched') { await refreshChallenges({ quiet: true }); return true; }
  state.searches = [...mySearches().filter((x) => x.sport !== sport), data]; emit('load');
  return false;
}
/** Look again in every ladder you're searching: true when one of them found a duel (it's the first of myMatches()). */
export async function lookMatch() {
  if (!mySearches().length) return false;
  if (isDemo()) {
    const s = mySearches()[0];
    if (++s.looks < 1) return false;
    state.searches = mySearches().slice(1); demoMatch(s.sport); return true;
  }
  const c = await client();
  const { data, error } = await c.rpc('ranked_search_look');
  if (error || !Array.isArray(data) || data.every((x) => x?.state === 'searching') && data.length === mySearches().length) return false;
  // found, or over: the list says which
  const before = myMatches()[0]?.id;
  await refreshChallenges({ quiet: true });
  return !!myMatches()[0] && myMatches()[0].id !== before;
}
/** Stop the search in one ladder, or in all of them. */
export async function stopMatch(sport) {
  if (!isDemo()) { const c = await client(); const { error } = await c.rpc('ranked_search_stop', sport ? { p_sport: sport } : {}); if (error) throw error; }
  state.searches = sport ? mySearches().filter((x) => x.sport !== sport) : []; emit('load');
}
function demoMatch(sport) {
  const draws = MATCH_RULES.draws[sport]; const { kind, params = {} } = draws[Math.floor(Math.random() * draws.length)];
  const id = `demo-${Date.now()}`; const today = todayISO();
  state.list.push({ id, creator: 'd-14', kind, sport, params, starts_on: addDays(today, 1), ends_on: addDays(today, daysOf(sport)), stake: 0, payout: 'winner',
    visibility: 'ranked', rank_tier: state.ranked?.board || 'bronze', matched: true, state: 'open', created_at: new Date().toISOString() });
  const foe = state.people.find((p) => p.user_id === 'd-14')?.display_name || 'Yusuf';
  state.people.push({ challenge_id: id, user_id: 'd-14', status: 'joined', stake: 0, display_name: foe }, { challenge_id: id, user_id: 'demo-me', status: 'joined', stake: 0, display_name: t('chx.you') });
  emit('load');
}

export const joinChallenge = (id) => call('join_challenge', { p_id: id });
export const declineChallenge = (id) => call('decline_challenge', { p_id: id });
export const cancelChallenge = (id) => call('cancel_challenge', { p_id: id });

function demoCall(fn, args) {
  const today = todayISO();
  if (fn === 'create_challenge') {
    const id = `demo-${Date.now()}`;
    state.list.push({ ...args.p, id, creator: 'demo-me', state: 'open', created_at: new Date().toISOString() });
    state.people.push({ challenge_id: id, user_id: 'demo-me', status: 'joined', stake: args.p.stake, display_name: t('chx.you') });
  } else if (fn === 'create_ranked') {
    const id = `demo-${Date.now()}`; const { days, ...p } = args.p;
    state.list.push({ ...p, id, creator: 'demo-me', starts_on: addDays(today, 1), ends_on: addDays(today, days), payout: 'winner',
      visibility: 'ranked', rank_tier: state.ranked?.board || 'bronze', state: 'open', created_at: new Date().toISOString() });
    state.people.push({ challenge_id: id, user_id: 'demo-me', status: 'joined', stake: p.stake, display_name: t('chx.you') });
  } else {
    const c = challengeById(args.p_id);
    if (!c) throw new Error('ch:not_found');
    if (today >= c.starts_on) throw new Error('ch:closed');
    const mine = peopleOf(c.id).find((p) => p.user_id === 'demo-me');
    if (fn === 'join_challenge') {
      if (mine) Object.assign(mine, { status: 'joined', stake: c.stake });
      else state.people.push({ challenge_id: c.id, user_id: 'demo-me', status: 'joined', stake: c.stake, display_name: t('chx.you') });
    } else if (fn === 'decline_challenge' && mine) Object.assign(mine, { status: 'declined', stake: 0 });
    else if (fn === 'cancel_challenge') c.state = 'cancelled';
  }
  emit('load');
  return null;
}
