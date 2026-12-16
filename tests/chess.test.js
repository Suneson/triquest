import { test } from 'node:test';
import assert from 'node:assert/strict';
import { START, legalMoves, play, replay, sqIndex } from '../js/core/chess.js';

/** A position from its FEN. */
const fen = (s) => { const [b, turn, castle, ep] = s.split(' '); return { b: [...b.replace(/\//g, '').replace(/\d/g, (n) => ' '.repeat(n))].map((c) => c.trim()), turn, castle: castle.replace('-', ''), ep: ep === '-' ? -1 : sqIndex(ep), half: 0 }; };
const perft = (pos, d) => (d === 0 ? 1 : legalMoves(pos).reduce((n, m) => n + perft(play(pos, m), d - 1), 0));

test('the number of games from known positions is the known one', () => {
  assert.equal(perft(START, 3), 8902);
  // castling, pins, en passant and promotion (the usual test positions)
  assert.equal(perft(fen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -'), 2), 2039);
  assert.equal(perft(fen('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -'), 3), 2812);
  assert.equal(perft(fen('r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -'), 3), 9467);
  assert.equal(perft(fen('rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ -'), 2), 1486);
});

test('how a game ends', () => {
  const mate = replay(['f2f3', 'e7e5', 'g2g4', 'd8h4']);
  assert.equal(mate.over, 'mate'); assert.equal(mate.pos.turn, 'w');
  assert.equal(replay('e2e3 a7a5 d1h5 a8a6 h5a5 h7h5 h2h4 a6h6 a5c7 f7f6 c7d7 e8f7 d7b7 d8d3 b7b8 d3h7 b8c8 f7g6 c8e6'.split(' ')).over, 'stalemate');
  const back = ['g1f3', 'g8f6', 'f3g1', 'f6g8'];
  assert.equal(replay(back).over, null); assert.equal(replay([...back, ...back]).over, 'repetition');
  assert.equal(replay(['e2e4', 'e7e5', 'e1e3']).ok, false, 'not a move');
  const ep = replay(['e2e4', 'a7a6', 'e4e5', 'd7d5', 'e5d6']);
  assert.ok(ep.ok); assert.deepEqual(ep.taken.b, ['p']); assert.equal(ep.pos.b[sqIndex('d5')], '');
});
