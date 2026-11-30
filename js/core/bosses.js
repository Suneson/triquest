// bosses.js: the bosses (MOSKE APP/SIEGE-AND-CHALLENGES.md). They come in turn to the weekend Siege, and drop
// in at the coffee shop. Each is a 3D figure from tools/build-characters.mjs (models/chars/boss-<id>.glb).
//
// The stadium's 72-hour race against them was taken out on 30 Nov 2026: the Siege replaces it, and the stadium
// is the Ranked 1v1 arena now (js/core/ranked.js).

import { siegeWindow } from './siege.js';

/**
 * A boss without clips of his own (tools/build-characters.mjs): on the male or female skeleton, played by that
 * body's clips. What he does while he waits and his pose for each line of his talk come from those clips.
 */
const boss = (id, name, sport, body = 'male', reward = null) => ({
  id, name, sport, body, reward,
  model: `models/chars/boss-${id}.glb`, clips: `models/chars/${body}-clips.glb`,
  warmup: ['idle', 'taunt1', 'squat', 'idle', 'taunt2'],
  poses: ['wave', 'taunt1', 'idle', 'taunt2', 'victory'],
});

/** The bosses, in the order they come (the weekend Siege, the coffee shop). Names nod to the greats; they're made up. */
// i18n-ignore-start (names)
export const BOSSES = [
  {
    id: 'blomvelt', name: 'Kristoff Blomvelt', sport: 'triathlon', body: 'male',
    // his own skeleton and clips (made on him in Mixamo); the male's fill in wave, victory and walk
    model: 'models/chars/boss-blomvelt.glb', clips: 'models/chars/boss-blomvelt-clips.glb',
    reward: 'blomvelt-set',
    /** What he does while he waits, in turn. */
    warmup: ['stretch', 'laugh', 'dance', 'stretch', 'dance2'],
    /** His pose for each line of his talk. */
    poses: ['stretch', 'laugh', 'stretch', 'laugh', 'dance'],
  },
  boss('kipchomba', 'Eliah Kipchomba', 'running', 'male', 'kipchomba-set'),
  boss('pogaro', 'Tadeo Pogaro', 'cycling', 'male', 'pogaro-set'),
  boss('ledrick', 'Kate Ledrick', 'swimming', 'female', 'ledrick-set'),
  boss('mcintosh', 'Hank McIntosh', 'hybrid', 'male', 'mcintosh-set'),
  boss('barkley', 'Lucia Barkley', 'triathlon', 'female', 'barkley-set'),
  boss('ingebrecht', 'Jakub Ingebrecht', 'running', 'male', 'ingebrecht-set'),
  boss('vanderpool', 'Mathis Vanderpool', 'cycling', 'male', 'vanderpool-set'),
  boss('sjoberg', 'Sara Sjoberg', 'swimming', 'female', 'sjoberg-set'),
  boss('iden', 'Theo Iden', 'triathlon', 'male', 'iden-set'),
  boss('kipyeko', 'Fay Kipyeko', 'running', 'female', 'kipyeko-set'),
  boss('cantador', 'Alonso Cantador', 'cycling', 'male', 'cantador-set'),
  boss('marchetti', 'Leon Marchetti', 'swimming', 'male', 'marchetti-set'),
  boss('bellegrand', 'Cassie Bellegrand', 'triathlon', 'female', 'bellegrand-set'),
  boss('twomey', 'Tia Twomey', 'hybrid', 'female', 'twomey-set'),
  boss('jornada', 'Kilan Jornada', 'running', 'male', 'jornada-set'),
  boss('vollenberg', 'Dema Vollenberg', 'cycling', 'female', 'vollenberg-set'),
  boss('phelpman', 'Mitch Phelpman', 'swimming', 'male', 'phelpman-set'),
  boss('frodemann', 'Jann Frodemann', 'triathlon', 'male', 'frodemann-set'),
  boss('volt', 'Osain Volt', 'running', 'male', 'volt-set'),
  boss('vingeby', 'Jonah Vingeby', 'cycling', 'male', 'vingeby-set'),
  boss('belmar', 'Mireia Belmar', 'swimming', 'female', 'belmar-set'),
  boss('charlesworth', 'Leah Charlesworth', 'triathlon', 'female', 'charlesworth-set'),
  boss('haul', 'Teddy Haul', 'hybrid', 'male', 'haul-set'),
  boss('vlieten', 'Anneke Vlieten', 'cycling', 'female', 'vlieten-set'),
  boss('gomera', 'Javier Gomera', 'triathlon', 'male', 'gomera-set'),
  boss('endurano', 'Miguel Endurano', 'cycling', 'male', 'endurano-set'),
  boss('ruff', 'Dana Ruff', 'triathlon', 'female', 'ruff-set'),
  boss('brownlow', 'Alec Brownlow', 'triathlon', 'male', 'brownlow-set'),
  boss('mula', 'Mario Mula', 'triathlon', 'male', 'mula-set'),
];
// i18n-ignore-end

/** This weekend's boss: they come in turn, one a week (the server's siege_bosses keeps the same order: 0046). */
export function bossOfWeek(ms = Date.now()) {
  const wk = Math.floor(siegeWindow(ms).start / (7 * 864e5));
  return BOSSES[((wk % BOSSES.length) + BOSSES.length) % BOSSES.length];
}
