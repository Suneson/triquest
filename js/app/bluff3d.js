// bluff3d.js: the club race's road (js/app/bluff-view.js): two lanes by the sea, your club on the blue one, theirs on
// the red, running towards us. The camera stays with them, so the road, the houses and the palms run away from it.
//   show(runners, opts)   who runs, how far ahead each team is, fog over the rivals
//   finale(opts)          the bananas one by one (a jump or a slip), then the arch; resolves at the line
// A jump and a slip are moves of the whole figure, made here; they can become clips when the bodies have them.

import { loadThree, webglOk } from './runner3d.js';
import { spawnChar, letGo } from './char3d.js';
import { addView, ratio } from './gl-shared.js';

const ART = 'icons/UI/bluff';
const LANE = 1.3;         // a lane's middle, from the line
const TALL = 1.75;
const SPEED = 5.2;         // the road, m/s
const SPOTS = [[0.05, 0], [-0.78, -1.7], [1.0, -2.0]];   // three runners of a team: [x outwards, z]
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Into `host` (positioned): the canvas, and the names over it. Null when the device can't draw WebGL. */
export async function mountRoad(host, { still = false } = {}) {
  if (!webglOk()) return null;
  const L = await loadThree();
  const { THREE } = L;
  const canvas = document.createElement('canvas');
  canvas.className = 'bl-canvas'; canvas.setAttribute('aria-hidden', 'true');
  const tags = document.createElement('div');
  tags.className = 'bl-tags'; tags.setAttribute('aria-hidden', 'true');
  host.append(canvas, tags);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xcfe3ee, 16, 46);
  scene.add(new THREE.HemisphereLight(0xf2f7ff, 0x6f8a5a, 1.7));
  const key = new THREE.DirectionalLight(0xfff3dc, 2.3); key.position.set(3, 5, 4); scene.add(key);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);

  const own = [];   // what dispose() lets go
  const keep = (x) => { own.push(x); return x; };
  const loader = new THREE.TextureLoader();
  const tex = (n) => { const x = keep(loader.load(n.includes('/') ? n : `${ART}/${n}.webp`, () => view?.draw())); x.colorSpace = THREE.SRGBColorSpace; return x; };
  const ground = (map, w, rx, ry, y, x = 0) => {
    map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(rx, ry); map.anisotropy = 4;
    const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, 60)), keep(new THREE.MeshBasicMaterial({ map })));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, -20); scene.add(m);
    return map;
  };
  const ROAD = 4; const GRASS = 5;   // metres one picture covers
  const road = ground(tex('road'), 5.8, 1, 60 / ROAD, 0);
  const grass = ground(tex('grass'), 60, 60 / GRASS, 60 / GRASS, -0.02);

  // houses and palms along the road; each goes back to the front once it's far away
  const props = [];
  const pics = Object.fromEntries(['house', 'shop', 'palm'].map((n) => [n, keep(new THREE.MeshBasicMaterial({ map: tex(n), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }))]));
  const SIZE = { house: [4.4, 3.33], shop: [4.2, 3.14], palm: [1.95, 3.7] };
  const geo = Object.fromEntries(Object.entries(SIZE).map(([n, [w, h]]) => [n, keep(new THREE.PlaneGeometry(w, h).translate(0, h / 2 - 0.05, 0))]));
  const GAP = 5; const ROW = ['house', 'palm', 'shop', 'palm', 'palm', 'house', 'palm', 'shop', 'palm'];
  const DEEP = GAP * ROW.length;
  for (const side of [-1, 1]) ROW.forEach((_, i) => {
    const n = ROW[(i + (side > 0 ? 4 : 0)) % ROW.length];
    const m = new THREE.Mesh(geo[n], pics[n]);
    m.position.set(side * (n === 'palm' ? 4 : 5.9), 0, 6 - i * GAP); m.scale.x = side > 0 ? -1 : 1;
    scene.add(m); props.push(m);
  });

  const blob = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    r.addColorStop(0, 'rgba(5,12,30,.6)'); r.addColorStop(1, 'rgba(5,12,30,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return keep(new THREE.MeshBasicMaterial({ map: keep(new THREE.CanvasTexture(c)), transparent: true, depthWrite: false }));
  })();
  const flat = keep(new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2));
  const stickGeo = keep(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 12));
  const stickMat = keep(new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.5 }));
  const peelMat = keep(new THREE.SpriteMaterial({ map: tex('peel') }));
  // the fog: soft round puffs, thick enough to hide three runners
  const cloudMat = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); const r = g.createRadialGradient(64, 58, 8, 64, 64, 63);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.55, 'rgba(240,246,253,.96)'); r.addColorStop(0.8, 'rgba(214,228,243,.55)'); r.addColorStop(1, 'rgba(205,222,240,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    const map = keep(new THREE.CanvasTexture(c)); map.colorSpace = THREE.SRGBColorSpace;
    return keep(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false }));
  })();
  const clouds = [[1.35, 1.9, -1.6, 2], [2.3, 1.5, -1.6, 2], [0.75, 1.3, -1.2, 1.6], [1.6, 1.15, -0.6, 2.1], [2.6, 0.75, -0.8, 1.8], [0.8, 0.6, 0, 1.4], [1.5, 0.55, 0.3, 1.7], [2.2, 0.45, 0.2, 1.5]].map(([x, y, z, w], i) => {
    const s = new THREE.Sprite(cloudMat); s.position.set(x, y, z); s.scale.set(w, w * 0.9, 1); s.userData = { x, i }; s.visible = false; s.renderOrder = 5 + i; scene.add(s); return s;
  });
  const arch = new THREE.Mesh(keep(new THREE.PlaneGeometry(6.4, 3.52).translate(0, 1.76, 0)), keep(new THREE.MeshBasicMaterial({ map: tex('icons/UI/race/finish-arch.webp'), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide })));
  arch.visible = false; scene.add(arch);

  let gone = false; let speed = still ? 0 : SPEED; let clock = 0; let aspect = 1;
  let lead = [0, 0]; const leadNow = [0, 0];
  const men = new Map();   // key -> runner
  const peels = [];
  let film = null;         // the finale: { t, acts, done }

  const v = new THREE.Vector3();
  const place = (m) => {
    const [x, z] = SPOTS[m.i];
    m.home.set((m.team ? 1 : -1) * LANE + (m.team ? x : -x), 0, z + leadNow[m.team]);
  };
  const tick = (dt) => {
    clock += dt;
    const d = speed * dt;
    road.offset.y = (road.offset.y - d / ROAD) % 1; grass.offset.y = (grass.offset.y - d / GRASS) % 1;
    for (const p of props) { p.position.z -= d; if (p.position.z < 6 - DEEP) p.position.z += DEEP; }
    if (arch.visible) arch.position.z -= d;
    for (const c of clouds) if (c.visible) c.position.x = c.userData.x + Math.sin(clock * 0.7 + c.userData.i * 1.9) * 0.16;
    for (const i of [0, 1]) leadNow[i] += (lead[i] - leadNow[i]) * Math.min(1, dt * 1.6);
    if (film) film.step(dt, d);
    for (const m of men.values()) {
      place(m);
      const g = m.group; g.position.copy(m.home); g.rotation.set(0, 0, 0);
      g.position.x += Math.sin(clock * 1.1 + m.i * 2.1 + m.team) * (speed ? 0.05 : 0);
      if (m.act) move(m, dt);
      m.fig?.update(dt);
      // under the hips: a victory dance steps about
      if (m.hips) { g.updateMatrixWorld(true); m.hips.getWorldPosition(v); } else v.copy(g.position);
      m.shadow.position.set(v.x, 0.015, v.z);
    }
  };
  // a jump: up and over. A slip: feet fly forward, down on the back, the race runs on, then up and after them
  const move = (m, dt) => {
    const a = m.act; a.t += dt; const g = m.group; const k = a.t / a.dur;
    if (a.kind === 'jump') { const e = clamp(k, 0, 1); g.position.y = 4 * 0.95 * e * (1 - e); g.rotation.x = Math.sin(e * Math.PI) * 0.18; } else {
      const fall = clamp(a.t / 0.38, 0, 1); const up = clamp((a.t - 1.15) / 0.4, 0, 1); const back = clamp((a.t - 1.3) / 1.1, 0, 1);
      const lie = ease(fall) * (1 - ease(up));
      g.rotation.x = -lie * 1.45; g.rotation.y = lie * 0.5 * (m.team ? -1 : 1);
      g.position.y = Math.sin(fall * Math.PI) * 0.5 + lie * 0.14;
      g.position.z += -clamp((a.t - 0.1) / 1.1, 0, 1) * 1.5 * (1 - ease(back)) + Math.sin(fall * Math.PI) * 0.3;
      if (!a.down && fall === 1) { a.down = true; m.fig?.play('idle', { fade: 0.1, speed: 2 }); }
      if (a.down && !a.up && up > 0) { a.up = true; m.fig?.play('run-fast', { fade: 0.2 }); }
    }
    if (k >= 1) m.act = null;
  };
  const label = () => {
    const w = host.clientWidth; const h = host.clientHeight;
    for (const m of men.values()) {
      v.copy(m.group.position); v.y = m.act?.kind === 'slip' ? 1.5 : m.group.position.y + TALL + 0.2; v.project(camera);
      m.tag.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px) scale(${(m.i ? 0.9 : 1)})`;
      m.tag.style.zIndex = String(50 + Math.round(m.group.position.z * 10));
    }
  };
  const view = addView(THREE, { canvas, scene, camera, tick, fps: 40, live: () => !gone && !still, after: label, toneMapping: THREE.NoToneMapping });
  const fit = () => {
    const w = host.clientWidth || 1; const h = host.clientHeight || 1; const r = ratio();
    view.size(w * r, h * r);
    aspect = w / h; camera.aspect = aspect;
    const z = 6.6 * Math.max(1, 1.05 / aspect);   // a narrow screen steps back
    camera.position.set(0, 2.5, z); camera.lookAt(0, 1.6, -1);
    camera.updateProjectionMatrix(); view.draw();
  };
  const ro = new ResizeObserver(fit); ro.observe(host); fit();

  const drop = (m) => { scene.remove(m.group, m.shadow); m.tag.remove(); m.off = true; if (m.fig) { m.fig.dispose(); letGo(m.fig.urls); } };
  const add = (r, team, i) => {
    const m = { key: r.key, team, i, group: new THREE.Group(), home: new THREE.Vector3(), shadow: new THREE.Mesh(flat, blob), tag: document.createElement('div'), fig: null, act: null };
    m.tag.className = `bl-tag is-${team ? 'them' : 'us'}`;
    tags.append(m.tag); scene.add(m.group, m.shadow); men.set(r.key, m); place(m);
    m.ready = spawnChar(L, r.char).then((f) => {
      if (gone || m.off) { f.dispose(); letGo(f.urls); return; }
      m.fig = f;
      f.play('idle', { fade: 0 }); f.update(0); f.root.updateMatrixWorld(true);
      const box = new THREE.Box3(); f.root.traverse((o) => { if (o.isBone) box.expandByPoint(o.getWorldPosition(v)); });
      const k = TALL / Math.max(0.2, (box.max.y - box.min.y) * 1.08);
      f.root.scale.multiplyScalar(k); f.root.position.y = -box.min.y * k;
      m.group.add(f.root); f.root.traverse((o) => { if (o.isBone && /Hips$/.test(o.name)) m.hips ||= o; });
      if (!i) {   // the baton, in the front runner's hand
        let hand = null; f.root.traverse((o) => { if (o.isBone && /RightHand$/.test(o.name)) hand = o; });
        if (hand) {
          m.group.updateMatrixWorld(true);
          const s = hand.getWorldScale(new THREE.Vector3()).x || 1;
          const b = new THREE.Mesh(stickGeo, stickMat); b.scale.setScalar(1 / s); b.position.set(0, 0.09 / s, 0.03 / s); b.rotation.x = Math.PI / 2; hand.add(b);
        }
      }
      f.play(speed ? 'run' : 'idle', { fade: 0, speed: 0.97 + i * 0.05 }); f.update(i * 0.23 + team * 0.11);
      if (still) tick(0);
      view.draw();
    }).catch(() => {});
    return m;
  };

  const api = {
    /** `teams`: [mine, theirs], each [{ key, char (spawnChar's), tag (html) }], the front runner first. `ahead`: -1..1, mine's lead. */
    show(teams, { ahead = 0, fog = false, now = false } = {}) {
      const want = new Map(teams.flatMap((list, team) => list.slice(0, 3).map((r, i) => [r.key, { r, team, i }])));
      for (const [k, m] of men) if (!want.has(k) || want.get(k).team !== m.team) { drop(m); men.delete(k); }
      for (const [k, { r, team, i }] of want) {
        const m = men.get(k) || add(r, team, i);
        m.i = i; m.tag.classList.toggle('is-back', i > 0);
        if (m.html !== r.tag) { m.html = r.tag; m.tag.innerHTML = r.tag; }
        m.tag.hidden = fog && team === 1;
      }
      lead = [clamp(ahead, -1, 1) * 0.9, -clamp(ahead, -1, 1) * 0.9];
      if (now || still) { leadNow[0] = lead[0]; leadNow[1] = lead[1]; tick(0); }
      for (const c of clouds) c.visible = fog;
      view.draw();
    },
    ready: () => Promise.all([...men.values()].map((m) => m.ready)),
    /**
     * The finish. `ends`: Map key -> { made, jump, slip }, `won` 'us' | 'them' | 'tie'. `on(key, end)` as each one's
     * call is settled. Resolves once they're over the line.
     */
    finale({ ends, won, on }) {
      for (const p of peels.splice(0)) scene.remove(p.s);
      for (const c of clouds) c.visible = false;
      const target = won === 'tie' ? 0 : won === 'us' ? 1.15 : -1.15;
      const end = () => {
        speed = 0; film = null;
        for (const m of men.values()) m.fig?.play(won === 'tie' || (m.team === 0) === (won === 'us') ? 'victory' : 'idle', { fade: 0.3 });
      };
      if (still) {
        lead = [target, -target]; leadNow[0] = target; leadNow[1] = -target;
        for (const m of men.values()) { const e = ends.get(m.key); if (e) on?.(m.key, e); }
        end(); tick(0); view.draw(); return Promise.resolve();
      }
      for (const m of men.values()) m.tag.querySelectorAll('.is-end').forEach((x) => x.remove());
      speed = SPEED * 1.25; lead = [0, 0]; arch.visible = false;
      for (const m of men.values()) { m.act = null; m.fig?.play('run-fast', { fade: 0.3 }); }
      // from the back to the front, so the last one to show is the front runner
      const order = [...men.values()].filter((m) => ends.get(m.key)).sort((a, b) => b.i - a.i || b.team - a.team);
      const acts = []; let at = 0.9;
      for (const m of order) { const e = ends.get(m.key); acts.push({ m, e, at }); at += e.jump || e.slip ? 1.35 : 0.5; }
      const line = at + 1.1;
      return new Promise((done) => {
        let t = 0;
        film = { done, step: (dt, d) => {
          t += dt;
          for (const a of acts) {
            if (a.at > t) continue;
            if ((a.e.jump || a.e.slip) && !a.peel) {
              // the peel comes down the road from in front of the runner and reaches him in under a second
              const s = new THREE.Sprite(peelMat); s.scale.set(0.62, 0.62, 1); s.position.set(a.m.home.x, 0.2, a.m.home.z + speed * 0.75); scene.add(s);
              a.peel = { s }; peels.push(a.peel); a.hit = a.at + (a.e.jump ? 0.5 : 0.75);
            }
            if (!a.said && t >= (a.hit ?? a.at)) {
              a.said = true;
              if (a.hit) { a.m.act = { kind: a.e.jump ? 'jump' : 'slip', t: 0, dur: a.e.jump ? 0.62 : 2.4 }; }
              on?.(a.m.key, a.e);
            }
          }
          for (const p of peels) { p.s.position.z -= d; if (p.s.position.z < -20) p.s.visible = false; }
          if (t > at - 0.4) lead = [target, -target];
          if (t > line - 1.1 && !arch.visible) { arch.visible = true; arch.position.set(0, 0, speed * 1.1 + 1); }
          if (t > line + 0.5) { const d2 = film?.done; end(); d2?.(); }
        } };
        view.draw();
      });
    },
    /** Back on the road after a finish. */
    run() { if (still || film) return; speed = SPEED; arch.visible = false; for (const m of men.values()) m.fig?.play('run', { fade: 0.3 }); view.draw(); },
    tag: (key) => men.get(key)?.tag || null,
    dispose() {
      if (gone) return;
      gone = true; film?.done(); film = null; ro.disconnect(); view.dispose();
      for (const m of men.values()) drop(m);
      men.clear(); for (const x of own) x.dispose();
      canvas.remove(); tags.remove();
    },
  };
  return api;
}
