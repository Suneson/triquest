// ranked-view.js: the stadium is Ranked, the 1v1 arena (js/core/ranked.js, 0044_ranked.sql,
// MOSKE APP/SIEGE-AND-CHALLENGES.md §3).
//
// Through the stadium's steel gates (transition.js) onto one screen, pictures first:
//   - your rank: its badge (icons/UI/ranks), your trophies and the bar to the next rank;
//   - three tabs, Run, Bike and Swim, each with how many duels are open in it;
//   - Find match (0057_ranked_match.sql) in that sport, and + to post a duel of your own;
//   - that sport's duels as you against them: yours first (an open one waits for a rival), then the open ones of
//     athletes of your rank.
// How it works is behind the i at the bottom.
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
  challengesEnabled, challengesState, myStatus, myRanked, me, challengeById, resultOf, onChallenges, refreshChallenges, createRanked, challengeError,
  peopleOf, mySearch, myMatches, searchMatch, lookMatch, stopMatch,
} from './challenges-state.js';
import { openChallenge, openJoinSheet } from './challenges-view.js';
import { walletNow } from './gear-state.js';
import * as store from './store.js';

const BADGE = (tier) => new URL(`../../icons/UI/ranks/rank-${tier}.webp`, import.meta.url).href;
const fmtDay = (iso) => fmtDate(iso, { weekday: 'short', day: 'numeric', month: 'short' });
const KIND_ART = { xp: 'kind-xp', sessions: 'kind-days' };   // painted; the others keep their line icon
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

const SPORTS = ['run', 'bike', 'swim'];
const ui3 = (name) => `<img class="ui3" src="icons/UI/ranked/${name}.webp" width="220" height="220" alt="" draggable="false">`;
const COIN = '<img src="icons/Pixelart/GEAR/coin.png" width="64" height="64" alt="">';
let sport = null;

function rankCard(s) {
  const next = nextTier(s.trophies, s.duels);
  const of = RANKED_RULES.placementDuels;
  const placing = s.tier === 'placement';
  const bar = placing ? s.duels / of : next ? (s.trophies - next.from) / (next.at - next.from) : 1;
  const line = placing ? `${fmtNum(s.duels)} / ${fmtNum(of)}` : next ? `${fmtNum(s.trophies)} / ${fmtNum(next.at)}` : fmtNum(s.trophies);
  return `<section class="rk-hero" aria-label="${esc(t(`ranked.tier.${s.tier}`))}">
    <img class="rk-badge" src="${BADGE(s.tier)}" alt="" width="132" height="132" decoding="async">
    <b class="rk-tier">${esc(t(`ranked.tier.${s.tier}`))}</b>
    <div class="rk-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(bar * 100)}" aria-label="${esc(placing ? t('ranked.placementLeft', { n: fmtNum(Math.min(of, s.duels + 1)), of: fmtNum(of) }) : t('ranked.v.trophies'))}">
      <i style="width:${Math.max(0, Math.min(1, bar)) * 100}%"></i><span class="data-num">${svg(placing ? 'flag' : 'trophy')} ${line}</span></div>
  </section>`;
}

const tabs = (counts) => `<div class="rk-tabs" role="tablist" aria-label="${esc(t('ranked.f.sport'))}">${SPORTS.map((sp) => `<button type="button" role="tab" id="rk-tab-${sp}" aria-controls="rk-panel" data-rk-sport="${sp}" aria-selected="${sp === sport}" tabindex="${sp === sport ? 0 : -1}">
    ${ui3(`sport-${sp}`)}<span>${esc(t(`chx.sport.${sp}`))}</span>${counts[sp] ? `<i class="rk-n" aria-label="${esc(t('ranked.v.openN', { n: counts[sp] }))}">${fmtNum(counts[sp])}</i>` : ''}</button>`).join('')}</div>`;

