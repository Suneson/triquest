// retarget-tripo.mjs: Tripo's text-to-motion clips (MOSKE APP/Characters/Clips/Tripo/*.glb, a T-pose skeleton with no
// turns at rest) onto our two bodies: models/chars/race-male-clips.glb and race-female-clips.glb, the club race's moves.
//
//   node tools/retarget-tripo.mjs "<path to MOSKE APP/Characters>"
//
// Each bone of ours takes the turn its Tripo bone has in the world, on top of our own T-pose. A clip that travels stays
// on the spot; how far it went is in js/core/race-moves.js, so the race can move the figure and no foot slides.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { resample, dedup, prune, quantize } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const REPO = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const DIR = path.join(process.argv[2], 'Clips', 'Tripo');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

/** clip -> its file, the part of it to keep (`from`, `to`, seconds), `loop` (seconds to slide back to the start), `stand` (kept on the ground). */
const CLIPS = JSON.parse(fs.readFileSync(path.join(DIR, 'clips.json'), 'utf8'));
const MAP = { Hips: 'Hips', Spine: 'Spine1', Spine1: 'Spine2', Spine2: 'Chest', Neck: 'Neck1', Head: 'Head' };
for (const s of ['Left', 'Right']) Object.assign(MAP, { [`${s}Shoulder`]: `${s}Shoulder`, [`${s}Arm`]: `${s}Arm`, [`${s}ForeArm`]: `${s}ForeArm`, [`${s}Hand`]: `${s}Hand`, [`${s}UpLeg`]: `${s}Leg`, [`${s}Leg`]: `${s}Shin`, [`${s}Foot`]: `${s}Foot`, [`${s}ToeBase`]: `${s}ToeBase` });
/** Our bones whose rest pose isn't a T-pose's: [bone, the joint it points at]. */
const STRAIGHT = ['Left', 'Right'].flatMap((s) => [[`${s}Arm`, `${s}ForeArm`], [`${s}ForeArm`, `${s}Hand`], [`${s}UpLeg`, `${s}Leg`], [`${s}Leg`, `${s}Foot`]]);
const V = (a) => new THREE.Vector3(...a); const Q = (a) => new THREE.Quaternion(...a);

async function source(file) {
  const doc = await io.read(path.join(DIR, file)); const root = doc.getRoot();
  const up = new Map(); for (const n of root.listNodes()) for (const c of n.listChildren()) up.set(c, n);
  const tracks = new Map(); let times = null;
  for (const c of root.listAnimations()[0].listChannels()) {
    const k = c.getTargetNode().getName(); if (!tracks.has(k)) tracks.set(k, {});
    tracks.get(k)[c.getTargetPath()] = c.getSampler().getOutput().getArray(); times ||= c.getSampler().getInput().getArray();
  }
  const nodes = []; const walk = (n, p) => { const i = nodes.length; nodes.push({ name: n.getName(), p, pos: V(n.getTranslation()) }); n.listChildren().forEach((c) => walk(c, i)); };
  walk(root.listNodes().find((n) => n.getName() === 'Hips'), -1);
  const at = (name) => { let i = nodes.findIndex((n) => n.name === name); const v = new THREE.Vector3(); while (i > 0) { v.add(nodes[i].pos); i = nodes[i].p; } return v; };
  return { nodes, tracks, times, at, hip: (f) => V(tracks.get('Hips').translation.slice(f * 3, f * 3 + 3)),
    world(f) { const w = []; nodes.forEach((n) => { const q = Q(tracks.get(n.name).rotation.slice(f * 4, f * 4 + 4)); w.push(n.p < 0 ? q : w[n.p].clone().multiply(q)); }); return new Map(nodes.map((n, i) => [n.name, w[i]])); } };
}

