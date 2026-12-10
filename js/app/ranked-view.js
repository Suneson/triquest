// ranked-view.js: the stadium is Ranked, the 1v1 arena (js/core/ranked.js, 0044_ranked.sql,
// MOSKE APP/SIEGE-AND-CHALLENGES.md §3).
//
// Through the stadium's steel gates (transition.js) onto one screen, pictures first:
//   - your rank: its badge (icons/UI/ranks), your trophies and the bar to the next rank;
//   - three tabs, Run, Bike and Swim, each with how many duels are open in it;
//   - Find match (0057_ranked_match.sql) in that sport, and + to post a duel of your own;
//   - that sport's duels as you against them: yours first (an open one waits for a rival), then the open ones of
//     athletes of your rank, all of them or only the low or high stakes.
// A tap on your rank opens every rank, with what a win pays there.
// How it works is behind the i at the bottom.
// A duel is a challenge (challenges-state.js), so a tap on
// one opens the challenge screen, drawn by duel-view.js, where you take the bet (challenges-view.js). The
// server holds the coins and settles; only Strava workouts count.

import { openLayer, closeLayer } from './nav.js';
import { sheetHead } from './sheet.js';
import { esc, dialogue } from './ui.js';
import { busy } from './motion.js';
import { toast, playAccept } from './effects.js';
import { haptic } from './haptics.js';
import { svg } from '../core/icons.js';
import { t, fmtNum, fmtDate } from '../core/i18n.js';
import { todayISO } from '../core/dates.js';
import { CHALLENGE_RULES, phaseOf, ruleText } from '../core/challenges.js';
import { RANKED_RULES, LADDERS, ladderOf, daysOf, tierOf, boardOf, stakesOf, stakesName } from '../core/ranked.js';
import { CLUB_RANKS, DUEL_STARTS, duelRankOf, rankLabel, rankArt } from '../core/club-rank.js';
import {
  challengesEnabled, challengesState, myStatus, myRanked, me, challengeById, resultOf, onChallenges, refreshChallenges, createRanked, challengeError,
  peopleOf, rivalOf, mySearch, mySearches, myMatches, searchMatch, lookMatch, stopMatch,
} from './challenges-state.js';
import { COIN, ui3, winBox, myBonus } from './duel-view.js';
import { openChallenge, duelBlock, kindName, scoreText } from './challenges-view.js';
import { walletNow } from './gear-state.js';
import * as store from './store.js';
import { newArenas, revealArenas } from './arena-reveal.js';

const fmtDay = (iso) => fmtDate(iso, { weekday: 'short', day: 'numeric', month: 'short' });
const KIND_ART = { best: 'kind-km', distance: 'kind-km', fastest: 'clock-48' };
const STAKES = ['all', 'low', 'high'];
const online = () => typeof navigator === 'undefined' || navigator.onLine !== false;

/**
 * Your standing, or a newcomer's until the server says otherwise. With a ladder: your trophies and rank in it (each
 * ladder has its own, 0078); the board you post coins on stays the overall one.
 */
function standing(ladder) {
  const r = myRanked();
  const trophies = Number(r?.trophies) || 0; const duels = Number(r?.duels) || 0;
  const tier = r?.tier || tierOf(trophies, duels);
  const board = r?.board || boardOf(tier);
  if (!ladder) return { trophies, duels, tier, board };
  const l = ladderOf(r, ladder);
  const lt = Number(l.trophies) || 0; const ld = Number(l.duels) || 0;
  return { trophies: lt, duels: ld, tier: l.tier || tierOf(lt, ld), board };
}

/** Into the stadium through its steel gates: they close, Ranked comes up behind them, they open. */
export async function enterRanked() {
  const { cover, uncover } = await import('./transition.js');
  await cover('gate');
  openRanked();
  requestAnimationFrame(() => requestAnimationFrame(() => uncover()));
}

// ---- the arena ------------------------------------------------------------------------------

const SPORTS = LADDERS;
let sport = null; let stakes = 'all';

/** Your 1v1 rank: the same ten ranks as a club's (club-rank.js), on your trophies. */
const rankOfMe = (s) => duelRankOf(s.trophies, s.tier === 'placement');
/** A board's name: the rank its trophies start at ("Sprint board"). */
const boardName = (id) => CLUB_RANKS.at(DUEL_STARTS.findLastIndex((x) => x <= (RANKED_RULES.tiers.find(([k]) => k === id)?.[1] ?? 0))).name;
const rankName = (r) => (r.placement ? t('ranked.tier.placement') : rankLabel(r));

