// stadium.js: the stadium's PVE race against a boss (BUILD-PLAN.md sections 2 and 12, docs/STADIUM.md).
//
// For testing it runs non-stop, the same for everyone, counted from EPOCH, so no server is needed
// to know which race is on and how far it has got: 10 hours of warm-up (the boss stretches and
// shows off on the start line, a countdown to the start), then the 72-hour race, then the next
// warm-up. The boss runs his distance at an even pace over the 72 hours, and once round the 400 m
// track: he crosses the finish line just as the clock runs out.
//
// The clan's robot (it races him with the km the clan logs) comes next: the robot's ten levels and
// the clan XP that raises them are below, ready for it.

export const RACE_MS = 72 * 3600e3;
/** The warm-up before each race. */
export const WARM_MS = 10 * 3600e3;
export const CYCLE_MS = WARM_MS + RACE_MS;
/**
 * The first warm-up started here: when the robot joined the stadium (PR 79), so its first race
 * starts 10 hours after that went live.
 */
export const EPOCH = Date.UTC(2026, 10, 13, 1, 30);

/**
 * A boss without clips of his own (tools/build-characters.mjs): on the male or female skeleton, played by that
 * body's clips. What he does on the start line and his pose for each line of his talk come from those clips.
 */
const boss = (id, name, sport, body = 'male', reward = null) => ({
  id, name, sport, body, reward,
  model: `models/chars/boss-${id}.glb`, clips: `models/chars/${body}-clips.glb`,
  warmup: ['idle', 'taunt1', 'squat', 'idle', 'taunt2'],
  poses: ['wave', 'taunt1', 'idle', 'taunt2', 'victory'],
});

