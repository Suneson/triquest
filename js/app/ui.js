// ui.js — pure-ish HTML rendering. Functions return HTML strings that main.js
// injects; all interactivity is wired via delegated data-action attributes.

import { formatDuration, sportProgress, earnsXp, xpStatus, proofOf, recorded } from '../core/scoring.js';
import { BADGES } from '../core/badges.js';
import { PLAN_PRINCIPLES, PACE_REFERENCE, RACES } from '../core/plan.js';
import { shortLabel, weekdayName, addDays, diffDays, parseISO } from '../core/dates.js';
import { weekKm, weekHours, acwr, runVolumeJump } from '../core/load.js';
import { DISCIPLINES, INTENSITIES, paceHint } from '../core/disciplines.js';
import { homeChestCard } from './chest-view.js';
import { svg } from '../core/icons.js';
import { renderLogger, hasLogger } from './gym-logger.js';
import { mainSetIsExercises } from '../core/gym-split.js';
import { rollNum } from './motion.js';
import { sceneFor, SCENES, COACH, cornerPolygon } from '../core/scenes.js';
import { sessionLine, dayLine, raceOn } from '../core/coach-lines.js';
import { formatCountdown, msUntilReset } from '../core/quests.js';
import { t, fmtDate, fmtNum, capFirst } from '../core/i18n.js';
import { planTitle, planNotes, planWord, planItem } from '../core/plan-i18n.js';
import { sessionXp, splitText } from './xp-split.js';
import { gelChip } from './gel-chip.js';
import { roomArt } from '../core/placement.js';
import { dayKind } from '../core/after-workout.js';
import { afterCard } from './after-view.js';

export { DISCIPLINES, INTENSITIES };

const PHASE_HOURS_TARGET = { base: 12, specific: 12, bridge: 9 };
const BIKE_WEEK_FLOOR = 200;

const SEG_INTENSITY = INTENSITIES;

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function fmtKm(km, units = 'metric') {
  if (!km) return '';
  if (units === 'imperial') return `${fmtNum(km * 0.621371, { maximumFractionDigits: km < 10 ? 1 : 0, minimumFractionDigits: km < 10 ? 1 : 0 })} mi`;
  return `${fmtNum(km, { maximumFractionDigits: 1 })} km`;
}

// ---- segment visualizer -----------------------------------------------------

export function segmentBar(segments) {
  if (!segments || !segments.length) return '';
  const total = segments.reduce((a, s) => a + (Number(s.value) || 0), 0) || 1;
  const bars = segments.map((s) => {
    const w = ((Number(s.value) || 0) / total) * 100;
    return `<div class="seg seg-${esc(s.intensity)}" style="width:${w}%" title="${esc(planWord(s.label))} · ${esc(s.value)}′ · ${esc(SEG_INTENSITY[s.intensity] || s.intensity)}"></div>`;
  }).join('');
  const present = [...new Set(segments.map((s) => s.intensity))];
  const legend = present.map((i) =>
    `<span class="legend-item"><i class="dot seg-${esc(i)}"></i>${esc(SEG_INTENSITY[i] || i)}</span>`).join('');
  return `<div class="segments"><div class="seg-bar">${bars}</div><div class="legend">${legend}</div></div>`;
}

// ---- exercises --------------------------------------------------------------

// ---- packing ----------------------------------------------------------------

function packingList(w) {
  const items = (w.packing || []).map((p, i) => `
    <li class="${p.checked ? 'checked' : ''}">
      <label><input type="checkbox" data-action="toggle-pack" data-id="${esc(w.id)}" data-pi="${i}" ${p.checked ? 'checked' : ''}><span>${esc(planWord(p.item))}</span></label>
      <button class="icon-btn tiny" data-action="remove-pack" data-id="${esc(w.id)}" data-pi="${i}" aria-label="${esc(t('ui.packRemove', { item: planWord(p.item) }))}">${svg('close')}</button>
    </li>`).join('');
  return `
    <div class="packing">
      <ul class="pack-items">${items || `<li class="muted">${t('ui.packEmpty')}</li>`}</ul>
      <form class="pack-add" data-action="pack-add" data-id="${esc(w.id)}">
        <input type="text" placeholder="${t('ui.packAddPh')}" aria-label="${t('ui.packAddAria')}">
        <button type="submit" class="btn tiny">${t('ui.add')}</button>
      </form>
    </div>`;
}

// ---- a workout's sheet, in panels (docs/JOURNAL.md) ---------------------------
// The coach's line, then white panels on the sheet's cream: the session (sport, its
// numbers as labelled tiles, the pace and fuelling tips), what it earned (XP and how
// it was built), what you actually did (Strava or logged), and the packing list.

