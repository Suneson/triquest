// ranked-view.js: the stadium is Ranked, the 1v1 arena (js/core/ranked.js, 0044_ranked.sql,
// MOSKE APP/SIEGE-AND-CHALLENGES.md §3).
//
// Through the stadium's steel gates (transition.js) onto one screen:
//   - your rank: its badge (icons/UI/ranks), your trophies and how far the next rank is (or your
//     placement duels so far);
//   - Find a match (0057_ranked_match.sql): pick a sport, and the server pairs you with someone near your trophies
//     in a duel it draws, 48 hours;
//   - Post a duel: what, which sport, 1 / 3 / 7 days, and coins each up to your board's cap;
//   - your duels, and the board: the open duels of athletes of your rank, nobody else's.
// The screen takes the colour of your rank. A duel is a challenge (challenges-state.js), so a tap on
// one opens the challenge screen with its standings and the join sheet (challenges-view.js). The
// server holds the coins and settles; only Strava workouts count.

import { openLayer, closeLayer } from './nav.js';
import { sheetHead } from './sheet.js';
import { esc, dialogue } from './ui.js';
import { busy } from './motion.js';
import { toast, playAccept } from './effects.js';
import { haptic } from './haptics.js';
import { svg } from '../core/icons.js';
import { t, fmtNum, fmtDate } from '../core/i18n.js';
import { addDays, todayISO } from '../core/dates.js';
import { CHALLENGE_RULES, phaseOf, ruleText } from '../core/challenges.js';
import { RANKED_RULES, tierOf, boardOf, nextTier, stakeCapOf } from '../core/ranked.js';
import {
  challengesEnabled, challengesState, myStatus, myRanked, onChallenges, refreshChallenges, createRanked, challengeError,
  peopleOf, mySearch, myMatches, searchMatch, lookMatch, stopMatch,
} from './challenges-state.js';
import { challengeCard, openChallenge } from './challenges-view.js';
import { walletNow } from './gear-state.js';
import * as store from './store.js';

const BADGE = (tier) => new URL(`../../icons/UI/ranks/rank-${tier}.webp`, import.meta.url).href;
const fmtDay = (iso) => fmtDate(iso, { weekday: 'short', day: 'numeric', month: 'short' });
const KIND_ICON = { xp: 'xp', sessions: 'calendar', distance: 'route', longest: 'clock', fastest: 'bolt' };
const online = () => typeof navigator === 'undefined' || navigator.onLine !== false;

/** Your standing, or a newcomer's until the server says otherwise. */
function standing() {
  const r = myRanked();
  const trophies = Number(r?.trophies) || 0; const duels = Number(r?.duels) || 0;
  const tier = r?.tier || tierOf(trophies, duels);
  return { trophies, duels, tier, board: r?.board || boardOf(tier) };
}

/** Into the stadium through its steel gates: they close, Ranked comes up behind them, they open. */
export async function enterRanked() {
  const { cover, uncover } = await import('./transition.js');
  await cover('gate');
  openRanked();
  requestAnimationFrame(() => requestAnimationFrame(() => uncover()));
}

// ---- the arena ------------------------------------------------------------------------------

function rankCard(s) {
  const next = nextTier(s.trophies, s.duels);
  let bar; let line;
  if (s.tier === 'placement') {
    const of = RANKED_RULES.placementDuels;
    bar = s.duels / of;
    line = t('ranked.placementLeft', { n: fmtNum(Math.min(of, s.duels + 1)), of: fmtNum(of) });
  } else if (next) {
    bar = (s.trophies - next.from) / (next.at - next.from);
    line = t('ranked.toNext', { n: fmtNum(next.at - s.trophies), tier: t(`ranked.tier.${next.tier}`) });
  } else { bar = 1; line = t('ranked.top'); }
  return `<section class="rk-card" aria-label="${esc(t(`ranked.tier.${s.tier}`))}">
    <img class="rk-badge" src="${BADGE(s.tier)}" alt="" width="96" height="96" decoding="async">
    <div class="rk-who">
      <b class="rk-tier">${esc(t(`ranked.tier.${s.tier}`))}</b>
      <span class="rk-trophies">${svg('trophy')} <b class="data-num">${esc(t('ranked.trophies', { n: s.trophies }).replace(String(s.trophies), fmtNum(s.trophies)))}</b></span>
      <div class="rk-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(bar * 100)}"><i style="width:${Math.max(0, Math.min(1, bar)) * 100}%"></i></div>
      <small class="rk-next">${esc(line)}</small>
    </div>
  </section>`;
}

const SPORTS = ['run', 'bike', 'swim'];
const ui3 = (name) => `<img class="ui3" src="icons/UI/ranked/${name}.webp" width="220" height="220" alt="" draggable="false">`;
let matchSport = 'run';

