// char3d.js: a rigged character and its clips, for the wardrobe (wardrobe3d.js) and the base
// (runner3d.js). The models come from tools/build-characters.mjs (docs/CHARACTERS.md):
//   models/chars/<body>.glb, <outfit>-<body>.glb   a skinned mesh on that body's skeleton, 1.8 tall,
//                                                  feet on y = 0, facing +Z
//   models/chars/<body>-clips.glb                  the skeleton and every clip, no mesh
// A clip finds its bones by name, so one clips file drives the body and every outfit made for it.
// The emissive map is a mask, not a glow: red marks the skin and green the irises, which `tintable`
// recolours with the look's skin tone and eye colour.

import { dress } from './gear3d.js';

const files = new Map();   // url -> Promise<gltf>, shared between every view
// url -> how many figures use it (counted from the moment one starts loading it until it's
// disposed): a file in use is never let go, even while another view frees what it opened
const users = new Map();
/** How far the upper arms of a skin are turned out from its clips (radians): its clothes are wider than the body. */
const SKIN_ARM_SPREAD = 0.17;
const use = (urls, by) => { for (const u of urls) { const n = (users.get(u) || 0) + by; if (n > 0) users.set(u, n); else users.delete(u); } };

/** A glTF file, loaded once. `L` is runner3d.js's loadThree(). */
export function loadGltf(L, url) {
  if (!files.has(url)) {
    files.set(url, new Promise((res, rej) => {
      const loader = new L.GLTFLoader();
      loader.setMeshoptDecoder(L.MeshoptDecoder);
      loader.load(new URL(`../../${url}`, import.meta.url).href, res, undefined, rej);
    }).catch((e) => { files.delete(url); throw e; }));
  }
  return files.get(url);
}

/**
 * Let a file go: its geometry and textures leave the GPU, and it's read again (from the service
 * worker's cache) the next time it's wanted. Only for a file nothing on screen uses any more: the
 * stadium's boss and robot when it closes. (Figures share the cached file's geometry and textures;
 * their own dispose() frees only their cloned materials.)
 */
export function forgetGltf(url) {
  if (users.has(url)) return;   // a figure still wears it
  const p = files.get(url);
  if (!p) return;
  files.delete(url);
  p.then((g) => g.scene.traverse((o) => {
    o.geometry?.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) {
      for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
      m.dispose();
    }
  })).catch(() => {});
}

/**
 * Let go of each of these files that no figure uses now (letGo after a screen closes, or after the
 * wardrobe swaps an outfit). Every outfit, hair and hat tried on used to stay on the GPU until the
 * app closed. A file in use (the athlete on the base wearing it) stays.
 */
export function letGo(urls) {
  for (const u of urls) if (u && !users.has(u)) forgetGltf(u);
}

/** The files loaded now, and how many figures use each (for checking what's let go). */
export const loadedFiles = () => [...files.keys()].map((u) => [u, users.get(u) || 0]);

/** The skin tint (eyes stay as painted: half the models have no iris in their mask), patched into three.js's standard material after its map is read. */
export function tintable(mat, uniforms) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSkin = uniforms.uSkin;
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform vec3 uSkin;\nvoid main() {')
      .replace('#include <map_fragment>', `#include <map_fragment>
      #ifdef USE_EMISSIVEMAP
        vec2 mk = texture2D(emissiveMap, vEmissiveMapUv).rg;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uSkin, smoothstep(0.35, 0.9, mk.r));
      #endif`);
  };
  mat.customProgramCacheKey = () => 'moske-tint';
  mat.needsUpdate = true;
}

// A cloned skinned mesh must point at the clone's bones, not the original's.
export function rebindSkins(src, dst) {
  const bones = new Map();
  dst.traverse((o) => { if (o.isBone) bones.set(o.name, o); });
  const from = []; src.traverse((o) => { if (o.isSkinnedMesh) from.push(o); });
  const to = []; dst.traverse((o) => { if (o.isSkinnedMesh) to.push(o); });
  to.forEach((m, i) => {
    const sk = from[i].skeleton;
    m.bind(new sk.constructor(sk.bones.map((b) => bones.get(b.name) || b), sk.boneInverses), m.bindMatrix);
  });
}

