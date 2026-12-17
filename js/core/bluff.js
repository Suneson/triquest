// bluff.js: the club race, "Call the bluff": call your weekend, do it, catch them bluffing. Pure.
// The server keeps the same rules (0063_bluff_race.sql, bluff_rules(); 0065_race_km_and_stakes.sql); tests/bluff*.test.js hold the two together.
//
// On Thursday you tick your sports (one, two or all three) and call your weekend in them; only those count. Points make
// the sports even: 1 km run = 3 km ride = 333 m swim, at most 30 points a day. One sport: you call it in km of it. More:
// you call it in points (0079). From Friday it's a race between two clubs. Making your call is worth 10% of it more. Missing costs nothing, unless a rival put a
// banana in front of you: then you slip and lose 20% of it. Make it and you jump the banana, for 10% more again.
// A gel from a teammate adds 5% when you make it.

export const BLUFF = {
  dayCap: 30, minCall: 3, maxCall: 90, maxFloor: 60, floor: 0.9, made: 0.1, jump: 0.1, slip: 0.2, gel: 0.05,
  sizes: [9, 6, 3, 2, 1], queues: [3, 6, 9], road: 1.2, win: 150, kept: 50, emotes: ['laugh', 'doubt', 'shh', 'flex', 'banana', 'gg'],
  // the hidden rating clubs are paired on (0072 bluff_mmr), and what a result does to a club's league points
  mmr: { workouts: 20, days: 42, ratio: 0.1, recent: 0.5, band: 1.5, slack: 3 },
  league: { win: 30, tie: 10, loss: -20, div: 20, divUp: 5, k: 60, scale: 400, min: 3 },   // PvP only; since 0093 a result moves points like Elo (clubElo)
  // the weekend's map (bluff-maps.js): the same for every race, in this order a week each from `from`; Blizzard Ridge's storms
  maps: { order: ['forest', 'summit', 'blizzard', 'village'], from: '2026-12-11', storms: 2, hours: 3 },
  // the box's cards (0076): banana and gel always, plus two dealt from `deal`; hours a card lasts, what it adds
  cards: { deal: ['fog', 'flare', 'poker', 'buddy', 'horn', 'envelope', 'mark', 'recall', 'relic'], fog: 12, horn: 4, relic: 6, buddy: 0.05, together: 3, mark: 0.1, seal: [6, 12, 24] },
};

/**
 * A player's hidden rating in a sport: the race points they'd likely bring to a weekend. `rp7`: their race points in it
 * in the last 7 days, `xp7`: the XP of those days, `xp`: the XP of their last 20 workouts in it, `weeks`: how long ago
 * the first of those was (2 at least).
 */
export function mmrOf({ rp7 = 0, xp7 = 0, xp = 0, weeks = 2 } = {}) {
  const m = BLUFF.mmr;
  const est = (xp / Math.max(2, weeks)) * (xp7 >= 50 && rp7 > 0 ? rp7 / xp7 : m.ratio) * 3 / 7;
  const v = rp7 > 0 ? m.recent * rp7 * 3 / 7 + (1 - m.recent) * est : est;
  return Math.round(Math.max(BLUFF.minCall, Math.min(BLUFF.maxCall, v)) * 10) / 10;
}
/** How many of a club race: its queue (3, 6, 9), or as many of 9, 6, 3 as call; fewer than 3 race as they are. */
export const queueOf = (callers, pref = null) => (callers < 3 ? callers : Math.min(pref || 9, Math.max(...[9, 6, 3].filter((z) => z <= callers))));
/** Whether two clubs' summed ratings are near enough to race (`n` racers a side). */
export const fairOf = (a, b, n) => Math.max(a, b) <= BLUFF.mmr.band * Math.min(a, b) + BLUFF.mmr.slack * n;

/** What a racer brings to the line. */
export function bluffScore(points, call, { banana = false, gel = false } = {}) {
  const k = points >= call ? BLUFF.made + (banana ? BLUFF.jump : 0) + (gel ? BLUFF.gel : 0) : banana ? -BLUFF.slip : 0;
  return Math.max(0, points + call * k);
}

