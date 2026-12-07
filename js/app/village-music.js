// village-music.js: the game's music (made ready by tools/make-village-audio.py): the base's two songs in turn (one a
// visit to the app), the club room's, and the battles' (the Siege against a boss, Club Wars against a club).
// A song fades in while its place is up and out on the other tabs, in the gel stand and the coffee shop (they have
// their own) and when the app goes to the background. Coming back to the same song picks it up where it was.
// A song is only fetched after the first touch (phones allow no sound before one) and with the music on. It's
// decoded at 32 kHz, and only one is kept, to save memory.
import { musicLevel } from './sound-levels.js';

const SONGS = { village: 'audio/base/village-theme.mp3', village2: 'audio/music/village-2.mp3', club: 'audio/music/club.mp3', siege: 'audio/music/siege.mp3', war: 'audio/music/war.mp3' };
const PAD = 0.1;      // the loop's margins, as in gel-sounds.js
const GAIN = 0.28;    // under the effects

// the base's song this time: the other one than last time
const home = (() => {
  let last = null;
  try { last = localStorage.getItem('moske-song'); } catch { /* private mode */ }
  const next = last === 'village' ? 'village2' : 'village';
  try { localStorage.setItem('moske-song', next); } catch { /* private mode */ }
  return next;
})();

let ac = null; let failedAt = 0;
let now = null;       // the song that's on: { name, gain, src }
let here = false; let club = false; let battle = null; let shop = false; let touched = false; let sleep = 0;

const song = () => battle || (here ? (club ? 'club' : home) : null);
const wanted = () => (song() && !shop && !document.hidden ? musicLevel() * GAIN : 0);

function drop(s) {
  s.gain.gain.setTargetAtTime(0, ac.currentTime, 0.25);
  setTimeout(() => { try { s.src?.stop(); } catch { /* not started */ } s.src?.disconnect(); s.gain.disconnect(); }, 1500);
}

function start(name) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC || Date.now() - failedAt < 30000) return;
  if (!ac) { try { ac = new AC({ sampleRate: 32000 }); } catch { ac = new AC(); } }
  if (now) drop(now);
  const s = { name, gain: ac.createGain(), src: null };
  s.gain.gain.value = 0; s.gain.connect(ac.destination);
  now = s;
  fetch(SONGS[name]).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then((b) => (now === s ? new Promise((ok, no) => { ac.decodeAudioData(b, ok, no); }) : null))
    .then((buf) => {
      if (!buf || now !== s) return;
      s.src = ac.createBufferSource(); s.src.buffer = buf; s.src.loop = true;
      s.src.loopStart = PAD; s.src.loopEnd = buf.duration - PAD;
      s.src.connect(s.gain); s.src.start(0, PAD);
      apply();
    })
    .catch(() => { if (now === s) { now = null; failedAt = Date.now(); } });
}

function apply() {
  const v = wanted();
  if (v && touched && now?.name !== song()) start(song());
  if (!ac) return;
  clearTimeout(sleep);
  if (v) {
    if (ac.state !== 'running' && touched) ac.resume().catch(() => {});
    if (now?.name === song()) now.gain.gain.setTargetAtTime(v, ac.currentTime, 0.5);
  } else {
    now?.gain.gain.setTargetAtTime(0, ac.currentTime, 0.15);
    const stop = () => { if (!wanted()) ac.suspend().catch(() => {}); };
    if (document.hidden) stop(); else sleep = setTimeout(stop, 900);
  }
}

/** Is the base on screen, and is it the club's room? (main.js, on every render) */
export function villageMusic(on, inClub = false) { here = on; club = inClub; apply(); }
/** A battle's song: 'siege' (against a boss), 'war' (club against club), null when you leave (siege-view.js). */
export function battleMusic(name) { battle = name; apply(); }
/** The music's switch or volume changed. */
export const refreshMusic = apply;

document.addEventListener('shop-music', (e) => { shop = e.detail; apply(); });
document.addEventListener('visibilitychange', apply);
for (const ev of ['pointerup', 'keydown']) {
  // every touch, not just the first: iOS stops the sound after a call or a lock and wants a touch to start it again
  document.addEventListener(ev, () => { touched = true; if (wanted() && (now?.name !== song() || ac?.state !== 'running')) apply(); }, { passive: true, capture: true });
}
