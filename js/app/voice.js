// voice.js: talk to your club in the club room. Phone to phone audio (WebRTC, a mesh of up to MAX talkers): no
// server ever hears it. The calls are set up over a private Realtime channel, `club-voice:<club id>`, that only members
// of that club can join (0090_club_voice.sql). Of each pair, the one with the smaller id makes the offer.
// You join with the mic button; you leave with it, when you leave the room, or when the app goes to the background.

import { client, currentUser } from './auth.js';
import { clubState } from './clubs-state.js';
import { isDemo } from './demo.js';

const MAX = 6;
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];

let ch = null; let mic = null; let club = null; let muted = false; let joining = false;
const peers = new Map();      // user id -> { pc, audio, level }
const listeners = new Set();
let meter = null; let ctx = null;
const talking = new Set();     // ids speaking right now ('me' for you)

const me = () => currentUser()?.id || null;
const emit = () => listeners.forEach((fn) => { try { fn(voiceState()); } catch (e) { console.error(e); } });
const members = () => new Set((clubState().board?.members || []).map((m) => m.user_id || m.id).filter(Boolean));

/** { on, muted, joining, people (ids in voice, not you), talking (Set) } */
export function voiceState() { return { on: !!ch && !!mic, muted, joining, people: [...peers.keys()], talking }; }
export function onVoice(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export const voiceSupported = () => !!(navigator.mediaDevices?.getUserMedia && window.RTCPeerConnection) && !isDemo();

function send(to, kind, data) { ch?.send({ type: 'broadcast', event: 'sig', payload: { from: me(), to, kind, data } }); }

function peer(id) {
  let p = peers.get(id);
  if (p) return p;
  const pc = new RTCPeerConnection({ iceServers: ICE });
  mic.getTracks().forEach((tr) => pc.addTrack(tr, mic));
  const audio = new Audio(); audio.autoplay = true; audio.playsInline = true;
  pc.ontrack = (e) => { audio.srcObject = e.streams[0]; audio.play().catch(() => {}); watchLevel(id, e.streams[0]); };
  pc.onicecandidate = (e) => { if (e.candidate) send(id, 'ice', e.candidate.toJSON()); };
  pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) drop(id); };
  p = { pc, audio }; peers.set(id, p); emit();
  return p;
}
function drop(id) {
  const p = peers.get(id); if (!p) return;
  try { p.pc.close(); } catch { /* gone */ }
  p.audio.srcObject = null; peers.delete(id); talking.delete(id); emit();
}

async function call(id) {
  const { pc } = peer(id);
  const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
  send(id, 'offer', pc.localDescription.toJSON());
}

async function onSig({ payload: m }) {
  if (!m || m.to !== me() || !members().has(m.from)) return;   // only club members, only to you
  try {
    if (m.kind === 'offer') {
      const { pc } = peer(m.from);
      await pc.setRemoteDescription(m.data);
      const ans = await pc.createAnswer(); await pc.setLocalDescription(ans);
      send(m.from, 'answer', pc.localDescription.toJSON());
    } else if (m.kind === 'answer') await peers.get(m.from)?.pc.setRemoteDescription(m.data);
    else if (m.kind === 'ice') await peers.get(m.from)?.pc.addIceCandidate(m.data);
  } catch (e) { console.warn('voice', e); }
}

function onSync() {
  const here = Object.keys(ch?.presenceState() || {}).filter((id) => id !== me() && members().has(id));
  for (const id of [...peers.keys()]) if (!here.includes(id)) drop(id);
  for (const id of here.slice(0, MAX - 1)) if (!peers.has(id) && me() < id) call(id).catch((e) => console.warn('voice', e));
}

// who is talking: a cheap loudness check on each stream, a few times a second
function watchLevel(id, stream) {
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    const an = ctx.createAnalyser(); an.fftSize = 256; ctx.createMediaStreamSource(stream).connect(an);
    const p = peers.get(id) || {}; p.an = an; if (id === 'me') meter = an;
  } catch { /* no meter: no rings */ }
}
let tick = 0;
function levels() {
  const buf = new Uint8Array(128); let changed = false;
  const check = (id, an) => {
    if (!an) return; an.getByteTimeDomainData(buf);
    let peak = 0; for (const v of buf) peak = Math.max(peak, Math.abs(v - 128));
    const on = peak > 10 && !(id === 'me' && muted);
    if (on !== talking.has(id)) { if (on) talking.add(id); else talking.delete(id); changed = true; }
  };
  check('me', meter); for (const [id, p] of peers) check(id, p.an);
  if (changed) emit();
}

/** Join the club's voice: asks for the mic the first time. Resolves false if the mic was refused. */
export async function joinVoice() {
  if (ch || joining || !voiceSupported()) return !!ch;
  const id = clubState().board?.id; if (!id) return false;
  joining = true; emit();
  try {
    mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  } catch { joining = false; emit(); return false; }
  const c = await client(); club = id; muted = false;
  watchLevel('me', mic);
  ch = c.channel(`club-voice:${id}`, { config: { private: true, broadcast: { self: false }, presence: { key: String(me()) } } })
    .on('broadcast', { event: 'sig' }, onSig)
    .on('presence', { event: 'sync' }, onSync)
    .subscribe(async (s) => { if (s === 'SUBSCRIBED') { await ch.track({ at: Date.now() }); joining = false; emit(); } if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') leaveVoice(); });
  clearInterval(tick); tick = setInterval(levels, 200);
  return true;
}

export function leaveVoice() {
  clearInterval(tick); tick = 0;
  for (const id of [...peers.keys()]) drop(id);
  mic?.getTracks().forEach((tr) => tr.stop()); mic = null; meter = null; talking.clear();
  if (ch) { const c = ch; ch = null; client().then((x) => x.removeChannel(c)).catch(() => {}); }
  club = null; joining = false; muted = false; emit();
}

export function setMuted(v) { muted = !!v; mic?.getAudioTracks().forEach((tr) => { tr.enabled = !muted; }); emit(); }
export const inVoice = () => !!ch;
export const voiceClub = () => club;

// the app in the background, or the page closing: leave, so the mic is never live where you can't see it
document.addEventListener('visibilitychange', () => { if (document.hidden && ch) leaveVoice(); });
window.addEventListener('pagehide', () => { if (ch) leaveVoice(); });
