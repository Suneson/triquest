// backdrops.js: what a player's lobby (their profile, js/app/lobby-view.js) is made of: the backdrop behind the
// character, the platform it stands on and the banner under its name. Each is free, bought with coins, or unlocked by
// a rank or a boss win. Pure. The server holds the same rules (0084 lobby_rules(); tests/profile-boards.test.js).

import { t } from './i18n.js';
import { CLUB_RANKS } from './club-rank.js';

// name is a getter, so it reads the language now on
const item = (slot, o) => Object.defineProperty({ slot, ...o }, 'name', { enumerable: true, get: () => t(o.nameKey) });
const backdrop = (id, by, grad, more = {}) => item('backdrop', { id, nameKey: `prof.bd.${id}`, by, art: `icons/Profile/backdrops/${id}.webp`, grad, ...more });

/**
 * `by`: 'free' | 'coins' (`cost`) | 'rank' (`rank`, 0..9 on the Ranks road) | 'boss' (any boss beaten).
 * `art`: a 1080x1920 portrait; until the file is there its `grad` (sky, middle, floor) is drawn.
 */
export const BACKDROPS = [
  backdrop('club-hall', 'free', ['#3E6FC4', '#254A8E', '#16264D']),
  backdrop('track-dawn', 'free', ['#F2B79A', '#7C8FD0', '#2B4A86']),
  backdrop('lockers', 'coins', ['#5E7BA8', '#3B557F', '#1D2E50'], { cost: 600 }),
  backdrop('pool-blue', 'coins', ['#8FD3F4', '#3C9AD6', '#12508F'], { cost: 800 }),
  backdrop('velodrome', 'coins', ['#C9D7EA', '#8D7458', '#3E3440'], { cost: 1000 }),
  backdrop('rain-city', 'coins', ['#6F86A8', '#3D5275', '#1A2742'], { cost: 1200 }),
  backdrop('mountain-pass', 'coins', ['#A9D3FF', '#5F93B8', '#2E5A52'], { cost: 1500 }),
  backdrop('snow-village', 'coins', ['#DCE9F8', '#8FB2D9', '#3F649A'], { cost: 2000 }),
  backdrop('boss-lair', 'boss', ['#6B3A55', '#3A2347', '#160F2B']),
  backdrop('titan-arena', 'rank', ['#8C2F4A', '#4C1B36', '#1B1029'], { rank: 7 }),
  backdrop('moske-hall', 'rank', ['#2F5FB8', '#17356F', '#0B1B3F'], { rank: 8 }),
  backdrop('challenger-peak', 'rank', ['#F4F7FC', '#9DBBE6', '#34558F'], { rank: 8 }),
];

const nn = (i) => String(i + 1).padStart(2, '0');
const ofRank = (slot, i, art) => Object.defineProperty({ slot, id: `rank-${nn(i)}`, by: i ? 'rank' : 'free', rank: i, art }, 'name', { enumerable: true, get: () => CLUB_RANKS[i].name });
/** Each rank's own platform, as on the Ranks road: the first one is everyone's. */
export const PLATFORMS = CLUB_RANKS.map((_, i) => ofRank('platform', i, `icons/UI/ranks/plat-${nn(i)}.webp`));
const ribbon = (id, cost, colours) => item('banner', { id, nameKey: `prof.ribbon.${id}`, by: 'coins', cost, colours });
/** The banner under your name: each rank's, and plain ribbons from the shop (drawn in CSS from `colours`). */
export const BANNERS = [
  ...CLUB_RANKS.map((_, i) => ofRank('banner', i, `icons/UI/ranks/banner-${nn(i)}.webp`)),
  ribbon('sky', 400, ['#8CC4FF', '#3B7BE0']), ribbon('pine', 400, ['#3FA55A', '#1E7A38']),
  ribbon('coral', 400, ['#F07A62', '#C23A28']), ribbon('plum', 400, ['#A070D8', '#5B3A94']),
];
export const LOBBY_SLOTS = { backdrop: BACKDROPS, platform: PLATFORMS, banner: BANNERS };
export const DEFAULT_LOBBY = Object.freeze({ backdrop: 'club-hall', platform: 'rank-01', banner: 'rank-01' });

export const lobbyItem = (slot, id) => LOBBY_SLOTS[slot]?.find((x) => x.id === id) || null;
/** Its id in the gear catalog and your inventory, once bought. */
export const gearIdOf = (x) => `${x.slot}-${x.id}`;
/** Do you have it? `have`: { owned: [gear ids], rank: your highest rank on the road, boss: a boss beaten }. */
export const lobbyOwned = (x, have = {}) => !!x && (x.by === 'free'
  || (x.by === 'coins' && (have.owned || []).includes(gearIdOf(x)))
  || (x.by === 'rank' && Number(have.rank) >= x.rank)
  || (x.by === 'boss' && !!have.boss));
/** A lobby from the server or the device, every slot filled with something that exists. */
export const cleanLobby = (raw) => Object.fromEntries(Object.keys(LOBBY_SLOTS).map((s) => [s, lobbyItem(s, raw?.[s]) ? raw[s] : DEFAULT_LOBBY[s]]));

/** The rules as the server has them (0084 lobby_rules). */
export const lobbyRules = () => Object.fromEntries(Object.entries(LOBBY_SLOTS).map(([s, list]) => [s, Object.fromEntries(list.map((x) =>
  [x.id, { by: x.by, ...(x.by === 'coins' ? { coins: x.cost } : {}), ...(x.by === 'rank' ? { rank: x.rank } : {}) }]))]));