/** Find match and +, or the search that's on. */
function matchBar() {
  const s = mySearch();
  if (s) {
    return `<section class="rk-seek" aria-live="polite"><span class="rk-radar" aria-hidden="true">${ui3(`sport-${s.sport}`)}</span>
      <b>${t('ranked.v.looking')}</b><button type="button" class="pop-btn is-navy" data-rk-stop>${t('ranked.v.stop')}</button></section>`;
  }
  return `<div class="rk-go"><button type="button" class="pop-btn is-gold is-big" data-rk-search>${ui3('match')}<span>${t('ranked.v.find')}</span></button>
    <button type="button" class="pop-btn is-blue is-sq" data-rk-post aria-label="${esc(t('ranked.post'))}">${svg('plus')}</button></div>`;
}

const daysTo = (iso, today) => Math.max(0, Math.round((Date.parse(iso) - Date.parse(today)) / 864e5));
/** A duel: them against you, what it's about, how long and the pot. The whole card opens it. */
function duelCard(c, today) {
  const phase = phaseOf(c, today);
  const people = peopleOf(c.id).filter((p) => p.status === 'joined');
  const me_ = people.find((p) => p.user_id === me());
  const them = people.find((p) => p.user_id !== me());
  const pot = (Number(c.stake) || 0) * 2;
  const row = resultOf(c.id)?.rows?.find((r) => r.user === me());
  const face = (p, cls) => (p ? `<span class="rk-face ${cls}"><i>${esc((p.display_name || '?').trim().charAt(0).toUpperCase())}</i><b>${esc(String(p.display_name || '').split(' ')[0])}</b></span>`
    : `<span class="rk-face is-none ${cls}"><i>?</i><b>${cls === 'is-you' ? esc(t('chx.you')) : '&nbsp;'}</b></span>`);
  const days = Math.max(1, daysTo(c.ends_on, c.starts_on) + 1);
  const left = phase === 'running' ? daysTo(c.ends_on, today) + 1 : days;
  let act;
  if (phase === 'open') act = me_ ? `<span class="rk-st">${t(them ? 'ranked.v.tomorrow' : 'ranked.v.waiting')}</span>` : `<span class="pop-btn is-green is-sm">${t('ranked.v.fight')}${c.stake ? ` ${COIN}${fmtNum(c.stake)}` : ''}</span>`;
  else if (phase === 'running') act = `<span class="rk-st is-live">${t('ranked.v.live')}</span>`;
  else if (phase === 'settled' && row) act = `<span class="rk-st ${row.place === 1 ? 'is-won' : 'is-lost'}">${t(row.place === 1 ? 'ranked.v.won' : 'ranked.v.lost')}</span>`;
  else act = `<span class="rk-st">${t(`chx.phase.${phase}`)}</span>`;
  return `<article class="rk-duel phase-${phase}${me_ ? ' is-mine' : ''}" data-ch-open="${esc(c.id)}" role="button" tabindex="0" aria-label="${esc(t('chx.cardAria', { rule: ruleText(c, fmtDay) }))}">
    ${me_ ? face(me_, 'is-you') : face(them, 'is-them')}
    <div class="rk-mid">${ui3(phase === 'settled' && row?.place === 1 ? 'won' : 'vs')}<b>${esc(t(`chx.kind.${c.kind}`))}</b>
      <span class="rk-facts"><span>${svg('clock')}${esc(t('ranked.days', { n: left }))}</span>${pot ? `<span>${COIN}${fmtNum(pot)}</span>` : ''}</span>${act}</div>
    ${me_ ? face(them, 'is-them') : face(null, 'is-you')}
  </article>`;
}

/** The ranked duels you'd see in a sport: yours first, then your board's open ones. */
function duelsIn(sp, board, today) {
  const ranked = challengesState().list.filter((c) => c.visibility === 'ranked' && (c.sport === sp || c.sport === 'any'));
  const ORDER = { running: 0, resolving: 1, open: 2, settled: 3 };
  const mine = ranked.filter((c) => myStatus(c.id) === 'joined' && c.state !== 'cancelled')
    .sort((a, b) => ORDER[phaseOf(a, today)] - ORDER[phaseOf(b, today)] || String(b.starts_on).localeCompare(String(a.starts_on)));
  const open = ranked.filter((c) => c.rank_tier === board && phaseOf(c, today) === 'open' && !myStatus(c.id)
    && !c.matched && peopleOf(c.id).filter((p) => p.status === 'joined').length < 2);
  return { on: mine.filter((c) => phaseOf(c, today) !== 'settled'), open, past: mine.filter((c) => phaseOf(c, today) === 'settled').slice(0, 4) };
}

