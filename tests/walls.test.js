import { test } from 'node:test';
import assert from 'node:assert/strict';
import { budget, clean, pieces, buildable, STYLES, kindOf, unitOf, snap, grow, row, shift, sides, nearest, roomFor } from '../js/core/walls.js';

const g = { cols: 10, rows: 10, blocked: [[0, 0, 2, 2]] };

test('budget: 5 a level, 50 at most', () => {
  assert.equal(budget(1), 5);
  assert.equal(budget(4), 20);
  assert.equal(budget(10), 50);
  assert.equal(budget(14), 50);
  assert.equal(budget(0), 5);
});

test('a wall is 2 x 2 tiles on the base, 1 in the club room', () => {
  assert.equal(unitOf('plot-48'), 2);
  assert.equal(unitOf('club-32'), 1);
  assert.deepEqual(snap(5, 6, 2), [4, 6]);
  assert.deepEqual(snap(5, 6, 1), [5, 6]);
  assert.equal(buildable(g, 4, 4, 2), true);
  assert.equal(buildable(g, 5, 4, 2), false);   // not on a wall's corner
  assert.equal(buildable(g, 0, 2, 2), true);
  assert.equal(buildable(g, 8, 8, 2), true);
  assert.equal(buildable({ ...g, blocked: [[5, 5, 6, 6]] }, 4, 4, 2), false);   // one of its tiles is blocked
  assert.deepEqual(pieces({ '4,4': 'brick', '6,4': 'brick' }, 2).find((p) => p.u === 4).e, true);
});

test('buildable: on the grid, off blocked tiles', () => {
  assert.equal(buildable(g, 5, 5), true);
  assert.equal(buildable(g, 1, 1), false);
  assert.equal(buildable(g, 10, 3), false);
  assert.equal(buildable(g, -1, 3), false);
});

test('pieces join neighbours once, side by side only', () => {
  const p = pieces({ '3,3': 'brick', '4,3': 'brick', '3,4': 'hedge', '4,4': 'brick' });
  const at = (u, v) => p.find((x) => x.u === u && x.v === v);
  assert.deepEqual([at(3, 3).e, at(3, 3).s], [true, true]);
  assert.deepEqual([at(4, 4).e, at(4, 4).s], [false, false]);
  assert.equal(pieces({ '3,3': 'brick', '4,4': 'brick' }).some((x) => x.e || x.s), false);
});

test('clean drops unknown styles, blocked tiles and walls over the budget', () => {
  const out = clean({ '1,1': 'brick', '3,3': 'lava', '4,4': 'panel', '5,5': 'brick', '6,6': 'hedge', '7,7': 'glass' }, g, 'garden', 2);
  assert.deepEqual(out, { '5,5': 'brick', '6,6': 'hedge' });
});

test('club room has its own panel; wood stays out of the garden', () => {
  assert.equal(kindOf('club-32'), 'club');
  assert.ok(STYLES.club.includes('panel'));
  assert.ok(!STYLES.garden.includes('panel'));
});

test('growing a wall: up to the budget, round nothing, past walls already there', () => {
  const w = { '4,4': 'brick', '6,4': 'hedge' };
  const r = grow(w, '4,4', '+u', 9, g, 50, 2);
  assert.deepEqual(Object.keys(r.walls).sort(), ['4,4', '6,4', '8,4']); assert.equal(r.end, '8,4');
  assert.equal(r.walls['6,4'], 'hedge'); assert.equal(r.walls['8,4'], 'brick');
  const f = grow({ '4,4': 'glass' }, '4,4', '+v', 3, g, 2, 2);
  assert.equal(f.full, true); assert.equal(f.end, '4,6');
  // something standing in the way stops it
  assert.equal(grow({ '4,4': 'glass' }, '4,4', '+v', 3, g, 50, 2, (u, v) => v === 7).end, '4,4');
  assert.deepEqual(sides('4,4', 2).map((s) => [s.dir, s.u, s.v]), [['+u', 6, 4], ['-u', 2, 4], ['+v', 4, 6], ['-v', 4, 2]]);
});

test('a row, and moving it together', () => {
  const w = { '4,4': 'brick', '6,4': 'brick', '8,4': 'brick', '4,6': 'hedge' };
  assert.deepEqual(row(w, '6,4', 'u', 2), ['4,4', '6,4', '8,4']);
  assert.deepEqual(row(w, '6,4', 'v', 2), ['6,4']);
  const m = shift(w, ['4,4', '6,4', '8,4'], 0, 4, g, 2);
  assert.equal(m.ok, true); assert.deepEqual(m.keys, ['4,8', '6,8', '8,8']); assert.equal(m.walls['4,6'], 'hedge');
  assert.equal(shift(w, ['4,4', '6,4', '8,4'], 0, 2, g, 2).ok, false);   // onto the hedge
  assert.equal(shift(w, ['4,4', '6,4', '8,4'], 2, 0, g, 2).ok, false);   // off the floor
  assert.equal(roomFor(g, w, 4, 4, 2), false);
  assert.deepEqual(nearest(g, w, 7, 7, 2), [6, 6]);
});
