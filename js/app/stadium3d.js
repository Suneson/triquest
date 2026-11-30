// stadium3d.js: the stadium, the boss and the club's robot on its track (stadium-view.js).
//
// The ground is a picture of the stadium seen at a slant (icons/Stadium/stadium.webp, from
// tools/cut-stadium.py), laid flat on the ground and stretched down by 1/sin(tilt), so the camera,
// looking down at that same tilt, sees exactly the picture again. A point on its track is then a
// point on the ground, and the runners stand on it: big, so they read clearly on a phone.
//
// The track has two lanes: the boss runs in the inner one, the robot in the outer one. A lap is a
// km (js/core/stadium.js lapOf): each stands `f` of the way round its current lap. During the
// warm-up both wait just behind the start line. Between them, while they're less than a lap apart,
// a ribbon on the track shows the gap. The view is zoomed in, follows a runner (or both), can be
// dragged sideways and pinched out; a tap on a runner picks it (onPick).
//
// Drawn by the app's one WebGL renderer (gl-shared.js): at most 30 times a second, at most 1.5× the
// screen's sharpness, and not at all while hidden.

import { loadThree, webglOk } from './runner3d.js';
import { spawnChar, forgetGltf } from './char3d.js';
import { addView, ratio } from './gl-shared.js';

/**
 * The picture, measured by tools/cut-stadium.py, in its px: its size, the track's centre, the inner
 * kerb's half width and half height, and the track's width across (at a bend) and down (on a
 * straight). Redo these if the picture changes.
 */
const PIC = { w: 2048, h: 828, cx: 1024.7, cy: 417.7, innerX: 505.4, innerY: 112.7, across: 142.9, down: 82.5 };
/** The finish line, across the near straight's right-hand end: px right of the track's centre. */
const FINISH_X = 314.5;
const SIN = PIC.down / PIC.across;             // the camera's tilt: the track looks this squashed
const TILT = Math.asin(SIN);
// the track on the ground, in px of the picture across (x right, z towards the camera)
const R_IN = PIC.innerY / SIN;                 // the bends' inner radius
const HALF = PIC.innerX - R_IN;                // half a straight
const LANE = PIC.across / 2;
/** How tall a runner stands, in px of the ground: about four lanes, so they read clearly. */
const RUNNER_PX = 300;
// The scene is in the runners' units (a character is 1.8 tall): K units per px of the picture.
const K = 1.8 / RUNNER_PX;
/** Where they wait, px behind the start line: the boss just behind it, the robot a runner's width further back. */
const BEHIND = { 1: 70, 2: 250 };
/** The gap ribbon: px across, and its colours (the boss ahead, the robot ahead). */
const GAP_W = 18;
const GAP_BOSS = 0xFF6B4A;
const GAP_CLUB = 0x4FA3FF;

/**
 * Where a runner is `f` of the way round a lap from the finish line (or `back` px behind it), in
 * `lane` (1 inner, 2 outer; 1.5 between them), running anticlockwise as seen from above: right along
 * the near straight, round the right-hand bend, left along the far straight. { x, z, yaw } in px of
 * the ground from the track's centre, and the model's turn (it faces +z at 0).
 */
export function lanePoint(f, lane = 1, back = 0) {
  const R = R_IN + (lane - 0.5) * LANE;
  const per = 4 * HALF + 2 * Math.PI * R;
  const at = (s) => {
    s = ((s % per) + per) % per;
    if (s < 2 * HALF) return [-HALF + s, R];
    s -= 2 * HALF;
    if (s < Math.PI * R) { const a = s / R; return [HALF + R * Math.sin(a), R * Math.cos(a)]; }
    s -= Math.PI * R;
    if (s < 2 * HALF) return [HALF - s, -R];
    s -= 2 * HALF;
    const a = s / R; return [-HALF - R * Math.sin(a), -R * Math.cos(a)];
  };
  const s = HALF + FINISH_X + f * per - back;
  const [x, z] = at(s); const [x2, z2] = at(s + 1);
  return { x, z, yaw: Math.atan2(x2 - x, z2 - z) };
}

/**
 * Mount the stadium in `host`. `boss`: js/core/stadium.js BOSSES entry; `robot`: { model, clips,
 * warmup, waiting } (ROBOT there). Returns the controls (below), or null without WebGL.
 */
