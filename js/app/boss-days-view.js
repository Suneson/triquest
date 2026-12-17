// boss-days-view.js: Monday to Wednesday, every club fights that week's boss (server 0087_boss_days.sql
// boss_days_state). Shown at the top of the Battle tab's Club race page (race-view.js): the boss with his health
// going down as the club trains, each member's hits, and the month's global board (top 3, 100, 1000 win chests).
// Thursday to Sunday it shrinks to the week's result, with its chest to claim, and the board.

import { esc } from './ui.js';
import { t, fmtNum } from '../core/i18n.js';
import { BOSSES } from '../core/bosses.js';
import { svg } from '../core/icons.js';
import { chestArt } from '../core/rewards.js';

const TOP = [[3, 'legendary'], [100, 'rare'], [1000, 'uncommon']];
const bossOf = (id) => BOSSES.find((b) => b.id === id) || BOSSES[0];
const art = (id) => `icons/Items/boss-trophy-${bossOf(id).id}.webp`;
const left = (iso, now) => {
  const ms = Math.max(0, new Date(iso).getTime() - now); const h = Math.floor(ms / 36e5);
  return h >= 24 ? t('bd.leftD', { d: Math.floor(h / 24), h: h % 24 }) : t('bd.leftH', { h, m: Math.floor((ms % 36e5) / 6e4) });
};

/** The boss's health: 0..200% of his hits, with a notch at each star. */
function hpBar(w) {
  const k = Math.min(2, w.hits / Math.max(1, w.hp));
  const stars = [1, 1.5, 2].map((s, i) => `<i class="bd-star${w.stars > i ? ' is-on' : ''}" style="left:${(s / 2) * 100}%">${svg('star')}</i>`).join('');
  return `<div class="bd-hp" role="meter" aria-valuemin="0" aria-valuemax="${w.hp * 2}" aria-valuenow="${w.hits}" aria-label="${esc(t('bd.hpAria', { n: w.hits, of: w.hp }))}">
    <div class="bd-hp-track"><b style="transform:scaleX(${k / 2})"></b></div>${stars}</div>`;
}

const members = (w) => `<ol class="bd-crew">${w.members.slice(0, 9).map((m) => `<li class="${m.me ? 'is-me' : ''}${m.hits ? '' : ' is-zero'}"><span>${esc(m.me ? t('bl.you') : m.name)}</span><b class="data-num">${fmtNum(m.hits)}</b></li>`).join('')}</ol>`;

/** The week's card: the fight while it's on, the result after. */
function weekCard(bd, now) {
  const b = bossOf(bd.boss); const w = bd.club;
  if (!w) return '';
  const head = `<div class="bd-boss"><img src="${art(b.id)}" alt="" width="96" height="96" loading="lazy"><div><h3>${esc(b.name)}</h3>
    <span class="bd-left">${bd.live ? svg('clock') + esc(t('bd.live')) + ' · ' + esc(left(bd.ends, now)) : esc(t('bd.over'))}</span></div></div>`;
  const score = `<p class="bd-score"><b class="data-num">${fmtNum(w.hits)}</b><span>/ ${fmtNum(w.hp)} ${esc(t('bd.hits'))}</span></p>`;
  const mine = w.members.find((m) => m.me);
  const claim = !bd.live && w.stars > 0 && mine?.hits > 0 && !bd.claimed
    ? `<button type="button" class="b2 is-confirm bl-wide" data-rc-bclaim="week:${bd.monday}">${esc(t('bd.claim'))}</button>`
    : !bd.live && w.stars > 0 && bd.claimed ? `<p class="bd-note">${esc(t('bd.claimed'))}</p>` : !bd.live ? `<p class="bd-note">${esc(t(w.stars ? 'bd.noHits' : 'bd.lost'))}</p>` : `<p class="bd-note">${esc(t('bd.how'))}</p>`;
  return `<section class="bl-card bd-card${bd.live ? ' is-live' : ''}${w.stars ? ' is-won' : ''}">${head}${hpBar(w)}${score}${members(w)}${claim}</section>`;
}

