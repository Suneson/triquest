// Training and recovering in the club (js/core/drills.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DRILLS, emptyDrills, normaliseDrills, levelOpen, drillLevel, startDrill, drillNow, cancelDrill,
  startRecovery, cancelRecovery, recoveryNow, settle, clearResult, drillOfItem, recoveryOfItem,
} from '../js/core/drills.js';

const MIN = 60e3;
const fresh = () => normaliseDrills(null);

test('level 1 is a 1 km run in 6 minutes; only it is open to begin with', () => {
  assert.deepEqual([drillLevel('run', 1).km, drillLevel('run', 1).min], [1, 6]);
  assert.ok(DRILLS.run.levels.some((l) => l.pace), 'some levels are a time to beat');
  assert.equal(levelOpen(fresh(), 'run'), 1);
  assert.equal(startDrill(fresh(), 'run', 2, { now: 0 }).error, 'locked');
});

test('a drill costs nothing, always finishes and opens the next level', () => {
  const { drills } = startDrill(fresh(), 'run', 1, { now: 0 });
  assert.equal(drillNow(drills.active, 3 * MIN).km, 0.5);
  assert.equal(settle(drills, 5 * MIN).changed, false);
  const r = settle(drills, 6 * MIN).drills;
  assert.equal(r.active, null); assert.equal(levelOpen(r, 'run'), 2); assert.equal(r.result.opened, 2);
  assert.equal(clearResult(r).result, null);
  // a level done again opens nothing new
  const again = settle(startDrill(r, 'run', 1, { now: 0 }).drills, 6 * MIN).drills;
  assert.equal(again.result.opened, null); assert.equal(levelOpen(again, 'run'), 2);
  assert.equal(levelOpen(cancelDrill(drills), 'run'), 1);
});

test('one thing at a time; a recovery machine runs its minutes', () => {
  const { drills } = startDrill(fresh(), 'run', 1, { now: 0 });
  assert.equal(startRecovery(drills, 'ice-bath', { now: 0 }).error, 'busy');
  const rec = startRecovery(fresh(), 'ice-bath', { now: 0 }).drills;
  assert.equal(startDrill(rec, 'run', 1, { now: 0 }).error, 'busy');
  assert.equal(recoveryNow(rec.recovering, 5 * MIN).share, 0.5);
  assert.equal(settle(rec, 10 * MIN).drills.result.tool, 'ice-bath');
  assert.equal(cancelRecovery(rec).recovering, null);
});

test('items know what they open; broken saved state goes back to empty', () => {
  assert.equal(drillOfItem('treadmill-t3'), 'run'); assert.equal(drillOfItem('ice-bath'), null); assert.equal(recoveryOfItem('ice-bath'), 'ice-bath');
  const d = normaliseDrills({ levels: { run: 99 }, active: { kind: 'nope' }, recovering: { tool: 'x' } });
  assert.equal(d.levels.run, DRILLS.run.levels.length); assert.equal(d.active, null); assert.equal(d.recovering, null);
  // one started before stamina went carries on to its end
  const old = normaliseDrills({ active: { kind: 'run', level: 1, startedAt: 0, endAt: 6 * MIN, cost: 10, from: 2 } });
  assert.equal(settle(old, 6 * MIN).drills.result.opened, 2);
  assert.deepEqual(emptyDrills().levels, {});
});
