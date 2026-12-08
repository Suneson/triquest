import test from 'node:test';
import assert from 'node:assert/strict';
import { VILLE } from '../js/core/ville-art.js';
import { BUILDERS, builderId, hasBuilder, builderCount } from '../js/core/builders.js';
import { placeablesFor, placeableById } from '../js/core/placement.js';

const huts = (inv, plot) => placeablesFor(inv, null, { plot }).filter((p) => p.id.startsWith('builder-')).map((p) => p.id);

test('you start with one builder and hire the others', () => {
  assert.equal(builderCount([]), 1);
  assert.ok(hasBuilder(BUILDERS[0], []));
  assert.ok(!hasBuilder(BUILDERS[1], []));
  assert.ok(hasBuilder(BUILDERS[1], [{ item_id: builderId(BUILDERS[1].who) }]));
  assert.ok(BUILDERS.slice(1).every((b) => b.cost > 0));
});

test('the huts are part of the town, never items on the floor', () => {
  assert.deepEqual(huts([], false), []);
  assert.deepEqual(huts([{ item_id: 'builder-gold' }], true), []);
  for (const b of BUILDERS) {
    assert.ok(VILLE.places.some((p) => p.id === builderId(b.who)), b.who);
    assert.equal(VILLE.doors[b.who].length, 2, b.who);
  }
});

test('the gel stand: a shop in the town, not an item on the floor; its picture by level', () => {
  const ids = (plot) => placeablesFor([], null, { plot }).map((p) => p.id);
  assert.ok(!ids(true).includes('gel-stand'));
  assert.ok(!ids(false).includes('gel-stand'));
  const g = placeableById('gel-stand');
  assert.equal(g.opens, 'gels');
  assert.equal(g.art({ levels: { gels: 3 }, face: 'b' }), 'icons/Items/gel-stand-t3-b.webp');
  assert.equal(g.art({}), 'icons/Items/gel-stand-t1-a.webp');
});
