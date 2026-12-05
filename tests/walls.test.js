import { test } from 'node:test';
import assert from 'node:assert/strict';
import { budget, clean, lay, erase, pieces, buildable, STYLES, kindOf, unitOf, snap, line } from '../js/core/walls.js';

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

test('a stroke is a straight line, the way it went furthest', () => {
  assert.deepEqual(line({ u: 2, v: 2 }, { u: 7, v: 3 }), [[2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 2]]);
  assert.deepEqual(line({ u: 2, v: 2 }, { u: 3, v: -1 }), [[2, 2], [2, 1], [2, 0], [2, -1]]);
  assert.deepEqual(line({ u: 3, v: 3 }, { u: 9, v: 4 }, 2), [[2, 2], [4, 2], [6, 2], [8, 2]]);
  assert.deepEqual(line({ u: 3, v: 3 }, { u: 3, v: 3 }, 2), [[2, 2]]);
});

test('buildable: on the grid, off blocked tiles', () => {
  assert.equal(buildable(g, 5, 5), true);
  assert.equal(buildable(g, 1, 1), false);
  assert.equal(buildable(g, 10, 3), false);
  assert.equal(buildable(g, -1, 3), false);
});

test('lay stops at the budget and says so', () => {
  const r = lay({}, [[3, 3], [4, 3], [5, 3], [6, 3]], 'brick', g, 3);
  assert.equal(Object.keys(r.walls).length, 3);
  assert.equal(r.full, true);
  // restyling a wall already there costs nothing
  const r2 = lay(r.walls, [[3, 3]], 'glass', g, 3);
  assert.equal(r2.walls['3,3'], 'glass'); assert.equal(r2.full, false);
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
  assert.deepEqual(erase({ '5,5': 'brick' }, [[5, 5]]), {});
});

test('club room has its own panel; wood stays out of the garden', () => {
  assert.equal(kindOf('club-32'), 'club');
  assert.ok(STYLES.club.includes('panel'));
  assert.ok(!STYLES.garden.includes('panel'));
});
