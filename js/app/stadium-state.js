// stadium-state.js: who is racing the boss with your club's robot, and with what (stadium-view.js).
//
// The race's rules are js/core/stadium.js; this fetches what they work on:
//   - on the server (0043_stadium.sql): your club's members, their workouts that started in the race (type,
//     km, time, and what the anti-cheat needs: no routes, no days) and the cheers;
//   - before that is live, or outside a club: your own workouts move the robot, your cheer kept on this phone;
//   - ?demo=1: a club of four racing, made up the same way on every load.
// The result is the race's entries (raceEntries): what the robot, the replays and the finish are built from.

import { client, currentUser } from './auth.js';
import { SYNC_ENABLED } from './config.js';
import { isDemo, demoClubBoard } from './demo.js';
import * as store from './store.js';
import { raceEntries, bossKm, RACE_MS } from '../core/stadium.js';
import { t } from '../core/i18n.js';

const CHEER_KEY = 'moske-stadium-cheer';
const localCheer = () => { try { return JSON.parse(localStorage.getItem(CHEER_KEY) || 'null'); } catch { return null; } };

/**
 * The race's board: { source: 'server' | 'local' | 'demo', club: { name } | null, me, members: [{ uid, name,
 * avatar }], entries, cheered (you've cheered this race) }.
 */
export async function raceBoard(race, total = bossKm()) {
  if (isDemo()) return demoBoard(race, total);
  if (SYNC_ENABLED && currentUser()) {
    try {
      const c = await client();
      const { data, error } = await c.rpc('stadium_board', { p_start: new Date(race.start).toISOString(), p_end: new Date(race.end).toISOString() });
      if (error) throw error;
      if (data?.club) {
        const names = new Map((data.members || []).map((m) => [m.user_id, m.display_name]));
        const ws = (data.workouts || []).map((w) => ({ ...w, name: names.get(w.user_id) || '' }));
        const cheers = (data.cheers || []).map((x) => ({ ...x, name: names.get(x.user_id) || '' }));
        const me = currentUser()?.id;
        return {
          source: 'server', club: data.club, me,
          members: (data.members || []).map((m) => ({ uid: m.user_id, name: m.display_name, avatar: m.avatar })),
          entries: raceEntries(race, ws, cheers, total), cheered: cheers.some((x) => x.user_id === me),
        };
      }
    } catch { /* before 0043 is live: your own km, below */ }
  }
  return localBoard(race, total);
}

function localBoard(race, total) {
  const me = 'me';
  const name = t('stadium.you');
  const ws = (store.getState()?.workouts || store.getWorkouts?.() || []).map((w) => ({ ...w, user_id: me, name }));
  const c = localCheer();
  const cheers = c?.n === race.n ? [{ user_id: me, name, at: c.at }] : [];
  return { source: 'local', club: null, me, members: [{ uid: me, name }], entries: raceEntries(race, ws, cheers, total), cheered: cheers.length > 0 };
}

/** Cheer the robot on: once a member, once a race. */
export async function cheer(race) {
  const at = new Date().toISOString();
  if (!isDemo() && SYNC_ENABLED && currentUser()) {
    try {
      const c = await client();
      const { error } = await c.rpc('stadium_cheer', { p_race: race.n, p_start: new Date(race.start).toISOString(), p_end: new Date(race.end).toISOString() });
      if (!error) return;
      if (/already/.test(error.message || '')) throw new Error('stadium:cheered');
    } catch (e) { if (e?.message === 'stadium:cheered') throw e; }
  }
  if (localCheer()?.n === race.n) throw new Error('stadium:cheered');
  try { localStorage.setItem(CHEER_KEY, JSON.stringify({ n: race.n, at })); } catch { /* private mode */ }
  if (isDemo()) demoCheered = race.n;
}

// ---- ?demo=1 ---------------------------------------------------------------------------------------
let demoCheered = null;
// a small seeded random, so the demo race is the same on every load
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };

function demoBoard(race, total) {
  const board = demoClubBoard();
  const members = board.members.map((m) => ({ uid: m.user_id, name: m.display_name, avatar: null }));
  members.unshift({ uid: 'me', name: t('stadium.you') });
  const r = rng(race.n * 7919 + 17);
  const now = Date.now();
  const ws = [];
  // each member runs every 8 to 20 hours, 4 to 14 km, now and then a ride or a swim: about the boss's pace
  for (const m of members) {
    let at = race.start + r() * 10 * 3600e3;
    while (at < Math.min(now, race.end)) {
      const kind = r();
      const type = kind < 0.7 ? 'run' : kind < 0.9 ? 'bike' : 'swim';
      const km = type === 'run' ? 4 + r() * 10 : type === 'bike' ? 20 + r() * 40 : 1 + r() * 2.5;
      const kmh = type === 'run' ? 10 + r() * 3 : type === 'bike' ? 26 + r() * 6 : 2.6;
      ws.push({ user_id: m.uid, name: m.name, type, strava_activity_id: 1, actual: { distanceKm: Math.round(km * 10) / 10, movingSec: Math.round((km / kmh) * 3600), startUtc: new Date(at).toISOString() } });
      at += (8 + r() * 12) * 3600e3 * (total / 200) ** 0.3;
    }
  }
  const cheers = members.slice(1, 3).map((m, i) => ({ user_id: m.uid, name: m.name, at: new Date(race.start + (0.2 + 0.25 * i) * RACE_MS).toISOString() }))
    .filter((x) => Date.parse(x.at) < now);
  const mine = localCheer();
  if (mine?.n === race.n || demoCheered === race.n) cheers.push({ user_id: 'me', name: t('stadium.you'), at: mine?.at || new Date().toISOString() });
  return { source: 'demo', club: { name: board.name }, me: 'me', members, entries: raceEntries(race, ws, cheers, total), cheered: cheers.some((x) => x.user_id === 'me') };
}