/** One labelled number: a small label over it, the plan under it when there is one. */
function wdTile(label, value, sub = '') {
  return `<div class="wd-tile"><span class="wd-tile-h">${esc(label)}</span><b class="data-num">${esc(value)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
}

/** A panel's header: an uppercase title and anything on its right. */
const wdHead = (title, right = '') => `<header class="wd-head"><h4>${title}</h4>${right}</header>`;

function sessionPanel(w, units) {
  const d = DISCIPLINES[w.type] || DISCIPLINES.other;
  const pace = w.completed ? '' : paceHint(w.type, w.intensity);
  const km = w.metrics?.distanceKm;
  const tags = [
    `<span class="jh-tag sp-${SPORT_TAG[w.type] || 'other'}">${svg(w.type)} ${esc(d.label)}</span>`,
    w.intensity ? `<span class="wd-pill">${esc(INTENSITIES[w.intensity] || w.intensity)}</span>` : '',
    w.hr_zone ? zoneBadge(w.hr_zone) : '',
    w.isRace ? `<span class="wd-pill is-race">${t('ui.tagRace')}</span>` : '',
    w.deload ? `<span class="wd-pill">${/taper/i.test(w.title) ? t('ui.tagTaper') : t('ui.tagDeload')}</span>` : '',
  ].join('');
  const long = (w.durationMin >= 90) && ['run', 'bike', 'brick'].includes(w.type);
  return `<section class="wd-panel wd-sum">
    <div class="wd-tags">${tags}</div>
    <div class="wd-tiles"${w.faded ? ' hidden' : ''}>
      ${wdTile(t('ui.actual.time'), formatDuration(w.durationMin))}
      ${km ? wdTile(t('ui.actual.distance'), fmtKm(km, units)) : ''}
      ${wdTile(t('ui.wd.kcal'), fmtNum(kcalEst(w)))}
    </div>
    ${pace && !w.faded ? `<p class="wd-tip">${svg('spark')}<span>${esc(pace)}</span></p>` : ''}
    ${long && !w.completed ? `<p class="wd-tip is-fuel" title="${t('ui.fuelTitle')}">${svg('flame')}<span>${t('ui.fuelText')}</span></p>` : ''}
  </section>`;
}

/** What a finished session earned: the XP, what it was built from, and why when it earned less. */
function rewardPanel(w, workouts) {
  if (!w.completed) return '';
  const st = xpStatus(w, workouts || []);
  const b = sessionXp(w, workouts);
  const why = st.reason ? `<p class="wd-xp-why ${st.reason === 'cap' ? 'is-cap' : 'is-off'}">${svg('warn')}<span>${esc(t(`xp.reason.${st.reason}`))}</span></p>` : '';
  if (!b || (st.reason && st.reason !== 'cap')) return why ? `<section class="wd-panel wd-xp is-off">${why}</section>` : '';
  const parts = [[b.base, t('ui.wd.base')], [b.gear, t('ui.wd.gear')], [b.gel, t('ui.wd.fuel')]].filter(([n], i) => i === 0 || n);
  return `<section class="wd-panel wd-xp">
    <div class="wd-xp-top">
      <span class="wd-xp-ico"><img class="ui3" src="icons/UI/journal/xp.webp" width="190" height="220" alt="" draggable="false"></span>
      <b class="data-num">+${fmtNum(b.total)} XP</b>
      ${recorded(w) ? `<span class="wd-ok">${svg('check')} ${t(proofOf(w) === 'health' ? 'health.bonus' : 'ui.wd.stravaBonus')}</span>` : ''}
    </div>
    ${parts.length > 1 ? `<ul class="wd-xp-split">${parts.map(([n, label]) => `<li><b class="data-num">${fmtNum(n)}</b><small>${esc(label)}</small></li>`).join('<li class="wd-plus" aria-hidden="true">+</li>')}</ul>` : ''}
    ${why}
  </section>`;
}

/** What Strava measured, as tiles with the plan under the ones that had one. */
function actualsPanel(w, units) {
  const a = w.actual;
  if (!a) return '';
  const planKm = w.metrics?.distanceKm;
  const plan = (v) => (v ? t('ui.wd.plan', { v }) : '');
  const tiles = [];
  if (a.distanceKm != null) tiles.push(wdTile(t('ui.actual.distance'), fmtKm(a.distanceKm, units), plan(planKm ? fmtKm(planKm, units) : '')));
  if (a.durationMin != null) tiles.push(wdTile(t('ui.actual.time'), formatDuration(a.durationMin), plan(w.durationMin ? formatDuration(w.durationMin) : '')));
  if (a.avgHr) tiles.push(wdTile(t('ui.actual.avgHr'), `${Math.round(a.avgHr)} bpm`));
  if (a.avgWatts) tiles.push(wdTile(t('ui.actual.avgPower'), `${Math.round(a.avgWatts)} W`));
  if (a.avgCadence) tiles.push(wdTile(t('ui.actual.cadence'), `${Math.round(a.avgCadence)}`));
  if (a.elevationGainM) tiles.push(wdTile(t('ui.actual.elevation'), `${Math.round(a.elevationGainM)} m`));
  if (a.calories) tiles.push(wdTile(t('ui.actual.calories'), fmtNum(Math.round(a.calories))));
  if (a.rpe) tiles.push(wdTile(t('ui.actual.rpe'), `${a.rpe}`));
  const logo = a.stravaId ? '<img class="powered-by-strava" src="icons/strava/api_logo_pwrdBy_strava_horiz_orange.svg" width="130" height="13" alt="Powered by Strava">' : '';
  return `<section class="wd-panel wd-actual">
    ${wdHead(t('ui.actualTitle'), logo)}
    <div class="wd-tiles is-grid">${tiles.join('')}</div>
    ${a.stravaLink ? `<a class="strava-link wd-strava" href="${esc(a.stravaLink)}" target="_blank" rel="noopener noreferrer">${t('ui.viewOnStrava')}</a>` : ''}
  </section>`;
}

/** Manual result logging (a session that isn't Strava-linked). */
function actualEntry(w) {
  const a = w.actual || {};
  const field = (label, key, mode) =>
    `<label>${label}<input inputmode="${mode}" value="${esc(a[key] ?? '')}" placeholder="–"
       data-action="actual-field" data-id="${esc(w.id)}" data-field="${key}"></label>`;
  return `<section class="wd-panel">${wdHead(t('ui.logActual'))}
    <div class="ex-log actual-entry">
      ${field('km', 'distanceKm', 'decimal')}
      ${field('min', 'durationMin', 'numeric')}
      ${field(t('ui.fieldAvgHr'), 'avgHr', 'numeric')}
      ${field('RPE', 'rpe', 'decimal')}
    </div></section>`;
}

function packingPanel(w, settings) {
  const preset = settings?.packing?.[w.type] || [];
  if (!preset.length) return '';
  const packed = new Set(w.packed || []);
  return `<section class="wd-panel wd-pack">${wdHead(t('ui.packing'), `<span class="wd-count">${preset.filter((i) => packed.has(i)).length} / ${preset.length}</span>`)}
    <ul class="pack-items">${preset.map((item) => `
    <li class="${packed.has(item) ? 'checked' : ''}"><label><input type="checkbox" data-action="toggle-preset-pack" data-id="${esc(w.id)}" data-item="${esc(item)}" ${packed.has(item) ? 'checked' : ''}><span>${esc(planItem(item, w.type))}</span></label></li>`).join('')}</ul></section>`;
}

// Neon intensity-zone badge (hr_zone 1-5).
export function zoneBadge(z) {
  const n = Math.max(1, Math.min(5, parseInt(z) || 1));
  return `<span class="zone zone-${n}" title="${t('ui.zoneTitle', { n })}">Z${n}</span>`;
}

// Parse "[Warmup] … [Main Set] … [Cooldown] …" notes into labelled blocks.
// Any comma / slash / semicolon-separated movement list is exploded into one
// pill per line so gym sets read as a clean vertical index, not a run-on row.
function structuredBlocks(w) {
  const n = planNotes(w.notes || '');
  if (!/\[[^\]]+\]/.test(n)) return '';
  // when the main set became real exercises (with art and a set grid), only
  // the warm-up and cool-down stay as text
  const hideMain = mainSetIsExercises(w);
  const segs = [...n.matchAll(/\[([^\]]+)\]\s*([^[]*)/g)].map((m) => ({ label: m[1].trim(), text: m[2].trim() }))
    .filter((s) => s.text && !(hideMain && /^main/i.test(s.label)));
  if (!segs.length) return '';
  return `<div class="block"><h4>${t('ui.sessionBlock')}</h4><div class="struct">${segs.map((s) => {
    const moves = s.text.split(/\s*[,;]\s*|\s+\/\s+/).map((x) => x.trim()).filter(Boolean);
    const body = moves.length > 1
      ? `<ul class="move-list">${moves.map((m) => `<li class="move-pill mono">${esc(m)}</li>`).join('')}</ul>`
      : `<span class="struct-text mono">${esc(s.text)}</span>`;
    return `<div class="struct-row"><span class="struct-label">${esc(s.label)}</span>${body}</div>`;
  }).join('')}</div></div>`;
}

// ---- level art (from the scene manifest) ------------------------------------

/** Thumbnail / still for a sport at a level (bike uses its character sprite). */
export function sportArtSrc(type, level) {
  const s = sceneFor(type, level);
  if (!s) return null;
  return s.kind === 'still' ? s.entry.src : s.entry.char;
}

function sportFrames(type, room) {
  // a room's ten pictures (the 32 × 32 rooms), when the sheet is about a room
  if (room) return Array.from({ length: 10 }, (_, i) => ({ level: i + 1, src: roomArt(room, i + 1), entry: null }));
  const s = SCENES[type];
  if (!s) return [];
  return s.levels.map((e, i) => ({ level: i + 1, src: s.kind === 'still' ? e.src : e.char, entry: s.kind === 'still' ? e : null }));
}

/** Covers for a still's baked-in corner label and generator mark. */
export function stillCorners(entry) {
  return (entry?.corners || []).map((c) =>
    `<span class="pg-corner" style="background:${entry.backdrop.bottom};clip-path:${cornerPolygon(c)}"></span>`).join('');
}

// Horizontally-swipeable level carousel (modal body). Current level centred +
// themed border, past levels scaled down (left), future levels dimmed + locked.
// `room`: show that room's own level pictures (roomArt) instead of the sport's old scenes.
export function sportLevelCarousel(type, level, { room = null } = {}) {
  // only the next level is shown ahead of you: the rest stay a surprise
  const frames = sportFrames(type, room).filter((f) => f.level <= level + 1);
  if (!frames.length) return `<p class="muted">${t('ui.noLevels')}</p>`;
  const d = DISCIPLINES[type] || DISCIPLINES.other;
  const items = frames.map((f) => {
    const state = f.level === level ? 'current' : (f.level < level ? 'past' : 'future');
    const lock = state === 'future' ? `<span class="lvl-lock">${svg('lock')}</span>` : '';
    // The focused (current) level becomes a tap target that opens the fullscreen lightbox.
    const zoom = state === 'current'
      ? `data-action="open-lightbox" data-src="${esc(f.src)}" data-sport="${esc(type)}" role="button" tabindex="0" aria-label="${t('ui.zoomLevel', { n: f.level })}"`
      : '';
    return `<div class="lvl-frame --${esc(type)} is-${state}" data-level="${f.level}">
      <div class="lvl-frame-art" ${zoom}><img src="${esc(f.src)}" alt="${esc(t('ui.levelAlt', { sport: d.label, n: f.level }))}" loading="lazy">${stillCorners(f.entry)}${lock}</div>
      <span class="lvl-frame-tag">LVL ${f.level}</span>
    </div>`;
  }).join('');
  return `<div class="lvl-carousel-head"><b>${svg(type, `tint-${type}`)} ${esc(d.label)}</b><span class="lvl-chip">LVL ${level}</span></div>
    <div class="lvl-carousel" data-current="${level}">${items}</div>
    <p class="muted small">${esc(t(room ? 'ui.unlockRoom' : 'ui.unlockMore', { sport: d.label.toLowerCase() }))}</p>`;
}

// Profile dashboard: one tappable row per sport the athlete has earned XP in.
function sportLeveling(ctx) {
  const rows = ['run', 'bike', 'gym'].map((sp) => {
    const p = sportProgress(ctx.workouts, sp);
    if (!(p.totalXp > 0)) return '';               // only show sports with XP
    const pct = Math.round(p.progress * 100);
    const d = DISCIPLINES[sp];
    return `<button class="lvl-row" data-action="open-sport-levels" data-sport="${sp}">
      <span class="lvl-thumb --${sp}"><img src="${esc(sportArtSrc(sp, p.level))}" alt="" loading="lazy" onerror="this.style.opacity=0"></span>
      <span class="lvl-row-body">
        <span class="lvl-row-head"><b>${svg(sp, `tint-${sp}`)} ${esc(d.label)}</b><span class="lvl-chip">LVL ${p.level}</span></span>
        <span class="lvl-track"><span class="lvl-fill --${sp}" style="width:${pct}%"></span></span>
        <small class="lvl-foot">${t('ui.xpToLevel', { xp: fmtNum(p.toNext), next: p.level + 1 })}</small>
      </span>
    </button>`;
  }).filter(Boolean).join('');
  if (!rows) return '';
  return `<section class="card lvl-section"><h3>${t('ui.sportLevels')}</h3><div class="lvl-rows">${rows}</div></section>`;
}

const KCAL = { run: 11, bike: 9, swim: 9, gym: 6, brick: 10, mobility: 4, other: 8 };
/** Minutes for a card: what it took once it's done, the plan before that. */
const minsOf = (w) => Math.round(Number((w.completed && w.actual?.durationMin) || w.durationMin) || 0);
const kcalEst = (w) => Math.round(w.actual?.calories || (w.durationMin || 0) * (KCAL[w.type] || 8));

// CSS power-interval chart (Zwift-style). Prefers the structured `power` array
// ([{min,watts}]); falls back to regex-parsing watts from notes for legacy plans.
// Bar height = watts / scale; bar width = block minutes / total.
function powerChart(w, ftp) {
  if (w.type !== 'bike') return '';
  const blocks = Array.isArray(w.power) && w.power.length
    ? w.power.map((b) => ({ min: Math.max(1, Number(b.min) || 1), watts: Number(b.watts) || 0 }))
    : [...(w.notes || '').matchAll(/(\d{2,4})\s*w\b/gi)].map((m) => ({ min: 1, watts: +m[1] }));
  const segs = blocks.filter((b) => b.watts >= 50 && b.watts <= 2000);
  if (!segs.length) return '';
  const max = Math.max(ftp * 1.4, ...segs.map((s) => s.watts));
  const totalMin = segs.reduce((a, s) => a + s.min, 0) || segs.length;
  const bars = segs.map((s) => {
    const z = s.watts / ftp; const c = z < 0.76 ? '1' : z < 0.9 ? '3' : z < 1.05 ? '4' : '5';
    return `<div class="pwr-bar zcol-${c}" style="height:${Math.round((s.watts / max) * 100)}%; flex:${(s.min / totalMin).toFixed(3)}" title="${t('ui.powerBar', { min: s.min, watts: s.watts, pct: Math.round(z * 100) })}"><span>${s.watts}</span></div>`;
  }).join('');
  return `<div class="block"><h4>${t('ui.power')}</h4><div class="pwr">${bars}</div><div class="pwr-ftp">${t('ui.ftpNote', { ftp })}</div></div>`;
}

// Read-only packing checklist driven by the per-sport preset configured in Settings.
// ---- compact bento card (Home/Week list) ------------------------------------

/** The proof badges on a session: ✓ for Strava, a pin for a gym check-in,
 *  and "Not counted" when a finished session earned nothing (the detail says why). */
export function proofBadges(w, workouts) {
  const out = [];
  if (w.completed && proofOf(w) === 'health') out.push(`<span class="proof-badge is-app" title="${t('health.proof')}" aria-label="${t('health.proof')}">${svg('check')}</span>`);
  if (w.completed && proofOf(w) === 'strava') out.push(`<span class="proof-badge is-strava" title="${t('xp.verified')}" aria-label="${t('xp.verified')}">${svg('check')}</span>`);
  if (w.gymCheckin) out.push(`<span class="proof-badge is-checkin" title="${t('xp.checkin')}" aria-label="${t('xp.checkin')}">${svg('pin')}</span>`);
  if (w.completed && workouts) {
    const st = xpStatus(w, workouts);
    if (st.reason && st.reason !== 'cap') out.push(`<span class="tag not-counted" title="${esc(t(`xp.reason.${st.reason}`))}">${t('xp.notCounted')}</span>`);
  }
  return out.join('');
}

export function sessionCard(w, units, { isNext = false, workouts = null } = {}) {
  const d = DISCIPLINES[w.type] || DISCIPLINES.other;
  const km = w.metrics?.distanceKm;
  const stat = (ico, value, label) => `<div class="jh-stat"><span class="jh-stat-ico">${svg(ico)}</span><b>${value}</b><small>${label}</small></div>`;
  return `<article class="jr-card sp-${SPORT_TAG[w.type] || 'other'}${w.completed ? ' completed' : ''}${isNext ? ' is-next' : ''}" data-action="open-workout" data-id="${esc(w.id)}" role="button" tabindex="0">
    <div class="jh-top">
      <span class="jh-tag sp-${SPORT_TAG[w.type] || 'other'}">${svg(w.type)} ${esc(d.label)}</span>
      ${proofBadges(w, workouts)}${isNext ? `<span class="tag next">${t('ui.next')}</span>` : ''}
      <span class="jh-state">${w.completed ? `${svg('check')} ${t('ui.done')}` : esc(INTENSITIES[w.intensity] || '')}</span>
    </div>
    <h3 class="jr-card-title">${esc(planTitle(w.title))}</h3>
    <div class="jh-stats">
      ${w.faded ? '' : stat('clock', `${minsOf(w)}`, 'min')}
      ${km ? stat('route', fmtNum(km, { maximumFractionDigits: 1 }), units === 'imperial' ? 'mi' : 'km') : ''}
      ${w.hr_zone ? stat('heart', `Z${Math.max(1, Math.min(5, parseInt(w.hr_zone) || 1))}`, t('ui.hrZone')) : ''}
      ${w.faded ? '' : stat('flame', `${kcalEst(w)}`, 'kcal')}
    </div>
    ${bentoXp(w, workouts)}
  </article>`;
}

// a finished session's XP on its card: the boosted number, the base under it
function bentoXp(w, workouts) {
  const b = workouts ? sessionXp(w, workouts) : null;
  if (!b) return '';
  const split = splitText(b);
  return `<p class="bento-xp"><b class="data-num">+${fmtNum(b.total)} XP</b>${split ? `<small>${esc(split)}</small>` : ''}</p>`;
}

// ---- expanded detail (modal) ------------------------------------------------

export function renderWorkoutDetail(w, units, ctx) {
  const ftp = ctx?.settings?.ftp || 250;
  const detail = w.type === 'bike' ? (powerChart(w, ftp) || structuredBlocks(w)) : structuredBlocks(w);
  const segs = segmentBar(w.segments);
  const logger = hasLogger(w) ? renderLogger(w, ctx?.workouts || []) : '';
  const actuals = w.faded ? `<section class="wd-panel"><p class="wd-tip">${svg('clock')}<span>${esc(t('privacy.faded'))}</span></p></section>`
    : w.strava_activity_id || w.kept ? actualsPanel(w, units) : logger ? '' : actualEntry(w);   // the logger is the gym's own result
  // the logger's session bar goes first so it can stick to the top of the sheet
  const [bar, exercises] = logger ? logger.split('<!--gl-split-->') : ['', ''];
  return `${bar}
    ${dialogue({ text: sessionLine(w), cls: 'coach-say', type: true })}
    ${sessionPanel(w, units)}
    ${rewardPanel(w, ctx?.workouts)}
    ${afterCard([w])}
    ${detail}
    ${segs ? `<div class="block">${segs}</div>` : ''}
    ${exercises}
    ${actuals}
    ${w.completed ? '' : packingPanel(w, ctx?.settings)}
    ${w.completed && !w.faded && (w.strava_activity_id || w.source === 'strava')
      ? `<button class="btn primary block" data-action="share-card" data-id="${esc(w.id)}">${svg('upload')} ${t('ui.shareCard')}</button>` : ''}
    <div class="card-foot">
      ${w.kept ? '' : `<button class="btn tiny ghost" data-action="edit" data-id="${esc(w.id)}">${svg('edit')} ${t('ui.edit')}</button>
      <button class="btn tiny ghost" data-action="duplicate" data-id="${esc(w.id)}">${svg('copy')} ${t('ui.duplicate')}</button>`}
      <button class="btn tiny ghost danger" data-action="delete" data-id="${esc(w.id)}">${svg('trash')} ${t('ui.delete')}</button>
    </div>`;
}

// ---- shared pixel components -------------------------------------------------

/** Segmented meter: `segments` cells, filled in proportion to frac (0..1+).
 *  `key` names the meter across renders so motion.js can light only the
 *  segments that are new since it was last on screen. */
export function meter(frac, { segments = 10, cls = '', label = '', key = '' } = {}) {
  const f = Math.max(0, Number(frac) || 0);
  const on = Math.min(segments, Math.round(Math.min(1, f) * segments));
  const cells = Array.from({ length: segments }, (_, i) => `<i${i < on ? ' class="on"' : ''}></i>`).join('');
  const k = key ? ` data-meter-key="${esc(key)}"` : '';
  return `<div class="meter ${f > 1 ? 'over' : ''} ${cls}"${k} role="img" aria-label="${esc(label || `${Math.round(f * 100)}%`)}">${cells}</div>`;
}

/** The coach's face at 32px (his portrait, or the whistle icon until art exists). */
export function coachMini() {
  return COACH.portrait
    ? `<img class="coach-mini" src="${esc(COACH.portrait)}" alt="" width="32" height="32">`
    : `<span class="coach-mini">${svg('coach')}</span>`;
}

/** Dialogue box: the coach (or another speaker) saying one thing.
 *  `type: true` marks the line for a typewriter reveal (see effects.typeLines). */
export function dialogue({ who = COACH.name, icon = 'coach', text = '', body = '', cls = '', portrait = who === COACH.name ? COACH.portrait : null, type = false } = {}) {
  const frames = portrait === COACH.portrait
    ? `${COACH.blink ? ` data-blink="${esc(COACH.blink)}"` : ''}${COACH.talk ? ` data-talk="${esc(COACH.talk)}"` : ''}` : '';
  const pic = portrait ? `<img class="dlg-portrait" src="${esc(portrait)}" alt="" width="64" height="64"${frames}>` : '';
  return `<section class="dlg ${portrait ? 'has-portrait' : ''} ${cls}">${pic}
    <div><div class="dlg-who">${portrait ? '' : svg(icon)}${esc(who)}</div>
    ${text ? `<p class="coach-line"${type ? ' data-type' : ''}>${esc(text)}</p>` : ''}${body}</div></section>`;
}

// ---- HOME (today's snapshot: rings → insight → focus) ------------------------

export function eventBanner(ctx) {
  const evs = (ctx.settings?.events || []).filter((e) => e.date && e.date >= ctx.today)
    .sort((a, b) => a.date.localeCompare(b.date));
  if (!evs.length) return '';
  // one text span, so the flex row doesn't split the sentence into columns
  if (evs[0].date === ctx.today) return `<div class="race-banner is-today">${svg('flag')}<span>${t('ui.raceDayBanner', { title: `<b>${esc(evs[0].title)}</b>` })}</span></div>`;
  return `<div class="race-banner">${svg('flag')}<span>${t('ui.nextEvent', { title: `<b>${esc(evs[0].title)}</b>`, date: esc(shortLabel(evs[0].date)) })}</span></div>`;
}

// Home, loudest first: today's session is the one primary thing. The week's
// goals sit in one compact strip (tap to open), quests fold to one line once
// they're cleared, and the AI coach offer is a quiet row at the end.
export function renderHome(ctx) {
  const sel = ctx.ui?.homeDay || ctx.today;
  return `<div class="jh">`
    + homeDateHeader(ctx)
    + journalWeek(ctx, sel)
    + (ctx.guideNext ? `<p class="jh-next">${svg('lock')}<span>${esc(ctx.guideNext)}</span></p>` : '')
    + journalWorkout(ctx, sel)
    + afterCard(ctx.workouts.filter((w) => w.date === sel).sort(sortSessions))
    + homeChestCard({ skipOf: sel })
    + journalProgress(ctx)
    + questsPanel(ctx)
    + (sel === ctx.today ? tomorrowGlance(ctx) : '')
    + `</div>`;
}

// ---- the Journal (the training plan, docs/JOURNAL.md) ---------------------------
// Seven beige day tokens for this week, the chosen day's session as a quest card,
// and the week's sessions against the goal on a forest-green track.

const SPORT_TAG = { bike: 'bike', run: 'run', gym: 'gym', swim: 'swim', brick: 'bike' };

/** This week, Monday to Sunday: tap a day to see its session. */
function journalWeek(ctx, sel) {
  const ws = mondayOf(ctx.today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  return `<nav class="jh-week" aria-label="${esc(t('ui.thisWeek'))}">${days.map((iso) => {
    const d = parseISO(iso);
    const done = ctx.workouts.some((w) => w.date === iso && w.completed);
    const day = ctx.workouts.filter((w) => w.date === iso).sort(sortSessions);
    const planned = day.length > 0;
    const rest = dayKind(iso, ctx.workouts, ctx.today) === 'rest';   // a planned rest day wears a moon; once it's over, a tick
    // the flap under the token: the day's sports, the first still to do in front
    const sports = [...new Set([...day.filter((w) => !w.completed), ...day.filter((w) => w.completed)].map((w) => SPORT_TAG[w.type]).filter(Boolean))].slice(0, 2);
    const cls = `${iso === sel ? ' is-on' : ''}${iso === ctx.today ? ' is-today' : ''}${done ? ' is-done' : ''}${planned ? ' has-plan' : ''}${rest ? ' is-restday' : ''}`;
    const label = `${capFirst(fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' }))}${done ? `, ${t('ui.done')}` : ''}${rest ? `, ${t('ui.restDay')}` : ''}${iso === ctx.today ? `, ${t('ui.today')}` : ''}`;
    const flap = sports.length ? `<span class="jh-flap sp-${sports[0]}${sports.length > 1 ? ' is-two' : ''}" aria-hidden="true">${sports.map((s) => svg(`g-${s}`)).join('')}</span>`
      : rest ? `<span class="jh-flap is-rest" aria-hidden="true">${svg('moon')}</span>` : '';
    return `<div class="jh-dwrap">${flap}<button class="jh-day${cls}" data-action="jr-pick-day" data-date="${esc(iso)}" aria-pressed="${iso === sel}" aria-label="${esc(label)}">
      <small>${esc(fmtDate(d, { weekday: 'short' }).replace('.', ''))}</small><b class="data-num">${d.getDate()}</b>
      ${done || (rest && iso < ctx.today) ? `<i class="jh-check" aria-hidden="true">${svg('check')}</i>` : ''}</button></div>`;
  }).join('')}</nav>`;
}

/** The chosen day's session: sport tag, title and targets, and Start. */
function journalWorkout(ctx, iso) {
  const { workouts, units } = ctx;
  const sessions = workouts.filter((w) => w.date === iso).sort(sortSessions);
  if (!sessions.length) {
    const next = nextSession(workouts, iso);
    const past = iso < ctx.today;
    const add = `<button class="jh-go is-quiet" data-action="open-editor-new" data-date="${esc(iso)}">${svg('plus')} ${t('ui.addSession')}</button>`;
    const nextLine = next && !past ? `<p class="jh-nextup">${svg('calendar')}<span>${esc(t('ui.nextUpLine', { title: planTitle(next.title), date: shortLabel(next.date) }))}</span></p>` : '';
    // a planned rest day is part of the plan: it's done well, not a gap
    if (dayKind(iso, workouts, ctx.today) === 'rest') {
      return `<section class="jh-card is-rest">
        <div class="jh-top"><span class="jh-tag">${svg('moon')} ${t('ui.restDay')}</span><span class="jh-state">${svg('check')} ${t('jh.restOk')}</span></div>
        <h3 class="jh-title">${t(past ? 'jh.restPast' : 'jh.restTitle')}</h3>
        <p class="jh-sub">${t(past ? 'jh.restPastSub' : 'jh.restSub')}</p>
        ${nextLine}${past ? '' : add}
      </section>`;
    }
    return `<section class="jh-card is-free">
      <div class="jh-top"><span class="jh-tag">${svg('calendar')} ${t('jh.free')}</span></div>
      <h3 class="jh-title">${t(past ? 'jh.freePast' : 'jh.freeTitle')}</h3>
      ${past ? '' : `<p class="jh-sub">${t(iso === ctx.today ? 'jh.freeToday' : 'jh.freeLater')}</p>`}
      ${nextLine}${add}
    </section>`;
  }
  const w = sessions.find((x) => !x.completed) || sessions[sessions.length - 1];
  const d = DISCIPLINES[w.type] || DISCIPLINES.other;
  const km = w.metrics?.distanceKm;
  const pace = w.completed ? '' : paceHint(w.type, w.intensity);   // the target pace is for before, not after
  const stat = (ico, value, label) => `<div class="jh-stat"><span class="jh-stat-ico">${svg(ico)}</span><b>${value}</b><small>${label}</small></div>`;
  const others = sessions.filter((x) => x !== w);
  return `<section class="jh-card">
      <div class="jh-top">
        <span class="jh-tag sp-${SPORT_TAG[w.type] || 'other'}">${svg(w.type)} ${esc(d.label)}</span>
        ${proofBadges(w, workouts)}
        <span class="jh-state">${w.completed ? `${svg('check')} ${t('ui.done')}` : esc(INTENSITIES[w.intensity] || '')}</span></div>
      <h3 class="jh-title">${esc(planTitle(w.title))}${w.faded ? '' : ` <span class="jh-min">— ${t('ui.minLong', { n: minsOf(w) })}</span>`}</h3>
      <div class="jh-stats">
        ${w.faded ? '' : stat('clock', `${minsOf(w)}`, 'min')}
        ${km ? stat('route', fmtNum(km, { maximumFractionDigits: 1 }), units === 'imperial' ? 'mi' : 'km') : ''}
        ${w.hr_zone ? stat('heart', `Z${Math.max(1, Math.min(5, parseInt(w.hr_zone) || 1))}`, t('ui.hrZone')) : ''}
        ${w.faded ? '' : stat('flame', `${kcalEst(w)}`, 'kcal')}
      </div>
      ${pace ? `<p class="jh-sub">${svg('spark')} ${esc(pace)}</p>` : ''}
      <button class="jh-go" data-action="open-workout" data-id="${esc(w.id)}"><h3 class="sr">${esc(planTitle(w.title))}</h3>${w.completed ? t('ui.viewSession') : `${svg('play')} ${t('ui.startWorkout')}`}</button>
    </section>`
    + others.map((x) => `<button class="jh-also sp-${SPORT_TAG[x.type] || 'other'}" data-action="open-workout" data-id="${esc(x.id)}"><span class="jh-also-ico">${svg(x.type)}</span><span class="jh-also-t"><b>${esc(planTitle(x.title))}</b><small>${esc([(DISCIPLINES[x.type] || DISCIPLINES.other).label, x.faded || !minsOf(x) ? '' : `${minsOf(x)} min`].filter(Boolean).join(' · '))}</small></span>${x.completed ? `<span class="jh-also-ok" aria-label="${t('ui.done')}">${svg('check')}</span>` : `<span class="jh-also-go" aria-hidden="true">${svg('chevron')}</span>`}</button>`).join('');
}

/** This week's sessions against the goal, with the goal editor and the season path. */
function journalProgress(ctx) {
  const ws = mondayOf(ctx.today);
  const s = weekGoalState(ctx, ws);
  const frac = Math.max(0, Math.min(1, s.fracs.sessions));
  return `<section class="jh-prog" aria-label="${esc(t('ui.thisWeek'))}">
    <div class="jh-prog-top"><b>${t('ui.thisWeek')}</b><span>${t('ui.sessionsDone', { done: `<span class="data-num">${rollNum(s.sessions, 'goal-sessions')}</span>`, goal: `<span class="data-num">${esc(s.g.sessions)}</span>` })}</span></div>
    <div class="jh-track" role="progressbar" aria-valuemin="0" aria-valuemax="${esc(s.g.sessions)}" aria-valuenow="${s.sessions}" aria-label="${esc(t('ui.thisWeek'))}"><i style="width:${Math.round(frac * 100)}%"></i></div>
    <p class="jh-prog-note">${esc(insightText(ctx, ws))}</p>
    <div class="jh-prog-btns">
      <button class="btn tiny ghost" data-action="edit-goals">${svg('edit')} ${t('ui.editGoals')}</button>
      <button class="btn tiny ghost" data-action="open-season">${svg('route')} ${t('misc.seasonPath')}</button>
    </div>
  </section>`;
}

/** Daily quests: three per day, reset at local midnight. */
export function questsPanel(ctx) {
  const qs = ctx.quests || [];
  const done = qs.filter((q) => q.done).length;
  const verifiedToday = ctx.workouts.filter((w) => w.date === ctx.today && earnsXp(w)).length;
  const planned = ctx.workouts.filter((w) => w.date === ctx.today && w.source !== 'strava' && w.source !== 'health').length;
  const events = ctx.settings?.events || [];
  const line = dayLine({
    planned, verified: verifiedToday, questsDone: done, questsTotal: qs.length, streak: ctx.streaks?.current || 0,
    today: ctx.today,
    race: raceOn(ctx.workouts, events, ctx.today),
    raceTomorrow: raceOn(ctx.workouts, events, addDays(ctx.today, 1)),
  });
  // all cleared: the panel folds to one line (tap to see them again)
  if (qs.length && done === qs.length && !ctx.ui?.questsOpen) {
    const xp = qs.reduce((n, q) => n + (Number(q.xp) || 0), 0);
    return `<button class="dlg quests-panel q-folded" data-action="toggle-quests" aria-expanded="false">
      <span class="q-box" aria-hidden="true">${svg('check')}</span>
      <span class="q-fold-text"><b>${t('ui.questsCleared')}</b><small>${t('ui.questsClearedSub', { xp: fmtNum(xp), time: formatCountdown(msUntilReset()) })}</small></span>
      <span class="wk-sum-chev" aria-hidden="true">${svg('chevron')}</span></button>`;
  }
  const rows = qs.length
    ? `<ul class="q-list">${qs.map((q) => `<li class="q-row ${q.done ? 'done' : ''} ${ctx.freshQuests?.has(q.id) ? 'just-done' : ''}" data-quest="${esc(q.id)}">
        <span class="q-box" aria-hidden="true">${q.done ? svg('check') : ''}</span>
        <span class="q-text">${esc(q.text)}<span class="sr">${q.done ? t('ui.questDone') : ''}</span></span>
        <span class="q-xp">+${q.xp}</span></li>`).join('')}</ul>`
    : `<p class="q-empty">${t('ui.noQuests')}</p>`;
  return `<section class="dlg quests-panel" aria-label="${t('ui.dailyQuests')}">
    <div class="q-head"><h3><img class="ui3" src="icons/UI/journal/quests.webp" width="215" height="220" alt="" draggable="false"> ${t('ui.dailyQuests')}</h3>
      <span class="q-reset" data-quest-reset title="${t('ui.resetsAtMidnight')}">${t('ui.resetsIn', { time: formatCountdown(msUntilReset()) })}</span></div>
    ${rows}
    <div class="q-coach">${coachMini()}<p class="coach-line"><span class="dlg-who">${esc(COACH.name)}</span>${esc(line)}</p></div>
  </section>`;
}

// Bold date context header: "SATURDAY / Today, 11 July".
function homeDateHeader(ctx) {
  const d = parseISO(ctx.today);
  const weekday = capFirst(fmtDate(d, { weekday: 'long' }));
  const label = fmtDate(d, { day: 'numeric', month: 'short' });   // short: AI plan and Calendar share its row
  return `<div class="home-date"><small>${esc(t('ui.todayEyebrow', { weekday }))}</small><h2>${esc(label)}</h2>
    <span class="home-acts"><button class="btn jr-btn" data-action="ai-plan" aria-label="${t('nav.aiPlanAria')}">${svg('spark')}<span class="jr-label">${t('nav.aiPlan')}</span></button>
    <button class="btn jr-btn" data-action="tab" data-tab="journal" aria-label="${t('ui.openCalendar')}">${svg('calendar')}<span class="jr-label">${t('ui.calendar')}</span></button></span>${gelChip(undefined, { cls: 'on-home' })}</div>`;
}

// A scaled-down one-line preview of tomorrow — never more than today + tomorrow.
function tomorrowGlance(ctx) {
  const tmr = addDays(ctx.today, 1);
  const sessions = ctx.workouts.filter((w) => w.date === tmr).sort(sortSessions);
  let inner;
  let attrs;
  if (sessions.length) {
    const w = sessions[0];
    const d = DISCIPLINES[w.type] || DISCIPLINES.other;
    const extra = sessions.length > 1 ? ` <span class="tg-extra">+${sessions.length - 1}</span>` : '';
    inner = `<span class="sport-dot type-${esc(w.type)}"></span>
      <span class="tg-title">${esc(t('ui.tomorrowLine', { sport: d.label, title: planTitle(w.title) }))}${extra}</span>
      <span class="tg-min">${w.durationMin || 0}<small class="data-unit"> min</small></span>`;
    attrs = `data-action="open-workout" data-id="${esc(w.id)}"`;
  } else {
    const rest = dayKind(tmr, ctx.workouts, ctx.today) === 'rest';
    inner = `<span class="tg-ico">${svg(rest ? 'moon' : 'plus')}</span>
      <span class="tg-title tg-rest">${esc(t(rest ? 'ui.restDay' : 'jh.freeLaterShort'))}</span>`;
    attrs = `data-action="open-editor-new" data-date="${esc(tmr)}"`;
  }
  return `<h3 class="sec-title">${svg('calendar')} ${t('ui.tomorrow')}</h3>
    <section class="card tg-card" ${attrs} role="button" tabindex="0">${inner}</section>`;
}

// Weekly goal progress vs the three configured targets.
function weekGoalState(ctx, weekStartIso) {
  const g = ctx.settings?.goals || { sessions: 5, km: 50, hours: 8 };
  const end = addDays(weekStartIso, 6);
  const inWeek = ctx.workouts.filter((w) => w.completed && w.date >= weekStartIso && w.date <= end);
  const km = inWeek.reduce((a, w) => a + (Number(w.metrics?.distanceKm) || 0), 0);
  const hours = weekHours(ctx.workouts, weekStartIso);
  const frac = (v, goal) => (goal > 0 ? v / goal : 1);
  return {
    g, sessions: inWeek.length, km, hours,
    fracs: { sessions: frac(inWeek.length, g.sessions), km: frac(km, g.km), hours: frac(hours, g.hours) },
  };
}

// One understated sentence pointing at the goal that needs the most work.
function insightText(ctx, weekStartIso) {
  const s = weekGoalState(ctx, weekStartIso);
  const entries = Object.entries(s.fracs).sort((a, b) => a[1] - b[1]);
  const [worst, frac] = entries[0];
  if (frac >= 1) return t('ui.insightPerfect');
  if (worst === 'km') return t('ui.insightKm', { n: Math.max(1, Math.ceil(s.g.km - s.km)) });
  if (worst === 'hours') return t('ui.insightHours', { n: fmtNum(Math.max(0.5, (s.g.hours - s.hours)), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) });
  const n = Math.max(1, s.g.sessions - s.sessions);
  return t('ui.insightSessions', { n });
}


// ---- JOURNAL (Mon–Fri chronological list, today spot-lit) ---------------------

export function renderJournal(ctx, selectedIso) {
  const { workouts, units, today } = ctx;
  const anchor = selectedIso || today;
  const ws = mondayOf(anchor);
  const monthLabel = capFirst(fmtDate(parseISO(ws), { month: 'long', year: 'numeric' }));

  // Full Monday→Sunday rows; the row matching today's calendar date gets an
  // explicit high-contrast focus block.
  const rows = Array.from({ length: 7 }, (_, i) => {
    const iso = addDays(ws, i);
    const isToday = iso === today;
    const sessions = workouts.filter((w) => w.date === iso).sort(sortSessions);
    const cards = sessions.length
      ? sessions.map((w) => sessionCard(w, units, { isNext: false, workouts })).join('')
      : `<div class="rest-day${dayKind(iso, workouts, today) === 'rest' ? ' is-planned' : ''}"><span>${dayKind(iso, workouts, today) === 'rest' ? `${svg(iso < today ? 'check' : 'moon')} ${t('ui.restDay')}` : `${svg('calendar')} ${t(iso < today ? 'jh.freePast' : 'jh.freeLaterShort')}`}</span><button class="jr-add" data-action="open-editor-new" data-date="${esc(iso)}">${svg('plus')} ${t('ui.addSession')}</button></div>`;
    return `<div class="jr-row ${isToday ? 'is-today' : ''}">
      <div class="jr-row-head"><b>${esc(weekdayName(iso))}</b><span>${esc(shortLabel(iso))}</span>${isToday ? `<span class="jr-today">${t('ui.today')}</span>` : ''}${sessions.length ? `<button class="jr-add-mini" data-action="open-editor-new" data-date="${esc(iso)}" aria-label="${esc(t('ui.addSession'))}">${svg('plus')}</button>` : ''}</div>
      ${cards}
    </div>`;
  }).join('');

  return `<div class="jh jr">
    <div class="jr-head"><h2>${t('ui.calendar')}</h2><span class="jr-month">${esc(monthLabel)}</span></div>
    <div class="jr-strip">
      <button class="jr-week-nav prev" data-action="jr-week" data-dir="-1" aria-label="${t('ui.prevWeek')}">${svg('chevron')}</button>
      <span class="jr-range">${esc(shortLabel(ws))} – ${esc(shortLabel(addDays(ws, 6)))}</span>
      <button class="jr-week-nav" data-action="jr-week" data-dir="1" aria-label="${t('ui.nextWeek')}">${svg('chevron')}</button>
    </div>
    ${rows}</div>`;
}

// ---- PROGRESS ---------------------------------------------------------------

export function renderProgress(ctx) {
  const { workouts, stats, streaks, today, units, settings } = ctx;
  return [
    `<div class="day-header"><h2>${t('ui.profile')}</h2></div>`,
    totalsStrip(stats, streaks, units),
    sportLeveling(ctx),
    loadPanel(workouts, today),
    weeklyVolumeChart(workouts, today),
    disciplineBreakdown(stats),
    bodyMetricsPanel(settings, today),
    streakHeatmap(workouts, today, streaks),
    badgeWall(ctx.unlockedBadges),
    referenceCards(),
  ].join('');
}

// Training load + acute:chronic workload ratio (with the injury guardrail).
function loadPanel(workouts, today) {
  const a = acwr(workouts, today);
  const rv = runVolumeJump(workouts, today);
  const zoneLabel = t(`ui.zone.${a.zone}`);
  const rvLine = rv.gone || a.gone ? t('jh.loadGone') : rv.pctChange == null ? t('ui.noRunLastWeek')
    : t('ui.runVolume', { pct: `${rv.pctChange >= 0 ? '+' : ''}${rv.pctChange}`, last: rv.lastKm, now: rv.thisKm });
  return `<section class="card">
    <h3>${t('ui.trainingLoad')}</h3>
    <div class="load-grid">
      <div class="load-cell"><small>${t('ui.acute')}</small><b>${a.acute}</b></div>
      <div class="load-cell"><small>${t('ui.chronic')}</small><b>${a.chronicWeekly}</b></div>
      <div class="load-cell acwr-${a.zone}"><small>${t('ui.acwr')}</small><b>${a.ratio || '—'}</b></div>
    </div>
    <p class="muted small">${t('ui.acwrLine', { zone: `<b>${esc(zoneLabel)}</b>`, runLine: esc(rvLine) })}</p>
  </section>`;
}

function bodyMetricsPanel(settings, today) {
  const log = (settings?.bodyMetrics || []).slice().sort((x, y) => x.date.localeCompare(y.date));
  const latest = log[log.length - 1] || {};
  const spark = (key, color) => {
    const pts = log.filter((e) => e[key] != null);
    if (pts.length < 2) return '';
    const vals = pts.map((e) => Number(e[key]));
    const min = Math.min(...vals); const max = Math.max(...vals); const span = max - min || 1;
    const d = pts.map((e, i) => `${(i / (pts.length - 1)) * 100},${30 - ((Number(e[key]) - min) / span) * 28}`).join(' ');
    return `<svg class="spark" viewBox="0 0 100 30" preserveAspectRatio="none"><polyline points="${d}" fill="none" stroke="${color}" stroke-width="2"/></svg>`;
  };
  const row = (label, key, unit, color) =>
    `<div class="metric-row"><span>${label}</span>${spark(key, color)}<b>${latest[key] != null ? latest[key] + unit : '–'}</b></div>`;
  return `<section class="card">
    <h3>${t('ui.bodyMetrics')}</h3>
    <div class="metrics">
      ${row(t('ui.weight'), 'weight', ' kg', 'var(--c-bike)')}
      ${row(t('ui.restingHr'), 'rhr', ' bpm', 'var(--c-run)')}
      ${row(t('ui.sleep'), 'sleep', ' h', 'var(--c-swim)')}
    </div>
    <form class="metric-log" data-action="log-metric" data-date="${esc(today)}">
      <input type="number" step="0.1" name="weight" placeholder="${t('ui.phKg')}" aria-label="${t('ui.ariaWeight')}">
      <input type="number" step="1" name="rhr" placeholder="${t('ui.phRhr')}" aria-label="${t('ui.ariaRhr')}">
      <input type="number" step="0.1" name="sleep" placeholder="${t('ui.phSleep')}" aria-label="${t('ui.ariaSleep')}">
      <button type="submit" class="btn tiny">${t('ui.logToday')}</button>
    </form>
  </section>`;
}

function weeklyVolumeChart(workouts, today) {
  // Last 8 ISO weeks (Monday-anchored) of completed minutes.
  const weeks = [];
  let monday = mondayOf(today);
  for (let i = 7; i >= 0; i--) weeks.push(addDays(monday, -7 * i));
  const data = weeks.map((wkStart) => {
    const wkEnd = addDays(wkStart, 6);
    const mins = workouts.filter((w) => w.completed && w.date >= wkStart && w.date <= wkEnd)
      .reduce((a, w) => a + (w.durationMin || 0), 0);
    return { wkStart, hours: mins / 60 };
  });
  const max = Math.max(1, ...data.map((d) => d.hours));
  const bars = data.map((d) => {
    const h = Math.round((d.hours / max) * 100);
    return `<div class="vbar"><div class="vbar-fill" style="height:${h}%" title="${d.hours.toFixed(1)} h"></div><span>${d.wkStart.slice(5).replace('-', '/')}</span></div>`;
  }).join('');
  return `<section class="card"><h3>${t('ui.weeklyVolume')}</h3><div class="vchart">${bars}</div><p class="muted small">${t('ui.weeklyVolumeNote')}</p></section>`;
}

function disciplineBreakdown(stats) {
  const order = ['run', 'bike', 'swim', 'gym', 'brick', 'mobility', 'other'];
  const entries = order
    .map((type) => ({ type, min: stats.minutesByType[type] || 0 }))
    .filter((e) => e.min > 0);
  const total = entries.reduce((a, e) => a + e.min, 0) || 1;
  const rows = entries.map((e) => {
    const d = DISCIPLINES[e.type];
    const pct = Math.round((e.min / total) * 100);
    return `<div class="disc-row"><span class="disc-label">${svg(e.type)} ${d.label}</span>
      <div class="disc-bar"><div class="disc-fill type-${e.type}" style="width:${pct}%"></div></div>
      <span class="disc-val">${fmtNum(e.min / 60, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} h</span></div>`;
  }).join('');
  return `<section class="card"><h3>${t('ui.disciplineBreakdown')}</h3>${rows || `<p class="muted">${t('ui.noSplit')}</p>`}</section>`;
}

function streakHeatmap(workouts, today, streaks) {
  // 16-week calendar grid ending this week.
  const start = addDays(mondayOf(today), -7 * 15);
  const done = streaks.activeDates;
  let cells = '';
  for (let i = 0; i < 7; i++) {
    for (let wk = 0; wk < 16; wk++) {
      const iso = addDays(addDays(start, wk * 7), i);
      const isFuture = diffDays(iso, today) > 0;
      const lvl = done.has(iso) ? 'on' : (isFuture ? 'future' : 'off');
      cells += `<i class="heat ${lvl}" title="${shortLabel(iso)}${done.has(iso) ? t('ui.heatDone') : ''}"></i>`;
    }
  }
  return `<section class="card"><h3>${t('ui.consistency')}</h3>
    <p class="muted small">${t('ui.consistencyLine', { current: streaks.current, longest: streaks.longest })}</p>
    <div class="heatmap" style="grid-template-columns:repeat(16,1fr)">${cells}</div></section>`;
}

export function badgeWall(unlocked) {
  const set = new Set(unlocked);
  const tiles = BADGES.map((b) => {
    const on = set.has(b.id);
    return `<div class="badge ${on ? 'unlocked' : 'locked'}" title="${esc(b.desc)}">
      <div class="badge-ico">${svg(on ? b.icon : 'lock')}</div>
      <div class="badge-name">${esc(b.name)}</div>
      <div class="badge-desc">${esc(b.desc)}</div></div>`;
  }).join('');
  return `<section class="card"><h3>${t('ui.badges')} <span class="muted">(${unlocked.length}/${BADGES.length})</span></h3>
    <div class="badge-wall">${tiles}</div></section>`;
}

function referenceCards() {
  const paces = PACE_REFERENCE.map((p) =>
    `<li><span class="dot seg-${p.kind}"></span><b>${esc(planWord(p.label))}</b><span>${esc(planWord(p.value))}</span></li>`).join('');
  const principles = PLAN_PRINCIPLES.map((p) => `<li>${esc(planWord(p))}</li>`).join('');
  return `
    <section class="card"><h3>${esc(t('ui.paceRef'))}</h3><ul class="ref-list">${paces}</ul></section>
    <section class="card"><h3>${t('ui.planPrinciples')}</h3><ul class="principles">${principles}</ul></section>`;
}

// ---- lifetime totals (proper) ----------------------------------------------

export function totalsStrip(stats, streaks, units) {
  const totalKm = Object.values(stats.kmByType).reduce((a, b) => a + b, 0);
  const cells = [
    [t('ui.totals.level'), stats.level],
    [t('ui.totals.totalXp'), fmtNum(stats.totalXp)],
    [t('ui.totals.sessions'), stats.completedCount],
    [t('ui.totals.hours'), fmtNum(stats.totalHours, { minimumFractionDigits: 1, maximumFractionDigits: 1 })],
    [t('ui.totals.distance'), fmtKm(totalKm, units) || '0 km'],
    [t('ui.totals.bestStreak'), t('ui.daysShort', { n: streaks.longest })],
  ].map(([k, v]) => `<div class="total"><small>${k}</small><b>${v}</b></div>`).join('');
  return `<section class="card totals"><div class="total-grid">${cells}</div></section>`;
}

// ---- helpers ----------------------------------------------------------------

export function sortSessions(a, b) {
  const order = { gym: 0, swim: 1, run: 2, bike: 3, brick: 1, mobility: 4, other: 5 };
  return (order[a.type] ?? 9) - (order[b.type] ?? 9);
}

export function mondayOf(iso) {
  const dow = (parseISO(iso).getDay() + 6) % 7;
  return addDays(iso, -dow);
}

function nextSession(workouts, today) {
  return workouts.filter((w) => w.date > today).sort((a, b) => a.date.localeCompare(b.date))[0] || null;
}

export function raceBanner(today) {
  const upcoming = RACES.filter((r) => diffDays(r.date, today) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  if (!upcoming) return '';
  const days = diffDays(upcoming.date, today);
  return `<div class="race-banner">${svg('flag')} ${t('ui.raceIn', { title: `<b>${esc(planTitle(upcoming.title))}</b>`, n: days })} <span class="muted">· ${shortLabel(upcoming.date)}</span></div>`;
}
