// dock.test.js: the dock's sums (js/core/dock-math.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { project, rubber, held, nearest, cover, stretch } from '../js/core/dock-math.js';

const C = [40, 112, 184, 256, 328];

test('the highlight is the finger between the ends, and gives less and less past them', () => {
  assert.equal(held(150, C), 150);
  const a = C[0] - held(C[0] - 40, C); const b = C[0] - held(C[0] - 80, C);
  assert.ok(a > 0 && a < 40, String(a));
  assert.ok(b > a && b - a < a, 'the second 40 px gives less than the first');
  assert.ok(Math.abs(held(C[4] + 40, C) - C[4] - a) < 1e-9);
  assert.equal(rubber(0, 72), 0);
});
test('a flick goes on to the next tab, a slow release stays', () => {
  assert.equal(nearest(112 + 20 + project(0.5), C), 2);
  assert.equal(nearest(112 + 20 + project(0.05), C), 1);
});
test('an icon swells as the highlight covers it', () => {
  assert.equal(cover(112, 112, 72), 1);
  assert.equal(cover(184, 112, 72), 0);
  assert.ok(Math.abs(cover(148, 112, 72) - 0.5) < 1e-9);
});
test('the stretch is capped', () => {
  assert.equal(stretch(0).x, 1);
  assert.ok(stretch(50).x <= 1.125 && stretch(50).y > 0.9);
});
