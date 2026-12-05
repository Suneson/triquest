// The Siege and Club Wars rules (js/core/siege.js): the board, moves, terrain access, formations and the
// capped damage.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  COLS, ROWS, CAP, RULES, BOSS_HEX, CAMP_HEX, key, neighbours, distance, makeBoard, cellAt, canEnter, reachable,
  countedIn, movesEarned, access, hit, applyHit, bossHp, drafts, relays, clubHour, strikesOf, stanceOf,
  siegeWindow, warWindow, defence, visible, flagsHeld, canPush, sportOf, counts, isArenaRing,
} from '../js/core/siege.js';

const H = 3600e3;
const T0 = Date.UTC(2026, 11, 4, 8);   // a Friday morning
const wo = (type, min, km, at, extra = {}) => ({ type, strava_activity_id: 1, actual: { movingSec: min * 60, distanceKm: km, startUtc: new Date(at).toISOString() }, ...extra });

test('neighbours and distance agree on a flat-top odd-q board', () => {
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
    const ns = neighbours(c, r);
    assert.ok(ns.length >= 2 && ns.length <= 6);
    for (const n of ns) assert.equal(distance([c, r], n), 1, `${c},${r} -> ${n}`);
  }
  assert.equal(neighbours(2, 3).length, 6);
  assert.equal(distance(CAMP_HEX, BOSS_HEX), ROWS - 1);
});

test('the siege board: arena round the boss, camp at the bottom, three aid stations apart, the same for everyone', () => {
  const b = makeBoard('iron-coach');
  assert.equal(b.cells.size, COLS * ROWS);
  assert.equal(cellAt(b, ...BOSS_HEX).terrain, 'arena');
  assert.equal(cellAt(b, ...CAMP_HEX).terrain, 'camp');
  for (const n of neighbours(...BOSS_HEX)) assert.ok(isArenaRing(b, ...n));
  const aids = [...b.cells.values()].filter((x) => x.terrain === 'aid');
  assert.equal(aids.length, 3);
  assert.deepEqual(makeBoard('iron-coach').cells, b.cells);
  assert.notDeepEqual(makeBoard('other-boss').cells, b.cells);
});

test('the war board: a fort at each end and a row of five flags', () => {
  const b = makeBoard('w1', 'war');
  assert.equal([...b.cells.values()].filter((x) => x.terrain === 'fort').length, 2);
  assert.equal([...b.cells.values()].filter((x) => x.terrain === 'flag').length, COLS);
  assert.equal(canEnter(b, 2, 0, new Set(['run', 'bike', 'swim'])), false);
});

test('only Strava swims, rides and runs count; drops are 1 per 20 min, 6 a workout at most', () => {
  assert.equal(sportOf({ type: 'Ride' }), 'bike');
  assert.equal(sportOf({ type: 'Walk' }), null);
  assert.equal(counts({ type: 'Run' }), false, 'manual');
  const list = countedIn([wo('Run', 45, 10, T0), wo('Ride', 200, 80, T0 + 2 * H), wo('Swim', 30, 1.5, T0 + 30 * H), wo('Run', 60, 12, T0 - 99 * H)], T0 - H, T0 + 72 * H);
  assert.equal(list.length, 3);
  assert.equal(movesEarned(list), 2 + 6 + 1);   // 2, then 10 capped at 6, then 1
});

test('terrain needs its sport in the last 48 hours; pieces block; the boss hex is never entered', () => {
  const b = makeBoard('iron-coach');
  const list = countedIn([wo('Run', 30, 6, T0)], 0, Infinity);
  const sports = access(list, T0 + H);
  assert.deepEqual([...sports], ['run']);
  assert.equal(access(list, T0 + 49 * H).size, 0);
  const reach = reachable(b, CAMP_HEX, 10, new Set(['run', 'bike', 'swim']));
  assert.ok(!reach.has(key(...BOSS_HEX)));
  for (const v of reach.values()) assert.equal(v.path.length, v.cost);
  const water = [...b.cells.values()].find((x) => x.terrain === 'water');
  assert.equal(canEnter(b, water.c, water.r, new Set(['run'])), false);
  assert.equal(canEnter(b, water.c, water.r, new Set(['swim'])), true);
  const n = neighbours(...CAMP_HEX)[0];
  assert.ok(!reachable(b, CAMP_HEX, 1, new Set(['run', 'bike', 'swim']), new Set([key(...n)])).has(key(...n)));
});

