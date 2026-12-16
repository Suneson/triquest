// drill-view.js: the windows of the machines you train and recover in (docs/DRILLS.md), and the drills' saved state.
// The rules are js/core/drills.js; this keeps them in settings (settings.drills) and shows them.
//
// Tap the treadmill: its levels, Start. While it runs: how far, how long left, Stop.
// Tap the ice bath: how long it takes, Start.
// Whatever ended while you were away is told once, the next time you open the club (`tellResult`).

import { openLayer, closeLayer } from './nav.js';
import { esc } from './ui.js';
import { svg } from '../core/icons.js';
import { t, fmtNum } from '../core/i18n.js';
import { haptic } from './haptics.js';
import { toast } from './effects.js';
import * as store from './store.js';
import {
  DRILLS, RECOVERY, normaliseDrills, levelOpen, drillLevel, startDrill, drillNow, cancelDrill,
  startRecovery, cancelRecovery, recoveryNow, settle, clearResult,
} from '../core/drills.js';

export const drillsSaved = () => normaliseDrills(store.getSettings().drills);

const save = (drills) => {
  store.setSetting('drills', drills);
  document.dispatchEvent(new CustomEvent('drills-changed'));
};

/** Close whatever has ended; true when something did. */
export function settleDrills(now = Date.now()) {
  const r = settle(drillsSaved(), now);
  if (r.changed) save(r.drills);
  return r.changed;
}

/** The clip your athlete plays on a machine: the level's while a drill is on (the treadmill's run, the pool's crawl,
 *  the bike's 'ride'), else idle. `kind`: only that machine's. */
export function runnerClip(kind = null) {
  const a = drillsSaved().active;
  return a && (!kind || a.kind === kind) ? drillLevel(a.kind, a.level).clip : 'idle';
}

/** Tell what ended (a drill done, a recovery over) once, then forget it. */
export function tellResult() {
  const d = drillsSaved();
  const r = d.result;
  if (!r) return null;
  const msg = r.tool ? t('drill.res.recovered', { tool: t(`drill.tool.${r.tool}`) })
    : r.opened ? t('drill.res.doneOpened', { n: r.level, next: r.opened }) : t('drill.res.done', { n: r.level });
  toast(esc(msg), { icon: svg('check'), duration: 6000 });
  store.setSetting('drills', clearResult(d));
  return r;
}

const clock = (ms) => {
  const s = Math.ceil(ms / 1000);
  const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const r = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
};
// the pool's in metres, the rest in km
let unit = 'km';
const kmTxt = (km) => (unit === 'm' ? `${fmtNum(Math.round(km * 1000))} m` : `${fmtNum(+km.toFixed(km < 10 ? 2 : 1))} km`);
const levelTxt = (l) => (unit === 'm'
  ? t(l.pace ? 'drill.paceLineM' : 'drill.lineM', { m: fmtNum(Math.round(l.km * 1000)), min: l.min })
  : t(l.pace ? 'drill.paceLine' : 'drill.line', { km: fmtNum(l.km), min: l.min }));

/** The window round a drill or a recovery tool: head, body, foot, redrawn every second. */
function windowFor(name, title, draw) {
  const root = openLayer(name, { className: 'mk-layer', reuse: false });
  root.innerHTML = `<div class="modal-backdrop" data-layer-close></div>
    <div class="mk-info dr" role="dialog" aria-modal="true" aria-labelledby="dr-h">
      <header class="mk-info-head"><h2 id="dr-h">${esc(title)}</h2>
        <button class="mk-x" data-layer-close aria-label="${esc(t('city.market.close'))}">×</button></header>
      <div class="mk-info-body" data-dr-body></div>
      <div class="mk-info-foot" data-dr-foot></div>
    </div>`;
  const body = root.querySelector('[data-dr-body]'); const foot = root.querySelector('[data-dr-foot]');
  const redraw = () => {
    if (!root.isConnected) { clearInterval(tick); return; }
    settleDrills();
    const top = body.scrollTop;
    const [b, f] = draw();
    if (body.innerHTML !== b) body.innerHTML = b;
    if (foot.innerHTML !== f) foot.innerHTML = f;
    body.scrollTop = top;
  };
  const tick = setInterval(redraw, 1000);
  redraw();
  return { root, redraw };
}

