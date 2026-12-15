// guide.test.js: the first-run guide's unlocks (js/core/guide.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isOpen, blocker, start, newlyOpen, nextUp, stepOfTab, guideState, wantsIntro, GUIDE_STEPS } from '../js/core/guide.js';

const fresh = (p) => start(null, p);

test('a new player can go to the Journal, 1v1 and Clubs at once; chests and the club race open on their own event', () => {
  const p = { level: 1, workouts: 0, club: false };
  const g = fresh(p);
  assert.equal(g.veteran, false);
  assert.deepEqual(GUIDE_STEPS.filter((s) => isOpen(s.id, p, g)).map((s) => s.id), ['journal', 'ranked', 'clubs']);
  assert.ok(isOpen('chests', { ...p, workouts: 1 }, g));
  assert.ok(!isOpen('war', { ...p, level: 4 }, g));
  assert.ok(isOpen('war', { ...p, club: true }, g));
});

test('what blocks a step is said plainly', () => {
  const g = fresh({ level: 1 });
  assert.equal(blocker('ranked', { level: 1 }, g), null);
  assert.deepEqual(blocker('chests', { level: 1, workouts: 0 }, g), { kind: 'workouts', n: 1 });
  assert.deepEqual(blocker('war', { level: 5, club: false }, g), { kind: 'club' });
  assert.equal(blocker('journal', { level: 1 }, g), null);
  assert.deepEqual(nextUp({ level: 1, workouts: 0 }, g), { id: 'chests', blocker: { kind: 'workouts', n: 1 } });
});

test('someone already playing is a veteran: all open, nothing announced, intros still once', () => {
  const g = start(null, { level: 7, workouts: 3 });
  assert.equal(g.veteran, true);
  assert.ok(GUIDE_STEPS.every((s) => isOpen(s.id, { level: 1 }, g)));
  assert.deepEqual(newlyOpen({ level: 1 }, g), []);
  assert.ok(wantsIntro('ranked', g));
  assert.equal(start(null, { level: 2, workouts: 12 }).veteran, true);
  // the state, once kept, isn't worked out again
  assert.equal(start({ ...guideState(null), v: 1 }, { level: 9 }).veteran, false);
});

test('a step is announced once it opens, and tabs map to steps', () => {
  const g = fresh({ level: 1 });
  assert.ok(newlyOpen({ level: 3, workouts: 2 }, g).includes('chests'));
  g.told.chests = 1;
  assert.ok(!newlyOpen({ level: 3, workouts: 2 }, g).includes('chests'));
  assert.equal(stepOfTab('battle'), 'ranked');
  assert.equal(stepOfTab('club'), 'clubs');
  for (const tab of ['home', 'chat', 'leaderboards']) assert.equal(stepOfTab(tab), null);
});