test('the damage: bonuses add up but stop at +60%; aid holder, bonk and shield halve', () => {
  const b = makeBoard('iron-coach');
  const plain = hit({ piece: { c: 2, r: 6 }, sport: 'run', wkm: 10, board: b });
  assert.equal(plain.dmg, 10);
  const deep = hit({ piece: { c: 2, r: 1 }, sport: 'run', wkm: 10, board: b });
  assert.equal(deep.dmg, 12);   // row 1: ×1.2 (depth 5)
  const all = hit({ piece: { c: 2, r: 1 }, sport: 'run', wkm: 10, board: b, boss: { sport: 'running' }, stance: 'road', drafting: true, relay: true, clubHour: true, breakaway: true });
  assert.equal(all.bonusPct, CAP);
  assert.ok(all.capped);
  assert.equal(all.dmg, 16);
  assert.equal(hit({ piece: { c: 2, r: 6 }, sport: 'run', wkm: 10, board: b, onAid: true, bonked: true }).dmg, 2.5);
  assert.equal(hit({ piece: { c: 2, r: 6 }, sport: 'bike', wkm: 10, board: b, boss: { sport: 'running' }, shieldUp: true }).dmg, 5);
  assert.equal(hit({ piece: { c: 2, r: 6 }, sport: 'run', wkm: 10, board: b, boss: { sport: 'running' }, shieldUp: true }).dmg, 13);
});

test('the boss: shield at half HP, broken by its weak sport; the last 10% only from the arena ring', () => {
  const max = bossHp(5);
  assert.equal(max, 5 * RULES.hpPerMember);
  let s = { hp: max, max };
  s = applyHit(s, { dmg: max * 0.55, base: max * 0.55 });
  assert.ok(s.shieldUp);
  s = applyHit(s, { dmg: 1, base: RULES.shieldKm }, { weak: true });
  assert.equal(s.shieldUp, false);
  assert.ok(s.shieldBroken);
  s = applyHit(s, { dmg: max, base: max });
  assert.equal(s.hp, max * RULES.finishShare);
  s = applyHit(s, { dmg: max, base: max }, { onRing: true });
  assert.equal(s.hp, 0);
});

test('formations: a draft line, a relay triangle, a club hour', () => {
  const last = (sport, at) => ({ sport, at });
  const line = [
    { id: 'a', c: 1, r: 2, last: last('bike', T0) },
    { id: 'b', c: 1, r: 3, last: last('bike', T0 + 2 * H) },
    { id: 'c', c: 1, r: 4, last: last('bike', T0 + 20 * H) },
  ];
  assert.deepEqual(drafts(line), [{ leader: 'a', riders: ['b'] }]);
  const tri = [
    { id: 's', c: 2, r: 3, last: last('swim', T0) },
    { id: 'k', c: 2, r: 4, last: last('bike', T0) },
    { id: 'n', c: 3, r: 3, last: last('run', T0) },
  ];
  assert.equal(distance([2, 3], [3, 3]), 1);
  assert.deepEqual(relays(tri), [['s', 'k', 'n']]);
  assert.equal(clubHour([T0, T0 + 30 * 60e3, T0 + 80 * 60e3], T0), true);
  assert.equal(clubHour([T0, T0 + 3 * H], T0), false);
});

test('strikes and stance are the same for everyone and never hit the camp or arena', () => {
  const b = makeBoard('iron-coach');
  const s = strikesOf(b, 'iron-coach', T0);
  assert.equal(s.length, RULES.strikes);
  assert.deepEqual(strikesOf(b, 'iron-coach', T0 + H), s);
  for (const [c, r] of s) assert.ok(!['camp', 'arena'].includes(cellAt(b, c, r).terrain));
  assert.ok(['road', 'hill', 'water'].includes(stanceOf('iron-coach', T0)));
});

test('the weekend and midweek windows', () => {
  const w = siegeWindow(T0);
  assert.equal(new Date(w.start).getUTCDay(), 5);
  assert.ok(w.live);
  assert.equal(siegeWindow(Date.UTC(2026, 11, 2)).live, false);   // Wednesday
  const m = warWindow(Date.UTC(2026, 11, 2));
  assert.equal(new Date(m.start).getUTCDay(), 1);
  assert.ok(m.live);
  assert.equal(warWindow(T0).live, false);
});

test('club wars: defence caps at 30%, fog shows 2 hexes round your pieces, flags and push-back', () => {
  const b = makeBoard('w1', 'war');
  const mine = [0, 1, 2, 3, 4, 0, 1, 2].map((c, i) => ({ c, r: i < 5 ? 6 : 5 }));
  assert.equal(defence(mine, 'home'), RULES.defendMax);
  const v = visible([{ c: 2, r: 3 }], 'home');
  assert.ok(v.has(key(2, 1)) && !v.has(key(2, 0)));
  assert.equal(flagsHeld(b, [{ c: 0, r: 3 }, { c: 4, r: 3 }, { c: 2, r: 5 }]), 2);
  assert.equal(canPush(20, 12), true);
  assert.equal(canPush(12, 12), false);
});
