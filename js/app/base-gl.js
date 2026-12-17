// base-gl.js: the base drawn by three.js: the city round the room, the room, its floor, its items
// (as pictures, or as 3D models with ?models=1) and your athlete (docs/THREE-ROOM.md), on with
// ?three=1 for now.
//
// The page still lays the base out: the city, the room and its floor, the item buttons (their
// tags, and keyboard focus) and the view's pan and zoom. Which item a finger is on is found here,
// by the pixels drawn (pick). This draws the room on one canvas: its
// picture, the tape, the floor shadows, the held item's footprint and arrows, each item's picture
// on a card, and the athlete as a real 3D figure among them, so it walks in front of and behind them. Before this, the athlete was drawn
// off screen and copied into the page every frame (the costly part on iPhone); now it's drawn
// straight onto a canvas of its own, with its own WebGL context.
//
// The canvas sits inside the items layer (under the buttons, over the floor), counter-scaled so
// it covers the screen at its own resolution; the camera's window follows the view. It reads the
// item buttons (their place, size and state) whenever they change, so diorama-view.js moves them
// exactly as before and they're simply see-through.
//
// The scene: one unit is one floor tile, X along u, Z along v, Y up (as runner3d.js). The camera
// is orthographic, 45° round and tilted to the painted floor's slant. Its projection is worked out
// by hand so a point of the floor lands on exactly the screen pixel the page puts it on.

import { asleep, onWake } from './motion-budget.js';
import { loadThree } from './runner3d.js';
import { loadBike, poseRider, offBike } from './bike-rider.js';
import { BIKE_FIT } from '../core/bike-fit.js';
import { KTX } from '../core/ktx-list.js';

const VENDOR = '../../vendor/three/';

/** The athlete's size (walker.js SPOT, in the old runner's units). */
const CHAR_HEIGHT = 1.8 / 1.85;
/** Your athlete and the builders walk the base at one size (29 Nov: the athlete was 2.52, builders 0.6 of
 *  that; they meet in the middle, about 9 of the platform's stair steps tall). A machine's spot keeps its own. */
const WALK_BASE = 1.95;
let WALK_SCALE = WALK_BASE;   // the room's own (setRoom)
/** How far towards us the athlete on a machine stands from where they are, to be in front of its flat picture. */
const NEARER = 1.3;
const DIST = 160;
const FAR_Z = -(DIST + 80);
/** Frames a second while only the figures move (panning draws at once, every frame): while one walks or
 *  trains, and while they only stand, breathe or hammer. After a while with no touch they hold still and
 *  nothing is drawn (motion-budget.js). */
const FPS_WALK = 30; const FPS_IDLE = 20;
/** The items with a 3D model (models/items, tools/build-items.mjs), by their picture's name. */
const ITEM_MODELS = new Set([
  'coffee-machine-t1', 'coffee-machine-t2', 'coffee-machine-t3', 'treadmill-t1', 'treadmill-t2',
  'treadmill-t3', 'road-bike-stand', 'trophy-gold-mountain', 'lockers-t1', 'drinks-fridge',
  'dumbbell-rack', 'ice-bath', 'kettlebell-set', 'massage-table', 'bike-workstand', 'race-podium',
  'punching-bag', 'rowing-machine', 'shoe-rack', 'trophy-cabinet-t1', 'trophy-cabinet-t2',
]);
/** The models' turn for facing a: the pictures' camera sat on the other side of the floor's corner. */
const YAW_A = -Math.PI / 2;
/**
 * ?models=1 draws the items that have one as 3D models, painted with their picture; ?models=raw as
 * Tripo made them, lit by the room. It stays on for this device; ?models=0 turns it off.
 */
const MODELS = (() => {
  try {
    const q = new URLSearchParams(location.search).get('models');
    if (q === '1' || q === '0' || q === 'raw') localStorage.setItem('moske-models', q);
    const m = localStorage.getItem('moske-models');
    return m === '1' || m === 'raw' ? m : '';
  } catch { return ''; }
})();
const MODELS_ON = !!MODELS;
const PAINTED = MODELS === '1';

