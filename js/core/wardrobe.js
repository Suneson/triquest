// wardrobe.js: what a character can wear, and how a look is checked (js/app/wardrobe-view.js).
//
// A look is: a class (endurance only since November 2026: there is no hybrid athlete), a body (male or female, a look only),
// a skin tone, an eye colour, a hair style and colour, one outfit, and one accessory per slot. Outfits are complete sets
// (BUILD-PLAN.md section 2); helmets and shoes give buffs, hats, glasses and watches are looks only.
// There is one male body and one female body (BUILD-PLAN.md section 2, 10 November 2026): the
// class changes your stats, never your shape. Every outfit is listed so you can see what's coming,
// and can't be worn until its two models are in (tools/build-characters.mjs makes them).

import { skinById, skinModel } from './skins.js';

export const CLASSES = ['endurance'];
export const BODY_LOOKS = ['male', 'female'];

const CHARS = 'models/chars';
/** The two bodies (tools/build-characters.mjs): the same for both classes. */
export const BODY_MODELS = {
  male: `${CHARS}/male.glb`,
  female: `${CHARS}/female.glb`,
};
/** Each body's clips: one file drives the body and every outfit made for it. */
export const BODY_CLIPS = {
  male: `${CHARS}/male-clips.glb`,
  female: `${CHARS}/female-clips.glb`,
};
/** The clips every body has (docs/CHARACTERS.md). */
export const CLIPS = ['idle', 'walk', 'run-slow', 'run', 'run-fast', 'swim', 'squat', 'pushup', 'sit', 'taunt1', 'taunt2', 'victory'];
const made = (id) => ({ male: `${CHARS}/${id}-male.glb`, female: `${CHARS}/${id}-female.glb` });
/** An outfit made for some bodies only: the other body doesn't see it in the wardrobe. */
const madeFor = (id, ...bodies) => Object.fromEntries(bodies.map((b) => [b, `${CHARS}/${id}-${b}.glb`]));

/** Skin tones, lightest first. The bodies are painted in the first, the default. */
export const SKIN_TONES = [
  { id: 'fair', hex: '#EEC9B2' },
  { id: 'light', hex: '#E2B393' },
  { id: 'warm', hex: '#D19C76' },
  { id: 'medium', hex: '#B9825C' },
  { id: 'tan', hex: '#9A6644' },
  { id: 'brown', hex: '#7A4C31' },
  { id: 'deep', hex: '#5A3624' },
  { id: 'ebony', hex: '#3F261A' },
];
/** Hair colours: the hair models are painted grey and multiplied by one of these. */
export const HAIR_COLOURS = [
  { id: 'black', hex: '#2A2522' },
  { id: 'dark', hex: '#4A3426' },
  { id: 'brown', hex: '#7A5232' },
  { id: 'auburn', hex: '#8E4A2C' },
  { id: 'blonde', hex: '#D2AE6E' },
  { id: 'platinum', hex: '#E8E0D0' },
];
export const EYE_COLOURS = [
  { id: 'brown', hex: '#6B4226' },
  { id: 'hazel', hex: '#8A6A35' },
  { id: 'amber', hex: '#B07A2A' },
  { id: 'green', hex: '#4E7D47' },
  { id: 'blue', hex: '#3E6FB8' },
  { id: 'grey', hex: '#7D8896' },
];

/**
 * Outfits (BUILD-PLAN.md section 8). `for`: the classes that can wear it. `models`: the made ones,
 * by body (`male`, `female`). `base` is the plain body: everyone has it.
 */
