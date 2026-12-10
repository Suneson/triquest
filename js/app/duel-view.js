// duel-view.js: one 1v1 duel (js/core/ranked.js) as the challenge screen draws it (challenges-view.js openChallenge):
// you against them with both scores, who's ahead, the days, what the winner takes, and one button. Rules behind the i.

import { esc } from './ui.js';
import { svg } from '../core/icons.js';
import { t, fmtNum, fmtDate } from '../core/i18n.js';
import { addDays, todayISO } from '../core/dates.js';
import { CHALLENGE_RULES, phaseOf, settlesOn } from '../core/challenges.js';
import { RANKED_RULES, winBonusOf } from '../core/ranked.js';
import { peopleOf, rivalOf, resultOf, standingsOf, myStatus, myRanked, me } from './challenges-state.js';

export const COIN = '<img src="icons/Pixelart/GEAR/coin.png" width="64" height="64" alt="">';
export const ui3 = (name) => `<img class="ui3" src="icons/UI/ranked/${name}.webp" width="220" height="220" alt="" draggable="false">`;
const day = (iso) => fmtDate(iso, { weekday: 'long', day: 'numeric', month: 'short' });

/** The pot less the fee. */
export const prizeOf = (stake) => stake * 2 - Math.floor(stake * 2 * CHALLENGE_RULES.feeBp / 10000);
/** The rank bonus your next win pays, 0 once this week's are used. */
export const myBonus = () => (myRanked()?.bonusLeft === 0 ? 0 : winBonusOf(myRanked()?.board || 'bronze'));
/** What the winner takes: the pot, big, then the rank bonus and the trophies. */
export const winBox = (stake, bonus) => `<div class="du-win"><span>${esc(t('ranked.wins'))}</span>
    ${stake ? `<b class="data-num">${COIN}${fmtNum(prizeOf(stake))}</b>` : `<b class="data-num">${svg('trophy')}+${fmtNum(RANKED_RULES.win)}</b>`}
    <p>${bonus ? `<span>${COIN}+${fmtNum(bonus)} ${esc(t('ranked.bonus'))}</span>` : ''}${stake ? `<span>${svg('trophy')}+${fmtNum(RANKED_RULES.win)}</span>` : ''}</p></div>`;

export const face = (name, cls) => `<i class="du-ini ${cls}">${esc((name || '?').trim().charAt(0).toUpperCase() || '?')}</i>`;