export async function mountStadium(host, boss, robot) {
  if (!webglOk()) return null;
  const L = await loadThree();
  const { THREE } = L;
  const canvas = document.createElement('canvas');
  canvas.className = 'st-canvas';
  host.prepend(canvas);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xeaf2ff, 0x2a3550, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-3, 6, 4); scene.add(key);

  // the ground: the picture, stretched down so the tilted camera sees it as painted
  const tex = await new Promise((res, rej) => new THREE.TextureLoader().load(new URL('../../icons/Stadium/stadium.webp', import.meta.url).href, res, undefined, rej));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(PIC.w * K, (PIC.h / SIN) * K),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set((PIC.w / 2 - PIC.cx) * K, 0, ((PIC.h / 2 - PIC.cy) / SIN) * K);
  ground.renderOrder = -1;
  scene.add(ground);

  // a soft shadow under each runner
  const blobTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    r.addColorStop(0, 'rgba(5,12,30,.45)'); r.addColorStop(1, 'rgba(5,12,30,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const blobGeo = new THREE.PlaneGeometry(1, 0.6);
  const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false });

  // the gap: a ribbon on the track between the lanes, from the one behind to the one ahead
  const gapMat = new THREE.MeshBasicMaterial({ color: GAP_BOSS, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const gapMesh = new THREE.Mesh(new THREE.BufferGeometry(), gapMat);
  gapMesh.renderOrder = 0; gapMesh.visible = false; scene.add(gapMesh);
  const setGap = (from, to, bossAhead) => {
    let span = to - from; span -= Math.floor(span);
    if (!(span > 0.002)) { gapMesh.visible = false; return; }
    const n = Math.max(4, Math.ceil(span * 160));
    const pos = []; const idx = [];
    for (let i = 0; i <= n; i++) {
      const p = lanePoint(from + (span * i) / n, 1.5);
      // across the way round: the yaw's right angle on the ground
      const nx = Math.cos(p.yaw), nz = -Math.sin(p.yaw);
      // narrow at both ends, so it reads as a line between them
      const t = i / n; const half = (GAP_W / 2) * Math.min(1, 4 * Math.min(t, 1 - t) + 0.25);
      pos.push((p.x - nx * half) * K, 0.015, (p.z - nz * half) * K, (p.x + nx * half) * K, 0.015, (p.z + nz * half) * K);
    }
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    gapMesh.geometry.dispose();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    gapMesh.geometry = g;
    gapMat.color.set(bossAhead ? GAP_BOSS : GAP_CLUB);
    gapMesh.visible = true;
  };

  let gone = false;
  // the runners: the boss (inner lane) and the robot (outer lane), each in a group on the ground
  const runner = async (who, lane) => {
    const rig = new THREE.Group(); scene.add(rig);
    const blob = new THREE.Mesh(blobGeo, blobMat); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.01; rig.add(blob);
    let figure = null;
    try { figure = await spawnChar(L, { model: who.model, clips: who.clips }); rig.add(figure.root); } catch { /* the stadium shows without them */ }
    return { rig, figure, lane, list: [], at: 0, timer: 0, f: 0, warm: true, p: null, clip: null, speed: 1 };
  };
  const [B, R] = await Promise.all([runner(boss, 1), robot ? runner(robot, 2) : null]);
  const all = [B, R].filter(Boolean);
  if (gone) return null;

  // a clip at a time from `list`, round and round
  const cycle = (r, list) => {
    clearTimeout(r.timer);
    r.clip = null;
    r.list = (list || ['idle']).filter((c) => r.figure?.has(c));
    r.at = 0;
    const next = () => {
      if (!r.list.length || gone) return;
      const clip = r.list[r.at++ % r.list.length];
      r.figure.play(clip, { fade: 0.3 });
      if (r.list.length > 1) r.timer = setTimeout(next, Math.max(3, r.figure.length(clip) || 6) * 1000);
    };
    next();
  };
  // one clip (the first of `clips` it has), at `speed`; the same again changes nothing
  const act = (r, clips, speed = 1) => {
    if (!r?.figure) return false;
    const c = [clips].flat().find((x) => r.figure.has(x));
    if (!c) return false;
    if (r.clip === c && r.speed === speed) return true;
    clearTimeout(r.timer); r.list = [];
    r.figure.play(c, { fade: 0.25, speed });
    r.clip = c; r.speed = speed;
    return true;
  };

  const place = (r) => {
    // waiting behind the start line, facing us, in the warm-up; on the track, facing the way round
    const p = r.warm ? lanePoint(0, r.lane, BEHIND[r.lane]) : lanePoint(r.f, r.lane);
    r.rig.position.set(p.x * K, 0, p.z * K);
    r.rig.rotation.y = r.warm ? 0 : p.yaw;
    r.p = p;
  };

  // the camera: orthographic, tilted to the picture's slant, zoomed in so the runners read
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
  let w = 1, h = 1, scale = 1;        // css px per px of the picture
  // zoom: 1 is the close view (base); pinched out, down to the whole picture across the screen
  let base = 1, zoom = 1;
  const minZoom = () => Math.min(1, w / (PIC.w * base));
  let camX = 0, follow = true, dragged = null, followAt = 0;
  const mid = PIC.w / 2 - PIC.cx;     // the picture's middle, from the track's centre
  const aim = () => {
    const room = Math.max(0, (PIC.w * scale - w) / 2 / scale);
    camX = Math.max(mid - room, Math.min(mid + room, camX));
    const hw = (w / 2 / scale) * K, hh = (h / 2 / scale) * K;
    camera.left = -hw; camera.right = hw; camera.top = hh; camera.bottom = -hh;
    // looking at the picture's middle row, camX across
    const tz = ((PIC.h / 2 - PIC.cy) / SIN) * K;
    camera.position.set(camX * K, Math.sin(TILT) * 100, tz + Math.cos(TILT) * 100);
    camera.lookAt(camX * K, 0, tz);
    camera.updateProjectionMatrix();
  };
  let view = null;
  const fit = () => {
    w = host.clientWidth || 1; h = host.clientHeight || 1;
    // the track fills the room between the top band and the buttons at the foot: the picture 62% of
    // the screen high (its stands go under the bands), never narrower than the screen; drag left and
    // right for the rest. Sharpness at most 1.5×: a whole screen of 3D is a big draw.
    base = Math.max(w / PIC.w, (h * 0.62) / PIC.h);
    zoom = Math.max(minZoom(), Math.min(1, zoom));
    scale = base * zoom;
    const r = Math.min(1.5, ratio());
    view.size(w * r, h * r);
    aim();
  };

  const frames = new Set();
  // who the camera keeps in view: 'boss', 'robot', or 'both' (between them while they fit)
  let target = 'boss';
  const followX = () => {
    if (target === 'robot' && R?.p) return R.p.x;
    if (target === 'both' && R?.p && B.p && Math.abs(R.p.x - B.p.x) * scale < w * 0.7) return (R.p.x + B.p.x) / 2;
    if (target === 'both' && R?.p && B.p) return R.p.x;   // too far apart: the club's robot
    return B.p?.x ?? 0;
  };
  view = addView(THREE, {
    canvas, scene, camera, fps: 30,
    live: () => true,
    tick: (dt, now) => {
      for (const r of all) r.figure?.update(dt);
      if (!dragged && !follow && now > followAt) follow = true;
      if (follow) { camX += (followX() - camX) * Math.min(1, dt * 2.5); aim(); }
    },
    after: () => { for (const fn of frames) fn(); },
  });
  const ro = new ResizeObserver(fit); ro.observe(host);

  // zoom to `nz`, keeping the point under screen x `cx` where it is
  const zoomTo = (nz, cx) => {
    const at = camX + (cx - w / 2) / scale;
    zoom = Math.max(minZoom(), Math.min(1, nz));
    scale = base * zoom;
    camX = at - (cx - w / 2) / scale;
    aim(); view.draw();
  };

  const v = new THREE.Vector3();
  const project = (x, y, z) => {
    v.set(x, y, z).project(camera);
    return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h };
  };
  const head = (r) => (r?.p ? project(r.p.x * K, 2.0, r.p.z * K) : null);
  // a runner on the screen: head, feet, and which way it's going (screen radians, for the boost trail)
  const body = (r) => {
    if (!r?.p) return null;
    const ft = project(r.p.x * K, 0, r.p.z * K);
    const yaw = r.rig.rotation.y;
    const ahead = project((r.p.x + Math.sin(yaw) * 30) * K, 0, (r.p.z + Math.cos(yaw) * 30) * K);
    return { head: head(r), foot: ft, dir: Math.atan2(ahead.y - ft.y, ahead.x - ft.x) };
  };
  // which runner is under host px (x, y), if any: the nearer one to the finger across
  const pick = (x, y) => {
    let best = null; let bd = Infinity;
    for (const [n, r] of [['boss', B], ['robot', R]]) {
      const b = body(r); if (!b) continue;
      const tall = b.foot.y - b.head.y; const wide = Math.max(44, tall * 0.5);
      if (x < b.foot.x - wide / 2 || x > b.foot.x + wide / 2 || y < b.head.y - 24 || y > b.foot.y + 16) continue;
      const d = Math.abs(x - b.foot.x); if (d < bd) { bd = d; best = n; }
    }
    return best;
  };
  let onPick = null;

  // drag sideways to look round the track, pinch to zoom, tap a runner to pick it; it goes back to
  // following a little later
  const pts = new Map(); let pinch = null; let press = null;
  const box = () => canvas.getBoundingClientRect();
  const spread = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, cx: (a.x + b.x) / 2 - box().left }; };
  canvas.addEventListener('pointerdown', (e) => {
    press = pts.size ? null : { x: e.clientX, y: e.clientY, at: performance.now() };
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); follow = false; canvas.setPointerCapture(e.pointerId);
    if (pts.size === 2) { dragged = null; pinch = { ...spread(), zoom }; } else if (pts.size === 1) dragged = { x: e.clientX, camX };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size >= 2) { const s = spread(); zoomTo(pinch.zoom * (s.d / pinch.d), s.cx); return; }
    if (!dragged) return;
    camX = dragged.camX - (e.clientX - dragged.x) / scale; aim(); view.draw();
  });
  const up = (e) => {
    pts.delete(e.pointerId);
    const tap = press && !pts.size && e.type === 'pointerup' && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 10 && performance.now() - press.at < 500;
    press = null;
    if (pts.size < 2) pinch = null;
    // one finger left after a pinch: it drags on from where it is
    if (pts.size === 1) { const [p] = pts.values(); dragged = { x: p.x, camX }; return; }
    if (pts.size) return;
    dragged = null; followAt = performance.now() + 5000;
    if (tap) {
      const b = box(); const n = pick(e.clientX - b.left, e.clientY - b.top);
      if (n) { onPick?.(n); follow = true; }
    }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault(); follow = false; followAt = performance.now() + 5000;
    zoomTo(zoom * Math.exp(-e.deltaY * 0.002), e.clientX - box().left);
  }, { passive: false });

  for (const r of all) { place(r); cycle(r, r === B ? boss.warmup : robot.warmup); }
  camX = followX();
  fit();
  const who = (n) => (n === 'robot' ? R : B);
  return {
    /**
     * Both runners by their km (a lap is a km): each stands its km's fraction of the way round, with
     * the gap ribbon between them while they're less than a lap apart (`gap` false hides it).
     */
    setKm(bossKm, robotKm, gap = true) {
      const fb = ((bossKm % 1) + 1) % 1, fr = ((robotKm % 1) + 1) % 1;
      if (B.f !== fb) { B.f = fb; place(B); }
      if (R && R.f !== fr) { R.f = fr; place(R); }
      const d = bossKm - robotKm;
      if (!gap || !R || B.warm || Math.abs(d) >= 1) gapMesh.visible = false;
      else if (d >= 0) setGap(fr, fb, true); else setGap(fb, fr, false);
      view.draw();
    },
    /** Warming up on the start line (true) or racing (false): both run (their clips are the view's). */
    setWarm(on) {
      if (on === B.warm) return;
      for (const r of all) { r.warm = on; place(r); }
      if (on) { cycle(B, boss.warmup); if (R) cycle(R, robot.warmup); gapMesh.visible = false; }
      follow = true; view.draw();
    },
    /** Play one clip on 'boss' or 'robot' (the first of `clips` it has) at `speed`; false if it has none. */
    act: (n, clips, speed = 1) => { const ok = act(who(n), clips, speed); view.draw(); return ok; },
    /** Go round a list of clips on 'boss' or 'robot'. */
    cycle: (n, list) => { const r = who(n); if (r) cycle(r, list); },
    /** Does 'boss' or 'robot' have this clip? */
    has: (n, clip) => !!who(n)?.figure?.has(clip),
    /** Keep 'boss', 'robot' or 'both' in view. */
    follow(n) { target = n; follow = true; },
    /** The runners' heads, for the tags over them. */
    heads: () => ({ boss: head(B), robot: head(R) }),
    /** The runners on the screen: { boss, robot }, each { head, foot, dir } in host px. */
    bodies: () => ({ boss: body(B), robot: body(R) }),
    /** The finish line on the screen: its middle and how wide both lanes are there, in host px. */
    finish() {
      const a = lanePoint(0, 0.4), c = lanePoint(0, 2.6), m = lanePoint(0, 1.5);
      const pa = project(a.x * K, 0, a.z * K), pc = project(c.x * K, 0, c.z * K), pm = project(m.x * K, 0, m.z * K);
      return { x: pm.x, y: pm.y, w: Math.hypot(pc.x - pa.x, pc.y - pa.y) };
    },
    /** A tap on a runner: fn('boss' | 'robot'). */
    onPick(fn) { onPick = fn; },
    onFrame: (fn) => { frames.add(fn); return () => frames.delete(fn); },
    dispose() {
      gone = true; view.dispose(); ro.disconnect();
      for (const r of all) { clearTimeout(r.timer); r.figure?.dispose(); }
      ground.geometry.dispose(); ground.material.dispose(); tex.dispose();
      gapMesh.geometry.dispose(); gapMat.dispose();
      blobGeo.dispose(); blobMat.dispose(); blobTex.dispose();
      // the boss and the robot are only ever seen here: off the GPU until the stadium opens again
      for (const url of [boss.model, boss.clips, robot?.model, robot?.clips]) if (url) forgetGltf(url);
      canvas.remove();
    },
  };
}
