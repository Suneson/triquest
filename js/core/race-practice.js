// race-practice.js: the practice race: you, your teammates and as many bosses, a whole weekend in a few taps. The same
// state as the server's race_state() (0082), scored with the same rules (bluff.js RACE). Pure.

import { BLUFF, RACE, SPORTS, raceSports, upKm, raceSide, raceVerdict, madeCall } from './bluff.js';

const H = 3600e3;
/** What a boss or a teammate does in a weekend, about. */
const USUAL = { swim: 3, bike: 48, run: 17 };
const FLOORS = { swim: 1, bike: 15, run: 8 };
/** Hours after Friday 00:00 each part of the practice stands at, and the bosses' own fog bomb on Friday night. */
const AT = { ready: -3, race: 33, fog: 61, done: 70 }; const FOG = 24;

/** `crew`: your teammates [{ key, name, look }], `bots`: boss ids, `queue`: run, bike, swim or tri. `rnd`: a random source. */
export function practiceRace({ crew, bots, club, look, name, queue = 'run', now = Date.now(), rnd = Math.random, map = 'village' }) {
  const go = now + 8 * H; let sport = queue; let ls = raceSports(sport);
  const near = (n, s) => Math.min(RACE.cap[s], Math.max(RACE.min[s], upKm(n, s)));
  const racer = (p, i) => {
    const calls = {}; const total = {};
    // a triathlon racer calls one or two of the three
    const mine = ls.length === 1 ? ls : SPORTS.filter((_, k) => k === i % 3 || (k === (i + 1) % 3 && i % 2 === 0));
    for (const s of mine) { calls[s] = near(USUAL[s] * (0.8 + rnd() * 0.5), s); total[s] = Math.round(calls[s] * (0.75 + rnd() * 0.45) * 10) / 10; }
    return { ...p, spot: 'in', calls, total, leg: mine[0], trains: [6 + rnd() * 22, 30 + rnd() * 16, 50 + rnd() * 9].sort((a, b) => a - b) };
  };
  const you = { key: 'me', name, look, spot: 'in', calls: {}, total: {}, leg: ls[0], trains: [9, 31, 56] };
  let us = []; let them = [];
  const deal = () => {
    ls = raceSports(sport); you.calls = {}; you.leg = ls[0];
    us = [you, ...crew.map((c, i) => racer(c, i + 1))]; them = bots.map((id, i) => racer({ key: `bot:${id}`, name: null }, i));
  };
  deal();
  const record = { run: { w: 3, t: 0, l: 2, boss: 1 }, bike: { w: 1, t: 0, l: 2, boss: 0 }, best: 'run' };
  const s = { practice: true, v: 3, now, go, phase: 'call', map, club: { league: 340, record, size: RACE.sizes.includes(us.length) ? us.length : 3, foe: 'club', ...club, sport }, me: { key: 'me', calls: null, floors: FLOORS }, race: null };
  const lobby = () => { s.club.sport = sport; s.in = us.slice(s.me.calls ? 0 : 1, -1); /* the last teammate has not called yet: out, never in both */ s.out = us.slice(-1).map((p) => ({ key: p.key, name: p.name, nudged: !!p.nudged })); };
  lobby();

  /** Their exact km `h` hours in: a third of it each time they train. */
  const did = (p, h, sp) => (p.total[sp] || 0) * p.trains.filter((x) => x <= h).length / p.trains.length;
  /** What's settled at the end: a training buddy, a rival you marked and out-trained. */
  const extra = (p) => (p.fx?.buddy ? RACE.buddy : 0) + (p.fx?.draft ? RACE.cards.draft : 0) + (p.fx?.espresso ? RACE.cards.espresso / 3 : 0) + (p === you && them.some((x) => x.fx?.mark && ls.some((sp) => (you.total[sp] || 0) > (x.total[sp] || 0))) ? RACE.mark : 0);
  const side = (list, h, end = false) => Object.fromEntries(ls.map((sp) => [sp, raceSide(list.map((p) => ({ km: did(p, h, sp), call: p.calls[sp], banana: !!p.banana, gel: !!p.gel, headwind: !!p.fx?.headwind, extra: extra(p) })), sp, { boss: true, end })]));
  const kms = (p, h) => Object.fromEntries(ls.map((sp) => [sp, Math.min(RACE.cap[sp], upKm(did(p, h, sp), sp))]));
  const last = (list, h) => list.map((p) => [p.key, Math.max(...p.trains.filter((x) => x <= h), -1)]).filter(([, x]) => x >= 0).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  const draw = () => {
    const h = (s.now - go) / H; const end = s.phase === 'done'; const fog = s.race.fx[1].fog && !end;
    const seen = end ? h : Math.min(h, 60, fog ? Math.max(FOG, s.race.peek ? (s.race.peek - go) / H : 0) : h);   /* a drone: one look */ const sides = [side(us, h, end), side(them, seen, end)]; const v = raceVerdict(sides[0], sides[1]);
    const player = (p, at, mine) => {
      const { total, trains, ...q } = p; const km = kms(p, at); const made = madeCall(p.calls, km);
      return { ...q, km, pct: mine || end ? {} : null, ...(end ? { end: { made, jump: made && !!p.banana, slip: !made && !!p.banana } } : {}) };
    };
    Object.assign(s.race, {
      teams: [{ club: s.club, bots: false, fx: s.race.fx[0], sports: sides[0], on: last(us, h), players: us.map((p) => player(p, h, true)) },
        { club: null, bots: true, fx: s.race.fx[1], sports: sides[1], on: last(them, seen), players: them.map((p) => player(p, seen, false)) }],
      lead: v.lead, won: end ? v.lead : null, hidden: !end && seen < h ? { since: new Date(go + seen * H).toISOString(), why: h >= 60 ? 'sunday' : 'fog' } : null,
      chart: Array.from({ length: 12 }, (_, i) => Math.min(68, (i + 1) * RACE.slice)).filter((x) => x <= h).map((x) => {
        const f = (l) => Object.fromEntries(Object.entries(side(l, x)).map(([k, n]) => [k, n.km]));
        return { h: x, us: f(us), them: x <= seen ? f(them) : null };
      }),
    });
    s.me = { ...s.me, calls: you.calls, km: kms(you, h), did: Object.fromEntries(ls.map((sp) => [sp, Math.round(did(you, h, sp) * 10) / 10])), spot: 'in', coins: 0 };
  };
  const find = (key) => [...us, ...them].find((x) => x.key === key);
  const until = (h) => new Date(s.now + h * H).toISOString();
  return {
    get state() { return s; },
    /** The club's queue: another sport, another race. */
    queue(q) { sport = RACE.queues.includes(q) ? q : 'run'; deal(); s.me.calls = null; lobby(); return s; },
    /** Your call, in km a sport: { run: 20 }. */
    call(k) { you.calls = Object.fromEntries(Object.entries(k).filter(([, n]) => n > 0)); you.leg = Object.keys(you.calls)[0]; s.me.calls = you.calls; lobby(); return s; },
    nudge(key) { find(key).nudged = true; if (s.phase === 'call') lobby(); else draw(); return s; },
    /** A card from the box: on a racer, on your club, or on you (race_throw). */
    throw(kind, target, value) {
      const fx = (p, k, v = true) => { p.fx = { ...p.fx, [k]: v }; };
      if (kind === 'banana' || kind === 'gel') find(target)[kind] = { by: 'me' };
      else if (kind === 'mark') fx(find(target), 'mark', 'me');
      else if (kind === 'buddy' || kind === 'draft') { fx(find(target), kind, 'me'); fx(you, kind, target); }
      else if (kind === 'headwind') fx(find(target), 'headwind', 'me');
      else if (kind === 'espresso') fx(you, 'espresso');
      else if (kind === 'drone') { s.race.peek = s.now; }
      else if (kind === 'recall') { you.calls = { ...you.calls, [target]: value }; fx(you, 'recall'); }
      else if (kind === 'poker') fx(you, 'poker');
      else if (kind === 'envelope') fx(you, 'envelope', until(value));
      else if (kind === 'flare') s.race.fx[1] = {};
      else s.race.fx[0] = { ...s.race.fx[0], [kind]: until(BLUFF.cards[kind]) };
      s.me.item = { kind, target }; s.me.box = false; s.me.hand = null; draw(); return s;
    },
    emote(e) { you.emote = e; you.emoteAt = Date.now(); if (s.race) draw(); return s; },
    /** On to the next part of the weekend. `k`: how much of your call you train in the end. */
    next(k = 1) {
      const to = { call: 'ready', ready: 'race', race: 'fog', fog: 'done' }[s.phase]; if (!to) return s;
      s.phase = to; s.now = go + AT[to] * H;
      if (to === 'ready') {
        you.total = { ...you.calls }; s.in = null; s.out = null;
        s.race = { id: 0, v: 3, size: us.length, sport, fx: [{}, {}], won: null };
      }
      if (to === 'race') {
        you.banana = { by: them[0].key };   // a boss doesn't believe you
        s.race.fx[1] = { fog: new Date(go + (FOG + BLUFF.cards.fog) * H).toISOString() };   // and they hide, so a flare has something to clear
        Object.assign(s.me, { box: true, item: null, hand: ['banana', 'gel', ...[...BLUFF.cards.deal, ...RACE.cards.deal].filter((c) => c !== 'relic').sort(() => rnd() - 0.5).slice(0, 2)] });
      }
      if (to === 'fog') { s.me.box = false; s.race.fx[1] = {}; }
      if (to === 'done') you.total = Object.fromEntries(Object.entries(you.calls).map(([sp, n]) => [sp, n * k]));
      draw(); return s;
    },
  };
}
