// bluff-set.js: the world the club race runs through (bluff3d.js): the road, the pool, the houses, the sea far off, the
// fog, splashes and bananas. The racers stay where they are; move() sends all of it away from us. Each lane has its own
// ground, road or pool, at its own speed: a swimmer can race a runner.

const ART = 'icons/UI/bluff';
/** The pool's water, under the road. */
export const WATER = -0.3;
const LONG = 76;           // the ground, metres
const WIDE = 2.75;         // half the pool
const FOG = [18, 50];
// the maps (js/core/bluff-maps.js): sky, haze, the far picture, the ground beside the road, and what stands along it
// ([width, height] m, how far out). The village is the race as it always was.
const M = `${ART}/maps`;
const SETS = {
  village: { sky: 0x6fa9ea, haze: 0xd6e6ee, fog: FOG, light: [0xf2f7ff, 0x7f94a0, 1.7, 2.3], far: 'backdrop', grass: 'grass', deck: 'deck',
    props: { house: [4.4, 3.33, 5.9], shop: [4.2, 3.14, 5.9], palm: [1.95, 3.7, 4] }, row: ['house', 'palm', 'shop', 'palm', 'palm', 'house', 'palm', 'shop', 'palm', 'palm'] },
  forest: { sky: 0x22354a, haze: 0x9aabb8, fog: [9, 36], light: [0xc9dcef, 0x3c4d3a, 1.45, 1.5], far: `${M}/forest-backdrop.webp`, grass: `${M}/forest-ground.webp`,
    props: { pine: [2.4, 3.8, 4.3], ferns: [2.2, 1.14, 3.5], lantern: [1.65, 2.3, 3.4], sign: [1.26, 1.8, 3.5] }, row: ['pine', 'ferns', 'pine', 'lantern', 'pine', 'pine', 'sign', 'pine', 'ferns', 'pine'] },
  summit: { sky: 0x4f8fe0, haze: 0xe6eff8, fog: [22, 56], light: [0xf6faff, 0x8a9aa6, 1.8, 2.5], far: `${M}/summit-backdrop.webp`, grass: `${M}/summit-ground.webp`,
    props: { hut: [4.4, 3.39, 6], larch: [2.5, 3.4, 4.2], rock: [2, 1.52, 3.6], cairn: [1.27, 1.6, 3.4] }, row: ['larch', 'rock', 'hut', 'cairn', 'larch', 'rock', 'larch', 'cairn', 'hut', 'larch'] },
  blizzard: { sky: 0xc5d3e0, haze: 0xe9eff5, fog: [11, 40], light: [0xf4f8ff, 0x9aa8b6, 1.9, 1.7], far: `${M}/blizzard-backdrop.webp`, grass: `${M}/blizzard-ground.webp`, snow: true,
    props: { cabin: [4.4, 3.48, 6], pine: [2.77, 3.6, 4.3], marker: [1.01, 1.7, 3.3], snowman: [1.35, 1.5, 3.5] }, row: ['pine', 'marker', 'cabin', 'pine', 'snowman', 'pine', 'marker', 'pine', 'cabin', 'pine'] },
  // the 1v1 arenas, one a rank (duel-road.js): a country lane at Bronze up to the world final at Champion
  'arena-bronze': { sky: 0x78b4ee, haze: 0xdfeaf0, fog: [20, 54], light: [0xf6f8ff, 0x7f9470, 1.8, 2.4], far: `${M}/arena-bronze-backdrop.webp`, grass: `${M}/arena-bronze-ground.webp`,
    props: { bales: [1.81, 1.4, 3.6], fence: [1.75, 1.0, 3.2], tractor: [2.9, 2.2, 4.6] }, row: ['fence', 'bales', 'fence', 'tractor', 'fence', 'bales', 'fence', 'fence', 'bales', 'tractor'] },
  'arena-silver': { sky: 0x6fa9ea, haze: 0xdde8f0, fog: [18, 52], light: [0xf4f7ff, 0x86929c, 1.8, 2.3], far: `${M}/arena-silver-backdrop.webp`, grass: `${M}/arena-silver-ground.webp`,
    props: { bunting: [2.74, 3.3, 3.6], cones: [1.79, 1.5, 3.3], stand: [3.46, 2.6, 4.4] }, row: ['bunting', 'cones', 'stand', 'bunting', 'cones', 'bunting', 'stand', 'cones', 'bunting', 'cones'] },
  'arena-gold': { sky: 0x5fa4ee, haze: 0xe8eef4, fog: [20, 56], light: [0xfff8ea, 0x9a8f7a, 1.9, 2.6], far: `${M}/arena-gold-backdrop.webp`, grass: `${M}/arena-gold-ground.webp`,
    props: { arch: [3.77, 2.6, 5.4], barrier: [1.34, 1.0, 3.0], palm: [2.46, 3.7, 4.2] }, row: ['palm', 'barrier', 'palm', 'barrier', 'arch', 'palm', 'barrier', 'palm', 'barrier', 'palm'] },
  'arena-platinum': { sky: 0x9fb4cc, haze: 0xc9d4e0, fog: [14, 44], light: [0xf0f4ff, 0x7d8796, 1.9, 1.8], far: `${M}/arena-platinum-backdrop.webp`, grass: `${M}/arena-platinum-ground.webp`,
    props: { lamp: [2.5, 4.4, 4.0], rail: [1.71, 1.0, 3.0], seats: [3.05, 1.9, 4.4] }, row: ['rail', 'lamp', 'seats', 'rail', 'rail', 'lamp', 'seats', 'rail', 'lamp', 'rail'] },
  'arena-diamond': { sky: 0x6c9fdc, haze: 0xdae4ee, fog: [18, 52], light: [0xfff6e6, 0x8a8f9a, 1.9, 2.4], far: `${M}/arena-diamond-backdrop.webp`, grass: `${M}/arena-diamond-ground.webp`,
    props: { fans: [3.03, 2.4, 4.6], screen: [3.51, 3.0, 5.0], podium: [2.54, 1.2, 3.6] }, row: ['fans', 'podium', 'screen', 'fans', 'fans', 'screen', 'podium', 'fans', 'screen', 'fans'] },
  'arena-champion': { sky: 0x0b1530, haze: 0x1e2c52, fog: [16, 50], light: [0xdfe8ff, 0x24304f, 1.6, 2.2], far: `${M}/arena-champion-backdrop.webp`, grass: `${M}/arena-champion-ground.webp`,
    props: { torch: [1.26, 2.6, 4.0], fireworks: [1.3, 1.8, 4.4], trophy: [1.7, 2.2, 4.8] }, row: ['torch', 'fireworks', 'torch', 'trophy', 'torch', 'fireworks', 'torch', 'torch', 'trophy', 'fireworks'] },
  // …and one a sport (arenas-2.csv); the six above serve bronze/silver/platinum bike and gold/diamond/champion run
  'arena-bronze-run': { sky: 0x78b4ee, haze: 0xdfeaf0, fog: [20, 54], light: [0xf6f8ff, 0x7f9470, 1.8, 2.4], far: `${M}/arena-bronze-run-backdrop.webp`, grass: `${M}/arena-bronze-run-ground.webp`,
    props: { bench: [1.54, 0.9, 3.2], flowers: [1.58, 1.0, 3.4], oak: [3.18, 3.8, 4.6] }, row: ['oak', 'bench', 'flowers', 'oak', 'oak', 'bench', 'oak', 'flowers', 'oak', 'bench'] },
  'arena-bronze-swim': { sky: 0x7cb8ee, haze: 0xe2edf2, fog: [20, 56], light: [0xf6f8ff, 0x7f9470, 1.8, 2.3], far: `${M}/arena-bronze-swim-backdrop.webp`, grass: `${M}/arena-bronze-swim-ground.webp`,
    props: { buoy: [1.53, 1.0, 3.6], jetty: [1.55, 0.8, 3.8], reeds: [1.72, 1.6, 3.2] }, row: ['reeds', 'buoy', 'reeds', 'jetty', 'reeds', 'buoy', 'reeds', 'reeds', 'jetty', 'buoy'] },
  'arena-silver-run': { sky: 0x78b4ee, haze: 0xdfeaf0, fog: [20, 54], light: [0xf6f8ff, 0x7f9470, 1.8, 2.4], far: `${M}/arena-silver-run-backdrop.webp`, grass: `${M}/arena-silver-run-ground.webp`,
    props: { bleacher: [1.88, 1.2, 3.8], board: [2.43, 2.4, 4.6], hurdle: [1.28, 0.9, 3.0] }, row: ['hurdle', 'bleacher', 'hurdle', 'board', 'hurdle', 'bleacher', 'hurdle', 'hurdle', 'board', 'bleacher'] },
  'arena-silver-swim': { sky: 0x78b4ee, haze: 0xdfeaf0, fog: [20, 54], light: [0xf6f8ff, 0x7f9470, 1.8, 2.4], far: `${M}/arena-silver-swim-backdrop.webp`, grass: `${M}/arena-silver-swim-ground.webp`,
    props: { lifeguard: [2.37, 2.8, 4.2], lounger: [1.11, 0.8, 3.2], umbrella: [2.09, 2.2, 3.6] }, row: ['lounger', 'umbrella', 'lounger', 'lifeguard', 'lounger', 'umbrella', 'lounger', 'lounger', 'lifeguard', 'umbrella'] },
  'arena-gold-bike': { sky: 0x5fa4ee, haze: 0xe8eef4, fog: [20, 56], light: [0xfff8ea, 0x9a8f7a, 1.9, 2.6], far: `${M}/arena-gold-bike-backdrop.webp`, grass: `${M}/arena-gold-bike-ground.webp`,
    props: { barrier: [1.36, 0.9, 3.0], cypress: [1.22, 4.2, 4.4], rock: [2.25, 2.0, 4.6] }, row: ['cypress', 'barrier', 'barrier', 'rock', 'cypress', 'barrier', 'barrier', 'cypress', 'rock', 'barrier'] },
  'arena-gold-swim': { sky: 0x9fb4cc, haze: 0xc9d4e0, fog: [14, 44], light: [0xf0f4ff, 0x7d8796, 1.9, 1.8], far: `${M}/arena-gold-swim-backdrop.webp`, grass: `${M}/arena-gold-swim-ground.webp`,
    props: { block: [1.32, 1.0, 3.0], boards: [1.08, 0.5, 3.2], clock: [1.18, 1.8, 3.8] }, row: ['block', 'boards', 'block', 'clock', 'block', 'block', 'boards', 'block', 'clock', 'block'] },
  'arena-platinum-run': { sky: 0x9fb4cc, haze: 0xc9d4e0, fog: [14, 44], light: [0xf0f4ff, 0x7d8796, 1.9, 1.8], far: `${M}/arena-platinum-run-backdrop.webp`, grass: `${M}/arena-platinum-run-ground.webp`,
    props: { bench: [1.8, 0.9, 3.4], gate: [2.4, 1.6, 3.2], mat: [1.69, 1.4, 4.2] }, row: ['gate', 'bench', 'mat', 'bench', 'gate', 'bench', 'mat', 'bench', 'gate', 'bench'] },
  'arena-platinum-swim': { sky: 0x9fb4cc, haze: 0xc9d4e0, fog: [14, 44], light: [0xf0f4ff, 0x7d8796, 1.9, 1.8], far: `${M}/arena-platinum-swim-backdrop.webp`, grass: `${M}/arena-platinum-swim-ground.webp`,
    props: { block: [1.16, 1.0, 3.0], chair: [0.9, 1.0, 3.4], reel: [1.5, 1.2, 3.8] }, row: ['block', 'chair', 'block', 'reel', 'block', 'block', 'chair', 'block', 'reel', 'block'] },
  'arena-diamond-bike': { sky: 0x5f9ee6, haze: 0xe6eef6, fog: [22, 58], light: [0xf8faff, 0x8a9aa6, 1.9, 2.5], far: `${M}/arena-diamond-bike-backdrop.webp`, grass: `${M}/arena-diamond-bike-ground.webp`,
    props: { camper: [3.58, 2.4, 5.0], fans: [2.42, 1.9, 3.6], flags: [3.86, 3.2, 4.0] }, row: ['fans', 'fans', 'camper', 'fans', 'flags', 'fans', 'fans', 'camper', 'fans', 'flags'] },
  'arena-diamond-swim': { sky: 0x9fb4cc, haze: 0xc9d4e0, fog: [14, 44], light: [0xf0f4ff, 0x7d8796, 1.9, 1.8], far: `${M}/arena-diamond-swim-backdrop.webp`, grass: `${M}/arena-diamond-swim-ground.webp`,
    props: { camera: [1.81, 2.6, 4.4], podium: [1.99, 0.9, 3.4], stand: [3.73, 2.2, 4.6] }, row: ['stand', 'podium', 'stand', 'camera', 'stand', 'stand', 'podium', 'stand', 'camera', 'stand'] },
  'arena-champion-bike': { sky: 0x3a3f7a, haze: 0xc89aa0, fog: [16, 50], light: [0xffe6d0, 0x3c3a5a, 1.7, 2.2], far: `${M}/arena-champion-bike-backdrop.webp`, grass: `${M}/arena-champion-bike-ground.webp`,
    props: { barrier: [2.52, 1.9, 3.4], lamp: [1.28, 3.6, 3.8], tree: [4.45, 4.4, 5.0] }, row: ['barrier', 'lamp', 'barrier', 'tree', 'barrier', 'lamp', 'barrier', 'tree', 'barrier', 'lamp'] },
  'arena-champion-swim': { sky: 0x0b1530, haze: 0x1e2c52, fog: [16, 50], light: [0xdfe8ff, 0x24304f, 1.6, 2.2], far: `${M}/arena-champion-swim-backdrop.webp`, grass: `${M}/arena-champion-swim-ground.webp`,
    props: { fans: [2.94, 1.8, 3.8], flame: [1.52, 1.4, 3.4], spotlight: [2.27, 3.8, 4.6] }, row: ['fans', 'flame', 'fans', 'spotlight', 'fans', 'flame', 'fans', 'fans', 'spotlight', 'flame'] },
};

