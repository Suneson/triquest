// skins.js: the premium skins (1 Dec 2026). A skin is a whole character sold as one piece: hair, face, clothes and
// shoes are all part of it and none of it can be changed. Real money only (buying is set up later).
//
//   bp-m  the battle pass, men: one a month for two years (month 1-24)
//   bp-f  the battle pass, women: months 1-12 are the women's side of men 1-12, under the same key. Whoever buys
//         a pass month picks the man or the woman when it starts, and gets only that one (pickPass)
//   xm/xf special skins, sold on their own
//
// The concepts come from PromptQueue Prompts/make-skins.py (Outfits/skins/<group>/<id>); once Tripo and the rig are
// done each lands at models/chars/skins/<id>.glb (skinModel). A skin with `build` has its own body shape and needs
// its own Mixamo pass; the rest fit the base rig. No screen shows skins until the models exist; their shown names
// will be locale keys (skin.<key>).

export const SKINS = [
  {id: 'skin-bp-m-01-frostbite', key: 'frostbite', group: 'bp-m', gender: 'm', month: 1, theme: 'winter', style: 'game'},
  {id: 'skin-bp-m-02-heartbreaker', key: 'heartbreaker', group: 'bp-m', gender: 'm', month: 2, theme: 'Valentine', style: 'game'},
  {id: 'skin-bp-m-03-clover', key: 'clover', group: 'bp-m', gender: 'm', month: 3, theme: 'lucky spring', style: 'game'},
  {id: 'skin-bp-m-04-sprout', key: 'sprout', group: 'bp-m', gender: 'm', month: 4, theme: 'spring bloom', style: 'painted'},
  {id: 'skin-bp-m-05-ronin', key: 'ronin', group: 'bp-m', gender: 'm', month: 5, theme: 'samurai', style: 'anime'},
  {id: 'skin-bp-m-06-surf-patrol', key: 'surf-patrol', group: 'bp-m', gender: 'm', month: 6, theme: 'summer', style: 'game'},
  {id: 'skin-bp-m-07-tiki', key: 'tiki', group: 'bp-m', gender: 'm', month: 7, theme: 'summer', style: 'game', build: true},
  {id: 'skin-bp-m-08-solar-flare', key: 'solar-flare', group: 'bp-m', gender: 'm', month: 8, theme: 'summer', style: 'game'},
  {id: 'skin-bp-m-09-varsity', key: 'varsity', group: 'bp-m', gender: 'm', month: 9, theme: 'back to school', style: 'game'},
  {id: 'skin-bp-m-10-pumpkin-pacer', key: 'pumpkin-pacer', group: 'bp-m', gender: 'm', month: 10, theme: 'Halloween', style: 'game'},
  {id: 'skin-bp-m-11-storm-chaser', key: 'storm-chaser', group: 'bp-m', gender: 'm', month: 11, theme: 'autumn storms', style: 'game'},
  {id: 'skin-bp-m-12-gingerbread', key: 'gingerbread', group: 'bp-m', gender: 'm', month: 12, theme: 'Christmas', style: 'game'},
  {id: 'skin-bp-m-13-aurora', key: 'aurora', group: 'bp-m', gender: 'm', month: 13, theme: 'northern lights', style: 'painted'},
  {id: 'skin-bp-m-14-masquerade', key: 'masquerade', group: 'bp-m', gender: 'm', month: 14, theme: 'carnival', style: 'painted'},
  {id: 'skin-bp-m-15-neon-ninja', key: 'neon-ninja', group: 'bp-m', gender: 'm', month: 15, theme: 'cyber', style: 'anime'},
  {id: 'skin-bp-m-16-bunny-bolt', key: 'bunny-bolt', group: 'bp-m', gender: 'm', month: 16, theme: 'spring', style: 'game'},
  {id: 'skin-bp-m-17-desert-wanderer', key: 'desert-wanderer', group: 'bp-m', gender: 'm', month: 17, theme: 'desert', style: 'painted'},
  {id: 'skin-bp-m-18-shark-bait', key: 'shark-bait', group: 'bp-m', gender: 'm', month: 18, theme: 'summer', style: 'game'},
  {id: 'skin-bp-m-19-sunset-cruiser', key: 'sunset-cruiser', group: 'bp-m', gender: 'm', month: 19, theme: 'summer', style: 'game'},
  {id: 'skin-bp-m-20-reef-guardian', key: 'reef-guardian', group: 'bp-m', gender: 'm', month: 20, theme: 'summer', style: 'painted'},
  {id: 'skin-bp-m-21-rock-golem', key: 'rock-golem', group: 'bp-m', gender: 'm', month: 21, theme: 'stone', style: 'game', build: true},
  {id: 'skin-bp-m-22-bone-sprinter', key: 'bone-sprinter', group: 'bp-m', gender: 'm', month: 22, theme: 'Halloween', style: 'game'},
  {id: 'skin-bp-m-23-space-cadet', key: 'space-cadet', group: 'bp-m', gender: 'm', month: 23, theme: 'space', style: 'game'},
  {id: 'skin-bp-m-24-nutcracker', key: 'nutcracker', group: 'bp-m', gender: 'm', month: 24, theme: 'Christmas', style: 'game'},
  {id: 'skin-bp-f-01-frostbite', key: 'frostbite', group: 'bp-f', gender: 'f', month: 1, theme: 'winter', style: 'game'},
  {id: 'skin-bp-f-02-heartbreaker', key: 'heartbreaker', group: 'bp-f', gender: 'f', month: 2, theme: 'Valentine', style: 'game'},
  {id: 'skin-bp-f-03-clover', key: 'clover', group: 'bp-f', gender: 'f', month: 3, theme: 'lucky spring', style: 'game'},
  {id: 'skin-bp-f-04-sprout', key: 'sprout', group: 'bp-f', gender: 'f', month: 4, theme: 'spring bloom', style: 'painted'},
  {id: 'skin-bp-f-05-ronin', key: 'ronin', group: 'bp-f', gender: 'f', month: 5, theme: 'samurai', style: 'anime'},
  {id: 'skin-bp-f-06-surf-patrol', key: 'surf-patrol', group: 'bp-f', gender: 'f', month: 6, theme: 'summer', style: 'game'},
  {id: 'skin-bp-f-07-tiki', key: 'tiki', group: 'bp-f', gender: 'f', month: 7, theme: 'summer', style: 'game'},
  {id: 'skin-bp-f-08-solar-flare', key: 'solar-flare', group: 'bp-f', gender: 'f', month: 8, theme: 'summer', style: 'game'},
  {id: 'skin-bp-f-09-varsity', key: 'varsity', group: 'bp-f', gender: 'f', month: 9, theme: 'back to school', style: 'game'},
  {id: 'skin-bp-f-10-pumpkin-pacer', key: 'pumpkin-pacer', group: 'bp-f', gender: 'f', month: 10, theme: 'Halloween', style: 'game'},
  {id: 'skin-bp-f-11-storm-chaser', key: 'storm-chaser', group: 'bp-f', gender: 'f', month: 11, theme: 'autumn storms', style: 'game'},
  {id: 'skin-bp-f-12-gingerbread', key: 'gingerbread', group: 'bp-f', gender: 'f', month: 12, theme: 'Christmas', style: 'game'},
  {id: 'skin-xm-01-dragon-knight', key: 'dragon-knight', group: 'xm', gender: 'm', theme: 'dragon', style: 'painted'},
  {id: 'skin-xm-02-mech-pilot', key: 'mech-pilot', group: 'xm', gender: 'm', theme: 'mecha anime', style: 'anime'},
  {id: 'skin-xm-03-magma', key: 'magma', group: 'xm', gender: 'm', theme: 'molten rock', style: 'game', build: true},
  {id: 'skin-xm-04-galaxy', key: 'galaxy', group: 'xm', gender: 'm', theme: 'cosmic', style: 'game'},
  {id: 'skin-xm-05-jackal', key: 'jackal', group: 'xm', gender: 'm', theme: 'ancient desert god', style: 'painted'},
  {id: 'skin-xm-06-wolf', key: 'wolf', group: 'xm', gender: 'm', theme: 'wolf', style: 'game'},
  {id: 'skin-xm-07-corsair', key: 'corsair', group: 'xm', gender: 'm', theme: 'sea captain', style: 'painted'},
  {id: 'skin-xm-08-street-racer', key: 'street-racer', group: 'xm', gender: 'm', theme: 'motor racing', style: 'game'},
  {id: 'skin-xm-09-jungle', key: 'jungle', group: 'xm', gender: 'm', theme: 'living jungle', style: 'painted'},
  {id: 'skin-xm-10-yeti', key: 'yeti', group: 'xm', gender: 'm', theme: 'snow beast', style: 'game', build: true},
  {id: 'skin-xm-11-android', key: 'android', group: 'xm', gender: 'm', theme: 'robot athlete', style: 'game'},
  {id: 'skin-xm-12-phantom', key: 'phantom', group: 'xm', gender: 'm', theme: 'ghost', style: 'game'},
  {id: 'skin-xm-13-gladiator', key: 'gladiator', group: 'xm', gender: 'm', theme: 'arena', style: 'painted'},
  {id: 'skin-xm-14-streetwear', key: 'streetwear', group: 'xm', gender: 'm', theme: 'streetwear', style: 'game'},
  {id: 'skin-xm-15-storm-viking', key: 'storm-viking', group: 'xm', gender: 'm', theme: 'thunder', style: 'painted'},
  {id: 'skin-xf-01-valkyrie', key: 'valkyrie', group: 'xf', gender: 'f', theme: 'sky warrior', style: 'painted'},
  {id: 'skin-xf-02-mermaid', key: 'mermaid', group: 'xf', gender: 'f', theme: 'sea champion', style: 'painted'},
  {id: 'skin-xf-03-kunoichi', key: 'kunoichi', group: 'xf', gender: 'f', theme: 'cyber ninja', style: 'anime'},
  {id: 'skin-xf-04-star-idol', key: 'star-idol', group: 'xf', gender: 'f', theme: 'pop star', style: 'anime'},
  {id: 'skin-xf-05-moon', key: 'moon', group: 'xf', gender: 'f', theme: 'moon', style: 'anime'},
  {id: 'skin-xf-06-lava-empress', key: 'lava-empress', group: 'xf', gender: 'f', theme: 'volcano', style: 'game'},
  {id: 'skin-xf-07-panther', key: 'panther', group: 'xf', gender: 'f', theme: 'secret agent', style: 'game'},
  {id: 'skin-xf-08-kitsune', key: 'kitsune', group: 'xf', gender: 'f', theme: 'fox spirit', style: 'anime'},
  {id: 'skin-xf-09-biker-punk', key: 'biker-punk', group: 'xf', gender: 'f', theme: 'punk', style: 'game'},
  {id: 'skin-xf-10-neon-racer', key: 'neon-racer', group: 'xf', gender: 'f', theme: 'night city', style: 'anime'},
];

