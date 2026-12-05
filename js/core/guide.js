// guide.js: the first-run guide (docs/GUIDE.md). Pure: what's open to a player, what opens next, and which coach
// intros are still to show. No DOM; js/app/guide-view.js draws it.
//
// A new player gets one thing at a time, so the app doesn't land on them all at once:
//   journal   from the start          the plan, the week, logging a workout
//   chests    after the first workout reward chests, XP and levels
//   base      level 2                 your base and its builders
//   shop      level 3                 the shop and the wardrobe
//   clubs     level 4                 chat and clubs
//   siege     in a club               the Siege, the club against a boss (PvE)
//   war       after a Siege board     Club Wars, club against club (PvP)
//   ranked    level 6                 Ranked, the 1v1 duels in the stadium
// Someone who was already playing before the guide came in (level 6 or 10 workouts when it first looks) is a veteran:
// everything is open to them and they only get each intro once, the first time they go in.
//
// Its state lives in the player's settings as `guide`: { v, veteran, seen: { id: 1 }, told: { id: 1 }, siegePlayed }.

export const GUIDE_STEPS = [
  { id: 'journal', need: {} },
  { id: 'chests', need: { workouts: 1 } },
  { id: 'base', need: { level: 2 }, tab: 'progress' },
  { id: 'shop', need: { level: 3 }, tab: 'shop' },
  { id: 'clubs', need: { level: 4 }, tab: 'chat' },
  { id: 'siege', need: { level: 4, club: true } },
  { id: 'war', need: { level: 4, club: true, siegePlayed: true } },
  { id: 'ranked', need: { level: 6 } },
];
const BY_ID = Object.fromEntries(GUIDE_STEPS.map((s) => [s.id, s]));
export const VETERAN = { level: 6, workouts: 10 };

/** The guide's state from settings, filled in. */
export const guideState = (raw) => ({ v: 1, veteran: false, seen: {}, told: {}, siegePlayed: false, ...(raw || {}),
  seen: { ...(raw?.seen || {}) }, told: { ...(raw?.told || {}) } });

/**
 * The player as the guide sees them: `level` (account), `workouts` (completed), `club` (in one). `g`: guideState.
 * The first time it's ever worked out, someone already well in is marked a veteran (start() below).
 */
export function isOpen(id, p, g) {
  const s = BY_ID[id];
  if (!s) return true;
  if (g?.veteran) return true;
  const n = s.need;
  if (n.level && (p.level || 1) < n.level) return false;
  if (n.workouts && (p.workouts || 0) < n.workouts) return false;
  if (n.club && !p.club) return false;
  if (n.siegePlayed && !g?.siegePlayed) return false;
  return true;
}

/** What still stands between the player and `id`: the first unmet need, as { kind, n }; null when it's open. */
export function blocker(id, p, g) {
  const s = BY_ID[id];
  if (!s || isOpen(id, p, g)) return null;
  const n = s.need;
  if (n.level && (p.level || 1) < n.level) return { kind: 'level', n: n.level };
  if (n.workouts && (p.workouts || 0) < n.workouts) return { kind: 'workouts', n: n.workouts };
  if (n.club && !p.club) return { kind: 'club' };
  return { kind: 'siege' };
}

/** The step a tab belongs to (null: always open). */
export const stepOfTab = (tab) => GUIDE_STEPS.find((s) => s.tab === tab)?.id || null;

/** The first time the guide looks at a player: a veteran when they were already playing. Returns the state to keep. */
export function start(raw, p) {
  if (raw?.v) return guideState(raw);
  const g = guideState(null);
  g.veteran = (p.level || 1) >= VETERAN.level || (p.workouts || 0) >= VETERAN.workouts;
  // the veteran already knows what's open: nothing is announced as new
  if (g.veteran) for (const s of GUIDE_STEPS) g.told[s.id] = 1;
  return g;
}

/** Steps open now that haven't been announced yet, in order (a toast each: "the shop is open"). */
export const newlyOpen = (p, g) => GUIDE_STEPS.filter((s) => s.id !== 'journal' && isOpen(s.id, p, g) && !g.told[s.id]).map((s) => s.id);

/** The next step still shut, for the "next up" hint: { id, blocker } or null. */
export function nextUp(p, g) {
  const s = GUIDE_STEPS.find((x) => !isOpen(x.id, p, g));
  return s ? { id: s.id, blocker: blocker(s.id, p, g) } : null;
}

/** Whether the coach's intro to `id` is still to show (it shows once, the first time the player goes in). */
export const wantsIntro = (id, g) => !g.seen[id];