/** A drill machine's window (`kind`: 'run', 'swim', 'bike'). */
export function openDrill(kind) {
  unit = DRILLS[kind].unit || 'km';
  let pick = null;
  const w = windowFor('drill', t(`drill.title.${kind}`), () => {
    const d = drillsSaved(); const now = Date.now();
    const open = levelOpen(d, kind);
    // running: how it's going
    if (d.active?.kind === kind) {
      const a = d.active; const s = drillNow(a, now); const l = drillLevel(kind, a.level);
      return [`<div class="dr-run">
          <h3>${esc(t('drill.level', { n: a.level }))} <small>${esc(levelTxt(l))}</small></h3>
          <span class="dr-prog" style="--f:${s.share.toFixed(4)}"><i></i></span>
          <p class="dr-km"><b class="data-num">${kmTxt(s.km)}</b> / ${kmTxt(l.km)}</p>
          <p class="mk-note">${esc(t('drill.left', { t: clock(s.left) }))}</p>
        </div>`,
      `<button class="dr-stop" data-dr-stop>${esc(t('drill.stop'))}</button>`];
    }
    const busy = d.active || d.recovering;
    if (pick == null || pick > open) pick = open;
    const rows = DRILLS[kind].levels.map((_, i) => {
      const n = i + 1; const l = drillLevel(kind, n);
      const state = n < open ? 'done' : n === open ? 'open' : 'locked';
      return `<button class="dr-lvl is-${state}${n === pick ? ' is-on' : ''}" data-dr-lvl="${n}" ${state === 'locked' ? 'disabled' : ''} aria-pressed="${n === pick}">
        <b class="dr-n">${n}</b>
        <span class="dr-what"><b>${esc(levelTxt(l))}</b>${l.pace ? `<small>${esc(t('drill.pace'))}</small>` : ''}</span>
        <i class="dr-mark" aria-hidden="true">${state === 'done' ? svg('check') : state === 'locked' ? svg('lock') : ''}</i>
      </button>`;
    }).join('');
    const l = drillLevel(kind, pick);
    return [`<p class="mk-note">${esc(t('drill.about'))}</p>
      <div class="dr-list">${rows}</div>`,
    `${busy ? `<p class="dr-warn is-bad">${esc(t(d.recovering ? 'drill.busyRec' : 'drill.busy'))}</p>` : ''}
      <button class="mk-up" data-dr-start ${busy ? 'disabled' : ''}><b>${esc(t('drill.start', { n: pick }))}</b><span>${esc(levelTxt(l))}</span></button>`];
  });
  w.root.addEventListener('click', (e) => {
    const lvl = e.target.closest('[data-dr-lvl]');
    if (lvl) { pick = Number(lvl.dataset.drLvl); haptic('tick'); w.redraw(); return; }
    if (e.target.closest('[data-dr-start]')) {
      const r = startDrill(drillsSaved(), kind, pick, { now: Date.now() });
      if (r.error) { haptic('refuse'); toast(esc(t(`drill.err.${r.error}`))); return; }
      haptic('success');
      save(r.drills);
      closeLayer(w.root);
      return;
    }
    if (e.target.closest('[data-dr-stop]')) { haptic('tick'); save(cancelDrill(drillsSaved())); w.redraw(); }
  });
  return w.root;
}

/** A recovery machine's window (the ice bath). */
export function openRecovery(tool) {
  const w = windowFor('recovery', t(`drill.tool.${tool}`), () => {
    const d = drillsSaved(); const now = Date.now();
    if (d.recovering?.tool === tool) {
      const s = recoveryNow(d.recovering, now);
      return [`<div class="dr-run is-rec"><h3>${esc(t('drill.recIn', { tool: t(`drill.tool.${tool}`) }))}</h3>
          <span class="dr-prog" style="--f:${s.share.toFixed(4)}"><i></i></span>
          <p class="mk-note">${esc(t('drill.recLeft', { t: clock(s.left) }))}</p></div>`,
      `<button class="dr-stop" data-dr-out>${esc(t('drill.getOut'))}</button>`];
    }
    const busy = d.active || d.recovering;
    return [`<p class="mk-note">${esc(t('drill.recIntro'))}</p>`,
      `${busy ? `<p class="dr-warn is-bad">${esc(t(d.active ? 'drill.busy' : 'drill.busyRec'))}</p>` : ''}
      <button class="mk-up" data-dr-rec ${busy ? 'disabled' : ''}><b>${esc(t('drill.recStart'))}</b><span>${RECOVERY[tool].min} min</span></button>`];
  });
  w.root.addEventListener('click', (e) => {
    if (e.target.closest('[data-dr-rec]')) {
      const r = startRecovery(drillsSaved(), tool, { now: Date.now() });
      if (r.error) { haptic('refuse'); toast(esc(t(`drill.err.${r.error}`))); return; }
      haptic('success');
      save(r.drills);
      w.redraw();
      return;
    }
    if (e.target.closest('[data-dr-out]')) { haptic('tick'); save(cancelRecovery(drillsSaved())); w.redraw(); }
  });
  return w.root;
}
