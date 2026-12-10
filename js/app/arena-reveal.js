// arena-reveal.js: a new arena, shown once. Each ladder's rank races in its own arena (duel-road.js); when a ladder's
// rank goes up into a new one, a full-screen card shows its backdrop, its name and the sport, the first time Ranked
// opens after. What you've seen is kept on the phone, per ladder. The first look only remembers, it shows nothing.

import { openLayer, closeLayer } from './nav.js';
import { esc } from './ui.js';
import { haptic } from './haptics.js';
import { confetti } from './effects.js';
import { t } from '../core/i18n.js';
import { LADDERS, ladderOf } from '../core/ranked.js';
import { ARENAS, arenaOf } from './duel-road.js';

const KEY = 'tq-arenas-seen';
// the kits painted for one sport (cut-arenas.py); the others share their rank's kit
const OWN = new Set(['bronze-run', 'bronze-swim', 'silver-run', 'silver-swim', 'gold-bike', 'gold-swim', 'platinum-run', 'platinum-swim', 'diamond-bike', 'diamond-swim', 'champion-bike', 'champion-swim']);
/** The sport a ladder races in (the triathlon in the run arena). */
const laneOf = (ladder) => (['bike', 'swim'].includes(ladder) ? ladder : 'run');
/** An arena's backdrop picture. */
export const arenaArt = (arena, ladder) => {
  const k = `${arena}-${laneOf(ladder)}`;
  return `icons/UI/bluff/maps/arena-${OWN.has(k) ? k : arena}-backdrop.webp`;
};

const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } };

/**
 * Which ladders' arenas are new since last time: [{ ladder, arena }], and remember them all as seen. `ranked`: the
 * server's ranked_me (with ladders), or null (then nothing).
 */
export function newArenas(ranked) {
  if (!ranked) return [];
  const seen = load(); const out = []; let changed = false;
  for (const l of LADDERS) {
    const arena = arenaOf(ladderOf(ranked, l).tier);
    const was = seen[l];
    if (was !== arena) { seen[l] = arena; changed = true; if (was && ARENAS.indexOf(arena) > ARENAS.indexOf(was)) out.push({ ladder: l, arena }); }
  }
  if (changed) save(seen);
  return out;
}

/** Show the new arenas one after another. `go(ladder)`: Race here, on that ladder. */
export function revealArenas(list, go = () => {}) {
  const next = list.shift(); if (!next) return;
  const { ladder, arena } = next;
  const over = openLayer('arena-reveal', { className: 'ar-layer', instant: true, reuse: false });
  over.innerHTML = `<div class="ar-card" role="dialog" aria-modal="true" aria-labelledby="ar-name" style="background-image:linear-gradient(180deg, rgba(10, 21, 48, 0) 35%, rgba(10, 21, 48, .92) 78%), url('${arenaArt(arena, ladder)}')">
    <p class="ar-kicker">${esc(t('ranked.arena.new'))}</p>
    <h2 id="ar-name">${esc(t(`ranked.arena.${arena}.${laneOf(ladder)}`))}</h2>
    <p class="ar-sub">${esc(t('ranked.arena.where', { ladder: t(`ranked.ladderName.${ladder}`).toLowerCase() }))}</p>
    <button type="button" class="b2 is-confirm ar-go" data-ar-go>${esc(t('ranked.arena.go'))}</button>
  </div>`;
  haptic('win');
  const r = over.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top + r.height / 3);
  over.querySelector('[data-ar-go]').onclick = () => { closeLayer(over); go(ladder); if (list.length) setTimeout(() => revealArenas(list, go), 350); };
}
