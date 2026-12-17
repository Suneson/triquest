// emote-state.js: which emotes you own and buying one (0097 buy_emote). Wave is free. The demo keeps its own list.

import { client, currentUser } from './auth.js';
import { SYNC_ENABLED } from './config.js';
import { isDemo } from './demo.js';
import { gearState, refreshGear, demoCredit, walletNow } from './gear-state.js';
import { emoteById, emoteGearId, ownedEmotes } from '../core/emotes.js';
import * as store from './store.js';

let demoOwned = [emoteGearId('clap')];
const online = () => SYNC_ENABLED && !!currentUser()?.id;

/** The emote ids you can play now. */
export function myEmotes() {
  return ownedEmotes(isDemo() ? demoOwned : (gearState().inventory || []).map((r) => r.item_id));
}
export const ownsEmote = (id) => myEmotes().includes(id);

/** Buy one with coins. Throws with a `gear:` code. */
export async function buyEmote(id) {
  const e = emoteById(id);
  if (!e || !e.cost) throw new Error('gear:unknown_item');
  if (ownsEmote(id)) throw new Error('gear:owned');
  if (isDemo()) {
    if (walletNow(store.getWorkouts()).coins < e.cost) throw new Error('gear:insufficient');
    demoCredit(-e.cost, 0); demoOwned = [...demoOwned, emoteGearId(id)]; return;
  }
  if (!online()) throw new Error('gear:not_signed_in');
  const c = await client();
  const { error } = await c.rpc('buy_emote', { p_id: id });
  if (error) throw error;
  await refreshGear();
}
