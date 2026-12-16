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
  league: { win: 30, tie: 10, loss: -20, div: 20, divUp: 5 },   // PvP only: the bosses give no league points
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
/** When the phase ends: what the clock on the screen counts down to. */
export const phaseEnd = (phase, go) => go + { call: 0, race: TIMES.fog, fog: TIMES.line, count: TIMES.result, done: TIMES.next }[phase] * H;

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
};
/** The sports of a queue, in race order. */
export const raceSports = (queue) => (queue === 'tri' ? SPORTS : [RACE.queues.includes(queue) ? queue : 'run']);
/** Km as they count and as they're shown: up to the next whole km, or half a km in the water. */
export const upKm = (km, sport) => { const st = RACE.step[sport] || 1; return Math.ceil(Math.round(Math.max(0, Number(km) || 0) * 100) / 100 / st) * st; };
/** Whether a racer has made every call they made: `calls` { run: 45 }, `km` { run: 45 }. */
export const madeCall = (calls, km) => { const k = Object.entries(calls || {}).filter(([, n]) => Number(n) > 0); return k.length > 0 && k.every(([s, n]) => Number(km?.[s] || 0) >= Number(n)); };
/** A racer's percentage in a sport (0.1 = 10% more km). `end`: the weekend is over, so a banana slips and `extra` (buddy, mark) counts. */
export function raceShare(call, km, { banana = false, gel = false, extra = 0, end = false } = {}) {
  const x = end ? extra : 0;
  if (!(call > 0)) return x;
  if (km >= call) return x + RACE.made + (banana ? RACE.jump : 0) + (gel ? RACE.gel : 0);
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

/**
 * The practice race: you, two teammates and three bosses, the whole weekend in a few taps. Same shape as the server's
 * bluff_state(). `crew`: your teammates [{ key, name, look }], `bots`: boss ids. `rnd`: a random source.
 */
export function practice({ crew, bots, club, look, name, now = Date.now(), rnd = Math.random, map = 'village' }) {
  const go = now + 8 * H;
  const call = (n) => Math.round(n * (0.8 + rnd() * 0.5));
  const us = [{ key: 'me', name, look, call: null, spot: 'in' }, ...crew.map((c, i) => ({ ...c, call: call(18), spot: 'in', ...[{ leg: 'swim', legs: ['swim', 'run'] }, { leg: 'run' }][i % 2] }))];
  const them = bots.map((id, i) => ({ key: `bot:${id}`, call: call(20), spot: 'in', leg: ['run', 'swim', 'bike'][i % 3] }));
  for (const p of [...us, ...them]) if (p.call) p.total = p.call * (0.75 + rnd() * 0.5);
  // what each sport brought: a teammate on two sports did a bit more of the first
  const mix = (p) => { const l = legsOf(p); p.split = Object.fromEntries(l.map((x, i) => [x, l.length === 1 ? 1 : Math.round(10 * (i ? 0.4 : 0.6) / (l.length - 1 || 1)) / 10])); };
  for (const p of [...us, ...them]) mix(p);
  const s = { practice: true, now, go, phase: 'call', club, me: { key: 'me', call: null, floors: { swim: 6, bike: 10, run: 12 } }, in: us.slice(1), race: null };
  const sum = (l, f) => l.reduce((a, p) => a + f(p), 0);
  const share = (l, part) => Math.min(1, Math.round((sum(l, (p) => p.total * part) / (Math.max(sum(us, (p) => p.call), sum(them, (p) => p.call)) * BLUFF.road)) * 20) / 20);
  // (share of the road, points so far, who's on the course)
  const teams = (a, b, n, on) => [{ club, bots: false, share: a, players: us }, { club: null, bots: true, share: b, players: them }].map((x, i) => ({ ...x, pts: n[i], on: on[i] }));
  const score = (a, b) => { const gap = gapOf(a - b, us.length); const x = roundOf(a, us.length); return { gap, pts: [Math.max(x, gap), Math.max(0, x - gap)] }; };
  const bars = (part, all, botPart = part) => {
    for (const p of [...us, ...them]) { const bot = p.key.startsWith('bot:'); const pts = p.total * (bot ? botPart : part); p.part = all || !bot ? Math.floor(4 * Math.min(1, pts / p.call)) / 4 : null; if (bot) p.points = all ? Math.round(pts * 10) / 10 : null; }
  };
  // Friday in the practice: 30 h in, the bosses have done 45% of theirs. What you see of it stops where a fog bomb on them
  // went off (22 h in) or a storm came (28 h in), as the server's bluff_view_at does.
  const FOG_AT = 22; const seenThem = () => 0.45 * Math.min(30, s.race.teams[1].fx?.fog ? FOG_AT : 30, map === 'blizzard' ? 28 : 30) / 30;
  const friday = () => {
    const fx = s.race.teams.map((x) => x.fx); const seen = seenThem();
    const n = score(sum(us, (p) => p.total * 0.4), sum(them, (p) => p.total * seen));
    s.race.gap = n.gap; s.race.teams = teams(share(us, 0.4), share(them, seen), n.pts, [us.at(-1).key, them[0].key]).map((x, i) => ({ ...x, fx: fx[i] }));
    bars(0.4, true, seen);
  };
  const find = (key) => [...us, ...them].find((x) => x.key === key);
  return {
    get state() { return s; },
    /** `legs`: the sports ticked (or one sport, as before). */
    call(n, legs) {
      const l = legsOf({ legs: [].concat(legs || 'run') }); s.me.call = us[0].call = n;
      s.me.legs = us[0].legs = l; s.me.leg = us[0].leg = l[0]; mix(us[0]); s.in = us; return s;
    },
    /** A card from the box (0076 bluff_throw): on a racer, on your club, or on you. */
    throw(kind, target, value) {
      const until = (h) => new Date(s.now + h * H).toISOString(); const fx = (p, k, v = true) => { p.fx = { ...p.fx, [k]: v }; };
      if (kind === 'banana' || kind === 'gel') find(target)[kind] = { by: 'me' };
      else if (kind === 'mark') fx(find(target), 'mark', 'me');
      else if (kind === 'buddy') { fx(find(target), 'buddy', 'me'); fx(us[0], 'buddy', target); }
      else if (kind === 'recall') { s.me.call = us[0].call = value; fx(us[0], 'recall'); }
      else if (kind === 'poker') fx(us[0], 'poker');
      else if (kind === 'envelope') fx(us[0], 'envelope', until(value));
      else if (kind === 'flare') { delete s.race.teams[1].fx.fog; friday(); }
      else s.race.teams[0].fx = { ...s.race.teams[0].fx, [kind]: until(BLUFF.cards[kind]) };
      s.me.item = { kind, target }; s.me.box = false; s.me.hand = null; return s;
    },
    emote(e) { us[0].emote = e; us[0].emoteAt = Date.now(); return s; },
    /** On to the next part of the weekend. `did`: what share of your call you train in the end (the player's choice). */
    next(did = 1) {
      if (s.phase === 'call') {
        s.phase = 'race'; s.now = go + 30 * H;
        us[0].total = us[0].call;
        us[0].banana = { by: them[0].key };   // a boss doesn't believe you
        Object.assign(s.me, { points: Math.round(us[0].call * 4) / 10, box: true, spot: 'in', item: null });
        // a boss threw a fog bomb on their own club last night (so the Flare has something to clear)
        s.race = { id: 0, size: us.length, won: null, teams: [{ fx: {} }, { fx: { fog: new Date(go + (FOG_AT + BLUFF.cards.fog) * H).toISOString() } }] };
        friday();
        s.me.hand = ['banana', 'gel', ...BLUFF.cards.deal.filter((k) => k !== 'relic' || map !== 'village').sort(() => rnd() - 0.5).slice(0, 2)];
      } else if (s.phase === 'race') {
        s.phase = 'fog'; s.now = go + 61 * H; s.me.box = false; s.me.points = Math.round(us[0].call * 7) / 10;
        s.race.teams = teams(share(us, 0.8), null, [roundOf(sum(us, (p) => p.total * 0.8), us.length), null], ['me', null]); s.race.gap = null; bars(0.8, false);
      } else if (s.phase === 'fog') {
        s.phase = 'done'; s.now = go + 70 * H;
        us[0].total = us[0].call * did;
        for (const p of [...us, ...them]) { const made = p.total >= p.call; p.end = { made, jump: made && !!p.banana, slip: !made && !!p.banana }; }
        const f = (p) => bluffScore(p.total, p.call, { banana: !!p.banana, gel: !!p.gel });
        const a = sum(us, f); const b = sum(them, f);
        const part = (x, y) => (Math.abs(x - y) < 0.05 || x > y ? 1 : Math.min(0.95, Math.round((x / y) * 20) / 20));
        s.race.won = Math.abs(a - b) < 0.05 ? 'tie' : a > b ? 'us' : 'them';
        const n = score(a, s.race.won === 'tie' ? a : b);
        s.race.teams = teams(part(a, b), part(b, a), n.pts, ['me', them[0].key]); s.race.gap = n.gap; bars(1, true);
        Object.assign(s.me, { points: Math.round(us[0].total * 10) / 10, final: Math.round(f(us[0]) * 10) / 10, coins: 0 });
      }
      return s;
    },
  };
}