export const OUTFITS = [
  { id: 'base', kind: 'starter', for: CLASSES, models: {} },
  { id: 'tracksuit', kind: 'shop', for: CLASSES, models: made('tracksuit') },
  { id: 'starter-tee', kind: 'shop', for: CLASSES, models: made('starter-tee') },
  { id: 'navy-training', kind: 'shop', for: CLASSES, models: made('navy-training') },
  { id: 'white-gold', kind: 'shop', for: CLASSES, models: made('white-gold') },
  { id: 'blue-half-zip', kind: 'shop', for: CLASSES, models: made('blue-half-zip') },
  { id: 'sky-club', kind: 'shop', for: CLASSES, models: made('sky-club') },
  { id: 'road-racer', kind: 'shop', for: CLASSES, models: made('road-racer') },
  { id: 'distance', kind: 'shop', for: CLASSES, models: made('distance') },
  { id: 'iron-gym', kind: 'shop', for: CLASSES, models: made('iron-gym') },
  // made for the male only so far: the female gets it when hers is made
  { id: 'heavy-day', kind: 'shop', for: CLASSES, models: { male: made('heavy-day').male } },
  { id: 'aero-suit', kind: 'blueprint', for: CLASSES, models: made('aero-suit') },
  { id: 'tri-pro', kind: 'blueprint', for: CLASSES, models: made('tri-pro') },
  { id: 'storm-shell', kind: 'blueprint', for: CLASSES, models: made('storm-shell') },
  { id: 'gold-line', kind: 'blueprint', for: CLASSES, models: made('gold-line') },
  { id: 'marathon-elite', kind: 'blueprint', for: CLASSES, models: made('marathon-elite') },
  { id: 'forge', kind: 'blueprint', for: CLASSES, models: made('forge') },
  { id: 'first-finisher', kind: 'earned', for: CLASSES, models: made('first-finisher') },
  { id: 'streak-keeper', kind: 'earned', for: CLASSES, models: made('streak-keeper') },
  // the bosses' sets: beat the boss (js/core/bosses.js BOSSES `reward`)
  { id: 'blomvelt-set', kind: 'earned', for: CLASSES, models: made('blomvelt-set') },
  { id: 'kipchomba-set', kind: 'earned', for: CLASSES, models: made('kipchomba-set') },
  { id: 'ledrick-set', kind: 'earned', for: CLASSES, models: made('ledrick-set') },
  { id: 'mcintosh-set', kind: 'earned', for: CLASSES, models: made('mcintosh-set') },
  { id: 'pogaro-set', kind: 'earned', for: CLASSES, models: made('pogaro-set') },
  { id: 'barkley-set', kind: 'earned', for: CLASSES, models: made('barkley-set') },
  { id: 'ingebrecht-set', kind: 'earned', for: CLASSES, models: made('ingebrecht-set') },
  { id: 'vanderpool-set', kind: 'earned', for: CLASSES, models: made('vanderpool-set') },
  { id: 'sjoberg-set', kind: 'earned', for: CLASSES, models: made('sjoberg-set') },
  { id: 'iden-set', kind: 'earned', for: CLASSES, models: made('iden-set') },
  { id: 'kipyeko-set', kind: 'earned', for: CLASSES, models: made('kipyeko-set') },
  { id: 'cantador-set', kind: 'earned', for: CLASSES, models: made('cantador-set') },
  { id: 'marchetti-set', kind: 'earned', for: CLASSES, models: made('marchetti-set') },
  { id: 'bellegrand-set', kind: 'earned', for: CLASSES, models: made('bellegrand-set') },
  { id: 'twomey-set', kind: 'earned', for: CLASSES, models: made('twomey-set') },
  { id: 'jornada-set', kind: 'earned', for: CLASSES, models: made('jornada-set') },
  { id: 'vollenberg-set', kind: 'earned', for: CLASSES, models: made('vollenberg-set') },
  { id: 'phelpman-set', kind: 'earned', for: CLASSES, models: made('phelpman-set') },
  { id: 'frodemann-set', kind: 'earned', for: CLASSES, models: made('frodemann-set') },
  { id: 'volt-set', kind: 'earned', for: CLASSES, models: made('volt-set') },
  { id: 'vingeby-set', kind: 'earned', for: CLASSES, models: made('vingeby-set') },
  { id: 'belmar-set', kind: 'earned', for: CLASSES, models: made('belmar-set') },
  { id: 'charlesworth-set', kind: 'earned', for: CLASSES, models: made('charlesworth-set') },
  { id: 'haul-set', kind: 'earned', for: CLASSES, models: made('haul-set') },
  { id: 'vlieten-set', kind: 'earned', for: CLASSES, models: made('vlieten-set') },
  { id: 'gomera-set', kind: 'earned', for: CLASSES, models: made('gomera-set') },
  { id: 'endurano-set', kind: 'earned', for: CLASSES, models: made('endurano-set') },
  { id: 'ruff-set', kind: 'earned', for: CLASSES, models: made('ruff-set') },
  { id: 'brownlow-set', kind: 'earned', for: CLASSES, models: made('brownlow-set') },
  { id: 'mula-set', kind: 'earned', for: CLASSES, models: made('mula-set') },
  { id: 'clan-champion', kind: 'earned', for: CLASSES, models: made('clan-champion') },
  // street and casual wear, 28 Nov 2026
  // ---- CASUAL (tools/add-casual-outfits.py) ----
  { id: 'bomber-cargo', kind: 'shop', for: CLASSES, models: madeFor('bomber-cargo', 'male', 'female') },
  { id: 'diamond-tank', kind: 'shop', for: CLASSES, models: madeFor('diamond-tank', 'male', 'female') },
  { id: 'blue-hoodie', kind: 'shop', for: CLASSES, models: madeFor('blue-hoodie', 'male', 'female') },
  { id: 'teal-singlet', kind: 'shop', for: CLASSES, models: madeFor('teal-singlet', 'male', 'female') },
  { id: 'long-coat', kind: 'shop', for: CLASSES, models: madeFor('long-coat', 'male', 'female') },
  { id: 'moske-tracksuit', kind: 'shop', for: CLASSES, only: true, models: madeFor('moske-tracksuit', 'male') },
  { id: 'leather-camo', kind: 'shop', for: CLASSES, only: true, models: madeFor('leather-camo', 'male') },
  { id: 'green-leather', kind: 'shop', for: CLASSES, only: true, models: madeFor('green-leather', 'male') },
  { id: 'striped-shirt', kind: 'shop', for: CLASSES, only: true, models: madeFor('striped-shirt', 'male') },
  { id: 'stone-set', kind: 'shop', for: CLASSES, only: true, models: madeFor('stone-set', 'male') },
  { id: 'maroon-hoodie', kind: 'shop', for: CLASSES, only: true, models: madeFor('maroon-hoodie', 'male') },
  { id: 'oversized-hoodie-joggers', kind: 'shop', for: CLASSES, models: madeFor('oversized-hoodie-joggers', 'male', 'female') },
  { id: 'skate-tee-cargo', kind: 'shop', for: CLASSES, only: true, models: madeFor('skate-tee-cargo', 'male') },
  { id: 'flannel-layers', kind: 'shop', for: CLASSES, only: true, models: madeFor('flannel-layers', 'male') },
  { id: 'puffer-sweats', kind: 'shop', for: CLASSES, models: madeFor('puffer-sweats', 'male', 'female') },
  { id: 'varsity-jacket', kind: 'shop', for: CLASSES, models: madeFor('varsity-jacket', 'male', 'female') },
  { id: 'coach-jacket-shorts', kind: 'shop', for: CLASSES, only: true, models: madeFor('coach-jacket-shorts', 'male') },
  { id: 'basketball-jersey', kind: 'shop', for: CLASSES, models: madeFor('basketball-jersey', 'male', 'female') },
  { id: 'overalls', kind: 'shop', for: CLASSES, models: madeFor('overalls', 'male', 'female') },
  { id: 'track-jacket-wide', kind: 'shop', for: CLASSES, only: true, models: madeFor('track-jacket-wide', 'male') },
  { id: 'anorak', kind: 'shop', for: CLASSES, only: true, models: madeFor('anorak', 'male') },
  { id: 'knit-sweater-chinos', kind: 'shop', for: CLASSES, only: true, models: madeFor('knit-sweater-chinos', 'male') },
  { id: 'camp-shirt-shorts', kind: 'shop', for: CLASSES, models: madeFor('camp-shirt-shorts', 'male', 'female') },
  { id: 'zip-fleece', kind: 'shop', for: CLASSES, only: true, models: madeFor('zip-fleece', 'male') },
  { id: 'windbreaker-colourblock', kind: 'shop', for: CLASSES, only: true, models: madeFor('windbreaker-colourblock', 'male') },
  { id: 'longsleeve-layer', kind: 'shop', for: CLASSES, only: true, models: madeFor('longsleeve-layer', 'male') },
  { id: 'shacket', kind: 'shop', for: CLASSES, only: true, models: madeFor('shacket', 'male') },
  { id: 'rugby-shirt', kind: 'shop', for: CLASSES, models: madeFor('rugby-shirt', 'male', 'female') },
  { id: 'tie-dye', kind: 'shop', for: CLASSES, only: true, models: madeFor('tie-dye', 'male') },
  { id: 'quarter-zip', kind: 'shop', for: CLASSES, only: true, models: madeFor('quarter-zip', 'male') },
  { id: 'denim-jacket-sweats', kind: 'shop', for: CLASSES, models: madeFor('denim-jacket-sweats', 'male', 'female') },
  { id: 'gilet-layer', kind: 'shop', for: CLASSES, models: madeFor('gilet-layer', 'male', 'female') },
  { id: 'bowling-shirt', kind: 'shop', for: CLASSES, only: true, models: madeFor('bowling-shirt', 'male') },
  { id: 'cropped-hoodie-cargo-shorts', kind: 'shop', for: CLASSES, only: true, models: madeFor('cropped-hoodie-cargo-shorts', 'male') },
  { id: 'graphic-tee-parachute', kind: 'shop', for: CLASSES, models: madeFor('graphic-tee-parachute', 'male', 'female') },
  { id: 'workwear-jacket', kind: 'shop', for: CLASSES, only: true, models: madeFor('workwear-jacket', 'male') },
  { id: 'mesh-jersey-layer', kind: 'shop', for: CLASSES, only: true, models: madeFor('mesh-jersey-layer', 'male') },
  { id: 'hiking-fleece', kind: 'shop', for: CLASSES, only: true, models: madeFor('hiking-fleece', 'male') },
  { id: 'sweater-vest', kind: 'shop', for: CLASSES, only: true, models: madeFor('sweater-vest', 'male') },
  { id: 'full-sweatsuit', kind: 'shop', for: CLASSES, only: true, models: madeFor('full-sweatsuit', 'male') },
  { id: 'kimono-jacket', kind: 'shop', for: CLASSES, only: true, models: madeFor('kimono-jacket', 'male') },
  { id: 'boyfriend-tee-cargo', kind: 'shop', for: CLASSES, only: true, models: madeFor('boyfriend-tee-cargo', 'female') },
  { id: 'flannel-wide-jeans', kind: 'shop', for: CLASSES, only: true, models: madeFor('flannel-wide-jeans', 'female') },
  { id: 'track-set', kind: 'shop', for: CLASSES, only: true, models: madeFor('track-set', 'female') },
  { id: 'knit-sweater-wide', kind: 'shop', for: CLASSES, only: true, models: madeFor('knit-sweater-wide', 'female') },
  { id: 'sherpa-fleece', kind: 'shop', for: CLASSES, only: true, models: madeFor('sherpa-fleece', 'female') },
  { id: 'windbreaker', kind: 'shop', for: CLASSES, only: true, models: madeFor('windbreaker', 'female') },
  { id: 'shacket-hoodie', kind: 'shop', for: CLASSES, only: true, models: madeFor('shacket-hoodie', 'female') },
  { id: 'tie-dye-sweatsuit', kind: 'shop', for: CLASSES, only: true, models: madeFor('tie-dye-sweatsuit', 'female') },
  { id: 'quarter-zip-wide', kind: 'shop', for: CLASSES, only: true, models: madeFor('quarter-zip-wide', 'female') },
  { id: 'anorak-cargo', kind: 'shop', for: CLASSES, only: true, models: madeFor('anorak-cargo', 'female') },
  { id: 'gym-tank-shorts', kind: 'shop', for: CLASSES, models: madeFor('gym-tank-shorts', 'male', 'female') },
  { id: 'compression-set', kind: 'shop', for: CLASSES, models: madeFor('compression-set', 'male', 'female') },
  { id: 'lifting-singlet', kind: 'shop', for: CLASSES, models: madeFor('lifting-singlet', 'male', 'female') },
  { id: 'cutoff-hoodie', kind: 'shop', for: CLASSES, models: madeFor('cutoff-hoodie', 'male', 'female') },
  { id: 'red-training', kind: 'shop', for: CLASSES, models: madeFor('red-training', 'male', 'female') },
  { id: 'swim-jammers', kind: 'shop', for: CLASSES, models: madeFor('swim-jammers', 'male', 'female') },
  { id: 'race-swimsuit', kind: 'shop', for: CLASSES, models: madeFor('race-swimsuit', 'male', 'female') },
  { id: 'rash-guard', kind: 'shop', for: CLASSES, models: madeFor('rash-guard', 'male', 'female') },
  { id: 'tri-wetsuit', kind: 'shop', for: CLASSES, models: madeFor('tri-wetsuit', 'male', 'female') },
  { id: 'swim-parka', kind: 'shop', for: CLASSES, models: madeFor('swim-parka', 'male', 'female') },
  { id: 'road-kit', kind: 'shop', for: CLASSES, models: madeFor('road-kit', 'male', 'female') },
  { id: 'chevron-kit', kind: 'shop', for: CLASSES, models: madeFor('chevron-kit', 'male', 'female') },
  { id: 'winter-cycling', kind: 'shop', for: CLASSES, models: madeFor('winter-cycling', 'male', 'female') },
  { id: 'mtb-kit', kind: 'shop', for: CLASSES, models: madeFor('mtb-kit', 'male', 'female') },
  { id: 'sprint-skinsuit', kind: 'shop', for: CLASSES, models: madeFor('sprint-skinsuit', 'male', 'female') },
  { id: 'race-singlet', kind: 'shop', for: CLASSES, models: madeFor('race-singlet', 'male', 'female') },
  { id: 'trail-kit', kind: 'shop', for: CLASSES, models: madeFor('trail-kit', 'male', 'female') },
  { id: 'winter-run', kind: 'shop', for: CLASSES, models: madeFor('winter-run', 'male', 'female') },
  { id: 'teal-tempo', kind: 'shop', for: CLASSES, models: madeFor('teal-tempo', 'male', 'female') },
  { id: 'rain-shell-run', kind: 'shop', for: CLASSES, models: madeFor('rain-shell-run', 'male', 'female') },
  { id: 'club-blazer', kind: 'shop', for: CLASSES, only: true, models: madeFor('club-blazer', 'male') },
  { id: 'linen-summer', kind: 'shop', for: CLASSES, only: true, models: madeFor('linen-summer', 'male') },
  { id: 'cable-polo', kind: 'shop', for: CLASSES, only: true, models: madeFor('cable-polo', 'male') },
  { id: 'harrington', kind: 'shop', for: CLASSES, only: true, models: madeFor('harrington', 'male') },
  { id: 'club-cardigan', kind: 'shop', for: CLASSES, only: true, models: madeFor('club-cardigan', 'male') },
  { id: 'grand-tour-leader', kind: 'shop', for: CLASSES, models: madeFor('grand-tour-leader', 'male', 'female') },
  { id: 'climber-polka', kind: 'shop', for: CLASSES, only: true, models: madeFor('climber-polka', 'male') },
  { id: 'aero-skinsuit', kind: 'shop', for: CLASSES, only: true, models: madeFor('aero-skinsuit', 'male') },
  { id: 'gravel-kit', kind: 'shop', for: CLASSES, only: true, models: madeFor('gravel-kit', 'male') },
  { id: 'national-champ', kind: 'shop', for: CLASSES, only: true, models: madeFor('national-champ', 'male') },
  { id: 'rain-cape-kit', kind: 'shop', for: CLASSES, only: true, models: madeFor('rain-cape-kit', 'male') },
  { id: 'track-pursuit', kind: 'shop', for: CLASSES, only: true, models: madeFor('track-pursuit', 'male') },
  { id: 'retro-wool', kind: 'shop', for: CLASSES, only: true, models: madeFor('retro-wool', 'male') },
  { id: 'sprint-jammers', kind: 'shop', for: CLASSES, only: true, models: madeFor('sprint-jammers', 'male') },
  { id: 'swim-brief-classic', kind: 'shop', for: CLASSES, only: true, models: madeFor('swim-brief-classic', 'male') },
  { id: 'open-water-sleeveless', kind: 'shop', for: CLASSES, only: true, models: madeFor('open-water-sleeveless', 'male') },
  { id: 'swim-deck-hoodie', kind: 'shop', for: CLASSES, only: true, models: madeFor('swim-deck-hoodie', 'male') },
  { id: 'lifeguard', kind: 'shop', for: CLASSES, only: true, models: madeFor('lifeguard', 'male') },
  { id: 'water-polo', kind: 'shop', for: CLASSES, only: true, models: madeFor('water-polo', 'male') },
  { id: 'coastal-rash', kind: 'shop', for: CLASSES, only: true, models: madeFor('coastal-rash', 'male') },
  { id: 'tri-suit-navy', kind: 'shop', for: CLASSES, only: true, models: madeFor('tri-suit-navy', 'male') },
  { id: 'tri-suit-tropic', kind: 'shop', for: CLASSES, only: true, models: madeFor('tri-suit-tropic', 'male') },
  { id: 'ironman-finisher', kind: 'shop', for: CLASSES, only: true, models: madeFor('ironman-finisher', 'male') },
  { id: 'track-singlet', kind: 'shop', for: CLASSES, only: true, models: madeFor('track-singlet', 'male') },
  { id: 'marathon-mesh', kind: 'shop', for: CLASSES, only: true, models: madeFor('marathon-mesh', 'male') },
  { id: 'club-blazer-skirt', kind: 'shop', for: CLASSES, only: true, models: madeFor('club-blazer-skirt', 'female') },
  { id: 'summer-dress', kind: 'shop', for: CLASSES, only: true, models: madeFor('summer-dress', 'female') },
  { id: 'tennis-dress', kind: 'shop', for: CLASSES, only: true, models: madeFor('tennis-dress', 'female') },
  { id: 'wrap-dress', kind: 'shop', for: CLASSES, only: true, models: madeFor('wrap-dress', 'female') },
  { id: 'knit-dress', kind: 'shop', for: CLASSES, only: true, models: madeFor('knit-dress', 'female') },
  // ---- /CASUAL ----
];