/** Find a match: the sport and Search, or the search that's on. */
function matchCard() {
  const s = mySearch();
  if (s) {
    return `<section class="rk-match is-on" aria-live="polite">
      <span class="rk-radar" aria-hidden="true">${ui3(`sport-${s.sport}`)}</span>
      <div><b>${t(`ranked.m.looking.${s.sport}`)}</b><small>${t('ranked.m.lookingNote')}</small></div>
      <button type="button" class="rk-stop" data-rk-stop>${t('ranked.m.stop')}</button></section>`;
  }
  return `<section class="rk-match" aria-labelledby="rk-m-h">
    <div class="rk-m-txt">${ui3('match')}<h3 id="rk-m-h">${t('ranked.m.title')}</h3><small>${t('ranked.m.sub')}</small></div>
    <div class="rk-sports" role="group" aria-label="${esc(t('ranked.f.sport'))}">${SPORTS.map((sp) => `<button type="button" data-rk-sport="${sp}" aria-pressed="${sp === matchSport}">${ui3(`sport-${sp}`)}<span>${esc(t(`chx.sport.${sp}`))}</span></button>`).join('')}</div>
    <button type="button" class="btn primary block" data-rk-search>${svg('search')} ${t('ranked.m.search')}</button></section>`;
}

export function openRanked() {
  let off = null; let poll = null;
  const root = openLayer('ranked', { className: 'gear-layer', instant: true, reuse: false, onClose: () => { off?.(); clearInterval(poll); } });
  const draw = () => {
    const st = challengesState();
    const today = todayISO();
    const s = standing();
    let body;
    if (!challengesEnabled()) {
      body = dialogue({ who: t('ranked.title'), icon: 'trophy', text: t('chx.signIn'), cls: 'empty-dlg' });
    } else if (!st.ready) {
      body = `<p class="gw-note">${t('chx.loading')}</p>`;
    } else {
      const ranked = st.list.filter((c) => c.visibility === 'ranked');
      const mine = ranked.filter((c) => myStatus(c.id) === 'joined' && c.state !== 'cancelled')
        .sort((a, b) => String(b.starts_on).localeCompare(String(a.starts_on))).slice(0, 8);
      const board = ranked.filter((c) => c.rank_tier === s.board && phaseOf(c, today) === 'open' && !myStatus(c.id)
        && !c.matched && peopleOf(c.id).filter((p) => p.status === 'joined').length < 2);
      const list = (cs) => `<div class="chc-list">${cs.map((c) => challengeCard(c)).join('')}</div>`;
      body = `${s.tier === 'placement' ? `<p class="gw-note rk-place">${t('ranked.placementNote', { of: RANKED_RULES.placementDuels })}</p>` : ''}
        ${mine.length ? `<section class="gw-row"><h3 class="gw-row-h">${t('ranked.yours')}</h3>${list(mine)}</section>` : ''}
        <section class="gw-row rk-board"><h3 class="gw-row-h">${t('ranked.board', { tier: esc(t(`ranked.tier.${s.board}`)) })}</h3>
          ${board.length ? list(board) : `<p class="gw-note">${t('ranked.boardEmpty')}</p>`}
          <p class="gw-note">${t('ranked.boardNote')}</p></section>`;
    }
    const top = root.querySelector('.fh-screen')?.scrollTop || 0;
    root.innerHTML = `<div class="fh-screen gw-screen rk-screen" data-tier="${esc(s.board)}" role="dialog" aria-modal="true" aria-labelledby="rk-title">
      ${sheetHead({ lead: 'back', icon: 'trophy', title: t('ranked.title'), id: 'rk-title', action: '' })}
      ${rankCard(s)}
      ${challengesEnabled() && st.ready ? matchCard() : ''}
      ${challengesEnabled() ? `<div class="ch-new-row"><button class="btn secondary" data-rk-post>${svg('plus')} ${t('ranked.post')}</button></div>` : ''}
      <section class="sg-entry" aria-labelledby="sg-entry-h">
        <img src="icons/siege/hex-arena.webp" width="72" height="72" alt="" decoding="async">
        <div><b id="sg-entry-h">${t('siege.enter')}</b><small>${t('siege.enterNote')}</small></div>
        <div class="sg-entry-btns"><button class="btn primary" data-sg-enter="lobby">${t('siege.lobby.title')}</button></div>
      </section>
      ${body}
      <details class="cho-rules"><summary>${t('ranked.how')}</summary><ul>
        <li>${t('ranked.m.how')}</li>
        <li>${t('ranked.term.trophies', { win: RANKED_RULES.win, loss: RANKED_RULES.loss })}</li>
        <li>${t('ranked.term.placement', { n: RANKED_RULES.placementDuels })}</li>
        <li>${t('ranked.term.pot', { fee: CHALLENGE_RULES.feeBp / 100 })}</li>
        <li>${t('ranked.term.cap', { tier: esc(t(`ranked.tier.${s.board}`)), n: fmtNum(stakeCapOf(s.board)) })}</li>
        <li>${t('ranked.term.limits', { max: RANKED_RULES.maxActive })}</li></ul></details>
      <p class="gw-note gw-honest">${svg('check')} ${t('ranked.honest')}</p>
    </div>`;
    if (top) root.querySelector('.fh-screen').scrollTop = top;
  };
  off = onChallenges(() => { if (root.isConnected) draw(); });
  const found = () => {
    playAccept(); haptic('record');
    toast(`<b>${esc(t('ranked.m.found'))}</b>`, { icon: svg('trophy') });
    openChallenge(myMatches()[0].id);
  };
  // while a search is on and this screen is up, look again every few seconds
  let looking = false;
  poll = setInterval(async () => {
    if (looking || document.hidden || !mySearch()) return;
    looking = true;
    try { if (await lookMatch()) found(); } catch { /* the next look */ } finally { looking = false; }
  }, 6000);
  root.onclick = async (e) => {
    const sp = e.target.closest('[data-rk-sport]');
    if (sp) { haptic('tick'); matchSport = sp.dataset.rkSport; sp.parentElement.querySelectorAll('[data-rk-sport]').forEach((b) => b.setAttribute('aria-pressed', String(b === sp))); return; }
    const go = e.target.closest('[data-rk-search], [data-rk-stop]');
    if (go) {
      haptic('tick');
      await busy(go, async () => {
        try { if (go.matches('[data-rk-stop]')) await stopMatch(); else if (await searchMatch(matchSport)) found(); } catch (err) { toast(esc(challengeError(err)), { icon: svg('warn') }); }
      });
      return;
    }
    if (e.target.closest('[data-rk-post]')) { haptic('tick'); openNewRanked(); return; }
    const sg = e.target.closest('[data-sg-enter]');
    if (sg) { haptic('tick'); import('./siege-view.js').then((m) => m.openSiegeLobby()); return; }
    const o = e.target.closest('[data-ch-open]');
    if (o) openChallenge(o.dataset.chOpen);
  };
  root.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.chc[data-ch-open]')) { e.preventDefault(); openChallenge(e.target.dataset.chOpen); } };
  draw();
  refreshChallenges();
  return root;
}

