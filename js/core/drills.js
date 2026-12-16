// drills.js: training and recovering in the club (docs/DRILLS.md). Pure: no DOM, no clock of its own.
//
// A drill is a session on a machine in the club: tap the treadmill, pick a level, press Start, and your athlete runs
// it in real time. (The app's "workouts" are your real training; a drill is the game's.) It costs nothing and always
// finishes; finishing one opens the next level of that machine. A recovery machine is the same thing to rest in: your
// athlete sits or lies in it for its minutes. One thing at a time. (Stamina was taken out on 16 Dec.)
//
// What's kept (settings.drills):
//   { levels: { run: 3 },                   the highest level open on each machine
//     active: { kind, level, startedAt, endAt } | null,   the drill being run
//     recovering: { tool, startedAt, endAt } | null,
//     result: { kind, level, km, opened, at } | { tool, at } | null }   what to tell you next time you look

const MIN = 60e3;

/**
 * The machines and their levels. `km` and `min` are what the level says on the card; `min` is
 * also how long it takes (real minutes). `pace`: the level is
 * a time to beat, not just a distance. `clip`: what the athlete plays (js/core/wardrobe.js CLIPS).
 */
export const DRILLS = {
  run: {
    station: 'treadmill', room: 'run',
    levels: [
      { km: 1, min: 6, clip: 'run-slow' },
      { km: 3, min: 18, clip: 'run-slow' },
      { km: 5, min: 30, clip: 'run' },
      { km: 5, min: 25, clip: 'run', pace: true },
      { km: 8, min: 44, clip: 'run' },
      { km: 10, min: 55, clip: 'run' },
      { km: 5, min: 20, clip: 'run-fast', pace: true },
      { km: 15, min: 80, clip: 'run' },
      { km: 21.1, min: 110, clip: 'run' },
      { km: 42.2, min: 210, clip: 'run' },
    ],
  },
  // the pool: lengths in metres on the card (`unit`), swum with the club race's freestyle ('crawl', race-<body>-clips.glb)
  swim: {
    station: 'pool', room: 'pool', unit: 'm',
    levels: [
      { km: 0.2, min: 5, clip: 'crawl' },
      { km: 0.4, min: 10, clip: 'crawl' },
      { km: 0.75, min: 18, clip: 'crawl' },
      { km: 1, min: 22, clip: 'crawl' },
      { km: 1.5, min: 33, clip: 'crawl' },
      { km: 0.5, min: 9, clip: 'crawl', pace: true },
      { km: 2, min: 44, clip: 'crawl' },
      { km: 3, min: 65, clip: 'crawl' },
      { km: 3.8, min: 80, clip: 'crawl' },
      { km: 5, min: 105, clip: 'crawl' },
    ],
  },
  // your bike on the rollers: ridden on the 3D race bike ('ride': base-gl.js poses the rider on its pedals)
  bike: {
    station: 'smart-bike', room: 'bike',
    levels: [
      { km: 5, min: 12, clip: 'ride' },
      { km: 10, min: 24, clip: 'ride' },
      { km: 20, min: 45, clip: 'ride' },
      { km: 20, min: 38, clip: 'ride', pace: true },
      { km: 30, min: 65, clip: 'ride' },
      { km: 40, min: 85, clip: 'ride' },
      { km: 40, min: 70, clip: 'ride', pace: true },
      { km: 60, min: 125, clip: 'ride' },
      { km: 90, min: 180, clip: 'ride' },
      { km: 180, min: 360, clip: 'ride' },
    ],
  },
};
export const DRILL_KINDS = Object.keys(DRILLS);

/** Which machine starts which drill, by item id (js/core/placement.js). */
export const drillOfItem = (itemId) => DRILL_KINDS.find((k) => itemId === DRILLS[k].station || String(itemId).startsWith(`${DRILLS[k].station}-t`)) || null;

/**
 * Recovery machines, quickest first: `min` real minutes. `item`: the item that
 * starts it (null: not in the game yet).
 */
export const RECOVERY = {
  // every recovery machine of the base (item-levels.js 'machine'), in the order they unlock
  'massage-gun': { min: 5, item: 'massage-gun' },
  'ice-bath': { min: 10, item: 'ice-bath' },
  'hot-tub': { min: 15, item: 'hot-tub' },
  'massage-table': { min: 20, item: 'massage-table' },
  'compression-boots': { min: 25, item: 'boots' },
  sauna: { min: 30, item: 'sauna' },
  'float-pod': { min: 40, item: 'float-pod' },
  'contrast-plunge': { min: 45, item: 'contrast-plunge' },
  'hydro-treadmill': { min: 50, item: 'hydro-treadmill' },
  cryo: { min: 55, item: 'cryo' },
  hyperbaric: { min: 70, item: 'hyperbaric' },
  'antigrav-treadmill': { min: 80, item: 'antigrav-treadmill' },
};
export const recoveryOfItem = (itemId) => Object.keys(RECOVERY).find((k) => RECOVERY[k].item === itemId) || null;
/** The base items that are recovery machines. */
export const RECOVERY_ITEMS = Object.values(RECOVERY).map((r) => r.item).filter(Boolean);

