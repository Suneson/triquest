// race-view.js: the club race's screen (rules js/core/bluff.js RACE, server 0082_race_v3.sql race_state()). Top to bottom:
//   the week        Thursday the call, Friday to Sunday the race, today lit
//   the scoreboard  both clubs, their km, one tug of war, one sentence; a triathlon has three, one a sport
//   your part       what you called, what you've done, what's left to do and what still counts
//   the teams       everyone's call and km, a nudge for who's behind
//   what happened   both clubs' km over the weekend, where the lead changed, the 3D replay (race-replay.js)
// On Thursday it's the call instead: the race's sport and size, your km, who's in. One screen for the real race, the
// practice one and the old ones; `src` (bluff-view.js) is where the state comes from.

import { esc } from './ui.js';
import { openLayer } from './nav.js';
import { sheetHead } from './sheet.js';
import { haptic } from './haptics.js';
import { toast, prefersReducedMotion } from './effects.js';
import { currentUser } from './auth.js';
import { svg } from '../core/icons.js';
import { t, fmtNum, fmtDate } from '../core/i18n.js';
import { EASE_OUT, DUR } from '../core/spring.js';
import { crestArt } from '../core/clubs.js';
import { clubRankOf, rankLabel, rankArt, clubElo } from '../core/club-rank.js';
import { BLUFF, RACE, raceSports, raceVerdict, madeCall, leadChanges, raceEnds } from '../core/bluff.js';
import { getWorkouts } from './store.js';
import { addDays, todayISO, parseISO } from '../core/dates.js';
import { bossDaysTop, bossDaysBottom } from './boss-days-view.js';
import { clubChallenges, answerChallenge } from './club-visit-state.js';
import { ART, COIN, cardArt, markArt, sportArt, pic, short, nameOf, teamName, teamArt, amt, sportsOf } from './race-cast.js';

const still = () => prefersReducedMotion() || document.body.classList.contains('rm');
const num = (n) => fmtNum(Math.round(Number(n || 0) * 10) / 10);
const unitOf = (x) => t(x === 'pts' ? 'bl.unit.pts' : 'bl.unit.km');
const H = 3600e3;

/** "2 d 3 h", "14 h", "25 min" */
export function timeText(ms) {
  const h = Math.floor(ms / H);
  return h >= 24 ? t('rc.time.dh', { d: Math.floor(h / 24), h: h % 24 }) : h >= 1 ? t('rc.time.h', { h }) : t('rc.time.m', { m: Math.max(1, Math.ceil(ms / 6e4)) });
}
/** What the race's clock counts to: the calls' lock, the start, the line (Sunday 20:00 UTC), the result, the next call. */
export const endOf = (s) => raceEnds(s.phase === 'race' ? 'fog' : s.phase, new Date(s.go).getTime());
/** Who's winning, in one sentence. `left`: the time left. */
export function raceLine(s, left) {
  const { race } = s; const sports = sportsOf(race); const [a, b] = race.teams;
  if (s.phase === 'ready') return t('rc.line.ready', { t: left });
  const v = raceVerdict(a.sports, b.sports); const x = sports[0]; const lead = race.won || race.lead;
  let say;
  if (sports.length === 1) say = t(`rc.line.${race.won ? 'won' : 'lead'}.${lead}`, { n: amt(Math.abs((a.sports[x]?.km || 0) - (b.sports[x]?.km || 0)), x) });
  else if (v.us === v.them) say = t(`rc.line.${race.won ? 'triWonLevel' : 'triLevel'}.${lead}`, { n: v.us });
  else say = t(`rc.line.${race.won ? 'triWon' : 'tri'}.${lead}`, { n: Math.max(v.us, v.them), m: Math.min(v.us, v.them) });
  return race.won ? say : `${say} ${s.phase === 'count' ? t('rc.line.count') : t('rc.line.left', { t: left })}`;
}

/** Your last three race weekends in a sport, from your own workouts: [low, high] km, or null. Something to call against. */
function weekendsIn(sport) {
  let all = []; try { all = getWorkouts() || []; } catch { return null; }
  const today = todayISO(); const off = (parseISO(today).getDay() + 2) % 7;   // days since Friday
  let fri = addDays(today, -off - (off <= 2 ? 7 : 0)); const kms = [];
  for (let i = 0; i < 3; i++, fri = addDays(fri, -7)) {
    const days = [fri, addDays(fri, 1), addDays(fri, 2)];
    kms.push(all.filter((w) => w.completed && w.type === sport && days.includes(w.date)).reduce((n, w) => n + (Number(w.metrics?.distanceKm) || 0), 0));
  }
  return kms.some((k) => k > 0) ? [Math.min(...kms), Math.max(...kms)].map((k) => Math.round(k * 10) / 10) : null;
}

/** One bar two clubs pull at: `a` and `b` km, blue from the left. `key`: whose it is, so it moves from where it stood. */
export const tugBar = (a, b, key, cls = '') => {
  const k = a || b ? Math.max(0.06, Math.min(0.94, a / (a + b))) : 0.5;
  const lead = k > 0.5 ? ' is-up' : k < 0.5 ? ' is-down' : '';
  return `<div class="rc-tug${lead} ${cls}" data-rc-tug="${key}" data-k="${k}" aria-hidden="true"><b></b><i style="clip-path:inset(0 ${(1 - k) * 100}% 0 0)"></i><u style="transform:translateX(calc(${k} * 100cqw))"></u></div>`;
};