/**
 * Accessory slots, in the order the wardrobe lists them. `buff`: it helps your training. `free`:
 * everyone has every item (hair is part of the look, on the Look tab).
 */
/**
 * The hairstyles, made on each body's own head (tools/hair-on-head.py): hair-m-* for the male,
 * hair-f-* for the female. Their pictures are art/hair/<id>.webp.
 */
export const HAIRSTYLES = [
  ...['fade', 'crew', 'quiff', 'side-part', 'slick-back', 'fringe', 'spiky', 'afro', 'high-top', 'cornrows', 'curly-top', 'waves', 'man-bun', 'mohawk', 'surfer', 'mullet', 'locs', 'twists'].map((s) => `hair-m-${s}`),
  ...['high-pony', 'pixie', 'bob', 'afro-puffs', 'dutch-braids', 'space-buns', 'top-knot', 'curls', 'lob', 'braid-pony'].map((s) => `hair-f-${s}`),
];
export const SLOTS = [
  { id: 'hair', buff: false, free: true, items: HAIRSTYLES },
  { id: 'helmet', buff: true, items: ['helmet-road', 'helmet-aero', 'helmet-blue', 'helmet-gold'] },
  { id: 'shoes', buff: true, items: ['shoe-starter', 'shoe-runner', 'shoe-racer', 'shoe-trail', 'shoe-lifter', 'shoe-trainer', 'shoe-cycling', 'shoe-gold'] },
  { id: 'hat', buff: false, items: ['hat-cap-navy', 'hat-cap-white', 'hat-visor', 'hat-beanie', 'hat-bucket', 'hat-gold'] },
  { id: 'glasses', buff: false, items: ['glasses-sport', 'glasses-blue', 'glasses-gold', 'glasses-casual'] },
  { id: 'watch', buff: false, items: ['watch-basic', 'watch-blue', 'watch-gold'] },
];
/** Accessory models made so far (tools/build-accessories.mjs), by item id. */
export const ACCESSORY_MODELS = Object.fromEntries([
  ...HAIRSTYLES,
  'hair-m-hat', 'hair-f-hat',   // the hair under a hat (HAT_HAIR), never picked
  'helmet-road', 'helmet-aero', 'helmet-blue', 'helmet-gold',
  'shoe-starter', 'shoe-runner', 'shoe-racer', 'shoe-trail', 'shoe-lifter', 'shoe-trainer', 'shoe-cycling', 'shoe-gold',
  'hat-cap-navy', 'hat-cap-white', 'hat-visor', 'hat-beanie', 'hat-bucket', 'hat-gold',
  'glasses-sport', 'glasses-blue', 'glasses-gold', 'glasses-casual',
].map((id) => [id, `models/gear/${id}.glb`]));