// ---- moves made here: no Tripo clip swims a front crawl or dives head first. Same shape as source(): every bone's turn in
// the world, on a T-pose that looks along +z.
const X = V([1, 0, 0]); const Y = V([0, 1, 0]); const TAU = Math.PI * 2;
const rot = (axis, a) => new THREE.Quaternion().setFromAxisAngle(axis, a);
const mix = (a, b, k) => a + (b - a) * k; const soft = (t, a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
/** Where an arm points: 0 over the head, a quarter turn in front, half a turn down by the hip, three quarters behind the back. `out`: away from the body. */
const armDir = (side, a, out) => V([side * out, Math.cos(a), Math.sin(a)]).normalize();
const body = (parts) => { const m = new Map(); for (const [names, q] of parts) for (const n of names) m.set(n, q); return m; };
/** Sitting, an 8 second loop: breathing, and a slow look to either side. Tripo's sitters all sit on the floor. `lean` of the back, `up` and `low`: where the arms point, `shin` each. */
const sitting = ({ lean, hip, up, low, shin, open }) => ({ T: 8, hip: () => [0, 0.5, 0], pose(t) {
  const breath = Math.sin(TAU * t / 4) * 0.014; const look = 0.42 * Math.sin(TAU * t / 8) ** 3; const trunk = rot(X, lean + breath); const parts = [[['Hips'], rot(X, hip)], [['Spine1'], rot(X, mix(hip, lean, 0.6))],
    [['Spine2', 'Chest'], trunk], [['Neck1'], rot(Y, look * 0.45).multiply(rot(X, lean * 0.45))], [['Head'], rot(Y, look).multiply(rot(X, lean * 0.15 + 0.06))]];
  for (const side of [1, -1]) {
    const s = side > 0 ? 'Left' : 'Right'; const to = (d) => new THREE.Quaternion().setFromUnitVectors(V([side, 0, 0]), V([side * d[0], d[1], d[2]]).normalize()); const out = rot(Y, side * open); const sh = shin[side > 0 ? 0 : 1];
    parts.push([[`${s}Shoulder`], trunk], [[`${s}Arm`], to(up)], [[`${s}ForeArm`], to(low)], [[`${s}Hand`], to([low[0], low[1] - 0.12, low[2]])],
      [[`${s}Leg`], out.clone().multiply(rot(X, -1.47))], [[`${s}Shin`], out.clone().multiply(rot(X, sh))], [[`${s}Foot`, `${s}ToeBase`], out.clone().multiply(rot(X, Math.max(0, sh) * 0.4))]);
  }
  return body(parts);
} });
const MADE = {
  'sit-sofa': sitting({ lean: -0.3, hip: -0.3, up: [0.22, -0.92, 0.25], low: [-0.12, -0.34, 0.93], shin: [0.1, -0.28], open: 0.2 }),
  'sit-stool': sitting({ lean: 0.4, hip: 0.1, up: [0.12, -0.93, 0.32], low: [-0.55, -0.34, 0.76], shin: [0.12, 0.02], open: 0.26 }),
  /** One arm cycle, 1.5 s: the arms opposite, the body rolling with them, a breath to the left, six kicks. */
  crawl: { T: 1.5, hip: () => [0, 0.3, 0], pose(t) {
    const c = t / 1.5; const flat = rot(X, Math.PI / 2 - 0.1); const arm = (side) => TAU * ((c + (side > 0 ? 0 : 0.5)) % 1); const roll = -0.62 * Math.sin(arm(1));
    const trunk = flat.clone().multiply(rot(Y, roll)); const hips = flat.clone().multiply(rot(Y, roll * 0.55)); const breath = soft(c, 0.5, 0.64) * (1 - soft(c, 0.82, 0.97));
    const parts = [[['Hips', 'Spine1'], hips], [['Spine2', 'Chest'], trunk], [['Neck1', 'Head'], flat.clone().multiply(rot(Y, breath * 1.25)).multiply(rot(X, -0.55 + breath * 0.45))]];
    for (const side of [1, -1]) {
      const s = side > 0 ? 'Left' : 'Right'; const a = arm(side); const back = soft(a, Math.PI * 0.95, Math.PI * 1.3) * (1 - soft(a, Math.PI * 1.65, Math.PI * 1.98));
      const up = armDir(side, a, 0.16 + back * 0.6); const pull = soft(a, 0.15, 1) * (1 - soft(a, 2, 3.1));
      const low = armDir(side, a + pull * 1.15, 0.16 - pull * 0.35).lerp(V([side * 0.1, 0.45, 0.95]).normalize(), back * 0.9).normalize();
      const rest = V([side, 0, 0]); const u = trunk.clone().multiply(new THREE.Quaternion().setFromUnitVectors(rest, up)); const l = trunk.clone().multiply(new THREE.Quaternion().setFromUnitVectors(rest, low));
      parts.push([[`${s}Shoulder`], trunk.clone().multiply(rot(V([0, 0, 1]), side * 0.3 * Math.max(0, Math.cos(a))))], [[`${s}Arm`], u], [[`${s}ForeArm`, `${s}Hand`], l]);
      const k = TAU * c * 3 + (side > 0 ? 0 : Math.PI); const kick = Math.sin(k) * 0.19; const knee = 0.16 + 0.2 * Math.max(0, Math.cos(k));
      parts.push([[`${s}Leg`], hips.clone().multiply(rot(X, kick))], [[`${s}Shin`], hips.clone().multiply(rot(X, kick + knee))], [[`${s}Foot`, `${s}ToeBase`], hips.clone().multiply(rot(X, kick + knee + 1))]);
    }
    return body(parts);
  } },
  /** Down, the arms swing, off the edge and stretched out, head first by the end. The film throws the figure in its arc. */
  dive: { T: 1.3, hip: (t) => [0, 0.9 - 0.2 * soft(t, 0, 0.32) * (1 - soft(t, 0.4, 0.6)), 0], pose(t) {
    const down = soft(t, 0, 0.32) * (1 - soft(t, 0.4, 0.62)); const pitch = 0.75 * soft(t, 0, 0.35) + 0.5 * soft(t, 0.4, 0.75) + 0.85 * soft(t, 0.7, 1.2); const legs = mix(0, pitch - 0.15, soft(t, 0.42, 0.85));
    const trunk = rot(X, pitch); const a = mix(mix(Math.PI, Math.PI * 1.25, soft(t, 0, 0.3)), 0.04, soft(t, 0.32, 0.68)); const parts = [[['Hips'], rot(X, mix(legs, pitch, 0.6))], [['Spine1', 'Spine2', 'Chest'], trunk], [['Neck1', 'Head'], rot(X, pitch - 0.35 * (1 - soft(t, 0.6, 1)))]];
    for (const side of [1, -1]) {
      const s = side > 0 ? 'Left' : 'Right'; const q = trunk.clone().multiply(new THREE.Quaternion().setFromUnitVectors(V([side, 0, 0]), armDir(side, a, 0.12)));
      parts.push([[`${s}Shoulder`], trunk], [[`${s}Arm`, `${s}ForeArm`, `${s}Hand`], q], [[`${s}Leg`], rot(X, legs - down * 0.95)], [[`${s}Shin`], rot(X, legs + down * 0.75)], [[`${s}Foot`, `${s}ToeBase`], rot(X, legs + 1 * soft(t, 0.5, 0.8))]);
    }
    return body(parts);
  } },
};
function made(m, like) { const n = Math.round(m.T * 30) + 1; return { ...like, times: Float32Array.from({ length: n }, (_, i) => i / 30), world: (f) => m.pose(Math.min(m.T, f / 30)), hip: (f) => V(m.hip(Math.min(m.T, f / 30))) }; }

const moves = {};
// `seat` clips go in a file of their own (sit-<body>-clips.glb, loaded when someone sits down), the hips kept at their standing height: the seat places the figure.
for (const [kind, body] of [['race', 'male'], ['race', 'female'], ['sit', 'male'], ['sit', 'female']]) {
  const doc = await io.read(path.join(REPO, 'models/chars', `${body}-clips.glb`)); const root = doc.getRoot();
  const idle = root.listAnimations().find((a) => a.getName() === 'idle').listChannels().find((c) => c.getTargetPath() === 'translation');
  const el = [0, 0, 0]; idle.getSampler().getOutput().getElement(0, el); const standing = el[1];
  for (const a of root.listAnimations()) { a.listChannels().forEach((c) => c.dispose()); a.listSamplers().forEach((s) => s.dispose()); a.dispose(); }
  const bones = []; const walk = (n, p) => { const i = bones.length; bones.push({ n, name: n.getName().replace('mixamorig', ''), p, q: Q(n.getRotation()), pos: V(n.getTranslation()) }); n.listChildren().forEach((c) => walk(c, i)); };
  walk(root.listNodes().find((n) => /Hips$/.test(n.getName())), -1);
  const at = new Map(bones.map((b, i) => [b.name, i]));
  const fk = (quat, hip) => { const w = []; const p = []; bones.forEach((b, i) => { const q = quat(b, i); w.push(b.p < 0 ? q.clone() : w[b.p].clone().multiply(q)); p.push(b.p < 0 ? hip.clone() : b.pos.clone().applyQuaternion(w[b.p]).add(p[b.p])); }); return { w, p }; };
  const rest = fk((b) => b.q, new THREE.Vector3());
  const buffer = root.listBuffers()[0] || doc.createBuffer();
  for (const [clip, { file = null, from = 0, to = 99, turn = 0, loop = 0, stand = false, seat = false }] of Object.entries(CLIPS)) {
    if (seat !== (kind === 'sit')) continue;
    const src = MADE[clip] ? made(MADE[clip], await source('ready.glb')) : await source(file);
    const fix = new Map();
    for (const [b, c] of STRAIGHT) fix.set(b, new THREE.Quaternion().setFromUnitVectors(rest.p[at.get(c)].clone().sub(rest.p[at.get(b)]).normalize(), src.at(MAP[c]).sub(src.at(MAP[b])).normalize()));
    for (const s of ['Left', 'Right']) fix.set(`${s}Hand`, fix.get(`${s}ForeArm`));
    const legs = (s) => Math.abs(s);
    const k = legs(rest.p[at.get('LeftFoot')].y - rest.p[at.get('LeftUpLeg')].y) / legs(src.at('LeftFoot').y - src.at('LeftLeg').y);
    const frames = [...src.times.keys()].filter((f) => src.times[f] >= from - 1e-3 && src.times[f] <= to + 1e-3);
    const yaw = new THREE.Quaternion().setFromAxisAngle(V([0, 1, 0]), turn * Math.PI / 180);
    const p0 = src.hip(frames[0]); const times = new Float32Array(frames.length); const hips = new Float32Array(frames.length * 3);
    const quats = new Map(Object.keys(MAP).filter((b) => at.has(b)).map((b) => [b, new Float32Array(frames.length * 4)]));
    const went = []; const prev = new Map(); let low = Infinity;
    frames.forEach((f, i) => {
      times[i] = src.times[f] - src.times[frames[0]];
      const sw = src.world(f); const local = [];
      const w = [];
      bones.forEach((b, j) => {
        const parent = b.p < 0 ? new THREE.Quaternion() : w[b.p];
        if (!MAP[b.name]) { w.push(parent.clone().multiply(b.q)); local.push(b.q); return; }
        const q = yaw.clone().multiply(sw.get(MAP[b.name])); if (fix.has(b.name)) q.multiply(fix.get(b.name)); q.multiply(rest.w[j]);
        w.push(q); const l = parent.clone().invert().multiply(q).normalize();
        const was = prev.get(b.name); if (was && was.dot(l) < 0) l.set(-l.x, -l.y, -l.z, -l.w); prev.set(b.name, l);
        local.push(l); l.toArray(quats.get(b.name), i * 4);
      });
      const h = src.hip(f).sub(V([p0.x, 0, p0.z])).applyQuaternion(yaw).multiplyScalar(k);
      went.push([h.x, h.z]);
      // how we stand: our own hips, as far under or over their height as theirs
      hips.set([h.x, h.y, h.z], i * 3);
      const feet = Math.min(...fk((_, j) => local[j], h).p.map((x) => x.y)); low = Math.min(low, feet);
      if (seat) hips.set([h.x, standing + h.y - p0.y * k, h.z], i * 3);
      if (stand) hips[i * 3 + 1] += 0.03 - feet;   // its lowest joint on the ground, all through
    });
    // the straight way it goes is taken out; the sway stays
    const T = times.at(-1); const far = Math.hypot(...went.at(-1)) > 0.35;
    const track = [];
    if (far) for (let i = 0; i < frames.length; i++) { hips[i * 3] = went[i][0] * 0.5; hips[i * 3 + 2] = 0; }
    for (let t = 0; t < T + 0.05; t += 0.1) { const i = Math.min(frames.length - 1, Math.round(t * 30)); track.push(far ? Math.round(went[i][1] * 100) / 100 : 0); }
    // a loop: the last part slides back to the first frame
    if (loop) { const n = Math.round(loop * 30); const a = new THREE.Quaternion(); for (let i = frames.length - n; i < frames.length; i++) { const e = (i - (frames.length - n) + 1) / n; const s = e * e * (3 - 2 * e);
      for (const arr of quats.values()) a.fromArray(arr, i * 4).slerp(Q(arr.slice(0, 4)), s).toArray(arr, i * 4);
      for (let c = 0; c < 3; c++) hips[i * 3 + c] += (hips[c] - hips[i * 3 + c]) * s; } }
    const anim = doc.createAnimation(clip); const input = doc.createAccessor().setType('SCALAR').setArray(times).setBuffer(buffer);
    const add = (node, p, type, arr) => { const s = doc.createAnimationSampler().setInput(input).setOutput(doc.createAccessor().setType(type).setArray(arr).setBuffer(buffer)); anim.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(p).setSampler(s)); };
    add(bones[0].n, 'translation', 'VEC3', hips);
    for (const [b, arr] of quats) add(bones[at.get(b)].n, 'rotation', 'VEC4', arr);
    if (body === 'male' && !seat) moves[clip] = track.some((x) => x) ? track : null;
    console.log(body, clip, `${T.toFixed(2)}s, went ${went.at(-1)[1].toFixed(2)} m, lowest joint ${low.toFixed(3)}, legs x${k.toFixed(3)}, idle hips ${standing.toFixed(2)}`);
  }
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  await doc.transform(resample({ tolerance: 1e-4 }), dedup(), prune({ keepLeaves: true }), quantize());
  const out = path.join(REPO, 'models/chars', `${kind}-${body}-clips.glb`); await io.write(out, doc); console.log(path.basename(out), Math.round(fs.statSync(out).size / 1024), 'KB');
}
fs.writeFileSync(path.join(REPO, 'js/core/race-moves.js'), `// race-moves.js: written by tools/retarget-tripo.mjs. How far a clip's figure has gone forward, in metres, every 0.1 s.\nexport const RACE_MOVES = ${JSON.stringify(Object.fromEntries(Object.entries(moves).filter(([, v]) => v)))};\n`);
