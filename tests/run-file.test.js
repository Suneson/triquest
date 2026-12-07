// An event's run: watch files read, the best stretch found, fair times (supabase/functions/_shared/run-file.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync, deflateRawSync, deflateSync } from 'node:zlib';
import { readRun, thin, places, climbs, result, fairTime, maxDrop, moments, decodePng, mapHeights } from '../supabase/functions/_shared/run-file.js';

const T0 = Date.UTC(2026, 11, 5, 9) / 1000;
/** A run due north: `speed(m)` m/s, height `hill(m)`, a point every 3 s. */
function made({ m = 5200, speed = () => 4, hill = () => 20, cad = 85 } = {}) {
  const out = [];
  for (let d = 0, t = 0; d <= m; t += 3) { out.push({ t: T0 + t, lat: 28 + d / 111195, lon: -15.5, ele: hill(d), cad }); d += 3 * speed(d) * (1 + 0.06 * Math.sin(t / 37)); }
  return out;
}
const gpx = (pts, type = 'running') => `<?xml version="1.0"?><gpx><trk><type>${type}</type><trkseg>${pts.map((p) => `<trkpt lat="${p.lat.toFixed(7)}" lon="${p.lon}"><ele>${p.ele}</ele><time>${new Date(p.t * 1000).toISOString()}</time><extensions><x:cad>${p.cad}</x:cad></extensions></trkpt>`).join('')}</trkseg></trk></gpx>`;
const bytes = (s) => new TextEncoder().encode(s);
const run = (o, distance = 5000, map) => { const tr = thin(made(o)), sp = places(tr); return result(tr, distance, sp, sp.map((s) => (map || o?.hill || (() => 20))(s.d))); };
const code = (c) => (e) => e.code === c;

/** A small FIT: file_id left out, session sport, records. */
function fit(pts, sport = 1, sub = 0) {
  const body = [];
  const u32 = (x) => [x & 255, (x >> 8) & 255, (x >> 16) & 255, (x >>> 24) & 255];
  body.push(0x40, 0, 0, 20, 0, 5, 253, 4, 0x86, 0, 4, 0x85, 1, 4, 0x85, 2, 2, 0x84, 4, 1, 2);
  for (const p of pts) { const a = Math.round((p.ele + 500) * 5); body.push(0, ...u32(p.t - 631065600), ...u32(Math.round((p.lat / 180) * 2 ** 31)), ...u32(Math.round((p.lon / 180) * 2 ** 31)), a & 255, a >> 8, p.cad); }
  body.push(0x41, 0, 0, 18, 0, 2, 5, 1, 0, 6, 1, 0, 1, sport, sub);
  return new Uint8Array([14, 16, 0, 0, ...u32(body.length), 46, 70, 73, 84, 0, 0, ...body, 0, 0]);
}
function zip(name, data) {
  const c = deflateRawSync(data), n = bytes(name);
  const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(8, 8); h.writeUInt32LE(c.length, 18); h.writeUInt16LE(n.length, 26);
  const d = Buffer.alloc(46); d.writeUInt32LE(0x02014b50, 0); d.writeUInt16LE(8, 10); d.writeUInt32LE(c.length, 20); d.writeUInt16LE(n.length, 28);
  const e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(1, 10); e.writeUInt32LE(30 + n.length + c.length, 16);
  return new Uint8Array(Buffer.concat([h, n, c, d, n, e]));
}

test('the same run reads the same from GPX, FIT, gzip and zip', async () => {
  const pts = made();
  const files = [bytes(gpx(pts)), fit(pts), new Uint8Array(gzipSync(gpx(pts))), zip('1_ACTIVITY.fit', fit(pts))];
  const seen = [];
  for (const f of files) {
    const r = await readRun(f);
    assert.equal(r.points.length, pts.length);
    assert.equal(r.sport, 'run');
    seen.push(moments(r.points));
  }
  assert.equal(seen[0].length, 8);
  for (const s of seen) assert.ok(s.filter((x) => seen[0].includes(x)).length >= 5, 'the same run is recognised in any format');
  await assert.rejects(readRun(bytes('hello')), code('file'));
  await assert.rejects(readRun(zip('photo.jpg', bytes('x'))), code('file'));
  await assert.rejects(readRun(fit(pts, 2)), code('sport'));
  await assert.rejects(readRun(fit(pts, 1, 1)), code('gps'));
  await assert.rejects(readRun(bytes(gpx(pts, 'cycling'))), code('sport'));
  await assert.rejects(readRun(bytes(gpx(pts.slice(0, 5)))), code('gps'));
});