export const SPORTS = ['swim', 'bike', 'run'];
/** What a km of each is worth. */
export const TIMES_KM = { swim: 3, bike: 1 / 3, run: 1 };
/** Points in km of a sport. */
export const inKm = (points, sport) => Math.round((points / (TIMES_KM[sport] || 1)) * 10) / 10;
/** The sports a racer called, in race order: `legs` (0079), or their one `leg`. */
export const legsOf = (p) => { const l = Array.isArray(p?.legs) ? SPORTS.filter((s) => p.legs.includes(s)) : []; return l.length ? l : [SPORTS.includes(p?.leg) ? p.leg : 'run']; };
/** Their main sport: the one they race in 3D (the first they ticked in race order, unless `leg` is one of them). */
export const legOf = (p) => { const l = legsOf(p); return l.includes(p?.leg) ? p.leg : l[0]; };
/** Whether a racer's call is in points (two or three sports) rather than km of one. */
export const inPoints = (p) => legsOf(p).length > 1;
/**
 * The least you may call in these sports (bluff_state().me.floors): 90% of last week's points in them, keyed by the
 * sports in race order joined with '+' ('swim+run'). Without that key: the highest of their own floors.
 */
export const floorFor = (floors = {}, legs = ['run']) => {
  const l = legsOf({ legs }); const v = Number(floors?.[l.join('+')]);
  return Math.max(BLUFF.minCall, Number.isFinite(v) ? v : Math.max(0, ...l.map((x) => Number(floors?.[x]) || 0)));
};
/**
 * How a racer's points read: km of their one sport, or points. { n, unit: 'km' | 'pts' }.
 */
export const amountOf = (points, p) => (inPoints(p) ? { n: Math.round(points * 10) / 10, unit: 'pts' } : { n: inKm(points, legOf(p)), unit: 'km' });
/**
 * Each sport's share of a racer's points so far, { swim, bike, run } summing to 1, in tenths (0079 bluff_split): what the
 * bar is coloured by. One sport: all of it. Nothing yet: the sports they ticked, evenly.
 */
export function splitOf(p) {
  const legs = legsOf(p); const raw = p?.split && typeof p.split === 'object' ? p.split : null;
  const tot = raw ? SPORTS.reduce((a, s) => a + (Number(raw[s]) || 0), 0) : 0;
  const out = {}; for (const s of SPORTS) out[s] = 0;
  if (tot > 0) for (const s of SPORTS) out[s] = (Number(raw[s]) || 0) / tot;
  else for (const s of legs) out[s] = 1 / legs.length;
  return out;
}
/** A team in the order it races: [{ p, sport }], the swimmers first, then the bikes, then the runners. Any mix will do. */
export const relay = (players) => SPORTS.flatMap((sport) => players.filter((p) => p.spot === 'in' && legOf(p) === sport).map((p) => ({ p, sport })));
/** Who of a team is on the course in 3D, three at most, in that order. `first`: keys that go first. */
export function castOf(team, first = []) {
  const all = relay(team.players); const rank = ({ p }) => (first.includes(p.key) ? 0 : p.key === team.on ? 1 : p.banana ? 2 : 3);
  const keep = [...all].sort((a, b) => rank(a) - rank(b)).slice(0, 3);
  return all.filter((x) => keep.includes(x));
}
/**
 * A racer's points as far as the screen knows them: theirs exactly when shown (you, the bosses), else their call times the
 * quarter of it they reached; plus what making or missing it added once it's over. For ordering, never shown as a number.
 */