/**
 * Load a character and put a copy of it in the scene's hands.
 *   model   the mesh's file, clips  that body's clips file (js/core/wardrobe.js: modelFor, clipsFor)
 *   uniforms  { uSkin, uEye } to tint it with, or null to leave it as painted
 *   gear      the accessories on it: [{ id, slot, url }] (js/core/wardrobe.js gearFor), hung on its
 *             head and feet by gear3d.js; `hair` the hair colour as linear RGB
 * @returns {Promise<{ root, mixer, has(name), length(name), play(name, opts), update(dt), dispose() }>}
 *   play(name, { fade = 0.2, speed = 1, once }): cross-fade to that clip (an unknown name keeps the current one); `once`
 *   plays it through and holds its last frame
 *   moves     a second clips file (the club race's: models/chars/race-<body>-clips.glb)
 */
export async function spawnChar(L, { model, clips, moves = null, uniforms = null, gear = [], hair = null }) {
  const urls = [model, clips, moves, ...gear.map((g) => g.url)].filter(Boolean);
  use(urls, 1);
  try { return await spawn(L, { model, clips, moves, uniforms, gear, hair }, urls); } catch (e) { use(urls, -1); throw e; }
}

async function spawn(L, { model, clips, moves, uniforms, gear, hair }, urls) {
  const { THREE } = L;
  const [gltf, anim, more] = await Promise.all([loadGltf(L, model), clips ? loadGltf(L, clips) : null, moves ? loadGltf(L, moves) : null]);
  const root = gltf.scene.clone(true);
  rebindSkins(gltf.scene, root);
  const mats = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;   // a skinned mesh's bounds don't follow its pose
    o.material = o.material.clone(); mats.push(o.material);
    // a skin (one Tripo mesh, models/chars/skins) has thin parts and open seams: drawn from both sides, so you see
    // its own cloth through them, never the bones and the room behind
    o.material.side = /\/skins\//.test(model) ? THREE.DoubleSide : THREE.FrontSide;
    o.material.roughness = 0.8; o.material.metalness = 0;
    o.material.emissive?.setRGB(0, 0, 0);   // the emissive map is the recolour mask, never a glow
    if (uniforms && o.material.emissiveMap) tintable(o.material, uniforms);
  });
  // measured in the bind pose, so before any clip plays
  mats.push(...await dress(THREE, root, gear, { load: (url) => loadGltf(L, url), hair }));
  const mixer = new THREE.AnimationMixer(root);
  const byName = new Map([...(anim?.animations || []), ...(more?.animations || [])].map((c) => [c.name, c]));
  // A skin is wider than the body its clips were made on (a jacket, board shorts, a costume): with the clips' arms
  // the hands sink into the hips. So its upper arms are turned out a little, after each frame of the clip, about
  // the body's forward axis as their shoulder sees it.
  const spread = [];
  if (/\/skins\//.test(model)) {
    root.updateMatrixWorld(true);
    const rootQ = root.getWorldQuaternion(new THREE.Quaternion());
    const pq = new THREE.Quaternion();
    root.traverse((b) => {
      const side = !b.isBone ? 0 : /LeftArm$/.test(b.name) ? 1 : /RightArm$/.test(b.name) ? -1 : 0;
      if (!side || !b.parent) return;
      const axis = new THREE.Vector3(0, 0, 1).applyQuaternion(rootQ).applyQuaternion(b.parent.getWorldQuaternion(pq).invert());
      spread.push({ b, q: new THREE.Quaternion().setFromAxisAngle(axis.normalize(), side * SKIN_ARM_SPREAD), was: null, base: b.quaternion.clone() });
    });
  }
  // Sitting plays its own clip (tools/retarget-tripo.mjs: sit-<body>-clips.glb, loaded the first time someone sits).
  // Until it's in, or for a body without one: the idle plays on above the hips while the thighs turn up to level, the shins hang
  // down and the hands come to the lap, each bone turned about the body's side-to-side axis (bind pose, as above).
  let sit = 0; let sitTo = 0; let joints = null;
  const ONE = new THREE.Quaternion(); const tq = new THREE.Quaternion();
  const SIT = [[/(Left|Right)UpLeg$/, -1.45], [/(Left|Right)Leg$/, 1.4], [/(Left|Right)Arm$/, -0.35], [/(Left|Right)ForeArm$/, -0.75]];
  const findJoints = () => {
    const out = []; const pq = new THREE.Quaternion();
    for (const [re, a] of SIT) for (const j of rest) if (re.test(j.b.name)) {
      const axis = new THREE.Vector3(1, 0, 0).applyQuaternion(j.parent.clone().invert()).normalize();
      out.push({ b: j.b, q: pq.clone().setFromAxisAngle(axis, a), was: null, base: j.b.quaternion.clone() });
    }
    return out;
  };
  const rest = [];
  root.updateMatrixWorld(true);
  { const inv = root.getWorldQuaternion(new THREE.Quaternion()).invert();
    root.traverse((b) => { if (b.isBone && b.parent) rest.push({ b, parent: inv.clone().multiply(b.parent.getWorldQuaternion(new THREE.Quaternion())) }); }); }
  // turn a bone by q on top of the pose its clip gave it (the mixer only writes a bone when its value changes)
  const bend = (s, q) => {
    if (!s.was || !s.b.quaternion.equals(s.was)) s.base.copy(s.b.quaternion);
    s.b.quaternion.copy(s.base).premultiply(q); (s.was ||= s.b.quaternion.clone()).copy(s.b.quaternion);
  };
  let now = null; let done = false;
  const sitUrl = /\/(male|female)-clips\.glb$/.test(clips || '') ? clips.replace(/(male|female)-clips\.glb$/, 'sit-$1-clips.glb') : null;
  let seat = null; let before = null; let sitLoad = null;
  const swap = (next, fade) => { if (now === next) return; next.reset().play(); if (now && fade) now.crossFadeTo(next, fade, false); else now?.stop(); now = next; };
  // onto the seat's clip (its file loads the first time), or back to what played before it
  const seatClip = (fade) => {
    const clip = seat && byName.get(seat);
    if (clip) { before ||= now; swap(mixer.clipAction(clip), fade); sitTo = 0; if (!fade) sit = 0; } else if (!seat && before) { const b = before; before = null; swap(b, fade); }
  };
  return {
    root, mixer, urls,
    has: (name) => byName.has(name),
    /** A clip's length in seconds (0 when the body hasn't got it). */
    length: (name) => byName.get(name)?.duration || 0,
    play(name, { fade = 0.2, speed = 1, once = false } = {}) {
      const clip = byName.get(name);
      if (!clip) return false;
      const next = mixer.clipAction(clip);
      next.timeScale = speed;
      next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); next.clampWhenFinished = once;
      if (before) { before = next; return true; }   // seated: it plays once they're up
      if (now === next) return true;
      next.reset().play();
      if (now) now.crossFadeTo(next, fade, false);
      now = next;
      return true;
    },
    update: (dt) => {
      mixer.update(dt);
      if (sit !== sitTo) sit = sitTo > sit ? Math.min(1, sit + dt * 4) : Math.max(0, sit - dt * 6);
      if (sit || joints) {
        joints ||= findJoints();
        for (const j of joints) bend(j, tq.copy(ONE).slerp(j.q, sit * (2 - sit)));
        if (!sit && !sitTo) joints = null;
      }
      if (!sit) for (const s of spread) bend(s, s.q);   // (a seated skin's arms are already off its sides)
    },
    /** Sit down or stand up; `now` at once; `stool`: a seat with no back to lean on. The figure's holder moves it onto the seat. */
    sit(on, atOnce = false, stool = false) {
      seat = on ? (stool ? 'sit-stool' : 'sit-sofa') : null;
      if (!on || !byName.has(seat)) { sitTo = on ? 1 : 0; if (atOnce) sit = sitTo; }
      seatClip(atOnce ? 0 : 0.35);
      if (on && sitUrl && !sitLoad) {
        urls.push(sitUrl); use([sitUrl], 1);
        sitLoad = loadGltf(L, sitUrl).then((g) => { if (done) return; for (const c of g.animations) byName.set(c.name, c); seatClip(atOnce ? 0 : 0.35); if (atOnce) mixer.update(0.001); }).catch(() => {});
      }
    },
    dispose() {
      if (done) return;
      done = true;
      mixer.stopAllAction(); for (const m of mats) m.dispose();
      use(urls, -1);
    },
  };
}
