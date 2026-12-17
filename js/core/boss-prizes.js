// boss-prizes.js: what beating a boss leaves on your shelf (0092_boss_prizes.sql, boss_days_rules().prizes). Pure.
//
// Beat the week's boss with your club and you claim his statue (with his outfit, as before). The month's global board:
// the top 1000 get his pennant, the top 100 his chrome statue and the Top 100 crest, the top 3 his gold statue and a
// cup (gold, silver, bronze by place). Each tier has the ones below it. Statues and cups stand on your showcase.

/** [last place in the tier, what it adds]. Mirrors boss_days_rules() -> 'prizes'. */
export const PRIZES = [[3, ['gold', 'cup']], [100, ['chrome', 'crest']], [1000, ['pennant']]];
/** The prizes for a place on the month's board, best first: cup1..cup3 for the cup. */
export const prizesFor = (place) => (!(place >= 1) ? [] : PRIZES.filter(([n]) => place <= n).flatMap(([, list]) => list.map((k) => (k === 'cup' ? `cup${Math.min(3, place)}` : k))));
/** The picture of a prize: statues by boss, the rest one each. */
export const prizeArt = (kind, boss) => ({
  statue: `icons/Items/boss-trophy-${boss}.webp`, chrome: `icons/UI/rewards/statues/chrome-${boss}.webp`, gold: `icons/UI/rewards/statues/gold-${boss}.webp`,
  cup1: 'icons/UI/rewards/cup-gold.webp', cup2: 'icons/UI/rewards/cup-silver.webp', cup3: 'icons/UI/rewards/cup-bronze.webp', cup: 'icons/UI/rewards/cup-gold.webp',
  crest: 'icons/UI/rewards/crest-100.webp', pennant: 'icons/UI/rewards/pennant.webp',
}[kind] || `icons/Items/boss-trophy-${boss}.webp`);
/** The kinds that stand on a showcase. As a trophy id: the boss alone for his statue, else `<kind>-<boss>`. */
export const STANDS = ['statue', 'gold', 'chrome', 'cup1', 'cup2', 'cup3'];
export const trophyId = (kind, boss) => (kind === 'statue' ? boss : `${kind}-${boss}`);
/** A trophy id back into { kind, boss }. */
export const fromTrophy = (id) => { const m = /^(gold|chrome|cup[123])-(.+)$/.exec(id || ''); return m ? { kind: m[1], boss: m[2] } : { kind: 'statue', boss: id }; };