/** Last week's chest, if it's still waiting (shown while this week's fight is on). */
function lastClaim(bd) {
  const l = bd.last; const mine = l?.members?.find((m) => m.me);
  if (!bd.live || !l || l.claimed || !(l.stars > 0) || !(mine?.hits > 0)) return '';
  return `<section class="bl-card bd-strip"><span>${esc(t('bd.lastWon', { n: l.stars }))}</span><button type="button" class="b2 is-confirm" data-rc-bclaim="week:${l.monday}">${esc(t('bd.claim'))}</button></section>`;
}

/** The month's global board. */
function monthCard(bd) {
  const b = bossOf(bd.monthBoss || bd.boss);
  const rows = bd.board.map((r) => `<li class="${r.me ? 'is-me' : ''}"><b class="bl-n">${r.place}</b><span>${esc(r.me ? t('bl.you') : r.name)}</span><strong class="data-num">${fmtNum(r.hits)}</strong></li>`).join('');
  const mine = bd.mine && !bd.board.some((r) => r.me) ? `<p class="bd-mine">${esc(t('bd.yourPlace', { n: fmtNum(bd.mine.place), of: fmtNum(bd.players) }))}</p>` : '';
  const prizes = `<ul class="bd-prizes">${TOP.map(([n, tier]) => `<li class="is-${tier}"><img src="${chestArt(tier).still}" alt="" width="44" height="44" loading="lazy"><b>${esc(t('bd.top', { n: fmtNum(n) }))}</b></li>`).join('')}</ul>`;
  const p = bd.prev;
  const prevTier = p && TOP.find(([n]) => p.place <= n);
  const claim = prevTier && !p.claimed ? `<button type="button" class="b2 is-confirm bl-wide" data-rc-bclaim="month:${p.month}">${esc(t('bd.monthClaim', { n: fmtNum(p.place) }))}</button>` : '';
  // folded by default: one line with your place; open it for the prizes and the top of the board
  const place = bd.mine ? t('bd.yourPlace', { n: fmtNum(bd.mine.place), of: fmtNum(bd.players) }) : t('bd.empty');
  return `<section class="bl-card bd-month">${claim}<details class="bd-fold"><summary><img class="bd-medal" src="icons/UI/bosses/medal-${esc(b.id)}.webp" alt="" width="48" height="48" loading="lazy"><span><b>${esc(t('bd.month', { name: b.name }))}</b><small>${esc(place)}</small></span>${svg('chevron')}</summary>
    <p class="rc-small">${esc(t('bd.monthHow'))}</p>${prizes}${rows ? `<ol class="bd-board">${rows}</ol>` : ''}${mine}</details></section>`;
}

/** The boss days' part of the page: the fight (or its result) first on Monday to Wednesday, else after the race. */
export function bossDaysTop(bd, now) { return bd && bd.live ? weekCard(bd, now) + lastClaim(bd) : ''; }
export function bossDaysBottom(bd, now) { return bd ? (bd.live ? '' : weekCard(bd, now)) + monthCard(bd) : ''; }

/** What the demo shows: a club of four halfway through the boss days. */
export function demoBossDays(now = Date.now()) {
  const d = new Date(now); const dow = (d.getUTCDay() + 6) % 7;
  const mon = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dow));
  const iso = (x) => x.toISOString().slice(0, 10); const at = (n) => new Date(mon.getTime() + n * 864e5).toISOString();
  return {
    monday: iso(mon), live: dow < 3, ends: at(3), next: at(7), boss: BOSSES[1].id, monthBoss: BOSSES[2].id, month: iso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))), claimed: false,
    club: { hp: 60, hits: 71, stars: 1, members: [{ name: 'Ana', hits: 28 }, { name: 'You', hits: 21, me: true }, { name: 'Ben', hits: 14 }, { name: 'Cleo', hits: 8 }, { name: 'Dan', hits: 0 }] },
    last: null, players: 812, mine: { place: 37, hits: 64 }, prev: null,
    // i18n-ignore-start (names)
    board: [['Marta Eklund', 212], ['Joaquín Herrera', 198], ['Saanvi Rao', 176], ['Lucía Fernández', 151], ['Oskar Lindqvist', 140]].map(([name, hits], i) => ({ place: i + 1, name, hits })),
    // i18n-ignore-end
  };
}
