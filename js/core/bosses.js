// bosses.js: the bosses (MOSKE APP/SIEGE-AND-CHALLENGES.md). They come in turn to the weekend Siege, and drop
// in at the coffee shop. Each is a 3D figure from tools/build-characters.mjs (models/chars/boss-<id>.glb).
//
// The stadium's 72-hour race against them was taken out on 30 Nov 2026: the Siege replaces it, and the stadium
// is the Ranked 1v1 arena now (js/core/ranked.js).

import { BOSS_LAUNCH, BOSSES_PER_WAVE, waveOf, bossDay, revealAll, releaseDay } from './releases.js';

/**
 * A boss without clips of his own (tools/build-characters.mjs): on the male or female skeleton, played by that
 * body's clips. What he does while he waits and his pose for each line of his talk come from those clips.
 */
const boss = (id, name, sport, body = 'male', reward = null) => ({
  id, name, sport, body, reward,
  model: `models/chars/boss-${id}.glb`, clips: `models/chars/${body}-clips.glb`,
  warmup: ['idle', 'taunt1', 'squat', 'idle', 'taunt2'],
  poses: ['taunt2', 'taunt1'],   // not 'wave': that clip twists the feet on every body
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

// when each boss comes out (releases.js): four at the launch, then one a month (the last Friday), in the order above
BOSSES.forEach((b, i) => { b.wave = waveOf(i, BOSS_LAUNCH, BOSSES_PER_WAVE); b.releaseOn = bossDay(b.wave); });

/** The bosses out on `day` (all of them with ?reveal=all). */
export const bossesOut = (day) => BOSSES.filter((b) => revealAll() || b.releaseOn <= day);

// The weekend line-up, worked out once from the first Siege weekend: a boss coming out that Friday (the month's
// last weekend) opens it; otherwise the boss that is out and has waited longest, ties in the order above. The server keeps the same list (siege_schedule, 0048), past its end both go round in turn.
export const SCHEDULE_FROM = Date.UTC(2026, 11, 4);   // a Friday: the first weekend before the launch
export const SCHEDULE_WEEKS = 160;
const SCHEDULE = (() => {
  const seen = new Map();
  const list = [];
  for (let w = 0; w < SCHEDULE_WEEKS; w++) {
    const start = SCHEDULE_FROM + w * 7 * 864e5;
    const out = BOSSES.filter((b) => b.releaseOn <= releaseDay(start));
    const debut = out.find((b) => b.releaseOn === releaseDay(start));   // a new boss opens its own weekend
    const pick = debut || out.reduce((best, b) => ((seen.get(b.id) ?? -1) < (seen.get(best.id) ?? -1) ? b : best));
    seen.set(pick.id, w);
    list.push({ start: releaseDay(start), id: pick.id });
  }
  return list;
})();
/** The weekend line-up: [{ start: 'YYYY-MM-DD' (Friday), id }]. */
export const bossSchedule = () => SCHEDULE;

/** The bosses' weekend: Friday 00:00 to Sunday 23:59:59 UTC around `ms` ({ start, end, live }). */
export function weekendWindow(ms) {
  const d = new Date(ms); const dow = d.getUTCDay();   // 0 Sun … 5 Fri, 6 Sat
  const back = dow === 5 ? 0 : dow === 6 ? 1 : dow === 0 ? 2 : -(5 - dow);
  const start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - back);
  const end = start + 3 * 864e5;
  return { start, end, live: ms >= start && ms < end };
}

/** This weekend's boss (every boss with ?reveal=all, in turn). */
export function bossOfWeek(ms = Date.now()) {
  const start = weekendWindow(ms).start;
  const wk = Math.floor(start / (7 * 864e5));
  const w = Math.round((start - SCHEDULE_FROM) / (7 * 864e5));
  if (!revealAll() && w >= 0 && w < SCHEDULE.length) return BOSSES.find((b) => b.id === SCHEDULE[w].id);
  const out = bossesOut(releaseDay(start));
  return out[((wk % out.length) + out.length) % out.length];
}
