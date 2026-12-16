// chess-view.js: chess on the club room's table. A game goes on over days: make your move, they get a note, and you
// can play at any hour. Every rule is js/core/chess.js; the server keeps the moves and whose turn it is.

import { esc } from './ui.js';
import { svg } from '../core/icons.js';
import { t } from '../core/i18n.js';
import { toast, playPlace } from './effects.js';
import { haptic } from './haptics.js';
import { clubSheet, say } from './club-sheet.js';
import { ago } from './club-base-view.js';
import { chessGames, chessStart, chessMove, chessEnd, myId } from './club-base-state.js';
import { clubState } from './clubs-state.js';
import { replay, legalMoves, play, sqName, sqIndex, colour } from '../core/chess.js';
import { serverNow } from './gear-state.js';

const DAYS3 = 3 * 864e5;

// the pieces, drawn flat until they're painted (45 x 45)
const BASE = 'M11 39h23l-2-5H13z';
const MEN = {
  p: `M22.5 10a5.5 5.5 0 0 1 3.6 9.6c3.2 1.6 4.2 5 2.6 7.6 2.2 1.7 3.3 4 3.6 6.8H12.7c.3-2.8 1.4-5.1 3.6-6.8-1.6-2.6-.6-6 2.6-7.6A5.5 5.5 0 0 1 22.5 10z${BASE}`,
  r: `M12 9h5v4h3.5V9h4v4H28V9h5v8l-3 3v11l2 3H13l2-3V20l-3-3z${BASE}`,
  n: `M20 8l3 3c8 1 11 8 10.5 23H15c0-7 8-8 7.5-14-3 2-5 4.5-8 5.5l-3-3.5 4.5-10z${BASE}`,
  b: `M22.5 6a3 3 0 0 1 2 5.2c5 3.5 7.5 8 6 13-.6 2-2 3.3-3.5 4.3l2 5.5H16l2-5.5c-1.5-1-2.9-2.3-3.5-4.3-1.5-5 1-9.5 6-13a3 3 0 0 1 2-5.2z${BASE}`,
  q: `M12.5 34l-5.5-19 7 8 2-12 6.5 10 6.5-10 2 12 7-8-5.5 19z${BASE}`,
  k: `M21 5h3v3h3v3h-3v4c9-4 15 3 10 10l-3 9H14l-3-9c-5-7 1-14 10-10v-4h-3V8h3z${BASE}`,
};
const man = (p) => `<svg class="ch-man is-${colour(p)}" viewBox="0 0 45 45" aria-hidden="true"><path d="${MEN[p.toLowerCase()]}"/></svg>`;

const sideOf = (g) => (g.white === myId() ? 'w' : g.black === myId() ? 'b' : null);
const myTurn = (g) => !g.ended_at && sideOf(g) === (g.moves.length % 2 ? 'b' : 'w');
const other = (g) => (sideOf(g) === 'b' ? g.white_name : g.black_name);
const titleOf = (g) => (sideOf(g) ? t('clubBase.chess.vs', { name: other(g) }) : `${g.white_name} · ${g.black_name}`);
const endText = (g) => {
  const me = sideOf(g); const why = t(`clubBase.chess.how.${g.how}`);
  if (g.result === 'draw') return t('clubBase.chess.draw', { why });
  if (me) return t((g.result === 'white') === (me === 'w') ? 'clubBase.chess.won' : 'clubBase.chess.lost', { why });
  return t('clubBase.chess.wonBy', { name: g.result === 'white' ? g.white_name : g.black_name, why });
};
const turnText = (g) => (g.ended_at ? endText(g) : myTurn(g) ? t('clubBase.chess.yours') : sideOf(g) ? t('clubBase.chess.theirs', { name: other(g) }) : t('clubBase.chess.watch'));
const dark = (i) => (Math.floor(i / 8) + i) % 2 === 1;
const squares = (pos, flip) => { const a = pos.b.map((p, i) => [i, p]); return flip ? a.reverse() : a; };
const mini = (g) => `<span class="ch-mini" aria-hidden="true">${squares(replay(g.moves).pos, sideOf(g) === 'b').map(([i, p]) => `<i class="${dark(i) ? 'is-dark' : ''}">${p ? man(p) : ''}</i>`).join('')}</span>`;

