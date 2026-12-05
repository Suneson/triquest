// boss-stage.js: one character, big, on its own canvas (the Siege boss's talk, siege-view.js intro). A
// perspective camera framed on the figure from just below the chest, so he towers a little; drawn by the app's
// one WebGL renderer (gl-shared.js). Returns null when the device can't draw WebGL.

import { loadThree, webglOk } from './runner3d.js';
import { spawnChar, letGo } from './char3d.js';
import { addView, ratio } from './gl-shared.js';

export async function mountBossStage(host, { model, clips }) {
  if (!webglOk()) return null;
  const L = await loadThree();
  const { THREE } = L;
  const canvas = document.createElement('canvas');
  canvas.className = 'bs-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xeaf2ff, 0x2a3550, 1.3));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-1.5, 2.5, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9cc4ff, 1.4); rim.position.set(2, 2, -2.5); scene.add(rim);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 100);
  let fig = null; let gone = false; let tall = 1.8;
  const frame = () => {
    // the whole figure in view with a little room: back off until his height fits the frame's height (or width)
    const fov = (camera.fov * Math.PI) / 180;
    const fitH = (tall * 1.12) / 2 / Math.tan(fov / 2);
    const fitW = (tall * 0.75) / 2 / Math.tan(fov / 2) / camera.aspect;
    const d = Math.max(fitH, fitW);
    camera.position.set(0, tall * 0.42, d);
    camera.lookAt(0, tall * 0.5, 0);
    camera.updateProjectionMatrix();
  };
  const fit = () => {
    const w = host.clientWidth || 1; const h = host.clientHeight || 1;
    const r = ratio();
    view.size(w * r, h * r);
    camera.aspect = w / h;
    frame();
    view.draw();
  };
  const view = addView(THREE, {
    canvas, scene, camera, fps: 40,
    tick: (dt) => fig?.update(dt),
    live: () => !gone && !!fig,
    toneMapping: THREE.ACESFilmicToneMapping, exposure: 1.08,
  });
  const ro = new ResizeObserver(fit); ro.observe(host);
  fit();
  let backTo = 0;
  const ready = spawnChar(L, { model, clips }).then((f) => {
    if (gone) { f.dispose(); letGo(f.urls); return; }
    fig = f;
    scene.add(f.root);
    f.play('idle', { fade: 0 }); f.update(0);
    // measured on the bones (a skinned mesh's own box is its rest pose before the rig's scale): feet to head,
    // a little more for the top of the head
    f.root.updateMatrixWorld(true);
    const box = new THREE.Box3(); const v = new THREE.Vector3();
    f.root.traverse((o) => { if (o.isBone) box.expandByPoint(o.getWorldPosition(v)); });
    if (box.isEmpty()) box.setFromObject(f.root);
    tall = Math.max(0.2, (box.max.y - box.min.y) * 1.1);
    f.root.position.y = -box.min.y;
    frame(); view.draw();
  }).catch(() => {});
  return {
    ready,
    /** Play a clip once, then back to idle. */
    play(name) {
      if (!fig?.has(name)) return;
      fig.play(name, { fade: 0.2 });
      clearTimeout(backTo);
      backTo = setTimeout(() => { if (!gone) fig?.play('idle', { fade: 0.3 }); }, Math.max(400, fig.length(name) * 1000 - 250));
      view.draw();
    },
    dispose() {
      gone = true; clearTimeout(backTo);
      ro.disconnect(); view.dispose();
      if (fig) { scene.remove(fig.root); fig.dispose(); letGo(fig.urls); }
      canvas.remove();
    },
  };
}
