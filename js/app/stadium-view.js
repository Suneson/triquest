// stadium-view.js: the stadium's PVE race (the stadium on the island; rules in js/core/stadium.js,
// who ran what in js/app/stadium-state.js, docs/STADIUM.md).
//
// The stadium at a slant, zoomed in on its two-lane track (stadium3d.js). A lap is a km. The boss
// runs his km over the 72 hours (he stops at halfway for a random moment, then bursts back to his
// even pace by 3/4); the club's robot runs the club's km: it stands still until someone's workout
// lands, then sprints the laps it earned. Before the race, 10 hours of warm-up on the start line.
//
// Over the track:
//   - the lap board at the top (icons/UI/race/hud-lap-board): the clock, and a row each for the boss
//     and the club (laps, km, a bar with the halfway flag), and under it the gap;
//   - a ribbon on the track between them while they're less than a lap apart, the km gate flashing
//     at the line each time one of them starts a lap;
//   - at the foot: Replay, Talk to the boss, and Cheer (once a member per race: a small push);
//   - a tap on a runner: its card (km, laps, pace, top runner, cheers).
// When you come back, the highlights of what happened since you were last here: the board counts up
// to now, a feed lists who ran what, and the robot sprints its last stretch (never more than most of a
// lap: the runners don't whizz round the track). The first time after halfway, the halfway moment
// comes first. Highlights (the button) does it for the whole race so far. When a race ends (or the club
// gets there first): the finish, with the result, the top three and your part.

import { esc } from './ui.js';
import { svg } from '../core/icons.js';
import { t } from '../core/i18n.js';
import { openLayer } from './nav.js';
import { haptic } from './haptics.js';
import {
  raceAt, bossKm, bossShare, clock, INTRO_POSES, WARM_MS, RACE_MS, ROBOT, halfwayOf, halfwayPhase, lapOf,
  clubKmAt, contributors, raceResult, replayEvents, cheerKm, STALL,
} from '../core/stadium.js';
import { raceBoard, cheer } from './stadium-state.js';

const SEEN_KEY = 'moske-stadium-intro';
const VISIT_KEY = 'moske-stadium-visit';   // { n, at }: the race and the time you last watched it
const HALF_KEY = 'moske-stadium-half';     // the last race whose halfway moment you saw
const DONE_KEY = 'moske-stadium-done';     // the last race whose finish you saw
const SQUAD = 12;   // until clubs queue: the full squad's race
const ART = (n) => new URL(`../../icons/UI/race/${n}.webp`, import.meta.url).href;
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };
const seen = () => Number(get(SEEN_KEY));
const visit = () => { try { return JSON.parse(get(VISIT_KEY) || 'null'); } catch { return null; } };
/** How long the highlights count up: a few seconds, longer with more to show. */
const countSecs = (events) => Math.min(6, 2.2 + events * 0.35);
const HALF_SECS = 3.2;     // s the halfway moment shows first, when you haven't seen it
const FEED_MAX = 12;       // events in the highlights at most (the biggest, and the halfway moment)
const FEED_SHOWN = 3;      // lines in the feed at once
const MAX_RUN = 0.9;       // km the robot sprints on screen at most: the rest it is simply there
const REFRESH_MS = 60e3;

