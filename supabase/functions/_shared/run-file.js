// run-file.js: an event's run. Reads a watch's file (FIT or GPX, also zipped or gzipped), finds the fastest stretch of
// the event's distance in it, and works out a fair time: climbing earns time back, dropping costs it.
// Plain JS so node tests it (tests/run-file.test.js); the edge function event-submit runs it.
//
//   flat     = distance + 7 x climb - 3.5 x descent        (metres on flat ground that cost the same)
//   adjusted = time x distance / flat
//
// Time is elapsed time: pauses count. Heights come from one terrain map for everyone (Terrarium tiles); when the
// watch counted less climb than the map, its smaller number is used, so neither a noisy map nor an edited file pays.

export const UP = 7;
export const DOWN = 3.5;
/** The most a course may drop from start to finish, per metre: a marathon 100 m, a half 50 m, 10 km 24 m, 5 km 12 m. */
export const maxDrop = (distance) => Math.round((distance * 100) / 42195);
/** Quicker than the world record is not a run. Metres per second, with a little room. */
const RECORDS = [[1000, 7.65], [5000, 6.62], [10000, 6.36], [21097, 6.22], [42195, 5.86]];
export const recordSpeed = (m) => {
  if (m <= 1000) return 7.65;
  for (let i = 1; i < RECORDS.length; i++) {
    const [a, va] = RECORDS[i - 1], [b, vb] = RECORDS[i];
    if (m <= b) return va + ((vb - va) * (m - a)) / (b - a);
  }
  return 5.86;
};

const MAX_BYTES = 40e6; // unpacked
/** A run that can't count, with the reason the app shows (ev.err.<code>). */
export class RunError extends Error { constructor(code, info) { super(code); this.code = code; this.info = info; } }
const no = (code, info) => { throw new RunError(code, info); };

// ---- unpacking ----------------------------------------------------------------------------------

async function inflate(bytes, kind) {
  try {
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(kind)).getReader();
    const parts = []; let n = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      n += value.length;
      if (n > MAX_BYTES) { reader.cancel().catch(() => {}); no('big'); }
      parts.push(value);
    }
    const out = new Uint8Array(n); let at = 0;
    for (const p of parts) { out.set(p, at); at += p.length; }
    return out;
  } catch (e) { if (e instanceof RunError) throw e; return no('file'); }
}

/** The first .fit or .gpx in a zip (Garmin Connect's "Export original" is one). */
async function unzip(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let end = b.length - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) no('file');
  let at = v.getUint32(end + 16, true);
  for (let i = v.getUint16(end + 10, true); i > 0; i--) {
    if (at + 46 > b.length || v.getUint32(at, true) !== 0x02014b50) break;
    const method = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), nl = v.getUint16(at + 28, true);
    const name = new TextDecoder().decode(b.subarray(at + 46, at + 46 + nl));
    const local = v.getUint32(at + 42, true);
    at += 46 + nl + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    if (!/\.(fit|gpx)$/i.test(name) || /(^|\/)(\.|__MACOSX)/.test(name)) continue;
    if (local + 30 > b.length) no('file');
    const from = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    const body = b.subarray(from, from + size);
    return method === 8 ? inflate(body, 'deflate-raw') : method === 0 ? body : no('file');
  }
  return no('file');
}

// ---- FIT ----------------------------------------------------------------------------------------

const FIT_EPOCH = 631065600;
const SEMI = 180 / 2 ** 31;
const READ = {
  0: [1, 'getUint8', 0xff], 1: [1, 'getInt8', 0x7f], 2: [1, 'getUint8', 0xff], 0x83: [2, 'getInt16', 0x7fff], 0x84: [2, 'getUint16', 0xffff],
  0x85: [4, 'getInt32', 0x7fffffff], 0x86: [4, 'getUint32', 0xffffffff], 0x8b: [2, 'getUint16', 0], 0x8c: [4, 'getUint32', 0], 0x0a: [1, 'getUint8', 0], 0x0d: [1, 'getUint8', 0xff],
};

