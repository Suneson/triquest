// bluff3d.js: the club race's course (js/app/bluff-view.js), a relay by the sea: your club on the left, theirs on the
// right, coming towards us, one person a team at a time, each in their own sport: a lane is a road or a pool. The camera
// stays with them, so the world runs away from it.
//   show(teams, opts)   who is on the course, how far ahead each team is, fog, or the winners at the end
//   pass(from, to)      your club's handover, a touch of hands, as a little film: any sport into any other
//   finale(opts)        all of it: the start, pair after pair with their km going up, the handovers, then the team that runs out of km is left behind
// Nothing here is a video: it's played with everyone's own outfit. The moves: tools/retarget-tripo.mjs; the riders:
// js/app/bike-rider.js, whose armTo() makes two hands meet. The world: bluff-set.js.

import { loadThree, webglOk } from './runner3d.js';
import { spawnChar, letGo } from './char3d.js';
import { loadBike, poseRider, offBike, armTo } from './bike-rider.js';
import { buildSet, WATER } from './bluff-set.js';
import { BIKE_FIT } from '../core/bike-fit.js';
import { RACE_MOVES } from '../core/race-moves.js';
import { addView, ratio } from './gl-shared.js';

const LANE = 1.05;         // a lane's middle, from the line
const TALL = 1.75;
const SPEED = { swim: 2.4, bike: 8.5, run: 5.2 };   // the world, m/s
const BIKES = [9, 6];      // your club's bike, theirs
const FLOAT = -0.62;       // a swimmer's feet (the clip swims above them)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
/** 0..1 as t goes from a to b. */
const span = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
/** How far a clip's figure has gone after t seconds of it. */
const went = (clip, t) => { const m = RACE_MOVES[clip]; const i = clamp(t * 10, 0, m.length - 1); const a = Math.floor(i); return m[a] + (m[Math.min(m.length - 1, a + 1)] - m[a]) * (i - a); };

