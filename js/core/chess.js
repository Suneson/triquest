// chess.js: chess, every rule of it (the club room's board, js/app/chess-view.js). Pure.
//
// A position is { b, turn, castle, ep, half }: b is 64 squares from a8 to h1 ('P' white pawn, 'p' black, '' empty),
// castle the rights left ('KQkq'), ep the square a pawn just jumped over or -1, half the moves since a capture or a
// pawn's move. A move is 'e2e4', or 'e7e8q' when a pawn becomes another piece. A game is its list of moves.

export const START = Object.freeze({ b: [...'rnbqkbnrpppppppp'.padEnd(48, ' ').concat('PPPPPPPPRNBQKBNR')].map((c) => c.trim()), turn: 'w', castle: 'KQkq', ep: -1, half: 0 });
export const sqName = (i) => 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8));
export const sqIndex = (s) => 'abcdefgh'.indexOf(s[0]) + (8 - Number(s[1])) * 8;
export const colour = (p) => (!p ? null : p === p.toUpperCase() ? 'w' : 'b');
const other = (c) => (c === 'w' ? 'b' : 'w');
const ROOK = [[0, 1], [0, -1], [1, 0], [-1, 0]]; const BISHOP = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const ALL = [...ROOK, ...BISHOP];
const KNIGHT = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const step = (i, [dr, dc]) => { const r = Math.floor(i / 8) + dr; const c = (i % 8) + dc; return r < 0 || r > 7 || c < 0 || c > 7 ? -1 : r * 8 + c; };

/** Is square i attacked by colour `by`? */
export function attacked(b, i, by) {
  const is = (j, p) => j >= 0 && b[j] === (by === 'w' ? p.toUpperCase() : p);
  const dr = by === 'w' ? 1 : -1;   // a white pawn attacks upwards, so it stands a row below
  if (is(step(i, [dr, 1]), 'p') || is(step(i, [dr, -1]), 'p')) return true;
  if (KNIGHT.some((d) => is(step(i, d), 'n')) || ALL.some((d) => is(step(i, d), 'k'))) return true;
  const ray = (dirs, kinds) => dirs.some((d) => { let j = step(i, d); while (j >= 0 && !b[j]) j = step(j, d); return kinds.some((k) => is(j, k)); });
  return ray(ROOK, ['r', 'q']) || ray(BISHOP, ['b', 'q']);
}
export const inCheck = (pos, c = pos.turn) => attacked(pos.b, pos.b.indexOf(c === 'w' ? 'K' : 'k'), other(c));

/** The position after a move (not checked: use `play`). */
function after(pos, m) {
  const from = sqIndex(m); const to = sqIndex(m.slice(2)); const b = [...pos.b]; const p = b[from]; const k = p.toLowerCase();
  const took = !!b[to];
  b[from] = ''; b[to] = m[4] ? (pos.turn === 'w' ? m[4].toUpperCase() : m[4]) : p;
  if (k === 'p' && to === pos.ep) b[to + (pos.turn === 'w' ? 8 : -8)] = '';
  if (k === 'k' && Math.abs(to - from) === 2) { const r = to > from ? from + 3 : from - 4; b[(from + to) / 2] = b[r]; b[r] = ''; }
  let castle = pos.castle;
  for (const [sq, rights] of [[60, 'KQ'], [63, 'K'], [56, 'Q'], [4, 'kq'], [7, 'k'], [0, 'q']]) if (from === sq || to === sq) for (const r of rights) castle = castle.replace(r, '');
  return { b, turn: other(pos.turn), castle, ep: k === 'p' && Math.abs(to - from) === 16 ? (from + to) / 2 : -1, half: k === 'p' || took ? 0 : pos.half + 1 };
}