function rankCard(s) {
  const r = rankOfMe(s);
  const of = RANKED_RULES.placementDuels;
  const placing = r.placement;
  const bar = placing ? s.duels / of : r.to ? (s.trophies - r.from) / (r.to - r.from) : 1;
  const line = placing ? `${fmtNum(s.duels)} / ${fmtNum(of)}` : r.to ? `${fmtNum(s.trophies)} / ${fmtNum(r.to)}` : fmtNum(s.trophies);
  return `<button type="button" class="rk-hero" data-rk-ranks aria-haspopup="dialog" aria-label="${esc(rankName(r))}, ${line}. ${esc(t('ranked.ranks'))}">
    <img class="rk-badge" src="${rankArt(r)}" alt="" width="132" height="132" decoding="async">
    <b class="rk-tier">${esc(rankName(r))}</b>
    <span class="rk-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(bar * 100)}" aria-label="${esc(placing ? t('ranked.placementLeft', { n: fmtNum(Math.min(of, s.duels + 1)), of: fmtNum(of) }) : t('ranked.v.trophies'))}">
      <i style="width:${Math.max(0, Math.min(1, bar)) * 100}%"></i><span class="data-num">${svg(placing ? 'flag' : 'trophy')} ${line}</span></span>
  </button>`;
}

const tabs = (counts) => `<div class="rk-tabs" role="tablist" aria-label="${esc(t('ranked.f.sport'))}">${SPORTS.map((sp) => `<button type="button" role="tab" id="rk-tab-${sp}" aria-controls="rk-panel" data-rk-sport="${sp}" aria-selected="${sp === sport}" tabindex="${sp === sport ? 0 : -1}">
    ${ui3(`sport-${sp}`)}<span>${esc(t(`ranked.ladderName.${sp}`))}</span>${counts[sp] ? `<i class="rk-n" aria-label="${esc(t('ranked.v.openN', { n: counts[sp] }))}">${fmtNum(counts[sp])}</i>` : ''}</button>`).join('')}</div>`;

/** The ladder's rule in a line: one best workout in 48 h, or everything in 72 h. */
const ladderRule = (sp) => `<p class="rk-rule">${svg('clock')}<span>${esc(t(sp === 'tri' ? 'ranked.ladder.tri' : 'ranked.ladder.best', { h: daysOf(sp) * 24 }))}</span></p>`;

/** Find match and +, or the search that's on in this ladder (every ladder can search at once). */
function matchBar() {
  const s = mySearch(sport);
  const others = mySearches().filter((x) => x.sport !== sport).map((x) => t(`chx.sport.${x.sport}`));
  const also = others.length ? `<p class="rk-also">${esc(t('ranked.ladder.also', { list: others.join(', ') }))}</p>` : '';
  if (s) {
    return `<section class="rk-seek" aria-live="polite"><span class="rk-radar" aria-hidden="true">${ui3(`sport-${s.sport}`)}</span>
      <b>${t('ranked.v.looking')}</b><button type="button" class="pop-btn is-navy" data-rk-stop>${t('ranked.v.stop')}</button></section>${also}`;
  }
  return `<div class="rk-go"><button type="button" class="pop-btn is-green is-big" data-rk-search>${ui3('match')}<span>${t('ranked.v.find')}</span></button>
    ${sport === 'tri' ? '' : `<button type="button" class="pop-btn is-blue is-sq" data-rk-post aria-label="${esc(t('ranked.post'))}">${svg('plus')}</button>`}</div>${also}`;
}

