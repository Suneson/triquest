// scenery.js: the scenery round the gym and the club room, chosen on the statue ("Change scenery"). Pure.
//
// Every scenery is painted on the same layout, so the floor, the doors, the road and the buildings' tap areas are the
// same in all of them: only the pictures change (`skins` in ville-art.js and club-art.js). The ruins and empty plots
// belong to the Ville: the others show every building standing, and a tap on one that isn't built still offers to build it.

import { VILLE } from './ville-art.js';
import { CLUB } from './club-art.js';

export const SCENERIES = ['ville', 'greek'];
let now = 'ville';
export const scenery = () => now;
export const setScenery = (id) => { now = SCENERIES.includes(id) ? id : 'ville'; };

const made = {};
const pick = (name, art) => (made[`${name}-${now}`] ||= { ...art, ...art.skins[now] });
/** The town round the gym, and the club room, in the scenery chosen. */
export const townArt = () => pick('town', VILLE);
export const clubArt = () => pick('club', CLUB);
