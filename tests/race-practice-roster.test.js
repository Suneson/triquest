import { test } from 'node:test';
import assert from 'node:assert/strict';
import { practiceRace } from '../js/core/race-practice.js';

test('practice roster: nobody is both in and not yet', () => {
  const crew = [{ key: 'ana', name: 'Ana' }, { key: 'ben', name: 'Ben' }];
  const p = practiceRace({ crew, bots: ['a', 'b', 'c'], club: { name: 'C' }, name: 'You', rnd: () => 0.5 });
  const check = () => { const ins = p.state.in.map((x) => x.key); for (const o of p.state.out) assert.ok(!ins.includes(o.key), `${o.key} twice`); };
  check();
  p.call({ run: 20 }); check();
  assert.deepEqual(p.state.in.map((x) => x.key), ['me', 'ana']);
  p.nudge('ben'); check();
});
