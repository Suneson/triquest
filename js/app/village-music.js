// village-music.js: the music on the base (audio/base/village-theme.mp3, tools/make-village-audio.py).
// It fades in while the base is up and out on the other tabs, in the gel stand and the coffee shop (they have their
// own) and when the app goes to the background. Coming back picks it up where it was.
// The song is only fetched after the first touch (phones allow no sound before one) and with the music on. It's
// decoded at 32 kHz to save memory.
import { musicLevel } from './sound-levels.js';

const SONG = 'audio/base/village-theme.mp3';
const PAD = 0.1;      // the loop's margins, as in gel-sounds.js
const GAIN = 0.28;    // under the effects

let ac = null; let gain = null; let loading = null; let failedAt = 0;
let here = false; let shop = false; let touched = false; let sleep = 0;

const wanted = () => (here && !shop && !document.hidden ? musicLevel() * GAIN : 0);

function start() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC || Date.now() - failedAt < 30000) return;
  if (!ac) {
    try { ac = new AC({ sampleRate: 32000 }); } catch { ac = new AC(); }
    gain = ac.createGain(); gain.gain.value = 0; gain.connect(ac.destination);
  }
  loading = fetch(SONG).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then((b) => new Promise((ok, no) => ac.decodeAudioData(b, ok, no)))
    .then((buf) => {
      const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
      src.loopStart = PAD; src.loopEnd = buf.duration - PAD;
      src.connect(gain); src.start(0, PAD);
      apply();
    })
    .catch(() => { loading = null; failedAt = Date.now(); });
}

function apply() {
  const v = wanted();
  if (v && touched && !loading) start();
  if (!ac) return;
  clearTimeout(sleep);
  if (v) {
    if (ac.state !== 'running' && touched) ac.resume().catch(() => {});
    gain.gain.setTargetAtTime(v, ac.currentTime, 0.5);
  } else {
    gain.gain.setTargetAtTime(0, ac.currentTime, 0.15);
    const stop = () => { if (!wanted()) ac.suspend().catch(() => {}); };
    if (document.hidden) stop(); else sleep = setTimeout(stop, 900);
  }
}

/** Is the base on screen? (main.js, on every render) */
export function villageMusic(on) { here = on; apply(); }
/** The music's switch or volume changed. */
export const refreshMusic = apply;

document.addEventListener('shop-music', (e) => { shop = e.detail; apply(); });
document.addEventListener('visibilitychange', apply);
for (const ev of ['pointerup', 'keydown']) {
  // every touch, not just the first: iOS stops the sound after a call or a lock and wants a touch to start it again
  document.addEventListener(ev, () => { touched = true; if (wanted() && (!loading || ac?.state !== 'running')) apply(); }, { passive: true, capture: true });
}