export const guessOf = (p, mine = null) => {
  if (!p || p.spot !== 'in' || p.call == null) return -1;
  const pts = mine != null ? mine : p.points != null ? Number(p.points) : p.call * Math.min(1, Number(p.part) || 0);
  return pts + (p.end ? p.call * bonusOf(p) : 0);
};
/** A side's racers, best first (guessOf); the rest (reserves, out) after. `me`: your key and your exact points. */
export function rankRacers(players = [], me = null) {
  const g = (p) => guessOf(p, me && p.key === me.key ? me.points : null);
  return [...players].filter((p) => p.spot === 'in').sort((a, b) => g(b) - g(a) || String(a.key).localeCompare(String(b.key)));
}
/**
 * Who's on the road for the finish of a big race (more than `n` a side): its best `n`, you among them if you're on that
 * side, in race order. A small race: everyone (castOf).
 */
export function topCast(team, me = null, n = 3) {
  const all = relay(team.players); if (all.length <= n) return all;
  const keys = rankRacers(team.players, me).slice(0, n).map((p) => p.key);
  if (me && all.some((x) => x.p.key === me.key) && !keys.includes(me.key)) keys[n - 1] = me.key;
  return all.filter((x) => keys.includes(x.p.key));
}
/** What making or missing a call adds to it, as a share of the call. */
export const bonusOf = (p) => (!p.end ? 0 : (p.end.made ? BLUFF.made + (p.end.jump ? BLUFF.jump : 0) + (p.gel ? BLUFF.gel : 0) : p.end.slip ? -BLUFF.slip : 0) + (p.end.extra || 0));
/** A club's points as they're shown, and the gap between the two (0064 bluff_gap): rounded. */
export const roundOf = (n, size) => { const s = size >= 3 ? 2 : 5; return Math.round(n / s) * s; };
export const gapOf = (d, size) => { const s = size >= 3 ? 2 : 5; return Math.sign(d) * Math.ceil(Math.abs(Math.round(d * 10) / 10) / s) * s; };

const H = 3600e3;
/** Hours after Friday 00:00 UTC. */
export const TIMES = { fog: 60, line: 68, result: 69, next: 6 * 24 };

// ---- version 3 (0082_race_v3.sql): km, not points -----------------------------------------------------------------
//
// A club queues for Run, Bike, Swim or Triathlon, 3, 6 or 9 a side. One sport: more km wins. Triathlon: three battles,
// win two of three. What counts is each racer's km of the weekend, rounded up (whole km, swim to 0.5), up to a cap.
// Calls, bananas, gels and cards are a percentage of those km, and together move a club by 15% at most (30% against
// bosses). Everything above is version 2, in points: the races before 17 December 2026 still open with it.