/** Hair is made for one body only (hair-m-*, hair-f-*): it is only offered to, and worn by, that body. */
export const hairBody = (item) => (/^hair-m-/.test(item) ? 'male' : /^hair-f-/.test(item) ? 'female' : null);
/** Can this body wear the item? */
export const fitsBody = (item, body) => !hairBody(item) || hairBody(item) === body;

/** What every player has before buying anything: the plain body, the tracksuit and the free trainers. */
export const STARTER = ['base', 'tracksuit', 'shoe-starter'];

export const DEFAULT_LOOK = Object.freeze({
  cls: 'endurance', body: 'male', skin: 'fair', eyes: 'brown', hairColour: 'dark', outfit: 'tracksuit', premium: null,
  gear: Object.freeze({ hair: null, helmet: null, shoes: null, hat: null, glasses: null, watch: null }),
});

const outfitById = (id) => OUTFITS.find((o) => o.id === id) || null;
export const slotOf = (item) => SLOTS.find((s) => s.items.includes(item))?.id || null;

/** Do you have it? `owned`: the item ids in your inventory. */
export const ownsItem = (id, owned = []) => STARTER.includes(id) || owned.includes(id) || !!SLOTS.find((s) => s.free && s.items.includes(id));

/** The model for this outfit on this body, or null when it isn't made yet. */
export function outfitModel(outfitId, look) {
  const o = outfitById(outfitId);
  if (!o) return null;
  if (o.id === 'base') return outfitModel('tracksuit', look);   // the plain body is never shown undressed: the free tracksuit goes on it
  return o.models[look.body] || null;
}

