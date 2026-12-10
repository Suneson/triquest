// walker.js — your athlete on the floor of a room, walking tile to tile (docs/WALKING.md).
//
// The same 3D character as on the treadmill (runner3d.js), in a canvas of its own that stands on
// one tile of the floor and moves with it. It idles, now and then wanders a few tiles, and walks
// to a machine when you start training on it. Paths are js/core/walk.js.

import { asleep, onWake } from './motion-budget.js';
import { mountRunner } from './runner3d.js';
import { findPath, wanderTile, facing, freeByDistance } from '../core/walk.js';

/** Tiles a second: about the walk clip's own pace at this size. */
const SPEED = 2.5;   // (a smaller body walks slower, so its feet don't slide: body.size)
/** How long it stands before wandering again (seconds). */
const REST = [4, 10];
/** The canvas round the tile: 3 tiles each way, so the whole (twice-size) character fits above it. */
const FOOT = { w: 3, h: 3 };
/** The treadmill's athlete is this size too (placement.js RUNNER). */
const SPOT = { u: 1.5, v: 1.5, y: 0, scale: 2.52 };

/**
 * Stand the athlete on a tile in `layer` (the room's items layer).
 *   at      the tile it starts on, [u, v]
 *   toPx    (u, v) in tiles → [x, y] in the layer's px
 *   tile    one tile along u on screen, { ux, uy } px
 *   grid    () → the room's walkable grid now (js/core/walk.js floorGrid)
 *   char    the character (runner3d.js mountRunner)
 *   still   reduced motion: it stands, never wanders, and goes to places at once
 *   onMove  (tile) → called each time it reaches a tile
 *   around  () → the tiles it wanders between (a builder round the building it's on); else anywhere near
 *   workAt  () → the middle of what it's working on, [u, v] in tiles: at each stop it turns to it and plays
 *           its `work` clip (kneeling at it) for a while, then walks on to another side
 *   body    the athlete drawn somewhere else (base-gl.js): { at(u, v), setYaw, play, dispose }; then
 *           there's no canvas of its own
 * @returns {{ goTo(tile, done), jump(tile), wander(on), follow(), tile(), model, dispose() }}
 */