export function openRanked() {
  let stop = null;
  const root = openLayer('ranked', { className: 'gear-layer', instant: true, reuse: false, onClose: () => stop?.() });
  stop = mountRanked(root);
  return root;
}

/** Ranked inside `root`: the stadium's layer, or the Battle tab's 1v1 page (`page`: no title bar). Returns its stop. */
export function mountRanked(root, { page = false } = {}) {
  let off = null; let poll = null; let info = false;
  const draw = () => {
    const st = challengesState();
    const today = todayISO();
    const s = standing();
    let body;
    if (!challengesEnabled()) {
      body = dialogue({ who: t('ranked.title'), icon: 'trophy', text: t('chx.signIn'), cls: 'empty-dlg' });
    } else if (!st.ready) {
      body = `<p class="gw-note" aria-busy="true">${t('chx.loading')}</p>`;
    } else {
      const all = Object.fromEntries(SPORTS.map((sp) => [sp, duelsIn(sp, s.board, today)]));
      // opens on the sport with something in it
      sport ||= mySearch()?.sport || SPORTS.find((sp) => all[sp].on.length) || SPORTS.find((sp) => all[sp].open.length) || 'run';
      const { on, open, past } = all[sport];
      const list = (cs) => cs.map((c) => duelCard(c, today)).join('');
      body = `${tabs(Object.fromEntries(SPORTS.map((sp) => [sp, all[sp].on.length + all[sp].open.length])))}
        <div id="rk-panel" class="rk-panel" role="tabpanel" aria-labelledby="rk-tab-${sport}">${matchBar()}
          ${on.length || open.length ? `<div class="rk-duels">${list(on)}${list(open)}</div>` : `<button type="button" class="rk-empty" data-rk-post>${ui3('empty')}<b>${t('ranked.v.first')}</b></button>`}
          ${past.length ? `<div class="rk-duels is-past">${list(past)}</div>` : ''}</div>`;
    }
    const top = root.querySelector('.fh-screen')?.scrollTop || 0;
    root.innerHTML = `<div class="${page ? 'rk-screen is-page' : 'fh-screen gw-screen rk-screen'}" data-tier="${esc(s.board)}" ${page ? '' : 'role="dialog" aria-modal="true" aria-labelledby="rk-title"'}>
      ${page ? '' : sheetHead({ lead: 'back', icon: 'trophy', title: t('ranked.v.title'), id: 'rk-title', action: '' })}
      ${rankCard(s)}
      ${body}
      <div class="rk-info"><button type="button" class="rk-i" data-rk-info aria-expanded="${info}" aria-controls="rk-how" aria-label="${esc(t('ranked.how'))}">i</button>
        <ul id="rk-how" ${info ? '' : 'hidden'}>
        <li>${t('ranked.m.how')}</li>
        <li>${t('ranked.boardNote')}</li>
        <li>${t('ranked.term.trophies', { win: RANKED_RULES.win, loss: RANKED_RULES.loss })}</li>
        <li>${t('ranked.term.placement', { n: RANKED_RULES.placementDuels })}</li>
        <li>${t('ranked.term.pot', { fee: CHALLENGE_RULES.feeBp / 100 })}</li>
        <li>${t('ranked.term.cap', { tier: esc(t(`ranked.tier.${s.board}`)), n: fmtNum(stakeCapOf(s.board)) })}</li>
        <li>${t('ranked.term.limits', { max: RANKED_RULES.maxActive })}</li>
        <li>${t('ranked.honest')}</li></ul></div>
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
    if (looking || document.hidden || !root.isConnected || !mySearch()) return;
    looking = true;
    try { if (await lookMatch()) found(); } catch { /* the next look */ } finally { looking = false; }
  }, 6000);
  root.onclick = async (e) => {
    const sp = e.target.closest('[data-rk-sport]');
    if (sp) { haptic('tick'); sport = sp.dataset.rkSport; draw(); root.querySelector(`[data-rk-sport="${sport}"]`)?.focus({ preventScroll: true }); return; }
    if (e.target.closest('[data-rk-info]')) { haptic('tick'); info = !info; draw(); if (info) root.querySelector('#rk-how').scrollIntoView({ block: 'nearest' }); root.querySelector('[data-rk-info]').focus({ preventScroll: true }); return; }
    const go = e.target.closest('[data-rk-search], [data-rk-stop]');
    if (go) {
      haptic('tick');
      await busy(go, async () => {
        try { if (go.matches('[data-rk-stop]')) await stopMatch(); else if (await searchMatch(sport)) found(); } catch (err) { toast(esc(challengeError(err)), { icon: svg('warn') }); }
      });
      return;
    }
    if (e.target.closest('[data-rk-post]')) { haptic('tick'); openNewRanked(); return; }
    const o = e.target.closest('[data-ch-open]');
    if (o) openDuel(o.dataset.chOpen);
  };
  // an open duel goes straight to the bet, the rest to its own screen
  const openDuel = (id) => { const c = challengeById(id); if (c && !myStatus(id) && phaseOf(c, todayISO()) === 'open') openJoinSheet(c); else openChallenge(id); };
  root.onkeydown = (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.rk-duel[data-ch-open]')) { e.preventDefault(); openDuel(e.target.dataset.chOpen); }
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (step && e.target.matches('[data-rk-sport]')) root.querySelector(`[data-rk-sport="${SPORTS[(SPORTS.indexOf(sport) + step + 3) % 3]}"]`)?.click();
  };
  draw();
  refreshChallenges();
  return () => { off?.(); clearInterval(poll); };
}

// ---- posting a duel --------------------------------------------------------------------------

function openNewRanked() {
  const root = openLayer('ranked-new', { className: 'gear-layer', instant: true, reuse: false });
  const today = todayISO();
  const s = standing();
  const cap = stakeCapOf(s.board);
  let f = { kind: 'xp', sport: sport || 'run', days: 3, stake: 0, dist: '5k', targetMin: 60 };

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
        ${chips('kind', Object.keys(RANKED_RULES.kinds), f.kind, (k) => `${KIND_ART[k] ? ui3(KIND_ART[k]) : svg(KIND_ICON[k])} ${esc(t(`chx.kind.${k}`))}`)}
        <h3 class="gw-row-h">${t('ranked.f.sport')}</h3>
        ${chips('sport', RANKED_RULES.kinds[f.kind], f.sport, (sp) => `${ui3(`sport-${sp}`)}${esc(t(`chx.sport.${sp}`))}`)}
        ${f.kind === 'fastest' ? `<h3 class="gw-row-h">${t('ranked.f.dist')}</h3>${chips('dist', dists, f.dist, (x) => esc(t(`ch.dist.${x}`)))}` : ''}
        ${f.kind === 'longest' ? `<label class="field"><span>${t('ranked.f.target', { max: maxMin })}</span><input type="number" name="targetMin" min="10" max="${maxMin}" step="5" inputmode="numeric" value="${esc(f.targetMin)}"></label>` : ''}
        <h3 class="gw-row-h">${t('ranked.f.days')}</h3>
        ${chips('days', RANKED_RULES.windows, f.days, (n) => esc(t('ranked.days', { n })))}
        <label class="field rk-stake"><span>${t('ranked.f.stake', { max: fmtNum(cap) })}</span>
          <input type="range" name="stake" min="0" max="${cap}" step="${cap >= 1000 ? 50 : 10}" value="${d.stake}">
          <b class="rk-stake-n">${d.stake ? `<img class="cur-ico is-img" src="icons/Pixelart/GEAR/coin.png" width="64" height="64" alt=""> <span class="data-num">${fmtNum(d.stake)}</span>` : esc(t('chx.free'))}</b></label>
        <div class="chn-preview" aria-live="polite">
          <p class="chc-rule">${esc(ruleText(preview, fmtDay))}</p>
          ${bad || broke ? `<p class="ch-block">${svg('warn')} ${esc(bad || broke)}</p>` : ''}
        </div>
        <button class="pop-btn is-gold is-big" type="submit" ${bad || broke || !online() ? 'disabled' : ''}>${d.stake ? t('ranked.postStake', { n: fmtNum(d.stake) }) : t('ranked.postFree')}</button>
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
