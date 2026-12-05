// siege3d.js: the Siege board's 3D layer (js/app/siege-view.js): the club's athletes on their navy bases, and
// the boss on his arena, drawn over the painted hex tiles by the app's one WebGL renderer (gl-shared.js).
//
// The tiles are pictures laid out in the page; this canvas lies exactly over them. Its camera is orthographic,
// looking down at TILT degrees like the tiles' painter did, and one world unit is one CSS pixel, so a point the
// page gives in board pixels (a tile's face centre) lands on the ground (y = 0) right under it:
//   x = px - W/2,  z = (py - H/2) / sin(TILT).
// Something standing h units tall shows h·cos(TILT) pixels higher.
//
// Every move is a motion, never a jump cut: a piece hops hex by hex along its path (an arc, turning to face where
// it goes, squashing down from its feet as it lands, motion-rules.md), flies in from the camp in one long arc, and
// the boss drops onto his arena and lands with a thud.

import { loadThree, webglOk } from './runner3d.js';
import { spawnChar, letGo, loadGltf } from './char3d.js';
import { addView, ratio } from './gl-shared.js';
import { springAt, SPRING } from '../core/spring.js';

export const TILT = 45;
const SIN = Math.sin((TILT * Math.PI) / 180);
const COS = Math.cos((TILT * Math.PI) / 180);
const HOP_MS = 230;          // one hex
const FLY_MS = 620;          // from the camp
const LAND = { stiffness: 900, damping: 22, mass: 1 };   // the squash's bounce back (zeta 0.37, a clear wobble)

/**
 * Mount over `host` (the board, positioned). `tile` is the tile width in px (pieces are sized from it).
 * Returns null when the device can't draw WebGL, else the controls below.
 */