/** Into `host` (positioned): the canvas, and the names over it. Null when the device can't draw WebGL. */
export async function mountRoad(host, { still = false, map = 'village', clear = null } = {}) {
  if (!webglOk()) return null;
  const L = await loadThree();
  const { THREE } = L;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const canvas = document.createElement('canvas');
  canvas.className = 'bl-canvas'; canvas.setAttribute('aria-hidden', 'true');
  const tags = document.createElement('div');
  tags.className = 'bl-tags'; tags.setAttribute('aria-hidden', 'true');
  host.append(canvas, tags);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 90);
  let view = null;
  const set = buildSet(THREE, () => view?.draw(), map);
  const { scene, arch, clouds, splash } = set;

  let dead = false; let lanes = ['run', 'run']; let on = [null, null]; let waits = [false, false]; let moving = !still; let boost = 1; let clock = 0; let slow = 1; let foggy = false;
  let lead = [0, 0]; const leadNow = [0, 0];
  const men = new Map();   // key -> { key, team, sport, group, fig, at: where a film puts it, arm, act, foot: off the bike }
  let order = [[], []];    // the keys of each team, in the order they race
  // each cyclist has their own bike: in a bike race a handover puts two riders of one club on screen at once
  let peels = []; let words = '';   // the arch's sign once it's over
  let film = null;         // { segs: [{ dur, start(), step(t) }], i, t, done }
  let shot = null;         // a film's camera: { p, l, cut } (null: the race's own; cut: no names)
  const speed = (i) => (moving && !waits[i] ? SPEED[lanes[i]] * boost : 0);
  const surface = (what) => (what === 'swim' ? 'pool' : 'road');
  /** Who is on each lane now; someone who hasn't started stands waiting. */
  const onCourse = (keys) => { on = keys; lanes = keys.map((k, i) => (men.get(k) && !waits[i] ? men.get(k).sport : 'run')); set.ground(lanes.map(surface)); };
  /** A film's ground: what the one who arrives is on, and what comes after it. */
  const stageOf = (back, edge, front) => set.ground([surface(back), surface(back)], edge, surface(front));

  /** Into the move of its sport. */
  const pose = (m, fade = 0.3) => {
    if (!m.fig) return;
    m.foot = false;
    if (m.sport !== 'bike') m.fig.play(waits[m.team] ? 'ready' : !moving ? 'idle' : m.sport === 'swim' ? 'crawl' : 'run', { fade });
  };
  const v = V();
  const step = (m, dt) => {
    const g = m.group; g.rotation.set(0, 0, 0);
    for (const [b, q] of m.undo || []) b.quaternion.copy(q);
    m.undo = null;
    if (m.at) g.position.copy(m.at);
    else {
      g.position.set((m.team ? 1 : -1) * LANE + Math.sin(clock * 1.1 + m.team * 2) * (moving ? 0.05 : 0), m.sport === 'swim' && !waits[m.team] ? FLOAT + Math.sin(clock * 2.3 + m.team) * 0.03 : 0, leadNow[m.team]);
      if (m.sport === 'swim' && moving && !waits[m.team] && m.fig && Math.random() < dt * 9) splash(g.position.x + (Math.random() - 0.5) * 0.7, WATER, g.position.z + 0.35, 1, 0.55);
    }
    if (m.act) trick(m, dt);
    if (!m.fig) return;
    const bike = m.bike;
    if (m.sport === 'bike' && bike && !m.foot) {
      if (bike.root.parent !== g) g.add(bike.root);
      // the pose is worked out standing straight, then the whole of it leans
      const was = g.rotation.clone(); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
      m.crank = (m.crank ?? m.team) + dt * (m.pedal ?? (speed(m.team) ? 8.5 : 0));
      bike.spin(m.crank); poseRider(THREE, m.fig.root, bike, BIKE_FIT.pose[m.body]); g.rotation.copy(was);
      if (speed(m.team) && !m.at) g.rotation.z += Math.sin(m.crank) * 0.035;
    } else m.fig.update(dt);
    if (m.arm?.k > 0) { g.updateMatrixWorld(true); m.undo = armTo(THREE, m.fig.root, m.arm.side, m.arm.to, m.arm.k); }
  };
  // a banana: over it, or down. In the water it's a leap or a dunk, on the bike a hop or a skid
  const trick = (m, dt) => {
    const a = m.act; a.t += dt; const g = m.group; const k = clamp(a.t / a.dur, 0, 1); const up = Math.sin(k * Math.PI); const wet = m.sport === 'swim';
    if (m.sport === 'run') {
      if (a.kind === 'slip') g.position.z -= 2.4 * ease(span(a.t, 0.2, 1.5)) * (1 - ease(span(a.t, 2, 3)));
      if (a.kind === 'slip' && !a.up && a.t > 1.75) { a.up = true; m.fig?.play('run-fast', { fade: 0.45 }); }
      if (a.kind === 'jump' && k === 1) m.fig?.play('run-fast', { fade: 0.2 });
    } else if (a.kind === 'jump') { g.position.y += up * (wet ? 0.95 : 0.6); if (k < 1) g.rotation.x = Math.cos(k * Math.PI) * (wet ? -0.7 : -0.25); } else {
      if (wet) g.position.y -= up * 0.6;
      g.position.z -= up * 1.1;
      if (!wet) { g.rotation.y = Math.sin(k * 14) * 0.45 * (1 - k); g.rotation.z = Math.sin(k * 11) * 0.3 * (1 - k); }
    }
    if (wet && (k === 1 || a.kind === 'slip') && !a.wet) { a.wet = true; splash(g.position.x, WATER, g.position.z + 0.3, 12, 1.3); }
    if (k === 1) m.act = null;
  };
  const tick = (real) => {
    const dt = real * slow; clock += dt;
    const d = [speed(0), speed(1)].map((x) => x * dt);
    set.move(d, dt, clock);
    for (const p of peels) { p.position.z -= d[p.position.x > 0 ? 1 : 0] * 0.9; if (p.position.z < -12) p.visible = false; }
    for (const i of [0, 1]) leadNow[i] += (lead[i] - leadNow[i]) * Math.min(1, dt * 1.6);
    if (film) {
      film.t += dt; let s = film.segs[film.i];
      if (film.t >= s.dur) {
        s.step?.(s.dur); film.t -= s.dur; s = film.segs[++film.i];
        if (s) s.start?.(); else { const { done } = film; film = null; shot = null; slow = 1; done(); }
      }
      s?.step?.(film.t);
    }
    for (const m of men.values()) {
      const seen = m.at ? true : on[m.team] === m.key && !shot?.cut;
      m.group.visible = m.shadow.visible = seen; m.tag.classList.toggle('is-out', !seen || !!shot?.cut);
      if (!seen) continue;
      step(m, dt);
      if (m.hips) { m.group.updateMatrixWorld(true); m.hips.getWorldPosition(v); } else v.copy(m.group.position);   // under the hips: a victory dance steps about
      m.shadow.visible = m.group.position.y > -0.05; m.shadow.position.set(v.x, 0.015, v.z);
    }
    look();
  };
  let home = { p: V(0, 2.1, 7), l: V(0, 0.9, 0) };
  // the winners under the arch: the sign clear of the score bar at the top, their names at their feet
  let ended = false;
  // On a tall screen the level shot would sit the camera under the ground (the track gone, the winners floating): there it
  // stays at eye height and tilts down, the sign still at the top, the track filling the rest.
  const endShot = () => {
    const h = host.clientHeight || 1; const bar = Math.min(0.4, ((clear?.() ?? 58) + 8) / h); /* `clear`: px the score bar covers at the top, notch included */ const half = Math.tan(camera.fov * Math.PI / 360);
    const H = Math.max(4.75 / (1 - bar), 4.2 / camera.aspect); const D = H / 2 / half; const top = 3.65 + H * bar; const y = top - H / 2;
    if (y >= 1.3) return { p: V(0, y, D), l: V(0, y, 0) };
    const eye = 1.5; const pitch = Math.atan((top - eye) / D) - Math.atan(half);
    return { p: V(0, eye, D), l: V(0, eye + D * Math.tan(pitch), 0) };
  };
  const look = () => { const c = shot || home; camera.position.copy(c.p); camera.lookAt(c.l); };
  const label = () => {
    tags.classList.toggle('is-end', ended);
    const w = host.clientWidth; const h = host.clientHeight;
    for (const m of men.values()) {
      if (!m.group.visible) continue;
      v.copy(m.group.position); v.y = m.group.position.y < -0.3 ? 0.6 : m.act?.kind === 'slip' && m.sport === 'run' ? 1.5 : m.group.position.y + TALL + 0.2; v.project(camera);
      if (ended) { v.copy(m.at || m.group.position); v.y = -0.12; v.project(camera); }
      m.tag.style.transform = `translate(-50%,${ended ? 0 : -100}%) translate(${clamp((v.x + 1) / 2 * w, film ? 68 : 0, film ? w - 68 : w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px)`;
    }
  };
  view = addView(THREE, { canvas, scene, camera, tick, fps: 40, live: () => !dead && !still, after: label, toneMapping: THREE.NoToneMapping });
  const fit = () => {
    const w = host.clientWidth || 1; const h = host.clientHeight || 1; const r = ratio();
    view.size(w * r, h * r); const aspect = w / h; camera.aspect = aspect;
    const tall = aspect < 0.8; camera.fov = tall ? 50 : 36;
    const z = 1.65 / (Math.tan(camera.fov * Math.PI / 360) * Math.min(aspect, 1.05));   // both lanes in view
    home = tall ? { p: V(0, 2.7, z * 1.35), l: V(0, 1.05, 0) } :   // a step back on a phone: the leader near the camera still leaves the other lane (and its bike) in view
      { p: V(0, 2.3, z + 1.6), l: V(0, 1.62, 0) };
    camera.updateProjectionMatrix(); if (ended) shot = endShot(); look(); view.draw();
  };
  const ro = new ResizeObserver(fit); ro.observe(host); fit();

  const drop = (m) => {
    const b = m.bike; if (b?.root.parent === m.group) m.group.remove(b.root);
    scene.remove(m.group, m.shadow); m.tag.remove(); m.off = true;
    if (m.fig) { m.fig.dispose(); letGo(m.fig.urls); }
  };
  const wheels = (m) => loadBike(L, BIKES[m.team]).then((b) => {
    const n = BIKE_FIT.bikes[BIKES[m.team]] || {}; b.root.scale.setScalar(n.s ?? 1); b.root.position.set(n.x || 0, n.y || 0, n.z || 0); m.bike = b;
  }).catch(() => {});
  const add = (r, team) => {
    const m = { key: r.key, team, sport: r.sport, body: r.body || 'male', group: new THREE.Group(), shadow: set.shadow(), tag: document.createElement('div'), fig: null, act: null, at: null, arm: null };
    m.tag.className = `bl-tag is-${team ? 'them' : 'us'} is-out`;
    tags.append(m.tag); scene.add(m.group, m.shadow); men.set(r.key, m);
    m.ready = Promise.all([spawnChar(L, { ...r.char, moves: `models/chars/race-${m.body}-clips.glb` }), r.sport === 'bike' ? wheels(m) : null]).then(([f]) => {
      if (dead || m.off) { f.dispose(); letGo(f.urls); return; }
      m.fig = f;
      f.play('idle', { fade: 0 }); f.update(0); f.root.updateMatrixWorld(true);
      const box = new THREE.Box3(); f.root.traverse((o) => { if (o.isBone) box.expandByPoint(o.getWorldPosition(v)); });
      const k = TALL / Math.max(0.2, (box.max.y - box.min.y) * 1.08);
      f.root.scale.multiplyScalar(k); f.root.position.y = -box.min.y * k;
      m.group.add(f.root);
      f.root.traverse((o) => { if (!o.isBone) return; if (/Hips$/.test(o.name)) m.hips ||= o;  });
      pose(m, 0); if (m.sport !== 'bike') f.update(0.11 + team * 0.2);
      if (still) tick(0);
      view.draw();
    }).catch(() => {});
    return m;
  };

  // ---- the films -----------------------------------------------------------------------------
  const calm = () => {
    for (const m of men.values()) { m.at = null; m.arm = null; m.act = null; m.pedal = undefined; m.foot = false; }
    slow = 1; shot = null; ended = false; set.sign(''); set.haze(0); for (const p of peels) scene.remove(p); peels = [];
  };
  const cam = (a, b, la, lb, k) => { shot = { p: a.lerp(b, k), l: la.lerp(lb, k), cut: true }; };
  const X = -LANE;
  /** f1, f2, ... each once, in turn. */
  const steps = () => { let did = 0; return (n, f) => { if (did < n) { did = n; f(); } }; };
  /** The hands meet: a slap, and it's the other one's turn. */
  const slap = (C, a, b, say) => { splash(C.x, C.y, C.z, 9, 0.45); say?.(a.key, b.key); };
  /** Off they go: the rider pedals, the runner runs. A swimmer waits for the dive. */
  const away = (b, e) => { if (b.sport === 'bike') b.pedal = 3 + e * 7; return b.sport === 'swim' ? 0 : (b.sport === 'bike' ? 3.6 : 2.6) * e * e; };
  /** Out of the pool, dripping, and a touch of hands. */
  const fromPool = (a, b, say) => {
    const C = V(X - 0.4, 1.12, 1.64); let once = steps(); const far = b.sport === 'swim' ? 3.9 : 4.25; const SWIM = 1.1;   // a bit more of the swim before the edge
    return { dur: far + SWIM, start() {
      calm(); once = steps(); moving = false; stageOf('swim', 0, 'run'); a.at = V(X, FLOAT, -3.8 - 2.35 * SWIM); b.at = V(X - 0.85, 0, 1.95); b.pedal = 0;
      a.fig.play('crawl', { fade: 0, speed: 1.25 }); if (b.sport !== 'bike') b.fig.play('ready', { fade: 0 });
      a.arm = { side: 'Right', to: C, k: 0 }; b.arm = { side: 'Left', to: C.clone().add(V(0, 0.02, 0.1)), k: 0 };
    }, step(sec) {
      const now = sec - SWIM;
      const t = now < 1.85 ? now : now + 0.45;   // (nobody stands about on the edge)
      if (t < 1.3) { a.at.z = -3.8 + 2.35 * t; if (Math.random() < 0.3) splash(X + (Math.random() - 0.5) * 0.7, WATER, a.at.z + 0.4, 2, 0.8); } else {
        once(1, () => { a.fig.play('climb', { fade: 0.18, once: true }); splash(X, WATER, -0.5, 18, 1.5); });
        a.at.z = -0.75 + 0.95 * ease(span(t, 1.3, 2.1)) + 0.5 * ease(span(t, 2.45, 3.2)); a.at.y = FLOAT * (1 - ease(span(t, 1.3, 1.85)));
        if (t > 1.5 && t < 2.6 && Math.random() < 0.35) splash(X, 0.9 + Math.random() * 0.4, a.at.z, 1, 0.35);
      }
      if (t > 2.35) once(2, () => a.fig.play('give', { fade: 0.2, speed: 1.25, once: true }));
      a.arm.k = ease(span(t, 2.75, 3.2)) * (1 - span(t, 3.4, 3.7)); b.arm.k = ease(span(t, 2.1, 2.8)) * (1 - ease(span(t, 3.4, 3.85)));
      slow = t > 3.12 && t < 3.45 ? 0.28 : 1;
      if (t > 3.22) once(3, () => slap(C, a, b, say));
      if (t > 3.55) { if (b.sport === 'run') once(4, () => b.fig.play('run-fast', { fade: 0.25 })); b.at.z = 1.95 + away(b, t - 3.55); }
      if (t > 3.8) once(5, () => a.fig.play('cheer', { fade: 0.3 }));
      if (t < 1.35) cam(V(X + 1.35, 0.75, 1.9), V(X + 1.15, 0.65, 1.3), V(X, -0.05, -2.6), V(X, 0, -0.9), span(t, -SWIM, 1.35));
      else if (t < 2.4) cam(V(X + 1.9, 0.5, 2.5), V(X + 1.5, 0.7, 2.9), V(X, 0.35, -0.2), V(X - 0.1, 0.85, 0.3), ease(span(t, 1.35, 2.5)));
      else if (t < 3.8) cam(V(X + 0.75, 1.5, 5.9), V(X + 0.3, 1.4, 4.9), V(X - 0.4, 0.95, 1.2), C.clone(), ease(span(t, 2.5, 3.4)));
      else cam(V(X + 0.5, 0.55, 7.2), V(X + 0.4, 0.5, 7.9), V(X - 0.5, 0.95, 2.4), V(X - 0.7, 0.9, 4.6), span(t, 3.8, 5));
    } };
  };
  /** In by road, on the bike or on foot, and a touch of hands in passing. A runner is already going. */
  const fromRoad = (a, b, say) => {
    const C = V(); const HIT = 2; let once = steps(); const goes = b.sport === 'run'; const off = goes ? 0 : 2.5;
    return { dur: b.sport === 'swim' ? 2.7 : 3.2, start() {
      calm(); once = steps(); moving = false; stageOf('run', null, 'run'); a.at = V(X + 0.48, 0, -10); b.at = V(X - 0.36, 0, off); b.pedal = 0;
      if (a.sport === 'run') a.fig.play('run-fast', { fade: 0 });
      if (b.sport !== 'bike') b.fig.play('ready', { fade: 0 });
      a.arm = { side: 'Right', to: C, k: 0 }; b.arm = { side: 'Left', to: C, k: 0 };
    }, step(t) {
      const e = t - HIT; a.at.z = 2.15 + 5.5 * e - (e < 0 ? 0.29 : 1.5) * e * e;
      b.at.z = goes ? (t < 1 ? 0 : t < HIT ? 2.5 * (t - 1) ** 2 : 2.5 + 5 * e + 0.8 * e * e) : off + (e > 0.15 ? away(b, e - 0.15) : 0);
      if (goes && t > 1) once(1, () => b.fig.play('run', { fade: 0.25 }));
      C.set(X + 0.05, 1.1, (goes ? b.at.z : off) - 0.3);
      a.arm.k = ease(span(t, 1.1, 1.75)) * (1 - ease(span(t, 2.08, 2.4))); b.arm.k = ease(span(t, 1.2, 1.8)) * (1 - ease(span(t, 2.08, 2.4)));
      if (a.sport === 'bike') a.pedal = t < 1.4 ? 8 : 0; slow = t > 1.84 && t < 2.14 ? 0.25 : 1;
      if (t > HIT) once(2, () => slap(C, a, b, say));
      if (goes && t > 2.15) once(3, () => b.fig.play('run-fast', { fade: 0.3 }));
      const z = goes ? b.at.z : off;
      if (t < 1.1) cam(V(X - 1.2, 1, 3.1 + off), V(X - 1, 1, 2.9 + off), V(X, 0.95, -1.5 + off), V(X, 0.95, -1 + off), t / 1.1);
      else if (t < 2.4) cam(V(X + 0.75, 1.2, z + 3.3), V(X + 0.35, 1.2, z + 2.35), V(X, 0.95, z - 0.2), C.clone(), ease(span(t, 1.1, 2)));
      else cam(V(X - 0.5, 0.45, 12.5), V(X - 0.4, 0.5, 12.8), V(X, 0.95, 5), V(X, 1, 8), span(t, 2.4, 3.5));
    } };
  };
  /** The next swimmer, head first off the edge. */
  const dive = (b) => {
    let once = steps();
    return { dur: 2, start() { calm(); once = steps(); moving = false; stageOf('run', 0, 'swim'); b.at = V(X, 0, -0.3); b.fig.play('dive', { fade: 0, once: true }); }, step(t) {
      const e = Math.max(0, t - 0.5); b.at.z = -0.3 + 3.4 * e; b.at.y = Math.max(-3, 1.9 * e - 4.6 * e * e); slow = t > 0.7 && t < 0.95 ? 0.45 : 1;
      if (b.at.y < -0.75) once(1, () => splash(X, WATER, b.at.z + 0.9, 26, 1.7));
      if (b.at.y < -1.3) b.at.y = -3;
      cam(V(X + 1.7, 0.6, 5.2), V(X + 1.3, 0.75, 6), V(X, 0.7, 0.2), V(X, 0.1, 2), ease(span(t, 0.2, 1.5)));
    } };
  };
  const handover = (a, b, say) => [(a.sport === 'swim' ? fromPool : fromRoad)(a, b, say), ...(b.sport === 'swim' ? [dive(b)] : [])];
  /** A film; `after` sets up what's behind it before the next frame is drawn. */
  const play = (segs, after) => new Promise((ok) => { film = { segs, i: 0, t: 0, done() { after?.(); ok(); } }; segs[0].start?.(); view.draw(); });
  const find = (team, n) => men.get(order[team][n]);
  const archIn = () => { arch.visible = true; arch.position.set(0, 0, Math.max(speed(0), speed(1)) * 1.1 + 1); };

  /** The start: both on the line, then off: a dive, a sprint, the first turn of the pedals. */
  const off = () => {
    const pair = [0, 1].map((i) => find(i, 0)).filter((m) => m?.fig); let once = steps(); const GO = 1.2;
    return { dur: GO + 1.75, start() {
      calm(); once = steps(); moving = false; onCourse([order[0][0], order[1][0]]); set.ground(['road', 'road'], 0, [0, 1].map((i) => surface(find(i, 0)?.sport)));
      for (const m of pair) { m.at = V((m.team ? 1 : -1) * LANE, 0, m.sport === 'swim' ? -0.3 : 0); m.pedal = 0; if (m.sport !== 'bike') m.fig.play('ready', { fade: 0 }); }
    }, step(t) {
      const e = t - GO;
      if (e > 0) {
        once(1, () => { for (const m of pair) if (m.sport !== 'bike') m.fig.play(m.sport === 'swim' ? 'dive' : 'run-fast', { fade: 0.15, once: m.sport === 'swim' }); });
        for (const m of pair) {
          if (m.sport !== 'swim') { m.at.z = away(m, e); continue; }
          const q = Math.max(0, e - 0.5); m.at.z = -0.3 + 3.4 * q; m.at.y = Math.max(-3, 1.9 * q - 4.6 * q * q);
          if (m.at.y < -0.75 && !m.wet) { m.wet = true; splash(m.at.x, WATER, m.at.z + 0.9, 20, 1.7); }
          if (m.at.y < -1.3) m.at.y = -3;
        }
      } else for (const m of pair) m.wet = false;
      const k = ease(span(t, GO, GO + 1.75)); const z = home.p.z;
      shot = { p: V(0, 1.5 + 0.5 * k, z + 2.6 * k), l: V(0, 0.95 - 0.6 * k, 2.4 * k) };
    } };
  };
  /** One part of the finale: the pair of them, their km going up to what they did, then what became of each one's call. */
  const part = (n, { first, last, lost, ends, tell, count }) => {
    const T = first ? 4.6 : 3.8; const pair = [0, 1].map((i) => order[i][n]).filter(Boolean);
    const acts = [0, 1].map((i) => find(i, n)).filter((m) => m && ends.get(m.key)).map((m, i) => ({ m, e: ends.get(m.key), at: T + 0.15 + i * 0.6 }));
    const busy = acts.some((a) => a.e.slip || a.e.jump);
    return { dur: T + (busy ? (last ? 3.6 : 2.6) : last ? 1.7 : 1.4), start() {
      calm(); moving = true; boost = 1.2; onCourse([order[0][n], order[1][n]]);
      for (const m of [0, 1].map((i) => find(i, n)).filter(Boolean)) { pose(m, 0); if (m.sport === 'run') m.fig?.play('run-fast', { fade: 0 }); }
      // into the last bit the team that will run out is still in front
      const w = last ? (lost === 0 ? 0.55 : lost === 1 ? -0.55 : 0) : first ? 0.3 : -0.3; lead = [w, -w]; if (first) leadNow.fill(0);
    }, step(t) {
      for (const key of pair) count?.(key, 1 - (1 - span(t, 0.3, T)) ** 1.6);
      for (const a of acts) {
        const trip = a.e.jump || a.e.slip; const p = a.m.group.position; const what = a.m.sport;
        if (trip && !a.peel && t > a.at - 0.5) { a.peel = true; const s = set.peel(); s.position.set(p.x, what === 'swim' ? WATER + 0.15 : 0.2, p.z + speed(a.m.team) * 0.5 + 0.3); scene.add(s); peels.push(s); }
        if (a.said || t <= a.at) continue;
        a.said = true;
        if (trip) {
          const kind = a.e.jump ? 'jump' : 'slip';
          a.m.act = { kind, t: 0, dur: what === 'run' ? (kind === 'jump' ? 1.15 : 3) : kind === 'jump' ? 0.8 : 1 };
          if (what === 'run') a.m.fig?.play(kind, { fade: 0.12, speed: kind === 'jump' ? 1.4 : 1.15, once: true });
        }
        tell?.(a.m.key, a.e);
      }
    } };
  };
  /** The team out of km stops (a runner sinks down), and the course takes them away into the haze; the other one goes on. */
  const leave = (lost, n, gap) => {
    const m = find(lost, n); let from = 0; let did = 0; const wx = (lost ? -1 : 1) * LANE;
    return { dur: 6.4, start() { lead[1 - lost] = 0.75; }, step(t) {
      if (!m) return;
      if (t > 0.5) {
        if (!did) {
          did = 1; m.act = null; m.at = m.group.position.clone(); if (m.sport !== 'swim') m.at.y = 0; from = m.at.z; m.pedal = 0;
          if (m.sport === 'run') m.fig?.play('stop', { fade: 0.2, once: true }); else if (m.sport === 'swim') m.fig?.play('crawl', { fade: 0.2, speed: 0.35 });
        }
        const e = t - 0.5; m.at.z = from + (m.sport === 'run' ? went('stop', e) - speed(lost) * e : -speed(lost) * (e - 0.7 * (1 - Math.exp(-e / 0.7))));
      }
      gap?.(ease(span(t, 1.2, 4.4)));
      const k = ease(span(t, 0.5, 2.6)); const c = k * (1 - ease(span(t, 4.6, 6)));
      shot = { p: V(home.p.x - wx * 0.35 * c, home.p.y - 0.75 * c, home.p.z - 0.3 * c), l: V(home.l.x + wx * 0.12 * c, home.l.y + 0.1 * c, 0) };
      set.haze(k);
      if (t > 4.9 && did < 2) { did = 2; archIn(); }
    } };
  };
  /** The end: the winners side by side, on their feet, arms up. `who`: 0, 1, or -1 for a tie (the last of each). */
  const podium = (who) => {
    calm(); moving = false; boost = 1; on = [null, null]; waits = [false, false]; lanes = ['run', 'run']; set.ground(['road', 'road']); arch.visible = true; arch.position.set(0, 0, -2.6);
    ended = true; shot = endShot(); arch.position.z = -0.9; set.sign(words);
    const list = (who < 0 ? [order[0].at(-1), order[1].at(-1)] : order[who]).map((k) => men.get(k)).filter(Boolean);
    list.forEach((m, i) => { m.at = V((i - (list.length - 1) / 2) * 1.12, 0, list.length === 3 && i === 1 ? 0.45 : 0); m.foot = true; const b = m.bike; if (b?.root.parent === m.group) m.group.remove(b.root); if (m.fig) { offBike(m.fig.root); m.fig.play('win', { fade: 0, speed: 0.92 + i * 0.1 }); m.fig.update(i * 0.35); } });
  };

  const api = {
    /**
     * `teams`: [mine, theirs], each [{ key, sport, body, char (spawnChar's), tag (html) }] in the order they race, three at
     * most. `on`: the key on each lane; only those are loaded, or everyone (`all`, before a film). `wait`: hasn't started.
     * `ahead`: -1..1, mine's lead. `won`: 'us' | 'them' | 'tie', the race is over: its winners, `sign` on the arch over them.
     */
    show(teams, { on: keys = [null, null], wait = [false, false], ahead = 0, fog = false, all = false, won = null, sign = words } = {}) {
      words = sign;
      const end = won && { us: 0, them: 1, tie: -1 }[won];
      const want = new Map(teams.flatMap((list, team) => list.filter((r) => all || (won ? end < 0 || end === team : keys.includes(r.key))).map((r) => [r.key, { r, team }])));
      for (const [k, m] of men) { const w = want.get(k); if (!w || w.team !== m.team || w.r.sport !== m.sport) { drop(m); men.delete(k); } }
      order = teams.map((l) => l.map((r) => r.key));
      for (const [k, { r, team }] of want) {
        const m = men.get(k) || add(r, team);
        if (m.html !== r.tag) { m.html = r.tag; m.tag.innerHTML = r.tag; }
        m.tag.hidden = fog && team === 1;
      }
      const a = clamp(ahead, -1, 1) * 0.9; foggy = fog; view.draw();
      if (film) return;
      if (won && !all) { if (arch.visible && !moving) return; api.ready().then(() => { if (!dead && !film) { podium(end); if (still) tick(0); view.draw(); } }); return; }
      const new_ = wait.some((x, i) => x !== waits[i]); waits = [...wait]; lead = [a, -a]; for (const c of clouds) c.visible = fog; onCourse(keys);
      if (new_) for (const m of men.values()) pose(m);
      if (still) { leadNow[0] = lead[0]; leadNow[1] = lead[1]; tick(0); }
    },
    /** Blizzard Ridge: a storm on (1) or off (0). */
    storm: (k) => { set.storm(k); view?.draw(); },
    ready: () => Promise.all([...men.values()].map((m) => m.ready)),
    /** Your club's handover. Both of them must be loaded (show(..., { all: true })). */
    async pass(from, to, say) {
      const a = men.get(from); const b = men.get(to);
      if (still || film || !a?.fig || !b?.fig) return;
      for (const c of clouds) c.visible = false;
      await play(handover(a, b, say), () => { calm(); moving = true; onCourse([to, on[1]]); for (const m of men.values()) pose(m, 0); for (const c of clouds) c.visible = foggy; });
    },
    /**
     * The whole race. `ends`: Map key -> { made, jump, slip }, `won` 'us' | 'them' | 'tie'. `on(key, end)` as each one's
     * call is settled, `count(key, k)` 0..1 as their km go up, `say(from, to)` at a handover, `gap(k)` 0..1 while the winners pull away. Resolves over the line.
     */
    async finale({ ends, won, on: tell, count, say, gap }) {
      for (const c of clouds) c.visible = false;
      calm(); arch.visible = false; waits = [false, false];
      const lost = won === 'us' ? 1 : won === 'them' ? 0 : -1; const n = Math.max(1, order[0].length);
      if (still) { for (const m of men.values()) { const e = ends.get(m.key); if (e) tell?.(m.key, e); } gap?.(1); } else {
        const segs = [off()];
        for (let i = 0; i < n; i++) {
          segs.push(part(i, { first: !i, last: i === n - 1, lost, ends, tell, count }));
          const a = find(0, i); const b = find(0, i + 1); if (a?.fig && b?.fig) segs.push(...handover(a, b, say));
        }
        let in1 = false;
        segs.push(lost < 0 ? { dur: 2.2, step(t) { if (t > 0.5 && !in1) { in1 = true; archIn(); } } } : leave(lost, n - 1, gap));
        await play(segs, () => podium(lost < 0 ? -1 : 1 - lost));
      }
      if (dead) return;
      if (still) podium(lost < 0 ? -1 : 1 - lost);
      if (still) tick(0);
      view.draw();
    },
    /** Before a replay: everyone stands still on the line (no swimming in place) while the rest of them load. */
    hold() { if (still || film) return; words = ''; calm(); boost = 1; moving = false; arch.visible = false; waits = [true, true]; for (const m of men.values()) pose(m); view.draw(); },
    /** Back on the course after a finish. */
    run() { if (still || film) return; words = ''; calm(); boost = 1; moving = true; arch.visible = false; for (const m of men.values()) pose(m); view.draw(); },
    /** To the end of the film that's playing. */
    skip() { if (!film) return; film.i = film.segs.length - 1; film.segs.at(-1).step = null; film.t = film.segs.at(-1).dur; slow = 1; view.draw(); },
    tag: (key) => men.get(key)?.tag || null,
    dispose() {
      if (dead) return;
      dead = true; film?.done(); film = null; ro.disconnect(); view.dispose();
      for (const m of men.values()) { if (m.fig) offBike(m.fig.root); drop(m); }
      men.clear(); set.dispose();
      letGo(BIKES.map((n) => `models/bikes/bike-lv${n}.glb?v=2`));
      canvas.remove(); tags.remove();
    },
  };
  return api;
}
