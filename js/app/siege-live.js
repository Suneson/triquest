// siege-live.js: the club's real hex board from the server (supabase/migrations/0046_siege.sql), for
// js/app/siege-view.js. Everything here falls back quietly: signed out, in the demo, with no club, off the
// window, or before 0046 is on the server, liveSiege() says why and the screen shows the practice board.

import { client, currentUser } from './auth.js';
import { SYNC_ENABLED } from './config.js';
import { isDemo } from './demo.js';

/**
 * Your club's board this window: the server's siege_state, or { off: why } where why is
 * 'demo' | 'signedOut' | 'noClub' | 'closed' | 'notStarted' (in the window, but the leader hasn't started it:
 * `canStart` says whether you may) | 'waiting' (Club Wars, no club to play yet) | 'server'.
 * `look` (body and outfit) is sent so your club sees you in your outfit.
 */
export async function liveSiege(mode, look) {
  if (isDemo()) return { off: 'demo' };
  if (!SYNC_ENABLED || !currentUser()) return { off: 'signedOut' };
  try {
    const c = await client();
    const { data, error } = await c.rpc('siege_state', { p_mode: mode, p_look: look ? { body: look.body, outfit: look.outfit } : null });
    if (error || !data) return { off: 'server' };
    if (!data.club) return { off: 'noClub' };
    if (!data.live) return data.open ? { off: 'notStarted', canStart: !!data.canStart } : { off: 'closed' };
    if (mode === 'war' && !data.foe) return { off: 'waiting', data };
    return data;
  } catch { return { off: 'server' }; }
}

/** A move or a hit on the server: { data } or { error: the rule it broke, e.g. 'no_moves' }. */
export async function siegeCall(fn, args) {
  try {
    const c = await client();
    const { data, error } = await c.rpc(fn, args);
    if (error) return { error: /siege:(\w+)/.exec(error.message || '')?.[1] || 'server' };
    return { data };
  } catch { return { error: 'server' }; }
}

/** The club's leader or a co-leader starts this window's fight: { data } or { error: 'not_leader' | 'closed' | … }. */
export const startSiege = (mode) => siegeCall('siege_start', { p_mode: mode });