export async function mountSiege3d(host, { tile }) {
  if (!webglOk()) return null;
  const L = await loadThree();
  const { THREE } = L;
  const canvas = document.createElement('canvas');
  canvas.className = 'sg-canvas';
  // the canvas reaches PAD px above the board, so the boss standing on the top row keeps his head
  const PAD = 90;
  canvas.style.top = `${-PAD}px`; canvas.style.height = `calc(100% + ${PAD}px)`;
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xeaf2ff, 0x2a3550, 1.35));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-1.2, 2.6, 2); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9cc4ff, 1.0); rim.position.set(2, 2, -2); scene.add(rim);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -6000, 6000);
  let W = 1, H = 1, T = tile, gone = false;
  const pieces = new Map();   // id -> piece
  const toWorld = ([px, py]) => new THREE.Vector3(px - W / 2, 0, (py - H / 2) / SIN);
  const fit = () => {
    W = host.clientWidth || 1; H = host.clientHeight || 1;
    const r = ratio();
    view.size(W * r, (H + PAD) * r);
    camera.left = -W / 2; camera.right = W / 2; camera.top = H / 2 + PAD; camera.bottom = -H / 2;
    camera.position.set(0, SIN * 3000, COS * 3000);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    for (const p of pieces.values()) if (p.at && !p.anim) p.group.position.copy(toWorld(p.at));
  };

  // the round navy base every piece stands on, with its ring in the sport colour of its last workout
  const baseGeo = new THREE.CylinderGeometry(1, 1.06, 0.16, 40);
  const ringGeo = new THREE.TorusGeometry(1.02, 0.07, 10, 48);
  const shadowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    r.addColorStop(0, 'rgba(5,12,30,.5)'); r.addColorStop(1, 'rgba(5,12,30,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
  const shadowGeo = new THREE.PlaneGeometry(1, 1);
  const navy = new THREE.MeshStandardMaterial({ color: 0x16264d, roughness: 0.55, metalness: 0.1 });

  const now = () => performance.now();
  const props = new Map();   // id -> { g, root, t0, k }
  const anyMoving = () => [...pieces.values()].some((p) => p.anim || p.squash != null || p.fig) || [...props.values()].some((q) => q.t0);

  // ---- each frame ---------------------------------------------------------------------------------
  const tick = (dt) => {
    const t = now();
    // a prop drops onto its tile (gravity's curve), then squashes from its foot and springs back
    for (const q of props.values()) {
      if (!q.t0 || t < q.t0) { if (q.t0) q.g.visible = false; continue; }
      q.g.visible = true;
      const s = (t - q.t0) / 1000;
      if (s < 0.32) { const k = s / 0.32; q.g.position.y = T * 3 * (1 - k * k); continue; }
      q.g.position.y = 0;
      const v = springAt(s - 0.32, { from: 0.22, to: 0, ...LAND });
      q.root.scale.set(q.k * (1 + v * 0.5), q.k * (1 - v), q.k * (1 + v * 0.5));
      if (s > 1) { q.root.scale.setScalar(q.k); q.t0 = 0; }
    }
    for (const p of pieces.values()) {
      p.fig?.update(dt);
      if (p.anim) step(p, t);
      if (p.squash != null) {
        const s = (t - p.squash) / 1000;
        const v = springAt(s, { from: p.squashAmt, to: 0, ...LAND });
        p.body.scale.set(p.size * (1 - v * 0.5), p.size * (1 + v), p.size * (1 - v * 0.5));
        if (s > 0.6) { p.squash = null; p.body.scale.setScalar(p.size); }
      }
      if (p.pulse != null) {
        const s = (t - p.pulse) / 1000;
        p.ring.scale.setScalar(1 + Math.sin(Math.min(1, s / 0.5) * Math.PI) * 0.18);
        if (s > 0.5) { p.pulse = null; p.ring.scale.setScalar(1); }
      }
    }
  };
  const step = (p, t) => {
    const a = p.anim;
    const k = Math.min(1, (t - a.t0) / a.dur);
    const from = a.pts[a.i]; const to = a.pts[a.i + 1];
    // a hop: linear across the ground, a parabola up and down
    const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;   // ease in-out on the ground
    p.group.position.lerpVectors(from, to, e);
    p.group.position.y = a.fall ? a.fall * (1 - k * k) : a.lift * 4 * k * (1 - k);
    // face where it's going, smoothly
    if (to.distanceToSquared(from) > 1) {
      const want = Math.atan2(to.x - from.x, to.z - from.z);
      let d = want - p.group.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      p.group.rotation.y += d * 0.35;
    }
    if (k < 1) return;
    p.group.position.y = 0;
    p.squash = t; p.squashAmt = a.squash;
    a.i += 1; a.t0 = t;
    if (a.i >= a.pts.length - 1) {
      p.anim = null;
      p.fig?.play('idle', { fade: 0.25 });
      // turn back to its own facing once it has landed: up the board at the boss, or (the boss) down it at the club
      p.group.rotation.y = p.face ?? Math.PI;
      a.done?.();
    }
  };

  const view = addView(THREE, {
    canvas, scene, camera, tick, fps: 40,
    live: () => !gone && anyMoving(),
    toneMapping: THREE.ACESFilmicToneMapping, exposure: 1.08,
  });
  const ro = new ResizeObserver(fit); ro.observe(host);
  fit();

  /**
   * Put a piece on the board. `at`: the face centre in board px. `model`, `clips`: its character (char3d.js).
   * `ring`: its sport colour ('#rrggbb'). `scale`: 1 for an athlete, more for the boss. `base`: false for the
   * boss (he stands on his arena). `face`: its turn, up the board by default. The figure loads in the background; the base shows at once.
   */
  const add = (id, { at, model, clips, ring = '#ffffff', scale = 1, base = true, tint = null, gear = [], hair = null, hidden = false, raise = 0, face = Math.PI }) => {
    // your skin and eye colour on your own figure (the wardrobe's tint, char3d.js tintable)
    const uniforms = tint ? { uSkin: { value: new THREE.Vector3(...tint.skin) }, uEye: { value: new THREE.Vector3(...tint.eye) } } : null;
    const group = new THREE.Group();
    const size = (T * 0.62 * scale) / (1.8 * COS);   // a piece stands about 0.62 of a tile high on screen
    const body = new THREE.Group(); body.scale.setScalar(size); group.add(body);
    const shadow = new THREE.Mesh(shadowGeo, shadowMat); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.5;
    shadow.scale.setScalar(T * 0.55 * scale); group.add(shadow);
    let ringMesh = null;
    if (base) {
      const r = T * 0.2;
      const b = new THREE.Mesh(baseGeo, navy); b.scale.set(r, r * 0.6, r); b.position.y = r * 0.048; group.add(b);
      const rm = new THREE.MeshStandardMaterial({ color: new THREE.Color(ring), emissive: new THREE.Color(ring), emissiveIntensity: 0.55, roughness: 0.4 });
      ringMesh = new THREE.Mesh(ringGeo, rm); ringMesh.rotation.x = Math.PI / 2; ringMesh.scale.setScalar(r); ringMesh.position.y = r * 0.1; group.add(ringMesh);
      body.position.y = r * 0.1;
    }
    const ringScale = ringMesh ? ringMesh.scale.x : 1;
    if (raise) { body.position.y += raise; shadow.position.y += raise; }
    group.rotation.y = face;   // facing up the board, at the boss (the boss: 0, down it at the club)
    group.visible = !hidden;
    group.position.copy(toWorld(at));
    scene.add(group);
    const p = { id, group, body, size, at, face, ring: ringMesh ? { scale: { setScalar: (v) => ringMesh.scale.setScalar(ringScale * v) } } : { scale: { setScalar() {} } }, fig: null, anim: null, squash: null, pulse: null, ringMat: ringMesh?.material };
    pieces.set(id, p);
    if (model) {
      spawnChar(L, { model, clips, uniforms, gear, hair }).then((fig) => {
        if (gone || pieces.get(id) !== p) { fig.dispose(); letGo(fig.urls); return; }
        p.fig = fig; body.add(fig.root);
        fig.play('idle', { fade: 0 });
        fig.update(0);
        // how tall it really stands (a boss may be built bigger), for where its chest is
        const box = new THREE.Box3().setFromObject(fig.root);
        p.tall = Math.max(0.5, (box.max.y - box.min.y) / p.size);
        // not all in step: each idles from its own moment
        fig.update(Math.random() * 2);
        view.draw();
      }).catch(() => { /* a missing model: the base alone shows */ });
    }
    view.draw();
    return p;
  };

  /** Hop `id` along `path` (board px points, the hexes in order). Resolves when it has landed on the last. */
  const hop = (id, path, { lift = 0.45, ms = HOP_MS, squash = 0.16 } = {}) => new Promise((done) => {
    const p = pieces.get(id);
    if (!p || !path.length) { done(); return; }
    const pts = [p.group.position.clone().setY(0), ...path.map(toWorld)];
    p.at = path[path.length - 1];
    p.fig?.play(path.length > 1 ? 'run' : 'run-slow', { fade: 0.12 });
    p.anim = { pts, i: 0, t0: now(), dur: ms, lift: T * lift, squash, done };
    view.draw();
  });

  /** Fly in from `from` (the camp) to where it stands, in one long arc, after `delay` ms. */
  const flyIn = (id, from, { delay = 0 } = {}) => new Promise((done) => {
    const p = pieces.get(id);
    if (!p) { done(); return; }
    const to = p.at;
    p.group.visible = false;
    setTimeout(() => {
      if (gone) return;
      p.group.visible = true;
      p.group.position.copy(toWorld(from));
      p.anim = { pts: [toWorld(from), toWorld(to)], i: 0, t0: now(), dur: FLY_MS, lift: T * 1.6, squash: 0.24, done };
      view.draw();
    }, delay);
  });

  /** The boss drops onto his arena from above the board and lands with a thud. */
  const drop = (id, { delay = 0 } = {}) => new Promise((done) => {
    const p = pieces.get(id);
    if (!p) { done(); return; }
    const to = p.group.position.clone();
    p.group.visible = false;
    setTimeout(() => {
      if (gone) return;
      p.group.visible = true;
      const from = to.clone(); from.y = 0;
      // falling from high over the arena: y = fall·(1 - k²), gravity's curve
      p.anim = { pts: [from, to], i: 0, t0: now(), dur: 420, lift: 0, fall: T * 6, squash: 0.3, done };
      view.draw();
    }, delay);
  });

  /**
   * A prop from models/siege (tools/build-siege-props.mjs) standing on a tile: `at` its face centre, `width` how wide
   * it stands in px, `turn` radians. It drops in after `delay` ms (none: it's simply there). Resolves with how tall
   * it stands (px), so something can stand on it.
   */
  const addProp = async (id, { url, at, width, turn = 0, delay = null }) => {
    const gltf = await loadGltf(L, url);
    if (gone) return 0;
    const root = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(root);
    const k = width / Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
    root.scale.setScalar(k);
    const g = new THREE.Group(); g.add(root); g.rotation.y = turn;
    g.position.copy(toWorld(at));
    scene.add(g);
    props.set(id, { g, root, k, t0: delay == null ? 0 : now() + delay });
    view.draw();
    return k * (box.max.y - box.min.y);
  };

  return {
    add, hop, flyIn, drop, addProp,
    /** Where a piece's chest shows, in board px (where an orb leaves it, or hits the boss). */
    chest(id) {
      const p = pieces.get(id);
      if (!p) return null;
      const h = (p.size * (p.tall || 1.8) * 0.62 + p.body.position.y) * COS;
      return [p.at[0], p.at[1] - h];
    },
    /** Play a clip on a piece, back to idle after it (unless `hold`). */
    play(id, name, { hold = false } = {}) {
      const p = pieces.get(id);
      if (!p?.fig || !p.fig.has(name)) return 0;
      p.fig.play(name, { fade: 0.15 });
      const len = p.fig.length(name);
      if (!hold) setTimeout(() => { if (!gone && !p.anim) p.fig?.play('idle', { fade: 0.3 }); }, Math.max(300, len * 1000 - 250));
      view.draw();
      return len;
    },
    /** A knock: the piece is shoved back and wobbles (the boss hit). */
    flinch(id, amt = 0.22) { const p = pieces.get(id); if (p) { p.squash = now(); p.squashAmt = -amt; view.draw(); } },
    /** Its ring swells for a moment (selected, or a bonus lit). */
    pulse(id) { const p = pieces.get(id); if (p) { p.pulse = now(); view.draw(); } },
    setRing(id, colour) { const p = pieces.get(id); if (p?.ringMat) { p.ringMat.color.set(colour); p.ringMat.emissive.set(colour); view.draw(); } },
    show(id, on) { const p = pieces.get(id); if (p) { p.group.visible = on; view.draw(); } },
    has: (id) => pieces.has(id),
    remove(id) {
      const p = pieces.get(id);
      if (!p) return;
      scene.remove(p.group); p.fig?.dispose(); if (p.fig) letGo(p.fig.urls);
      p.ringMat?.dispose(); pieces.delete(id); view.draw();
    },
    relayout(tileW) { T = tileW; fit(); view.draw(); },
    draw: () => view.draw(),
    dispose() {
      gone = true;
      for (const id of [...pieces.keys()]) this.remove(id);
      for (const q of props.values()) scene.remove(q.g);
      props.clear();
      view.dispose(); ro.disconnect();
      baseGeo.dispose(); ringGeo.dispose(); shadowGeo.dispose(); shadowMat.dispose(); shadowTex.dispose(); navy.dispose();
      canvas.remove();
    },
  };
}