// ---- posting a duel --------------------------------------------------------------------------

function openNewRanked() {
  const root = openLayer('ranked-new', { className: 'gear-layer', instant: true, reuse: false });
  const today = todayISO();
  const s = standing();
  const cap = stakeCapOf(s.board);
  let f = { kind: 'xp', sport: 'run', days: 3, stake: 0, dist: '5k', targetMin: 60 };

  const toDuel = () => ({
    kind: f.kind, sport: f.sport, days: f.days, stake: Math.max(0, Math.min(cap, Math.round(Number(f.stake) || 0))),
    params: f.kind === 'fastest' ? { dist: f.dist } : f.kind === 'longest' ? { targetMin: Math.round(Number(f.targetMin) || 0) } : {},
  });
  const chips = (name, values, cur, label) => `<div class="rk-chips" role="group" aria-label="${esc(t(`ranked.f.${name}`))}">${values.map((v) => `<button type="button" class="rk-chip" data-rk-f="${name}" data-v="${esc(v)}" aria-pressed="${String(v) === String(cur)}">${label(v)}</button>`).join('')}</div>`;

  const draw = () => {
    const dists = Object.keys(CHALLENGE_RULES.fastest[f.sport] || {});
    if (f.kind === 'fastest' && !dists.includes(f.dist)) f.dist = dists[0];
    const maxMin = CHALLENGE_RULES.longestMaxMin[f.sport];
    const d = toDuel();
    const target = Number(d.params.targetMin);
    const bad = f.kind === 'longest' && !(target >= 10 && target <= maxMin) ? t('chx.err.target') : null;
    const coins = walletNow(store.getWorkouts()).coins;
    const broke = d.stake > coins ? t('chx.err.balance') : null;
    const preview = { ...d, starts_on: addDays(today, 1), ends_on: addDays(today, d.days), payout: 'winner' };
    root.innerHTML = `<div class="fh-screen gw-screen rk-screen chn-screen" data-tier="${esc(s.board)}" role="dialog" aria-modal="true" aria-labelledby="rkn-title">
      ${sheetHead({ lead: 'back', icon: 'plus', title: t('ranked.new'), id: 'rkn-title', action: '' })}
      <form class="chn-form rk-form" data-rk-form>
        <h3 class="gw-row-h">${t('ranked.f.kind')}</h3>
        ${chips('kind', Object.keys(RANKED_RULES.kinds), f.kind, (k) => `${svg(KIND_ICON[k])} ${esc(t(`chx.kind.${k}`))}`)}
        <h3 class="gw-row-h">${t('ranked.f.sport')}</h3>
        ${chips('sport', RANKED_RULES.kinds[f.kind], f.sport, (sp) => esc(t(`chx.sport.${sp}`)))}
        ${f.kind === 'fastest' ? `<h3 class="gw-row-h">${t('ranked.f.dist')}</h3>${chips('dist', dists, f.dist, (x) => esc(t(`ch.dist.${x}`)))}` : ''}
        ${f.kind === 'longest' ? `<label class="field"><span>${t('ranked.f.target', { max: maxMin })}</span><input type="number" name="targetMin" min="10" max="${maxMin}" step="5" inputmode="numeric" value="${esc(f.targetMin)}"></label>` : ''}
        <h3 class="gw-row-h">${t('ranked.f.days')}</h3>
        ${chips('days', RANKED_RULES.windows, f.days, (n) => esc(t('ranked.days', { n })))}
        <label class="field rk-stake"><span>${t('ranked.f.stake', { max: fmtNum(cap) })}</span>
          <input type="range" name="stake" min="0" max="${cap}" step="${cap >= 1000 ? 50 : 10}" value="${d.stake}">
          <b class="rk-stake-n">${d.stake ? `<img class="cur-ico is-img" src="icons/Pixelart/GEAR/coin.png" width="64" height="64" alt=""> <span class="data-num">${fmtNum(d.stake)}</span>` : esc(t('chx.free'))}</b></label>
        <div class="chn-preview" aria-live="polite">
          <p class="chc-rule">${esc(ruleText(preview, fmtDay))}</p>
          <p class="gw-note">${t('ranked.when', { days: esc(t('ranked.days', { n: d.days })) })}</p>
          ${d.stake ? `<p class="gw-note">${t('ranked.stakeNote', { n: fmtNum(d.stake) })}</p>` : ''}
          ${bad || broke ? `<p class="ch-block">${svg('warn')} ${esc(bad || broke)}</p>` : ''}
        </div>
        <button class="btn primary block" type="submit" ${bad || broke || !online() ? 'disabled' : ''}>${d.stake ? t('ranked.postStake', { n: fmtNum(d.stake) }) : t('ranked.postFree')}</button>
      </form>
    </div>`;
  };

  root.onclick = (e) => {
    const b = e.target.closest('[data-rk-f]');
    if (!b) return;
    haptic('tick');
    const k = b.dataset.rkF; const v = b.dataset.v;
    f[k] = k === 'days' ? Number(v) : v;
    if (k === 'kind' && !RANKED_RULES.kinds[f.kind].includes(f.sport)) f.sport = RANKED_RULES.kinds[f.kind][0];
    const top = root.querySelector('.fh-screen')?.scrollTop || 0;
    draw();
    root.querySelector('.fh-screen').scrollTop = top;
    root.querySelector(`[data-rk-f="${k}"][data-v="${CSS.escape(String(v))}"]`)?.focus({ preventScroll: true });
  };
  // the slider redraws only its number and the preview's words (a full redraw would drop the thumb)
  root.oninput = (e) => {
    if (e.target.name !== 'stake') return;
    f.stake = Number(e.target.value) || 0;
    const n = root.querySelector('.rk-stake-n');
    if (n) n.innerHTML = f.stake ? `<img class="cur-ico is-img" src="icons/Pixelart/GEAR/coin.png" width="64" height="64" alt=""> <span class="data-num">${fmtNum(f.stake)}</span>` : esc(t('chx.free'));
  };
  root.onchange = (e) => {
    if (!e.target.name) return;
    f[e.target.name] = e.target.value;
    const top = root.querySelector('.fh-screen')?.scrollTop || 0;
    draw();
    root.querySelector('.fh-screen').scrollTop = top;
  };
  root.onsubmit = async (e) => {
    if (!e.target.matches('[data-rk-form]')) return;
    e.preventDefault();
    const btn = e.target.querySelector('[type="submit"]');
    await busy(btn, async () => {
      try {
        await createRanked(toDuel());
        playAccept(); haptic('record');
        toast(`<b>${esc(t('ranked.posted', { tier: t(`ranked.tier.${s.board}`) }))}</b>`, { icon: svg('trophy') });
        closeLayer(root);
      } catch (err) { toast(esc(challengeError(err)), { icon: svg('warn') }); }
    });
  };
  draw();
}
