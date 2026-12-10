// presence.js: who has the app open right now. One Realtime presence channel, no tables: each signed-in athlete is in
// it, keyed by their id, while the app is in front (it leaves when it goes to the back, and comes back). A green dot
// then shows by friends and club members who are on (data-online-uid on their row). Anyone can turn it off in the
// game settings ("Show when I'm online"): they still see others, nobody sees them.
// ?demo=1: a few made-up friends and members are on.

import { client, currentUser } from './auth.js';
import { isDemo } from './demo.js';
import * as store from './store.js';

let channel = null; let on = new Set(); let tracking = false;
const listeners = new Set();
if (isDemo()) on = new Set(['d-08', 'd-04', 'd-12']);

/** Is this athlete on now? */
export const isOnline = (uid) => !!uid && on.has(String(uid));
/** How many are on, of these ids. */
export const onlineOf = (ids = []) => ids.filter(isOnline).length;
export const onPresence = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
/** Whether you show as on (the game settings' switch; on unless turned off). */
export const showingOnline = () => store.getSettings().showOnline !== false;

/** Put the dots right on every row that has one, wherever it is. */
function paint() {
  if (typeof document === 'undefined') return;
  for (const el of document.querySelectorAll('[data-online-uid]')) el.classList.toggle('is-online', isOnline(el.dataset.onlineUid));
  for (const fn of listeners) { try { fn(on); } catch { /* a listener's own trouble */ } }
}
/** The class for a row that's just being drawn. */
export const onlineClass = (uid) => (isOnline(uid) ? ' is-online' : '');

async function track() {
  if (!channel) return;
  const want = showingOnline() && document.visibilityState !== 'hidden';
  if (want === tracking) return;
  tracking = want;
  try { if (want) await channel.track({ at: new Date().toISOString() }); else await channel.untrack(); } catch { tracking = !want; }
}
const vis = () => { track(); };

export async function startPresence() {
  if (channel) return;
  if (isDemo()) { on = new Set(['d-08', 'd-04', 'd-12']); paint(); return; }
  const me = currentUser(); if (!me) return;
  const c = await client(); if (!c || channel) return;
  channel = c.channel('online', { config: { presence: { key: String(me.id) } } })
    .on('presence', { event: 'sync' }, () => {
      const st = channel?.presenceState() || {};
      on = new Set(Object.keys(st).filter((k) => k !== String(me.id) || showingOnline()));
      paint();
    })
    .subscribe((status) => { if (status === 'SUBSCRIBED') { tracking = false; track(); } });
  document.addEventListener('visibilitychange', vis);
}

export async function stopPresence() {
  document.removeEventListener('visibilitychange', vis);
  const ch = channel; channel = null; tracking = false; on = new Set(); paint();
  if (ch) { try { await ch.untrack(); } catch { /* gone already */ } (await client())?.removeChannel(ch); }
}

/** The settings switch: show (or stop showing) that you're on. */
export function setShowOnline(v) { store.setSetting('showOnline', !!v); track(); }
