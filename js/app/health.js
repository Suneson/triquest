// health.js: Apple Health (iPhone) and Health Connect (Android): connect, and bring new workouts in when the app opens.
// Only in the phone apps (native.js). Health data goes to our own server and nowhere else.

import { native, platform, isNative } from '../core/native.js';
import { healthRows, HEALTH } from '../core/health.js';
import { t } from '../core/i18n.js';
import { client, currentUser } from './auth.js';
import * as store from './store.js';

const KEY = 'sv-health';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } };
const mine = () => { const s = read(); return s.user && s.user === currentUser()?.id ? s : {}; };

export const healthOffered = () => isNative();
export const healthOn = () => isNative() && !!mine().on;
/** 'Apple Health' or 'Health Connect': the names of the apps, the same in every language. */
export const healthName = () => (t(platform() === 'android' ? 'health.android' : 'health.ios'));

/** Ask the phone for permission, then bring in the last week. */
export async function connectHealth() {
  const a = await native('Health', 'isAvailable');
  if (!a?.available) throw Object.assign(new Error(a?.reason || 'unavailable'), { code: 'unavailable' });
  await native('Health', 'requestAuthorization', { read: ['workouts', 'distance', 'calories'], write: [] });
  write({ user: currentUser()?.id, on: true, sent: [] });
  return syncHealth({ force: true });
}
/** Stop reading. What already came in stays in the journal. */
export function disconnectHealth() { write({}); }

let busy = null; let last = 0;
/** New recordings to the server: { link, insert, skip }. At most every few minutes unless `force`. */
export function syncHealth({ force = false } = {}) {
  if (!healthOn() || !currentUser()) return Promise.resolve(null);
  if (busy) return busy;
  if (!force && Date.now() - last < 4 * 60e3) return Promise.resolve(null);
  busy = run().finally(() => { busy = null; });
  return busy;
}

async function run() {
  last = Date.now();
  const list = []; let anchor;
  do {
    const r = await native('Health', 'queryWorkouts', { startDate: new Date(Date.now() - HEALTH.days * 864e5).toISOString(), endDate: new Date().toISOString(), limit: 50, ascending: false, ...(anchor ? { anchor } : {}) });
    list.push(...(r?.workouts || [])); anchor = r?.anchor;
  } while (anchor && list.length < 200);
  const s = mine(); const rows = healthRows(list, s.sent || []);
  if (!rows.length) return { link: 0, insert: 0, skip: 0 };
  const { data, error } = await (await client()).rpc('health_import', { p_rows: rows });
  if (error) throw error;
  write({ ...mine(), user: currentUser()?.id, on: true, sent: [...(s.sent || []), ...rows.map((r) => r.id)].slice(-300) });
  if (data?.link || data?.insert) {
    await store.refresh();
    import('./chests-state.js').then((m) => m.refreshChests()).catch(() => {});
    import('./gear-state.js').then((m) => m.refreshGear()).catch(() => {});
  }
  return data;
}