export const emptyDrills = () => ({ levels: {}, active: null, recovering: null, result: null });

/** Saved drills, checked: anything broken goes back to empty. */
export function normaliseDrills(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const out = emptyDrills();
  for (const k of DRILL_KINDS) out.levels[k] = Math.max(1, Math.min(DRILLS[k].levels.length, Math.floor(Number(r.levels?.[k]) || 1)));
  const a = r.active;
  if (a && DRILLS[a.kind]?.levels[a.level - 1] && Number.isFinite(a.startedAt) && a.endAt > a.startedAt) out.active = { kind: a.kind, level: a.level, startedAt: a.startedAt, endAt: a.endAt };
  const c = r.recovering;
  if (c && RECOVERY[c.tool] && Number.isFinite(c.startedAt) && c.endAt > c.startedAt) out.recovering = { tool: c.tool, startedAt: c.startedAt, endAt: c.endAt };
  if (r.result && typeof r.result === 'object' && Number.isFinite(r.result.at)) out.result = { ...r.result };
  return out;
}

/** The highest level open on a machine (1 to begin with). */
export const levelOpen = (drills, kind) => Math.max(1, drills?.levels?.[kind] || 1);

/** A level's card: { level, km, min, pace, clip }. Null when there's no such level. */
export function drillLevel(kind, level) {
  const l = DRILLS[kind]?.levels[level - 1];
  return l ? { level, km: l.km, min: l.min, pace: !!l.pace, clip: l.clip } : null;
}

/** Start a drill: { drills }, or { error }: `busy` (a drill or a recovery is running), `locked` (the level isn't open). */
export function startDrill(drills, kind, level, { now }) {
  if (drills.active || drills.recovering) return { error: 'busy' };
  const l = drillLevel(kind, level);
  if (!l || level > levelOpen(drills, kind)) return { error: 'locked' };
  return { drills: { ...drills, result: null, active: { kind, level, startedAt: now, endAt: now + l.min * MIN } } };
}

/** A running drill at `now`: share (0 to 1) done, km covered, ms left, whether it's over. */
export function drillNow(active, now) {
  const at = Math.max(active.startedAt, Math.min(now, active.endAt));
  const share = (at - active.startedAt) / (active.endAt - active.startedAt);
  return { share, km: DRILLS[active.kind].levels[active.level - 1].km * share, left: Math.max(0, active.endAt - now), over: now >= active.endAt };
}
/** Stop a drill early: nothing opens. */
export const cancelDrill = (drills) => (drills.active ? { ...drills, active: null } : drills);

/** Get in a recovery machine: { drills }, or { error }: `busy`, `unknown`. */
export function startRecovery(drills, tool, { now }) {
  const r = RECOVERY[tool];
  if (!r) return { error: 'unknown' };
  if (drills.active || drills.recovering) return { error: 'busy' };
  return { drills: { ...drills, result: null, recovering: { tool, startedAt: now, endAt: now + r.min * MIN } } };
}
/** Get out early. */
export const cancelRecovery = (drills) => (drills.recovering ? { ...drills, recovering: null } : drills);

/** A running recovery at `now`: { share, left } (0 to 1 done, ms left). */
export function recoveryNow(rec, now) {
  const span = rec.endAt - rec.startedAt;
  return { share: Math.max(0, Math.min(1, (now - rec.startedAt) / span)), left: Math.max(0, rec.endAt - now) };
}

/** Close whatever has ended by `now`: a drill done opens the next level. What happened stays in `result` until `clearResult`. */
export function settle(drills, now) {
  let out = drills;
  if (out.active && now >= out.active.endAt) {
    const a = out.active; const open = levelOpen(out, a.kind);
    const next = Math.max(open, Math.min(DRILLS[a.kind].levels.length, a.level + 1));
    out = { ...out, active: null, levels: { ...out.levels, [a.kind]: next },
      result: { kind: a.kind, level: a.level, km: drillLevel(a.kind, a.level).km, opened: next > open ? next : null, at: a.endAt } };
  }
  if (out.recovering && now >= out.recovering.endAt) out = { ...out, recovering: null, result: { tool: out.recovering.tool, at: out.recovering.endAt } };
  return { drills: out, changed: out !== drills };
}

export const clearResult = (drills) => (drills.result ? { ...drills, result: null } : drills);