const scoreOf = (c, n) => (n == null ? (c.kind === 'fastest' ? '–' : scoreText(c.kind, 0)) : scoreText(c.kind, Number(n)));
const daysTo = (iso, today) => Math.max(0, Math.round((Date.parse(iso) - Date.parse(today)) / 864e5));
/** A duel: them against you, what it's about, how long and the pot. The whole card opens it. */
function duelCard(c, today) {
  const phase = phaseOf(c, today);
  const people = peopleOf(c.id).filter((p) => p.status === 'joined');
  const me_ = people.find((p) => p.user_id === me());
  const them = people.find((p) => p.user_id !== me());
  const pot = (Number(c.stake) || 0) * 2;
  const row = resultOf(c.id)?.rows?.find((r) => r.user === me());
  // once it has started: your km or time, and your rival's rounded
  const rv = me_ && them && rivalOf(c.id);
  const did = (cls) => (rv ? `<em class="${rv.ahead === (cls === 'is-you' ? 1 : -1) ? 'is-up' : ''}">${esc(cls === 'is-you' ? scoreOf(c, rv.mine) : `${rv.theirs ? '~' : ''}${scoreOf(c, rv.theirs)}`)}</em>` : '');
  // your rival's face opens their profile
  const other = (p) => p.user_id !== me(); const tagOf = (p) => (other(p) ? 'button' : 'span');
  const opens = (p) => (other(p) ? ` type="button" data-athlete="${esc(p.user_id)}" data-name="${esc(p.display_name || '')}" aria-label="${esc(t('room.openProfile', { name: p.display_name || '' }))}"` : '');
  const face = (p, cls) => (p ? `<${tagOf(p)} class="rk-face ${cls}"${opens(p)}><i>${esc((p.display_name || '?').trim().charAt(0).toUpperCase())}</i><b>${esc(String(p.display_name || '').split(' ')[0])}</b>${did(cls)}</${tagOf(p)}>`
    : `<span class="rk-face is-none ${cls}"><i>?</i><b>${cls === 'is-you' ? esc(t('chx.you')) : '&nbsp;'}</b></span>`);
  const days = Math.max(1, daysTo(c.ends_on, c.starts_on) + 1);
  const left = phase === 'running' ? daysTo(c.ends_on, today) + 1 : days;
  let act;
  if (phase === 'open') act = me_ ? `<span class="rk-st">${t(them ? 'ranked.v.tomorrow' : 'ranked.v.waiting')}</span>` : `<span class="pop-btn is-green is-sm rk-fight">${t('ranked.v.fight')}${c.stake ? ` ${COIN}${fmtNum(c.stake)}` : ''}</span>`;
  else if (phase === 'running') act = `<span class="rk-st is-live">${t('ranked.v.live')}</span>`;
  else if (phase === 'settled' && row) act = `<span class="rk-st ${row.place === 1 ? 'is-won' : 'is-lost'}">${t(row.place === 1 ? 'ranked.v.won' : 'ranked.v.lost')}</span>`;
  else act = `<span class="rk-st">${t(`chx.phase.${phase}`)}</span>`;
  return `<article class="rk-duel phase-${phase}${me_ ? ' is-mine' : ''}" data-ch-open="${esc(c.id)}" role="button" tabindex="0" aria-label="${esc(t('chx.cardAria', { rule: ruleText(c, fmtDay) }))}">
    ${me_ ? face(me_, 'is-you') : face(them, 'is-them')}
    <div class="rk-mid">${ui3(phase === 'settled' && row?.place === 1 ? 'won' : 'vs')}<b>${esc(kindName(c))}</b>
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

/** How it works, in pictures. */
export async function rules(from) {
  const { popUp } = await import('./siege-view.js');
  const over = openLayer('ranked-how', { className: 'sg-rules-layer', instant: true, reuse: false });
  const img = (src) => `<img src="${src}" width="96" height="96" alt="">`;
  const rows = [['match', 'icons/UI/ranked/match.webp'], ['coins', 'icons/Pixelart/GEAR/coin.png'], ['trophies', 'icons/UI/ranked/won.webp'], ['strava', 'icons/UI/ranked/sport-run.webp']];
  popUp(over, `<h3>${esc(t('ranked.v.title'))}</h3><ol class="bl-rules">${rows.map(([k, src]) => `<li>${img(src)}<div><b>${esc(t(`ranked.rule.${k}.t`))}</b><span>${esc(t(`ranked.rule.${k}.d`, { win: RANKED_RULES.win, loss: RANKED_RULES.loss, n: RANKED_RULES.bonusWins, fee: CHALLENGE_RULES.feeBp / 100 }))}</span></div></li>`).join('')}</ol>
    <details class="sg-more"><summary>${esc(t('bl.fine'))}</summary><ul class="sg-more-all">${['board', 'limits', 'times', 'caps', 'seen'].map((k) => `<li>${esc(t(`ranked.fine.${k}`, { n: RANKED_RULES.placementDuels, max: RANKED_RULES.maxActive }))}</li>`).join('')}</ul></details>`,
  { from, cls: 'is-rules', label: t('ranked.how'), onClose: () => setTimeout(() => closeLayer(over), 150) });
}

export function openRanked() {
  let stop = null;
  const root = openLayer('ranked', { className: 'gear-layer', instant: true, reuse: false, onClose: () => stop?.() });
  stop = mountRanked(root);
  return root;
}

/** Ranked inside `root`: the stadium's layer, or the Battle tab's 1v1 page (`page`: no title bar). Returns its stop. */
export function mountRanked(root, { page = false } = {}) {
  let off = null; let poll = null;
  const draw = () => {
    const st = challengesState();
    const today = todayISO();
    const s = standing(sport || 'run');
    let body;
    if (!challengesEnabled()) {
      body = dialogue({ who: t('ranked.title'), icon: 'trophy', text: t('chx.signIn'), cls: 'empty-dlg' });
    } else if (!st.ready) {
      body = `<p class="gw-note" aria-busy="true">${t('chx.loading')}</p>`;
    } else {
      // a ladder ranked up into a new arena since you last looked: show it (once)
      const fresh = newArenas(myRanked());
      if (fresh.length) setTimeout(() => { if (root.isConnected) revealArenas(fresh, (l) => { sport = l; draw(); }); }, 450);
      const all = Object.fromEntries(SPORTS.map((sp) => [sp, duelsIn(sp, s.board, today)]));
      // opens on the sport with something in it
      sport ||= mySearches()[0]?.sport || SPORTS.find((sp) => all[sp].on.length) || SPORTS.find((sp) => all[sp].open.length) || 'run';
      const { on, open, past } = all[sport];
      const some = open.filter((c) => stakes === 'all' || stakesName(c.stake, s.board) === stakes);
      const filter = open.length ? `<div class="rk-filter" role="group" aria-label="${esc(t('ranked.f.stake'))}">${STAKES.map((k) => `<button type="button" data-rk-stakes="${k}" aria-pressed="${k === stakes}">${esc(t(`ranked.stakes.${k}`))}</button>`).join('')}</div>` : '';
      const list = (cs) => cs.map((c) => duelCard(c, today)).join('');
      body = `${tabs(Object.fromEntries(SPORTS.map((sp) => [sp, all[sp].on.length + all[sp].open.length])))}
        <div id="rk-panel" class="rk-panel" role="tabpanel" aria-labelledby="rk-tab-${sport}">${ladderRule(sport)}${matchBar()}
          ${on.length || open.length ? `${on.length ? `<div class="rk-duels">${list(on)}</div>` : ''}${filter}${some.length ? `<div class="rk-duels">${list(some)}</div>` : open.length ? `<p class="rk-none">${esc(t('ranked.noneHere'))}</p>` : ''}` : `<button type="button" class="rk-empty" data-rk-post>${ui3('empty')}<b>${t('ranked.v.first')}</b></button>`}
          ${past.length ? `<div class="rk-duels is-past">${list(past)}</div>` : ''}</div>`;
    }
    const top = root.querySelector('.fh-screen')?.scrollTop || 0;
    root.innerHTML = `<div class="${page ? 'rk-screen is-page' : 'fh-screen gw-screen rk-screen'}" data-tier="${esc(s.board)}" ${page ? '' : 'role="dialog" aria-modal="true" aria-labelledby="rk-title"'}>
      ${page ? '' : sheetHead({ lead: 'back', icon: 'trophy', title: t('ranked.v.title'), id: 'rk-title', action: '' })}
      ${rankCard(s)}
      ${body}
      <div class="rk-info"><button type="button" class="rk-i" data-rk-info aria-haspopup="dialog" aria-label="${esc(t('ranked.how'))}">i</button></div>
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
    if (looking || document.hidden || !root.isConnected || !mySearches().length) return;
    looking = true;
    try { if (await lookMatch()) found(); } catch { /* the next look */ } finally { looking = false; }
  }, 6000);
  root.onclick = async (e) => {
    const sp = e.target.closest('[data-rk-sport]');
    if (sp) { haptic('tick'); sport = sp.dataset.rkSport; draw(); root.querySelector(`[data-rk-sport="${sport}"]`)?.focus({ preventScroll: true }); return; }
    if (e.target.closest('[data-rk-ranks]')) { haptic('tick'); openRanks(); return; }
    const info = e.target.closest('[data-rk-info]');
    if (info) { haptic('tick'); rules(info); return; }
    const only = e.target.closest('[data-rk-stakes]');
    if (only) { haptic('tick'); stakes = only.dataset.rkStakes; draw(); root.querySelector(`[data-rk-stakes="${stakes}"]`)?.focus({ preventScroll: true }); return; }
    const go = e.target.closest('[data-rk-search], [data-rk-stop]');
    if (go) {
      haptic('tick');
      await busy(go, async () => {
        try { if (go.matches('[data-rk-stop]')) await stopMatch(sport); else if (await searchMatch(sport)) found(); } catch (err) { toast(esc(challengeError(err)), { icon: svg('warn') }); }
      });
      return;
    }
    if (e.target.closest('[data-rk-post]')) { haptic('tick'); openNewRanked(); return; }
    const o = e.target.closest('[data-ch-open]');
    if (o) openChallenge(o.dataset.chOpen);
  };
  root.onkeydown = (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.rk-duel[data-ch-open]')) { e.preventDefault(); openChallenge(e.target.dataset.chOpen); }
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (step && e.target.matches('[data-rk-sport]')) root.querySelector(`[data-rk-sport="${SPORTS[(SPORTS.indexOf(sport) + step + SPORTS.length) % SPORTS.length]}"]`)?.click();
  };
  draw();
  refreshChallenges();
  return () => { off?.(); clearInterval(poll); };
}