const ease = (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;   // easeOutBack, as the CSS spring

/**
 * Put the renderer in `layer` (the room's items layer). `reduced`: reduced motion (nothing
 * bounces, the athlete stands). Returns its handle at once; `ready` says whether it started.
 */
export function mountBaseGL(layer, { reduced = () => false, lite = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'dg-gl';
  canvas.setAttribute('aria-hidden', 'true');
  let gone = false;
  let api = null;
  const pending = { room: null, view: null, ath: null };
  const ready = (async () => {
    const L = await loadThree();
    if (gone) return false;
    api = build(L, canvas, layer, reduced, lite);
    layer.prepend(canvas);
    if (pending.room) api.setRoom(...pending.room);
    if (pending.view) api.setView(...pending.view);
    return true;
  })().catch((e) => { console.warn('base renderer unavailable', e); return false; });
  return {
    ready,
    on: () => !!api,
    setRoom: (...a) => { pending.room = a; api?.setRoom(...a); },
    setView: (...a) => { pending.view = a; api?.setView(...a); },
    /** The athlete for walker.js: { at(u, v), setYaw(r), play(name, o), dispose() }. */
    body: (char) => api.body(char),
    /** Your athlete's skin and eye colour now. */
    tint: (char) => api?.tint(char),
    /** A builder at work, another figure like the athlete: { at, setYaw, play, dispose } for walker.js, or null. */
    worker: (char) => api?.worker(char) ?? null,
    pet: (kind, size) => api?.pet?.(kind, size) ?? null,
    /** The athlete on a machine ({ u, v, y, yaw, scale } in tiles), or off it (null). */
    machine: (spot, clip, char) => api?.machine(spot, clip, char),
    /** The id of the item drawn at world px (x, y), or null. */
    pick: (x, y, slop) => api?.pick(x, y, slop) ?? null,
    /** The wall at world px (x, y): { key } or a ghost's { ghost: dir } (wall-edit.js), or null. */
    pickWall: (x, y) => api?.pickWall(x, y) ?? null,
    /** How the pictures are coming in: { done, total } since the last time it was all in. */
    loading: () => api?.loading() ?? { done: 0, total: 1 },
    cost: () => api?.cost() ?? null,
    heights: () => api?.heights() ?? null,
    headAt: (...a) => api?.headAt(...a) ?? null,
    daylight: (p) => api?.daylight(p),
    dispose() { gone = true; api?.dispose(); canvas.remove(); },
  };
}

function build(L, canvas, layer, reduced, lite) {
  const { THREE } = L;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.autoClear = false;   // the floor's pass, then the scene over it (render)
  const scene = new THREE.Scene();
  const amb = new THREE.AmbientLight(0xffffff, 1.5); scene.add(amb);
  const key = new THREE.DirectionalLight(0xfff5e6, 2.5); key.position.set(-2, 5, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0x6ea8ff, 1.8); rim.position.set(3, 3, -3); scene.add(rim);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400);
  scene.add(camera);
  // the cards live in the world's px (x right, y down), turned into the camera's frame by this
  const cards = new THREE.Group(); cards.matrixAutoUpdate = false; camera.add(cards);

  // ---- the room: the camera's tilt, and the map between its frame and the world's px ----
  let G = null;   // camera frame (x, y) → world px: [g11, g12, g13, g21, g22, g23]
  let roomKey = '';
  const viewOf = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse);
  let riseAt = null;   // (u, v) → world px the ground is raised there (the plot's platform), or null
  function setRoom(keyNow, tileToWorld, cols, rows, rise = null, people = 1) {
    riseAt = rise; WALK_SCALE = WALK_BASE * people;
    if (keyNow === roomKey) return;
    roomKey = keyNow;
    const w0 = tileToWorld(0, 0), wu = tileToWorld(cols, 0), wv = tileToWorld(0, rows);
    const slant = (Math.abs((wu[1] - w0[1]) / (wu[0] - w0[0])) + Math.abs((wv[1] - w0[1]) / (wv[0] - w0[0]))) / 2;
    const tilt = Math.asin(Math.min(0.95, slant));
    const target = new THREE.Vector3(cols / 2, 0, rows / 2);
    camera.position.copy(target).addScaledVector(new THREE.Vector3(Math.cos(tilt) * Math.SQRT1_2, Math.sin(tilt), Math.cos(tilt) * Math.SQRT1_2), DIST);
    camera.lookAt(target);
    camera.updateMatrixWorld(true);
    const q0 = viewOf(0, 0, 0), qu = viewOf(cols, 0, 0), qv = viewOf(0, 0, rows);
    // G's linear part: [wu − w0, wv − w0] · [qu − q0, qv − q0]⁻¹
    const a = qu.x - q0.x, b = qv.x - q0.x, c = qu.y - q0.y, d = qv.y - q0.y;
    const det = a * d - b * c;
    const i11 = d / det, i12 = -b / det, i21 = -c / det, i22 = a / det;
    const ex = [wu[0] - w0[0], wv[0] - w0[0]], ey = [wu[1] - w0[1], wv[1] - w0[1]];
    const g11 = ex[0] * i11 + ex[1] * i21, g12 = ex[0] * i12 + ex[1] * i22;
    const g21 = ey[0] * i11 + ey[1] * i21, g22 = ey[0] * i12 + ey[1] * i22;
    G = [g11, g12, w0[0] - g11 * q0.x - g12 * q0.y, g21, g22, w0[1] - g21 * q0.x - g22 * q0.y];
    // and its inverse, for the cards
    const gd = g11 * g22 - g12 * g21;
    const h11 = g22 / gd, h12 = -g12 / gd, h21 = -g21 / gd, h22 = g11 / gd;
    cards.matrix.set(h11, h12, 0, -(h11 * G[2] + h12 * G[5]), h21, h22, 0, -(h21 * G[2] + h22 * G[5]), 0, 0, 1, 0, 0, 0, 0, 1);
    cards.matrixWorldNeedsUpdate = true;
    floorRoot.matrix.multiplyMatrices(camera.matrixWorld, cards.matrix); floorRoot.matrixWorldNeedsUpdate = true;
    overRoot.matrix.copy(floorRoot.matrix); overRoot.matrixWorldNeedsUpdate = true;
    buildFloor();
    collectCity();
    for (const c2 of byId.values()) c2.z = null;   // depths are per room
    project(); sync(); dirty = true;
  }

  // ---- the view: the canvas covers the screen, and the camera's window is what it shows ----
  let V = null; let W = 0, H = 0, dpr = 1;
  function setView(v, box) {
    V = v;
    const w = Math.round(box.width), h = Math.round(box.height);
    const d = Math.min(2, window.devicePixelRatio || 1);
    if (w !== W || h !== H || d !== dpr) {
      W = w; H = h; dpr = d;
      renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
      canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
    }
    // inside the world, which is scaled by s: undo that, so the canvas is the screen's size
    canvas.style.transform = `translate(${(-v.tx / v.s).toFixed(2)}px, ${(-v.ty / v.s).toFixed(2)}px) scale(${(1 / v.s).toFixed(6)})`;
    project();
    reline();
    drawNow();   // in the same frame the page moves the world, so they never part
  }
  function project() {
    if (!G || !V || !W) return;
    const x0 = -V.tx / V.s, y0 = -V.ty / V.s, ww = W / V.s, wh = H / V.s;
    const [g11, g12, g13, g21, g22, g23] = G;
    const n = 1, f = 400;
    camera.projectionMatrix.set(
      (2 * g11) / ww, (2 * g12) / ww, 0, (2 * (g13 - x0)) / ww - 1,
      (-2 * g21) / wh, (-2 * g22) / wh, 0, 1 - (2 * (g23 - y0)) / wh,
      0, 0, -2 / (f - n), -(f + n) / (f - n),
      0, 0, 0, 1,
    );
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  // ---- loading, a few pictures at a time ----
  // Every picture is fetched, decoded and sent to the GPU through this queue, two at a time (one on the light
  // base, boot-guard.js). Asked all at once, the base's hundred-odd pictures were decoded together on start
  // and on coming back from the club room, and that burst of memory is what an iPhone kills a page for.
  const queue = []; let active = 0;
  const MAX_LOADS = lite ? 1 : 3;   // the tiles are small .ktx2 files, decoded off the main thread
  const stats = { done: 0, total: 0, ever: 0, kept: 0 };   // ever: pictures asked for since the start; kept: found again in the spare cache
  /** Run `start(finish)` when a slot is free; it calls finish() once its picture is in (or failed). */
  const enqueue = (start) => {
    stats.total++; stats.ever++;
    queue.push(start); pump();
  };
  function pump() {
    while (active < MAX_LOADS && queue.length) {
      const start = queue.shift();
      active++;
      let over = false;
      const finish = () => { if (over) return; over = true; clearTimeout(stuck); active--; stats.done++; if (!active && !queue.length) { stats.done = 0; stats.total = 0; } pump(); };
      const stuck = setTimeout(finish, 15000);   // a load that never answers doesn't hold its slot
      try { start(finish); } catch { finish(); }
    }
  }
  // A picture let go (its items gone, the club room opened) is kept a while on the GPU, up to a budget, so
  // coming back draws it at once instead of loading everything again. The oldest go first.
  const SPARE_MB = lite ? 24 : 112;   // was 160: an iPhone ended the page panning to a corner (9 Dec)
  const spare = new Map();   // key → { bytes, free() }, oldest first
  let spareBytes = 0;
  const bytesOf = (tx) => {
    const im = tx?.image || {};
    const w = im.width || 0, h = im.height || 0;
    return w * h * (tx?.isCompressedTexture ? 1 : 4) * 1.33;
  };
  const keep = (key, bytes, free) => {
    spare.delete(key);
    spare.set(key, { bytes, free }); spareBytes += bytes;
    for (const [k, v] of spare) { if (spareBytes <= SPARE_MB * 1048576) break; spare.delete(k); spareBytes -= v.bytes; v.free(); }
  };
  const unkeep = (key) => { const v = spare.get(key); if (v) { spare.delete(key); spareBytes -= v.bytes; stats.kept++; } };

  // ---- GPU-compressed copies of the big pictures (tools/make-ktx.mjs, docs/PERFORMANCE.md) ----
  // A plot, map or room picture decoded for the GPU takes 4 bytes a pixel (a room's big picture is
  // 31 MB, more with its mipmaps); its .ktx2 copy stays compressed there, 0.5 to 1 byte a pixel. Its
  // rows come top first (a compressed texture can't be flipped as it goes up), and it's decoded off
  // the main thread. No copy, or a phone that can't use it: the picture itself, as before.
  let ktx = null;
  const ktxLoader = () => (ktx ||= import(`${VENDOR}KTX2Loader.js`)
    .then(({ KTX2Loader }) => new KTX2Loader().setTranscoderPath(new URL(`${VENDOR}basis/`, import.meta.url).href).detectSupport(renderer))
    .catch(() => null));
  const ktxOf = (src) => {
    const path = src.split(/[?#]/)[0].replace(/^\.?\//, '');
    return KTX.has(path) ? path.replace(/\.webp$/, '.ktx2') : null;
  };
  /** The compressed copy of `src` as a texture (`done(tex)`), or `fallback()` when there's none or it fails. */
  const loadKtx = (src, done, fallback) => {
    const k = lite ? null : ktxOf(src);   // the light base: the plain picture (boot-guard.js)
    if (!k) { fallback(); return; }
    // a size that isn't a multiple of 4 can't go up compressed (make-ktx stretches every copy to one)
    const ok = (tex) => { if (tex.image.width % 4 || tex.image.height % 4) { tex.dispose(); fallback(); } else done(tex); };
    ktxLoader().then((l) => (l ? l.load(k, ok, undefined, fallback) : fallback()));
  };

  // ---- the items: a card for each button in the layer ----
  // a card's shape: x from −½ to ½, y from −1 (its top, the world's y runs down) to 0 (its bottom)
  const cardGeo = new THREE.BufferGeometry();
  cardGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -1, 0, 0.5, -1, 0, 0.5, 0, 0, -0.5, 0, 0], 3));
  cardGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2));
  cardGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const textures = new Map();   // src → { tex, aspect, n }
  const texOf = (src) => {
    let t = textures.get(src);
    if (t && !t.n) unkeep(`i:${src}`);   // kept since it was let go: back in use
    if (!t) {
      t = { tex: null, aspect: 1, n: 0 };
      textures.set(src, t);
      enqueue((finish) => {
        if (textures.get(src) !== t) { finish(); return; }
        new THREE.TextureLoader().load(src, (tx) => { finish(); got(tx); }, undefined, finish);
      });
      const got = (tx) => {
        if (textures.get(src) !== t) { tx.dispose(); return; }
        tx.colorSpace = THREE.SRGBColorSpace;
        t.tex = tx; t.aspect = tx.image.height / tx.image.width;
        // once on the GPU, the page's decoded copy (1.5 MB for a big picture) only served picking: its
        // small alpha mask is read now and the copy let go (a stand-in of its size, never sent again)
        maskOf(t);
        const { width, height } = tx.image;
        tx.onUpdate = () => { tx.source.data = { width, height }; tx.onUpdate = null; };
        for (const c of byId.values()) if (c.src === src) { c.mat.map = tx; c.shade.map = tx; c.mat.needsUpdate = true; c.shade.needsUpdate = true; c.mesh.visible = true; place(c); }
        dirty = true; wake();
      };
    }
    t.n++;
    return t;
  };
  const dropTex = (src) => {
    const t = textures.get(src);
    if (!t || --t.n > 0) return;
    const free = () => { if (textures.get(src) === t && t.n <= 0) { t.tex?.dispose(); textures.delete(src); } };
    if (t.tex) keep(`i:${src}`, bytesOf(t.tex), free); else free();
  };
  const byId = new Map();
  function sync(fresh = new Set()) {
    const seen = new Set();
    const now = performance.now();
    for (const el of layer.querySelectorAll('.dg-item')) {
      const id = el.dataset.item;
      const src = el.querySelector('img')?.getAttribute('src');
      if (!id || !src) continue;
      seen.add(id);
      let c = byId.get(id);
      if (c && c.src !== src) { remove(c); c = null; }
      if (!c) {
        const t = texOf(src);
        const mat = new THREE.MeshBasicMaterial({ map: t.tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
        // the picture's own drop shadow (it was a CSS filter): the same shape, dark, a little lower
        const shade = new THREE.MeshBasicMaterial({ map: t.tex, color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
        const mesh = new THREE.Mesh(cardGeo, mat); mesh.frustumCulled = false; mesh.visible = !!t.tex;
        const under = new THREE.Mesh(cardGeo, shade); under.frustumCulled = false; mesh.add(under);
        c = { id, src, t, mat, shade, mesh, under, z: null, shown: null, cls: '', anim: null, from: null, model: modelOf(src) };
        cards.add(mesh);
        byId.set(id, c);
        if (c.model) loadModel(c);
      }
      const st = el.style;
      const x = parseFloat(st.left), y = parseFloat(st.top), w = parseFloat(st.width);
      const pad = parseFloat(st.getPropertyValue('--lift')) || 0;
      const [cu, cv] = (el.dataset.uv || '0,0').split(',').map(Number);
      const flat = el.dataset.flat === '1';
      const cls = el.className;
      const had = c.cls;
      // a bounce when it's picked up, a little drop when it's set down
      if (!reduced()) {
        if (fresh.has(`${id}:bounce`) || (/\bbounce\b/.test(cls) && !/\bbounce\b/.test(had))) c.anim = { kind: 'bounce', t0: now, ms: 340 };
        if (fresh.has(`${id}:landed`) || (/\blanded\b/.test(cls) && !/\blanded\b/.test(had))) c.anim = { kind: 'land', t0: now, ms: 220 };
        // springing back to where it was: from where it's drawn now
        if (/\bspring\b/.test(cls) && c.shown && (c.shown.x !== x || c.shown.y !== y)) {
          c.from = { x: c.shown.x, y: c.shown.y, t0: now };
          if (c.model?.at) c.model.fromUV = { ...c.model.at };
        }
      }
      c.cls = cls;
      c.box = { x, y, w, pad, cu, cv, flat, lift: /\bis-lift\b/.test(cls), bad: /\bis-bad\b/.test(cls) };
      if (c.z == null || c.cu !== cu || c.cv !== cv) { c.cu = cu; c.cv = cv; c.z = null; }
      place(c);
    }
    for (const c of [...byId.values()]) if (!seen.has(c.id)) remove(c);
    dirty = true; wake();
  }
  function remove(c) {
    if (c.model?.obj) { things.remove(c.model.obj); for (const m of c.model.mats) m.dispose(); }
    c.model = null;
    cards.remove(c.mesh); c.mat.dispose(); c.shade.dispose(); dropTex(c.src); byId.delete(c.id);
  }
  // where a card is drawn now: its box, its state and what it's in the middle of
  function place(c, now = performance.now()) {
    const b = c.box;
    if (!b || !Number.isFinite(b.x) || !Number.isFinite(b.w)) { c.mesh.visible = false; return false; }
    if (c.z == null && G) c.z = b.flat ? FAR_Z + 1 : viewOf(b.cu, 0, b.cv).z;
    let x = b.x, y = b.y; let k = 1; let lift = b.lift ? 8 : 0; let busy = false; let spring = null;
    if (c.from) {
      const t = Math.min(1, (now - c.from.t0) / 440);
      const e = ease(t); spring = e;
      x = c.from.x + (b.x - c.from.x) * e; y = c.from.y + (b.y - c.from.y) * e;
      if (t >= 1) c.from = null; else busy = true;
    }
    if (c.anim) {
      const t = Math.min(1, (now - c.anim.t0) / c.anim.ms);
      if (c.anim.kind === 'bounce') k = 1 + 0.18 * Math.sin(Math.PI * Math.min(1, t / 0.9));
      else lift += 8 * (1 - ease(t));
      if (t >= 1) c.anim = null; else busy = true;
    }
    c.shown = { x, y };
    const h = b.w * c.t.aspect;
    // the CSS: the picture's foot at (x, y), `pad` of it below; it scales round 50% 94%
    const bottom = y + b.pad * h;
    const top = bottom - h;
    const oy = top + 0.94 * h;
    c.mesh.position.set(x, oy + (bottom - oy) * k - lift, c.z ?? FAR_Z + 1);
    c.mesh.scale.set(b.w * k, h * k, 1);
    c.mesh.renderOrder = b.flat ? -8 : 0;
    c.mesh.visible = !!c.t.tex && c.id !== ride.hide;   // the bike's picture while the 3D one is ridden over it
    // its 3D model in its place, once it's in
    if (c.model && placeModel(c, k, lift, spring)) c.mesh.visible = false;
    c.mat.color.set(b.bad ? 0xff9a9a : 0xffffff);
    c.mat.opacity = b.bad ? 0.75 : 1;
    // the shadow: 6 px lower, a little behind (in the card's own units: it's scaled with it)
    c.under.position.set(0, (b.lift ? 18 : 6) / (h * k), -0.01);
    c.under.visible = !b.flat;
    c.under.renderOrder = c.mesh.renderOrder;   // just behind its card (z), so it sorts with it
    return busy;
  }
  // (the canvas's own style changes on every pan: not a change to the items.) A bounce is the class
  // taken off and put back in one go, so it's told by the record that adds it, not by the class now.
  const mo = new MutationObserver((recs) => {
    const fresh = new Set();
    let any = false;
    for (const r of recs) {
      if (r.target === canvas) continue;
      any = true;
      if (r.attributeName === 'class' && r.target.dataset?.item) {
        for (const k of ['bounce', 'landed']) if (r.target.classList.contains(k) && !new RegExp(`\\b${k}\\b`).test(r.oldValue || '')) fresh.add(`${r.target.dataset.item}:${k}`);
      }
    }
    if (any) sync(fresh);
  });
  mo.observe(layer, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'class', 'src', 'data-uv'], attributeOldValue: true });

  // ---- the floor: the room's picture, the tape, the floor shadows, the footprint and the arrows ----
  // Read from the page as it lays them out (the room's art element, its floor's SVG, the tape, the
  // shadows layer), drawn in a pass of their own before the scene, in the page's order. The page's
  // copies are hidden (styles.css, .is-gl); its arrows stay, unseen, for tapping.
  const world = layer.parentElement;
  const artEl = world.querySelector('.dg-room-art');
  const shadowsEl = world.querySelector('.dg-shadows');
  const floorScene = new THREE.Scene();
  const floorRoot = new THREE.Group(); floorRoot.matrixAutoUpdate = false; floorScene.add(floorRoot);
  const overlay = new THREE.Group(); floorRoot.add(overlay);   // rebuilt whenever the floor changes
  const flatMat = (color, opacity, map = null) => new THREE.MeshBasicMaterial({ color, opacity, map, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
  const quadGeo = (pts, uvs = [0, 1, 1, 1, 1, 0, 0, 0]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(([x, y]) => [x, y, FAR_Z]), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  };
  // the room's picture: its own mesh, kept while the overlay is rebuilt
  const pic = { mesh: null, src: '', key: '', tex: null, loading: '' };
  let art = null;   // { rw, rh, m: [a, b, c, d, e, f] }: the art's size and its matrix in the world
  const artToWorld = (x, y) => { const [a, b, c, d, e, f] = art.m; return [a * x + c * y + e, b * x + d * y + f]; };
  const readArt = () => {
    const st = artEl?.style;
    const m = /matrix\(([^)]+)\)/.exec(st?.transform || '');
    const rw = parseFloat(st?.width), rh = parseFloat(st?.height);
    art = m && rw && rh ? { rw, rh, m: m[1].split(',').map(Number) } : null;
  };
  function roomPicture() {
    const img = artEl?.querySelector(':scope > img');
    const src = img?.getAttribute('src') || '';
    if (!art || !src) { if (pic.mesh) pic.mesh.visible = false; return; }
    const key = `${art.rw}x${art.rh}|${art.m.join(',')}`;
    const corners = [[0, 0], [art.rw, 0], [art.rw, art.rh], [0, art.rh]].map(([x, y]) => artToWorld(x, y));
    if (!pic.mesh) {
      pic.mesh = new THREE.Mesh(quadGeo(corners), flatMat(0xffffff, 1));
      pic.mesh.renderOrder = 0; pic.mesh.frustumCulled = false; pic.mesh.visible = false;
      floorRoot.add(pic.mesh);
    } else if (key !== pic.key) {
      pic.mesh.geometry.dispose(); pic.mesh.geometry = quadGeo(corners);
    }
    // another room: hidden until its picture is in (a sharper copy of the same room swaps in place)
    if (key !== pic.key) { pic.key = key; if (src !== pic.src) pic.mesh.visible = false; }
    if (src === pic.src || src === pic.loading) return;
    pic.loading = src;
    const got = (tx) => {
      if (pic.loading !== src) { tx.dispose(); return; }
      tx.colorSpace = THREE.SRGBColorSpace;
      tx.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      // the quad's corners expect a picture flipped as it goes up; a compressed one isn't: flip it here
      if (tx.isCompressedTexture) { tx.repeat.set(1, -1); tx.offset.set(0, 1); }
      pic.tex?.dispose();
      pic.tex = tx; pic.src = src; pic.loading = '';
      pic.mesh.material.map = tx; pic.mesh.material.needsUpdate = true; pic.mesh.visible = true;
      world.classList.add('is-gl');
      dirty = true; wake();
    };
    const failed = () => { if (pic.loading === src) pic.loading = ''; };
    enqueue((finish) => {
      if (pic.loading !== src) { finish(); return; }
      const ok = (tx) => { finish(); got(tx); };
      loadKtx(src, ok, () => new THREE.TextureLoader().load(src, ok, undefined, () => { finish(); failed(); }));
    });
  }
  // a line along a polygon's edges, `px` screen px wide at the zoom it's built at
  const strokeGeo = (pts, px) => {
    const half = px / 2 / (V?.s || 1);
    const pos = []; const idx = [];
    pts.forEach(([x0, y0], i) => {
      const [x1, y1] = pts[(i + 1) % pts.length];
      const dx = x1 - x0, dy = y1 - y0; const l = Math.hypot(dx, dy) || 1;
      const nx = (-dy / l) * half, ny = (dx / l) * half;
      const ex = (dx / l) * half, ey = (dy / l) * half;   // past each end, so the corners close
      const n = pos.length / 3;
      pos.push(x0 - ex + nx, y0 - ey + ny, FAR_Z, x1 + ex + nx, y1 + ey + ny, FAR_Z, x1 + ex - nx, y1 + ey - ny, FAR_Z, x0 - ex - nx, y0 - ey - ny, FAR_Z);
      idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    return g;
  };
  const fillGeo = (pts) => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
    g.translate(0, 0, FAR_Z);
    return g;
  };
  const add = (geo, mat, order, dy = 0) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = order; m.position.y = dy; m.frustumCulled = false; overlay.add(m); return m; };
  const tapeTex = new THREE.TextureLoader().load('icons/UI/tape.webp', (tx) => { tx.colorSpace = THREE.SRGBColorSpace; dirty = true; wake(); });
  tapeTex.wrapS = THREE.RepeatWrapping;
  const shadowTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);   // .dg-shadow's gradient
    g.addColorStop(0, 'rgba(8,10,20,.55)'); g.addColorStop(0.6, 'rgba(8,10,20,.28)'); g.addColorStop(1, 'rgba(8,10,20,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
  })();
  const M = {
    dim: flatMat(0x0b1222, 0.34), tape: flatMat(0xffffff, 1, tapeTex), shadow: flatMat(0xffffff, 1, shadowTex),
    okFill: flatMat(0x0c4cae, 0.45), okLine: flatMat(0x6ea8ff, 1), badFill: flatMat(0xd9443b, 0.6), badLine: flatMat(0xd9443b, 1),
    arrow: flatMat(0x6ea8ff, 1), growArrow: flatMat(0x8fdc3c, 1), arrowLine: flatMat(0x0b1222, 1), arrowShade: flatMat(0x000000, 0.45),
  };
  // the floor paint's textures, one material each, kept
  const paintMats = {};
  const floorPaintMat = (mat) => paintMats[mat] ||= (() => {
    const tx = new THREE.TextureLoader().load(`icons/Tiles/${mat}.webp`, () => { dirty = true; wake(); });
    tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return flatMat(0xffffff, 1, tx);
  })();
  M.paintEdge = flatMat(0x1c160e, 0.32); M.paintGrid = flatMat(0xffffff, 0.45);
  let builtAt = 1;   // the zoom the lines were built at (they're a fixed width on screen)
  function buildFloor() {
    readArt();
    roomPicture();
    for (const m of [...overlay.children]) { m.geometry.dispose(); overlay.remove(m); }
    if (!art) return;
    builtAt = V?.s || 1;
    const pct = (s) => s.trim().split(/\s+/).map((p) => p.split(',').map(Number)).map(([x, y]) => artToWorld((x * art.rw) / 100, (y * art.rh) / 100));
    // the tape round an unexpanded room: the floor beyond it dimmed, and its two strips
    const tape = artEl.querySelector('.dg-tape');
    if (tape) {
      for (const p of tape.querySelectorAll('polygon')) add(fillGeo(pct(p.getAttribute('points'))), M.dim, 1);
      for (const i of tape.querySelectorAll('i')) {
        const w = parseFloat(i.style.width), h = parseFloat(i.style.height);
        const m = /matrix\(([^)]+)\)/.exec(i.style.transform || '');
        if (!w || !h || !m) continue;
        const [a, b, c, d, e, f] = m[1].split(',').map(Number);
        const pts = [[0, 0], [w, 0], [w, h], [0, h]].map(([x, y]) => artToWorld(a * x + c * y + e, b * x + d * y + f));
        add(quadGeo(pts, [0, 1, w / 256, 1, w / 256, 0, 0, 0]), M.tape, 2);
      }
    }
    // the floor's painted squares (floor-paint-view.js): each material's tiles as one mesh with its texture
    // repeating every few tiles, the dark line where a patch meets another floor, and the grid while painting
    const paint = artEl.querySelector('.dg-paint');
    if (paint?.dataset.m) {
      const [a, b, c, d, e, f] = paint.dataset.m.split(' ').map(Number);
      const rep = Number(paint.dataset.repeat) || 4;
      const tw = (u, v) => artToWorld(a * u + c * v + e, b * u + d * v + f);
      const quads = (list) => {   // list of [[u, v] x 4] in tiles, uv from the tile position
        const pos = []; const uv = []; const idx = [];
        list.forEach((q, i) => {
          for (const [u, v] of q) { const [x, y] = tw(u, v); pos.push(x, y, FAR_Z); uv.push(u / rep, 1 - v / rep); }
          idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
        });
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
        return g;
      };
      for (const p of paint.querySelectorAll('path[data-mat]')) {
        const sq = [...(p.getAttribute('d') || '').matchAll(/M(-?\d+) (-?\d+)h1v1h-1z/g)].map(([, u, v]) => [+u, +v]);
        if (sq.length) add(quads(sq.map(([u, v]) => [[u, v], [u + 1, v], [u + 1, v + 1], [u, v + 1]])), floorPaintMat(p.dataset.mat), 0.5);
      }
      const bar = (u, v, dir, w) => (dir === 'h' ? [[u, v - w], [u + 1, v - w], [u + 1, v + w], [u, v + w]] : [[u - w, v], [u + w, v], [u + w, v + 1], [u - w, v + 1]]);
      const edges = [...(paint.querySelector('.fp-edge')?.getAttribute('d') || '').matchAll(/M(-?\d+) (-?\d+)([hv])1/g)].map(([, u, v, dir]) => bar(+u, +v, dir, 0.035));
      if (edges.length) add(quads(edges), M.paintEdge, 0.6);
      const grid = paint.querySelector('.fp-grid');
      if (grid) {
        const cols = Number(grid.getAttribute('width')); const rows = Number(grid.getAttribute('height'));
        const lines = [];
        for (let u = 0; u <= cols; u += 1) lines.push([[u - 0.02, 0], [u + 0.02, 0], [u + 0.02, rows], [u - 0.02, rows]]);
        for (let v = 0; v <= rows; v += 1) lines.push([[0, v - 0.02], [cols, v - 0.02], [cols, v + 0.02], [0, v + 0.02]]);
        add(quads(lines), M.paintGrid, 0.7);
      }
    }
    // the footprint of what's held, and the four arrows round it
    for (const p of artEl.querySelectorAll('.dg-floor polygon')) {
      const pts = pct(p.getAttribute('points'));
      const cls = p.getAttribute('class') || '';
      if (/dg-arrow/.test(cls)) {
        add(fillGeo(pts), M.arrowShade, 6, 2 / builtAt);
        add(fillGeo(pts), /is-grow/.test(cls) ? M.growArrow : M.arrow, 7);
        add(strokeGeo(pts, 2.5), M.arrowLine, 8);
      } else if (/dg-cell/.test(cls)) {
        const bad = /is-bad/.test(cls);
        add(fillGeo(pts), bad ? M.badFill : M.okFill, 4);
        add(strokeGeo(pts, 2), bad ? M.badLine : M.okLine, 5);
      }
    }
    buildWalls();
    // the soft shadows under the items
    for (const s of shadowsEl?.querySelectorAll('.dg-shadow') || []) {
      const x = parseFloat(s.style.left), y = parseFloat(s.style.top), w = parseFloat(s.style.width), h = parseFloat(s.style.height);
      if (![x, y, w, h].every(Number.isFinite)) continue;
      add(quadGeo([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]]), M.shadow, 9);
    }
    dirty = true; wake();
  }
  // ---- the walls (walls.js, docs/WALLS.md): real boxes on the floor's grid, in tiles, lit like the models ----
  // A post on each wall's tile and a lower span to each wall beside it, so a run of them joins up. Read from
  // the list floor-paint-view.js puts on the room's picture (.dg-walls: u,v,style,e,s;...).
  const wallGroup = new THREE.Group(); scene.add(wallGroup);
  let wallKey = '';
  const canvasTex = (w, h, draw) => {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    draw(cv.getContext('2d'), w, h);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    return tx;
  };
  // the painted textures (icons/walls/<style>-<part>.webp, from wall-textures.csv): loaded the first time a wall is
  // drawn. A face, a post and a cap for each style.
  const wallTex = (name, wrap = true) => {
    const tx = new THREE.TextureLoader().load(`icons/walls/${name}.webp`, () => { dirty = true; wake(); });
    tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    if (wrap) tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    return tx;
  };
  // Each style's materials are made the first time a wall of it is drawn (only its pictures load). The club room
  // (one-tile walls) has its own set of pictures, club-<style>-<part> (club-wall-textures.csv).
  // `tile` says how many tiles one picture covers, along a side and up it: [u, v], 0 = stretched once over that side
  // (a picture with a top and a bottom, like a panel with a wooden band, keeps them: [n, 0]).
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });
  const tex = (name, tile) => wallTex(name, tile !== 0);
  const WALL_SETS = {
    brick: () => ({
      post: std({ map: wallTex('brick-post'), color: 0xd6d0c8 }), span: std({ map: wallTex('brick-face'), color: 0xd6d0c8 }),
      cap: std({ map: wallTex('brick-cap'), color: 0xF2E2C8 }), tile: { post: 2, span: 2.4, cap: 1.2 } }),
    // the glass panel is one framed pane: stretched over each span's side, not repeated
    glass: () => ({
      post: std({ map: tex('glass-post', 0), roughness: 0.5, metalness: 0.2 }), span: std({ map: tex('glass-face', 0), roughness: 0.3, color: 0xe2e2e2 }),
      cap: std({ map: wallTex('glass-cap') }), tile: { post: 0, span: 0, cap: 1.2 } }),
    // the hedge's own post picture came out too dark: its sides all use the face, lit a little from inside
    hedge: () => {
      const face = wallTex('hedge-face');
      const leafy = (map) => std({ map, roughness: 1, emissive: 0x1c2c14, emissiveMap: map });
      return { post: leafy(face), span: leafy(face), cap: leafy(wallTex('hedge-cap')), tile: { post: 2, span: 2.4, cap: 2 } };
    },
    // the club room's: mahogany and green buttoned leather, glass in mahogany frames, navy panelling over marble
    'club-panel': () => ({
      post: std({ map: tex('club-panel-post', 0), roughness: 0.55 }), span: std({ map: wallTex('club-panel-face'), roughness: 0.7 }),
      cap: std({ map: wallTex('club-panel-cap'), roughness: 0.55 }), tile: { post: 0, span: [1, 0], cap: 1 } }),
    'club-glass': () => ({
      post: std({ map: tex('club-glass-post', 0), roughness: 0.55 }), span: std({ map: tex('club-glass-face', 0), roughness: 0.3 }),
      cap: std({ map: wallTex('club-glass-cap'), roughness: 0.55 }), tile: { post: 0, span: 0, cap: 1 } }),
    'club-brick': () => ({
      post: std({ map: wallTex('club-brick-post'), roughness: 0.4 }), span: std({ map: wallTex('club-brick-face'), roughness: 0.6 }),
      cap: std({ map: wallTex('club-brick-cap'), roughness: 0.4 }), tile: { post: 1, span: [1, 0], cap: 1 } }),
  };
  const wallSets = new Map();
  const wallMat = (style, club) => {
    const key = club && WALL_SETS[`club-${style}`] ? `club-${style}` : WALL_SETS[style] ? style : 'brick';
    if (!wallSets.has(key)) wallSets.set(key, WALL_SETS[key]());
    return wallSets.get(key);
  };
  // a box whose sides show the picture at the same size whatever the box's size (tile > 0), or once per side (0).
  // BoxGeometry's sides, 4 corners each: +x, -x (u along z), +y, -y (u along x, v along z), +z, -z (u along x)
  const boxGeos = new Map();
  const boxGeo = (sx, sy, sz, tile) => {
    const [tu, tv] = Array.isArray(tile) ? tile : [tile, tile];
    if (!tu && !tv) return unitBox;
    const k = `${sx.toFixed(3)},${sy.toFixed(3)},${sz.toFixed(3)},${tu},${tv}`;
    let g = boxGeos.get(k);
    if (g) return g;
    g = new THREE.BoxGeometry(1, 1, 1);
    const uv = g.attributes.uv, side = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
    for (let f = 0; f < 6; f++) for (let c = 0; c < 4; c++) { const i = f * 4 + c; uv.setXY(i, tu ? uv.getX(i) * side[f][0] / tu : uv.getX(i), tv ? uv.getY(i) * side[f][1] / tv : uv.getY(i)); }
    boxGeos.set(k, g);
    return g;
  };
  // the soft shadow on the ground round each wall: a blurred dark patch a little bigger than its foot, nudged away
  // from the key light (it's up and to the left, so the shadow falls right and back)
  let wallShadowMat = null;
  const wallShadow = () => wallShadowMat ||= (() => {
    const tx = canvasTex(64, 64, (g) => {
      g.filter = 'blur(7px)'; g.fillStyle = 'rgba(10,14,28,.5)';
      g.beginPath(); g.roundRect(14, 14, 36, 36, 8); g.fill();
    });
    tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping;
    return new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false });
  })();
  const shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const WALL = { h: 1.7, post: 0.56, span: 0.36, spanH: 1.4, cap: 0.12 };
  function buildWalls() {
    const el = artEl?.querySelector('.dg-walls');
    const key = el ? `${roomKey}|${el.dataset.w}|${el.dataset.g}|${el.dataset.unit}` : '';
    if (key === wallKey) return;
    wallKey = key;
    for (const m of [...wallGroup.children]) wallGroup.remove(m);
    if (!el || !G) return;
    // a wall is `n` tiles on a side (2 on the base, 1 in the club room): everything below is in walls, scaled by n
    // (and a little taller: about the athlete's height and a half, not twice his height)
    const n = Number(el.dataset.unit) || 1;
    const hn = n > 1 ? 1.4 : 1;
    const box = (mats, part, x, y, z, sx, sy, sz) => {
      const w = sx * n, h = sy * hn, d = sz * n;
      const m = new THREE.Mesh(boxGeo(w, h, d, mats.tile[part]), mats[part]);
      m.position.set(x, y + h / 2, z); m.scale.set(w, h, d); wallGroup.add(m);
      m.userData.wall = tag;
    };
    let tag = null;   // which wall (or ghost) the boxes being added belong to, for pickWall
    // the shadow under a post or a span: its foot grown by a third of a tile each side, shifted right and back
    const shade = (x, y, z, sx, sz) => {
      const m = new THREE.Mesh(shadowGeo, wallShadow());
      const pad = 0.35 * n;
      m.position.set(x + 0.12 * n, y + 0.008, z - 0.1 * n); m.scale.set(sx * n + pad * 2, 1, sz * n + pad * 2);
      m.renderOrder = -6; wallGroup.add(m);
    };
    for (const w of el.dataset.w.split(';')) {
      const [u, v, style, e, s, on] = w.split(',');
      const plain = wallMat(style, n === 1);
      const mats = on === '0' || on === undefined ? plain : glowing(plain, on === '2');
      tag = { key: `${u},${v}` };
      const cu = +u + n / 2, cv = +v + n / 2;
      const y0 = riseAt ? riseAt(cu, cv) / pxPerUp() : 0;
      const hedge = style === 'hedge';
      const ph = hedge ? WALL.spanH + WALL.cap : WALL.h;
      box(mats, 'post', cu, y0, cv, WALL.post, ph, WALL.post);
      shade(cu, y0, cv, WALL.post, WALL.post);
      if (!hedge) box(mats, 'cap', cu, y0 + ph * hn, cv, WALL.post + 0.08, WALL.cap, WALL.post + 0.08);
      const t = hedge ? 0.5 : WALL.span;
      if (e === '1') {
        box(mats, 'span', cu + n / 2, y0, cv, 1 - WALL.post, WALL.spanH, t);
        box(mats, 'cap', cu + n / 2, y0 + WALL.spanH * hn, cv, 1 - WALL.post, WALL.cap, t + 0.06);
        shade(cu + n / 2, y0, cv, 1 - WALL.post, t);
      }
      if (s === '1') {
        box(mats, 'span', cu, y0, cv + n / 2, t, WALL.spanH, 1 - WALL.post);
        box(mats, 'cap', cu, y0 + WALL.spanH * hn, cv + n / 2, t + 0.06, WALL.cap, 1 - WALL.post);
        shade(cu, y0, cv + n / 2, t, 1 - WALL.post);
      }
    }
    // the see-through walls round a picked-up one: where it can grow
    for (const g of el.dataset.g ? el.dataset.g.split(';') : []) {
      const [u, v, dir] = g.split(',');
      const cu = +u + n / 2, cv = +v + n / 2;
      const y0 = riseAt ? riseAt(cu, cv) / pxPerUp() : 0;
      const back = (dir[0] === '+' ? -1 : 1) * n / 2; const alongU = dir[1] === 'u';
      tag = { ghost: dir };
      box(ghostMats, 'post', cu, y0, cv, WALL.post, WALL.h, WALL.post);
      box(ghostMats, 'span', cu + (alongU ? back : 0), y0, cv + (alongU ? 0 : back), alongU ? 1 - WALL.post : WALL.span, WALL.spanH, alongU ? WALL.span : 1 - WALL.post);
    }
    dirty = true; wake();
  }
  const ghost = new THREE.MeshStandardMaterial({ color: 0xe8f2ff, emissive: 0x8fb4e8, emissiveIntensity: 0.35, transparent: true, opacity: 0.5, depthWrite: false, roughness: 0.6 });
  const ghostMats = { post: ghost, span: ghost, cap: ghost, tile: { post: 0, span: 0, cap: 0 } };
  // a picked-up wall's materials: its own, lit from inside (blue; red where it can't stand)
  const glows = new Map();
  const glowing = (mats, bad) => {
    if (!glows.has(mats)) glows.set(mats, {});
    const made = glows.get(mats);
    return made[bad] ||= Object.fromEntries(Object.entries(mats).map(([k, m]) => {
      if (!m.isMaterial) return [k, m];
      const c = m.clone(); c.emissiveMap = null; c.emissive.set(bad ? 0xd9443b : 0x2f6fe0); c.emissiveIntensity = bad ? 0.7 : 0.38;
      return [k, c];
    }));
  };
  function pickWall(x, y) {
    aim(x, y);
    const hit = ray.intersectObjects(wallGroup.children, false).find((h) => h.object.userData.wall);
    return hit ? hit.object.userData.wall : null;
  }
  const floorObs = new MutationObserver(() => buildFloor());
  if (artEl) floorObs.observe(artEl, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'src', 'points', 'class', 'data-w', 'data-g'] });
  if (shadowsEl) floorObs.observe(shadowsEl, { subtree: true, childList: true, attributes: true, attributeFilter: ['style'] });
  // the lines keep their width on screen: built again once the zoom has changed by a sixth
  const reline = () => { if (overlay.children.length && V && Math.abs(V.s - builtAt) / builtAt > 0.16) buildFloor(); };

  // ---- the city round the room: every other picture in the world (docs/THREE-ROOM.md, stage 3) ----
  // The city's ground, the tower, the railing, the island's plots and markets, the sign and the
  // truck: each a picture the page places with its inline style. They're drawn here in the page's
  // own order: what the page paints under the room (its layer's z-index below the room's) before
  // the floor, and what it paints over the items (the pool, the mall, the markets, the railing's
  // front, the sign, the truck) after them. The page's copy of each is hidden (.gl-on) once it's
  // drawn here. Its tap areas and its words (the sign's countdown, timers, coins) stay on top.
  const cityUnder = new THREE.Group(); floorRoot.add(cityUnder);
  const overScene = new THREE.Scene();
  const overRoot = new THREE.Group(); overRoot.matrixAutoUpdate = false; overScene.add(overRoot);
  const itemsEl = layer;
  const pics = new Map();   // img → { mesh, src, z, i, under, box, tex }
  const cityTex = new Map();   // src → { tex, n, ready: Promise }
  // the picture's rows top first (flipY off, so ImageBitmaps and images agree)
  const picUV = [0, 0, 1, 0, 1, 1, 0, 1];
  const loadCity = (src) => {
    let t = cityTex.get(src);
    if (t) { if (t.n <= 0) unkeep(`c:${src}`); t.n++; clearTimeout(t.drop); return t; }
    t = { tex: null, n: 1, drop: 0 };
    cityTex.set(src, t);
    const done = (tx) => {
      if (cityTex.get(src) !== t) { tx.dispose(); return; }
      tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = false; tx.needsUpdate = true;
      // its size, kept: the decoded copy goes once it's on the GPU (below), and the page's copy may never load
      t.w = tx.image?.width || 0; t.h = tx.image?.height || 0; t.bytes = t.w * t.h * (tx.isCompressedTexture ? 1 : 4) * 1.33;
      // once on the GPU the decoded copy in the page's memory isn't needed: let it go at once
      tx.onUpdate = () => { tx.source?.data?.close?.(); tx.onUpdate = null; };
      t.tex = tx;
      for (const p of pics.values()) if (p.src === src) { p.mesh.material.map = tx; p.mesh.material.needsUpdate = true; release(p.img, src); placePic(p); }
      dirty = true; wake();
    };
    // its compressed copy where it has one (rows already top first); else decoded off the main thread
    // where the browser can
    enqueue((finish) => {
      if (cityTex.get(src) !== t) { finish(); return; }
      const got = (tx) => { finish(); done(tx); };
      loadKtx(src, got, () => {
        if (typeof createImageBitmap === 'function') {
          new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'none', premultiplyAlpha: 'none' }).load(src, (bmp) => got(new THREE.Texture(bmp)), undefined, () => new THREE.TextureLoader().load(src, got, undefined, finish));
        } else new THREE.TextureLoader().load(src, got, undefined, finish);
      });
    });
    return t;
  };
  // The page's own copy of a picture drawn here is hidden (.gl-on), but a hidden picture that has loaded
  // keeps its decoded pixels: every big picture on the base was in memory twice. Once the GPU has it, the
  // page's copy loses its src (kept in data-gl-src, with its size) so the phone can let those pixels go.
  const release = (img, src) => {
    img.classList.add('gl-on');
    if (!img.getAttribute('src')) return;
    if (img.naturalWidth) { img.dataset.nw = img.naturalWidth; img.dataset.nh = img.naturalHeight; }
    img.dataset.glSrc = src;
    img.removeAttribute('src');
  };
  const srcOf = (img) => img.getAttribute('src') || img.dataset.glSrc || '';
  const dropCity = (src, now = false) => {
    const t = cityTex.get(src);
    if (!t || --t.n > 0) return;
    // kept a moment (not long: memory is what an iPhone runs out of): a picture that's just gone
    // off the screen often comes back
    const go = () => { if (cityTex.get(src) === t && t.n <= 0) { t.tex?.source?.data?.close?.(); t.tex?.dispose(); cityTex.delete(src); } };
    if (now || !t.tex) go();
    else keep(`c:${src}`, t.bytes || bytesOf(t.tex), go);   // kept on the GPU a while, up to the budget (above)
  };
  // the stacking level the page paints a picture at: its own z-index, or its nearest layer's
  const zOf = (el) => { for (let e = el; e && e !== world; e = e.parentElement) { const z = getComputedStyle(e).zIndex; if (z !== 'auto') return Number(z) || 0; } return 0; };
  const roomArtEl = artEl;
  const isMirrored = (img) => !itemsEl.contains(img) && !roomArtEl?.contains(img);
  // where a picture is in the world: its inline left, top, size and translate (the truck moves by
  // transform; the sign's picture fills its box)
  const boxOf = (img) => {
    const host = img.parentElement?.classList.contains('dg-street-sign') ? img.parentElement : img;
    const st = host.style;
    let x = parseFloat(st.left) || 0, y = parseFloat(st.top) || 0;
    const tr = /translate\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(st.transform || '');
    if (tr) { x += Number(tr[1]); y += Number(tr[2]); }
    const w = parseFloat(st.width);
    const t = cityTex.get(srcOf(img));
    const nw = img.naturalWidth || Number(img.dataset.nw) || t?.w, nh = img.naturalHeight || Number(img.dataset.nh) || t?.h;
    const h = parseFloat(st.height) || (nw ? (w * nh) / nw : NaN);
    return Number.isFinite(w) && Number.isFinite(h) ? { x, y, w, h } : null;
  };
  const off = (img) => img.hidden || img.closest('[hidden]') || img.classList.contains('is-culled');
  function placePic(p) {
    p.box = boxOf(p.img);
    p.off = !p.box || off(p.img);
    if (p.box) {
      const { x, y, w, h } = p.box;
      // a tap on a plot gives it a little squeeze (the page's dg-isl-tap), round 50% 75%
      const k = p.tap ? 1 + 0.018 * Math.sin(Math.PI * Math.min(1, p.tap.t / 0.8)) : 1;
      p.mesh.position.set(x + w / 2, y + h * 0.75, FAR_Z);
      p.mesh.scale.set(w * k, h * k, 1);
    }
    // a picture swapping to another copy (a map tile's small or full one) keeps the old till the new is in
    p.mesh.visible = !p.off && !!(cityTex.get(p.src)?.tex || p.mesh.material.map);
  }
  const picGeo = new THREE.BufferGeometry();
  picGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.75, 0, 0.5, -0.75, 0, 0.5, 0.25, 0, -0.5, 0.25, 0], 3));
  picGeo.setAttribute('uv', new THREE.Float32BufferAttribute(picUV, 2));
  picGeo.setIndex([0, 1, 2, 0, 2, 3]);
  function collectCity() {
    const imgs = [...world.querySelectorAll('img')].filter(isMirrored);
    const seen = new Set(imgs);
    for (const [img, p] of [...pics]) if (!seen.has(img)) { p.mesh.parent?.remove(p.mesh); p.mesh.material.dispose(); dropCity(p.src); pics.delete(img); }
    // the page's paint order: by stacking level, then where it is in the page
    imgs.forEach((img, i) => {
      const src = srcOf(img);
      let p = pics.get(img);
      if (p && p.src !== src) { if (p.src) dropCity(p.src); p.src = ''; }
      if (!p) {
        const mesh = new THREE.Mesh(picGeo, new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
        mesh.frustumCulled = false; mesh.visible = false;
        p = { img, mesh, src: '', z: 0, i, off: true, box: null, tap: null };
        pics.set(img, p);
      }
      p.i = i; p.z = zOf(img);
      const before = (el) => el && (img.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
      // painted before the room's picture: under it; the rest (the layers at z-index 3 to 6) over the items
      const under = p.z < 1 || (p.z === 1 && !!before(roomArtEl));
      (under ? cityUnder : overRoot).add(p.mesh);
      // the club's walls at its level (and the floor it hasn't opened): over the painted floor and its grid, under the
      // footprint, the shadows and everything that stands
      p.mesh.renderOrder = img.classList.contains('dg-wallset') ? 0.9 + i * 0.0001 : under ? -100000 + p.z * 1000 + i : p.z * 1000 + i;
      const isOff = off(img);
      // a picture on the screen has its texture; one that's off it lets it go (after a moment)
      // the page's copy stops loading at once: three.js loads its own, so the phone never decodes a picture twice
      // (and one kept from before, coming back from the club room, shows at once)
      if (!isOff && !p.src && src) { p.src = src; const t = loadCity(src); release(img, src); if (t.tex) { p.mesh.material.map = t.tex; p.mesh.material.needsUpdate = true; } }
      else if (isOff && p.src) { dropCity(p.src); p.src = ''; p.mesh.material.map = null; }
      // the page set the same picture again (a redraw): its copy goes again
      else if (!isOff && p.src && img.getAttribute('src')) release(img, p.src);
      placePic(p);
    });
    dirty = true; wake();
  }
  const cityObs = new MutationObserver((recs) => {
    let full = false;
    const moved = new Set();
    for (const r of recs) {
      const el = r.target;
      if (el === canvas || itemsEl.contains(el) || roomArtEl?.contains(el) || shadowsEl?.contains(el)) continue;
      if (r.type === 'attributes' && r.attributeName === 'class') {
        // only our own mark, or the tap squeeze (taken off and put back in one go)
        const strip = (s) => (s || '').replace(/\b(gl-on|is-tap)\b/g, '').trim().replace(/\s+/g, ' ');
        if (strip(r.oldValue) === strip(el.getAttribute('class'))) {
          if (el.classList.contains('is-tap') && pics.has(el) && !reduced()) pics.get(el).tap = { t: 0 };
          continue;
        }
      }
      // our own release of the page's copy (release above), and a picture given the same copy again
      if (r.type === 'attributes' && r.attributeName === 'data-gl-src' && (r.oldValue === el.dataset.glSrc || !el.dataset.glSrc)) continue;
      if (r.type === 'attributes' && r.attributeName === 'src' && !el.getAttribute('src') && el.dataset?.glSrc) continue;
      if (r.type === 'attributes' && r.attributeName === 'style' && (pics.has(el) || el.classList?.contains('dg-street-sign'))) { moved.add(el); continue; }
      full = true;
    }
    if (full) collectCity();
    else if (moved.size) {
      for (const el of moved) { const img = pics.has(el) ? el : el.querySelector('img'); const p = pics.get(img); if (p) placePic(p); }
      dirty = true; wake();
    }
  });
  cityObs.observe(world, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'class', 'src', 'hidden', 'data-gl-src'], attributeOldValue: true });
  // a picture's size can wait on it loading (the markets are as tall as their picture makes them)
  world.addEventListener('load', (e) => { if (pics.has(e.target)) { placePic(pics.get(e.target)); dirty = true; wake(); } }, true);
  const tapping = (dt) => {
    let busy = false;
    for (const p of pics.values()) if (p.tap) { p.tap.t += dt / 0.24; if (p.tap.t >= 1) p.tap = null; else busy = true; placePic(p); }
    return busy;
  };

  // ---- items as 3D models (docs/THREE-ROOM.md, stage 5): where one exists, with ?models=1 for now ----
  // models/items/<name>.glb (tools/build-items.mjs), named like the item's picture without its
  // facing. The picture still loads: the model is sized to it (its width on screen), and it stands
  // in until the model is in. The model stands on its footprint's middle, so the athlete and the
  // other items pass in front of and behind it by depth.
  const things = new THREE.Group(); scene.add(things);
  // Painted: the base's camera never turns, so a model only ever shows the side its picture shows.
  // Each point of it takes the colour of the picture's pixel in front of it (the picture as it's
  // laid out now, bounce and lift too): it looks just as the picture, and stands in 3D.
  const paintVert = `varying vec2 vView;
    void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vView = mv.xy; gl_Position = projectionMatrix * mv; }`;
  const paintFrag = `uniform sampler2D uMap; uniform vec3 uGx; uniform vec3 uGy; uniform vec4 uRect; uniform vec3 uTint; uniform float uOpacity;
    varying vec2 vView;
    void main() {
      vec2 w = vec2(dot(uGx, vec3(vView, 1.0)), dot(uGy, vec3(vView, 1.0)));   // the world px it's drawn at
      vec4 c = texture2D(uMap, vec2((w.x - uRect.x) / uRect.z, 1.0 - (w.y - uRect.y) / uRect.w));
      if (c.a < 0.04) discard;   // past the picture's edge
      gl_FragColor = vec4(c.rgb * uTint, uOpacity);
      #include <colorspace_fragment>
    }`;
  const paintMat = () => new THREE.ShaderMaterial({
    vertexShader: paintVert, fragmentShader: paintFrag,
    uniforms: { uMap: { value: null }, uGx: { value: new THREE.Vector3() }, uGy: { value: new THREE.Vector3() }, uRect: { value: new THREE.Vector4(0, 0, 1, 1) }, uTint: { value: new THREE.Color(1, 1, 1) }, uOpacity: { value: 1 } },
  });
  const modelOf = (src) => {
    if (!MODELS_ON) return null;
    const m = /\/Items\/([^/]+)-([ab])\.webp$/.exec(src || '');   // icons/Items, or its room copy
    return m && ITEM_MODELS.has(m[1]) ? { name: m[1], face: m[2], obj: null, mats: [], pts: null, span: null, at: null, fromUV: null } : null;
  };
  // facing a as the pictures were rendered (their camera sat on the other side of the room's
  // corner), and facing b turned 90° from it
  const yawOf = (md) => YAW_A + (md.face === 'b' ? Math.PI / 2 : 0);
  function loadModel(c) {
    const md = c.model;
    import('./char3d.js').then(({ loadGltf }) => loadGltf(L, `models/items/${md.name}.glb`)).then((g) => {
      if (c.model !== md || byId.get(c.id) !== c) return;   // gone meanwhile
      const obj = g.scene.clone(true);
      obj.updateMatrixWorld(true);
      // a few thousand of its points, in its own space: what its width on screen is measured from
      const pts = [];
      if (PAINTED) md.mats.push(paintMat());
      obj.traverse((o) => {
        if (!o.isMesh) return;
        if (PAINTED) o.material = md.mats[0];
        else { o.material = o.material.clone(); o.material.userData.c0 = o.material.color.clone(); md.mats.push(o.material); }
        o.frustumCulled = false;
        const p = o.geometry.attributes.position; const step = Math.max(1, Math.floor(p.count / 3000));
        for (let i = 0; i < p.count; i += step) pts.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
      });
      md.pts = pts; md.obj = obj; things.add(obj);
      place(c); dirty = true; wake();
    }).catch((e) => console.warn('item model', md.name, e));
  }
  // how wide the model is on screen, in world px, at scale 1 (for this room's camera and its facing)
  const spanOf = (md) => {
    const key = `${roomKey}|${md.face}`;
    if (md.span?.key === key) return md.span.px;
    const turn = new THREE.Matrix4().makeRotationY(yawOf(md));
    const m = new THREE.Matrix4().multiplyMatrices(camera.matrixWorldInverse, turn);
    let lo = Infinity, hi = -Infinity; const v = new THREE.Vector3();
    for (const p of md.pts) { v.copy(p).applyMatrix4(m); const x = G[0] * v.x + G[1] * v.y; if (x < lo) lo = x; if (x > hi) hi = x; }
    md.span = { key, px: hi - lo || 1 };
    return md.span.px;
  };
  // how wide the picture is where it's solid (its soft shadow left out), as a share of its width
  const solidW = (t) => {
    const k = maskOf(t);
    if (!k) return null;
    if (k.solid != null) return k.solid;
    let lo = k.w, hi = -1;
    for (let y = 0; y < k.h; y++) for (let x = 0; x < k.w; x++) if (k.a[y * k.w + x] > 140) { if (x < lo) lo = x; if (x > hi) hi = x; }
    return (k.solid = hi >= lo ? (hi - lo + 1) / k.w : 1);
  };
  // world px a step of one unit up the screen is
  const pxPerUp = () => { const a = viewOf(0, 0, 0), b = viewOf(0, 1, 0); return Math.abs(G[3] * (b.x - a.x) + G[4] * (b.y - a.y)) || 1; };
  const tint = new THREE.Color();
  /** Put c's model where its picture would be: `k` its bounce, `lift` px up, `e` its spring back. */
  function placeModel(c, k, lift, e) {
    const md = c.model; const b = c.box;
    if (!md.obj) return false;
    const sw = solidW(c.t);
    if (!sw || !G) { md.obj.visible = false; return false; }
    let u = b.cu, v = b.cv;
    if (e != null && md.fromUV) { u = md.fromUV.u + (b.cu - md.fromUV.u) * e; v = md.fromUV.v + (b.cv - md.fromUV.v) * e; }
    md.at = { u, v };
    md.obj.position.set(u, lift / pxPerUp(), v);
    md.obj.rotation.y = yawOf(md);
    md.obj.scale.setScalar(((sw * b.w) / spanOf(md)) * k);
    md.obj.visible = true;
    // where it can't stand: red and see-through, as the picture
    tint.set(b.bad ? 0xff9a9a : 0xffffff);
    if (PAINTED) {
      const u = md.mats[0].uniforms; const cm = c.mesh;
      u.uMap.value = c.t.tex;
      u.uGx.value.set(G[0], G[1], G[2]); u.uGy.value.set(G[3], G[4], G[5]);
      u.uRect.value.set(cm.position.x - cm.scale.x / 2, cm.position.y - cm.scale.y, cm.scale.x, cm.scale.y);
      u.uTint.value.copy(tint); u.uOpacity.value = b.bad ? 0.75 : 1;
      if (md.mats[0].transparent !== b.bad) { md.mats[0].transparent = b.bad; md.mats[0].needsUpdate = true; }
      return true;
    }
    for (const m of md.mats) {
      m.color.copy(m.userData.c0).multiply(tint);
      if (m.transparent !== b.bad) { m.transparent = b.bad; m.needsUpdate = true; }
      m.opacity = b.bad ? 0.75 : 1;
    }
    return true;
  }
  // a tap on a model: a ray from the camera through the world point (x, y)
  const ray = new THREE.Raycaster(); const rayFrom = new THREE.Vector3(); const rayDir = new THREE.Vector3();
  const aim = (x, y) => {
    rayFrom.set(x, y, 0).applyMatrix4(cards.matrix); rayFrom.z = 0; rayFrom.applyMatrix4(camera.matrixWorld);
    rayDir.set(0, 0, -1).transformDirection(camera.matrixWorld);
    ray.set(rayFrom, rayDir);
  };
  const onModel = (obj, x, y) => { aim(x, y); return ray.intersectObject(obj, true).length > 0; };

  // ---- the athlete ----
  const blob = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(8,10,20,.5)'); g.addColorStop(0.6, 'rgba(8,10,20,.25)'); g.addColorStop(1, 'rgba(8,10,20,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
  })();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false }));
  shadow.renderOrder = -6; shadow.visible = false; scene.add(shadow);
  const rig = new THREE.Group(); rig.visible = false; scene.add(rig);
  // Someone whose model isn't in yet stands there as a plain dark shape: the outfit comes in one file with the body, so a
  // figure is either fully dressed or this.
  const shapeTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128;
    const x = c.getContext('2d'); x.fillStyle = x.strokeStyle = '#1b2a4d'; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); x.arc(32, 14, 10, 0, 7); x.fill();
    x.lineWidth = 22; x.beginPath(); x.moveTo(32, 42); x.lineTo(32, 64); x.stroke();
    x.lineWidth = 9; for (const d of [-1, 1]) { x.beginPath(); x.moveTo(32 + 10 * d, 38); x.lineTo(32 + 17 * d, 68); x.stroke(); }
    x.lineWidth = 11; for (const d of [-1, 1]) { x.beginPath(); x.moveTo(32 + 6 * d, 70); x.lineTo(32 + 8 * d, 120); x.stroke(); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
  })();
  const shapeMat = new THREE.SpriteMaterial({ map: shapeTex, transparent: true, opacity: 0.55, depthWrite: false });
  const shapeOf = () => { const s = new THREE.Sprite(shapeMat); s.center.set(0.5, 0.03); s.scale.set(CHAR_HEIGHT * 0.5, CHAR_HEIGHT, 1); return s; };
  const stand = shapeOf(); rig.add(stand);
  let figure = null; let figKey = ''; let loading = null;
  let mode = null;   // 'walk' | 'machine' | null
  // riding the bike on the base: the 3D bike (models/bikes) in the athlete's rig, pedalled by bike-rider.js's pose, its
  // picture hidden meanwhile. { level, bike, crank, hide, body }
  const ride = { level: 0, bike: null, crank: 0, hide: null, body: 'male', want: 0 };
  function setRide(level, hide, body) {
    if (ride.level === level && ride.hide === hide) return;
    const was = ride.hide;
    if (ride.bike) { rig.remove(ride.bike.root); ride.bike = null; }
    if (figure && ride.level && !level) offBike(figure.root);
    Object.assign(ride, { level, hide, body, want: ride.want + 1 });
    for (const id of [was, hide]) { const c = byId.get(id); if (c) place(c); }
    if (!level) { dirty = true; wake(); return; }
    const want = ride.want;
    loadBike(L, level).then((b) => {
      if (ride.want !== want) return;
      const n = BIKE_FIT.bikes[level] || {}; b.root.scale.setScalar(n.s ?? 1); b.root.position.set(n.x || 0, n.y || 0, n.z || 0);
      ride.bike = b; rig.add(b.root); dirty = true; wake();
    }).catch((e) => console.warn('bike', e));
  }
  let clipNow = { name: 'idle', o: { fade: 0 } };
  const want = { u: 0, v: 0, y: 0, yaw: 0, scale: 2.52 };
  // On a seat: hips on the cushion, and the figure slid along the camera's own line, which leaves it at the same place
  // on the screen but in front of the seat's flat picture (or behind it, when its back is to us).
  const HIP = 0.5; const camDir = new THREE.Vector3();
  const seatRig = (r, s) => {
    const n = s.back ? 1.1 : -1.5;
    camera.getWorldDirection(camDir);
    r.position.set(s.u, s.y - HIP * WALK_SCALE, s.v).addScaledVector(camDir, n);
    r.rotation.y = s.yaw; r.scale.setScalar(WALK_SCALE / CHAR_HEIGHT);
  };
  let seat = null;
  // the skin and eye colour, kept outside the figure: a new colour shows at once, without loading it again
  const figTint = { uSkin: { value: new THREE.Vector3(1, 1, 1) }, uEye: { value: new THREE.Vector3(0.3, 0.2, 0.1) } };
  function athlete(char) {
    const k = char.key || char.model;
    const tint = () => { if (char.skin) figTint.uSkin.value.set(...char.skin); if (char.eye) figTint.uEye.value.set(...char.eye); };
    if (k === figKey) { tint(); dirty = true; wake(); return loading; }
    tint();
    figKey = k;
    loading = (async () => {
      const uniforms = figTint;
      const { spawnChar } = await import('./char3d.js');
      const f = await spawnChar(L, { model: char.model, clips: char.clips, moves: char.moves || null, uniforms, gear: char.gear || [], hair: char.hair || null });
      if (figKey !== k) { f.dispose(); return; }
      if (figure) { rig.remove(figure.root); figure.dispose(); }
      figure = f;
      rig.add(f.root); stand.visible = false;
      f.play(clipNow.name, { fade: 0, ...(clipNow.o || {}) });
      if (seat) f.sit(true, true, seat.stool);
      f.update(0.2);   // in its pose at once, even while nothing moves (asleep)
      putAthlete();
    })().catch((e) => console.warn('athlete', e));
    return loading;
  }
  function putAthlete() {
    rig.visible = !!mode;
    shadow.visible = rig.visible;
    const up = riseAt && G ? riseAt(want.u, want.v) / pxPerUp() : 0;   // standing on the raised platform
    rig.position.set(want.u, want.y + up, want.v);
    rig.rotation.y = want.yaw;
    rig.scale.setScalar(want.scale / CHAR_HEIGHT);
    shadow.position.set(want.u, 0.01 + up, want.v);
    const r = mode === 'machine' ? 1.2 : 1.8;
    shadow.scale.set(r, 1, r);
    // on a machine: the same place on the screen, but in front of the machine's flat picture, all of it
    if (mode === 'machine') { camera.getWorldDirection(camDir); rig.position.addScaledVector(camDir, -NEARER); }
    if (seat && mode === 'walk') { seatRig(rig, seat); shadow.visible = false; }
    soft = true; wake();
  }
  const play = (name, o = {}) => { clipNow = { name, o }; if (figure) { figure.play(name, o); if (reduced()) figure.update(0.2); } dirty = true; wake(); };
  function body(char) {
    athlete(char);
    mode = 'walk'; want.y = 0; want.scale = WALK_SCALE;
    putAthlete();
    let mine = true;
    return {
      size: WALK_SCALE / 2.52,
      at: (u, v) => { if (!mine) return; want.u = u; want.v = v; putAthlete(); },
      setYaw: (r) => { if (!mine) return; want.yaw = r; putAthlete(); },
      play: (name, o) => { if (mine) play(name, o); },
      sit: (s) => { if (!mine) return; seat = s; figure?.sit(!!s, reduced() || asleep(), s?.stool); if (reduced() || asleep()) figure?.update(0.001); putAthlete(); },
      dispose: () => { if (!mine) return; mine = false; seat = null; figure?.sit(false, true); if (mode === 'walk') { mode = null; putAthlete(); } },
    };
  }
  function machine(spot, clip, char) {
    // in a tub or a pod: the machine's own picture below `cut` (a share of its height from the top) drawn again over the
    // athlete, so what's in the water or inside it is hidden (syncFront)
    cut = spot?.cut ? { id: spot.id, at: spot.cut } : null;
    setRide(spot?.bike && clip === 'ride' ? spot.bike : 0, spot?.hide || null, /female/.test(char?.model || '') ? 'female' : 'male');
    if (!spot) { if (mode === 'machine') { mode = null; putAthlete(); } return; }
    athlete(char);
    mode = 'machine';
    Object.assign(want, { u: spot.u, v: spot.v, y: spot.y ?? 0, yaw: spot.yaw ?? 0, scale: spot.scale ?? 2.52 });
    if (clipNow.name !== clip && clip !== 'ride') play(clip, { fade: 0.3 });
    putAthlete();
  }

  // ---- the treadmill's console, bars and near post, over the athlete running on it ----
  // Its picture is one flat card behind them; these parts of it (tools/cut-fronts.py) go on a card of their own, the
  // same size in the same place, nearer to us than the athlete.
  const frontOf = (src) => (/room-items\/Items\/treadmill-lv\d+-[ab]\.webp$/.test(src || '') ? src.replace(/\.webp$/, '-front.webp') : null);
  let front = null;   // { src, mesh, mat }
  let cut = null;      // { id, at }: the machine whose lower part goes over the athlete
  let lower = null;    // { at, mesh, mat }
  const lowerGeo = (at) => {
    const g = new THREE.BufferGeometry();
    const top = -1 + at;   // the card runs from y −1 (its top) to 0, its picture's v from 1 to 0
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, top, 0, 0.5, top, 0, 0.5, 0, 0, -0.5, 0, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1 - at, 1, 1 - at, 1, 0, 0, 0], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  };
  function syncLower() {
    const c = mode === 'machine' && figure && cut ? byId.get(cut.id) : null;
    if (lower && (!c || lower.at !== cut.at)) { cards.remove(lower.mesh); lower.mesh.geometry.dispose(); lower.mat.dispose(); lower = null; }   // (the picture is the card's own: kept)
    if (!c) return;
    if (!lower) {
      const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(lowerGeo(cut.at), mat); mesh.frustumCulled = false;
      cards.add(mesh); lower = { at: cut.at, mesh, mat };
    }
    const m = c.mesh;
    if (lower.mat.map !== c.mat.map) { lower.mat.map = c.mat.map; lower.mat.needsUpdate = true; }
    lower.mesh.position.set(m.position.x, m.position.y, viewOf(want.u, 0, want.v).z + NEARER + 3.5);
    lower.mesh.scale.copy(m.scale);
    lower.mesh.renderOrder = m.renderOrder;
    lower.mesh.visible = m.visible && !!c.mat.map;
    lower.mat.color.copy(c.mat.color); lower.mat.opacity = c.mat.opacity;
  }
  function syncFront() {
    syncLower();
    let c = null;
    if (mode === 'machine' && figure) {
      let best = 2.5;   // tiles: the machine the athlete stands on, its middle nearest them
      for (const k of byId.values()) {
        if (!k.box || !frontOf(k.src)) continue;
        const d = Math.hypot(k.box.cu - want.u, k.box.cv - want.v);
        if (d < best) { best = d; c = k; }
      }
    }
    if (front && (!c || front.src !== frontOf(c.src))) { cards.remove(front.mesh); front.mat.map?.dispose(); front.mat.dispose(); front = null; }
    if (!c) return;
    if (!front) {
      const src = frontOf(c.src);
      const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(cardGeo, mat); mesh.frustumCulled = false; mesh.visible = false;
      cards.add(mesh);
      front = { src, mesh, mat };
      const f = front;
      new THREE.TextureLoader().load(src, (tx) => {
        if (front !== f) { tx.dispose(); return; }
        tx.colorSpace = THREE.SRGBColorSpace; mat.map = tx; mat.needsUpdate = true; dirty = true; wake();
      });
    }
    const m = c.mesh;
    front.mesh.position.set(m.position.x, m.position.y, viewOf(want.u, 0, want.v).z + NEARER + 3.5);   // past the arm that swings towards us
    front.mesh.scale.copy(m.scale);
    front.mesh.renderOrder = m.renderOrder;
    front.mesh.visible = m.visible && !!front.mat.map;
    front.mat.color.copy(c.mat.color); front.mat.opacity = c.mat.opacity;
  }

  // ---- the builders at work (diorama-view.js): more figures on the floor, each walked by walker.js ----
  const workers = new Set();
  // a clip the builder hasn't got: the nearest one they have (the blue builder only has a happy walk)
  const clipFor = (f, name) => (f.has(name) ? name : name === 'walk' && f.has('walk-happy') ? 'walk-happy' : name);
  function worker(char) {
    const w = { rig: new THREE.Group(), sh: new THREE.Mesh(shadow.geometry, shadow.material), fig: null, u: 0, v: 0, yaw: 0, clip: 'idle', gone: false, seat: null };
    const shape = shapeOf(); w.rig.add(shape);
    w.rig.visible = false; w.sh.visible = false; w.sh.renderOrder = -6;
    scene.add(w.rig, w.sh);
    workers.add(w);
    const put = () => {
      const up = riseAt && G ? riseAt(w.u, w.v) / pxPerUp() : 0;
      w.rig.position.set(w.u, up, w.v); w.rig.rotation.y = w.yaw; w.rig.scale.setScalar(WALK_SCALE / CHAR_HEIGHT);
      w.rig.visible = w.sh.visible = true;
      w.sh.position.set(w.u, 0.01 + up, w.v); w.sh.scale.set(1.8 * WALK_SCALE / 2.52, 1, 1.8 * WALK_SCALE / 2.52);
      if (w.seat) { seatRig(w.rig, w.seat); w.sh.visible = false; }
      soft = true; wake();
    };
    (async () => {
      const { spawnChar } = await import('./char3d.js');
      // (a clubmate in the club room comes with their look; a builder is as painted)
      const uniforms = char.skin ? { uSkin: { value: new THREE.Vector3(...char.skin) }, uEye: { value: new THREE.Vector3(...char.eye) } } : null;
      const f = await spawnChar(L, { model: char.model, clips: char.clips, uniforms, gear: char.gear || [], hair: char.hair || null });
      if (w.gone) { f.dispose(); return; }
      w.fig = f; w.rig.remove(shape); w.rig.add(f.root);
      f.play(clipFor(f, w.clip), { fade: 0 }); if (w.seat) f.sit(true, true, w.seat.stool); f.update(0.2);
      put();
    })().catch((e) => console.warn('builder', e));
    return {
      size: WALK_SCALE / 2.52,   // walker.js slows a smaller body so its feet don't slide
      at: (u, v) => { w.u = u; w.v = v; put(); },
      setYaw: (r) => { w.yaw = r; put(); },
      play: (name, o) => { w.clip = name; if (w.fig) { w.fig.play(clipFor(w.fig, name), o); if (reduced()) w.fig.update(0.2); } dirty = true; wake(); },
      sit: (s) => { w.seat = s; w.fig?.sit(!!s, reduced() || asleep(), s?.stool); if (reduced() || asleep()) w.fig?.update(0.001); put(); },
      dispose: () => { if (w.gone) return; w.gone = true; workers.delete(w); scene.remove(w.rig, w.sh); w.fig?.dispose(); dirty = true; wake(); },
    };
  }

  /** A club pet (club-pets.js): its model and walk clip, driven by walker.js like a clubmate. `size`: its length
   *  against a person's height. Anything but a walk holds it still on the clip's first frame. */
  function pet(kind, size) {
    const w = { rig: new THREE.Group(), sh: new THREE.Mesh(shadow.geometry, shadow.material), fig: null, u: 0, v: 0, yaw: 0, clip: 'idle', gone: false, seat: null };
    w.rig.visible = false; w.sh.visible = false; w.sh.renderOrder = -6;
    scene.add(w.rig, w.sh);
    workers.add(w);
    let len = size * WALK_SCALE * 0.8;
    const put = () => {
      const up = riseAt && G ? riseAt(w.u, w.v) / pxPerUp() : 0;
      w.rig.position.set(w.u, up, w.v); w.rig.rotation.y = w.yaw;
      w.rig.visible = w.sh.visible = !!w.fig;
      w.sh.position.set(w.u, 0.01 + up, w.v); w.sh.scale.set(len / 2.2, 1, len / 2.2);
      soft = true; wake();
    };
    (async () => {
      const { loadGltf, rebindSkins } = await import('./char3d.js');
      const g = await loadGltf(L, `models/pets/pet-${kind}.glb`);
      if (w.gone) return;
      /* each pet gets its own copy: the loaded file is cached and shared, so two cats can't use one model */
      const root = g.scene.clone(true); rebindSkins(g.scene, root);
      const box = new THREE.Box3().setFromObject(root); const d = box.getSize(new THREE.Vector3());
      const k = len / Math.max(d.x, d.z, 0.001); root.scale.setScalar(k);
      root.position.y = -box.min.y * k;
      const mixer = new THREE.AnimationMixer(root); const act = g.animations[0] ? mixer.clipAction(g.animations[0]) : null;
      act?.play();
      w.fig = {
        root, update: (dt) => { if (act && /^walk/.test(w.clip)) mixer.update(dt); },
        hold: () => { if (act) { act.time = 0; mixer.update(0); } },
        dispose: () => { mixer.stopAllAction(); mixer.uncacheRoot(root); root.removeFromParent(); },   /* geometry and textures stay: they belong to the cached file */
      };
      if (!/^walk/.test(w.clip)) w.fig.hold();
      w.rig.add(root); put();
    })().catch((e) => console.warn('pet', e));
    return {
      size: (size * 0.8 * WALK_SCALE) / 2.52,
      at: (u, v) => { w.u = u; w.v = v; put(); },
      setYaw: (r) => { w.yaw = r; put(); },
      play: (name) => { w.clip = /^walk/.test(name) ? 'walk' : 'idle'; if (w.clip !== 'walk') w.fig?.hold(); dirty = true; wake(); },
      sit: () => {},
      dispose: () => { if (w.gone) return; w.gone = true; workers.delete(w); scene.remove(w.rig, w.sh); w.fig?.dispose(); dirty = true; wake(); },
    };
  }

  // ---- drawing: at once when the view moves, and FPS times a second while something moves ----
  // dirty: draw on the next frame (the view moved, a picture came in); soft: a figure moved, drawn with the
  // next figure frame (walker.js moves them every frame: drawing each of those was the screen's full rate)
  let dirty = true; let soft = false; let raf = 0; let last = 0; let lastT = 0; let onscreen = true;
  const unWake = onWake(() => { dirty = true; wake(); });
  const covered = () => document.body.classList.contains('base-covered');
  const paused = () => document.hidden || !onscreen || covered() || !canvas.isConnected;
  const io = new IntersectionObserver((es) => { onscreen = es.some((e) => e.isIntersecting); if (onscreen) { dirty = true; wake(); } });
  io.observe(layer.closest('.dg-world') || layer);   // the world is kept; the viewport is drawn anew
  const bodyObs = new MutationObserver(() => { dirty = true; wake(); });
  bodyObs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  const onVis = () => { dirty = true; wake(); };
  document.addEventListener('visibilitychange', onVis);
  function render() {
    if (!G || !V || !W) return;
    renderer.clear();
    // the lift going between floors (diorama-view.js): only the city and the tower show, the
    // room, its floor and what stands in it come back when it lands
    const lifting = world.classList.contains('is-lifting');
    const hide = lifting ? floorRoot.children.filter((ch) => ch !== cityUnder && ch.visible) : [];
    for (const ch of hide) ch.visible = false;
    renderer.render(floorScene, camera);
    for (const ch of hide) ch.visible = true;
    syncFront();
    if (!lifting) renderer.render(scene, camera);
    renderer.render(overScene, camera);
    dirty = false;
  }
  function drawNow() { if (paused()) { dirty = true; return; } render(); }
  const live = () => ((!!figure && !!mode) || [...workers].some((w) => w.fig)) && !reduced();
  function wake() { if (!raf && !paused()) raf = requestAnimationFrame(loop); }
  function loop(now) {
    raf = 0;
    if (paused()) return;
    let busy = false;
    for (const c of byId.values()) if (c.anim || c.from) busy = place(c, now) || busy;
    if (tapping(lastT ? Math.min(0.1, (now - lastT) / 1000) : 0.016)) busy = true;
    lastT = busy ? now : 0;
    if (busy) dirty = true;
    const walking = (!!figure && mode === 'walk' && clipNow.name === 'walk') || [...workers].some((w) => w.fig && /^walk/.test(w.clip));
    const fast = walking || (!!figure && mode === 'machine');   // (riding too)   // a walk or a run on a machine: the higher rate
    // a figure still walking finishes its walk; the rest hold still once nobody has touched the phone a while
    const moving = live() && (walking || !asleep());
    if ((moving || soft) && (!last || now - last >= 1000 / (fast ? FPS_WALK : FPS_IDLE) - 2)) {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      if (moving) {
        if (figure && mode === 'machine' && ride.bike) {
          // pedalling: the pose is worked out from the bike's cranks each frame (no clip)
          const p = BIKE_FIT.pose[ride.body] || {};
          ride.crank += dt * ((p.rpm || 75) / 60) * Math.PI * 2;
          ride.bike.spin(ride.crank);
          // worked out with the rig standing straight at the origin, in metres (as the club race does), then put back
          const was = [rig.position.clone(), rig.rotation.clone(), rig.scale.clone()];
          rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); rig.scale.setScalar(1); rig.updateMatrixWorld(true);
          poseRider(THREE, figure.root, ride.bike, p);
          rig.position.copy(was[0]); rig.rotation.copy(was[1]); rig.scale.copy(was[2]); rig.updateMatrixWorld(true);
        } else if (figure && mode) figure.update(dt);
        for (const w of workers) w.fig?.update(dt);
      }
      last = now;
      soft = false;
      dirty = true;
    }
    if (!moving && !soft) last = 0;
    if (dirty) render();
    if (moving || busy || soft) raf = requestAnimationFrame(loop);
  }

  // ---- picking: which item is under a point, by the pixels drawn (docs/THREE-ROOM.md, stage 4) ----
  // A tap through a picture's see-through corner reaches what's behind it. Each picture's alpha is
  // read once, small (64 px across), the first time a tap needs it. The cards are tried front to
  // back, as they're drawn: by renderOrder, then nearest the camera.
  const MASK = 64;
  const maskOf = (t) => {
    if (t.mask !== undefined) return t.mask;
    const im = t.tex?.image;
    if (!im?.width) return null;   // not in yet: asked again next time
    try {
      const w = MASK, h = Math.max(1, Math.round(MASK * t.aspect));
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const x = cv.getContext('2d', { willReadFrequently: true });
      x.drawImage(im, 0, 0, w, h);
      const d = x.getImageData(0, 0, w, h).data;
      const a = new Uint8Array(w * h);
      for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
      t.mask = { w, h, a };
    } catch { t.mask = null; }   // a picture that can't be read: its whole card counts
    return t.mask;
  };
  // is the world point (x, y) on a drawn pixel of card c?
  const solid = (c, x, y) => {
    if (c.model?.obj?.visible) return onModel(c.model.obj, x, y);
    const m = c.mesh; const sx = m.scale.x, sy = m.scale.y;
    if (!(sx > 0 && sy > 0)) return false;
    const u = (x - (m.position.x - sx / 2)) / sx;
    const v = (y - (m.position.y - sy)) / sy;   // from the picture's top
    if (u < 0 || u >= 1 || v < 0 || v >= 1) return false;
    const k = maskOf(c.t);
    if (!k) return true;
    return k.a[Math.floor(v * k.h) * k.w + Math.floor(u * k.w)] > 24;
  };
  /** The id of the item drawn at world px (x, y), or null; `slop` px round it if nothing's right there. */
  function pick(x, y, slop = 0) {
    const order = [...byId.values()].filter((c) => c.mesh.visible || c.model?.obj?.visible)
      .sort((a, b) => (b.mesh.renderOrder - a.mesh.renderOrder) || (b.mesh.position.z - a.mesh.position.z));
    for (const c of order) if (solid(c, x, y)) return c.id;
    if (slop > 0) {
      const around = [[slop, 0], [-slop, 0], [0, slop], [0, -slop], [slop, slop], [-slop, slop], [slop, -slop], [-slop, -slop]];
      for (const c of order) if (around.some(([dx, dy]) => solid(c, x + dx, y + dy))) return c.id;
    }
    return null;
  }

  return {
    setRoom, setView, body, machine, tint: athlete, worker, pet, pick, pickWall,
    /** How far a standing figure's head is over its feet, and one 'up' unit, in world px (name tags sit on top). */
    heights: () => (G ? { head: WALK_SCALE * pxPerUp(), up: pxPerUp() } : null),
    /** The people's light by the time of day: soft gold in the morning, orange at sunset, warm lamps at night. */
    daylight: (period) => {
      const L = { morning: [0xfff0e0, 1.5, 0xffe2c4, 2.4, 0x8fb8ff, 1.4], day: [0xffffff, 1.5, 0xfff5e6, 2.5, 0x6ea8ff, 1.8],
        sunset: [0xffe6d2, 1.35, 0xffb47e, 2.3, 0x8a7ad8, 1.3], night: [0xffd9b0, 1.15, 0xffc58a, 1.9, 0x5a6cc0, 1.2] }[period] || null;
      if (!L) return;
      amb.color.setHex(L[0]); amb.intensity = L[1]; key.color.setHex(L[2]); key.intensity = L[3]; rim.color.setHex(L[4]); rim.intensity = L[5];
      render();
    },
    /** World px of the top of a figure's head standing at tile (u, v), or sitting on a cushion `seat` tiles up: the
     *  same place the renderer draws it, for the name tags. */
    headAt: (u, v, seat = null) => {
      if (!G) return null;
      const up = riseAt ? riseAt(u, v) / pxPerUp() : 0;
      const y = up + (seat == null ? WALK_SCALE * 1.02 : seat + WALK_SCALE * 0.62);
      const p = viewOf(u, y, v);
      return [G[0] * p.x + G[1] * p.y + G[2], G[3] * p.x + G[4] * p.y + G[5]];
    },
    loading: () => ({ ...stats, spareMB: Math.round(spareBytes / 1048576) }),
    /** What one frame costs (for checking from the console): draw calls, triangles, textures, and a timed redraw. */
    cost: () => {
      const t0 = performance.now(); render(); renderer.getContext().finish(); const ms = performance.now() - t0;
      const { calls, triangles } = renderer.info.render; const { textures, geometries } = renderer.info.memory;
      return { calls, triangles, textures, geometries, ms: +ms.toFixed(2), px: [canvas.width, canvas.height], pics: pics.size, items: byId.size };
    },
    dispose() {
      queue.length = 0;
      for (const v of spare.values()) v.free();
      spare.clear(); spareBytes = 0;
      cancelAnimationFrame(raf); unWake(); mo.disconnect(); floorObs.disconnect(); cityObs.disconnect();
      for (const p of pics.values()) p.mesh.material.dispose();
      for (const src of [...cityTex.keys()]) { const t = cityTex.get(src); t.n = 1; dropCity(src, true); }
      picGeo.dispose();
      for (const m of [...overlay.children]) m.geometry.dispose();
      pic.mesh?.geometry.dispose(); pic.mesh?.material.dispose(); pic.tex?.dispose(); tapeTex.dispose(); shadowTex.dispose();
      for (const m of Object.values(M)) m.dispose(); io.disconnect(); bodyObs.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      for (const c of [...byId.values()]) remove(c);
      for (const w of [...workers]) { w.gone = true; w.fig?.dispose(); }
      figure?.dispose(); blob.dispose(); shapeTex.dispose(); shapeMat.dispose(); shadow.geometry.dispose(); shadow.material.dispose(); cardGeo.dispose();
      renderer.dispose();
    },
  };
}
