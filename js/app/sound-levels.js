// sound-levels.js: the game settings every sound asks (game-settings.js changes them; synced with the account).
//   music, musicVol   the village's, the gel stand's and the coffee shop's music
//   sound, sfxVol     the game's sound effects
//   restSound         the rest timer's beeps in the gym: they stay on with the effects turned down
// A setting nobody has touched follows the old Sound switch (and the gel stand's old music switch).
import { getSettings } from './store.js';

const s = () => getSettings() || {};
const level = (v) => Math.max(0, Math.min(100, v ?? 100)) / 100;

export const musicOn = () => s().music ?? (!!s().sound && s().gelMusic !== false);
export const musicLevel = () => (musicOn() ? level(s().musicVol) : 0);
export const sfxLevel = () => (s().sound ? level(s().sfxVol) : 0);
export const soundOn = () => sfxLevel() > 0;
export const restOn = () => s().restSound ?? !!s().sound;

// iPhone: play along with the athlete's own music instead of stopping it, and keep to the silent switch
try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* older iOS */ }
