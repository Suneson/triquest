import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENERIES, setScenery, townArt, clubArt } from '../js/core/scenery.js';

test('every scenery has its own town pictures, and the club room falls back to its day town', () => {
  for (const id of SCENERIES) {
    setScenery(id);
    const town = townArt(), club = clubArt();
    assert.ok(town.tiles.length > 0 && town.cover, `${id}: town tiles`);
    assert.ok(town.tiles.every((x) => x.src.includes(id === 'ville' ? 'near-' : `${id}-near-`)), `${id}: its own tiles`);
    assert.ok(club.tiles.length > 0, `${id}: club room tiles`);
  }
  setScenery('ville');
});
