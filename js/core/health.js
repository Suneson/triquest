// health.js: workouts from Apple Health and Health Connect, made ready for the server (0085 health_import). Pure.
// The server checks the same limits again (health_rules()).

export const HEALTH = { days: 7, minSec: 300, maxSec: 86400, perCall: 60, maxKmh: { run: 24, bike: 60, swim: 7.5 } };

const TYPES = [
  [/swim/i, 'swim'], [/cycling|biking|bike/i, 'bike'], [/run/i, 'run'],
  [/strength|weight|crosstraining|highintensity|calisthenics|coretraining/i, 'gym'],
  [/yoga|pilates|flexib|stretch|cooldown|mindandbody|taichi/i, 'mobility'],
];
/** Our sport for the phone's workout type. */
export const healthType = (raw) => (TYPES.find(([re]) => re.test(String(raw || '').replace(/[^a-z]/gi, ''))) || [0, 'other'])[1];

const pad = (n) => String(n).padStart(2, '0');
/** The player's own day of a moment, 'YYYY-MM-DD'. */
export const localDay = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

// Strava writes its activities into the phone's health app too. Those come straight from Strava, or not at all.
const isStrava = (w) => /strava/i.test(`${w.sourceId || ''} ${w.sourceName || ''}`);
const yes = (v) => v === true || v === 1 || /^(1|true|yes)$/i.test(String(v ?? ''));
/** Typed in by hand, not recorded. */
const typed = (w) => Object.entries(w.metadata || {}).some(([k, v]) => /userentered/i.test(k) && yes(v) || /recordingmethod/i.test(k) && /manual|^3$/i.test(String(v)));

/** One workout of the plugin as a row to send, or null when it can't count. */
export function healthRow(w, now = Date.now()) {
  const t0 = Date.parse(w?.startDate); const t1 = Date.parse(w?.endDate);
  if (!w?.platformId || !Number.isFinite(t0) || !Number.isFinite(t1) || t1 <= t0 || isStrava(w) || typed(w)) return null;
  if (t0 < now - HEALTH.days * 864e5 || t1 > now + 3e5) return null;
  const type = healthType(w.workoutType);
  const sec = Math.min(Number(w.duration) > 0 ? Number(w.duration) : (t1 - t0) / 1000, (t1 - t0) / 1000);
  const m = Math.max(0, Number(w.totalDistance) || 0);
  if (sec < HEALTH.minSec || sec > HEALTH.maxSec) return null;
  if (HEALTH.maxKmh[type] && m / 1000 / (sec / 3600) > HEALTH.maxKmh[type]) return null;
  return { id: String(w.platformId), type, start: new Date(t0).toISOString(), end: new Date(t1).toISOString(), date: localDay(t0),
    sec: Math.round(sec), m: Math.round(m), ...(Number(w.totalEnergyBurned) > 0 ? { kcal: Math.round(w.totalEnergyBurned) } : {}) };
}

/** Everything worth sending, oldest first, without what was sent before. */
export const healthRows = (list, sent = [], now = Date.now()) => (list || []).map((w) => healthRow(w, now))
  .filter((r) => r && !sent.includes(r.id)).sort((a, b) => a.start.localeCompare(b.start)).slice(0, HEALTH.perCall);
