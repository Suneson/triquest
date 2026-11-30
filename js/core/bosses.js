// bosses.js: the bosses (MOSKE APP/SIEGE-AND-CHALLENGES.md). They come in turn to the weekend Siege, and drop
// in at the coffee shop. Each is a 3D figure from tools/build-characters.mjs (models/chars/boss-<id>.glb).
//
// The stadium's 72-hour race against them was taken out on 30 Nov 2026: the Siege replaces it, and the stadium
// is the Ranked 1v1 arena now (js/core/ranked.js).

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
  boss('pogaro', 'Tadeo Pogaro', 'cycling'),
  boss('ledrick', 'Kate Ledrick', 'swimming', 'female', 'ledrick-set'),
  boss('mcintosh', 'Hank McIntosh', 'hybrid', 'male', 'mcintosh-set'),
  boss('barkley', 'Lucia Barkley', 'triathlon', 'female'),
  boss('ingebrecht', 'Jakub Ingebrecht', 'running'),
  boss('vanderpool', 'Mathis Vanderpool', 'cycling'),
  boss('sjoberg', 'Sara Sjoberg', 'swimming', 'female'),
  boss('iden', 'Theo Iden', 'triathlon'),
  boss('kipyeko', 'Fay Kipyeko', 'running', 'female'),
  boss('cantador', 'Alonso Cantador', 'cycling'),
  boss('marchetti', 'Leon Marchetti', 'swimming'),
  boss('bellegrand', 'Cassie Bellegrand', 'triathlon', 'female'),
  boss('twomey', 'Tia Twomey', 'hybrid', 'female'),
  boss('jornada', 'Kilan Jornada', 'running'),
  boss('vollenberg', 'Dema Vollenberg', 'cycling', 'female'),
  boss('phelpman', 'Mitch Phelpman', 'swimming'),
  boss('frodemann', 'Jann Frodemann', 'triathlon'),
  boss('volt', 'Osain Volt', 'running'),
  boss('vingeby', 'Jonah Vingeby', 'cycling'),
  boss('belmar', 'Mireia Belmar', 'swimming', 'female'),
  boss('charlesworth', 'Leah Charlesworth', 'triathlon', 'female'),
  boss('haul', 'Teddy Haul', 'hybrid'),
  boss('vlieten', 'Anneke Vlieten', 'cycling', 'female'),
  boss('gomera', 'Javier Gomera', 'triathlon'),
  boss('endurano', 'Miguel Endurano', 'cycling'),
  boss('ruff', 'Dana Ruff', 'triathlon', 'female'),
  boss('brownlow', 'Alec Brownlow', 'triathlon'),
  boss('mula', 'Mario Mula', 'triathlon'),
];
// i18n-ignore-end
