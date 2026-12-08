// bluff-set.js: the world the club race runs through (bluff3d.js): the road, the pool, the houses, the sea far off, the
// fog, splashes and bananas. The racers stay where they are; move() sends all of it away from us. Each lane has its own
// ground, road or pool, at its own speed: a swimmer can race a runner.

const ART = 'icons/UI/bluff';
/** The pool's water, under the road. */
export const WATER = -0.3;
const LONG = 76;           // the ground, metres
const WIDE = 2.75;         // half the pool
const FOG = [18, 50];

/** `redraw`: called when a picture has come in. */
export function buildSet(THREE, redraw) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x6fa9ea);
  scene.fog = new THREE.Fog(0xd6e6ee, ...FOG);
  scene.add(new THREE.HemisphereLight(0xf2f7ff, 0x7f94a0, 1.7));
  const sun = new THREE.DirectionalLight(0xfff3dc, 2.3); sun.position.set(3, 5, 4); scene.add(sun);

  const own = [];   // what dispose() lets go
  const keep = (x) => { own.push(x); return x; };
  const loader = new THREE.TextureLoader();
  const tex = (n) => { const x = keep(loader.load(n.includes('/') ? n : `${ART}/${n}.webp`, redraw)); x.colorSpace = THREE.SRGBColorSpace; return x; };
  const plain = (o) => keep(new THREE.MeshBasicMaterial(o));

  // the sea and the village, painted on a round wall far off
  const far = tex('backdrop'); far.wrapS = THREE.MirroredRepeatWrapping; far.repeat.set(4, 2); far.offset.x = 1;   // the sea ahead; above the picture its top row goes on
  const wall = new THREE.Mesh(keep(new THREE.CylinderGeometry(56, 56, 80, 48, 1, true)), plain({ map: far, side: THREE.BackSide, fog: false, depthWrite: false }));
  wall.position.y = 28; wall.renderOrder = -1; scene.add(wall);

  // the ground, a half each: LAND (the road, grass) and POOL (the water, its ropes, the deck), each placed by its front end
  const rolls = [[], []];   // textures that run away: [map, metres one picture covers], a lane
  const halves = () => [-1, 1].map(() => { const g = new THREE.Group(); scene.add(g); return g; });
  const LAND = halves(); const POOL = halves();
  const floor = (to, i, name, w, size, x, y, across = w / size, wrap = THREE.RepeatWrapping, from = 0) => {
    const map = tex(name); map.wrapS = map.wrapT = wrap; map.repeat.set(across, LONG / size); map.offset.x = from; map.anisotropy = 4; rolls[i].push([map, size]);
    const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, LONG)), plain({ map }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, -LONG / 2); to.add(m);
  };
  const tiles = plain({ color: 0x2f9fc4 }); const inner = []; const lineGeo = keep(new THREE.PlaneGeometry(0.1, LONG)); const white = plain({ color: 0xf2f0ea }); const endGeo = keep(new THREE.PlaneGeometry(WIDE, 0.4)); const sideGeo = keep(new THREE.PlaneGeometry(LONG, 0.4)); const stone = keep(new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 0.6 }));
  const ropeGeo = keep(new THREE.CylinderGeometry(0.07, 0.07, LONG, 10)); const lipGeo = keep(new THREE.BoxGeometry(WIDE + 0.3, 0.12, 0.42));
  const ropes = [-1, 1].map(() => {
    const c = document.createElement('canvas'); c.width = 8; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#F7F4EE'; g.fillRect(0, 0, 8, 64); g.fillStyle = '#2F7BE0'; g.fillRect(0, 0, 8, 32); g.fillStyle = 'rgba(10,21,48,.25)'; for (const y of [15, 31, 47, 62]) g.fillRect(0, y, 8, 2);
    const x = keep(new THREE.CanvasTexture(c)); x.colorSpace = THREE.SRGBColorSpace; x.wrapT = THREE.RepeatWrapping; x.repeat.y = LONG / 1.2; return x;
  });
  [-1, 1].forEach((s, i) => {
    floor(LAND[i], i, 'road', 2.9, 4, s * 1.45, 0, 0.5, THREE.RepeatWrapping, i / 2);
    const line = new THREE.Mesh(lineGeo, white); line.rotation.x = -Math.PI / 2; line.position.set(s * 0.05, 0.006, -LONG / 2); LAND[i].add(line);
    floor(LAND[i], i, 'grass', 33, 5, s * 19.4, -0.02);
    floor(POOL[i], i, 'water', WIDE, 4, s * WIDE / 2, WATER, WIDE / 4, THREE.MirroredRepeatWrapping);
    floor(POOL[i], i, 'deck', 30, 4, s * (WIDE + 15), 0, 7.5, THREE.MirroredRepeatWrapping);
    for (const [x, turn] of [[s * WIDE, -s], [0, s]]) { const side = new THREE.Mesh(sideGeo, tiles); side.rotation.y = turn * Math.PI / 2; side.position.set(x, -0.2, -LONG / 2); POOL[i].add(side); if (!x) inner.push(side); }
    const back = new THREE.Mesh(endGeo, tiles); back.position.set(s * WIDE / 2, -0.2, -LONG); POOL[i].add(back);
    const ropeMat = keep(new THREE.MeshStandardMaterial({ map: ropes[i], roughness: 0.5 }));
    for (const x of [s * 0.12, s * (WIDE - 0.35)]) { const r = new THREE.Mesh(ropeGeo, ropeMat); r.rotation.x = Math.PI / 2; r.position.set(x, WATER + 0.02, -LONG / 2); POOL[i].add(r); }
    for (const z of [0.1, -LONG - 0.1]) { const lip = new THREE.Mesh(lipGeo, stone); lip.position.set(s * WIDE / 2, -0.02, z); POOL[i].add(lip); }
  });
  // between a pool and a road: the pool's edge
  const kerb = new THREE.Mesh(keep(new THREE.BoxGeometry(0.24, 0.1, LONG)), stone); kerb.position.set(0, -0.01, 16 - LONG / 2); kerb.visible = false; scene.add(kerb);

  // houses and palms along it; each goes back to the front once it's far away
  const props = [];
  const pics = Object.fromEntries(['house', 'shop', 'palm'].map((n) => [n, plain({ map: tex(n), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide })]));
  const SIZE = { house: [4.4, 3.33], shop: [4.2, 3.14], palm: [1.95, 3.7] };
  const geo = Object.fromEntries(Object.entries(SIZE).map(([n, [w, h]]) => [n, keep(new THREE.PlaneGeometry(w, h).translate(0, h / 2 - 0.05, 0))]));
  const GAP = 5; const ROW = ['house', 'palm', 'shop', 'palm', 'palm', 'house', 'palm', 'shop', 'palm', 'palm'];
  const DEEP = GAP * ROW.length; const NEAR = 6;
  for (const side of [-1, 1]) ROW.forEach((_, i) => {
    const n = ROW[(i + (side > 0 ? 4 : 0)) % ROW.length];
    const m = new THREE.Mesh(geo[n], pics[n]);
    m.position.set(side * (n === 'palm' ? 4 : 5.9), 0, NEAR - i * GAP); m.scale.x = side > 0 ? -1 : 1;
    m.userData.i = side > 0 ? 1 : 0; scene.add(m); props.push(m);
  });

  /** A soft round spot. */
  const spot = (size, stops, y = size / 2) => {
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); const r = g.createRadialGradient(size / 2, y, size / 16, size / 2, size / 2, size / 2 - 1);
    for (const [k, col] of stops) r.addColorStop(k, col);
    g.fillStyle = r; g.fillRect(0, 0, size, size); const x = keep(new THREE.CanvasTexture(c)); x.colorSpace = THREE.SRGBColorSpace; return x;
  };
  const blob = plain({ map: spot(64, [[0, 'rgba(5,12,30,.6)'], [1, 'rgba(5,12,30,0)']]), transparent: true, depthWrite: false });
  const flat = keep(new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2));
  const peelMat = keep(new THREE.SpriteMaterial({ map: tex('peel') }));
  // the fog over the rivals: soft round puffs, thick enough to hide one of them
  const puff = spot(128, [[0, 'rgba(255,255,255,1)'], [0.55, 'rgba(240,246,253,.96)'], [0.8, 'rgba(214,228,243,.55)'], [1, 'rgba(205,222,240,0)']], 58);
  const cloudMat = keep(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, depthTest: false, fog: false }));
  const clouds = [[1.0, 1.8, -0.6, 1.5], [1.7, 1.4, -0.6, 1.7], [0.65, 1.2, -0.4, 1.2], [1.2, 1.1, 0, 1.8], [1.9, 0.7, 0, 1.6], [0.7, 0.5, 0.4, 1.1], [1.2, 0.5, 0.6, 1.4], [1.7, 0.35, 0.5, 1.3]].map(([x, y, z, w], i) => {
    const s = new THREE.Sprite(cloudMat); s.position.set(x, y, z); s.scale.set(w, w * 0.9, 1); s.userData = { x, i }; s.visible = false; s.renderOrder = 5 + i; scene.add(s); return s;
  });
  const arch = new THREE.Mesh(keep(new THREE.PlaneGeometry(6.4, 3.52).translate(0, 1.76, 0)), plain({ map: tex('icons/UI/race/finish-arch.webp'), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }));
  arch.visible = false; scene.add(arch);
  // what its sign says (the cream panel in the picture: 2.42 x 0.62 m)
  const paper = document.createElement('canvas'); paper.width = 968; paper.height = 248;
  const ink = keep(new THREE.CanvasTexture(paper)); ink.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(keep(new THREE.PlaneGeometry(2.42, 0.62)), plain({ map: ink, transparent: true })); board.position.set(0.014, 2.95, 0.01); board.visible = false; arch.add(board);
  // water in the air: drops that fly up and fall
  const dropMat = keep(new THREE.SpriteMaterial({ map: puff, color: 0xdff4fb, opacity: 0.8, transparent: true, depthWrite: false }));
  const drops = Array.from({ length: 44 }, () => { const s = new THREE.Sprite(dropMat); s.visible = false; scene.add(s); return { s, v: new THREE.Vector3(), t: 0 }; }); let next = 0;
  const any = (w) => (Math.random() - 0.5) * w;

  return {
    scene, arch, clouds,
    /** Each lane 'pool' or 'road'; with `edge`, that as far as there and `front` (or one a lane) from there on. */
    ground(lanes, edge = null, front = 'road') {
      const next = [].concat(front, front);
      lanes.forEach((what, i) => {
        for (const [g, name] of [[POOL[i], 'pool'], [LAND[i], 'road']]) {
          const back = what === name; const on = edge != null && next[i] === name;
          g.visible = back || on; g.position.z = back && on ? 16 : back ? edge ?? 16 : (edge ?? 0) + LONG;
        }
      });
      for (const x of inner) x.visible = lanes[0] !== lanes[1] || (edge != null && next[0] !== next[1]);
      kerb.visible = edge == null && lanes[0] !== lanes[1];
    },
    /** Each lane's world `d[i]` metres further away, `dt` seconds on. */
    move(d, dt, clock) {
      rolls.forEach((list, i) => { for (const [map, size] of list) map.offset.y = (map.offset.y - d[i] / size) % 2; ropes[i].offset.y = (ropes[i].offset.y + d[i] / 1.2) % 1; });
      for (const p of props) { p.position.z -= d[p.userData.i]; if (p.position.z < NEAR - DEEP) p.position.z += DEEP; }
      if (arch.visible) arch.position.z -= Math.max(...d);
      for (const c of clouds) if (c.visible) c.position.x = c.userData.x + Math.sin(clock * 0.7 + c.userData.i * 1.9) * 0.16;
      for (const x of drops) if (x.s.visible) { x.t -= dt; x.v.y -= 6.5 * dt; x.s.position.addScaledVector(x.v, dt); x.s.position.z -= d[x.s.position.x > 0 ? 1 : 0]; if (x.t < 0) x.s.visible = false; }
    },
    /** Words on the arch, as big as fits ('' for none). */
    sign(text) {
      board.visible = !!text; if (!text) return;
      const g = paper.getContext('2d'); const font = getComputedStyle(document.body).getPropertyValue('--font-header') || 'sans-serif';
      g.clearRect(0, 0, 968, 248); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#16264D';
      let size = 168; do { size -= 6; g.font = `900 ${size}px ${font}`; } while (size > 40 && g.measureText(text).width > 880);
      g.fillText(text, 484, 132); ink.needsUpdate = true;
    },
    /** 0..1: the haze on the horizon comes closer. */
    haze(k) { scene.fog.near = FOG[0] - 9 * k; scene.fog.far = FOG[1] - 18 * k; },
    splash(x, y, z, n, force) {
      for (let i = 0; i < n; i++) {
        const d = drops[next = (next + 1) % drops.length]; const w = 0.05 + Math.random() * 0.09 * Math.sqrt(force);
        d.s.scale.set(w, w, 1); d.s.position.set(x + any(0.5), y, z + any(0.4)); d.v.set(any(1.6) * force, (1 + Math.random() * 1.6) * force, (any(1) + 0.2) * 1.4 * force); d.t = 0.8; d.s.visible = true;
      }
    },
    shadow: () => new THREE.Mesh(flat, blob),
    peel() { const s = new THREE.Sprite(peelMat); s.scale.set(0.5, 0.5, 1); return s; },
    dispose() { for (const x of own) x.dispose(); },
  };
}
