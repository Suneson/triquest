// club-visit-state.js: looking round another club (0083_club_base.sql club_visit), and the list of clubs you saved.
//
// While a visit is on, the club room on the stage is theirs: its floor, its things, where its people last were. You can
// only look: nothing is moved, opened or said there, and they don't see you.

import { client, currentUser } from './auth.js';
import { SYNC_ENABLED } from './config.js';
import { isDemo, demoClubList, demoClubVisit, demoChallenges } from './demo.js';

let visit = null;
const listeners = new Set();
export const onClubVisit = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = () => listeners.forEach((fn) => { try { fn(visit); } catch (e) { console.error(e); } });

/** The club being looked at ({ id, name, crest, level, room, things, people, members … }), or null. */
export const clubVisit = () => visit;

const rpc = async (fn, args = {}) => {
  if (!SYNC_ENABLED || !currentUser()) throw new Error('club:not_signed_in');
  const c = await client(); const { data, error } = await c.rpc(fn, args);
  if (error) throw error;
  return data;
};

let demoSaved = new Set([14]);
/** A club's profile, and its room when its door isn't private. */
export async function clubProfile(id) {
  if (isDemo()) { const c = demoClubVisit(id); return c && { ...c, saved: demoSaved.has(id) }; }
  return rpc('club_visit', { p_club: id });
}
export async function savedClubs() {
  if (isDemo()) return demoClubList().filter((c) => demoSaved.has(c.id));
  return (await rpc('my_saved_clubs')) || [];
}
export async function saveClub(id, keep) {
  if (isDemo()) { demoSaved = new Set([...demoSaved].filter((x) => x !== id)); if (keep) demoSaved.add(id); return; }
  await rpc('save_club', { p_club: id, p_keep: keep });
}

/** Go into a club you've read the profile of. The app shows the club room next (main.js, on 'club-visit'). */
export function startClubVisit(profile) {
  if (!profile?.open) return false;
  visit = profile; emit();
  document.dispatchEvent(new CustomEvent('club-visit', { detail: { on: true } }));
  return true;
}
export function endClubVisit() {
  if (!visit) return;
  visit = null; emit();
  document.dispatchEvent(new CustomEvent('club-visit', { detail: { on: false } }));
}

// ---- challenges (0093): a club's leaders challenge a club to the next race; that club's leaders say yes or no ----
let demoChal = null;   /* demo.js demoChallenges(), on first read */
/** Your club's challenges for the coming race: [{ id, status: sent|accepted, mine, sport, size, club: { id, name, crest, points } }]. */
export async function clubChallenges() {
  if (isDemo()) return (demoChal ||= demoChallenges());
  return (await rpc('my_club_challenges')) || [];
}
export async function challengeClub(c) {
  if (isDemo()) { demoChal = [{ id: Date.now(), status: 'sent', mine: true, sport: 'run', size: 3, club: { id: c.id, name: c.name, crest: c.crest, points: Number(c.points) || 0 } }, ...(demoChal || demoChallenges())]; return; }
  await rpc('club_challenge', { p_club: c.id });
}
export async function answerChallenge(id, yes) {
  if (isDemo()) { demoChal = (demoChal || demoChallenges()).map((x) => (x.id === id ? { ...x, status: yes ? 'accepted' : 'declined' } : x)).filter((x) => x.status !== 'declined'); return; }
  await rpc('club_challenge_answer', { p_id: id, p_yes: yes });
}
