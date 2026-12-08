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

const moves = {};
for (const body of ['male', 'female']) {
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
  for (const [clip, { file, from = 0, to = 99, turn = 0, loop = 0, stand = false }] of Object.entries(CLIPS)) {
    const src = await source(file);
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
    if (body === 'male') moves[clip] = track.some((x) => x) ? track : null;
    console.log(body, clip, `${T.toFixed(2)}s, went ${went.at(-1)[1].toFixed(2)} m, lowest joint ${low.toFixed(3)}, legs x${k.toFixed(3)}, idle hips ${standing.toFixed(2)}`);
  }
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  await doc.transform(resample({ tolerance: 1e-4 }), dedup(), prune({ keepLeaves: true }), quantize());
  const out = path.join(REPO, 'models/chars', `race-${body}-clips.glb`); await io.write(out, doc); console.log(path.basename(out), Math.round(fs.statSync(out).size / 1024), 'KB');
}
fs.writeFileSync(path.join(REPO, 'js/core/race-moves.js'), `// race-moves.js: written by tools/retarget-tripo.mjs. How far a clip's figure has gone forward, in metres, every 0.1 s.\nexport const RACE_MOVES = ${JSON.stringify(Object.fromEntries(Object.entries(moves).filter(([, v]) => v)))};\n`);
