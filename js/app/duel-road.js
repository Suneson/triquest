// duel-road.js: a 1v1 on the club race's 3D road (bluff3d.js), in the arena of your rank in that ladder (bluff-set.js
// arena-*): a country lane at Bronze up to the world final's stadium at Champion. You and your rival, side by side; the
// one ahead in front. Swimmers swim, the rest run. The road stays alive while the duel's screen redraws (place()
// moves the same canvas into the new slot) and goes when the screen does (drop()).

import { loadLook } from './wardrobe-view.js';
import { prefersReducedMotion } from './effects.js';
import { esc } from './ui.js';
import { t } from '../core/i18n.js';

/**
 * Where each rank races, by sport (bluff-set.js SETS['arena-<rank>-<sport>']): Bronze rides a country lane, runs a park
 * path and swims a lake; Champion rides a city boulevard at dusk, runs the world final's stadium and swims under its
 * lights. Placement races at Bronze; the triathlon ladder in its run arena.
 */
export const ARENAS = ['bronze', 'silver', 'gold', 'platinum', 'diamond', 'champion'];
export const arenaOf = (tier) => (ARENAS.includes(tier) ? tier : 'bronze');
export const arenaMap = (tier, sport) => `arena-${arenaOf(tier)}-${['bike', 'swim'].includes(sport) ? sport : 'run'}`;

let cur = null;   // { id, host, road, opts }

const tag = (name, us) => `<span class="bl-call${us ? ' is-us' : ''}"><i>${esc(String(name || '').split(' ')[0] || '?')}</i></span>`;

async function show() {
  const c = cur; if (!c?.road) return;
  const { bodyOf, charOf } = await import('./bluff-view.js');
  if (cur !== c || !c.road) return;
  const { sport, ahead, me, them } = c.opts;
  const lane = sport === 'swim' ? 'swim' : sport === 'bike' ? 'bike' : 'run';
  const man = (p, us) => ({ key: p.key, sport: lane, body: bodyOf(p), char: charOf(p, lane), tag: tag(p.name, us) });
  const a = { key: 'me', look: loadLook(), name: me || t('chx.you') };
  const b = { key: 'them', look: null, name: them || '?' };
  c.road.show([[man(a, true)], [man(b, false)]], { on: ['me', 'them'], ahead: Math.max(-1, Math.min(1, Number(ahead) || 0)) * 0.6 });
}

/**
 * Put the duel's road in `slot` (a placeholder in the duel's screen). opts: { arena, sport, ahead (-1..1, you ahead),
 * me, them (names) }. The same duel keeps its road; another one gets a new one.
 */
export function placeDuelRoad(slot, id, opts) {
  if (!slot) return;
  if (cur?.id === id) { slot.replaceWith(cur.host); cur.opts = opts; show(); return; }
  dropDuelRoad();
  const host = document.createElement('div'); host.className = 'du-road bl-road'; host.dataset.arena = opts.arena;
  slot.replaceWith(host);
  const c = { id, host, road: null, opts }; cur = c;
  import('./bluff3d.js').then((m) => m.mountRoad(host, { still: prefersReducedMotion(), map: arenaMap(opts.arena, opts.sport) })).then((r) => {
    if (cur !== c) { r?.dispose(); return; }
    if (!r) { host.classList.add('is-flat'); return; }
    c.road = r; show();
  }).catch(() => host.classList.add('is-flat'));
}

/** The duel's screen is gone. */
export function dropDuelRoad() {
  if (!cur) return;
  cur.road?.dispose(); cur.host.remove(); cur = null;
}