/** The duel's card. `scoreText` and `kindName` come from challenges-view.js. */
export function duelBody(c, { scoreText, kindName }) {
  const today = todayISO();
  const phase = phaseOf(c, today);
  const people = peopleOf(c.id).filter((p) => p.status === 'joined');
  const joined = myStatus(c.id) === 'joined';
  // someone else's duel: they sit where a rival sits, and your seat is free
  const you = people.find((p) => p.user_id === me());
  const them = people.find((p) => p.user_id !== me());
  const res = resultOf(c.id);
  const row = res?.rows?.find((r) => r.user === me()); const foeRow = res?.rows?.find((r) => r.user !== me());
  const rv = rivalOf(c.id); const st = standingsOf(c.id);
  const started = phase !== 'open' && phase !== 'cancelled';
  const mine = row ? row.score : rv ? rv.mine : st?.find((r) => r.user_id === me())?.score;
  const place = (r, u) => r?.place ?? st?.find((x) => x.user_id === u)?.place ?? null;
  const pa = place(row, me()); const pb = place(foeRow, them?.user_id);
  // 1 you're ahead, -1 they are, 0 level or nobody yet
  const ahead = !started || !joined ? 0 : pa == null && pb == null ? 0 : pb == null ? 1 : pa == null ? -1 : Math.sign(pb - pa);
  const score = (n, rough) => (n == null ? '–' : `${rough ? '~' : ''}${scoreText(c.kind, Number(n))}`);
  // a rival's XP isn't shown: only who's ahead
  const theirs = rv?.theirs != null ? score(rv.theirs, true) : '–';
  const tag = them ? 'button' : 'span';
  const open = them ? ` type="button" data-athlete="${esc(them.user_id)}" data-name="${esc(them.display_name || '')}" aria-label="${esc(t('room.openProfile', { name: them.display_name || '' }))}"` : '';
  const side = (cls, name, num, up) => `${face(name, cls)}${up ? '<img class="du-medal" src="icons/UI/ranks/medal-1.webp" width="64" height="64" alt="">' : ''}<b>${esc(name || (cls === 'is-you' ? t('chx.you') : '?'))}</b>${started && joined ? `<strong class="data-num">${esc(num)}</strong>` : ''}`;

  let line;
  if (phase === 'cancelled') line = t(res?.rule?.reason === 'too_few' ? 'ranked.st.few' : 'ranked.st.off');
  else if (phase === 'settled') line = !joined ? t('chx.settled') : res?.outcome === 'void' ? t('ranked.st.void') : t(ahead > 0 ? 'ranked.st.won' : ahead < 0 ? 'ranked.st.lost' : 'ranked.st.tie');
  else if (phase === 'open') line = t(joined ? (them ? 'ranked.st.tomorrow' : 'ranked.v.waiting') : 'ranked.st.take');
  else if (!joined) line = t('ranked.v.live');
  else line = ahead > 0 ? t('ranked.st.up') : ahead < 0 ? t('ranked.st.down', { name: them?.display_name || '' }) : t(pa == null ? 'ranked.st.none' : 'ranked.st.tie');

  // both numbers known: a tug of war between them (a faster time pulls harder)
  const a = Number(mine) || 0; const b = Number(rv?.theirs) || 0;
  const share = started && joined && rv && (a || b) ? (c.kind === 'fastest' ? (a && b ? b / (a + b) : a ? 1 : 0) : a / (a + b)) : null;

  const days = []; for (let d = c.starts_on; d <= c.ends_on && days.length < 28; d = addDays(d, 1)) days.push(d);
  const left = days.filter((d) => d >= today).length;
  const when = phase === 'open' ? t('ranked.st.starts', { date: day(c.starts_on) }) : phase === 'running' ? (left === 1 ? t('ranked.st.last') : t('ranked.st.left', { n: left }))
    : phase === 'resolving' ? t('ranked.st.result', { date: day(settlesOn(c)) }) : '';
  const got = (Number(row?.payout) || 0) + (Number(row?.bonus) || 0);
  const tone = joined && started ? (ahead > 0 ? ' is-up' : ahead < 0 ? ' is-down' : '') : '';
  return `<section class="du${tone}" aria-label="${esc(kindName(c))}">
    <div class="du-stage">
      <div data-du-road data-ahead="${ahead}" data-them="${esc(them?.display_name || '')}"></div>
      <p class="du-line" aria-live="polite">${esc(line)}</p>
      <div class="du-vs"><span class="du-side">${side('is-you', you ? you.display_name : '', score(mine), ahead > 0)}</span>${ui3(phase === 'settled' && joined && ahead > 0 ? 'won' : 'vs')}
        <${tag} class="du-side"${open}>${side('is-them', them?.display_name, theirs, ahead < 0)}</${tag}></div>
      ${share == null ? '' : `<div class="du-tug" aria-hidden="true"><i style="width:${Math.round(Math.max(0.06, Math.min(0.94, share)) * 100)}%"></i></div>`}
    </div>
    <div class="du-when"><span>${ui3(`sport-${c.sport === 'any' ? 'run' : c.sport}`)}<b>${esc(t('ranked.days', { n: days.length }))}</b></span>
      <ol aria-hidden="true">${days.map((d) => `<li class="${phase === 'settled' || d < today ? 'is-done' : d === today && phase === 'running' ? 'is-now' : ''}">${esc(fmtDate(d, { weekday: 'short' }))}</li>`).join('')}</ol>${when ? `<p>${esc(when)}</p>` : ''}</div>
    ${phase === 'cancelled' ? '' : phase === 'settled' && joined ? `<div class="du-win"><span>${esc(t(got ? 'ranked.st.got' : 'ranked.v.trophies'))}</span>
        <b class="data-num">${got ? `${COIN}${fmtNum(got)}` : `${svg('trophy')}${ahead > 0 ? '+' : ahead < 0 ? '−' : ''}${fmtNum(ahead > 0 ? RANKED_RULES.win : ahead < 0 ? RANKED_RULES.loss : 0)}`}</b>
        <p>${row?.bonus ? `<span>${COIN}${fmtNum(row.bonus)} ${esc(t('ranked.bonus'))}</span>` : ''}${got ? `<span>${svg('trophy')}${ahead > 0 ? `+${fmtNum(RANKED_RULES.win)}` : '0'}</span>` : ''}</p></div>`
      : winBox(Number(c.stake) || 0, myBonus())}
  </section>`;
}