/** Every legal move of who is to move, or only those from one square. */
export function legalMoves(pos, only = -1) {
  const { b, turn } = pos; const out = [];
  const add = (from, to) => {
    const m = sqName(from) + sqName(to);
    if (b[from].toLowerCase() === 'p' && (to < 8 || to > 55)) for (const q of 'qrbn') out.push(m + q); else out.push(m);
  };
  for (let i = 0; i < 64; i++) {
    if ((only >= 0 && i !== only) || colour(b[i]) !== turn) continue;
    const k = b[i].toLowerCase(); const free = (j) => j >= 0 && colour(b[j]) !== turn;
    if (k === 'p') {
      const up = turn === 'w' ? -1 : 1; const one = step(i, [up, 0]);
      if (one >= 0 && !b[one]) { add(i, one); const two = step(one, [up, 0]); if (Math.floor(i / 8) === (turn === 'w' ? 6 : 1) && !b[two]) add(i, two); }
      for (const dc of [1, -1]) { const j = step(i, [up, dc]); if (j >= 0 && (j === pos.ep || colour(b[j]) === other(turn))) add(i, j); }
    } else if (k === 'n' || k === 'k') {
      for (const d of k === 'n' ? KNIGHT : ALL) { const j = step(i, d); if (free(j)) add(i, j); }
      if (k === 'k' && i === (turn === 'w' ? 60 : 4) && !attacked(b, i, other(turn))) {
        const has = (r) => pos.castle.includes(turn === 'w' ? r : r.toLowerCase());
        if (has('K') && !b[i + 1] && !b[i + 2] && !attacked(b, i + 1, other(turn))) add(i, i + 2);
        if (has('Q') && !b[i - 1] && !b[i - 2] && !b[i - 3] && !attacked(b, i - 1, other(turn))) add(i, i - 2);
      }
    } else for (const d of k === 'r' ? ROOK : k === 'b' ? BISHOP : ALL) { let j = step(i, d); while (j >= 0 && !b[j]) { add(i, j); j = step(j, d); } if (free(j)) add(i, j); }
  }
  return out.filter((m) => !inCheck(after(pos, m), turn));
}
/** The position after a legal move, or null. */
export const play = (pos, m) => (legalMoves(pos, sqIndex(m)).includes(m) ? after(pos, m) : null);

/** Neither side can ever mate: bare kings, one knight or bishop, or bishops all on one colour. */
function bare(b) {
  const men = b.map((p, i) => [p.toLowerCase(), i]).filter(([p]) => p && p !== 'k');
  if (men.length <= 1) return men.every(([p]) => p === 'n' || p === 'b');
  return men.every(([p, i]) => p === 'b' && (Math.floor(i / 8) + i) % 2 === (Math.floor(men[0][1] / 8) + men[0][1]) % 2);
}
// the same position: board, who moves, the rights, and an en passant that could really be taken
const keyOf = (pos) => `${pos.b.map((p) => p || '.').join('')}${pos.turn}${pos.castle}${pos.ep >= 0 && legalMoves(pos).some((m) => sqIndex(m.slice(2)) === pos.ep && pos.b[sqIndex(m)].toLowerCase() === 'p') ? pos.ep : ''}`;

/**
 * A whole game from its moves: { pos, check, over, last, taken: { w, b }, ok }. `over`: how it ended ('mate', 'stalemate',
 * 'repetition', 'fifty', 'material') or null. `ok` is false when a move wasn't legal: it stops there.
 */
export function replay(moves = []) {
  let pos = START; const seen = new Map(); const taken = { w: [], b: [] }; let ok = true; let last = null;
  const see = () => { const k = keyOf(pos); seen.set(k, (seen.get(k) || 0) + 1); return seen.get(k); };
  let times = see();
  for (const m of moves) {
    const next = play(pos, m);
    if (!next) { ok = false; break; }
    const to = sqIndex(m.slice(2)); const p = pos.b[to] || (pos.b[sqIndex(m)].toLowerCase() === 'p' && to === pos.ep ? (pos.turn === 'w' ? 'p' : 'P') : '');
    if (p) taken[colour(p)].push(p);
    pos = next; last = m; times = see();
  }
  const check = inCheck(pos); const stuck = !legalMoves(pos).length;
  const over = stuck ? (check ? 'mate' : 'stalemate') : times >= 3 ? 'repetition' : pos.half >= 100 ? 'fifty' : bare(pos.b) ? 'material' : null;
  return { pos, check, over, last, taken, ok };
}