export function parseFit(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let at = b[0];
  const end = Math.min(b.length, at + v.getUint32(4, true));
  const defs = [];
  const points = [];
  let last = 0, sport = null, sub = null;
  while (at < end) {
    const h = b[at++];
    if (!(h & 0x80) && (h & 0x40)) { // a definition
      if (at + 5 > end) break;
      const le = b[at + 1] === 0, n = b[at + 4], d = { le, num: v.getUint16(at + 2, le), f: [], size: 0 };
      at += 5;
      for (let i = 0; i < n; i++, at += 3) { d.f.push([b[at], b[at + 1], b[at + 2], d.size]); d.size += b[at + 1]; }
      if (h & 0x20) for (let k = b[at++]; k > 0; k--, at += 3) d.size += b[at + 1];
      defs[h & 15] = d;
      continue;
    }
    const d = defs[h & 0x80 ? (h >> 5) & 3 : h & 15];
    if (!d) no('file');
    if (at + d.size > end) break; // cut short: what was read still counts
    const get = (num) => {
      const f = d.f.find((x) => x[0] === num); const r = f && READ[f[2]];
      if (!r || f[1] < r[0]) return null;
      const x = v[r[1]](at + f[3], d.le);
      return x === r[2] ? null : x;
    };
    let t = get(253);
    if (h & 0x80) { const o = h & 31; t = last + ((o - (last & 31) + 32) & 31); }
    if (t) last = t;
    if (d.num === 20 && t) {
      const la = get(0), lo = get(1), alt = get(78) ?? get(2);
      if (la != null && lo != null) points.push({ t: t + FIT_EPOCH, lat: la * SEMI, lon: lo * SEMI, ele: alt == null ? null : alt / 5 - 500, cad: get(4) });
    } else if (d.num === 18 && sport == null) { sport = get(5); sub = get(6); }
    else if (d.num === 12 && sport == null) { sport = get(0); sub = get(1); }
    at += d.size;
  }
  const on = { 1: 'run', 11: 'run', 17: 'run', 0: null }; // walking and hiking finish too
  const kind = sport == null ? null : sport in on ? on[sport] : 'other';
  return { points, sport: sub === 1 || sub === 45 || sub === 58 ? 'indoor' : kind };
}

// ---- GPX ----------------------------------------------------------------------------------------