// ---- posting a duel --------------------------------------------------------------------------

function openNewRanked() {
  const root = openLayer('ranked-new', { className: 'gear-layer', instant: true, reuse: false });
  const s = standing();
  const stakes = stakesOf(s.board);
  const f = { kind: 'best', sport: sport && sport !== 'tri' ? sport : 'run', dist: '5k', days: 2, stake: stakes[0] };
  const toDuel = () => ({ kind: f.kind, days: f.days, stake: f.stake, sport: f.kind === 'fastest' ? 'run' : f.sport, params: f.kind === 'fastest' ? { dist: f.dist } : {} });
  const pick = (name, values, inner) => `<div class="rkn-row is-${name}" role="group" aria-label="${esc(t(`ranked.f.${name}`))}">${values.map((v) => `<button type="button" data-rk-f="${name}" data-v="${esc(v)}" aria-pressed="${String(v) === String(f[name])}">${inner(v)}</button>`).join('')}</div>`;
  const DISTS = Object.keys(CHALLENGE_RULES.fastest.run);

  const draw = () => {
    const coins = walletNow(store.getWorkouts()).coins;
    const why = duelBlock(f.stake);
    const i = stakes.indexOf(f.stake);
    root.innerHTML = `<div class="fh-screen gw-screen rk-screen du-screen" data-tier="${esc(s.board)}" role="dialog" aria-modal="true" aria-labelledby="rkn-title">
      ${sheetHead({ lead: 'back', title: t('ranked.new'), id: 'rkn-title', action: '' })}
      <form data-rk-form>
        <section class="du rkn">
          ${pick('kind', Object.keys(RANKED_RULES.kinds), (k) => `${ui3(KIND_ART[k])}<b>${esc(t(`ranked.kind.${k}`))}</b>`)}
          <div class="rkn-body">
            ${f.kind === 'fastest' ? `<h3>${esc(t('ranked.f.dist'))}</h3>${pick('dist', DISTS, (d) => esc(t(`ranked.dist.${d}`)))}` : `<h3>${esc(t('ranked.f.sport'))}</h3>${pick('sport', RANKED_RULES.kinds.best, (sp) => `${ui3(`sport-${sp}`)}<b>${esc(t(`bl.sport.${sp}`))}</b>`)}`}
            <h3>${esc(t('ranked.f.days'))}</h3>
            ${pick('days', RANKED_RULES.windows, (n) => esc(t('ranked.days', { n })))}
            <h3>${esc(t('ranked.f.stake'))}<span>${esc(t('ranked.have'))} ${COIN}${fmtNum(coins)}</span></h3>
            <div class="rkn-bet" role="group" aria-label="${esc(t('ranked.f.stake'))}">
              <button type="button" data-rk-bet="-1" aria-label="${esc(t('ranked.less'))}" ${i <= 0 ? 'disabled' : ''}>−</button>
              <b class="data-num" aria-live="polite">${COIN}${fmtNum(f.stake)}</b>
              <button type="button" data-rk-bet="1" aria-label="${esc(t('ranked.more'))}" ${i >= stakes.length - 1 || duelBlock(stakes[i + 1]) === 'ranked.half' ? 'disabled' : ''}>+</button>
            </div>
          </div>
          ${winBox(f.stake, myBonus())}
        </section>
        <div class="du-act">${why ? `<p class="du-note" role="alert">${esc(t(why))}</p>` : ''}<button class="b2 is-confirm" type="submit" ${why || !online() ? 'disabled' : ''}>${esc(t('ranked.post'))}</button></div>
      </form>
    </div>`;
  };
  const again = (focus) => {
    const top = root.querySelector('.fh-screen')?.scrollTop || 0;
    draw();
    root.querySelector('.fh-screen').scrollTop = top;
    root.querySelector(focus)?.focus({ preventScroll: true });
  };

  root.onclick = (e) => {
    const step = e.target.closest('[data-rk-bet]');
    if (step) { haptic('tick'); f.stake = stakes[Math.max(0, Math.min(stakes.length - 1, stakes.indexOf(f.stake) + Number(step.dataset.rkBet)))]; again(`[data-rk-bet="${step.dataset.rkBet}"]`); return; }
    const b = e.target.closest('[data-rk-f]');
    if (!b) return;
    haptic('tick');
    const k = b.dataset.rkF; const v = b.dataset.v;
    f[k] = k === 'days' ? Number(v) : v;
    again(`[data-rk-f="${k}"][data-v="${CSS.escape(String(v))}"]`);
  };
  root.onsubmit = async (e) => {
    if (!e.target.matches('[data-rk-form]')) return;
    e.preventDefault();
    const btn = e.target.querySelector('[type="submit"]');
    await busy(btn, async () => {
      try {
        await createRanked(toDuel());
        playAccept(); haptic('record');
        toast(`<b>${esc(t('ranked.posted', { tier: boardName(s.board) }))}</b>`, { icon: svg('trophy') });
        closeLayer(root);
      } catch (err) { toast(esc(challengeError(err)), { icon: svg('warn') }); }
    });
  };
  draw();
}

