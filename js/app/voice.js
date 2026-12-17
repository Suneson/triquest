// voice.js: talk to your club in the club room. Phone to phone audio (WebRTC, a mesh of up to MAX talkers): no
// server ever hears it. The calls are set up over a private Realtime channel, `club-voice:<club id>`, that only members
// of that club can join (0090_club_voice.sql). Of each pair, the one with the smaller id makes the offer.
// The mic button joins (grey), then mutes (red) and opens (green) your mic; you leave from the voice list, when you
// leave the room, or when the app goes to the background. Anyone in the call can be hushed for you alone (hush).

import { client, currentUser } from './auth.js';
import { clubState } from './clubs-state.js';
import { isDemo } from './demo.js';

const MAX = 6;
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];

let ch = null; let mic = null; let club = null; let muted = false; let joining = false;
let denied = false;            // the phone said no to the mic: the button goes red and explains how to allow it
const hushed = new Set();      // people you've muted for yourself (kept while the app is open)
let demoTalk = 0;              // the demo: a pretend call, so the buttons can be tried
const peers = new Map();      // user id -> { pc, audio, level }
const listeners = new Set();
let meter = null; let ctx = null;
const talking = new Set();     // ids speaking right now ('me' for you)

const me = () => currentUser()?.id || null;
const emit = () => listeners.forEach((fn) => { try { fn(voiceState()); } catch (e) { console.error(e); } });
const members = () => new Set((clubState().board?.members || []).map((m) => m.user_id || m.id).filter(Boolean));

/** { on, muted, joining, denied, people (ids in voice, not you), talking (Set), hushed (Set) } */
export function voiceState() { return { on: (!!ch && !!mic) || !!demoTalk, muted, joining, denied, people: [...peers.keys()], talking, hushed }; }
export function onVoice(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export const voiceSupported = () => isDemo() || !!(navigator.mediaDevices?.getUserMedia && window.RTCPeerConnection);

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
  audio.muted = hushed.has(id);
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
    const on = peak > 10 && !(id === 'me' && muted) && !hushed.has(id);
    if (on !== talking.has(id)) { if (on) talking.add(id); else talking.delete(id); changed = true; }
  };
  check('me', meter); for (const [id, p] of peers) check(id, p.an);
  if (changed) emit();
}

/** Join the club's voice: asks for the mic the first time. Resolves false if the mic was refused. */
export async function joinVoice() {
  if (isDemo()) return demoJoin();
  if (ch || joining || !voiceSupported()) return !!ch;
  const id = clubState().board?.id; if (!id) return false;
  joining = true; emit();
  try {
    mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  } catch (e) { joining = false; denied = true; console.warn('mic', e?.name); emit(); return false; }
  denied = false;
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
  if (demoTalk) { clearInterval(demoTalk); demoTalk = 0; peers.clear(); talking.clear(); muted = false; emit(); return; }
  for (const id of [...peers.keys()]) drop(id);
  mic?.getTracks().forEach((tr) => tr.stop()); mic = null; meter = null; talking.clear();
  if (ch) { const c = ch; ch = null; client().then((x) => x.removeChannel(c)).catch(() => {}); }
  club = null; joining = false; muted = false; emit();
}

export function setMuted(v) { muted = !!v; mic?.getAudioTracks().forEach((tr) => { tr.enabled = !muted; }); if (muted) talking.delete('me'); emit(); }
export const inVoice = () => !!ch || !!demoTalk;
/** Mute one person for you alone, or hear them again. */
export function hush(id, v) {
  if (v) hushed.add(id); else hushed.delete(id);
  const p = peers.get(id); if (p?.audio) p.audio.muted = !!v;
  if (v) talking.delete(id); emit();
}
/** After the phone's settings were changed: try the mic again. */
export function retryMic() { denied = false; emit(); return joinVoice(); }
/** iPhone app, iPhone browser or anything else: which steps allow the mic. */
export function micHelpKind() {
  const cap = window.Capacitor; const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (cap?.isNativePlatform?.() && cap.getPlatform?.() === 'ios') return 'iosApp';
  if (cap?.isNativePlatform?.() && cap.getPlatform?.() === 'android') return 'androidApp';
  return ios ? 'iosWeb' : 'web';
}

// the demo: two clubmates in the call, taking turns to speak, so the mic, the list and the rings can be tried
function demoJoin() {
  if (demoTalk) return Promise.resolve(true);
  const ids = (clubState().board?.members || []).map((m) => m.user_id).slice(0, 2);
  for (const id of ids) peers.set(id, { pc: null, audio: null });
  muted = false; let n = 0;
  demoTalk = setInterval(() => {
    n++; talking.clear();
    const who = ids[n % 3]; if (who && !hushed.has(who)) talking.add(who);
    if (n % 3 === 2 && !muted) talking.add('me');
    emit();
  }, 1400);
  emit(); return Promise.resolve(true);
}
export const voiceClub = () => club;

// the app in the background, or the page closing: leave, so the mic is never live where you can't see it
document.addEventListener('visibilitychange', () => { if (document.hidden && ch) leaveVoice(); });
window.addEventListener('pagehide', () => { if (ch) leaveVoice(); });
