// showcase-state.js: the bosses' trophies you've won, and the ones on your showcase (showcase.js).
// Won: boss_trophies() (0074), fetched once a session. On show: settings.showcase, which visitors get with your base
// (base_view, 0074). Admins and the demo have every trophy, to try the showcase out.

import { client, currentUser } from './auth.js';
import { isDemo } from './demo.js';
import { isChestAdmin } from './chests-state.js';
import { visiting, guestSetting } from './visit-state.js';
import { BOSS_TROPHIES, shownOn, isTrophy } from '../core/showcase.js';
import * as store from './store.js';

let won = null; let asked = false;
const changed = () => document.dispatchEvent(new CustomEvent('builds-changed'));

/** The trophies you've won (the ones with a picture), loading them the first time. */
export function trophiesWon() {
  if (isDemo() || isChestAdmin()) return [`gold-${BOSS_TROPHIES[3]}`, `cup1-${BOSS_TROPHIES[3]}`, `chrome-${BOSS_TROPHIES[1]}`, ...BOSS_TROPHIES];
  if (!asked && currentUser()) {
    asked = true;
    client().then((c) => c.rpc('boss_trophies')).then(({ data, error }) => {
      if (error) throw error;
      won = (data || []).filter(isTrophy); changed();
    }).catch(() => { asked = false; });
  }
  return won || [];
}

/** The trophies standing on a showcase of level `n`: the host's when visiting, else yours that you still have. */
export function showcaseShown(n) {
  if (visiting()) { const g = (guestSetting('showcase') || []).filter(isTrophy); return shownOn(g, g, n); }
  return shownOn(store.getSettings().showcase, trophiesWon(), n);
}
export function setShowcase(list) { store.setSetting('showcase', list); changed(); }