export const RACE = {
  queues: ['run', 'bike', 'swim', 'tri'], sizes: [3, 6, 9], cap: { swim: 10, bike: 90, run: 30 }, step: { swim: 0.5, bike: 1, run: 1 },
  min: { swim: 1, bike: 5, run: 3 }, maxFloor: { swim: 6, bike: 60, run: 20 }, floor: 0.9, made: 0.1, jump: 0.1, slip: 0.2, gel: 0.05, buddy: 0.05, mark: 0.1,
  tactics: { club: 0.15, boss: 0.3 }, lock: 4, slice: 6, win: 150, kept: 50, nudge: { hours: 12, perDay: 3 },
  // the cards of 0091, dealt with the old ones: draft (+6% for two teammates who trained together: same sport, starts
  // within `window` h, km within `near` of each other, both made their call), espresso (+5% of your Sunday km),
  // headwind (a rival's km above their call count `headwind` less), drone (one look through a fog bomb or an envelope)
  cards: { deal: ['espresso', 'draft', 'drone', 'headwind'], draft: 0.06, window: 1, near: 0.1, espresso: 0.05, headwind: 0.5 },
};
/** The sports of a queue, in race order. */
export const raceSports = (queue) => (queue === 'tri' ? SPORTS : [RACE.queues.includes(queue) ? queue : 'run']);
/** Km as they count and as they're shown: up to the next whole km, or half a km in the water. */
export const upKm = (km, sport) => { const st = RACE.step[sport] || 1; return Math.ceil(Math.round(Math.max(0, Number(km) || 0) * 100) / 100 / st) * st; };
/** Whether a racer has made every call they made: `calls` { run: 45 }, `km` { run: 45 }. */
export const madeCall = (calls, km) => { const k = Object.entries(calls || {}).filter(([, n]) => Number(n) > 0); return k.length > 0 && k.every(([s, n]) => Number(km?.[s] || 0) >= Number(n)); };
/** A racer's percentage in a sport (0.1 = 10% more km). `end`: the weekend is over, so a banana slips and `extra` (buddy, mark, draft, espresso) counts. */
export function raceShare(call, km, { banana = false, gel = false, headwind = false, extra = 0, end = false } = {}) {
  const x = end ? extra : 0;
  if (!(call > 0)) return x;
  const hw = headwind && km > call ? (RACE.cards.headwind * (km - call)) / km : 0;   /* a headwind: what's above the call counts half */
  if (km >= call) return x + RACE.made + (banana ? RACE.jump : 0) + (gel ? RACE.gel : 0) - hw;
  return banana && end ? x - RACE.slip : x;
}
/** A club's km in a sport. `racers`: [{ km, call, banana, gel, extra }]. { train, tactic, km }: km = train + tactic. */
export function raceSide(racers, sport, { boss = false, end = false } = {}) {
  const st = RACE.step[sport] || 1; let train = 0; let raw = 0;
  for (const p of racers) { const km = Math.min(RACE.cap[sport], upKm(p.km, sport)); train += km; raw += km * raceShare(p.call, km, { ...p, end }); }
  const n = Math.floor(Math.round(Math.min(Math.abs(raw), RACE.tactics[boss ? 'boss' : 'club'] * train) / st * 1e6) / 1e6) * st;
  const tactic = raw < 0 ? -n : n;
  return { train, tactic: tactic || 0, km: train + (tactic || 0) };
}
/**
 * Who's winning, from the sports of two clubs ({ run: { km } } each): { lead: 'us' | 'them' | 'tie', held: { run: 'us' }, us: 2, them: 1 }.
 * Each sport is a battle; as many each: the bigger lead, as a share of the leader's km.
 */
export function raceVerdict(a = {}, b = {}) {
  const held = {}; let us = 0; let them = 0; let d = 0;
  for (const s of Object.keys(a)) {
    const x = Number(a[s]?.km ?? a[s]) || 0; const y = Number(b?.[s]?.km ?? b?.[s]) || 0;
    held[s] = x > y ? 'us' : y > x ? 'them' : 'tie'; if (x > y) us += 1; else if (y > x) them += 1;
    if (x !== y) d += (x - y) / Math.max(x, y);
  }
  const lead = us !== them ? (us > them ? 'us' : 'them') : Math.abs(d) < 1e-6 ? 'tie' : d > 0 ? 'us' : 'them';
  return { lead, held, us, them };
}
/**
 * Where the lead changed hands along the chart, in one sport: [{ h, to: 'us' | 'them', at: km }]. `chart`: [{ h, us: { run }, them: { run } | null }].
 */
export function leadChanges(chart = [], sport) {
  const out = []; let was = null; let p = { h: 0, x: 0, y: 0 };
  for (const c of chart) {
    if (!c.them) break;
    const q = { h: c.h, x: Number(c.us?.[sport]) || 0, y: Number(c.them[sport]) || 0 }; const now = q.x > q.y ? 'us' : q.y > q.x ? 'them' : null;
    if (now && was && now !== was) { const a = p.x - p.y; const b = q.x - q.y; const k = a === b ? 1 : a / (a - b); out.push({ h: p.h + (q.h - p.h) * k, to: now, at: p.x + (q.x - p.x) * k }); }
    if (now) was = now;
    p = q;
  }
  return out;
}
/** When a phase of version 3 ends. Calls lock 4 h before Friday. */
export const raceEnds = (phase, go) => go + { call: -RACE.lock, ready: 0, race: TIMES.fog, fog: TIMES.line, count: TIMES.result, done: TIMES.next }[phase] * H;
