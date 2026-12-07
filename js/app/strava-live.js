// strava-live.js: your own older Strava workouts, read from Strava again when you look at them.
//
// Strava data may be kept for 7 days (API policy 6.2, docs/STRAVA-AUDIT.md). After that the server keeps what a
// workout earned in the game (`kept`) and deletes the rest. When one of those is on screen its day is asked for
// again (the strava-history Edge Function) and held here, in memory, until the app closes. Nothing is stored.

import { SYNC_ENABLED, functionsBaseUrl } from './config.js';
import { client, currentUser } from './auth.js';
import { addDays } from '../core/dates.js';
import { DISCIPLINES } from '../core/disciplines.js';

const live = new Map();    // workout id -> { name, actual }
const asked = new Set();   // days asked for since the app opened

/** A workout as it's shown: with Strava's details when they're here, `faded` while they aren't. */
export function shown(w) {
  if (!w?.kept) return w;
  const s = live.get(w.id);
  const title = w.title || s?.name || (DISCIPLINES[w.type] || DISCIPLINES.other).label;
  if (!s) return { ...w, title, faded: true };
  return { ...w, title, actual: s.actual, durationMin: s.actual.durationMin || 0, metrics: { ...w.metrics, distanceKm: s.actual.distanceKm ?? '' }, live: true };
}

/** Ask Strava for the days of these workouts; `done()` runs when something came. */
export async function askStrava(list, done) {
  if (!SYNC_ENABLED || !currentUser?.() || navigator.onLine === false) return;
  const days = [...new Set(list.filter((w) => w?.kept?.h && !live.has(w.id) && !asked.has(w.date)).map((w) => w.date))].sort();
  if (!days.length) return;
  const to = days[days.length - 1];
  const from = days[0] < addDays(to, -31) ? addDays(to, -31) : days[0];
  days.filter((d) => d >= from).forEach((d) => asked.add(d));
  try {
    const { data: { session } } = await (await client()).auth.getSession();
    if (!session) return;
    const res = await fetch(`${functionsBaseUrl()}/strava-history`, {
      method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to }),
    });
    if (!res.ok) return;   // not connected, or Strava is busy: the XP still shows
    const { workouts } = await res.json();
    for (const [id, s] of Object.entries(workouts || {})) live.set(id, s);
    if (Object.keys(workouts || {}).length) done?.();
  } catch { /* offline */ }
}

/** Disconnected: what was read goes too. */
export function forgetLive() { live.clear(); asked.clear(); }
