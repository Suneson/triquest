// strava-client.js — frontend Strava controls. The OAuth secret never touches
// the browser; we only build the authorize URL (public client id) and call the
// Edge Functions, passing the user's Supabase JWT.

import { client } from './auth.js';
import { CONFIG, functionsBaseUrl } from './config.js';
import { openOutside } from '../core/native.js';
import { t } from '../core/i18n.js';

async function session() {
  const c = await client();
  const { data: { session } } = await c.auth.getSession();
  if (!session) throw new Error(t('misc.signInFirst'));
  return session;
}

/** Token-free connection status (via the strava_status RPC). */
export async function stravaStatus() {
  const c = await client();
  const { data, error } = await c.rpc('strava_status');
  if (error) return { connected: false };
  return Array.isArray(data) ? (data[0] || { connected: false }) : data;
}

/** Kick off the Strava OAuth flow (redirects away). Only from the consent screen (privacy-view.js). */
export async function connectStrava() {
  await session();
  // a one-time code for this sign-in; asking for it records that you agreed to the consent screen (0059)
  const { data: code, error } = await (await client()).rpc('strava_begin');
  if (error) throw error;
  const url = new URL('https://www.strava.com/oauth/authorize');
  url.searchParams.set('client_id', CONFIG.stravaClientId);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('redirect_uri', `${functionsBaseUrl()}/strava-callback`);
  url.searchParams.set('approval_prompt', 'auto');
  url.searchParams.set('scope', 'activity:read_all');
  url.searchParams.set('state', code);
  await openOutside(url.toString());
}

/** Pull recent activities through the polling Edge Function. */
export async function syncNow() {
  const s = await session();
  const res = await fetch(`${functionsBaseUrl()}/strava-sync`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${s.access_token}` },
  });
  if (!res.ok) throw new Error(t('misc.syncFailed', { status: res.status }));
  const out = await res.json();
  // a new activity may have used up a waiting gel: read the fuel again
  import('./gear-state.js').then((m) => m.refreshGear()).catch(() => {});
  // …and may have won a feat (the sync already asked the server to award it)
  import('./feats-state.js').then((m) => m.refreshFeats()).catch(() => {});
  // …and has left a reward chest (the server makes it when asked)
  import('./chests-state.js').then((m) => m.refreshChests()).catch(() => {});
  return out;
}

/** Disconnect: Strava takes our access away and the server deletes your Strava data and tokens, keeping what it earned
 *  in the game (the strava-disconnect Edge Function); then your workouts are read again, so this phone's copy loses
 *  the Strava data too. */
export async function disconnectStrava() {
  const s = await session();
  const res = await fetch(`${functionsBaseUrl()}/strava-disconnect`, { method: 'POST', headers: { Authorization: `Bearer ${s.access_token}` } });
  if (!res.ok) throw new Error(t('main.disconnectFailed'));
  (await import('./strava-live.js')).forgetLive();
  const store = await import('./store.js');
  await store.refresh();
}