/** Into `host`. Returns { stop, again }. */
export function mountRace(host, src) {
  let gone = false; let failed = false; let busy = false; let editing = false; let picks = null; let draft = null; let tab = 0; let tray = false; let chartOf = null; let past = null; let board = null; let poll = 0; let bd = null;
  const tugs = new Map();   // how far each bar stood when last drawn
  host.innerHTML = `<div class="bl rc${src.practice ? ' is-practice' : ''}"></div>`;
  const root = host.firstElementChild; const $ = (n) => root.querySelector(`[data-rc-${n}]`);

  const nowMs = () => new Date(src.state.now).getTime() + (src.practice || src.past ? 0 : Date.now() - src.at);
  const left = () => timeText(Math.max(0, endOf(src.state) - nowMs()));
  const clockAt = (iso, day = false) => new Date(iso).toLocaleString(undefined, { ...(day ? { weekday: 'short' } : {}), hour: '2-digit', minute: '2-digit' });
  const meIn = (s) => s.race?.teams[0].players.find((p) => p.key === s.me?.key);
  const card = (inner, cls = '') => `<section class="bl-card rc-card ${cls}">${inner}</section>`;
  const title = (text, more = '') => `<header class="rc-h"><h3>${esc(text)}</h3>${more}</header>`;
  const info = () => `<button type="button" class="bl-i" data-rc-info aria-haspopup="dialog" aria-label="${esc(t('bl.how'))}"><b aria-hidden="true">i</b></button>`;

  // ---- the week ----
  const week = (s) => {
    const h = (nowMs() - new Date(s.go).getTime()) / H;
    const dow = (new Date(nowMs()).getUTCDay() + 6) % 7;   // Monday 0
    const at = s.phase === 'done' ? 7 : ['call', 'ready'].includes(s.phase) ? (src.practice ? 3 : Math.min(3, dow)) : ['fog', 'count'].includes(s.phase) ? 6 : 4 + Math.min(2, Math.floor(h / 24));
    // three parts, not seven days (the Journal keeps its days): boss days Mon-Wed, the calls on Thursday, the race Fri-Sun.
    // The part you're in is lit and fills as it runs out; under it, what ends when.
    const now = at > 6 ? 3 : at < 3 ? 0 : at === 3 ? 1 : 2; const go = new Date(s.go).getTime();
    const span = [[go - 96 * H, go - 24 * H], [go - 24 * H, go], [go, go + 68 * H]];
    const fill = now < 3 ? Math.max(0, Math.min(1, (nowMs() - span[now][0]) / (span[now][1] - span[now][0]))) : 1;
    const ends = now === 1 && s.phase === 'call' ? endOf(s) : now < 3 ? span[now][1] : 0;
    const ms = Math.max(0, ends - nowMs()); const hh = Math.floor(ms / H);
    const left = hh >= 24 ? t('rc.wb.leftD', { d: Math.floor(hh / 24), h: hh % 24 }) : t('rc.wb.leftH', { h: hh, m: Math.floor((ms % H) / 6e4) });
    const what = now === 3 ? t('rc.wb.done') : t(`rc.wb.ends.${now === 1 && s.phase === 'call' ? 'calls' : ['boss', 'prep', 'race'][now]}`, { t: left });
    const ic = { boss: '<img src="icons/UI/battle/tab-pve.webp" alt="" draggable="false">', prep: svg('coach'), race: svg('flag') };
    return `<div class="rc-wb"><ol>${['boss', 'prep', 'race'].map((k, i) => `<li class="is-${k}${i < now ? ' is-past' : i === now ? ' is-now' : ''}"${i === now ? ' aria-current="step"' : ''}>
        <span class="rc-wb-ic" aria-hidden="true">${i < now ? svg('check') : ic[k]}</span><span><b>${esc(t(`rc.wb.${k}`))}</b><small>${esc(t(`rc.wb.days.${k}`))}</small></span>${i === now ? `<i class="rc-wb-fill" style="transform:scaleX(${fill.toFixed(3)})" aria-hidden="true"></i>` : ''}</li>`).join('')}</ol>${info()}
      <p class="rc-wb-left">${now < 3 ? svg('clock') : svg('check')}<span>${esc(what)}</span></p></div><!--wk-->`;
  };

  // ---- the scoreboard ----
  const side = (x, i, big, unit) => {
    const rk = !x.bots && x.club?.league != null && clubRankOf(x.club.league);
    return `<div class="rc-side is-${i ? 'them' : 'us'}">${pic(teamArt(x), 'rc-crest')}<b class="rc-team">${rk ? `<img src="${rankArt(rk)}" alt="${esc(rankLabel(rk))}" width="26" height="26">` : ''}<span>${esc(teamName(x))}</span></b><strong class="rc-big">${big}<small>${esc(unit)}</small></strong></div>`;
  };
  const score = (s) => {
    const { race } = s; const [a, b] = race.teams; const sports = sportsOf(race); const tri = sports.length > 1; const ready = s.phase === 'ready'; const v = raceVerdict(a.sports, b.sports); const x = sports[0];
    const lead = race.won || race.lead; const called = (q, sp) => q.players.reduce((n, p) => n + (p.spot === 'in' ? Number(p.calls?.[sp]) || 0 : 0), 0);
    const kmOf = (q, sp) => (ready ? called(q, sp) : Number(q.sports[sp].km)); const unit = tri ? (ready ? '' : t('rc.sportsHeld')) : unitOf(x);
    const big = tri ? (ready ? ['', ''] : [v.us, v.them]) : [num(kmOf(a, x)), num(kmOf(b, x))];
    const row = (sp) => {
      const held = ready ? 'tie' : v.held[sp]; const [m, n] = [kmOf(a, sp), kmOf(b, sp)]; const say = ready ? t(`bl.sport.${sp}`) : t(`rc.held.${held}`);
      return `<li class="is-${held}" aria-label="${esc(`${t(`bl.sport.${sp}`)}: ${amt(m, sp)}, ${amt(n, sp)}. ${say}`)}"><b class="is-us">${num(m)}</b><span>${pic(sportArt(sp))}<i>${esc(say)}</i></span><b class="is-them">${num(n)}</b>${tugBar(m, n, sp)}</li>`;
    };
    const cut = (q, cls) => { const n = q.sports[x]; const c = Number(n.tactic) || 0; return `<span class="is-${cls}">${esc(t('rc.trained', { n: num(n.train) }))}${c ? ` <b>${c > 0 ? '+' : '−'}${num(Math.abs(c))} ${esc(t('rc.tactics'))}</b>` : ''}</span>`; };
    return `<section class="rc-score is-${ready ? 'tie' : lead}${race.won ? ' is-over' : ''}${tri ? ' is-tri' : ''}">
      <p class="rc-kind">${pic(race.sport ? sportArt(race.sport) : 'icons/UI/battle/tab-pvp.webp')}${esc(race.sport ? t('rc.queueName', { sport: t(`rc.sport.${race.sport}`), n: race.size }) : t('rc.oldRace', { n: race.size }))}${s.past ? info() : ''}</p>
      <div class="rc-vs">${side(a, 0, big[0], unit)}${pic('icons/siege/vs-crest.webp', 'rc-x')}${side(b, 1, big[1], unit)}</div>
      ${ready ? `<p class="rc-called">${esc(t('rc.calledTogether'))}</p>` : ''}${tri ? `<ul class="rc-tri">${sports.map(row).join('')}</ul>` : tugBar(kmOf(a, x), kmOf(b, x), x, 'is-big')}
      <p class="rc-line" role="status">${esc(raceLine(s, left()))}</p>
      ${race.hidden ? `<p class="rc-hid">${race.hidden.why === 'fog' ? pic(`${ART}/fog-bomb.webp`, 'rc-hid-pic') : svg('lock')}<span>${esc(t(`rc.hidden.${race.hidden.why}`, { t: clockAt(race.hidden.since, true) }))}</span></p>` : ''}
      ${ready || race.v < 3 || tri ? '' : `<p class="rc-cut">${cut(a, 'us')}${cut(b, 'them')}</p>`}</section>`;
  };

  // ---- spectate: the racers as tokens down two lanes, always on the move; a tap opens the full-screen race ----
  const watch = (s) => {
    const { race } = s; if (!race || s.phase === 'ready') return '';
    const kmOf = (p) => Object.values(p.km || {}).reduce((n, x) => n + (Number(x) || 0), 0);
    const ins = race.teams.map((q) => q.players.filter((p) => p.spot === 'in'));
    const top = Math.max(1, ...ins.flat().map(kmOf));
    // tokens close together take turns above and below the lane's middle, so every initial stays readable
    const rowsOf = (list) => { const by = list.map((p, j) => ({ p, j, x: kmOf(p) / top, y: 0 })).sort((a, c) => a.x - c.x);
      by.forEach((o, k) => { const q = by[k - 1]; if (q && o.x - q.x < 0.14) { if (!q.y) q.y = -1; o.y = -q.y; } }); return by; };
    const lane = (list, i) => `<span class="rc-watch-lane is-${i ? 'them' : 'us'}">${rowsOf(list).map(({ p, j, x, y }) => {
      const me = p.key === s.me?.key; const n = short(nameOf(p, s.me?.key));
      return `<i class="${me ? 'is-me' : ''}" style="--x:${x.toFixed(3)};--y:${y};--d:${(j * 0.17).toFixed(2)}s"><b>${esc(me ? n : n.slice(0, 1))}</b></i>`;
    }).join('')}</span>`;
    // quarter marks between the lanes: how far along, never whose km
    const ticks = `<span class="rc-watch-ticks" aria-hidden="true">${[0, 1, 2, 3, 4].map((q) => `<em style="--q:${q / 4}"></em>`).join('')}</span>`;
    return `<button type="button" class="rc-watch" data-rc-replay>${lane(ins[0], 0)}${ticks}${lane(ins[1], 1)}<span class="rc-watch-go">${svg('play')}<b>${esc(t(race.won ? 'rc.watchEnd' : 'rc.watch'))}</b></span></button>`;
  };

  // ---- your part ----
  const line = (art, text, cls = '') => `<p class="rc-note ${cls}">${pic(art)}<span>${esc(text)}</span></p>`;
  const part = (s) => {
    const m = s.me; const p = meIn(s); const { race } = s;
    if (!m || !p) return s.past ? '' : card(`<p>${esc(t('bl.notIn'))}</p>`, 'is-note');
    if (m.spot !== 'in') return card(`<p>${esc(t(`bl.mySpot.${m.spot}`))}</p>`, 'is-note');
    const calls = m.calls || {}; const km = m.km || {}; const over = !!race.won; const ready = s.phase === 'ready'; const old = race.v < 3;
    const made = p.end ? p.end.made : madeCall(calls, km); const all = Object.keys(calls);
    const cell = (n, k, x, cls = '') => `<div class="${cls}"><dt>${esc(t(`rc.part.${k}`))}</dt><dd>${num(n)}<small>${esc(unitOf(x))}</small></dd></div>`;
    const rows = all.map((x) => {
      const c = Number(calls[x]); const d = Number(km[x]) || 0; const to = Math.max(0, c - d); const room = Math.max(0, (RACE.cap[x] || 0) - d); const did = Number(m.did?.[x]); const known = !ready && m.km;
      const last = ready || over || !known ? '' : to ? cell(to, 'togo', x, 'is-togo') : `<div class="is-made"><dt>${esc(t('rc.part.made'))}</dt><dd>${svg('check')}</dd></div>`;
      const room_ = room ? t('rc.room', { n: amt(room, x), max: amt(RACE.cap[x], x) }) : t('rc.full', { max: amt(RACE.cap[x], x) });
      return `<div class="rc-mine">${race.sport === 'tri' ? `<h4>${pic(sportArt(x))}${esc(t(`bl.sport.${x}`))}</h4>` : ''}<dl>${cell(c, 'called', x)}${known ? cell(d, 'done', x, 'is-done') : ''}${last}</dl>
        ${known ? `<div class="rc-bar${d >= c ? ' is-made' : ''}" aria-hidden="true"><i style="transform:scaleX(${Math.min(1, d / c)})"></i></div>` : ''}
        ${over || ready || old ? '' : `<p class="rc-small">${esc(`${did && did !== d ? `${t(`rc.counts.${x}`, { did: num(did), n: num(d) })} ` : ''}${room_}`)}</p>`}</div>`;
    }).join('');
    const extra = race.sport === 'tri' && !ready ? raceSports('tri').filter((x) => !calls[x] && km[x] > 0).map((x) => `${t(`bl.sport.${x}`)} ${amt(km[x], x)}`) : [];
    const by = p.banana && !made && race.teams[1].players.find((q) => q.key === p.banana.by);
    const aim = m.item && race.teams.flatMap((x) => x.players).find((q) => q.key === m.item.target);
    const plus = Math.round((RACE.made + (p.end?.jump ? RACE.jump : 0) + (p.gel ? RACE.gel : 0)) * 100);
    const notes = [
      p.end?.made && line(`${ART}/made.webp`, t(p.end.jump ? 'rc.end.jump' : 'rc.end.made', { n: plus }), 'is-good'),
      p.end?.slip && line(`${ART}/caught.webp`, t('rc.end.slip', { n: RACE.slip * 100 }), 'is-bad'),
      p.end && !p.end.made && !p.end.slip && line(`${ART}/card-back.webp`, t('rc.end.missed')),
      over && m.coins ? `<p class="rc-note is-coins">${COIN}<b>+${fmtNum(m.coins)}</b></p>` : '',
      !over && by && line(markArt('banana'), t('rc.doubted', { name: short(nameOf(by, m.key)), n: RACE.slip * 100 }), 'is-bad'),
      !over && p.gel && line(markArt('gel'), t('rc.gelled', { n: RACE.gel * 100 }), 'is-good'),
      !over && m.item && line(markArt(m.item.kind), t(`bl.sent.${m.item.kind}`, { name: aim ? short(nameOf(aim, m.key)) : '' })),
      extra.length ? `<p class="rc-small">${esc(t('rc.extra', { list: extra.join(', ') }))}</p>` : '',
    ].filter(Boolean).join('');
    const box = over || s.phase !== 'race' ? '' : m.box ? `<button type="button" class="bl-box" data-rc-box>${pic(`${ART}/box.webp`)}<span>${esc(t('bl.open'))}</span></button>` : !m.item && all.every((x) => !(km[x] > 0)) ? line(`${ART}/box.webp`, t('rc.boxHow'), 'is-shut') : '';
    return card(`${title(t('rc.part.title'), made && !over && !ready ? `<span class="rc-tick">${svg('check')}${esc(t('rc.bonus', { n: RACE.made * 100 }))}</span>` : '')}${rows}${box}${notes}`, 'rc-part');
  };

  // ---- the teams ----
  const nudgeBtn = (p) => `<button type="button" class="rc-nudge" data-rc-nudge="${esc(p.key)}"${p.nudged ? ' disabled' : ''}>${svg(p.nudged ? 'check' : 'bell')}${esc(t(p.nudged ? 'rc.nudged' : 'rc.nudge'))}</button>`;
  const racer = (p, s, mine) => {
    const { race } = s; const me = p.key === s.me?.key; const ready = s.phase === 'ready'; const inn = p.spot === 'in'; const tri = race.sport === 'tri'; const km = p.km || {}; const over = !!race.won;
    const made = p.end ? p.end.made : !!p.calls && madeCall(p.calls, km); const name = nameOf(p, s.me?.key); const icon = (x) => (tri ? pic(sportArt(x), '', t(`bl.sport.${x}`)) : '');
    const marks = ['banana', 'gel'].filter((x) => p[x]).map((x) => `<span class="bl-mark">${pic(markArt(x), '', t(`bl.item.${x}`))}</span>`).join('') + Object.keys(p.fx || {}).map((x) => `<span class="bl-mark is-card">${pic(markArt(x), '', t(`bl.fx.${x}`, { t: x === 'envelope' ? clockAt(p.fx[x]) : '' }))}</span>`).join('');
    const said = p.emote && Date.now() - new Date(p.emoteAt).getTime() < 12 * H ? `<span class="rc-said">${pic(`${ART}/emote-${p.emote}.webp`, '', t(`bl.emote.${p.emote}`))}</span>` : '';
    // before the start, or once their km are forgotten: the call alone; else the bar and "13 of 15 km"
    const bare = ready || (over && !p.km);
    const one = ([x, c]) => {
      const d = Number(km[x]) || 0; if (bare) return `<div class="rc-do is-call">${icon(x)}<p>${esc(t('rc.calls'))} <b>${esc(amt(c, x))}</b></p></div>`;
      return `<div class="rc-do${d >= c ? ' is-made' : ''}">${icon(x)}<span class="rc-bar" aria-hidden="true"><i style="transform:scaleX(${Math.min(1, d / c)})"></i></span><p><b>${num(d)}</b> ${esc(t('rc.ofCall', { n: amt(c, x) }))}</p></div>`;
    };
    const more = tri && !bare ? Object.entries(km).filter(([x, n]) => n > 0 && !p.calls?.[x]).map(([x, n]) => `<div class="rc-do is-plain">${icon(x)}<p><b>${esc(amt(n, x))}</b> ${esc(t('rc.uncalled'))}</p></div>`).join('') : '';
    const body = !inn ? `<p class="rc-small">${esc(t(`bl.spot.${p.spot}`))}</p>` : p.calls ? Object.entries(p.calls).map(one).join('') + more : p.km == null && !over ? `<p class="rc-small">${esc(t('rc.pokerAll'))}</p>` : `<p class="rc-small">${esc(t('rc.poker', { done: Object.entries(km).filter(([, n]) => n > 0).map(([x, n]) => amt(n, x)).join(' + ') || '0 km' }))}</p>`;
    const end = over && p.end && inn ? pic(`${ART}/${p.end.made ? 'made' : p.end.slip ? 'caught' : 'card-back'}.webp`, 'rc-end', t(p.end.slip ? 'bl.res.slip' : p.end.made ? 'bl.res.made' : 'bl.res.missed')) : '';
    const nudge = mine && !me && inn && !made && !over && !s.past && ['race', 'fog'].includes(s.phase) ? nudgeBtn(p) : '';
    const who = !me && /^[0-9a-f]{8}-/.test(p.key) ? `<button type="button" class="rc-who" data-athlete="${esc(p.key)}" data-name="${esc(name)}" aria-label="${esc(t('room.openProfile', { name }))}">${esc(name)}</button>` : `<b class="rc-who">${esc(name)}</b>`;
    return `<li class="${me ? 'is-me' : ''}${inn ? '' : ' is-off'}"><div class="rc-top">${who}${said}${marks}${end || (made && !ready && inn ? `<span class="rc-ok">${svg('check')}</span>` : '')}${nudge}</div>${body}</li>`;
  };
  const teams = (s) => {
    // both clubs side by side, so the two can be read against each other at a glance
    const rows = (q) => [...q.players].sort((a, b) => (a.spot !== 'in') - (b.spot !== 'in') || (b.key === s.me?.key) - (a.key === s.me?.key));
    const say = !s.me || s.past || !meIn(s) || s.phase === 'done' ? '' : `<button type="button" class="b2 is-cream bl-wide rc-say" data-rc-tray="1" aria-expanded="${tray}">${pic(`${ART}/cheer.webp`)}${esc(t('rc.react'))}</button>${tray ? `<div class="rc-tray" role="group" aria-label="${esc(t('bl.emotes'))}">${BLUFF.emotes.map((e) => `<button type="button" data-rc-emote="${e}" aria-label="${esc(t(`bl.emote.${e}`))}">${pic(`${ART}/emote-${e}.webp`)}</button>`).join('')}</div>` : ''}`;
    return card(`<div class="rc-cols">${s.race.teams.map((x, i) => `<section class="is-${i ? 'them' : 'us'}" aria-label="${esc(i ? teamName(x) : t('bl.us'))}">
      <h4>${pic(teamArt(x))}<span>${esc(i ? teamName(x) : t('bl.us'))}</span></h4><ul class="rc-list">${rows(x).map((p) => racer(p, s, !i)).join('')}</ul></section>`).join('')}</div>${say}`, 'rc-teams');
  };

  // ---- what happened ----
  const dayOf = (h) => t(`rc.day.${h <= 24 ? 'fri' : h <= 48 ? 'sat' : 'sun'}`);
  const chart = (s) => {
    const { race } = s; const pts = race.chart || []; const sports = sportsOf(race); if (race.v < 3 || !pts.length) return { html: '', swaps: [] };
    const x0 = sports.includes(chartOf) ? chartOf : sports[0]; const [W, T, L, B] = [330, 132, 6, 18];
    const nowH = race.won ? 68 : Math.min(68, Math.max(pts.at(-1).h, (nowMs() - new Date(s.go).getTime()) / H));
    const list = [{ h: 0, us: { [x0]: 0 }, them: { [x0]: 0 } }, ...pts, ...(race.won ? [] : [{ h: nowH, us: { [x0]: race.teams[0].sports[x0].km }, them: race.hidden ? null : { [x0]: race.teams[1].sports[x0].km } }])];
    const at = (c, k) => Number(c[k]?.[x0]) || 0; const top = Math.max(1, ...list.map((c) => Math.max(at(c, 'us'), at(c, 'them')))); const f = (n) => Math.round(n * 10) / 10;
    const X = (h) => f(L + (h / 68) * (W - L * 2)); const Y = (n) => f(T - B - (n / top) * (T - B - 14));
    const path = (k) => list.filter((c) => c[k]).map((c, i) => `${i ? 'L' : 'M'}${X(c.h)} ${Y(at(c, k))}`).join('');
    const lastOf = (k) => list.filter((c) => c[k]).at(-1); const swaps = leadChanges(pts, x0); const hid = race.hidden ? X(lastOf('them').h) : null;
    const html = `${sports.length > 1 ? `<div class="rc-seg" role="tablist">${sports.map((x) => `<button type="button" role="tab" data-rc-chart="${x}" aria-selected="${x === x0}">${pic(sportArt(x))}${esc(t(`bl.sport.${x}`))}</button>`).join('')}</div>` : ''}
      <svg class="rc-chart" viewBox="0 0 ${W} ${T}" role="img" aria-label="${esc(t('rc.chartAria', { us: amt(at(lastOf('us'), 'us'), x0), them: amt(at(lastOf('them'), 'them'), x0), n: swaps.length }))}">
        ${[0, 24, 48].map((h, i) => `<line x1="${X(h)}" x2="${X(h)}" y1="6" y2="${T - B}" class="rc-grid"/><text x="${X(h) + 4}" y="${T - 4}">${esc(t(`rc.day.${['fri', 'sat', 'sun'][i]}`))}</text>`).join('')}
        ${hid == null ? '' : `<rect x="${hid}" y="6" width="${f(Math.max(0, X(nowH) - hid))}" height="${T - B - 6}" class="rc-dark"/>`}
        <path d="${path('them')}" class="is-them"/><path d="${path('us')}" class="is-us"/>
        ${swaps.map((c) => `<circle cx="${X(c.h)}" cy="${Y(c.at)}" r="6.5" class="rc-swap is-${c.to}"/>`).join('')}
        ${['them', 'us'].map((k) => `<circle cx="${X(lastOf(k).h)}" cy="${Y(at(lastOf(k), k))}" r="4.5" class="rc-dot is-${k}"/>`).join('')}</svg>
      <p class="rc-key"><span class="is-us">${esc(t('bl.us'))}</span><span class="is-them">${esc(teamName(race.teams[1]))}</span>${swaps.length ? `<span class="is-swap">${esc(t('rc.swaps', { n: swaps.length }))}</span>` : ''}</p>`;
    return { html, swaps };
  };
  const story = (s, c) => {
    const { race } = s; const out = []; const you = (p) => (p.key === s.me?.key ? 'You' : '');
    for (const { p, i } of race.teams.flatMap((x, n) => x.players.filter((q) => q.spot === 'in').map((q) => ({ p: q, i: n })))) {
      const made = p.end ? p.end.made : !!p.calls && madeCall(p.calls, p.km); const name = short(nameOf(p, s.me?.key)); const put = (w, art, k, n) => out.push([w, i, art, t(`rc.story.${k}`, { name, n: Math.round(n * 100) })]);
      if (p.end?.slip) put(3, `${ART}/caught.webp`, `slip${you(p)}`, RACE.slip);
      else if (p.banana && made) put(2.5, `${ART}/made.webp`, `jump${you(p)}`, RACE.made + RACE.jump);
      else if (made) put(1, `${ART}/made.webp`, `made${you(p)}`, RACE.made);
      else if (p.banana && !race.won) put(2, markArt('banana'), `banana${you(p)}`, RACE.slip);
    }
    for (const w of (c.swaps || []).slice(-1)) out.push([2.8, w.to === 'us' ? 0 : 1, `${ART}/call.webp`, t(`rc.story.swap.${w.to}`, { day: dayOf(w.h) })]);
    return out.sort((a, b) => b[0] - a[0]).slice(0, 5).map(([, i, art, text]) => `<li class="is-${i ? 'them' : 'us'}">${pic(art)}<span>${esc(text)}</span></li>`).join('');
  };
  const happened = (s) => {
    const c = chart(s); const st = story(s, c);
    if (!c.html && !st && !s.race.won) return card(`${title(t('rc.happened'))}<p>${esc(t('rc.nothing'))}</p>`, 'is-note');
    return card(`${title(t('rc.happened'))}${c.html}${st ? `<ul class="rc-story">${st}</ul>` : ''}`, 'rc-hap');
  };

  // ---- Thursday ----
  const queue = (s) => {
    const c = s.club; const rk = clubRankOf(c.league); const best = c.record?.best; const q = draft; const can = c.owner || src.practice;
    const rec = RACE.queues.filter((x) => c.record?.[x]).map((x) => `<li${x === best ? ' class="is-best"' : ''}>${pic(sportArt(x), '', t(`rc.sport.${x}`))}<b>${esc(t('rc.wl', { w: c.record[x].w, l: c.record[x].l }))}</b>${x === best ? `<i>${esc(t('rc.best'))}</i>` : ''}</li>`).join('');
    if (!q) {
      return card(`<div class="rc-q">${pic(sportArt(c.sport))}<div><small>${esc(t('rc.weekend'))}</small><h3>${esc(t('rc.queueName', { sport: t(`rc.sport.${c.sport}`), n: c.size }))}</h3><span>${esc(t(`rc.rule.${c.sport === 'tri' ? 'tri' : 'one'}`))}${c.foe === 'boss' ? ` ${esc(t('rc.foeBoss'))}` : ''}</span></div></div>
        <div class="rc-clubrow"><img src="${rankArt(rk)}" width="44" height="44" alt=""><b>${esc(rankLabel(rk))}</b>${rec ? `<ul class="rc-rec" aria-label="${esc(t('rc.record'))}">${rec}</ul>` : ''}</div>${can ? `<button type="button" class="rc-edit" data-rc-qedit aria-label="${esc(t('rc.change'))}">${svg('edit')}</button>` : ''}`, 'rc-queue');
    }
    const opt = (k, v, inner) => `<button type="button" data-rc-q="${k}:${v}" aria-pressed="${q[k] === v}">${inner}</button>`;
    return card(`${title(t('rc.queue'))}<div class="bl-legs is-4">${RACE.queues.map((x) => opt('sport', x, `${pic(sportArt(x))}<b>${esc(t(`rc.sport.${x}`))}</b>`)).join('')}</div>
      ${src.practice ? '' : `<div class="bl-legs is-text">${RACE.sizes.map((n) => opt('size', n, `<b>${n}v${n}</b>`)).join('')}</div>`}
      ${q.sport !== c.sport && !src.practice ? `<p class="rc-small">${esc(t('rc.queueWarn'))}</p>` : ''}
      <div class="bl-two"><button type="button" class="b2 is-cream" data-rc-qoff>${esc(t('rc.keep'))}</button><button type="button" class="b2 is-confirm" data-rc-qsave>${esc(t('rc.save'))}</button></div>`, 'rc-queue');
  };
  const floor = (x) => Number(src.state.me.floors?.[x]) || RACE.min[x];
  const first = (x) => Math.min(RACE.cap[x], Math.max(floor(x), { run: 10, bike: 30, swim: 2 }[x]));
  const big = (n) => (n ? `${num(n)}<small>${esc(t('bl.unit.km'))}</small>` : '–');
  const caller = (s) => {
    const sports = raceSports(s.club.sport); const tri = sports.length > 1; const m = s.me;
    if (m.calls && !editing) {
      return card(`${title(t('rc.yourCall'))}<div class="rc-callout">${Object.entries(m.calls).map(([x, n]) => `<span>${pic(sportArt(x))}<b class="bl-big">${big(Number(n))}</b></span>`).join('')}</div>
        <p>${esc(t('rc.secret', { t: left() }))}</p>${src.practice ? `<button type="button" class="b2 is-confirm bl-wide" data-rc-next="1">${esc(t('rc.next.lock'))}</button>` : `<button type="button" class="b2 is-cream bl-wide" data-rc-edit>${esc(t('bl.change'))}</button>`}`, 'rc-call');
    }
    picks ||= Object.fromEntries(sports.map((x) => [x, m.calls ? Number(m.calls[x]) || 0 : tri && x !== 'run' ? 0 : first(x)]));
    const row = (x) => {
      const n = picks[x]; const w = weekendsIn(x); const step = (d, k) => `<button type="button" data-rc-step="${d}" data-x="${x}" aria-label="${esc(t(`bl.${k}`))}">${svg(d > 0 ? 'plus' : 'minus')}</button>`;
      return `<div class="rc-pick${n ? '' : ' is-none'}" data-rc-pick="${x}">${tri ? `<h4>${pic(sportArt(x))}${esc(t(`bl.sport.${x}`))}</h4>` : ''}<div class="bl-dial">${step(-1, 'less')}<output class="bl-big">${big(n)}</output>${step(1, 'more')}</div>
        ${tri ? '' : `<input type="range" class="bl-range" data-rc-range="${x}" min="${floor(x)}" max="${RACE.cap[x]}" step="${RACE.step[x]}" value="${n}" aria-label="${esc(t('rc.yourCall'))}">`}${w ? `<p class="bl-hint">${esc(t(`bl.hint.${x}`, { lo: num(w[0]), hi: num(w[1]) }))}</p>` : ''}</div>`;
    };
    return card(`${title(t(tri ? 'rc.callTri' : `rc.callOne.${sports[0]}`))}<p class="rc-small">${esc(t('rc.lock', { t: left() }))}${tri ? ` ${esc(t('rc.callTriHow'))}` : ''}</p>${sports.map(row).join('')}
      <p class="rc-deal">${esc(t('rc.deal', { n: RACE.made * 100 }))}</p><button type="button" class="b2 is-confirm bl-wide" data-rc-call${sports.some((x) => picks[x]) ? '' : ' disabled'}>${esc(t('bl.go'))}</button>`, 'rc-call');
  };
  const roster = (s) => {
    const inn = s.in || []; const out = s.out || []; const n = inn.length; const need = s.club.size;
    return card(`${title(t('rc.whosIn'), `<b class="rc-count">${n}/${need}</b>`)}<p class="rc-small">${esc(n < 3 ? t('rc.few') : n < need ? t('rc.lessThan', { n: Math.max(...RACE.sizes.filter((z) => z <= n)) }) : t('rc.fullTeam'))}</p>
      <ul class="rc-list is-us">${inn.map((p) => `<li${p.key === s.me.key ? ' class="is-me"' : ''}><div class="rc-top"><b class="rc-who">${esc(nameOf(p, s.me.key))}</b><em>${esc(t('rc.hasCalled'))}</em><span class="rc-ok">${svg('check')}</span></div></li>`).join('')}${out.slice(0, 12).map((p) => `<li><div class="rc-top"><b class="rc-who">${esc(nameOf(p, s.me.key))}</b><em>${esc(t('rc.notYet'))}</em>${nudgeBtn(p)}</div></li>`).join('')}</ul>`, 'rc-teams');
  };

  // ---- the past, the boss board, the practice ----
  const pastCard = () => {
    if (!past?.length) return '';
    const row = (r) => {
      const v = raceVerdict(r.us, r.them); const k = Object.keys(r.us || {}); const n = k.length > 1 ? `${v.us} – ${v.them}` : `${num(r.us?.[k[0]]?.km)} – ${num(r.them?.[k[0]]?.km)} ${unitOf(k[0])}`;
      return `<li><button type="button" data-rc-past="${r.id}" class="is-${r.won}">${pic(r.sport ? sportArt(r.sport) : 'icons/UI/battle/tab-pvp.webp')}<span><b>${esc(r.bots ? t('bl.bosses') : r.foe?.name || t('bl.club'))}</b><small>${esc(fmtDate(r.week, { day: 'numeric', month: 'short' }))} · ${r.size}v${r.size}</small></span><em>${esc(n)}</em><i>${esc(t(`rc.res.${r.won}`))}</i></button></li>`;
    };
    return card(`${title(t('rc.past'))}<ul class="rc-past">${past.map(row).join('')}</ul>`, 'rc-pastcard');
  };
  const bossCard = () => {
    if (!board || bd) return '';   // the boss days' month board replaces it
    const rows = (board.top || []).map((x) => `<li class="${x.mine ? 'is-me' : ''}"><b class="bl-n">${x.place}</b>${pic(crestArt(x.crest))}<span>${esc(x.name)}</span><small>${x.size}v${x.size}</small><strong>+${num(x.margin)}%</strong></li>`).join('');
    const mine = board.mine && !board.top?.some((x) => x.mine) ? `<p>${esc(t('bl.board.mine', { n: board.mine.place, of: board.clubs }))}</p>` : '';
    return `<div class="bl-card bl-board"><h3>${pic('icons/UI/battle/tab-pve.webp')}${esc(t('bl.board.title'))}</h3><p>${esc(t('rc.boardHow'))}</p>${rows ? `<ol>${rows}</ol>${mine}` : `<p>${esc(t('bl.board.none'))}</p>`}</div>`;
  };
  // challenges between clubs for the coming race (0093): the ones sent to you wait on a leader's yes or no
  let chal = [];
  const chalCard = (s) => {
    const list = chal.filter((x) => x.status === 'accepted' || !x.mine); if (!list.length) return '';
    const row = (x) => {
      const win = clubElo(s.club.league || 0, Number(x.club.points) || 0, 1); const loss = Math.abs(clubElo(s.club.league || 0, Number(x.club.points) || 0, 0));
      const btns = x.status === 'accepted' ? `<b class="bl-chal-on">${esc(t('clubBase.ch.on'))}</b>`
        : s.club.owner || src.demo ? `<button type="button" class="b2 is-confirm" data-rc-chal="${x.id}" data-yes="1">${esc(t('clubBase.ch.yes'))}</button><button type="button" class="b2 is-cream" data-rc-chal="${x.id}" data-yes="0">${esc(t('clubBase.ch.no'))}</button>`
        : `<small>${esc(t('clubBase.ch.leaders'))}</small>`;
      return `<li>${pic(crestArt(x.club.crest))}<span><b>${esc(x.club.name)}</b><small><i class="is-win">${esc(t('clubBase.ch.win', { n: win }))}</i><i class="is-loss">${esc(t('clubBase.ch.loss', { n: loss }))}</i></small></span><div>${btns}</div></li>`;
    };
    return `<div class="bl-card bl-chal"><h3>${svg('bolt')}${esc(t('clubBase.ch.inbox'))}</h3><ul>${list.map(row).join('')}</ul></div>`;
  };
  const practiceBtn = () => (src.practice || src.past ? '' : `<button type="button" class="b2 is-cream bl-wide" data-rc-practice>${esc(t('bl.practice'))}</button>`);
  /** The practice race's way on: the start, Sunday, the result. */
  const onward = (s) => {
    if (!src.practice) return '';
    const b = (k, v, cls = '') => `<button type="button" class="b2 ${cls}" data-rc-next="${v}">${esc(t(`rc.next.${k}`))}</button>`;
    if (s.phase === 'fog') return `<div class="rc-ask" data-rc-ask><h3>${esc(t('bl.didYou'))}</h3><div class="bl-two">${b('yes', 1, 'is-confirm')}${b('no', 0.8, 'is-danger')}</div></div>`;
    return s.phase === 'done' ? `<button type="button" class="b2 bl-wide" data-rc-again>${esc(t('bl.again'))}</button>` : b(s.phase === 'ready' ? 'go' : 'sunday', 1, 'is-confirm bl-wide');
  };

  const page = () => {
    const m = pageMain(); const s = src.state;
    if (!bd || !s?.club || src.past || src.practice && !src.demo) return m;
    const now = Date.now(); const top = bossDaysTop(bd, now); const bottom = bossDaysBottom(bd, now);
    const k = m.indexOf('<!--wk-->');
    return (k < 0 ? top + m : m.slice(0, k) + top + m.slice(k)) + bottom;
  };
  const pageMain = () => {
    const s = src.state; const only = (k) => card(`<p>${esc(t(k))}</p>`, 'is-note');
    if (failed && !s) return card(`<p>${esc(t('rc.offline'))}</p><button type="button" class="b2 bl-wide" data-rc-retry>${esc(t('bl.retry'))}</button>`, 'is-note') + practiceBtn();
    if (!s) return !currentUser() && !src.practice ? only('bl.signIn') + practiceBtn() : '<div class="bl-card is-wait"></div>';
    if (!s.club) return only('bl.noClub') + practiceBtn();
    if (s.phase === 'call') return `${week(s)}${chalCard(s)}${queue(s)}${caller(s)}${roster(s)}${pastCard()}${bossCard()}${practiceBtn()}`;
    if (!s.race) return `${week(s)}${only(s.phase === 'done' ? 'bl.next' : 'rc.sitOut')}${pastCard()}${bossCard()}${practiceBtn()}`;
    const go = onward(s);
    return `${s.past ? '' : week(s)}${score(s)}${watch(s)}${s.phase === 'fog' ? go : ''}${part(s)}${s.phase === 'fog' ? '' : go}${teams(s)}${s.phase === 'ready' ? '' : happened(s)}${pastCard()}${s.race.teams[1].bots ? bossCard() : ''}${practiceBtn()}`;
  };
  const draw = () => {
    if (gone) return;
    const a = document.activeElement; const key = root.contains(a) && [...a.attributes].find((x) => x.name.startsWith('data-rc-'));
    root.innerHTML = page();
    if (key) root.querySelector(`[${key.name}="${key.value}"]`)?.focus({ preventScroll: true });
    // the bars move from where they stood when last seen here
    for (const el of root.querySelectorAll('[data-rc-tug]')) {
      const k = Number(el.dataset.k); const id = `${src.state?.race?.id}:${el.dataset.rcTug}`; const was = tugs.get(id) ?? 0.5; tugs.set(id, k);
      if (was === k || still()) continue;
      const o = { duration: DUR.sheetIn, easing: EASE_OUT };
      el.querySelector(":scope > i").animate([{ clipPath: `inset(0 ${(1 - was) * 100}% 0 0)` }, { clipPath: `inset(0 ${(1 - k) * 100}% 0 0)` }], o); el.querySelector(":scope > u").animate([{ transform: `translateX(calc(${was} * 100cqw))` }, { transform: `translateX(calc(${k} * 100cqw))` }], o);
    }
    news();
  };

  // ---- the intro, and a changed call (Recall), each once on this phone ----
  const RECALLS = 'moske-bluff-recalls'; let introed = '';
  const news = () => {
    const s = src.state; if (!s?.race || s.past) return;
    if (introed !== s.phase && (src.practice ? s.phase === 'ready' : ['ready', 'race'].includes(s.phase))) {
      const { phase } = s; introed = phase;
      import('./race-intro.js').then((m) => {
        const kind = src.practice ? 'ready' : m.introDue(s); if (!kind || gone) return;
        if (root.getClientRects().length && !document.querySelector('.gd-layer')) m.playIntro(s, kind, { again: src.practice }); else introed = '';
      });
    }
    if (src.practice) return;
    let seen = []; try { seen = JSON.parse(localStorage.getItem(RECALLS) || '[]'); } catch { /* private mode */ }
    const fresh = s.race.teams.flatMap((x) => x.players).filter((p) => p.fx?.recall && p.key !== s.me?.key && !seen.includes(`${s.race.id}:${p.key}`)); if (!fresh.length) return;
    for (const p of fresh) toast(`<b>${esc(t('rc.recalled', { name: short(nameOf(p, s.me?.key)), n: p.calls ? Object.entries(p.calls).map(([x, n]) => amt(n, x)).join(' + ') : '?' }))}</b>`, { icon: pic(cardArt('recall')) });
    try { localStorage.setItem(RECALLS, JSON.stringify([...seen, ...fresh.map((p) => `${s.race.id}:${p.key}`)].slice(-40))); } catch { /* private mode */ }
  };
  const act = async (fn) => {
    busy = true; let ok = true;
    try { await fn(); } catch (e) { ok = false; haptic('refuse'); const k = `bl.err.${e.message}`; const x = t(k); toast(esc(x === k ? t('bl.err.generic') : x), { icon: svg('warn') }); if (e.message !== 'generic') await src.load().catch(() => {}); }
    busy = false; draw(); return ok;
  };
  const setPick = (x, n) => {
    const min = floor(x); const tri = raceSports(src.state.club.sport).length > 1;
    picks[x] = n < min ? (tri && n < picks[x] ? 0 : min) : Math.min(RACE.cap[x], n);
    const row = root.querySelector(`[data-rc-pick="${x}"]`); row.querySelector('output').innerHTML = big(picks[x]); row.classList.toggle('is-none', !picks[x]);
    const r = row.querySelector('input'); if (r) r.value = picks[x];
    $('call').disabled = !Object.values(picks).some(Boolean);
  };
  root.oninput = (e) => { const x = e.target.dataset.rcRange; if (x) setPick(x, +e.target.value); };
  const on = {
    chal: (d) => act(async () => { await answerChallenge(+d.rcChal, d.yes === '1'); haptic('success'); chal = await clubChallenges(); await src.load(); }),
    info: (d, b) => import('./race-howto.js').then((m) => { if (!gone) m.openRaceHowTo({ from: b, onTutorial: () => src.tutorial() }); }), retry: () => load(), practice: () => src.openPractice(),
    step: (d) => { haptic('tick'); setPick(d.x, +d.rcStep > 0 && !picks[d.x] ? floor(d.x) : picks[d.x] + +d.rcStep * RACE.step[d.x]); },
    call: async () => { const k = { ...picks }; editing = false; if (await act(() => src.call(k))) { picks = null; haptic('win'); } else { editing = true; draw(); } },
    edit: () => { haptic('tick'); editing = true; picks = null; draw(); },
    qedit: () => { haptic('tick'); const c = src.state.club; draft = { sport: c.sport, size: c.size, foe: c.foe }; draw(); }, qoff: () => { haptic('tick'); draft = null; draw(); },
    q: (d) => { haptic('select'); const [k, v] = d.rcQ.split(':'); draft[k] = k === 'size' ? +v : v; draw(); },
    qsave: async () => { const q = draft; if (await act(() => src.queue(q.sport, q.size, 'club'))) { draft = null; picks = null; editing = false; haptic('win'); draw(); } },
    box: (d, b) => { haptic('select'); import('./race-box.js').then((m) => { if (!gone) m.openRaceBox(src.state, b, (...x) => act(() => src.throw(...x))); }); },
    team: (d) => { haptic('select'); tab = +d.rcTeam; draw(); }, chart: (d) => { haptic('select'); chartOf = d.rcChart; draw(); },
    tray: () => { haptic('tick'); tray = !tray; draw(); }, emote: (d) => { haptic('select'); tray = false; act(() => src.emote(d.rcEmote)); },
    nudge: async (d) => { if (await act(() => src.nudge(d.rcNudge))) haptic('win'); },
    prize: (d, b) => { haptic('select'); const [k, id] = d.rcPrize.split(':'); import('./boss-days-view.js').then((m) => m.openPrize(b, k, id)); },
    bclaim: async (d) => {
      const [kind, key] = d.rcBclaim.split(':'); haptic('select');
      if (await act(async () => { await src.bossClaim(kind, key); bd = await src.bossDays(); })) {
        haptic('win'); import('./chests-state.js').then((m) => m.refreshChests()).then(() => import('./chest-view.js')).then((m) => m.openChestQueue()).catch(() => {});
      }
    },
    replay: () => { haptic('select'); import('./race-replay.js').then((m) => { if (!gone) m.openReplay(src.state); }); },
    past: async (d) => { haptic('select'); try { openPast(await src.open(+d.rcPast), src.tutorial); } catch { toast(esc(t('bl.err.generic')), { icon: svg('warn') }); } },
    next: (d) => { haptic('select'); src.next(+d.rcNext || 1); tab = 0; host.closest('.fh-screen, .view')?.scrollTo({ top: 0 }); draw(); }, again: () => { haptic('tick'); api.again?.(); },
  };
  root.onclick = (e) => {
    const b = e.target.closest('button'); if (!b || busy || b.disabled) return;
    const k = Object.keys(b.dataset).find((x) => /^rc[A-Z]/.test(x)); if (k) on[k[2].toLowerCase() + k.slice(3)]?.(b.dataset, b);
  };

  let extras = false;
  // nothing is redrawn under a finger that's choosing
  const choosing = () => !!draft || (src.state?.phase === 'call' && !!root.querySelector('[data-rc-pick]'));
  const load = async () => {
    if (!src.practice && !src.past && !currentUser()) { draw(); return; }
    try { await src.load(); failed = false; } catch { failed = true; }
    const fresh = !bd; if (src.bossDays && !src.past) bd = await src.bossDays().catch(() => bd);
    if ((!src.practice || src.demo) && !src.past && src.state?.club && src.state.phase === 'call') chal = await clubChallenges().catch(() => chal);   /* before the call-maker is drawn */
    if (!gone && !busy && (!choosing() || (fresh && bd && !draft))) draw();
    if (extras || src.practice || src.past || !src.state?.club) return;
    extras = true; [past, board] = await Promise.all([src.history().catch(() => null), src.board().catch(() => null)]);
    if (!gone && !busy && !draft && !root.querySelector('[data-rc-range]:active')) draw();
  };
  draw(); load();
  if (!src.practice && !src.past) poll = setInterval(() => { if (!document.hidden && root.getClientRects().length) load(); }, 60e3);
  const back = () => { if (!document.hidden && !src.practice && !src.past) load(); };
  document.addEventListener('visibilitychange', back);
  const api = { stop() { if (gone) return; gone = true; clearInterval(poll); document.removeEventListener('visibilitychange', back); }, again: null };
  return api;
}

/** An old race, as it ended. */
export function openPast(state, tutorial) {
  let r = null;
  const root = openLayer('race-past', { className: 'gear-layer bl-layer', reuse: false, onClose: () => r?.stop() });
  root.innerHTML = `<div class="fh-screen bl-screen rc-screen">${sheetHead({ lead: 'back', title: esc(fmtDate(state.race.week, { day: 'numeric', month: 'long' })) })}<div data-bl-host></div></div>`;
  r = mountRace(root.querySelector('[data-bl-host]'), { past: true, state, at: Date.now(), load: async () => {}, tutorial });
  return root;
}