export function parseGpx(text) {
  const points = [];
  const re = /<trkpt\b([^>]*)>([\s\S]*?)<\/trkpt>/g;
  for (let m; (m = re.exec(text));) {
    const lat = Number(/\blat=["']([^"']+)/.exec(m[1])?.[1] ?? NaN), lon = Number(/\blon=["']([^"']+)/.exec(m[1])?.[1] ?? NaN);
    const t = Date.parse(/<time>\s*([^<]+?)\s*<\/time>/.exec(m[2])?.[1] ?? '') / 1000;
    const ele = Number(/<ele>\s*([^<]+)/.exec(m[2])?.[1] ?? NaN), cad = Number(/<(?:\w+:)?cad>\s*([^<]+)/.exec(m[2])?.[1] ?? NaN);
    if (Number.isFinite(t) && Number.isFinite(lat) && Number.isFinite(lon)) points.push({ t, lat, lon, ele: Number.isFinite(ele) ? ele : null, cad: Number.isFinite(cad) ? cad : null });
  }
  const type = (/<trk>[\s\S]*?<type>\s*([^<]+?)\s*<\/type>/.exec(text.slice(0, 5000))?.[1] || '').toLowerCase();
  const sport = !type ? null : /virtual|treadmill|indoor/.test(type) ? 'indoor' : /run|walk|hik|^9$|^10$|^4$/.test(type) ? 'run' : /rid|cycl|bik|swim|ski|row|skat|^1$/.test(type) ? 'other' : null;
  return { points, sport };
}

/** A watch's file as { points: [{ t, lat, lon, ele, cad }], sport: 'run' | 'other' | 'indoor' | null }. */
export async function readRun(bytes) {
  let b = bytes;
  for (let i = 0; i < 2; i++) {
    if (b[0] === 0x1f && b[1] === 0x8b) b = await inflate(b, 'gzip');
    else if (b[0] === 0x50 && b[1] === 0x4b) b = await unzip(b);
  }
  let run;
  try {
    if (b.length > 14 && String.fromCharCode(...b.subarray(8, 12)) === '.FIT') run = parseFit(b);
    else {
      const text = new TextDecoder().decode(b);
      if (!text.slice(0, 3000).includes('<gpx')) no('file');
      run = parseGpx(text);
    }
  } catch (e) { if (e instanceof RunError) throw e; return no('file'); }
  if (run.sport === 'other') no('sport');
  if (run.sport === 'indoor') no('gps');
  run.points = run.points.filter((p) => Math.abs(p.lat) <= 85 && Math.abs(p.lon) <= 180 && (p.lat || p.lon)).sort((x, y) => x.t - y.t);
  if (run.points.length < 20) no('gps');
  return run;
}

// ---- the track ----------------------------------------------------------------------------------

const RAD = Math.PI / 180;
export function metres(a, b) {
  const s = Math.sin(((b.lat - a.lat) * RAD) / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(((b.lon - a.lon) * RAD) / 2) ** 2;
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(s)));
}

/** Points at least 8 m apart (GPS shake standing still adds no distance), with `d` metres run. A jump earns no metres. */
export function thin(points) {
  const out = [{ ...points[0], d: 0 }];
  let skipped = 0;
  for (const p of points) {
    const a = out[out.length - 1], m = metres(a, p), s = p.t - a.t;
    if (m < 8 || s <= 0) continue;
    if (m / s > 12) { if (++skipped < 5) continue; out.push({ ...p, d: a.d }); } // five in a row: the GPS really is there now
    else out.push({ ...p, d: a.d + m });
    skipped = 0;
  }
  return out;
}

/** Heights every `step` metres along the track, as places to ask the map about. */
export function places(track, step = 60) {
  const total = track[track.length - 1].d, n = Math.max(2, Math.floor(total / step) + 1), out = [];
  for (let i = 0, k = 0; i < n; i++) {
    const d = Math.min(total, i * step);
    while (k < track.length - 2 && track[k + 1].d < d) k++;
    const a = track[k], b = track[k + 1], f = (d - a.d) / (b.d - a.d || 1);
    out.push({ d, lat: a.lat + (b.lat - a.lat) * f, lon: a.lon + (b.lon - a.lon) * f, ele: a.ele == null || b.ele == null ? null : a.ele + (b.ele - a.ele) * f });
  }
  return out;
}

/** Heights smoothed, with the climb so far; rises under 5 m are noise. */
export function climbs(heights) {
  const h = heights.map((_, i) => { let s = 0, w = 0; for (let k = -2; k <= 2; k++) { const x = heights[i + k]; if (x != null) { const g = 3 - Math.abs(k); s += x * g; w += g; } } return s / w; });
  // the turning points: a rise or fall counts once it's 5 m from the last turn
  const turns = []; let hi = 0, lo = 0, dir = 0;
  for (let i = 1; i < h.length; i++) {
    if (h[i] > h[hi]) hi = i;
    if (h[i] < h[lo]) lo = i;
    if (dir >= 0 && h[hi] - h[i] >= 5) { turns.push(hi); dir = -1; lo = i; }
    else if (dir <= 0 && h[i] - h[lo] >= 5) { turns.push(lo); dir = 1; hi = i; }
  }
  if (dir) turns.push(dir > 0 ? hi : lo);
  const up = new Array(h.length).fill(0);
  let sum = 0, k = 0, top = 0;
  for (let i = 1; i < h.length; i++) {
    while (k < turns.length && turns[k] < i) top = h[turns[k++]]; // now between turns k-1 and k
    if (k && k < turns.length && h[turns[k]] > h[turns[k - 1]] && h[i] > top) { sum += h[i] - top; top = h[i]; }
    up[i] = sum;
  }
  return { h, up };
}

export const fairTime = (secs, distance, climb, descent) => (secs * distance) / Math.max(distance * 0.5, distance + UP * climb - DOWN * descent);

/**
 * The run's result over `distance`: the fastest fair time among the stretches that don't drop too much.
 * `map`: the terrain map's height for each of `spots` (places(track)).
 */
export function result(track, distance, spots, map) {
  const total = track[track.length - 1].d;
  if (total < distance * 0.985) no('short', { m: Math.round(total) });
  const len = Math.min(distance, total);
  const M = climbs(map);
  const F = spots.filter((s) => s.ele != null).length > spots.length * 0.9 ? climbs(spots.map((s) => s.ele)) : null;
  const step = spots[1].d - spots[0].d;
  const at = (arr, d) => { const x = Math.min(arr.length - 1, d / step), i = Math.min(arr.length - 2, Math.floor(x)); return arr[i] + (arr[i + 1] - arr[i]) * (x - i); };
  const drop = maxDrop(distance);
  const car = tooFast(track);
  let best = null, least = Infinity, fast = false;
  for (let i = 0, j = 1; i < track.length; i++) {
    const a = track[i], to = a.d + len;
    if (to > total + 0.01) break;
    while (j < track.length - 1 && track[j].d < to) j++;
    const p = track[j - 1], q = track[j];
    const secs = ((p.t + ((q.t - p.t) * (to - p.d)) / (q.d - p.d || 1)) - a.t) * (distance / len);
    if (car[i] <= j || distance / secs > recordSpeed(distance)) { fast = true; continue; }
    let net = at(M.h, to) - at(M.h, a.d); // up is plus
    // the watch is finer than the map: while the two agree within 10 m, the watch's number is used
    if (F) { const own = at(F.h, to) - at(F.h, a.d); if (Math.abs(own - net) <= 10) net = own; }
    least = Math.min(least, -net);
    if (-net > drop) continue;
    let climb = at(M.up, to) - at(M.up, a.d);
    if (F) climb = Math.min(climb, at(F.up, to) - at(F.up, a.d));
    climb = Math.max(climb, net, 0);
    const fair = fairTime(secs, distance, climb, climb - net);
    if (!best || fair < best.fair) best = { fair, secs, climb, net, from: a.t, i, j };
  }
  if (!best && least === Infinity && fast) no('fast');
  if (!best) no('downhill', { drop: Math.round(least), max: drop });
  const part = track.slice(best.i, best.j + 1);
  const k = fastest(part, Math.min(1000, len));
  // a person looks at these before they get a place
  const why = [];
  if (distance / best.secs > recordSpeed(distance) * 0.88 || k > 6.6) why.push('quick');
  if (part.some((p, i) => i && p.t - part[i - 1].t > 30 && p.d - part[i - 1].d > 300)) why.push('gap');
  const cad = part.map((p) => p.cad).filter((c) => c > 0).sort((x, y) => x - y);
  if (cad.length > part.length / 2 && cad[cad.length >> 1] < 50 && distance / best.secs > 2.5) why.push('cadence');
  if (steady(part)) why.push('steady');
  return { secs: Math.round(best.secs), fair: Math.round(best.fair), climb: Math.round(best.climb), net: Math.round(best.net), from: best.from, review: why };
}

/** For each point, where the next stretch no person can run ends (a car, a bike): a result can't hold a whole one. */
function tooFast(track) {
  const end = new Array(track.length).fill(Infinity);
  for (const [m, v] of [[200, 9.3], [1000, 7.65]]) {
    for (let i = 0, j = 0; i < track.length; i++) {
      while (j < track.length && track[j].d - track[i].d < m) j++;
      if (j === track.length) break;
      if ((track[j].d - track[i].d) / (track[j].t - track[i].t) > v) end[i] = Math.min(end[i], j);
    }
  }
  for (let i = track.length - 2; i >= 0; i--) end[i] = Math.min(end[i], end[i + 1]);
  return end;
}

/** Best speed over `m` metres. */
function fastest(part, m) {
  let v = 0;
  for (let i = 0, j = 0; j < part.length; j++) while (part[j].d - part[i].d >= m) { v = Math.max(v, (part[j].d - part[i].d) / (part[j].t - part[i].t)); i++; }
  return v;
}

/** Nobody runs every 200 m at the same speed: a file drawn on a map does. */
function steady(part) {
  const v = [];
  for (let i = 0, j = 1; j < part.length; j++) if (part[j].d - part[i].d >= 200) { v.push((part[j].d - part[i].d) / (part[j].t - part[i].t)); i = j; }
  const avg = v.reduce((s, x) => s + x, 0) / v.length;
  return v.length > 5 && Math.sqrt(v.reduce((s, x) => s + (x - avg) ** 2, 0) / v.length) / avg < 0.008;
}

/** Up to 8 moments of the run (time and place), to tell when one run is handed in by two people. Hash before keeping. */
export function moments(points) {
  const all = [];
  for (let i = 1; i < points.length; i++) if (Math.floor(points[i].t / 120) !== Math.floor(points[i - 1].t / 120)) all.push(points[i]);
  const n = Math.min(8, all.length);
  return [...new Set(Array.from({ length: n }, (_, i) => all[Math.floor((i * all.length) / n)]).map((p) => `${Math.round(p.t)}|${p.lat.toFixed(5)}|${p.lon.toFixed(5)}`))];
}

// ---- the terrain map ----------------------------------------------------------------------------

const ZOOM = 13;
const TILE = (x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${ZOOM}/${x}/${y}.png`;

/** An RGB or RGBA, 8-bit, not interlaced PNG as { w, n, px }. */
export async function decodePng(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), idat = [];
  const w = v.getUint32(16), hgt = v.getUint32(20), n = { 2: 3, 6: 4 }[b[25]];
  if (b[24] !== 8 || !n || b[28]) throw new Error('png');
  for (let at = 8; at < b.length;) { const size = v.getUint32(at), kind = String.fromCharCode(...b.subarray(at + 4, at + 8)); if (kind === 'IDAT') idat.push(b.subarray(at + 8, at + 8 + size)); at += size + 12; }
  const raw = new Uint8Array(await new Response(new Blob(idat).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  const row = w * n, px = new Uint8Array(row * hgt);
  for (let y = 0, r = 0; y < hgt; y++) {
    const f = raw[r++];
    for (let x = 0; x < row; x++, r++) {
      const o = y * row + x, l = x >= n ? px[o - n] : 0, u = y ? px[o - row] : 0, c = x >= n && y ? px[o - row - n] : 0;
      let add = 0;
      if (f === 1) add = l; else if (f === 2) add = u; else if (f === 3) add = (l + u) >> 1;
      else if (f === 4) { const e = l + u - c, A = Math.abs(e - l), B = Math.abs(e - u), C = Math.abs(e - c); add = A <= B && A <= C ? l : B <= C ? u : c; }
      px[o] = raw[r] + add;
    }
  }
  return { w, n, px };
}

/** The map's height in metres for each spot. Only map tile numbers leave our server. */
export async function mapHeights(spots, load = (x, y) => fetch(TILE(x, y)).then((r) => { if (!r.ok) throw new Error(`tile ${r.status}`); return r.arrayBuffer(); })) {
  const at = spots.map((s) => {
    const k = 2 ** ZOOM, r = s.lat * RAD;
    return [((s.lon + 180) / 360) * k, ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * k];
  });
  const keys = [...new Set(at.map(([x, y]) => `${Math.floor(x)}/${Math.floor(y)}`))];
  if (keys.length > 80) no('big');
  const tiles = new Map();
  for (let i = 0; i < keys.length; i += 8) {
    await Promise.all(keys.slice(i, i + 8).map(async (key) => { const [x, y] = key.split('/').map(Number); tiles.set(key, await decodePng(new Uint8Array(await load(x, y)))); }));
  }
  return at.map(([x, y]) => {
    const { w, n, px } = tiles.get(`${Math.floor(x)}/${Math.floor(y)}`);
    const fx = Math.max(0, (x % 1) * w - 0.5), fy = Math.max(0, (y % 1) * w - 0.5);
    const g = (cx, cy) => { const o = (Math.min(w - 1, cy) * w + Math.min(w - 1, cx)) * n; return px[o] * 256 + px[o + 1] + px[o + 2] / 256 - 32768; };
    const x0 = Math.floor(fx), y0 = Math.floor(fy), u = fx - x0, q = fy - y0;
    return Math.max(-450, (g(x0, y0) * (1 - u) + g(x0 + 1, y0) * u) * (1 - q) + (g(x0, y0 + 1) * (1 - u) + g(x0 + 1, y0 + 1) * u) * q);
  });
}