/**
 * Can this look put the outfit on? `owned` | `class` (not for your class) | `locked` (you
 * haven't got it) | `soon` (no model for your body yet).
 */
export function outfitState(outfitId, look, owned = []) {
  const o = outfitById(outfitId);
  if (!o) return 'locked';
  if (!o.for.includes(look.cls)) return 'class';
  if (!ownsItem(o.id, owned)) return 'locked';
  if (!outfitModel(o.id, look)) return 'soon';
  return 'owned';
}

/**
 * While the accessories are being tried out, everyone can wear every one that has a model.
 * Turn this off when they go on sale in the shop.
 */
export const TRY_ALL_ACCESSORIES = true;

/** The same for an accessory. */
export function accessoryState(item, owned = []) {
  if (!slotOf(item)) return 'locked';
  if (!ownsItem(item, owned) && !(TRY_ALL_ACCESSORIES && ACCESSORY_MODELS[item])) return 'locked';
  if (!ACCESSORY_MODELS[item]) return 'soon';
  return 'owned';
}

/** What the 3D view loads: the outfit's model if it can be worn, else the free tracksuit: nobody is ever
 *  seen undressed. */
export const modelFor = (look, owned = []) => (look.premium ? skinModel(look.premium)
  : outfitState(look.outfit, look, owned) === 'owned' ? outfitModel(look.outfit, look) : outfitModel('tracksuit', look));