/** The club's games, and a new one against a clubmate. */
export function openChess() {
  let games = []; let picking = false;
  const took = (n) => { games = n; draw(); };
  const s = clubSheet('club-chess', { title: esc(t('clubBase.chess.title')), onTap: (act, b) => {
    if (act === 'open') { haptic('tick'); openGame(games.find((g) => g.id === Number(b.dataset.v)), took); return null; }
    if (act === 'new') { picking = !picking; haptic('tick'); draw(); return null; }
    if (act === 'with') {
      const who = b.dataset.v;
      return chessStart(who, b.dataset.name).then((n) => { picking = false; haptic('success'); took(n); openGame(games.find((g) => !g.ended_at && [g.white, g.black].includes(who) && sideOf(g)), took); });
    }
    return null;
  } });
  const draw = () => {
    const playing = new Set(games.filter((g) => !g.ended_at && sideOf(g)).flatMap((g) => [g.white, g.black]));
    const mates = (clubState().board?.members || []).filter((m) => m.user_id !== myId() && !playing.has(m.user_id));
    const order = [...games].sort((a, b) => (myTurn(b) - myTurn(a)) || (!!a.ended_at - !!b.ended_at) || Date.parse(b.moved_at) - Date.parse(a.moved_at));
    const mate = (m) => `<li><button type="button" data-cb="with" data-v="${esc(m.user_id)}" data-name="${esc(m.display_name)}"><span class="lb-avatar" aria-hidden="true">${m.avatar ? `<img src="${esc(m.avatar)}" alt="">` : esc((m.display_name || 'A').charAt(0).toUpperCase())}</span><b>${esc(m.display_name)}</b>${svg('chevron')}</button></li>`;
    const game = (g) => `<li><button type="button" class="cb-card${myTurn(g) ? ' is-turn' : ''}" data-cb="open" data-v="${g.id}">${mini(g)}<span><b>${esc(titleOf(g))}</b><small>${esc(turnText(g))}</small><small>${esc(ago(g.moved_at))}</small></span>${svg('chevron')}</button></li>`;
    s.draw(`<button type="button" class="b2 cb-wide" data-cb="new" aria-expanded="${picking}" ${mates.length ? '' : 'disabled'}>${svg('plus')} ${esc(t('clubBase.chess.new'))}</button>
      ${picking ? `<section class="cb-card"><h3>${esc(t('clubBase.chess.who'))}</h3><ul class="cb-mems">${mates.map(mate).join('')}</ul></section>` : ''}
      ${order.length ? `<ul class="cb-games">${order.map(game).join('')}</ul>` : `<p class="cb-none">${esc(t('clubBase.chess.none'))}</p>`}
      <p class="cb-note">${esc(t('clubBase.chess.slow'))}</p>`);
  };
  chessGames().then(took).catch((e) => s.fail(e));
}

