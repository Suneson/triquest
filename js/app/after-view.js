// after-view.js: what your workout did, right under it on the Journal, in its sheet and after the gym logger's Finish.
// Three lines, always in this order: the chest it left (tap: open it), the coins it earned (and what went to the club, when
// the server says so), and the battle it counted in (tap: go there). The rules are js/core/after-workout.js.

import { esc } from './ui.js';
import { svg } from '../core/icons.js';
import { t, fmtNum } from '../core/i18n.js';
import { todayISO, diffDays } from '../core/dates.js';
import { chestArt, topTier } from '../core/rewards.js';
import { earnedBySession } from '../core/wallet.js';
import { earnsXp } from '../core/scoring.js';
import { coinSplit, duelsOf, raceOf } from '../core/after-workout.js';
import * as store from './store.js';
import { chestsState, chestsEnabled } from './chests-state.js';
import { challengesState, challengesEnabled, myStatus, peopleOf, rivalOf, me, onChallenges, refreshChallenges } from './challenges-state.js';
import { clubState, onClub } from './clubs-state.js';
import { client } from './auth.js';
import { isDemo } from './demo.js';
import { setBattlePage } from './battle-view.js';
import { haptic } from './haptics.js';

const COIN = 'icons/Pixelart/GEAR/coin.png';

// ---- the club race, read once in a while -----------------------------------------------------------------------
let race = { club: 0, at: 0, state: null };
function askRace() {
  const club = clubState().board?.id || 0;
  if (!club || isDemo()) return;
  if (race.club === club && Date.now() - race.at < 5 * 60e3) return;
  race = { club, at: Date.now(), state: race.club === club ? race.state : null };
  client().then(async (c) => {
    const v3 = await c.rpc('race_state');
    const { data, error } = v3.error ? await c.rpc('bluff_state') : v3;
    if (!error && data) { race.state = data; paint(); }
  }).catch(() => { /* offline: no line */ });
}

// ---- the club's part of your coins, by day: { 'YYYY-MM-DD': coins } (club_my_days) -----------------------------
let cuts = { at: 0, days: {}, off: false };
function askCuts() {
  if (cuts.off || isDemo() || !clubState().board || Date.now() - cuts.at < 5 * 60e3) return;
  cuts.at = Date.now();
  client().then((c) => c.rpc('club_my_days')).then(({ data, error }) => {
    if (error) { cuts.off = true; return; }   // a server without it: the coins stand alone
    cuts.days = data || {}; paint();
  }, () => { /* offline */ });
}

/** The battles a workout counted in: [{ page, art, title, sub }]. */
export function battlesOf(w) {
  const all = store.getWorkouts(); const today = todayISO(); const out = [];
  if (challengesEnabled()) {
    for (const c of duelsOf(w, all, challengesState().list, (x) => myStatus(x.id) === 'joined', today)) {
      const rival = peopleOf(c.id).find((p) => p.user_id !== me() && p.status === 'joined')?.display_name;
      const ahead = rivalOf(c.id)?.ahead;   // the server's word on who leads; never their numbers
      out.push({ page: 'duel', art: 'icons/UI/battle/tab-duel2.webp', title: rival ? t('after.duel', { name: rival }) : t('after.duelNone'),
        sub: ahead > 0 ? t('after.ahead') : ahead < 0 ? t('after.behind') : t('after.counts') });
    }
  }
  if (clubState().board && diffDays(today, w.date) <= 4) {
    askRace();
    const r = raceOf(w, race.state);
    if (r) out.push({ page: 'war', art: r.boss ? 'icons/UI/battle/tab-pve.webp' : 'icons/UI/battle/tab-race2.webp', title: r.boss ? t('after.boss') : r.rival ? t('after.race', { name: r.rival }) : t('after.raceNone'), sub: t('after.counts') });
  }
  return out;
}

const row = (tag, attrs, art, title, sub, end) => `<li><${tag} class="aw-row" ${attrs}><img src="${art}" width="64" height="64" alt="" draggable="false">
    <span class="aw-text"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${end}</${tag}></li>`;