/** The body a premium skin is built on (js/core/skins.js): its gender's skeleton and clips. */
const premiumBody = (id) => (skinById(id)?.gender === 'f' ? 'female' : 'male');

/**
 * The hair a body wears when none is picked. The male needs none: the scalp (a short buzz cut in
 * the hair colour, js/app/gear3d.js addScalp) is there whenever no hair is worn, so no one is ever bald.
 */
export const DEFAULT_HAIR = { male: null, female: 'hair-f-high-pony' };

/**
 * Under a hat or a helmet every hairstyle gives way to one short hair, the same whatever was picked,
 * so each hat is fitted once. The visor hides nothing. Until a body's hat hair is made (no model
 * yet), only the scalp shows under the hat.
 */
export const HAT_HAIR = { male: 'hair-m-hat', female: 'hair-f-hat' };
const SHOWS_HAIR = new Set(['hat-visor']);
export const hidesHair = (gear = {}) => ['hat', 'helmet'].some((s) => gear[s] && !SHOWS_HAIR.has(gear[s]));

/** What the 3D view hangs on the character: [{ id, slot, url, body }], only what can be worn. */
export function gearFor(look, owned = []) {
  if (look.premium) return [];   // a skin is the whole character: hair, shoes and all
  const hatOn = hidesHair(look.gear || {});
  return SLOTS
    .map((s) => {
      if (s.id !== 'hair') return { id: look.gear?.[s.id] || null, slot: s.id };
      if (hatOn) return { id: ACCESSORY_MODELS[HAT_HAIR[look.body]] ? HAT_HAIR[look.body] : null, slot: s.id, hat: true };
      return { id: look.gear?.hair || DEFAULT_HAIR[look.body], slot: s.id };
    })
    .filter((g) => g.id && (g.hat || (accessoryState(g.id, owned) === 'owned' && fitsBody(g.id, look.body))))
    .map(({ hat, ...g }) => ({ ...g, url: ACCESSORY_MODELS[g.id], body: look.body }));
}

