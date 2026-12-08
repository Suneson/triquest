// bluff3d.js: the club race's course (js/app/bluff-view.js), a triathlon relay by the sea: your club on the left, theirs
// on the right, coming towards us, one person a team at a time. The camera stays with them, so the world runs away from it.
//   show(teams, opts)   who is on the course, in which part of it (swim, bike, run), how far ahead each team is, fog
//   pass(to)            your club's handover into the bike or the run, as a little film
//   finale(opts)        all of it: every part, the handovers, then the team that runs out of km stops and is left behind
// Nothing here is a video: it's played with everyone's own outfit. The moves are Tripo clips (tools/retarget-tripo.mjs),
// the riders js/app/bike-rider.js; at a handover both hands are put on the baton by armTo(). The world: bluff-set.js.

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
export async function mountRoad(host, { still = false } = {}) {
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
  const set = buildSet(THREE, () => view?.draw());
  const { scene, arch, clouds, splash } = set;

  let dead = false; let sport = 'run'; let moving = !still; let boost = 1; let clock = 0; let slow = 1; let foggy = false;
  let lead = [0, 0]; const leadNow = [0, 0];
  const men = new Map();   // key -> { key, team, sport, group, fig, at: where a film puts it, arm, act }
  const bikes = [null, null]; const loading = [null, null];
  let peels = [];
  let film = null;         // { segs: [{ dur, start(), step(t) }], i, t, done }
  let shot = null;         // a film's camera: { p, l, cut } (null: the race's own; cut: no names)
  const speed = () => (moving ? SPEED[sport] * boost : 0);
  const ground = (what, edge = null) => { sport = what; set.ground(what === 'swim', edge); };

  /** Into the move of its sport. */
  const pose = (m, fade = 0.3) => {
    if (!m.fig || m.sport === 'bike') return;
    m.fig.play(m.sport === 'swim' ? 'swim' : moving ? 'run' : 'idle', { fade });
  };
  const v = V();
  const step = (m, dt) => {
    const g = m.group; g.rotation.set(0, 0, 0);
    for (const [b, q] of m.undo || []) b.quaternion.copy(q);
    m.undo = null;
    if (m.at) g.position.copy(m.at);
    else {
      g.position.set((m.team ? 1 : -1) * LANE + Math.sin(clock * 1.1 + m.team * 2) * (moving ? 0.05 : 0), m.sport === 'swim' ? FLOAT + Math.sin(clock * 2.3 + m.team) * 0.03 : 0, leadNow[m.team]);
      if (m.sport === 'swim' && moving && m.fig && Math.random() < dt * 9) splash(g.position.x + (Math.random() - 0.5) * 0.7, WATER, g.position.z + 0.35, 1, 0.55);
    }
    if (m.act) trick(m, dt);
    if (!m.fig) return;
    const bike = bikes[m.team];
    if (m.sport === 'bike' && bike) {
      if (bike.root.parent !== g) g.add(bike.root);
      // the pose is worked out standing straight, then the whole of it leans
      const was = g.rotation.clone(); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
      m.crank = (m.crank ?? m.team) + dt * (m.pedal ?? (moving ? 8.5 : 0));
      bike.spin(m.crank); poseRider(THREE, m.fig.root, bike, BIKE_FIT.pose[m.body]); g.rotation.copy(was);
      if (moving && !m.at) g.rotation.z += Math.sin(m.crank) * 0.035;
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
    const d = speed() * dt;
    set.move(d, dt, clock);
    for (const p of peels) { p.position.z -= d * 0.9; if (p.position.z < -12) p.visible = false; }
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
      const seen = m.at ? true : m.sport === sport && !shot?.cut;
      m.group.visible = m.shadow.visible = seen; m.tag.classList.toggle('is-out', !seen || !!shot?.cut);
      if (!seen) continue;
      step(m, dt);
      if (m.hips) { m.group.updateMatrixWorld(true); m.hips.getWorldPosition(v); } else v.copy(m.group.position);   // under the hips: a victory dance steps about
      m.shadow.visible = m.sport !== 'swim' || m.group.position.y > -0.05; m.shadow.position.set(v.x, 0.015, v.z);
    }
    look();
  };
  let home = { p: V(0, 2.1, 7), l: V(0, 0.9, 0) };
  const look = () => { const c = shot || home; camera.position.copy(c.p); camera.lookAt(c.l); };
  const label = () => {
    const w = host.clientWidth; const h = host.clientHeight;
    for (const m of men.values()) {
      if (!m.group.visible) continue;
      v.copy(m.group.position); v.y = m.sport === 'swim' && !m.at ? 0.6 : m.act?.kind === 'slip' && m.sport === 'run' ? 1.5 : m.group.position.y + TALL + 0.2; v.project(camera);
      m.tag.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px)`;
    }
  };
  view = addView(THREE, { canvas, scene, camera, tick, fps: 40, live: () => !dead && !still, after: label, toneMapping: THREE.NoToneMapping });
  const fit = () => {
    const w = host.clientWidth || 1; const h = host.clientHeight || 1; const r = ratio();
    view.size(w * r, h * r); const aspect = w / h; camera.aspect = aspect;
    const tall = aspect < 0.8; camera.fov = tall ? 50 : 36;
    const z = 1.65 / (Math.tan(camera.fov * Math.PI / 360) * Math.min(aspect, 1.05));   // both lanes in view
    home = tall ? { p: V(0, 2, z), l: V(0, 1.2, 0) } : { p: V(0, 2.3, z + 1.6), l: V(0, 1.62, 0) };
    camera.updateProjectionMatrix(); look(); view.draw();
  };
  const ro = new ResizeObserver(fit); ro.observe(host); fit();

  const drop = (m) => {
    const b = bikes[m.team]; if (b?.root.parent === m.group) m.group.remove(b.root);
    scene.remove(m.group, m.shadow); m.tag.remove(); m.off = true;
    if (m.fig) { m.fig.dispose(); letGo(m.fig.urls); }
  };
  const wheels = (team) => (loading[team] ||= loadBike(L, BIKES[team]).then((b) => {
    const n = BIKE_FIT.bikes[BIKES[team]] || {}; b.root.scale.setScalar(n.s ?? 1); b.root.position.set(n.x || 0, n.y || 0, n.z || 0); bikes[team] = b;
  }).catch(() => { loading[team] = null; }));
  /** The baton into this one's hand ('Left' | 'Right'), or out of it (null). */
  const hold = (m, hand) => {
    m.batons ||= {};
    for (const x of Object.values(m.batons)) x.visible = false;
    const bone = m.hands?.[hand]; if (!bone) return;
    if (!m.batons[hand]) { m.group.updateMatrixWorld(true); m.batons[hand] = set.baton(bone.getWorldScale(V()).x || 1); bone.add(m.batons[hand]); }
    m.batons[hand].visible = true;
  };
  const add = (r, team) => {
    const m = { key: r.key, team, sport: r.sport, body: r.body || 'male', group: new THREE.Group(), shadow: set.shadow(), tag: document.createElement('div'), fig: null, act: null, at: null, arm: null };
    m.tag.className = `bl-tag is-${team ? 'them' : 'us'} is-out`;
    tags.append(m.tag); scene.add(m.group, m.shadow); men.set(r.key, m);
    m.ready = Promise.all([spawnChar(L, { ...r.char, moves: `models/chars/race-${m.body}-clips.glb` }), r.sport === 'bike' ? wheels(team) : null]).then(([f]) => {
      if (dead || m.off) { f.dispose(); letGo(f.urls); return; }
      m.fig = f;
      f.play('idle', { fade: 0 }); f.update(0); f.root.updateMatrixWorld(true);
      const box = new THREE.Box3(); f.root.traverse((o) => { if (o.isBone) box.expandByPoint(o.getWorldPosition(v)); });
      const k = TALL / Math.max(0.2, (box.max.y - box.min.y) * 1.08);
      f.root.scale.multiplyScalar(k); f.root.position.y = -box.min.y * k;
      m.group.add(f.root); m.hands = {};
      f.root.traverse((o) => { if (!o.isBone) return; if (/Hips$/.test(o.name)) m.hips ||= o; const s = /(Left|Right)Hand$/.exec(o.name)?.[1]; if (s) m.hands[s] = o; });
      if (m.sport === 'run') hold(m, 'Right');
      pose(m, 0); if (m.sport !== 'bike') f.update(0.11 + team * 0.2);
      if (still) tick(0);
      view.draw();
    }).catch(() => {});
    return m;
  };

  // ---- the films -----------------------------------------------------------------------------
  const calm = () => {
    for (const m of men.values()) { m.at = null; m.arm = null; m.act = null; m.pedal = undefined; }
    slow = 1; shot = null; set.haze(0); for (const p of peels) scene.remove(p); peels = [];
  };
  const cam = (a, b, la, lb, k) => { shot = { p: a.lerp(b, k), l: la.lerp(lb, k), cut: true }; };
  const X = -LANE;
  /** f1, f2, ... each once, in turn. */
  const steps = () => { let did = 0; return (n, f) => { if (did < n) { did = n; f(); } }; };
  /** Out of the pool, and the baton to the rider. */
  const toBike = (a, b, say) => {
    const C = V(X - 0.42, 1.12, 1.62); let once = steps();
    return { dur: 4.25, start() {
      calm(); once = steps(); moving = false; ground('swim', 0); a.at = V(X, FLOAT, -3.8); b.at = V(X - 0.85, 0, 1.95); b.pedal = 0;
      a.fig.play('swim', { fade: 0, speed: 1.2 }); hold(a, 'Right'); hold(b, null);
      a.arm = { side: 'Right', to: C, k: 0 }; b.arm = { side: 'Left', to: C.clone().add(V(0, 0.02, 0.12)), k: 0 };
    }, step(now) {
      const t = now < 1.85 ? now : now + 0.45;   // (he doesn't stand about on the edge)
      if (t < 1.3) { a.at.z = -3.8 + 2.35 * t; if (Math.random() < 0.3) splash(X + (Math.random() - 0.5) * 0.7, WATER, a.at.z + 0.4, 2, 0.8); } else {
        once(1, () => { a.fig.play('climb', { fade: 0.18, once: true }); splash(X, WATER, -0.5, 18, 1.5); });
        a.at.z = -0.75 + 0.95 * ease(span(t, 1.3, 2.1)) + 0.5 * ease(span(t, 2.45, 3.2)); a.at.y = FLOAT * (1 - ease(span(t, 1.3, 1.85)));
        if (t > 1.5 && t < 2.6 && Math.random() < 0.35) splash(X, 0.9 + Math.random() * 0.4, a.at.z, 1, 0.35);
      }
      if (t > 2.35) once(2, () => a.fig.play('give', { fade: 0.2, speed: 1.25, once: true }));
      a.arm.k = ease(span(t, 2.75, 3.2)) * (1 - span(t, 3.45, 3.75)); b.arm.k = ease(span(t, 2.1, 2.8)) * (1 - ease(span(t, 3.5, 3.95)));
      slow = t > 3.12 && t < 3.5 ? 0.28 : 1;
      if (t > 3.3) once(3, () => { hold(a, null); hold(b, 'Left'); say?.(a.key, b.key); });
      if (t > 3.55) { const e = t - 3.55; b.pedal = 3 + e * 7; b.at.z = 1.95 + 3.6 * e * e; }
      if (t > 3.8) once(4, () => a.fig.play('cheer', { fade: 0.3 }));
      if (t < 1.35) cam(V(X + 1.35, 0.75, 1.9), V(X + 1.15, 0.65, 1.3), V(X, -0.05, -2.6), V(X, 0, -0.9), span(t, 0, 1.35));
      else if (t < 2.4) cam(V(X + 1.9, 0.5, 2.5), V(X + 1.5, 0.7, 2.9), V(X, 0.35, -0.2), V(X - 0.1, 0.85, 0.3), ease(span(t, 1.35, 2.5)));
      else if (t < 3.8) cam(V(X + 0.75, 1.5, 5.9), V(X + 0.3, 1.4, 4.9), V(X - 0.4, 0.95, 1.2), C.clone(), ease(span(t, 2.5, 3.4)));
      else cam(V(X + 0.5, 0.55, 7.2), V(X + 0.4, 0.5, 7.9), V(X - 0.5, 0.95, 2.4), V(X - 0.7, 0.9, 4.6), span(t, 3.8, 5));
    } };
  };
  /** The rider rolls in, the runner is already going, and takes it. */
  const toRun = (a, b, say) => {
    const C = V(); const HIT = 2; let once = steps();
    return { dur: 3.2, start() {
      calm(); once = steps(); moving = false; ground('run'); a.at = V(X + 0.48, 0, -10); b.at = V(X - 0.36, 0, 0); hold(a, 'Right'); hold(b, null);
      b.fig.play('ready', { fade: 0 }); a.arm = { side: 'Right', to: C, k: 0 }; b.arm = { side: 'Left', to: C, k: 0 };
    }, step(t) {
      const e = t - HIT; a.at.z = 2.15 + 5.5 * e - (e < 0 ? 0.29 : 1.5) * e * e; b.at.z = t < 1 ? 0 : t < HIT ? 2.5 * (t - 1) ** 2 : 2.5 + 5 * e + 0.8 * e * e;
      if (t > 1) once(1, () => b.fig.play('run', { fade: 0.25 }));
      C.set(X + 0.05, 1.1, b.at.z - 0.36);
      a.arm.k = ease(span(t, 1.1, 1.75)) * (1 - ease(span(t, 2.1, 2.5))); b.arm.k = ease(span(t, 1.2, 1.8)) * (1 - ease(span(t, 2.1, 2.45)));
      a.pedal = t < 1.4 ? 8 : 0; slow = t > 1.84 && t < 2.14 ? 0.25 : 1;
      if (t > HIT) once(2, () => { hold(a, null); hold(b, 'Left'); say?.(a.key, b.key); });
      if (t > 2.15) once(3, () => b.fig.play('run-fast', { fade: 0.3 }));
      const z = b.at.z;
      if (t < 1.1) cam(V(X - 1.2, 1, 3.1), V(X - 1, 1, 2.9), V(X, 0.95, -1.5), V(X, 0.95, -1), t / 1.1);
      else if (t < 2.4) cam(V(X + 0.75, 1.2, z + 3.3), V(X + 0.35, 1.2, z + 2.35), V(X, 0.95, z - 0.2), C.clone(), ease(span(t, 1.1, 2)));
      else cam(V(X - 0.5, 0.45, 12.5), V(X - 0.4, 0.5, 12.8), V(X, 0.95, 5), V(X, 1, 8), span(t, 2.4, 3.5));
    } };
  };
  const play = (segs) => new Promise((done) => { film = { segs, i: 0, t: 0, done }; segs[0].start?.(); view.draw(); });
  const find = (team, what) => [...men.values()].find((m) => m.team === team && m.sport === what);
  const archIn = () => { arch.visible = true; arch.position.set(0, 0, speed() * 1.1 + 1); };

  /** One part of the finale: the pair of them, and what became of each one's call. */
  const part = (what, { first, last, lost, ends, tell }) => {
    const acts = [0, 1].map((i) => find(i, what)).filter((m) => m && ends.get(m.key)).map((m, i) => ({ m, e: ends.get(m.key), at: 0.9 + i * 0.7 }));
    const busy = acts.some((a) => a.e.slip || a.e.jump);
    return { dur: last ? (busy ? 4.4 : 2.6) : 3.1, start() {
      calm(); moving = true; boost = 1.2; ground(what);
      for (const m of [0, 1].map((i) => find(i, what)).filter(Boolean)) { pose(m, 0); if (what === 'run') m.fig?.play('run-fast', { fade: 0 }); hold(m, what === 'bike' ? 'Left' : 'Right'); }
      // into the last bit the team that will run out is still in front
      const w = last ? (lost === 0 ? 0.55 : lost === 1 ? -0.55 : 0) : first ? 0.3 : -0.3; lead = [w, -w]; if (first) leadNow.fill(0);
    }, step(t) {
      for (const a of acts) {
        const trip = a.e.jump || a.e.slip; const p = a.m.group.position;
        if (trip && !a.peel && t > a.at - 0.5) { a.peel = true; const s = set.peel(); s.position.set(p.x, what === 'swim' ? WATER + 0.15 : 0.2, p.z + speed() * 0.5 + 0.3); scene.add(s); peels.push(s); }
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
  /** The team out of km brakes, sinks down, and the road takes them away into the haze; the other one runs on. */
  const leave = (lost, what, gap) => {
    const m = find(lost, what); let from = 0; let did = 0; const wx = (lost ? -1 : 1) * LANE;
    return { dur: 6.4, start() { lead[1 - lost] = 0.75; }, step(t) {
      if (!m) return;
      if (t > 0.5) {
        if (!did) { did = 1; m.act = null; m.at = m.group.position.clone(); m.at.y = 0; from = m.at.z; m.fig?.play('stop', { fade: 0.2, once: true }); }
        m.at.z = from + (what === 'run' ? went('stop', t - 0.5) : 0) - speed() * (t - 0.5);
      }
      gap?.(ease(span(t, 1.2, 4.4)));
      const k = ease(span(t, 0.5, 2.6)); const c = k * (1 - ease(span(t, 4.6, 6)));
      shot = { p: V(home.p.x - wx * 0.35 * c, home.p.y - 0.75 * c, home.p.z - 0.3 * c), l: V(home.l.x + wx * 0.12 * c, home.l.y + 0.1 * c, 0) };
      set.haze(k);
      if (t > 4.9 && did < 2) { did = 2; archIn(); }
    } };
  };

  const api = {
    /**
     * `teams`: [mine, theirs], each [{ key, sport, body, char (spawnChar's), tag (html) }], one a sport. Only the pair in
     * `at` (a sport) is loaded, or everyone (`all`, before a film). `ahead`: -1..1, mine's lead.
     */
    show(teams, { at = 'run', ahead = 0, fog = false, all = false } = {}) {
      const want = new Map(teams.flatMap((list, team) => list.filter((r) => all || r.sport === at).map((r) => [r.key, { r, team }])));
      for (const [k, m] of men) { const w = want.get(k); if (!w || w.team !== m.team || w.r.sport !== m.sport) { drop(m); men.delete(k); } }
      for (const [k, { r, team }] of want) {
        const m = men.get(k) || add(r, team);
        if (m.html !== r.tag) { m.html = r.tag; m.tag.innerHTML = r.tag; }
        m.tag.hidden = fog && team === 1;
      }
      const a = clamp(ahead, -1, 1) * 0.9; foggy = fog;
      if (!film) { lead = [a, -a]; for (const c of clouds) c.visible = fog; ground(at); }
      if (still) { leadNow[0] = lead[0]; leadNow[1] = lead[1]; tick(0); }
      view.draw();
    },
    ready: () => Promise.all([...men.values()].map((m) => m.ready)),
    /** Your club's handover into `to` ('bike' | 'run'). Both of them must be loaded (show(..., { all: true })). */
    async pass(to, say) {
      const a = find(0, to === 'bike' ? 'swim' : 'bike'); const b = find(0, to);
      if (still || film || !a?.fig || !b?.fig) return;
      for (const c of clouds) c.visible = false;
      await play([(to === 'bike' ? toBike : toRun)(a, b, say)]);
      if (dead) return;
      calm(); moving = true; ground(to); for (const m of men.values()) pose(m, 0);
      for (const c of clouds) c.visible = foggy;
    },
    /**
     * The whole race. `ends`: Map key -> { made, jump, slip }, `won` 'us' | 'them' | 'tie'. `on(key, end)` as each one's
     * call is settled, `say(from, to)` at a handover, `gap(k)` 0..1 while the winners pull away. Resolves over the line.
     */
    async finale({ ends, won, on, say, gap }) {
      for (const c of clouds) c.visible = false;
      calm(); arch.visible = false;
      const lost = won === 'us' ? 1 : won === 'them' ? 0 : -1;
      const parts = ['swim', 'bike', 'run'].filter((x) => find(0, x)); const end = parts.at(-1);
      if (still) {
        for (const m of men.values()) { const e = ends.get(m.key); if (e) on?.(m.key, e); }
        ground(end); const w = lost < 0 ? 0 : lost ? 0.9 : -0.9; lead = [w, -w]; leadNow[0] = w; leadNow[1] = -w; gap?.(1);
      } else {
        const segs = [];
        parts.forEach((x, n) => {
          segs.push(part(x, { first: !n, last: x === end, lost, ends, tell: on }));
          const a = find(0, x); const b = parts[n + 1] && find(0, parts[n + 1]);
          if (a?.fig && b?.fig) segs.push((b.sport === 'bike' ? toBike : toRun)(a, b, say));
        });
        let in1 = false;
        segs.push(lost < 0 ? { dur: 2.2, step(t) { if (t > 0.5 && !in1) { in1 = true; archIn(); } } } : leave(lost, end, gap));
        await play(segs);
      }
      if (dead) return;
      moving = false; boost = 1;
      for (const m of men.values()) if (m.sport === end && !(m.at && m.team === lost)) m.fig?.play(m.team === lost ? 'idle' : 'victory', { fade: 0.3 });
      if (still) tick(0);
      view.draw();
    },
    /** Back on the course after a finish. */
    run() { if (still || film) return; calm(); boost = 1; moving = true; arch.visible = false; for (const m of men.values()) pose(m); view.draw(); },
    /** To the end of the film that's playing. */
    skip() {
      if (!film) return;
      const s = film.segs.at(-1);
      if (film.i < film.segs.length - 1 && film.segs.length > 1) { film.segs[film.segs.length - 2].start?.(); film.i = film.segs.length - 1; tick(0); s.start?.(); }
      film.t = s.dur; slow = 1; view.draw();
    },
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