/** The bosses, in turn: one a race (once a month later). Names nod to the greats; they're made up. */
// i18n-ignore-start (names)
export const BOSSES = [
  {
    id: 'blomvelt', name: 'Kristoff Blomvelt', sport: 'triathlon', body: 'male',
    // his own skeleton and clips (made on him in Mixamo); the male's fill in wave, victory and walk
    model: 'models/chars/boss-blomvelt.glb', clips: 'models/chars/boss-blomvelt-clips.glb',
    reward: 'blomvelt-set',
    /** What he does on the start line during the warm-up, in turn. */
    warmup: ['stretch', 'laugh', 'dance', 'stretch', 'dance2'],
    /** His pose for each line of his talk (stadium.intro.<i>). */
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
/** The race whose boss is BOSSES[0]: Blomvelt kept the race that was on when the others joined (race 5). */
export const ROSTER_FROM = 5;

/** The boss's distance, by how many of the clan queue (3, 6, 9 or 12). */
export const BOSS_KM = { 3: 50, 6: 100, 9: 150, 12: 200 };
export const SQUADS = [3, 6, 9, 12];
export const bossKm = (squad = 12) => BOSS_KM[squad] || BOSS_KM[12];

/**
 * The race on at `now`: its number, when its warm-up begins (`warm`), start, end, whether it is
 * still warming up, how far through the race (0..1, 0 in the warm-up), the time to the start
 * (`startsIn`) and to the end (`left`), and its boss.
 */
export function raceAt(now = Date.now()) {
  const n = Math.floor((now - EPOCH) / CYCLE_MS);
  const warm = EPOCH + n * CYCLE_MS;
  const start = warm + WARM_MS;
  const end = start + RACE_MS;
  const p = Math.min(1, Math.max(0, (now - start) / RACE_MS));
  return {
    n, warm, start, end, p, warming: now < start, startsIn: Math.max(0, start - now), left: end - now,
    boss: BOSSES[(((n - ROSTER_FROM) % BOSSES.length) + BOSSES.length) % BOSSES.length],
  };
}

// ---- the halfway moment --------------------------------------------------------------------------
// At halfway the boss stops for a moment, the same for everyone (picked by the race's number): he
// trips, flexes, ties a shoe... Then he puts on a burst and is back on his even pace at 3/4.
/** How long he stops at halfway, as a share of the race (about 2.9 hours of the 72). */
export const STALL = 0.04;
/** He's back on his even pace here. */
export const CATCH_UP = 0.75;
/**
 * The halfway moments: the clips to try in turn (the first one the boss has), and the one to fall back
 * on. Each line is in the locales: stadium.halfway.<id>. The Mixamo clips (Characters/Clips/Halfway/)
 * come in later; till then the fallbacks show.
 */
export const HALFWAY = [
  { id: 'fall', clips: ['fall', 'stumble'], fallback: 'laugh' },
  { id: 'flex', clips: ['flex', 'taunt1'], fallback: 'victory' },
  { id: 'shoe', clips: ['tie-shoe', 'kneel'], fallback: 'stretch' },
  { id: 'cramp', clips: ['cramp', 'injured'], fallback: 'stretch' },
  { id: 'drink', clips: ['drink'], fallback: 'idle' },
  { id: 'dance', clips: ['dance2', 'dance'], fallback: 'wave' },
];
/** Race n's halfway moment (the same on every phone). */
export function halfwayOf(n) {
  let h = (Math.imul(Number(n) | 0, 2654435761) >>> 0) ^ 0x5bd1e995;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
  return HALFWAY[h % HALFWAY.length];
}
/** How far the boss has got (0..1) at `p` of the race: even, a stop at halfway, a burst back to even at 3/4. */
export function bossShare(p) {
  const q = Math.min(1, Math.max(0, p));
  if (q <= 0.5) return q;
  if (q <= 0.5 + STALL) return 0.5;
  if (q < CATCH_UP) return 0.5 + ((q - 0.5 - STALL) * (CATCH_UP - 0.5)) / (CATCH_UP - 0.5 - STALL);
  return q;
}
/** Where in the halfway moment he is at `p`: 'before', 'stopped', 'burst' (catching up) or 'after'. */
export const halfwayPhase = (p) => (p < 0.5 ? 'before' : p <= 0.5 + STALL ? 'stopped' : p < CATCH_UP ? 'burst' : 'after');

/** The boss's km at `now` in a race for `squad` players. */
export const bossKmAt = (now = Date.now(), squad = 12) => bossShare(raceAt(now).p) * bossKm(squad);

// ---- laps and the club's km ------------------------------------------------------------------------
/** One lap of the track is one km of the race: the lap board counts them. */
export const LAP_KM = 1;
/** Laps done and how far round the next one (0..1) for `km`. */
export const lapOf = (km) => ({ laps: Math.floor(Math.max(0, km) / LAP_KM), f: (Math.max(0, km) % LAP_KM) / LAP_KM });

/**
 * What a workout's km are worth in the race: a run its own, a swim three times (it's slow going), a ride
 * a third. Gym and the rest don't move the robot.
 */
export const RACE_WEIGHT = { run: 1, swim: 3, bike: 1 / 3, brick: 0.6 };
/** Paces nobody holds (km/h, the whole activity): a workout faster than these isn't counted. */
export const MAX_KMH = { run: 22, swim: 6, bike: 60, brick: 45 };

/**
 * Does a workout count in the race (anti-cheat): a Strava activity, done outdoors with a GPS track (not
 * typed in by hand, not on a trainer or a treadmill), with a pace somebody can hold. Returns why not:
 * 'type' | 'proof' | 'manual' | 'indoor' | 'distance' | 'pace', or null when it counts.
 */
export function raceRefusal(w) {
  if (!w || !(w.type in RACE_WEIGHT)) return 'type';
  const a = w.actual || {};
  if (!(w.strava_activity_id || w.source === 'strava' || a.stravaId)) return 'proof';
  if (a.manual === true) return 'manual';
  if (a.trainer === true) return 'indoor';
  const km = Number(a.distanceKm ?? w.distance_km ?? w.distanceKm) || 0;
  if (!(km > 0)) return 'distance';
  const min = Number(a.movingSec) / 60 || Number(a.durationMin ?? w.duration_min ?? w.durationMin) || 0;
  if (!(min > 0) || km / (min / 60) > MAX_KMH[w.type]) return 'pace';
  return null;
}

/** When a workout started (its real start, else its day), in ms. */
const startOf = (w) => {
  const a = w.actual || {};
  const t = Date.parse(a.startUtc || w.completed_at || a.startedAt || w.date);
  return Number.isFinite(t) ? t : NaN;
};

/**
 * The race's entries from a club's workouts (each { user_id, name?, type, actual, ... }): every workout
 * that counts and started in the race, as { uid, name, at, km, raw, type }, in time order. Only real
 * workouts move the robot: there's no tapping a button for km.
 */
export function raceEntries(race, workouts = []) {
  const out = [];
  for (const w of workouts) {
    if (raceRefusal(w)) continue;
    const at = startOf(w);
    if (!(at >= race.start && at < race.end)) continue;
    const raw = Number(w.actual?.distanceKm ?? w.distance_km ?? w.distanceKm) || 0;
    out.push({ uid: w.user_id || 'me', name: w.name || '', at, raw, km: Math.round(raw * RACE_WEIGHT[w.type] * 100) / 100, type: w.type });
  }
  return out.sort((x, y) => x.at - y.at);
}

/** The club's km at `t` from its entries (never past the race's distance). */
export const clubKmAt = (entries, t, total = bossKm()) => Math.min(total, entries.reduce((s, e) => (e.at <= t ? s + e.km : s), 0));

/** Who moved the robot most: [{ uid, name, km, workouts }], most km first. */
export function contributors(entries) {
  const by = new Map();
  for (const e of entries) {
    const c = by.get(e.uid) || { uid: e.uid, name: e.name, km: 0, workouts: 0 };
    c.km += e.km;
    c.workouts++;
    if (!c.name && e.name) c.name = e.name;
    by.set(e.uid, c);
  }
  return [...by.values()].map((c) => ({ ...c, km: Math.round(c.km * 100) / 100 })).sort((a, b) => b.km - a.km);
}

/**
 * How the race stands at `t`: the boss's and the club's km, the gap (more than 0: the boss is ahead),
 * and whether the club won (its robot reached the distance before the boss: `wonAt`) or lost.
 */
export function raceResult(race, entries, t = race.end, total = bossKm()) {
  const p = Math.min(1, Math.max(0, (t - race.start) / RACE_MS));
  const boss = bossShare(p) * total;
  const club = clubKmAt(entries, t, total);
  let run = 0; let wonAt = null;
  for (const e of entries) {
    if (e.at > t) break;
    run += e.km;
    if (run >= total) { wonAt = e.at; break; }
  }
  const won = wonAt != null && bossShare((wonAt - race.start) / RACE_MS) * total < total;
  return { boss, club, gap: boss - club, won, wonAt, over: won || p >= 1, lost: !won && p >= 1 };
}

/**
 * What a replay from `from` to `to` shows along the way: each workout as a sprint, and the halfway
 * stop. Sorted by time.
 */
export function replayEvents(race, entries, from, to) {
  const ev = [];
  for (const e of entries) if (e.at > from && e.at <= to) ev.push({ kind: 'sprint', at: e.at, uid: e.uid, name: e.name, km: e.km, type: e.type });
  const half = race.start + 0.5 * RACE_MS;
  if (half > from && half <= to) ev.push({ kind: 'halfway', at: half, id: halfwayOf(race.n).id });
  return ev.sort((a, b) => a.at - b.at);
}

/** hh:mm:ss for what's left (hours can pass 24). */
export function clock(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const two = (v) => String(v).padStart(2, '0');
  return `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
}

// ---- the track ---------------------------------------------------------------------------------
// A standard 400 m track, in metres, seen from above: x to the right, z down the screen (towards
// the camera), the straights running up and down. Lane 1's running line is 400 m round.

export const TRACK = { straight: 84.39, radius: 36.5, lanes: 8, lane: 1.22 };
const LAP = 2 * TRACK.straight + 2 * Math.PI * TRACK.radius;   // ≈ 398.1, the kerb line

/**
 * Where a runner is at `f` of the lap (0 = the finish line, at the near end of the right-hand
 * straight), in `lane` (1..8), running anticlockwise as seen from above: up the right-hand straight,
 * round the far bend, down the left-hand one. Returns { x, z, dir } with dir the heading in
 * radians (0 = up the screen, −z; π/2 = to the left, −x). `geom`: another track's shape (the
 * painted one's, which isn't to scale).
 */
export function trackPoint(f, lane = 1, geom = TRACK) {
  const { straight: L, radius } = geom;
  const R = radius + (lane - 0.5) * geom.lane;
  const per = 2 * L + 2 * Math.PI * R;
  let s = (((f % 1) + 1) % 1) * per;
  if (s < L) return { x: R, z: L / 2 - s, dir: 0 };
  s -= L;
  if (s < Math.PI * R) { const a = s / R; return { x: R * Math.cos(a), z: -L / 2 - R * Math.sin(a), dir: a }; }
  s -= Math.PI * R;
  if (s < L) return { x: -R, z: -L / 2 + s, dir: Math.PI };
  s -= L;
  const a = s / R;
  return { x: -R * Math.cos(a), z: L / 2 + R * Math.sin(a), dir: Math.PI + a };
}
export const LAP_M = LAP;

// ---- the clan robot ----------------------------------------------------------------------------
// It stands on the start line with the boss (stadium3d.js), in the outer lane. Until the server
// counts each clan's km it waits there at 0 km. Clan XP comes from clan PVP (Clan Games) and clan
// PVE (this race), and the robot's level (its look, models/chars/robot-<level>.glb) follows it.

export const ROBOT = {
  /** Its look at a level (1..10). */
  model: (level = 1) => `models/chars/robot-${Math.min(10, Math.max(1, level))}.glb`,
  clips: 'models/chars/robot-clips.glb',
  /** What it does on the start line in the warm-up, in turn. */
  warmup: ['stretch', 'idle'],
  /** And while the boss runs and it has no km yet. */
  waiting: ['idle', 'sad'],
};

export const ROBOT_XP = [0, 500, 1500, 3000, 5000, 8000, 12000, 17000, 23000, 30000];
/** The robot's level (1..10) for a clan's XP. */
export const robotLevel = (xp) => ROBOT_XP.reduce((lvl, need, i) => (xp >= need ? i + 1 : lvl), 1);
/** XP for a clan's part in a race: its km, and more when it beat the boss. */
export const raceXp = (km, beat) => Math.round(Math.max(0, km) * 10 + (beat ? 1000 : 0));

// ---- the boss's talk when you first come in ----------------------------------------------------
/** Each line's pose, for a boss without his own (`poses`). Lines are in the locales: stadium.intro.<i>. */
export const INTRO_POSES = ['wave', 'taunt1', 'idle', 'taunt2', 'victory'];