// ---- the ranks -------------------------------------------------------------------------------

/** Every rank side by side: where it starts and what a win pays there. Opens on yours. */
function openRanks() {
  const s = standing(sport || 'run');
  const root = openLayer('ranks', { className: 'gear-layer', instant: true, reuse: false });
  const at = rankOfMe(s).rank;
  const left = myRanked()?.bonusLeft ?? RANKED_RULES.bonusWins;
  const fact = (label, value) => `<div><dt>${esc(label)}</dt><dd class="data-num">${value}</dd></div>`;
  // the ten ranks; what a win pays and the top bet come from the board a rank's trophies play on
  const boardAt = (tr) => RANKED_RULES.tiers.filter(([, from]) => from <= tr).at(-1)[0];
  root.innerHTML = `<div class="fh-screen gw-screen rk-screen rl-screen" role="dialog" aria-modal="true" aria-labelledby="rl-title">
    ${sheetHead({ lead: 'back', title: t('ranked.ranks'), id: 'rl-title', action: '' })}
    <ol class="rl" tabindex="0" aria-label="${esc(t('ranked.ranks'))}">${CLUB_RANKS.map((rk, i) => { const from = DUEL_STARTS[i]; const id = boardAt(from); return `<li class="rl-card${i === at ? ' is-me' : ''}" data-tier="${id}" ${i === at ? 'aria-current="true"' : ''}>
      ${i === at ? `<em>${esc(t(s.tier === 'placement' ? 'ranked.startHere' : 'ranked.youHere'))}</em>` : ''}
      <img src="${rankArt(rk)}" width="132" height="132" alt=""><h3>${esc(rk.name)}</h3><p>${svg('trophy')}${fmtNum(from)}${i < CLUB_RANKS.length - 1 ? `–${fmtNum(DUEL_STARTS[i + 1] - 1)}` : '+'}</p>
      <dl><div class="rl-bonus"><dt>${esc(t('ranked.winBonus'))}</dt><dd class="data-num">${COIN}${fmtNum(RANKED_RULES.winBonus[id])}</dd></div>
        ${fact(t('ranked.weekMax'), `${COIN}${fmtNum(RANKED_RULES.winBonus[id] * RANKED_RULES.bonusWins)}`)}${fact(t('ranked.topBet'), `${COIN}${fmtNum(RANKED_RULES.stakeCap[id])}`)}</dl></li>`; }).join('')}</ol>
    <p class="rl-left">${esc(left ? t('ranked.bonusLeft', { n: left }) : t('ranked.bonusDone'))}</p>
  </div>`;
  const list = root.querySelector('.rl'); const mine = root.querySelector('.rl-card.is-me');
  list.scrollLeft = mine.offsetLeft - list.offsetLeft - (list.clientWidth - mine.offsetWidth) / 2;
}
