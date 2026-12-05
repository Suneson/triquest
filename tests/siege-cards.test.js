import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dropsOf, dropsEarned, deckFor, queueFor, handOf, cycle, shopOf, guardsFor, hitTarget, weakestGuard, settleWager, CARDS, SPECIALS } from '../js/core/siege-cards.js';

test('drops: one per 20 minutes, 6 a workout', () => {
  assert.equal(dropsOf({ min: 59 }), 2);
  assert.equal(dropsOf({ min: 300 }), 6);
  assert.equal(dropsEarned([{ min: 40 }, { min: 200 }]), 8);
});

test('the hand cycles like a card battle', () => {
  const q = ['a', 'b', 'c', 'd', 'e'];
  assert.deepEqual(handOf(q), { hand: ['a', 'b', 'c'], next: 'd' });
  assert.deepEqual(cycle(q, 'b'), ['a', 'd', 'c', 'e', 'b'], 'the next card takes the played one\'s slot');
  assert.deepEqual(cycle(q, 'e'), q, 'only a card in hand plays');
  const deck = queueFor('siege', 'boss-1');
  assert.deepEqual([...deck].sort(), [...deckFor('siege')].sort());
  assert.deepEqual(queueFor('siege', 'boss-1'), deck, 'the same every time');
  assert.ok(deckFor('war').includes('shove') && !deckFor('siege').includes('shove'));
});

test('every card and special has a cost, modes and a target kind', () => {
  for (const c of [...Object.values(CARDS), ...Object.values(SPECIALS)]) {
    assert.ok(Number.isInteger(c.cost) && c.modes.length && ['none', 'self', 'mate', 'hex', 'foe'].includes(c.on));
  }
  assert.equal(shopOf('siege', 'x').length, 2);
  assert.ok(shopOf('war', 'x').every((id) => SPECIALS[id].modes.includes('war')));
});

test('guards: a hit spills on to the boss', () => {
  const g = guardsFor(200);
  assert.equal(Object.keys(g).length, 3);
  assert.equal(Object.values(g)[0], 12);
  const k = Object.keys(g)[0];
  const r = hitTarget(g, k, 20);
  assert.deepEqual([r.onGuard, r.toBoss, r.broke], [12, 8, k]);
  assert.equal(hitTarget(r.guards, k, 5).toBoss, 5, 'a broken guard takes nothing');
  assert.notEqual(weakestGuard(r.guards), k);
});

test('wagers: the higher stake goes through, ties hold, no answer costs 1', () => {
  assert.deepEqual(settleWager(3, 2), { result: 'through', paid: 3 });
  assert.deepEqual(settleWager(2, 2), { result: 'held', paid: 2 });
  assert.deepEqual(settleWager(5, null), { result: 'through', paid: 1 });
});
