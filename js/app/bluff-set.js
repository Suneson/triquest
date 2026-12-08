// bluff-set.js: the world the club race runs through (bluff3d.js): the road, the pool, the houses, the sea far off, the
// fog, splashes, bananas and batons. The runners stay where they are; move(d) sends all of it d metres away from us.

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

  // the ground: LAND (the road, grass) and POOL (the water, its ropes, the deck), each placed by its front end
  const rolls = [];   // textures that run away: [map, metres one picture covers]
  const LAND = new THREE.Group(); const POOL = new THREE.Group(); scene.add(LAND, POOL);
  const floor = (to, name, w, size, x, y, across = w / size, wrap = THREE.RepeatWrapping) => {
    const map = tex(name); map.wrapS = map.wrapT = wrap; map.repeat.set(across, LONG / size); map.anisotropy = 4; rolls.push([map, size]);
    const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, LONG)), plain({ map }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, -LONG / 2); to.add(m);
  };
  floor(LAND, 'road', 5.8, 4, 0, 0, 1);
  floor(LAND, 'grass', 70, 5, 0, -0.02);
  floor(POOL, 'water', WIDE * 2, 4, 0, WATER, WIDE / 2, THREE.MirroredRepeatWrapping);
  const tiles = plain({ color: 0x2f9fc4 }); const sideGeo = keep(new THREE.PlaneGeometry(LONG, 0.4));
  for (const s of [-1, 1]) {
    floor(POOL, 'deck', 30, 4, s * (WIDE + 15), 0, 7.5, THREE.MirroredRepeatWrapping);
    const side = new THREE.Mesh(sideGeo, tiles); side.rotation.y = -s * Math.PI / 2; side.position.set(s * WIDE, -0.2, -LONG / 2); POOL.add(side);
  }
  const ropeMap = (() => {
    const c = document.createElement('canvas'); c.width = 8; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#F7F4EE'; g.fillRect(0, 0, 8, 64); g.fillStyle = '#2F7BE0'; g.fillRect(0, 0, 8, 32); g.fillStyle = 'rgba(10,21,48,.25)'; for (const y of [15, 31, 47, 62]) g.fillRect(0, y, 8, 2);
    const x = keep(new THREE.CanvasTexture(c)); x.colorSpace = THREE.SRGBColorSpace; x.wrapT = THREE.RepeatWrapping; x.repeat.y = LONG / 1.2; return x;
  })();
  const ropeGeo = keep(new THREE.CylinderGeometry(0.07, 0.07, LONG, 10)); const ropeMat = keep(new THREE.MeshStandardMaterial({ map: ropeMap, roughness: 0.5 }));
  for (const x of [-WIDE + 0.35, 0, WIDE - 0.35]) { const r = new THREE.Mesh(ropeGeo, ropeMat); r.rotation.x = Math.PI / 2; r.position.set(x, WATER + 0.02, -LONG / 2); POOL.add(r); }
  const lip = new THREE.Mesh(keep(new THREE.BoxGeometry(WIDE * 2 + 0.6, 0.12, 0.42)), keep(new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 0.6 }))); lip.position.set(0, -0.02, 0.1); POOL.add(lip);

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
    scene.add(m); props.push(m);
  });

  /** A soft round spot. */
  const spot = (size, stops, y = size / 2) => {
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); const r = g.createRadialGradient(size / 2, y, size / 16, size / 2, size / 2, size / 2 - 1);
    for (const [k, col] of stops) r.addColorStop(k, col);
    g.fillStyle = r; g.fillRect(0, 0, size, size); const x = keep(new THREE.CanvasTexture(c)); x.colorSpace = THREE.SRGBColorSpace; return x;
  };
  const blob = plain({ map: spot(64, [[0, 'rgba(5,12,30,.6)'], [1, 'rgba(5,12,30,0)']]), transparent: true, depthWrite: false });
  const flat = keep(new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2));
  const stickGeo = keep(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 12)); const stickMat = keep(new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.5 }));
  const peelMat = keep(new THREE.SpriteMaterial({ map: tex('peel') }));
  // the fog over the rivals: soft round puffs, thick enough to hide one of them
  const puff = spot(128, [[0, 'rgba(255,255,255,1)'], [0.55, 'rgba(240,246,253,.96)'], [0.8, 'rgba(214,228,243,.55)'], [1, 'rgba(205,222,240,0)']], 58);
  const cloudMat = keep(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, depthTest: false, fog: false }));
  const clouds = [[1.0, 1.8, -0.6, 1.5], [1.7, 1.4, -0.6, 1.7], [0.65, 1.2, -0.4, 1.2], [1.2, 1.1, 0, 1.8], [1.9, 0.7, 0, 1.6], [0.7, 0.5, 0.4, 1.1], [1.2, 0.5, 0.6, 1.4], [1.7, 0.35, 0.5, 1.3]].map(([x, y, z, w], i) => {
    const s = new THREE.Sprite(cloudMat); s.position.set(x, y, z); s.scale.set(w, w * 0.9, 1); s.userData = { x, i }; s.visible = false; s.renderOrder = 5 + i; scene.add(s); return s;
  });
  const arch = new THREE.Mesh(keep(new THREE.PlaneGeometry(6.4, 3.52).translate(0, 1.76, 0)), plain({ map: tex('icons/UI/race/finish-arch.webp'), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }));
  arch.visible = false; scene.add(arch);
  // water in the air: drops that fly up and fall
  const dropMat = keep(new THREE.SpriteMaterial({ map: puff, color: 0xdff4fb, opacity: 0.8, transparent: true, depthWrite: false }));
  const drops = Array.from({ length: 44 }, () => { const s = new THREE.Sprite(dropMat); s.visible = false; scene.add(s); return { s, v: new THREE.Vector3(), t: 0 }; }); let next = 0;
  const any = (w) => (Math.random() - 0.5) * w;

  return {
    scene, arch, clouds,
    /** The pool or the road; with `edge`, the pool as far as there and the road from there on. */
    ground(pool, edge = null) {
      POOL.visible = pool; POOL.position.z = edge ?? 16; LAND.visible = !pool || edge != null; LAND.position.z = edge == null ? 16 : edge + LONG;
    },
    /** Everything `d` metres further away, `dt` seconds on. */
    move(d, dt, clock) {
      for (const [map, size] of rolls) map.offset.y = (map.offset.y - d / size) % 2;
      ropeMap.offset.y = (ropeMap.offset.y + d / 1.2) % 1;
      for (const p of props) { p.position.z -= d; if (p.position.z < NEAR - DEEP) p.position.z += DEEP; }
      if (arch.visible) arch.position.z -= d;
      for (const c of clouds) if (c.visible) c.position.x = c.userData.x + Math.sin(clock * 0.7 + c.userData.i * 1.9) * 0.16;
      for (const x of drops) if (x.s.visible) { x.t -= dt; x.v.y -= 6.5 * dt; x.s.position.addScaledVector(x.v, dt); x.s.position.z -= d; if (x.t < 0) x.s.visible = false; }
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
    /** A baton for a hand bone that is `s` times as big as the world. */
    baton(s) { const b = new THREE.Mesh(stickGeo, stickMat); b.scale.setScalar(1 / s); b.position.set(0, 0.09 / s, 0.03 / s); b.rotation.x = Math.PI / 2; return b; },
    dispose() { for (const x of own) x.dispose(); },
  };
}
