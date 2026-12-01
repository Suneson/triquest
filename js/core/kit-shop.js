// kit-shop.js: the kit shop's rules (js/app/kit-shop-view.js, supabase/migrations/0045_kit_shop.sql).
//
// Every outfit sold for coins (js/core/wardrobe.js kind 'shop') sits in one of five sections, by sport
// and colour: cycling yellow, running red, gym purple, swimming blue, casual white. Each day (UTC) the
// shop shows 4 outfits per section that fit your body; the server picks them (kit_shop_today), so
// everyone sees the same shelves, and buy_outfit() only sells what is on today's shelf.
// Earning is capped at 120 coins a day from training, so the kit is dear: a casual piece is about
// two weeks of training, a standout one a month.

import { KIT_LAUNCH, KIT_PER_WAVE, waveOf, waveDay, isOut, revealAll } from './releases.js';
import { OUTFITS, STARTER } from './wardrobe.js';

export const SECTIONS = [
  { id: 'cycling', colour: '#E8B931' },
  { id: 'running', colour: '#D9443B' },
  { id: 'gym', colour: '#7B4FD0' },
  { id: 'swimming', colour: '#2F86D6' },
  { id: 'casual', colour: '#E9ECF2' },
];
export const PER_SECTION = 4;
export const PRICES = { casual: 1500, sport: 2500, standout: 4000 };

// which section each sport outfit is in (the same map as PromptQueue Prompts/make-kit-shop.py; the rest are casual)
const SPORT = {
  cycling: 'road-racer road-kit chevron-kit winter-cycling mtb-kit sprint-skinsuit grand-tour-leader climber-polka '
    + 'aero-skinsuit gravel-kit national-champ rain-cape-kit track-pursuit retro-wool',
  running: 'distance race-singlet trail-kit winter-run teal-tempo rain-shell-run track-singlet marathon-mesh teal-singlet diamond-tank',
  gym: 'iron-gym heavy-day gym-tank-shorts compression-set lifting-singlet cutoff-hoodie red-training navy-training',
  swimming: 'swim-jammers race-swimsuit rash-guard tri-wetsuit swim-parka sprint-jammers swim-brief-classic '
    + 'open-water-sleeveless swim-deck-hoodie lifeguard water-polo coastal-rash tri-suit-navy tri-suit-tropic ironman-finisher',
};
const SECTION_OF = Object.fromEntries(Object.entries(SPORT).flatMap(([s, ids]) => ids.split(' ').map((id) => [id, s])));
/** The showpieces: the race kits of the greats, and the dressiest casual wear. */
export const STANDOUT = new Set(['grand-tour-leader', 'national-champ', 'aero-skinsuit', 'sprint-skinsuit', 'climber-polka',
  'ironman-finisher', 'tri-wetsuit', 'tri-suit-tropic', 'marathon-mesh', 'white-gold', 'long-coat', 'varsity-jacket',
  'leather-camo', 'club-blazer', 'club-blazer-skirt']);

export const sectionOf = (id) => SECTION_OF[id] || 'casual';
export const priceOf = (id) => (STANDOUT.has(id) ? PRICES.standout : sectionOf(id) === 'casual' ? PRICES.casual : PRICES.sport);

/**
 * Everything the shop sells: { id, section, bodies, cost, wave, releaseOn }, in wardrobe order. `wave` is when it
 * comes out (releases.js): per section, the everyday ones in wardrobe order, then the standout ones.
 */
const BASE = OUTFITS
  .filter((o) => o.kind === 'shop' && !STARTER.includes(o.id) && Object.keys(o.models).length)
  .map((o) => ({ id: o.id, section: sectionOf(o.id), bodies: Object.keys(o.models).sort(), cost: priceOf(o.id) }));
const WAVE = new Map();
for (const sec of SECTIONS.map((x) => x.id)) {
  const line = [...BASE.filter((k) => k.section === sec && !STANDOUT.has(k.id)), ...BASE.filter((k) => k.section === sec && STANDOUT.has(k.id))];
  line.forEach((k, i) => WAVE.set(k.id, waveOf(i, KIT_LAUNCH[sec], KIT_PER_WAVE[sec])));
}
export const KIT_SHOP = BASE.map((k) => ({ ...k, wave: WAVE.get(k.id), releaseOn: waveDay(WAVE.get(k.id)) }));

/** The outfits out on `day` (all of them with ?reveal=all). */
export const kitOut = (day) => KIT_SHOP.filter((k) => revealAll() || isOut(k.wave, day));

export const kitById = (id) => KIT_SHOP.find((k) => k.id === id) || null;

/** The shop's day: 'YYYY-MM-DD' in UTC, the same for everyone. */
export const kitDay = (ms = Date.now()) => new Date(ms).toISOString().slice(0, 10);
/** When today's shelves turn over (ms): the next midnight UTC. */
export const nextTurn = (ms = Date.now()) => { const d = new Date(ms); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1); };

/** The shelf as the server sends it ([{ id, section, cost }]), sorted into the sections, 4 each at most. */
export function shelves(items = []) {
  return SECTIONS.map((s) => ({ ...s, items: items.filter((i) => i.section === s.id).slice(0, PER_SECTION) }));
}

// a small string hash (FNV-1a), for the demo's own shelf: the live shelf is the server's
const fnv = (str) => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
/** The demo's shelf for this body and day, picked like the server does (4 per section that fit the body). */
export function demoShelf(body, day = kitDay()) {
  return SECTIONS.flatMap((s) => kitOut(day)
    .filter((k) => k.section === s.id && k.bodies.includes(body))
    .sort((a, b) => fnv(`${day}:${a.id}`) - fnv(`${day}:${b.id}`))
    .slice(0, PER_SECTION)
    .map(({ id, section, cost }) => ({ id, section, cost })));
}
