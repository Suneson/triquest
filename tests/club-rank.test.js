import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clubRankOf, rankLabel, CLUB_RANKS, CHALLENGER } from '../js/core/club-rank.js';

test('club ranks: 10 races, three divisions each but Challenger', () => {
  assert.equal(CLUB_RANKS.length, 10);
  assert.deepEqual([0, 19, 20, 40, 60].map((p) => rankLabel(clubRankOf(p))), ['Bronze III', 'Bronze III', 'Bronze II', 'Bronze I', 'Silver III']);
  assert.equal(CHALLENGER, 1080);
  assert.deepEqual([rankLabel(clubRankOf(CHALLENGER - 1)), rankLabel(clubRankOf(CHALLENGER))], ['MOSKE I', 'Challenger']);
  // every division is wider than the one a rank below, and the steps join up
  let last = 0; let w = 0;
  for (let p = 0; p < CHALLENGER; p++) { const r = clubRankOf(p); if (r.from !== last) { assert.equal(r.from, last + w); } if (p === r.from) { assert.ok(r.to - r.from >= w); w = r.to - r.from; last = r.from; } }
  assert.deepEqual([clubRankOf(-5).rank, clubRankOf('x').rank, clubRankOf(30).k], [0, 0, 0.5]);
});