/** The hair colour as linear RGB, for the 3D view. */
export const hairColour = (id) => hexToLinear((HAIR_COLOURS.find((h) => h.id === id) || HAIR_COLOURS[1]).hex);
/** The hair colour a character's 3D view gets: none for a skin, which has its own hair (no scalp under it). */
export const hairOf = (look) => (look?.premium ? null : hairColour(look?.hairColour));

/** The clips file for this look's body. */
export const clipsFor = (look) => BODY_CLIPS[look.premium ? premiumBody(look.premium) : look.body] || BODY_CLIPS.male;

/** Every outfit's and accessory's id: what an admin or the demo may try on. */
export const ALL_OUTFITS = [...OUTFITS.map((o) => o.id), ...SLOTS.flatMap((s) => s.items)];

/** A saved look, checked: anything unknown or not allowed goes back to the default. */
export function normaliseLook(raw, owned = []) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const pick = (v, list, d) => (list.includes(v) ? v : d);
  const look = {
    cls: pick(r.cls, CLASSES, DEFAULT_LOOK.cls),
    body: pick(r.body, BODY_LOOKS, DEFAULT_LOOK.body),
    skin: pick(r.skin, SKIN_TONES.map((s) => s.id), DEFAULT_LOOK.skin),
    eyes: pick(r.eyes, EYE_COLOURS.map((e) => e.id), DEFAULT_LOOK.eyes),
    hairColour: pick(r.hairColour, HAIR_COLOURS.map((h) => h.id), DEFAULT_LOOK.hairColour),
    outfit: DEFAULT_LOOK.outfit,
    gear: { ...DEFAULT_LOOK.gear },
    premium: null,   // a premium skin's id (js/core/skins.js): worn over everything else while it's on
  };
  if (skinById(r.premium) && owned.includes(r.premium)) look.premium = r.premium;
  if (r.outfit !== 'base' && outfitState(r.outfit, look, owned) === 'owned') look.outfit = r.outfit;
  for (const slot of SLOTS) {
    const item = r.gear?.[slot.id];
    if (slot.items.includes(item) && accessoryState(item, owned) === 'owned' && fitsBody(item, look.body)) look.gear[slot.id] = item;
  }
  return look;
}

/** A hex colour as linear RGB (0–1), for the 3D view's tint. */
export function hexToLinear(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
}

/** How much to multiply the painted (fair) skin by to get this tone, per channel in linear light. */
export function skinTint(id) {
  const base = hexToLinear(SKIN_TONES[0].hex);
  const want = hexToLinear((SKIN_TONES.find((s) => s.id === id) || SKIN_TONES[0]).hex);
  return want.map((w, i) => w / base[i]);
}

export const eyeColour = (id) => hexToLinear((EYE_COLOURS.find((e) => e.id === id) || EYE_COLOURS[0]).hex);
