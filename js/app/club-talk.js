// club-talk.js: what your clubmates say, as bubbles over their heads in the club room. A bubble is a message of the club
// chat (room.js), shown while it's fresh: so reporting, removing and blocking in the chat work here too.

import { clubRoom, clubState } from './clubs-state.js';

const FRESH = 12e3;
const MAX = 90;
const listeners = new Set();
export const onTalk = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
let heard = null;
/** Listen to the club chat (once per club). */
export function startTalk() {
  const r = clubState().board ? clubRoom() : null;
  if (!r || heard === r) return;
  heard = r;
  r.onRoom((why) => { if (heard === r && ['message', 'sending', 'update', 'blocks', 'failed'].includes(why)) listeners.forEach((fn) => fn()); });
  Promise.resolve(r.startRoom()).catch(() => {});
}
/** What this member (or 'me') said in the last seconds, cut short, or ''. */
export function talkOf(id, now = Date.now()) {
  const st = clubState().board ? clubRoom()?.roomState() : null;
  if (!st) return '';
  const who = id === 'me' ? st.me : id;
  const m = (st.messages || []).filter((x) => x.user_id === who && !x.deleted_at && !x.failed && !x.challenge_id && x.body && !st.blocked?.has?.(x.user_id) && now - Date.parse(x.created_at) < FRESH)
    .reduce((a, x) => (!a || x.created_at > a.created_at ? x : a), null);
  if (!m) return '';
  return m.body.length > MAX ? `${m.body.slice(0, MAX - 1).trimEnd()}…` : m.body;
}
/** Say something in the club chat: '' when it's on its way, else why not. */
export async function talk(text) {
  const r = clubRoom(); if (!r) return 'club:not_member';
  startTalk(); await r.startRoom();
  return r.sendRoom(text);
}
