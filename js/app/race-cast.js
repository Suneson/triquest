// race-cast.js: the people, pictures and numbers of a club race, shared by its screen (race-view.js), its box
// (race-box.js), its intro (race-intro.js), its 3D replay (race-replay.js) and the 1v1's road (duel-road.js).

import { esc } from './ui.js';
import { t, fmtNum } from '../core/i18n.js';
import { crestArt } from '../core/clubs.js';
import { BOSSES } from '../core/bosses.js';
import { SKINS } from '../core/skins.js';
import { ALL_OUTFITS, modelFor, clipsFor, gearFor, hairOf, skinTint, eyeColour, normaliseLook } from '../core/wardrobe.js';

export const ART = 'icons/UI/bluff';
export const COIN = '<img src="icons/Pixelart/GEAR/coin.png" width="64" height="64" alt="">';
const ITEM = { banana: `${ART}/banana.webp`, gel: 'icons/Gels/gel-race.webp' };
/** A card's picture, and its small mark on a racer's row. */
export const cardArt = (k) => `${ART}/cards/${k === 'relic' ? 'lantern' : k}.webp`;
export const markArt = (k) => ITEM[k] || cardArt(k);
export const sportArt = (s) => `icons/UI/ranked/sport-${s}.webp`;
export const pic = (src, cls = '', alt = '') => `<img src="${src}" class="${cls}" alt="${esc(alt)}" width="96" height="96" draggable="false">`;

const ALL = [...ALL_OUTFITS, ...SKINS.map((s) => s.id)];
export const bossOf = (key) => (String(key).startsWith('bot:') ? BOSSES.find((b) => b.id === key.slice(4)) : null);
export const nameOf = (p, me) => (p.key === me ? t('bl.you') : bossOf(p.key)?.name || p.name || t('bl.someone'));
export const short = (n) => String(n).split(' ')[0];
export const bodyOf = (p) => bossOf(p.key)?.body || (/female/.test(clipsFor(normaliseLook(p.look, ALL))) ? 'female' : 'male');

/** A player as spawnChar wants them. Someone else's look is checked like a saved one. */
export function charOf(p, sport) {
  const boss = bossOf(p.key);
  if (boss) return { model: boss.model, clips: boss.clips };
  const look = normaliseLook(p.look, ALL);
  if (look.outfit === 'base' && !look.premium) look.outfit = 'tracksuit';   // nobody races undressed
  look.gear = { ...look.gear, shoes: sport === 'swim' ? null : look.gear?.shoes || 'shoe-runner' };   // or barefoot, out of the water
  return { model: modelFor(look, ALL), clips: clipsFor(look), gear: gearFor(look, ALL), hair: hairOf(look),
    uniforms: { uSkin: { value: skinTint(look.skin) }, uEye: { value: eyeColour(look.eyes) } } };
}

export const teamName = (x) => (x.bots ? t('bl.bosses') : x.club?.name || t('bl.club'));
export const teamArt = (x) => (x.bots ? 'icons/UI/battle/tab-pve.webp' : crestArt(x.club?.crest));
/** "13 km", "2.5 km", or "40 pts" in a race from before version 3. */
export const amt = (n, sport) => `${fmtNum(Math.round(Number(n || 0) * 10) / 10)} ${t(sport === 'pts' ? 'bl.unit.pts' : 'bl.unit.km')}`;
/** What a race is scored in: its sports in race order, or ['pts']. */
export const sportsOf = (race) => ['swim', 'bike', 'run', 'pts'].filter((s) => race.teams[0].sports?.[s]);