export function mountWalker(layer, { at, toPx, tile, grid, char, still = false, onMove = () => {}, body = null, around = null, workAt = null }) {
  const host = document.createElement('div');
  host.className = 'dg-walker';
  if (!body) layer.append(host);
  const r3d = body || mountRunner(host, { tile, anchor: { x: 0, y: 0 }, foot: FOOT, spot: SPOT, char, clip: 'idle', still });
  let pos = [at[0], at[1]];        // where it is now, in tiles (fractions while walking)
  let path = []; let done = null;
  let yaw = 0.6; let want = yaw;   // a three-quarter turn to the camera to begin with
  let roam = !still; let restUntil = performance.now() + 1500;
  let raf = 0; let timer = 0; let last = performance.now(); let gone = false;
  // between walks there's nothing to do each frame: it waits on a timer (or, asleep, for a touch)
  const kick = () => { if (gone || still || raf) return; clearTimeout(timer); timer = 0; last = performance.now(); raf = requestAnimationFrame(frame); };
  const unWake = onWake(kick);
  const speed = SPEED * (body?.size ?? 1);

  let seat = null;   // sitting: on this seat, its tile (pos) is where it gets up to
  const place = () => {
    if (seat) return;
    if (body) { body.at(pos[0] + 0.5, pos[1] + 0.5); return; }
    const [x, y] = toPx(pos[0] + 0.5, pos[1] + 0.5);
    // moved by transform: no layout work for the page while it walks
    host.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    const z = String(Math.round(y) + 1);
    if (host.style.zIndex !== z) host.style.zIndex = z;
  };
  const here = () => [Math.round(pos[0]), Math.round(pos[1])];
  // one of its `around` tiles, not the one it's on
  const aroundTile = (g) => {
    const [u, v] = here();
    const ts = around().filter(([a, b]) => g.free(a, b) && (a !== u || b !== v));
    return ts.length ? ts[Math.floor(Math.random() * ts.length)] : null;
  };
  // at a stop: at work, it faces the building and kneels at it, longer than a rest
  const arrive = (now) => {
    const job = workAt?.();
    if (job) {
      want = facing(job[0] - pos[0] - 0.5, job[1] - pos[1] - 0.5);
      if (still) { yaw = want; r3d.setYaw(yaw); }
      r3d.play('work', { fade: 0.3 });
      restUntil = now + (6 + Math.random() * 6) * 1000;
    } else { r3d.play('idle', { fade: 0.25 }); rest(); }
  };
  const rest = () => { restUntil = performance.now() + (REST[0] + Math.random() * (REST[1] - REST[0])) * 1000; };

  const frame = (now) => {
    raf = 0;
    if (gone) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!body && !host.isConnected) return;
    if (path.length) {
      const [tu, tv] = path[0];
      const du = tu - pos[0]; const dv = tv - pos[1];
      const d = Math.hypot(du, dv);
      const step = speed * dt;
      if (d > 1e-6) want = facing(du, dv);
      if (d <= step) {
        pos = [tu, tv]; path.shift(); onMove(here());
        if (!path.length) { arrive(now); const cb = done; done = null; cb?.(); }
      } else pos = [pos[0] + (du / d) * step, pos[1] + (dv / d) * step];
      place();
    } else if (roam && now > restUntil && !asleep()) {
      // an item set down on its tile: step off to the nearest free one
      const g = grid();
      const t = around ? aroundTile(g) : g.free(...here()) ? wanderTile(g, here()) : null;
      // standing where a wall or an item now is: a step out to the nearest free tile
      const out = !t && !around && !g.free(...here()) ? freeByDistance(g, ...here())[0] : null;
      if (t) go(t); else if (out) jump(out); else rest();
    }
    // turn smoothly towards where it's going
    if (seat) { cancelAnimationFrame(raf); raf = 0; return; }
    let a = want - yaw; a = Math.atan2(Math.sin(a), Math.cos(a));
    if (Math.abs(a) > 1e-3) { yaw += a * Math.min(1, dt * 10); r3d.setYaw(yaw); return; }
    // standing, turned: no frames till its rest is over (none at all while the base is asleep)
    if (!path.length) {
      cancelAnimationFrame(raf); raf = 0;
      if (roam && !asleep()) timer = setTimeout(kick, Math.max(50, restUntil - now));
    }
  };

  /** Walk to a tile; `cb` when it's there (at once if it can't get there or motion is off). */
  function go(t, cb = null, way = null) {
    stand();
    const g = grid();
    const p = still ? null : way || findPath(g, here(), t);
    if (!p) { jump(t); cb?.(); return; }
    path = p.slice(1); done = cb;
    if (path.length) { r3d.play('walk', { fade: 0.2 }); kick(); } else { done = null; cb?.(); }
  }
  /** What it works on has moved: off to the nearest free tile round it at once, and back to work there. */
  function follow() {
    if (!around) return;
    const g = grid(); const [u, v] = here();
    const ts = around().filter(([a, b]) => g.free(a, b)).sort((p, q) => Math.hypot(p[0] - u, p[1] - v) - Math.hypot(q[0] - u, q[1] - v));
    if (!ts.length) return;
    // standing where the building now is: straight out to the side of it
    if (still || !g.free(u, v)) { jump(ts[0]); arrive(performance.now()); return; }
    go(ts[0]);
  }
  function stand() { if (!seat) return; seat = null; r3d.sit?.(null); yaw = want; place(); r3d.setYaw(yaw); kick(); }
  /** Sit on a seat (seats.js seatAt) from the tile it stands on; null: get up. */
  function sit(s) {
    if (!s || !r3d.sit) { stand(); return; }
    path = []; done = null; want = yaw = s.yaw; r3d.play('idle', { fade: 0.2 }); seat = s; r3d.sit(s);
  }
  /** Stand on a tile at once. */
  function jump(t) {
    stand();
    path = []; done = null; pos = [t[0], t[1]]; place(); onMove(here()); r3d.play('idle', { fade: 0 }); rest(); kick();
  }

  place();
  r3d.setYaw(yaw);
  if (!still) raf = requestAnimationFrame(frame);
  return {
    goTo: go,
    jump,
    /** Let it wander between rests, or keep it still (it's waiting at a machine). */
    /** `keep`: don't start its rest again (the base redraws often). */
    wander: (on, keep = false) => { if (keep && roam === (on && !still)) return; roam = on && !still; rest(); clearTimeout(timer); timer = 0; kick(); },
    follow,
    sit,
    seated: () => !!seat,
    /** Stay put this long before wandering off again (seconds): you sent it there. */
    hold: (s) => { restUntil = performance.now() + s * 1000; },
    /** A clip played once where it stands (the race's 'win' after a level), then back to idle. */
    cheer: (name, s = 3) => {
      if (path.length || seat) return;
      r3d.play(name, { fade: 0.25 }); restUntil = performance.now() + s * 1000;
      setTimeout(() => { if (!gone && !path.length && !seat) r3d.play('idle', { fade: 0.3 }); }, s * 1000);
    },
    tile: here,
    walking: () => path.length > 0,
    model: char.key || char.model,
    dispose() { gone = true; cancelAnimationFrame(raf); clearTimeout(timer); unWake(); r3d.dispose(); host.remove(); },
  };
}