const go = (word = '') => `<span class="aw-go" aria-hidden="true">${word}${svg('chevron')}</span>`;

function rows(list) {
  const all = store.getWorkouts(); const ids = new Set(list.map((w) => w.id)); const out = [];
  // 1. the chest
  const chests = chestsEnabled() ? chestsState().chests.filter((c) => c.workout_id && ids.has(c.workout_id)) : [];
  const shut = chests.filter((c) => !c.opened_at);
  if (shut.length) {
    const top = topTier(shut);
    out.push(row('button type="button"', 'data-action="open-chests"', chestArt(top).still, esc(shut.length > 1 ? t('after.chests', { n: shut.length }) : t(`chest.box.${top}`)), esc(t('after.chestWaits')), `<span class="aw-open" aria-hidden="true">${esc(t('chest.open'))}</span>`));
  } else if (chests.length) out.push(row('div', '', chestArt(topTier(chests)).open, esc(t(`chest.box.${topTier(chests)}`)), esc(t('after.chestDone')), `<span class="aw-ok">${svg('check')}</span>`));
  // 2. the coins: the workout's own, and its opened chest's bonus
  const coins = list.reduce((n, w) => n + earnedBySession(w, all).coins, 0) + chests.filter((c) => c.opened_at).reduce((n, c) => n + (Number(c.coins) || 0), 0);
  if (coins > 0) {
    // the club's part is known per day, so it shows where all of the day's workouts are
    askCuts();
    const whole = all.every((w) => w.date !== list[0].date || !w.completed || !earnsXp(w) || ids.has(w.id));
    const s = coinSplit(coins, whole ? cuts.days[list[0].date] : 0);
    out.push(row('div', '', COIN, esc(t('after.coins', { n: fmtNum(s.mine) })), s.club ? esc(t('after.clubShare', { n: fmtNum(s.club) })) : '', ''));
  }
  // 3. the battles
  const seen = new Set();
  const battles = list.flatMap(battlesOf).filter((b) => { const k = b.page + b.title; return seen.has(k) ? false : seen.add(k); });
  for (const b of battles) out.push(row('button type="button"', `data-aw-battle="${b.page}"`, b.art, esc(b.title), esc(b.sub), go()));
  const known = !challengesEnabled() || challengesState().ready;   // until the 1v1s are in, don't say there are none
  if (!known && isDemo()) setTimeout(() => refreshChallenges());     // (signed in, main.js has asked already)
  if (!battles.length && known && list.some((w) => ['run', 'bike', 'swim'].includes(w.type))) out.push(row('button type="button"', 'data-aw-battle="duel"', 'icons/UI/battle/tab-duel2.webp', esc(t('after.none')), esc(t('after.find')), go()));
  return out.join('');
}

/** The card for these finished workouts (those that count), or ''. `list`: workouts of one day. */
export function afterCard(list) {
  const done = list.filter((w) => w.completed && earnsXp(w));
  if (!done.length) return '';
  const html = rows(done);
  return html ? `<section class="aw" data-aw="${esc(done.map((w) => w.id).join(' '))}" aria-label="${esc(t('after.title'))}"><h3>${esc(t('after.title'))}</h3><ul>${html}</ul></section>` : '';
}

/** The duels or the race came in: the cards on screen are filled in where they stand. */
function paint() {
  document.querySelectorAll('[data-aw]').forEach((el) => {
    const ul = el.querySelector('ul'); if (!ul) return;
    const html = rows(el.dataset.aw.split(' ').map((id) => store.workoutById(id)).filter(Boolean));
    if (ul.dataset.was !== html) { ul.dataset.was = html; ul.innerHTML = html; }
  });
}

/** To the Battle tab, on this page. */
export function goBattle(page) {
  setBattlePage(page); haptic('tick');
  document.querySelector('.tabs .tab[data-tab="battle"]')?.click();
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-aw-battle]'); if (b) goBattle(b.dataset.awBattle); });
  onChallenges((why) => { if (why === 'load') paint(); });
  onClub(() => paint());
}