/** `redraw`: called when a picture has come in. `map`: forest, summit, blizzard or village. */
export function buildSet(THREE, redraw, map = 'village') {
  // an arena by sport (arena-gold-swim) falls back to its rank's first one (arena-gold) until it's painted
  const set = SETS[map] || SETS[String(map).replace(/-(run|bike|swim)$/, '')] || SETS.village; const fogAt = set.fog;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(set.sky);
  scene.fog = new THREE.Fog(set.haze, ...fogAt);
  scene.add(new THREE.HemisphereLight(set.light[0], set.light[1], set.light[2]));
  const sun = new THREE.DirectionalLight(0xfff3dc, set.light[3]); sun.position.set(3, 5, 4); scene.add(sun);

  const own = [];   // what dispose() lets go
  const keep = (x) => { own.push(x); return x; };
  const loader = new THREE.TextureLoader();
  const tex = (n) => { const x = keep(loader.load(n.includes('/') ? n : `${ART}/${n}.webp`, redraw)); x.colorSpace = THREE.SRGBColorSpace; return x; };
  const plain = (o) => keep(new THREE.MeshBasicMaterial(o));

  // the sea and the village, painted on a round wall far off
  const far = tex(set.far); far.wrapS = THREE.MirroredRepeatWrapping; far.repeat.set(4, 2); far.offset.x = 1;   // the sea ahead; above the picture its top row goes on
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
    floor(LAND[i], i, set.grass, 33, 5, s * 19.4, -0.02);
    floor(POOL[i], i, 'water', WIDE, 4, s * WIDE / 2, WATER, WIDE / 4, THREE.MirroredRepeatWrapping);
    floor(POOL[i], i, set.deck || set.grass, 30, set.deck ? 4 : 5, s * (WIDE + 15), 0, set.deck ? 7.5 : 6, THREE.MirroredRepeatWrapping);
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
  const SIZE = set.props;
  const pics = Object.fromEntries(Object.keys(SIZE).map((n) => [n, plain({ map: tex(map === 'village' ? n : `${M}/${map}-${n}.webp`), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide })]));
  const geo = Object.fromEntries(Object.entries(SIZE).map(([n, [w, h]]) => [n, keep(new THREE.PlaneGeometry(w, h).translate(0, h / 2 - 0.05, 0))]));
  const GAP = 5; const ROW = set.row;
  const DEEP = GAP * ROW.length; const NEAR = 6;
  for (const side of [-1, 1]) ROW.forEach((_, i) => {
    const n = ROW[(i + (side > 0 ? 4 : 0)) % ROW.length];
    const m = new THREE.Mesh(geo[n], pics[n]);
    m.position.set(side * SIZE[n][2], 0, NEAR - i * GAP); m.scale.x = side > 0 ? -1 : 1;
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
  // Blizzard Ridge: snow all weekend, thicker in a storm
  let snow = null; let storm = 0;
  if (set.snow) {
    const n = 420; const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) pos.set([any(16), Math.random() * 7, 6 - Math.random() * 30], i * 3);
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    snow = new THREE.Points(g, keep(new THREE.PointsMaterial({ map: puff, size: 0.09, transparent: true, opacity: 0.85, depthWrite: false })));
    scene.add(snow);
  }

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
      if (snow) {
        const p = snow.geometry.attributes.position; const a = p.array; const fall = (0.9 + storm * 1.6) * dt; const wind = (0.25 + storm * 2.2) * dt;
        for (let i = 0; i < a.length; i += 3) {
          a[i + 1] -= fall * (0.7 + (i % 7) / 10); a[i] += wind + Math.sin(clock + i) * 0.004; a[i + 2] -= Math.max(...d);
          if (a[i + 1] < 0) a[i + 1] += 7; if (a[i] > 8) a[i] -= 16; if (a[i + 2] < -24) a[i + 2] += 30;
        }
        p.needsUpdate = true;
      }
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
    haze(k) { const s = Math.max(k, storm * 0.7); scene.fog.near = fogAt[0] - 9 * s; scene.fog.far = fogAt[1] - 18 * s; },
    /** Blizzard Ridge: a storm on (1) or off (0). */
    storm(k) { storm = k; if (snow) { snow.material.size = 0.09 + k * 0.05; this.haze(0); } },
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
