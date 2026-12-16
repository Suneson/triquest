// club-buffs.js: what the club's gel stand and coffee shop sell (0083_club_base.sql). Pure.
//
// You buy one with your own coins and drink it there and then: for its hours every km you do counts a little more in
// races. One gel and one coffee can work at the same time. How much a race adds in the end, and its limit (15%
// against players, 30% against bosses), belongs to the race score; here is only who has what, and until when.
// The server keeps who holds one (race_buffs) and tells a race with race_buff_bp(user, at).

/** The two counters, by the item that stands in the club: the club level that opens it, and how many a week. */
export const COUNTERS = {
  'gel-stand': { kind: 'gel', level: 3, perWeek: 3 },
  'coffee-shop': { kind: 'coffee', level: 5, perWeek: 3 },
};
/** What they sell: bp of km added (100 = +1%), the hours it lasts, its price and the club level that puts it on sale. */
export const BUFFS = [
  { id: 'gel-honey', kind: 'gel', bp: 300, hours: 24, cost: 80, level: 3, art: 'icons/Gels/gel-honey.webp' },
  { id: 'gel-beet', kind: 'gel', bp: 500, hours: 24, cost: 160, level: 6, art: 'icons/Gels/gel-beet.webp' },
  { id: 'gel-race', kind: 'gel', bp: 800, hours: 24, cost: 300, level: 9, art: 'icons/Gels/gel-race.webp' },
  { id: 'coffee-espresso', kind: 'coffee', bp: 200, hours: 12, cost: 50, level: 5, art: 'icons/Coffee/drink-espresso.webp' },
  { id: 'coffee-flat-white', kind: 'coffee', bp: 300, hours: 12, cost: 90, level: 7, art: 'icons/Coffee/drink-flat-white.webp' },
  { id: 'coffee-cold-brew', kind: 'coffee', bp: 500, hours: 12, cost: 180, level: 9, art: 'icons/Coffee/drink-cold-brew.webp' },
];
export const buffById = (id) => BUFFS.find((b) => b.id === id) || null;
export const counterOf = (kind) => Object.keys(COUNTERS).find((id) => COUNTERS[id].kind === kind);

const on = (h, now) => Date.parse(h.from) <= now && now < Date.parse(h.until);
/** What's working at `now`, of the rows { id, kind, bp, from, until }. */
export const working = (held, now) => (held || []).filter((h) => on(h, now));
/** How much they add to a km done at `now`, in bp: the strongest gel and the strongest coffee. */
export function buffBp(held, now) {
  const best = {};
  for (const h of working(held, now)) best[h.kind] = Math.max(best[h.kind] || 0, h.bp);
  return Object.values(best).reduce((n, x) => n + x, 0);
}
/** Why it can't be bought, as the server says it, or null. `week`: how many of its kind you've had this week. */
export function whyNotBuff({ id, level, coins, held, week = 0, now }) {
  const b = buffById(id);
  if (!b) return 'club:unknown_item';
  if (level < b.level) return 'club:level_low';
  if (working(held, now).some((h) => h.kind === b.kind)) return 'club:buff_on';
  if (week >= COUNTERS[counterOf(b.kind)].perWeek) return 'club:buff_week';
  return coins >= b.cost ? null : 'gear:insufficient';
}
/** The rules as the server holds them (club_buff_rules()). */
export const BUFF_RULES = {
  perWeek: Object.fromEntries(Object.values(COUNTERS).map((c) => [c.kind, c.perWeek])),
  items: Object.fromEntries(BUFFS.map(({ id, kind, bp, hours, cost, level }) => [id, { kind, bp, hours, cost, level }])),
};
