// visit-state.js: looking round another player's base (0070 base_view).
//
// Anyone may look at anyone's base. Friends may also walk round it and recover in its machines, unless the host
// has switched that off for them (friend_perms). While a visit is on, the base is drawn from the host's copy:
// placement-state, gear-state (builds), the floor paint, the walls and the trophies read it from here.

import { client, currentUser } from './auth.js';
import { isDemo } from './demo.js';

let guest = null;   // base_view's answer, while visiting
const listeners = new Set();
const tell = () => { for (const fn of listeners) fn(guest); document.dispatchEvent(new CustomEvent('visit-changed')); };

/** The base you're visiting ({ uid, name, friends, can_walk, can_use, placements, base_items, gear, builds, settings }), or null. */
export const visiting = () => guest;
export const onVisit = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

/** The host's placements, keyed like placement-state's own: { [item]: { room, u, v, face? } } (stashed ones left out). */
export const guestPlacements = () => Object.fromEntries((guest?.placements || []).filter((r) => !r.stashed)
  .map((r) => [r.item_id, { room: r.room, u: r.u, v: r.v, ...(r.face ? { face: r.face } : {}) }]));

/** One of the host's base settings (scenery, floorPaint, walls, trophyDisplay). */
export const guestSetting = (key) => guest?.settings?.[key] ?? null;

/** Fetch a player's base and go there. Throws when it can't be loaded. */
export async function startVisit(uid, name = '') {
  if (isDemo() || !currentUser()) {
    // the demo visits a copy of its own base (there's no one else in it)
    const { savedPlacements, baseItemRows } = await import('./placement-state.js');
    const { myBuilds, myIsland, gearState } = await import('./gear-state.js');
    const store = await import('./store.js');
    const s = store.getSettings();
    guest = { uid, name, friends: true, can_walk: true, can_use: true,
      placements: Object.entries(savedPlacements()).map(([item_id, p]) => ({ item_id, ...p })),
      base_items: baseItemRows(), gear: gearState().inventory, builds: myBuilds(), island: myIsland(),
      settings: { scenery: s.scenery, floorPaint: s.floorPaint, walls: s.walls, trophyDisplay: s.trophyDisplay } };
  } else {
    const c = await client();
    const { data, error } = await c.rpc('base_view', { p_uid: uid });
    if (error) throw error;
    guest = { ...data, name: data?.name || name };
  }
  tell();
  return guest;
}

/** Back home. */
export function endVisit() {
  if (!guest) return;
  guest = null;
  tell();
}

/** The host's switches for a friend (yours, as host). */
export async function setFriendPerms(friend, walk, machines) {
  if (isDemo() || !currentUser()) return;
  const c = await client();
  const { error } = await c.rpc('set_friend_perms', { p_friend: friend, p_walk: !!walk, p_machines: !!machines });
  if (error) throw error;
}

/** Your switches for each friend: { [friend]: { walk, machines } } (no row = both on). */
export async function myFriendPerms() {
  if (isDemo() || !currentUser()) return {};
  const c = await client();
  const me = currentUser()?.id;
  const { data, error } = await c.from('friend_perms').select('friend, walk, machines').eq('owner', me);
  if (error) return {};
  return Object.fromEntries((data || []).map((r) => [r.friend, { walk: r.walk, machines: r.machines }]));
}
