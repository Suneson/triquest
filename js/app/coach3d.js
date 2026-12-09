// coach3d.js: the two coaches (models/coaches/coach-{alberto,javier}.glb, Tripo rig with ten moves: talk wave point
// thumbs clap laugh surprised sad think idle) standing over the guide's dialogue box. Drawn by the shared renderer
// (gl-shared.js) on a small canvas. Without WebGL, or if the model doesn't load, the box keeps its portrait.

import { loadThree, webglOk } from './runner3d.js';
import { addView, ratio } from './gl-shared.js';

export const COACHES = ['alberto', 'javier'];
const files = {};
const fileOf = (L, name) => (files[name] ||= new Promise((res, rej) => {
  const l = new L.GLTFLoader(); l.setMeshoptDecoder(L.MeshoptDecoder);
  l.load(new URL(`../../models/coaches/coach-${name}.glb`, import.meta.url).href, res, undefined, rej);
}));

/**
 * The coach `name` on `canvas` (CSS size from its box), waist up. Resolves to { play(move, { once, then }), dispose() },
 * or null when it can't be drawn.
 */
export async function mountCoach(canvas, name = 'alberto') {
  if (!webglOk()) return null;
  try {
    const L = await loadThree(); const { THREE } = L;
    const g = await fileOf(L, name);
    if (!canvas.isConnected) return null;
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight('#ffffff', '#667788', 2.4));
    const sun = new THREE.DirectionalLight('#ffffff', 1.6); sun.position.set(1, 2, 3); scene.add(sun);
    const root = g.scene;
    root.rotation.set(0, -Math.PI / 2, 0); root.scale.setScalar(1); root.position.set(0, 0, 0); root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root); const h = box.max.y - box.min.y || 1;
    root.scale.setScalar(1.8 / h); root.position.set(0, -box.min.y * 1.8 / h, 0);
    scene.add(root);
    const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
    const mixer = new THREE.AnimationMixer(root);
    const clips = Object.fromEntries(g.animations.map((a) => [a.name, a]));
    let cur = null; let after = null;
    const play = (move, { once = false, then = 'idle' } = {}) => {
      const clip = clips[move] || clips.idle; if (!clip) return;
      const a = mixer.clipAction(clip);
      a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = once;
      if (cur && cur !== a) a.crossFadeFrom(cur, 0.25, false); a.play();
      cur = a; after = once ? then : null;
    };
    mixer.addEventListener('finished', () => { if (after) play(after); });
    const fit = () => {
      const w = canvas.clientWidth || 160; const hh = canvas.clientHeight || 200;
      cam.aspect = w / hh; cam.updateProjectionMatrix();
      // waist up: the box covers the legs
      cam.position.set(0, 1.32, 2.9); cam.lookAt(0, 1.26, 0);
      view.size(w * ratio(), hh * ratio());
    };
    const view = addView(THREE, { canvas, scene, camera: cam, live: () => true, tick: (dt) => mixer.update(dt) });
    fit();
    const ro = new ResizeObserver(fit); ro.observe(canvas);
    play('idle');
    return {
      play,
      dispose() { ro.disconnect(); mixer.stopAllAction(); mixer.uncacheRoot(root); scene.remove(root); view.dispose(); },
    };
  } catch { return null; }
}