const BY_ID = new Map(SKINS.map((s) => [s.id, s]));

/** A skin by id. */
export const skinById = (id) => BY_ID.get(id) || null;

/** Where a skin's rigged model goes. */
export const skinModel = (id) => `models/chars/skins/${id}.glb`;

/** The battle pass's month: the man's skin and, for months 1-12, the woman's (else null). */
export function passMonth(month) {
  const m = SKINS.find((s) => s.group === 'bp-m' && s.month === month) || null;
  const f = SKINS.find((s) => s.group === 'bp-f' && s.month === month) || null;
  return { month, m, f };
}

/** How many months the pass has (the men's side runs longest). */
export const PASS_MONTHS = Math.max(...SKINS.filter((s) => s.group === 'bp-m').map((s) => s.month));

/**
 * The buyer's pick for a pass month: 'm' or 'f'. Returns the skin they get, or null when the pick isn't allowed
 * (no such month, a woman's skin that month doesn't have, or a pick already made: one of the two, never both).
 */
export function pickPass(month, gender, already = null) {
  if (already) return null;
  const { m, f } = passMonth(month);
  if (gender === 'm') return m;
  if (gender === 'f') return f;
  return null;
}

/** True when the two skins are the same month's pair (so owning one rules out the other). */
export const isPair = (a, b) => !!(a && b && a !== b && a.month && a.month === b.month
  && a.group !== b.group && a.group.startsWith('bp-') && b.group.startsWith('bp-'));
