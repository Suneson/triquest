// battle-pass.js: the monthly battle pass (2 Dec 2026). Pure.
//
// A pass is a calendar month (skin month n = calendar month n, js/core/skins.js). Everyone climbs the same track:
// every workout's XP that month is pass XP, LEVEL_XP a level, LEVELS levels. Each level has a FREE reward (the
// blue plate, everyone) and a PASS reward (the gold plate, only for those who bought the month's pass). Buying
// the pass also gives the month's skin at once: the man or the woman, the buyer's pick (pickPass in skins.js).
//
// Reward kinds (REWARD_KINDS): what each one pays and its icon. Kinds with `art: null` have no icon yet:
// PromptQueue Prompts/battle-pass-reward-icons.csv makes them (tools/cut-battle-pass.py cuts them in), and the
// screen shows a plain stand-in until then. Nothing here pays anything: claiming waits on the server.

export const LEVELS = 30;
export const LEVEL_XP = 150;   // a regular (~1,180 XP a week) finishes the track in about four weeks

const BP = 'icons/battle-pass/rewards/';
export const REWARD_KINDS = {
  coins: { art: 'icons/Pixelart/GEAR/coin.png' },
  carbs: { art: 'icons/Gels/ui-carbs.webp' },
  medals: { art: 'icons/UI/currency/medal.webp' },
  'pb-token': { art: 'icons/UI/currency/pb-token.webp' },
  chest: { art: (tier) => `icons/AnimatedRewards/still/${tier[0].toUpperCase()}${tier.slice(1)}.webp` },
  bottle: { art: (id) => `icons/Bottles/${id}-s.webp` },
  // new: icons from battle-pass-reward-icons.csv
  'xp-boost': { art: `${BP}xp-boost.webp` },          // double workout XP for 24 hours
  'builder-rush': { art: `${BP}builder-rush.webp` },  // finishes a builder's job now
  'coffee-voucher': { art: `${BP}coffee-voucher.webp` },   // one free coffee for a builder at the coffee shop
  'gel-pack': { art: `${BP}gel-pack.webp` },          // three ready gels for your next workouts
  'kit-token': { art: `${BP}kit-token.webp` },        // 25% off one outfit in the kit shop
  frame: { art: (m) => `${BP}frame-${m}.webp` },      // the month's profile frame
  emote: { art: (m) => `${BP}emote-${m}.webp` },      // the month's emote for your character
  banner: { art: (m) => `${BP}banner-${m}.webp` },    // the month's club-room banner
  decor: { art: (m) => `${BP}decor-${m}.webp` },      // the month's base decoration (a placeable item)
};

// The track, level 1 to 30: [free, pass]. Each reward: { kind, n?, of? }. `of` is the chest tier, bottle id,
// or (for the month's own things) filled in with the month by trackFor.
const F = (kind, n = 1, of) => ({ kind, n, of });
const TRACK = [
  [F('coins', 100), F('coins', 300)],
  [F('carbs', 40), F('chest', 1, 'rare')],
  [F('chest', 1, 'common'), F('xp-boost')],
  [F('coins', 120), F('medals', 10)],
  [F('bottle', 1, 'recovery-mix'), F('emote')],
  [F('carbs', 50), F('coins', 400)],
  [F('coins', 140), F('builder-rush')],
  [F('chest', 1, 'common'), F('coffee-voucher', 2)],
  [F('pb-token'), F('carbs', 150)],
  [F('coins', 160), F('frame')],
  [F('carbs', 60), F('chest', 1, 'rare')],
  [F('bottle', 1, 'build-brew'), F('medals', 15)],
  [F('coins', 180), F('gel-pack')],
  [F('chest', 1, 'uncommon'), F('coins', 500)],
  [F('xp-boost'), F('banner')],
  [F('carbs', 70), F('bottle', 2, 'electro-surge')],
  [F('coins', 200), F('builder-rush')],
  [F('coffee-voucher'), F('kit-token')],
  [F('chest', 1, 'uncommon'), F('medals', 20)],
  [F('coins', 220), F('chest', 1, 'legendary')],
  [F('carbs', 80), F('coins', 600)],
  [F('bottle', 1, 'chest-charge'), F('xp-boost', 2)],
  [F('pb-token'), F('carbs', 200)],
  [F('coins', 250), F('builder-rush', 2)],
  [F('chest', 1, 'rare'), F('decor')],
  [F('carbs', 90), F('medals', 25)],
  [F('coins', 280), F('bottle', 2, 'vo2-max')],
  [F('gel-pack'), F('coins', 800)],
  [F('medals', 5), F('chest', 1, 'legendary')],
  [F('chest', 1, 'rare'), F('chest', 1, 'mythic')],
];

const MONTHLY = new Set(['frame', 'emote', 'banner', 'decor']);

/** The month's track: [{ level, free, pass }], the month's own rewards carrying its key (e.g. 'gingerbread'). */
export function trackFor(monthKey) {
  const fill = (r) => (MONTHLY.has(r.kind) ? { ...r, of: monthKey } : r);
  return TRACK.map(([free, pass], i) => ({ level: i + 1, free: fill(free), pass: fill(pass) }));
}

/** A reward's icon path, or null when it has none yet. */
export function rewardArt(r) {
  const k = REWARD_KINDS[r.kind];
  if (!k) return null;
  return typeof k.art === 'function' ? k.art(r.of) : k.art;
}

/** Where `xp` this month puts you: { level (0-30), into (XP into the next level), need, done }. */
export function passLevel(xp) {
  const x = Math.max(0, Math.floor(xp || 0));
  const level = Math.min(LEVELS, Math.floor(x / LEVEL_XP));
  const done = level >= LEVELS;
  return { level, into: done ? LEVEL_XP : x - level * LEVEL_XP, need: LEVEL_XP, done };
}

/**
 * The pass running at a moment: { cal (1-12), month (the skins' month, 1-24), ends (ms) }. The first year
 * (Dec 2026 - Nov 2027) is skin months 1-12 by calendar month, the second year 13-24, then round again.
 */
export function passMonthAt(ms) {
  const d = new Date(ms);
  const cal = d.getUTCMonth() + 1;
  const index = Math.max(0, (d.getUTCFullYear() - 2026) * 12 + cal - 12);   // Dec 2026 = 0
  const month = cal + (Math.floor(index / 12) % 2 ? 12 : 0);
  return { cal, month, ends: Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) };
}

/** Totals of a track side, for the "what's in it" line: { coins, carbs, medals, chests }. */
export function sideTotals(track, side) {
  const t = { coins: 0, carbs: 0, medals: 0, chests: 0 };
  for (const row of track) {
    const r = row[side];
    if (r.kind === 'chest') t.chests += r.n; else if (r.kind in t) t[r.kind] += r.n;
  }
  return t;
}