/** One game. `changed(games)`: the list after a move. */
function openGame(g0, changed) {
  if (!g0) return;
  let g = g0; let from = -1; let promo = null; let poll = 0; let sending = false;
  const s = clubSheet('club-chess-game', { title: esc(titleOf(g)), cls: 'ch-sheet', onClose: () => clearInterval(poll), onTap: (act, b) => {
    if (act === 'sq') return tap(Number(b.dataset.v));
    if (act === 'promo') return move(promo + b.dataset.v);
    if (act === 'resign') return confirm(t('clubBase.chess.resignSure')) ? chessEnd(g, 'resign').then(took) : null;
    if (act === 'draw') return chessEnd(g, 'draw').then((l) => { took(l); if (!g.ended_at) toast(esc(t('clubBase.chess.offered', { name: other(g) }))); });
    if (act === 'time') return chessEnd(g, 'time').then(took);
    return null;
  } });
  const took = (list) => { const n = list.find((x) => x.id === g.id); if (n) g = n; from = -1; promo = null; draw(); changed(list); };
  const move = (m) => {
    if (!play(replay(g.moves).pos, m)) return null;
    const { over } = replay([...g.moves, m]); const was = g;
    haptic('place'); playPlace();
    g = { ...g, moves: [...g.moves, m] }; from = -1; promo = null; sending = true; draw();   // at once; taken back if the server says no
    return chessMove(was, m, over).then((l) => { sending = false; took(l); if (over) haptic('levelUp'); })
      .catch((e) => { sending = false; g = was; draw(); say(e); return chessGames().then(took).catch(() => {}); });
  };
  const tap = (i) => {
    if (!myTurn(g) || sending) return null;
    const { pos } = replay(g.moves); const can = from >= 0 ? legalMoves(pos, from).filter((m) => sqIndex(m.slice(2)) === i) : [];
    if (can.length > 1) { promo = can[0].slice(0, 4); draw(); return null; }
    if (can.length) return move(can[0]);
    from = colour(pos.b[i]) === pos.turn && i !== from ? i : -1; promo = null;
    if (from >= 0) haptic('select');
    draw(); return null;
  };
  const draw = () => {
    const r = replay(g.moves); const me = sideOf(g); const flip = me === 'b'; const mine = myTurn(g);
    const to = new Set(from >= 0 ? legalMoves(r.pos, from).map((m) => sqIndex(m.slice(2))) : []);
    const lastSq = r.last ? [sqIndex(r.last), sqIndex(r.last.slice(2))] : [];
    const king = r.check ? r.pos.b.indexOf(r.pos.turn === 'w' ? 'K' : 'k') : -1;
    const lost = (c) => `<p class="ch-took" aria-hidden="true">${[...r.taken[c]].sort().map(man).join('')}</p>`;
    const asks = g.draw_by && g.draw_by !== myId(); const late = me && !mine && !g.ended_at && serverNow() - Date.parse(g.moved_at) > DAYS3;
    const square = ([i, p]) => {
      const cls = [dark(i) && 'is-dark', i === from && 'is-from', to.has(i) && (p ? 'is-hit' : 'is-to'), lastSq.includes(i) && 'is-last', i === king && 'is-check'].filter(Boolean).join(' ');
      const name = p ? `${sqName(i)} ${t(`clubBase.chess.man.${p.toLowerCase()}`)} ${t(`clubBase.chess.${colour(p) === 'w' ? 'white' : 'black'}`)}` : sqName(i);
      return `<button type="button" data-cb="sq" data-v="${i}" class="${cls}" aria-label="${esc(name)}">${p ? man(p) : ''}</button>`;
    };
    s.draw(`<p class="ch-line${mine ? ' is-turn' : ''}" role="status">${esc(mine && r.check ? t('clubBase.chess.check') : turnText(g))}</p>
      ${lost(flip ? 'b' : 'w')}
      <div class="ch-board" role="group" aria-label="${esc(t('clubBase.chess.title'))}">${squares(r.pos, flip).map(square).join('')}
        ${promo ? `<div class="ch-promo" role="group" aria-label="${esc(t('clubBase.chess.promo'))}">${['q', 'r', 'b', 'n'].map((k) => `<button type="button" data-cb="promo" data-v="${k}" aria-label="${esc(t(`clubBase.chess.man.${k}`))}">${man(me === 'w' ? k.toUpperCase() : k)}</button>`).join('')}</div>` : ''}</div>
      ${lost(flip ? 'w' : 'b')}
      ${me && !g.ended_at ? `<div class="ch-acts">${late ? `<button type="button" class="b2 is-confirm" data-cb="time">${esc(t('clubBase.chess.time'))}</button>` : `<button type="button" class="b2 is-cream" data-cb="draw" ${g.draw_by === myId() ? 'disabled' : ''}>${esc(t(asks ? 'clubBase.chess.takeDraw' : 'clubBase.chess.askDraw'))}</button>`}
        <button type="button" class="b2 is-danger" data-cb="resign">${esc(t('clubBase.chess.resign'))}</button></div>` : ''}`);
  };
  draw();
  // while you look at it, their move comes in by itself
  poll = setInterval(() => {
    if (!s.open()) { clearInterval(poll); return; }
    if (document.hidden || sending || g.ended_at || myTurn(g)) return;
    chessGames().then((l) => {
      const n = l.find((x) => x.id === g.id);
      if (n && (n.moves.length !== g.moves.length || n.ended_at || n.draw_by !== g.draw_by)) { haptic('message'); took(l); }
    }).catch(() => {});
  }, 8000);
}