test('a fair time: climbing earns, dropping costs', () => {
  assert.equal(Math.round(fairTime(12000, 42195, 300, 300)), 11709);
  assert.equal(Math.round(fairTime(12000, 42195, 0, 100)), 12100);
  assert.deepEqual([5000, 10000, 21097, 42195].map(maxDrop), [12, 24, 50, 100]);
});

test('climb: hills count, shake does not', () => {
  const total = (h) => climbs(h).up.at(-1);
  assert.equal(total(Array.from({ length: 90 }, (_, i) => 20 + 2 * Math.sin(i * 2))), 0);
  assert.ok(Math.abs(total(Array.from({ length: 101 }, (_, i) => 50 - Math.abs(i - 50))) - 50) < 2);
  assert.ok(Math.abs(total(Array.from({ length: 201 }, (_, i) => 50 - Math.abs((i % 100) - 50))) - 100) < 4);
  assert.equal(total(Array.from({ length: 50 }, (_, i) => 100 - i)), 0);
});

test('the result: the best stretch, flat or hilly', () => {
  const flat = run({});
  assert.ok(Math.abs(flat.secs - 1250) < 12, flat.secs);
  assert.equal(flat.fair, flat.secs);
  assert.deepEqual(flat.review, []);
  // 5 slow km, then 5 quick: the quick ones count
  assert.ok(Math.abs(run({ m: 10050, speed: (d) => (d < 5020 ? 3 : 4) }).secs - 1250) < 15);
  // up and down 60 m beats flat at the same speed
  const hilly = run({ hill: (d) => 60 * Math.sin((Math.min(d, 5000) / 5000) * Math.PI) });
  assert.ok(hilly.climb > 50 && hilly.fair < flat.fair - 40, JSON.stringify(hilly));
  // the watch's smaller climb wins over the map's
  assert.equal(run({}, 5000, (d) => 20 + 8 * Math.sin(d / 200)).climb < 10, true);
  // 40 m short is close enough, with the time made up
  assert.ok(Math.abs(run({ m: 4975 }).secs - 1250) < 14);
  assert.throws(() => run({ m: 4500 }), code('short'));
});

test('what does not count', () => {
  assert.throws(() => run({ hill: (d) => 200 - d / 50 }), code('downhill'));
  assert.ok(run({ m: 12000, hill: (d) => Math.max(0, 200 - d / 30) }).net >= -12, 'the flat part after the hill still counts');
  assert.throws(() => run({ speed: () => 9 }), code('fast'));
  // the drive home doesn't count, the run before it does
  assert.ok(Math.abs(run({ m: 12000, speed: (d) => (d < 5400 ? 3.5 : 10) }).secs - 1428) < 45);
  assert.ok(run({ speed: () => 6.1 }).review.includes('quick'));
  assert.ok(run({ cad: 30 }).review.includes('cadence'));
  const tr = thin(Array.from({ length: 1400 }, (_, i) => ({ t: T0 + i * 3, lat: 28 + (i * 12) / 111195, lon: 0, ele: 5, cad: 85 }))), sp = places(tr);
  assert.ok(result(tr, 5000, sp, sp.map(() => 5)).review.includes('steady'));
  // a jump earns no metres
  const j = made(); for (const p of j.slice(900)) p.lon += 1;
  assert.ok(Math.abs(thin(j).at(-1).d - thin(made()).at(-1).d) < 120);
});

test('the terrain map: PNG tiles read as heights', async () => {
  // a 256 tile where every pixel is 100.5 m, rows using each PNG filter
  const w = 256, rows = [];
  for (let y = 0; y < w; y++) {
    const f = y % 5, row = [f];
    for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
      const v = [128, 100, 128][c], l = x ? v : 0, u = y ? v : 0, k = x && y ? v : 0;
      const e = l + u - k, A = Math.abs(e - l), B = Math.abs(e - u), C = Math.abs(e - k);
      row.push((v - [0, l, u, (l + u) >> 1, A <= B && A <= C ? l : B <= C ? u : k][f]) & 255);
    }
    rows.push(...row);
  }
  const chunk = (k, d) => { const b = Buffer.alloc(d.length + 12); b.writeUInt32BE(d.length, 0); b.write(k, 4); Buffer.from(d).copy(b, 8); return b; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(w, 4); head[8] = 8; head[9] = 2;
  const png = new Uint8Array(Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.from(rows))), chunk('IEND', Buffer.alloc(0))]));
  assert.equal((await decodePng(png)).px.length, w * w * 3);
  const h = await mapHeights(places(thin(made())), async () => png);
  assert.ok(h.every((x) => x === 100.5));
});
