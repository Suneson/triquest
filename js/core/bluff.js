// bluff.js: the club race, "Call the bluff": call your weekend, do it, catch them bluffing. Pure.
// The server keeps the same rules (0063_bluff_race.sql, bluff_rules(); 0065_race_km_and_stakes.sql); tests/bluff*.test.js hold the two together.
//
// On Thursday you pick your sport and call your km in it; only that sport counts. Points make the sports even: 1 km run
// = 3 km ride = 333 m swim, at most 30 points a day. From Friday it's a race between two clubs. Making your call is worth 10% of it more. Missing costs nothing, unless a rival put a
// banana in front of you: then you slip and lose 20% of it. Make it and you jump the banana, for 10% more again.
// A gel from a teammate adds 5% when you make it.

export const BLUFF = {
  dayCap: 30, minCall: 3, maxCall: 90, maxFloor: 60, floor: 0.9, made: 0.1, jump: 0.1, slip: 0.2, gel: 0.05,
  sizes: [6, 3, 2, 1], road: 1.2, win: 150, kept: 50, emotes: ['laugh', 'doubt', 'shh', 'flex', 'banana', 'gg'],
};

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
export const legOf = (p) => (SPORTS.includes(p?.leg) ? p.leg : 'run');
/** A team in the order it races: [{ p, sport }], the swimmers first, then the bikes, then the runners. Any mix will do. */
export const relay = (players) => SPORTS.flatMap((sport) => players.filter((p) => p.spot === 'in' && legOf(p) === sport).map((p) => ({ p, sport })));
/** Who of a team is on the course in 3D, three at most, in that order. `first`: keys that go first. */
export function castOf(team, first = []) {
  const all = relay(team.players); const rank = ({ p }) => (first.includes(p.key) ? 0 : p.key === team.on ? 1 : p.banana ? 2 : 3);
  const keep = [...all].sort((a, b) => rank(a) - rank(b)).slice(0, 3);
  return all.filter((x) => keep.includes(x));
}
/** What making or missing a call adds to it, as a share of the call. */
export const bonusOf = (p) => (!p.end ? 0 : p.end.made ? BLUFF.made + (p.end.jump ? BLUFF.jump : 0) + (p.gel ? BLUFF.gel : 0) : p.end.slip ? -BLUFF.slip : 0);
/** A club's points as they're shown, and the gap between the two (0064 bluff_gap): rounded. */
export const roundOf = (n, size) => { const s = size >= 3 ? 2 : 5; return Math.round(n / s) * s; };
export const gapOf = (d, size) => { const s = size >= 3 ? 2 : 5; return Math.sign(d) * Math.ceil(Math.abs(Math.round(d * 10) / 10) / s) * s; };

const H = 3600e3;
/** Hours after Friday 00:00 UTC. */
export const TIMES = { fog: 60, line: 68, result: 69, next: 6 * 24 };
/** When the phase ends: what the clock on the screen counts down to. */
export const phaseEnd = (phase, go) => go + { call: 0, race: TIMES.fog, fog: TIMES.line, count: TIMES.result, done: TIMES.next }[phase] * H;

/**
 * The practice race: you, two teammates and three bosses, the whole weekend in a few taps. Same shape as the server's
 * bluff_state(). `crew`: your teammates [{ key, name, look }], `bots`: boss ids. `rnd`: a random source.
 */
export function practice({ crew, bots, club, look, name, now = Date.now(), rnd = Math.random }) {
  const go = now + 8 * H;
  const call = (n) => Math.round(n * (0.8 + rnd() * 0.5));
  const us = [{ key: 'me', name, look, call: null, spot: 'in' }, ...crew.map((c, i) => ({ ...c, call: call(18), spot: 'in', leg: ['swim', 'run'][i % 2] }))];
  const them = bots.map((id, i) => ({ key: `bot:${id}`, call: call(20), spot: 'in', leg: ['run', 'swim', 'bike'][i % 3] }));
  for (const p of [...us, ...them]) if (p.call) p.total = p.call * (0.75 + rnd() * 0.5);
  const s = { practice: true, now, go, phase: 'call', club, me: { key: 'me', call: null, floors: { swim: 6, bike: 10, run: 12 } }, in: us.slice(1), race: null };
  const sum = (l, f) => l.reduce((a, p) => a + f(p), 0);
  const share = (l, part) => Math.min(1, Math.round((sum(l, (p) => p.total * part) / (Math.max(sum(us, (p) => p.call), sum(them, (p) => p.call)) * BLUFF.road)) * 20) / 20);
  // (share of the road, points so far, who's on the course)
  const teams = (a, b, n, on) => [{ club, bots: false, share: a, players: us }, { club: null, bots: true, share: b, players: them }].map((x, i) => ({ ...x, pts: n[i], on: on[i] }));
  const score = (a, b) => { const gap = gapOf(a - b, us.length); const x = roundOf(a, us.length); return { gap, pts: [Math.max(x, gap), Math.max(0, x - gap)] }; };
  const bars = (part, all) => {
    for (const p of [...us, ...them]) { const pts = p.total * part; const bot = p.key.startsWith('bot:'); p.part = all || !bot ? Math.floor(4 * Math.min(1, pts / p.call)) / 4 : null; if (bot) p.points = all ? Math.round(pts * 10) / 10 : null; }
  };
  const find = (key) => [...us, ...them].find((x) => x.key === key);
  return {
    get state() { return s; },
    call(n, leg) { s.me.call = us[0].call = n; s.me.leg = us[0].leg = leg || 'run'; s.in = us; return s; },
    throw(kind, target) { find(target)[kind] = { by: 'me' }; s.me.item = { kind, target }; s.me.box = false; return s; },
    emote(e) { us[0].emote = e; us[0].emoteAt = Date.now(); return s; },
    /** On to the next part of the weekend. `did`: what share of your call you train in the end (the player's choice). */
    next(did = 1) {
      if (s.phase === 'call') {
        s.phase = 'race'; s.now = go + 30 * H;
        us[0].total = us[0].call;
        us[0].banana = { by: them[0].key };   // a boss doesn't believe you
        Object.assign(s.me, { points: Math.round(us[0].call * 4) / 10, box: true, spot: 'in', item: null });
        const n = score(sum(us, (p) => p.total * 0.4), sum(them, (p) => p.total * 0.45));
        s.race = { id: 0, size: us.length, won: null, gap: n.gap, teams: teams(share(us, 0.4), share(them, 0.45), n.pts, [us.at(-1).key, them[0].key]) }; bars(0.4, true);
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