export function openStadium({ now = () => Date.now(), onReady = null } = {}) {
  let stage = null, talk = null, closed = false, tick = 0, raf = 0, refresh = 0, ready = onReady;
  const total = bossKm(SQUAD);
  let race = raceAt(now());
  let board = { entries: [], members: [], cheered: false, source: 'local', me: 'me' };
  let mounted = null;   // the boss on the stage now
  const root = openLayer('stadium', {
    className: 'st-layer',
    onClose: () => {
      closed = true; clearInterval(tick); clearInterval(refresh); cancelAnimationFrame(raf);
      if (!race.warming) set(VISIT_KEY, JSON.stringify({ n: race.n, at: now() }));
      stage?.dispose(); talk?.dispose(); fireReady();
    },
  });
  function fireReady() { const f = ready; ready = null; f?.(); }
  setTimeout(fireReady, 4000);   // the transition never waits longer than this

  const flagImg = `<img class="st-halfflag" src="${ART('halfway-flag')}" alt="" aria-hidden="true">`;
  const row = (kind) => `<div class="st-brow is-${kind}" data-st-row="${kind}">
      <b class="st-bname" data-st-name></b>
      <span class="st-blap"><small>${esc(t('stadium.lap'))}</small><b class="data-num" data-st-lap>0</b></span>
      <span class="st-bkm data-num"><b data-st-km>0.0</b><small>/${total} km</small></span>
      <span class="st-prog"><i data-st-fill></i>${flagImg}</span>
    </div>`;
  root.innerHTML = `<div class="fh-screen st-screen" role="dialog" aria-modal="true" aria-labelledby="st-title">
    <div class="st-stage" data-st-stage>
      <p class="wr-stage-msg" data-st-msg>${esc(t('wardrobe.loading'))}</p>
      <img class="st-arch" data-st-arch src="${ART('finish-arch')}" alt="" hidden>
      <img class="st-gate" data-st-gate src="${ART('km-gate')}" alt="" hidden>
      <img class="st-trail" data-st-trail="boss" src="${ART('boost-trail')}" alt="" hidden>
      <img class="st-trail" data-st-trail="robot" src="${ART('boost-trail')}" alt="" hidden>
      <div class="st-tag" data-st-tag hidden><b data-st-tagname></b><span class="data-num" data-st-tagkm></span></div>
      <div class="st-tag is-robot" data-st-rtag hidden><b>${esc(t('stadium.robot'))}</b><span class="data-num" data-st-rtagkm></span></div>
      <div class="st-say" data-st-say hidden><p></p></div>
      <div class="st-pops" data-st-pops aria-live="polite"></div>
    </div>
    <header class="st-top" data-st-top>
      <h2 class="st-title" id="st-title"></h2>
      <div class="st-board" data-st-board>
        <div class="st-bhead"><small data-st-label></small><b class="data-num" data-st-time></b></div>
        ${row('boss')}${row('club')}
      </div>
      <p class="st-gap" data-st-gap hidden></p>
      <div class="st-replaying" data-st-replaying hidden><span data-st-rtime></span><button type="button" data-st-skip>${esc(t('stadium.skip'))}</button></div>
      <ol class="st-feed" data-st-feed aria-live="polite" hidden></ol>
    </header>
    <button type="button" class="st-round is-replay" data-st-replay aria-label="${esc(t('stadium.highlights'))}"><img src="${ART('replay-button')}" alt=""><small>${esc(t('stadium.highlights'))}</small></button>
    <button type="button" class="st-talk" data-st-talk><span data-st-talklabel></span></button>
    <button type="button" class="st-round is-cheer" data-st-cheer><img src="${ART('cheer-button')}" alt=""><small data-st-cheerlabel>${esc(t('stadium.cheer'))}</small></button>
    <div class="sh-footbar" aria-hidden="true"></div>
    <button type="button" class="sh-close" data-layer-close><span>${esc(t('sheet.close'))}</span></button>
  </div>`;
  const $ = (s) => root.querySelector(s);
  const screen = $('.st-screen');
  const el = {
    title: $('#st-title'), label: $('[data-st-label]'), time: $('[data-st-time]'), gap: $('[data-st-gap]'),
    tag: $('[data-st-tag]'), tagName: $('[data-st-tagname]'), tagKm: $('[data-st-tagkm]'), rtag: $('[data-st-rtag]'), rtagKm: $('[data-st-rtagkm]'),
    say: $('[data-st-say]'), pops: $('[data-st-pops]'), gate: $('[data-st-gate]'), arch: $('[data-st-arch]'),
    trail: { boss: $('[data-st-trail="boss"]'), robot: $('[data-st-trail="robot"]') },
    replaying: $('[data-st-replaying]'), rtime: $('[data-st-rtime]'), feed: $('[data-st-feed]'), cheer: $('[data-st-cheer]'), cheerLabel: $('[data-st-cheerlabel]'),
    talkLabel: $('[data-st-talklabel]'), band: $('[data-st-top]'), board: $('[data-st-board]'),
    rows: { boss: $('[data-st-row="boss"]'), club: $('[data-st-row="club"]') },
  };
  const rowEls = (r) => ({ name: r.querySelector('[data-st-name]'), lap: r.querySelector('[data-st-lap]'), km: r.querySelector('[data-st-km]'), fill: r.querySelector('[data-st-fill]') });
  const rows = { boss: rowEls(el.rows.boss), club: rowEls(el.rows.club) };
  const short = (b) => b.name.split(' ').pop();
  const clubName = () => board.club?.name || t('stadium.club');
  const setText = (n, s) => { if (n.textContent !== s) n.textContent = s; };

  // ---- live, or the highlights -----------------------------------------------------------------
  // The board shows the race at `boardAt` (now, or counting up to now in the highlights). On the
  // track the boss is where he is now; the robot runs up to the club's km, never more than MAX_RUN of it
  // on screen, so a big workout is a sprint to the line, not laps whizzing by.
  const sim = { hl: null, entries: [], shownClub: null, laps: { boss: -1, club: -1 }, last: 0 };
  // the board's time: counting from `from` to `to`, stopping on the halfway moment on the way when it shows
  const hlState = () => {
    const H = sim.hl;
    const secs = (performance.now() - H.t0) / 1000;
    const span = Math.max(1, H.to - H.from);
    if (!H.half) {
      const k = Math.min(1, secs / H.dur);
      return { at: H.from + span * k, halfOn: false, done: k >= 1 };
    }
    const a = H.dur * Math.min(1, Math.max(0, (H.halfAt - H.from) / span));   // s up to halfway
    if (secs < a) return { at: H.from + (H.halfAt - H.from) * (secs / a), halfOn: false, done: false };
    if (secs < a + HALF_SECS) return { at: H.halfAt, halfOn: true, done: false };
    const k = Math.min(1, (secs - a - HALF_SECS) / Math.max(0.01, H.dur - a));
    return { at: H.halfAt + (H.to - H.halfAt) * k, halfOn: false, done: k >= 1 };
  };

  const frame = (ms) => {
    if (closed) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, sim.last ? (ms - sim.last) / 1000 : 0); sim.last = ms;
    draw(dt);
  };

  const draw = (dt) => {
    const R = race;
    const entries = sim.entries;
    const H = sim.hl;
    const hs = H ? hlState() : null;
    const at = now();
    const warming = race.warming && !H;
    // the board's time, and the track's
    const boardAt = H ? hs.at : at;
    const trackAt = H && hs.halfOn ? H.halfAt : at;
    const pT = Math.min(1, Math.max(0, (trackAt - R.start) / RACE_MS));
    const pB = Math.min(1, Math.max(0, (boardAt - R.start) / RACE_MS));
    const phase = warming ? 'warm' : halfwayPhase(pT);
    const bkm = warming ? 0 : bossShare(pT) * total;
    const boardBoss = warming ? 0 : bossShare(pB) * total;
    const boardClub = warming ? 0 : clubKmAt(entries, boardAt, total);
    const target = warming ? 0 : clubKmAt(entries, trackAt, total);
    if (sim.shownClub == null || target < sim.shownClub - 1e-9) sim.shownClub = target;
    if (target - sim.shownClub > MAX_RUN) sim.shownClub = target - MAX_RUN;
    // a sprint: brisk, easing in to where it stops
    if (target > sim.shownClub) sim.shownClub = Math.min(target, sim.shownClub + dt * Math.min(0.55, Math.max(0.18, (target - sim.shownClub) * 1.1)));
    const ckm = sim.shownClub;
    const sprinting = target - ckm > 0.004;
    const clubDone = ckm >= total - 1e-9;
    if (H) {
      // the feed fills in as the board's time passes each event
      while (H.events[H.i] && (H.events[H.i].at <= boardAt || hs.done)) feedLine(H.events[H.i++]);
      if (hs.done && !H.ending) { H.ending = true; H.endTimer = setTimeout(endHighlights, 2200); }
    }

    // the runners
    if (stage) {
      stage.setWarm(warming);
      stage.setKm(bkm, ckm, !warming);
      if (!warming) {
        if (pT >= 1) stage.act('boss', clubDone ? ['sad', 'idle'] : ['victory', 'laugh']);
        else if (phase === 'stopped') stage.act('boss', [...halfwayOf(R.n).clips, halfwayOf(R.n).fallback]);
        else stage.act('boss', ['run'], phase === 'burst' ? 1.45 : 1);
        if (clubDone) stage.act('robot', ['victory', 'idle']);
        else if (sprinting) stage.act('robot', ['run'], 1.6);
        else stage.act('robot', bkm - ckm > 3 ? ['sad', 'idle'] : ['idle']);
      }
    }
    // a lap each on the track (one more, not a jump): the km gate flashes at the line
    const lb = lapOf(bkm).laps, lc = lapOf(ckm).laps;
    if (!warming && lc === sim.laps.club + 1) { flashGate(); haptic('tick'); } else if (!warming && lb === sim.laps.boss + 1) flashGate();
    sim.laps = { boss: lb, club: lc };

    // the board
    setText(el.title, t('stadium.title', { boss: R.boss.name }));
    setText(rows.boss.name, short(R.boss));
    setText(rows.club.name, clubName());
    const put = (r, km) => {
      setText(r.lap, String(lapOf(km).laps));
      setText(r.km, km.toFixed(1));
      r.fill.style.setProperty('--f', Math.min(1, km / total).toFixed(4));
    };
    put(rows.boss, boardBoss); put(rows.club, boardClub);
    el.rows.boss.setAttribute('aria-label', t('stadium.boardAria', { name: R.boss.name, lap: lapOf(boardBoss).laps, km: boardBoss.toFixed(1), total }));
    el.rows.club.setAttribute('aria-label', t('stadium.boardAria', { name: clubName(), lap: lapOf(boardClub).laps, km: boardClub.toFixed(1), total }));
    if (H) { setText(el.label, H.label); setText(el.time, dayTime(R, boardAt)); } else {
      setText(el.label, warming ? t('stadium.startsIn') : t('stadium.left'));
      setText(el.time, clock(warming ? race.startsIn : race.left));
    }
    // the gap
    const gap = boardBoss - boardClub;
    el.gap.hidden = warming;
    if (!warming) {
      const s = Math.abs(gap) < 0.05 ? t('stadium.gapEven') : gap > 0 ? t('stadium.gapBoss', { boss: short(R.boss), km: gap.toFixed(1) }) : t('stadium.gapClub', { km: (-gap).toFixed(1) });
      setText(el.gap, s);
      el.gap.classList.toggle('is-club', gap < 0);
    }
    // the tags, the halfway line, the trails, the finish arch, the card
    if (stage) {
      const b = stage.bodies();
      const top = el.band.offsetHeight;
      const tagAt = (n, h) => {
        n.hidden = !h;
        if (h) n.style.transform = `translate(${h.x.toFixed(1)}px, ${Math.max(h.y, top + n.offsetHeight + 8).toFixed(1)}px) translate(-50%, -100%)`;
      };
      setText(el.tagName, short(R.boss));
      setText(el.tagKm, warming ? t('stadium.warming') : t('stadium.tagLap', { lap: lapOf(bkm).laps, km: bkm.toFixed(1) }));
      setText(el.rtagKm, warming ? t('stadium.warming') : t('stadium.tagLap', { lap: lapOf(target).laps, km: target.toFixed(1) }));
      tagAt(el.tag, b.boss?.head); tagAt(el.rtag, b.robot?.head);
      // the halfway moment: his line over him while he's stopped
      const halfOn = phase === 'stopped';
      if (halfOn && el.say.hidden) {
        el.say.querySelector('p').textContent = t(`stadium.halfway.${halfwayOf(R.n).id}`);
        set(HALF_KEY, String(R.n));   // seen: the highlights don't go back for it again
      }
      el.say.hidden = !halfOn;
      if (halfOn && b.boss?.head) el.say.style.transform = `translate(${b.boss.head.x.toFixed(1)}px, ${Math.max(b.boss.head.y - 40, top + 70).toFixed(1)}px) translate(-50%, -100%)`;
      trail(el.trail.boss, b.boss, !warming && phase === 'burst' && pT < 1);
      trail(el.trail.robot, b.robot, !warming && sprinting);
      const near = !warming && (total - bkm < 1 || total - ckm < 1);
      el.arch.hidden = !near;
      if (near || !el.gate.hidden) {
        const f = stage.finish();
        if (near) place(el.arch, f, 1.25);
        if (!el.gate.hidden) place(el.gate, f, 1.15);
      }
      if (card) placeCard(b);
    }
    // the finish: the club got there while you watch
    if (!H && !warming && raceResult(race, sim.entries, now(), total).won && Number(get(DONE_KEY)) !== race.n && !finishOpen) showFinish(race, sim.entries);
  };
  const place = (img, f, k) => {
    const w = f.w * k;
    img.style.width = `${w.toFixed(1)}px`;
    img.style.transform = `translate(${(f.x - w / 2).toFixed(1)}px, ${f.y.toFixed(1)}px) translateY(-88%)`;
  };
  const trail = (img, b, on) => {
    img.hidden = !on || !b;
    if (img.hidden) return;
    // behind the runner: the trail's thick end at its feet, pointing back the way it came
    img.style.transform = `translate(${b.foot.x.toFixed(1)}px, ${(b.foot.y - 30).toFixed(1)}px) rotate(${b.dir.toFixed(3)}rad) translate(-100%, -50%)`;
  };
  let gateTimer = 0;
  const flashGate = () => {
    if (!stage) return;
    el.gate.hidden = false;
    el.gate.classList.remove('is-flash'); void el.gate.offsetWidth; el.gate.classList.add('is-flash');
    clearTimeout(gateTimer); gateTimer = setTimeout(() => { el.gate.hidden = true; }, 1100);
  };
  const dayTime = (R, at) => {
    // hours into the race: plainer than a date, which wraps at midnight
    return t('stadium.replayHour', { h: Math.min(72, Math.max(0, Math.floor((at - R.start) / 3600e3))) });
  };
  const nameOf = (uid, name) => (uid === board.me ? t('stadium.you') : name || t('stadium.someone'));

  // ---- pops over the robot: a workout or a cheer landing while you watch ----------------------
  const showEvent = (ev, quiet = false) => {
    const pop = document.createElement('div');
    pop.className = `st-pop is-${ev.kind}`;
    const who = nameOf(ev.uid, ev.name);
    pop.innerHTML = ev.kind === 'cheer'
      ? `<img src="${ART('stat-boost')}" alt=""><span>${esc(t('stadium.cheerPop', { name: who, km: ev.km.toFixed(1) }))}</span>`
      : `<img src="${ART('stat-km')}" alt=""><span>${esc(t('stadium.sprintPop', { name: who, km: ev.km.toFixed(1) }))}</span>`;
    const h = stage?.bodies().robot?.head;
    pop.style.left = `${Math.max(100, Math.min(root.clientWidth - 100, h ? h.x : root.clientWidth / 2))}px`;
    pop.style.top = `${Math.max(h ? h.y - 34 : 260, el.band.offsetHeight + 60)}px`;
    // stacked while several come at once
    pop.style.setProperty('--n', String(el.pops.childElementCount));
    el.pops.append(pop);
    setTimeout(() => pop.remove(), 2200);
    if (!quiet) haptic('select');
  };

  // ---- the highlights --------------------------------------------------------------------------
  // One line in the feed under the board: who, what, how far.
  const ICON = { sprint: 'stat-km', cheer: 'stat-boost', halfway: 'stat-lap' };
  const feedLine = (ev) => {
    const li = document.createElement('li');
    li.className = `is-${ev.kind}`;
    const text = ev.kind === 'halfway' ? t('stadium.feed.halfway', { boss: short(race.boss), line: t(`stadium.halfway.${ev.id}`) })
      : ev.kind === 'cheer' ? t('stadium.feed.cheer', { name: nameOf(ev.uid, ev.name), km: ev.km.toFixed(1) })
        : t(`stadium.feed.${ev.type || 'run'}`, { name: nameOf(ev.uid, ev.name), km: ev.km.toFixed(1) });
    li.innerHTML = `<img src="${ART(ICON[ev.kind])}" alt=""><span>${esc(text)}</span>`;
    el.feed.append(li);
    while (el.feed.childElementCount > FEED_SHOWN) el.feed.firstElementChild.remove();
    if (ev.kind !== 'cheer') haptic('tick');
  };
  // what to show between two times: every event, or with many the biggest ones (and the halfway moment)
  const pickEvents = (from, to) => {
    const all = replayEvents(race, sim.entries, from, to);
    if (all.length <= FEED_MAX) return all;
    const half = all.filter((e) => e.kind === 'halfway');
    const big = all.filter((e) => e.kind !== 'halfway').sort((a, b) => b.km - a.km).slice(0, FEED_MAX - half.length);
    return [...half, ...big].sort((a, b) => a.at - b.at);
  };
  const startHighlights = (from, to, { label, half = false } = {}) => {
    if (sim.hl) endHighlights();
    const events = pickEvents(from, to);
    const halfAt = race.start + (0.5 + STALL / 2) * RACE_MS;
    sim.hl = {
      from, to, events, i: 0, label, t0: performance.now(), dur: countSecs(events.length),
      half: half && halfAt > from && halfAt <= to, halfAt, ending: false, endTimer: 0,
    };
    el.feed.replaceChildren(); el.feed.hidden = false; el.feed.classList.remove('is-out');
    el.replaying.hidden = false;
    setText(el.rtime, label);
    screen.classList.add('is-replay');
    stage?.follow(sim.hl.half ? 'boss' : 'both');
    cheerState();
  };
  function endHighlights() {
    const H = sim.hl;
    if (!H) return;
    clearTimeout(H.endTimer);
    sim.hl = null;
    el.replaying.hidden = true; el.say.hidden = true;
    el.feed.classList.add('is-out');
    setTimeout(() => { if (!sim.hl) { el.feed.hidden = true; el.feed.replaceChildren(); } }, 260);
    screen.classList.remove('is-replay');
    stage?.follow('boss');
    if (!race.warming) set(VISIT_KEY, JSON.stringify({ n: race.n, at: now() }));
    cheerState();
  }
  el.replaying.addEventListener('click', (e) => {
    if (!e.target.closest('[data-st-skip]') || !sim.hl) return;
    haptic('tick');
    // straight to now, with the whole feed
    const H = sim.hl; H.half = false; H.t0 = performance.now() - H.dur * 1000 - 1;
  });
  // the button: the whole race so far; in the warm-up, the last race's finish again
  const highlightsAll = async () => {
    if (race.warming) {
      const prev = raceAt(race.warm - 1);
      if (prev.n < 0) return;
      const b = await raceBoard(prev, total).catch(() => null);
      if (b && !closed) showFinish(prev, b.entries, { again: true });
      return;
    }
    startHighlights(race.start, now(), { label: t('stadium.highlightsAll'), half: true });
  };

  // ---- the stage -------------------------------------------------------------------------------
  const robot = { ...ROBOT, model: ROBOT.model(1) };   // level 1 until clubs have XP
  async function remount(boss) {
    if (mounted === boss || closed) return;
    stage?.dispose(); stage = null; mounted = boss;
    $('[data-st-msg]').hidden = false;
    try {
      const { mountStadium } = await import('./stadium3d.js');
      const s = await mountStadium($('[data-st-stage]'), boss, robot);
      if (closed || mounted !== boss) { s?.dispose(); return; }
      stage = s;
      if (!stage) { $('[data-st-msg]').textContent = t('wardrobe.noGl'); return; }
      $('[data-st-msg]').hidden = true;
      stage.onPick(openCard);
      stage.follow(sim.hl ? 'both' : 'boss');
    } catch { $('[data-st-msg]').textContent = t('wardrobe.loadFailed'); }
  }

  // ---- the clock, the board, the catch-up -------------------------------------------------------
  const second = () => {
    const r = raceAt(now());
    if (r.n !== race.n) {
      // the race ended while you watched: its finish, then the next one's warm-up
      const old = race; const oldEntries = sim.entries;
      race = r; sim.entries = []; sim.shownClub = null;
      remount(race.boss);
      if (Number(get(DONE_KEY)) !== old.n) showFinish(old, oldEntries);
      load();
    } else race = r;
    setText(el.talkLabel, t('stadium.talk', { boss: short(race.boss) }));
    cheerState();
    fillCard();
  };
  const cheerState = () => {
    const off = race.warming || board.cheered || !!sim.hl;
    el.cheer.classList.toggle('is-off', off);
    el.cheer.setAttribute('aria-label', board.cheered ? t('stadium.cheered') : t('stadium.cheerAria', { km: cheerKm(total).toFixed(1) }));
    setText(el.cheerLabel, board.cheered ? t('stadium.cheered') : t('stadium.cheer'));
  };
  const key = (e) => `${e.uid}|${e.at}|${e.km}|${e.cheer ? 1 : 0}`;
  let loaded = false;
  async function load() {
    const forRace = race;
    let b;
    try { b = await raceBoard(forRace, total); } catch { return; }
    if (closed || forRace.n !== race.n) return;
    const had = new Set(sim.entries.map(key));
    const fresh = loaded ? b.entries.filter((e) => !had.has(key(e))) : [];
    board = b; sim.entries = b.entries;
    cheerState();
    // new since the last look, while you watch: the robot sprints, with who it was
    if (!sim.hl) for (const e of fresh) showEvent({ kind: e.cheer ? 'cheer' : 'sprint', ...e });
    if (!loaded) { loaded = true; catchUp(); }
  }
  // what happened since you were last here; the first time after halfway, the halfway moment first
  const catchUp = () => {
    if (race.warming) { previousFinish(); return; }
    const v = visit();
    const t1 = now();
    const from = v?.n === race.n ? v.at : race.start;
    const half = Number(get(HALF_KEY)) !== race.n;
    const events = pickEvents(from, t1).filter((e) => e.kind !== 'halfway' || half);
    if (!events.length) return;   // nothing new since your last look
    startHighlights(from, t1, { label: t('stadium.catchUp'), half });
  };
  // in the warm-up: the last race's finish, if you were in it and haven't seen it
  const previousFinish = async () => {
    const prev = raceAt(race.warm - 1);
    if (prev.n < 0 || Number(get(DONE_KEY)) === prev.n) return;
    const b = await raceBoard(prev, total).catch(() => null);
    if (!b || closed) return;
    if (visit()?.n !== prev.n && !b.entries.length) return;
    showFinish(prev, b.entries);
  };

  // ---- a runner's card -----------------------------------------------------------------------
  let card = null;
  function openCard(who) {
    haptic('tick');
    closeCard();
    card = document.createElement('div');
    card.className = `st-rcard is-${who}`;
    card.dataset.who = who;
    card.setAttribute('role', 'dialog');
    fillCard();
    $('[data-st-stage]').append(card);
    stage?.follow(who);
    placeCard(stage?.bodies() || {});
  }
  // its numbers at the time shown (live, or the replay's): filled again each second
  function fillCard() {
    if (!card) return;
    const who = card.dataset.who;
    const R = race;
    const entries = sim.entries;
    const at = now();
    const warming = race.warming;
    const p = Math.min(1, Math.max(0, (at - R.start) / RACE_MS));
    const hours = Math.max(1 / 60, (Math.min(at, R.end) - R.start) / 3600e3);
    const stat = (icon, label, value, extra = '') => `<li><img src="${ART(icon)}" alt=""><span>${esc(label)}</span><b class="data-num">${value}</b>${extra}</li>`;
    let head, list;
    if (who === 'boss') {
      const km = warming ? 0 : bossShare(p) * total;
      const ph = warming ? 'warm' : p >= 1 ? 'done' : halfwayPhase(p);
      head = { name: R.boss.name, sub: t(`stadium.phase.${ph}`), letter: R.boss.name[0] };
      list = stat('stat-km', t('stadium.card.km'), `${km.toFixed(1)} / ${total} km`)
        + stat('stat-lap', t('stadium.card.lap'), String(lapOf(km).laps))
        + stat('stat-pace', t('stadium.card.pace'), t('stadium.kmh', { v: ((total / RACE_MS) * 3600e3).toFixed(1) }))
        + stat('stat-boost', t('stadium.card.now'), esc(t(`stadium.phase.${ph}`)));
    } else {
      const km = warming ? 0 : clubKmAt(entries, at, total);
      const top = contributors(entries.filter((e) => e.at <= at));
      const best = top[0];
      const cheers = entries.filter((e) => e.cheer && e.at <= at).length;
      head = { name: t('stadium.robot'), sub: clubName(), letter: '' };
      list = stat('stat-km', t('stadium.card.km'), `${km.toFixed(1)} / ${total} km`)
        + stat('stat-lap', t('stadium.card.lap'), String(lapOf(km).laps))
        + stat('stat-pace', t('stadium.card.pace'), warming ? '–' : t('stadium.kmh', { v: (km / hours).toFixed(1) }))
        + stat('stat-best', t('stadium.card.best'), best ? `${esc(best.uid === board.me ? t('stadium.you') : best.name || t('stadium.someone'))} · ${best.km.toFixed(1)}` : '–', best ? `<img class="st-crown" src="${ART('top-crown')}" alt="">` : '')
        + stat('stat-boost', t('stadium.card.cheers'), String(cheers));
    }
    card.setAttribute('aria-label', head.name);
    const html = `<span class="st-ring" style="background-image:url('${ART('portrait-ring')}')">${who === 'robot' ? svg('bolt') : `<b>${esc(head.letter)}</b>`}</span>
      <div class="st-rcard-head"><b>${esc(head.name)}</b><small>${esc(head.sub)}</small></div><ul>${list}</ul>`;
    if (card.innerHTML !== html) card.innerHTML = html;
  }
  function placeCard(b) {
    if (!card) return;
    const h = b[card.dataset.who]?.head;
    if (!h) return;
    const w = card.offsetWidth, hh = card.offsetHeight;
    const x = Math.max(w / 2 + 8, Math.min(root.clientWidth - w / 2 - 8, h.x));
    const y = Math.max(el.band.offsetHeight + hh + 8, h.y - 6);
    card.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
  }
  function closeCard() { card?.remove(); card = null; if (!sim.hl) stage?.follow('boss'); }

  // ---- cheer ---------------------------------------------------------------------------------
  const doCheer = async () => {
    if (race.warming || sim.hl) { haptic('refuse'); toastMsg(t('stadium.cheerOff')); return; }
    if (board.cheered) { haptic('refuse'); toastMsg(t('stadium.cheerDone')); return; }
    el.cheer.classList.add('is-off');
    try {
      await cheer(race);
      haptic('success');
      board.cheered = true;
      showEvent({ kind: 'cheer', uid: board.me, name: t('stadium.you'), km: cheerKm(total) }, true);
      await load();
    } catch (e) {
      haptic('refuse');
      if (e?.message === 'stadium:cheered') { board.cheered = true; toastMsg(t('stadium.cheerDone')); } else toastMsg(t('stadium.cheerFailed'));
    }
    cheerState();
  };
  const toastMsg = (s) => import('./effects.js').then(({ toast }) => toast(esc(s), { icon: svg('flag') }));

  // ---- the finish ------------------------------------------------------------------------------
  let finishOpen = false;
  function showFinish(R, entries, { again = false } = {}) {
    if (finishOpen || closed) return;
    finishOpen = true;
    if (!again) set(DONE_KEY, String(R.n));
    const res = raceResult(R, entries, Math.min(now(), R.end), total);
    const top = contributors(entries);
    const mine = top.find((c) => c.uid === board.me);
    const cheers = entries.filter((e) => e.cheer).length;
    const who = (c) => nameOf(c.uid, c.name);
    const podium = [top[1], top[0], top[2]].map((c, i) => `<div class="st-pod is-${['second', 'first', 'third'][i]}">${c
      ? `${i === 1 ? `<img class="st-pod-crown" src="${ART('top-crown')}" alt="">` : ''}<b>${esc(who(c))}</b><small class="data-num">${c.km.toFixed(1)} km</small>`
      : ''}</div>`).join('');
    const box = document.createElement('div');
    box.className = `st-finish ${res.won ? 'is-won' : 'is-lost'}`;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', res.won ? t('stadium.finish.won', { boss: R.boss.name }) : t('stadium.finish.lost', { boss: R.boss.name }));
    box.innerHTML = `${res.won ? `<img class="st-confetti" src="${ART('confetti-burst')}" alt="">` : ''}
      <div class="st-result" style="background-image:url('${ART('result-panel')}')">
        <div class="st-banner" style="background-image:url('${ART(res.won ? 'banner-win' : 'banner-lose')}')"><b>${esc(res.won ? t('stadium.finish.won', { boss: short(R.boss) }) : t('stadium.finish.lost', { boss: short(R.boss) }))}</b></div>
        ${res.won ? `<img class="st-trophy" src="${ART('race-trophy')}" alt="">` : ''}
        <p class="st-res-line">${esc(res.won ? t('stadium.finish.wonIn', { h: Math.max(1, Math.round((res.wonAt - R.start) / 3600e3)) }) : t('stadium.finish.short', { km: Math.max(0, total - res.club).toFixed(1) }))}</p>
        <ul class="st-res-stats">
          <li><img src="${ART('stat-km')}" alt=""><span>${esc(clubName())}</span><b class="data-num">${res.club.toFixed(1)} km</b></li>
          <li><img src="${ART('stat-lap')}" alt=""><span>${esc(short(R.boss))}</span><b class="data-num">${Math.min(total, res.boss).toFixed(1)} km</b></li>
          <li><img src="${ART('stat-best')}" alt=""><span>${esc(t('stadium.finish.runners'))}</span><b class="data-num">${top.filter((c) => c.workouts).length}</b></li>
          <li><img src="${ART('stat-boost')}" alt=""><span>${esc(t('stadium.card.cheers'))}</span><b class="data-num">${cheers}</b></li>
        </ul>
        ${top.length ? `<div class="st-podium"><div class="st-pods">${podium}</div><img src="${ART('podium')}" alt=""></div>` : `<p class="st-res-none">${esc(t('stadium.finish.noRunners'))}</p>`}
        <div class="st-mine" style="background-image:url('${ART('contributor-row')}')">
          <div><small>${esc(t('stadium.finish.you'))}</small><b>${esc(mine ? t('stadium.finish.yourLine', { km: mine.km.toFixed(1), n: mine.workouts }) : t('stadium.finish.noYou'))}</b></div></div>
        <div class="st-res-btns">
          <button type="button" class="st-res-go" data-fin-close>${esc(t('stadium.finish.continue'))}</button>
        </div>
      </div>`;
    screen.append(box);
    haptic(res.won ? 'success' : 'select');
    const close = () => { box.classList.add('is-out'); setTimeout(() => box.remove(), 220); finishOpen = false; };
    box.addEventListener('click', (e) => {
      if (e.target.closest('[data-fin-close]')) { haptic('tick'); close(); }
    });
  }

  // ---- the boss's talk ----------------------------------------------------------------------
  const openTalk = () => {
    if (talk || closed) return;
    const boss = race.boss;
    const poses = boss.poses || INTRO_POSES;
    const box = document.createElement('div');
    box.className = 'st-talkbox';
    box.innerHTML = `<div class="st-boss" data-st-boss></div>
      <div class="st-bubble" role="dialog" aria-live="polite" aria-label="${esc(boss.name)}">
        <b class="st-who">${esc(boss.name)}</b>
        <p data-st-line></p>
        <span class="st-dots" data-st-dots></span>
        <button type="button" class="st-next" data-st-next></button>
      </div>`;
    screen.append(box);
    let i = 0, fig = null, gone = false;
    const line = box.querySelector('[data-st-line]'), next = box.querySelector('[data-st-next]'), dots = box.querySelector('[data-st-dots]');
    const say = () => {
      line.textContent = t(`stadium.intro.${i}`, { boss: boss.name, total, hours: 72, warm: WARM_MS / 3600e3, cheer: cheerKm(total).toFixed(1) });
      dots.innerHTML = poses.map((_, k) => `<i class="${k === i ? 'is-on' : ''}"></i>`).join('');
      next.textContent = i === poses.length - 1 ? t('stadium.go') : t('stadium.next');
      line.classList.remove('is-in'); void line.offsetWidth; line.classList.add('is-in');
      fig?.play(poses[i]);
    };
    const end = () => { gone = true; set(SEEN_KEY, String(race.n)); fig?.dispose(); box.remove(); talk = null; };
    box.addEventListener('click', () => {
      haptic('tick');
      if (i < poses.length - 1) { i++; say(); } else end();
    });
    talk = { dispose: () => { gone = true; fig?.dispose(); } };
    say();
    import('./wardrobe3d.js').then(({ mountWardrobe }) => mountWardrobe(box.querySelector('[data-st-boss]'), { editor: true })).then(async (s) => {
      if (gone || !s) { s?.dispose(); return; }
      fig = s;
      await s.show(boss.model, boss.clips, { skin: 'fair', eyes: 'brown' }, []);
      s.setView({ yaw: 0.25, focus: 'upper' }); s.setMoving(true);
      s.play(poses[i]);
    }).catch(() => {});
  };

  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-st-talk]')) { haptic('tick'); openTalk(); return; }
    if (e.target.closest('[data-st-cheer]')) { doCheer(); return; }
    if (e.target.closest('[data-st-replay]')) { haptic('tick'); closeCard(); highlightsAll(); return; }
    if (card && !e.target.closest('.st-rcard')) closeCard();
  });

  second();
  tick = setInterval(second, 1000);
  refresh = setInterval(() => { if (!sim.hl) load(); }, REFRESH_MS);
  remount(race.boss).then(() => {
    fireReady();
    load();
    raf = requestAnimationFrame(frame);
    if (seen() !== race.n && !finishOpen) setTimeout(() => { if (!sim.hl && !finishOpen) openTalk(); }, 450);
  });
  return root;
}

const WARN_KEY = 'moske-stadium-warmup';
/**
 * Once a race, while its boss warms up: a note that he is on the track and when the race starts,
 * with a button to go and watch. Called when the island comes up.
 */
export function warmupNotice({ now = () => Date.now() } = {}) {
  const r = raceAt(now());
  if (!r.warming) return;
  try { if (Number(localStorage.getItem(WARN_KEY)) === r.n) return; localStorage.setItem(WARN_KEY, String(r.n)); } catch { /* private mode */ }
  import('./effects.js').then(({ toast }) => toast(esc(t('stadium.warmToast', { boss: r.boss.name, time: clock(r.startsIn) })), {
    duration: 7000, icon: svg('flag'), actionLabel: t('stadium.watch'), onAction: () => enterStadium({ now }),
  }));
}

/** Into the stadium through its steel gates (transition.js): they close, the stadium loads behind them, they open. */
export async function enterStadium(opts = {}) {
  const { cover, uncover } = await import('./transition.js');
  await cover('gate');
  openStadium({ ...opts, onReady: uncover });
}
