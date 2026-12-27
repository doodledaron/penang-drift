// Draws the real junctions: ground, kerbs, paint, the roads you don't take, houses along them, the island and what stands on it. Shapes and places: junctions.js.
// A junction is one stiff piece. Its things go into the same few draw calls as the street (batch.js), 1000 m "up"; the shader in path.js sets them down in the right place.
import * as THREE from 'three';
import { Builder, bendy, canvasTex, hash, paintMat, still } from './lib.js';
import { STILL, pose } from './path.js';
import { HALF, SIDE_HALF, near, walk, wallOf } from './junctions.js';
import { flat } from './batch.js';
import { ground, tar } from './areas.js';
import { SignGeo, signMat, text } from './signs.js';
import { vehicleGeo } from './vehicles.js';
import { clockTower } from './street.js';

const R = 86, BLOCK = 5, KERB = 0.32, WALK = 1.9, STRIP = 6.72, PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const WATER = new Set(['weld', 'gurney', 'ferringhi']), LAND = { gurney: '#b7bf8f', ferringhi: '#d9c793', hill: '#7fa65a', bayan: '#9cc474', balik: '#a3c468', airitam: '#b3b596', armenian: '#c4a58c', pantai: '#c2c2ba', weld: '#a9a08e', penang: '#b39c92', chulia: '#9a8c90' };
const BUILT = { armenian: 1, pantai: 1, weld: 1, penang: 1, chulia: 1, airitam: 1, gurney: 0.6, bayan: 0.35, ferringhi: 0.3, balik: 0.22, hill: 0.2 }, TREES = { ferringhi: ['palm', 'palm', 'tree'], gurney: ['casu', 'palm', 'tree'], balik: ['palm', 'tree', 'rain'], hill: ['rain', 'tree'], bayan: ['rain', 'tree'] };

// ---- how far is a point from the edge of the nearest road? Under 0 is on the road. Corners between two roads are rounded
function makeField(j) {
  const arcs = [], o = {}; let s = 0; for (const [len, a] of [[95, 0], ...j.arcs, [95, 0]]) { const w = walk(j.arcs, s - 95, o); if (a) { const r = len / a; arcs.push({ x: w.x + r * Math.cos(w.h), z: w.z + r * Math.sin(w.h), r: Math.abs(r), g: Math.sign(a), h: w.h, a: Math.abs(a) }); } else arcs.push({ x: w.x, z: w.z, h: w.h, len }); s += len; }
  const line = (p, x, z, len) => { const dx = x - p.x, dz = z - p.z, sn = Math.sin(p.h), cs = Math.cos(p.h), t = clamp(dx * sn - dz * cs, 0, len), ex = dx - t * sn, ez = dz + t * cs; return Math.hypot(ex, ez); };
  const legs = j.legs.map((l) => ({ h: l.h, x: j.c.x + (j.ring ? j.ring.r * Math.sin(l.h) : 0), z: j.c.z - (j.ring ? j.ring.r * Math.cos(l.h) : 0) })), E = j.end, es = Math.sin(E.h), ec = Math.cos(E.h);
  const path = (x, z) => { let d = 1e9; for (const p of arcs) { let q; if (p.len) q = line(p, x, z, p.len); else { const vx = x - p.x, vz = z - p.z, t = p.g * wrap(Math.atan2(-vz * p.g, -vx * p.g) - p.h), u = t < -0.02 && p.a > 3 ? t + 2 * PI : t; if (u < -0.02 || u > p.a + 0.02) continue; q = Math.abs(Math.hypot(vx, vz) - p.r); } if (q < d) d = q; } return d; };
  const K = j.ring ? 7 : 9;
  return (x, z, skip = -2) => { // skip: leave out one side road (its number)
    let d = path(x, z) - HALF; if (j.ring) d = Math.min(d, Math.abs(Math.hypot(x - j.c.x, z - j.c.z) - j.ring.r) - HALF);
    const ex = x - E.x, ez = z - E.z, in0 = Math.abs(x) < 13 ? -z : 99, in1 = Math.abs(ex * ec + ez * es) < 13 ? -(ex * es - ez * ec) : 99, k = K * clamp((Math.min(in0, in1) - 1) / 9, 0.02, 1);
    legs.forEach((l, i) => { if (i === skip) return; const q = line(l, x, z, 95) - SIDE_HALF, h = Math.max(k - Math.abs(d - q), 0) / k; d = Math.min(d, q) - h * h * k * 0.25; }); return d;
  };
}
// ---- flat pieces, cut exactly along those edges
const cut = (P, f) => { const out = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], fa = f(a), fb = f(b); if (fa >= 0) out.push(a); if ((fa > 0 && fb < 0) || (fa < 0 && fb > 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); } } return out; };
class Sheet { // triangles with a map (uv) or a colour
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  tri(a, b, c, y, k, col) { for (const v of [a, b, c]) { this.p.push(v[0], y, v[1]); this.n.push(0, 1, 0); this.u.push(v[0] / k, -v[1] / k); if (col) this.c.push(col.r, col.g, col.b); } }
  poly(P, y, k, col) { for (let i = 2; i < P.length; i++) this.up(P[0], P[i - 1], P[i], y, k, col); }
  up(a, b, c, y, k, col) { const t = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); t > 0 ? this.tri(a, c, b, y, k, col) : this.tri(a, b, c, y, k, col); } // always facing the sky
  quad(P, N, U, col) { for (const i of [0, 1, 2, 0, 2, 3]) { this.p.push(...P[i]); this.n.push(...N); if (U) this.u.push(...U[i]); if (col) this.c.push(col.r, col.g, col.b); } }
  geo(lift) { const g = new THREE.BufferGeometry(), p = Float32Array.from(this.p); for (let i = 1; i < p.length; i += 3) p[i] += lift; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); if (this.u.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); if (this.c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
  tpl() { const n = this.p.length / 3; return { n, ix: Uint32Array.from({ length: n }, (_, i) => i), position: Float32Array.from(this.p), normal: Float32Array.from(this.n), color: Float32Array.from(this.c) }; }
}
const col = (h) => new THREE.Color(h);

function groundOf(j, F) {
  const out = { tar: new Sheet(), pave: new Sheet(), kerb: new Sheet(), land: new Sheet() }, C = j.c, E = j.end, es = Math.sin(E.h), ec = Math.cos(E.h), sea = WATER.has(j.zone), isle = j.ring ? j.ring.r - HALF : 0, segs = [], rim = [];
  const start = [(v) => -v[1], (v) => v[0] - STRIP, (v) => -v[0] - STRIP], endF = (v) => (v[0] - E.x) * es - (v[1] - E.z) * ec, endX = (v) => (v[0] - E.x) * ec + (v[1] - E.z) * es, stop = [(v) => -endF(v), (v) => endX(v) - STRIP, (v) => -endX(v) - STRIP];
  const split = (P, S) => { if (P.every((v) => S[0](v) >= 0)) return [P]; const o = [cut(P, S[0])], back = cut(P, (v) => -S[0](v)); o.push(cut(back, S[1]), cut(back, S[2])); return o.filter((q) => q.length > 2); }; // the street's own strips lie before and after
  const grass = col(LAND[j.zone] || '#b0a898'), lawn = col(j.mid === 'waves' ? '#9fcb78' : '#8fc066');
  const left = (x, z) => { const q = near(j, x, z, -90, j.len + 90, 6); return q.x < 0; };
  const lay = (P, water) => { for (const A of split(P, start)) for (const Q of split(A, stop)) {
    const m = Q.reduce((s, v) => [s[0] + v[0] / Q.length, s[1] + v[1] / Q.length], [0, 0]), isl = isle && Math.hypot(m[0] - C.x, m[1] - C.z) < isle + 0.4;
    const road = cut(Q, (v) => -v[2]); if (road.length > 2) out.tar.poly(road, 0, 9.7); const rest = cut(Q, (v) => v[2] - 0.05); if (rest.length < 3) { edge(road, 0, segs); continue; } edge(road, 0, segs);
    const w = cut(rest, (v) => WALK - v[2]), g = cut(rest, (v) => v[2] - WALK); if (isl) { out.land.poly(rest, 0.17, 1, lawn); continue; }
    if (w.length > 2) out.pave.poly(w, 0.17, 2.4); if (g.length > 2) { if (water) edge(w, WALK, rim); else out.land.poly(g, 0.1, 1, grass); }
  } };
  const edge = (P, iso, list) => { for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (Math.abs(a[2] - iso) < 1e-6 && Math.abs(b[2] - iso) < 1e-6 && Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-4) list.push([a, b]); } };
  const n = Math.ceil(R / BLOCK); for (let i = -n; i < n; i++) for (let k = -n; k < n; k++) {
    const x = C.x + i * BLOCK, z = C.z + k * BLOCK, mx = x + BLOCK / 2, mz = z + BLOCK / 2; if (Math.hypot(mx - C.x, mz - C.z) > R) continue;
    const d = F(mx, mz), water = sea && d > WALK - 4 && left(mx, mz), box = (a, b, q) => [[a, b], [a + q, b], [a + q, b + q], [a, b + q]].map(([u, v]) => [u, v, F(u, v)]);
    if (d > WALK + 3.7 || d < -3.7) { if (!(water && d > 0)) lay(box(x - 0.05, z - 0.05, BLOCK + 0.1), false); continue; }
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) lay(box(x + a * BLOCK / 4, z + b * BLOCK / 4, BLOCK / 4), water);
  }
  // kerb stones: string the edge pieces together so the stripes run on, then a front and a top
  const key = (v) => `${Math.round(v[0] * 50)},${Math.round(v[1] * 50)}`, at = new Map(); for (const s of segs) for (const v of s) { const k = key(v); if (!at.has(k)) at.set(k, []); at.get(k).push(s); }
  const out2 = (v) => { const e = 0.12, gx = F(v[0] + e, v[1]) - F(v[0] - e, v[1]), gz = F(v[0], v[1] + e) - F(v[0], v[1] - e), l = Math.hypot(gx, gz) || 1; return [gx / l, gz / l]; }, used = new Set();
  const run = (s, from) => { let v = from, L = 0; while (s && !used.has(s)) { used.add(s); const w = s[0] === v || key(s[0]) === key(v) ? s[1] : s[0], a = out2(v), b = out2(w), l = Math.hypot(w[0] - v[0], w[1] - v[1]), q = (p, m, o, y) => [p[0] + m[0] * o, y, p[1] + m[1] * o], V = [-L / 2.4, -(L + l) / 2.4];
    const side = (w[0] - v[0]) * a[1] - (w[1] - v[1]) * a[0] > 0, A = side ? v : w, B = side ? w : v, ma = side ? a : b, mb = side ? b : a, va = side ? V[0] : V[1], vb = side ? V[1] : V[0];
    out.kerb.quad([q(B, mb, 0, -0.02), q(A, ma, 0, -0.02), q(A, ma, 0.04, 0.18), q(B, mb, 0.04, 0.18)], [-a[0] * 0.8, 0.6, -a[1] * 0.8], [[0.1, vb], [0.1, va], [0.4, va], [0.4, vb]]); out.kerb.quad([q(B, mb, 0.04, 0.18), q(A, ma, 0.04, 0.18), q(A, ma, KERB, 0.18), q(B, mb, KERB, 0.18)], [0, 1, 0], [[0.4, vb], [0.4, va], [0.95, va], [0.95, vb]]);
    L += l; v = w; s = (at.get(key(w)) || []).find((t) => !used.has(t)); } };
  for (const s of segs) if (!used.has(s) && (at.get(key(s[0])).length === 1 || at.get(key(s[1])).length === 1)) run(s, at.get(key(s[0])).length === 1 ? s[0] : s[1]); for (const s of segs) if (!used.has(s)) run(s, s[0]);
  for (const [a, b] of rim) { const c = col('#9a8a80'), w = col('#fff3dc'), wall = (y0, y1, k) => { for (const [p, q] of [[a, b], [b, a]]) out.land.quad([[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], [0, 0.6, 0.8], null, k); }; wall(-2.2, 0.17, c); wall(0.62, 0.7, w); wall(1.02, 1.12, w); } // sea wall and rail
  return out;
}

// ---- paint on the road
function paintOf(j, F) {
  const s = new Sheet(), W = col('#fbf6e6'), Y = col('#ffc51f'), y = 0.035, o = {}, P = (a, x) => { const w = walk(j.arcs, a, o); return [w.x + x * Math.cos(w.h), w.z + x * Math.sin(w.h)]; }, L = (l, r, x) => [j.c.x + r * Math.sin(l.h) + x * Math.cos(l.h), j.c.z - r * Math.cos(l.h) + x * Math.sin(l.h)];
  const q = (a, b, c, d, k = W) => s.poly([a, b, c, d], y, 1, k), band = (f, a0, a1, x0, x1, k) => { const n = Math.max(1, Math.ceil((a1 - a0) / 1.2)); for (let i = 0; i < n; i++) { const u = a0 + ((a1 - a0) * i) / n, v = a0 + ((a1 - a0) * (i + 1)) / n; q(f(u, x0), f(u, x1), f(v, x1), f(v, x0), k); } };
  const zebra = (f, a, half) => { for (let x = -half + 0.25; x < half - 0.3; x += 0.98) band(f, a, a + 2.5, x, x + 0.52); }, bend = Math.abs(j.A) > 0.3;
  if (j.ring) { for (const a of [0.9, 1.7]) for (let x = -4.5; x < 4.3; x += 1.15) band(P, a, a + 0.32, x, x + 0.7); } else if (j.lights) { band(P, 0.9, 1.35, -4.6, 4.6); zebra(P, 2.1, 4.7); zebra(P, j.len - 4.6, 4.7); } else for (const a of [0.9]) for (let x = -4.5; x < 4.3; x += 1.15) band(P, a, a + 0.36, x, x + 0.7);
  const g0 = j.ring ? 4 : j.lights ? 6 : 3.5, g1 = j.len - g0, step = j.ring ? 4.2 : 2; for (const x of [-1.6, 1.6]) for (let a = g0; a < g1; a += step) band(P, a, Math.min(g1, a + step / 2), x - 0.09, x + 0.09); // guide lines sweep through the turn
  if (j.ring) { const r = j.ring.r, C = (a, x) => [j.c.x + (r - x) * Math.sin(a), j.c.z - (r - x) * Math.cos(a)], from = -j.ring.b - PI / 2, da = 4.2 / r; for (let a = from + j.ring.th + da; a < from + 2 * PI - da; a += da) for (const x of [-1.6, 1.6]) q(C(a, x - 0.09), C(a, x + 0.09), C(a + da / 2, x + 0.09), C(a + da / 2, x - 0.09)); }
  for (const l of j.legs) { let r = j.ring ? j.ring.r + 5 : 7; while (r < 45) { const e = [L(l, r, -SIDE_HALF), L(l, r, SIDE_HALF)].map((p) => F(p[0], p[1], j.legs.indexOf(l))); if (Math.min(...e) > 0.6) break; r += 0.5; } l.r = r; const f = (a, x) => L(l, a, x);
    if (j.lights) { zebra(f, r + 0.4, SIDE_HALF); band(f, r + 3.7, r + 4.1, 0.1, SIDE_HALF - 0.2); } else for (let x = 0.2; x < 3.9; x += 1.05) band(f, r + 1.2, r + 1.55, x, x + 0.65); for (let a = r + 5; a < 74; a += 5) band(f, a, a + 2.6, -0.08, 0.08); }
  if (j.lights && !j.ring && (j.type === 'cross' || j.type === 'five') && !bend) { const h = 3.9, c = j.c, m = 0.07, ln = (x0, z0, x1, z1, w) => { const l = Math.hypot(x1 - x0, z1 - z0), nx = (-(z1 - z0) / l) * w, nz = ((x1 - x0) / l) * w; q([c.x + x0 + nx, c.z + z0 + nz], [c.x + x1 + nx, c.z + z1 + nz], [c.x + x1 - nx, c.z + z1 - nz], [c.x + x0 - nx, c.z + z0 - nz], Y); }; for (const e of [-h, h]) { ln(-h, e, h, e, 0.11); ln(e, -h, e, h, 0.11); } for (let t = -h * 2 + 1.3; t < h * 2; t += 1.3) { const a = Math.max(-h, t - h), b = Math.min(h, t + h); ln(a, t - a, b, t - b, m); ln(a, a - t, b, b - t, m); } }
  // the hatched triangle where two roads part
  if (!j.ring && bend) for (const l of j.legs) { const m = (j.A + l.h) / 2, gap = Math.abs(wrap(l.h - j.A)); if (gap > 1.75 || gap < 0.5) continue; const D = (r) => [j.c.x + r * Math.sin(m), j.c.z - r * Math.cos(m)]; let r = 4; while (r < 40 && F(...D(r)) < -0.3) r += 0.25; if (r > 34 || r < 9) continue; const t = Math.tan(Math.min(gap / 2, 0.6)) * 0.62, w = (a) => (a - (r - 5.5)) * t, e = (a, k) => { const p = D(a); return [p[0] + k * Math.cos(m), p[1] + k * Math.sin(m)]; };
    for (let a = r - 5.2; a < r - 0.4; a += 0.95) q(e(a, -w(a)), e(a + 0.45, -w(a + 0.45)), e(a + 0.45, w(a + 0.45)), e(a, w(a))); for (const k of [-1, 1]) q(e(r - 5.5, 0), e(r - 5.5, 0.12 * k), e(r - 0.3, k * (w(r) + 0.14)), e(r - 0.3, k * w(r))); }
  // arrows before the line: the way each lane goes in real life
  const way = j.ring ? -1 : /* you go in to the left */ Math.abs(j.A) < 0.35 ? 0 : Math.sign(j.A), has = (d) => j.legs.some((l) => (d ? Math.sign(l.h) === d && Math.abs(l.h) > 0.5 : Math.abs(l.h) <= 0.5)), dir = [way, way, way];
  if (!j.ring && !way) { if (has(-1)) dir[0] = -1; if (has(1)) dir[2] = 1; } else if (!j.ring) dir[way < 0 ? 2 : 0] = has(-way) ? -way : way; // straight on is closed where you must turn
  if (!j.bend && j.type !== 'hairpin') for (const a of [-13, -31]) dir.forEach((d, i) => { const x = (i - 1) * 3.2, t = (pts) => s.poly(pts.map(([u, v]) => P(a + v, x + u)), y, 1, W); t([[-0.14, 0], [0.14, 0], [0.14, d ? 2.6 : 3], [-0.14, d ? 2.6 : 3]]); if (!d) t([[-0.55, 2.9], [0.55, 2.9], [0, 4.6]]); else { t([[-0.14 * d, 2.1], [0.45 * d, 2.1], [0.45 * d, 2.6], [-0.14 * d, 2.6]]); t([[0.4 * d, 1.5], [0.4 * d, 3.2], [1.2 * d, 2.35]]); } });
  return s;
}

// ---- what stands in the middle. Our own toy shapes, nothing copied from a real artwork
const MID = {
  waves(b, r) { // Gurney: a round basin, three rolling waves one behind the other, spray and flowers
    b.cyl(9.6, 0.5, 0, 0.42, 0, '#f3ece2', 'y', 48); b.cyl(9.0, 0.1, 0, 0.68, 0, '#4fb3c8', 'y', 48); b.cyl(6.4, 0.36, 0, 0.8, 0, '#f3ece2', 'y', 40); b.cyl(6.0, 0.08, 0, 0.99, 0, '#6cc7d6', 'y', 40); b.cyl(3.6, 0.5, 0, 1.2, 0, '#fffaf0', 'y', 32);
    [['#2f8fb0', 2.0, 2.9, 0], ['#f7f3ea', 0.2, 4.0, 2], ['#58bccb', -1.6, 5.2, 4]].forEach(([c, z, H, ph]) => { for (let i = 0; i < 26; i++) { const t = i / 25, x = (t - 0.5) * 9.4, h = 0.8 + H * (0.45 + 0.55 * Math.sin(t * 7.6 + ph)) * Math.sin(t * PI) ** 0.6; b.rbox(0.44, h, 0.62, x, 1.0 + h / 2, z + Math.sin(t * 7.6 + ph + 0.9) * 0.5, c, 0.18, 1, 0, 0, 0); b.ball(0.3, x, 1.0 + h, z + Math.sin(t * 7.6 + ph + 0.9) * 0.5, c === '#f7f3ea' ? '#58bccb' : '#fffdf6', 1); } });
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI, x = Math.cos(a), z = Math.sin(a); b.cap(0.07, [x * 7.7, 0.7, z * 7.7], [x * 6.9, 2.3, z * 6.9], '#e9fbff', 5, 0.05); b.cap(0.05, [x * 6.9, 2.3, z * 6.9], [x * 5.9, 1.3, z * 5.9], '#e9fbff', 5, 0.08); b.ball(0.12, x * 6.9, 2.36, z * 6.9, '#ffffff', 0); }
    for (let i = 0; i < 36; i++) { const a = (i / 36) * 2 * PI; b.ball(0.62, Math.cos(a) * 12.2, 0.55, Math.sin(a) * 12.2, i % 2 ? '#4f9a55' : '#3b8350', 1); b.ball(0.34, Math.cos(a) * 13.3, 0.4, Math.sin(a) * 13.3, ['#f58fb0', '#ffc93c', '#fff3dc'][i % 3], 1); }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI + 0.3; palm(b, Math.cos(a) * (r - 2.6), Math.sin(a) * (r - 2.6), 6.6 + (i % 3) * 0.7); }
  },
  fountain(b) { // Balik Pulau: the old stepped fountain, water out of four lions' mouths
    b.cyl(3.7, 0.4, 0, 0.35, 0, '#d9d3c4', 'y', 24); b.cyl(3.2, 0.7, 0, 0.6, 0, '#efe9dc', 'y', 24); b.cyl(2.8, 0.08, 0, 0.98, 0, '#5bb4c6', 'y', 24); b.box(1.5, 2.1, 1.5, 0, 1.9, 0, '#f3ede0'); b.box(1.9, 0.24, 1.9, 0, 3.0, 0, '#d9d3c4'); b.cyl(0.4, 0.9, 0, 3.5, 0, '#efe9dc', 'y', 12, 0.3); b.cyl(0.5, 0.42, 0, 4.1, 0, '#d9d3c4', 'y', 16, 1.25); b.ball(0.34, 0, 4.6, 0, '#efe9dc', 1);
    for (let i = 0; i < 4; i++) { const a = (i * PI) / 2, s = Math.sin(a), c = Math.cos(a); b.orb(0.52, 0.55, 0.4, s * 0.86, 2.25, c * 0.86, '#c9a45a', 12); b.orb(0.36, 0.38, 0.36, s * 1.12, 2.22, c * 1.12, '#e2c07a', 10); b.orb(0.2, 0.16, 0.2, s * 1.4, 2.1, c * 1.4, '#e2c07a', 8); for (const e of [-1, 1]) { b.ball(0.05, s * 1.42 + c * 0.15 * e, 2.36, c * 1.42 - s * 0.15 * e, '#2b2028', 0); b.ball(0.12, s * 0.95 + c * 0.38 * e, 2.68, c * 0.95 - s * 0.38 * e, '#c9a45a', 0); } b.cap(0.07, [s * 1.5, 2.02, c * 1.5], [s * 2.0, 1.75, c * 2.0], '#e3f8fc', 5); b.cap(0.07, [s * 2.0, 1.75, c * 2.0], [s * 2.25, 1.0, c * 2.25], '#e3f8fc', 5, 0.1); }
    bushes(b, 4.9, 16);
  },
  pitcher(b, r) { // Teluk Bahang: three giant pitcher plants
    for (const [x, z, k, t] of [[0, 0.3, 1.35, 0.1], [-2.7, 1.5, 0.95, 0.5], [2.6, 1.2, 1.05, -0.45]]) { b.cyl(0.42 * k, 1.5 * k, x, 1.0 * k, z, '#7fae4a', 'y', 14, 0.86 * k); b.cyl(0.86 * k, 2.0 * k, x, 2.7 * k, z, '#a8c25a', 'y', 16, 0.66 * k); for (let i = 0; i < 5; i++) b.orb(0.1 * k, 0.8 * k, 0.05, x + Math.sin(i * 1.26) * 0.76 * k, 2.6 * k, z + Math.cos(i * 1.26) * 0.76 * k, '#b0412f', 6); b.ring(0.74 * k, 0.17 * k, x, 3.75 * k, z, '#c23b3b', PI / 2 - 0.15, 0, 20); b.cyl(0.62 * k, 0.05, x, 3.74 * k, z, '#4a2030', 'y', 14); b.orb(0.82 * k, 0.13 * k, 0.9 * k, x, 4.75 * k, z - 0.35 * k, '#c9563f', 14, -0.42); b.cap(0.09 * k, [x, 3.7 * k, z - 0.72 * k], [x, 4.7 * k, z - 1.0 * k], '#7fae4a', 6); b.cap(0.1 * k, [x, 0.4, z], [x - t * 4, 0.7, z - 1.6], '#5f9a45', 6); b.orb(0.4 * k, 0.09, 1.5 * k, x - t * 3, 0.8, z + 1.1, '#5fa04a', 10, -0.3, t * 2); }
    b.cyl(4.6, 0.3, 0, 0.3, 0.6, '#b98a5a', 'y', 24); bushes(b, Math.max(5.4, r - 1.6), 22);
  },
  pinang(b, r) { for (let i = 0; i < 8; i++) { const a = i * 2.4, q = i ? Math.min(r - 2.6, 1.5 + i * 0.62) : 0, x = Math.cos(a) * q, z = Math.sin(a) * q, h = 7.2 + (i % 3) * 1.1; b.cap(0.15, [x, 0.1, z], [x, h, z], '#a9a88c', 7, 0.11); for (let k = 1; k < 7; k++) b.cyl(0.165, 0.05, x, k * h * 0.14, z, '#d8d6be', 'y', 7); b.cap(0.19, [x, h, z], [x, h + 1.0, z], '#6fae5a', 7, 0.13); for (let k = 0; k < 7; k++) { const f = k * 0.9 + i; b.box(0.34, 0.06, 2.0, x + Math.sin(f) * 0.85, h + 0.95, z + Math.cos(f) * 0.85, k % 2 ? '#4f9a55' : '#3b8350', 0.45, f, 0); } for (let k = 0; k < 6; k++) b.ball(0.13, x + Math.cos(k) * 0.3, h - 0.15 - (k % 3) * 0.16, z + Math.sin(k) * 0.3, k % 2 ? '#e8842c' : '#f0a13a', 0); } bushes(b, r - 1.3, 26); }, // Air Itam: betel nut palms
  palms(b, r) { for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.2, q = i % 2 ? r * 0.55 : r * 0.28; palm(b, Math.cos(a) * q, Math.sin(a) * q, 6 + (i % 3) * 0.8); } bushes(b, r - 1.5, 30); },
  grass(b, r) { for (let i = 0; i < 7; i++) { const a = i * 2.4 + 0.5, q = 2 + (i / 7) * (r - 5); b.ball(0.75 + (i % 3) * 0.2, Math.cos(a) * q, 0.6, Math.sin(a) * q, i % 2 ? '#5f9d58' : '#4a8a4a', 1); b.ball(0.16, Math.cos(a) * q + 0.4, 1.2, Math.sin(a) * q + 0.4, i % 2 ? '#ffc93c' : '#f58fb0', 0); } bushes(b, r - 1.5, Math.round(r * 1.7)); },
};
const palm = (b, x, z, h) => { b.cap(0.2, [x, 0.1, z], [x + 0.3, h, z + 0.1], '#9a7a58', 7, 0.13); for (let i = 0; i < 8; i++) { const a = i * 0.785; b.box(0.42, 0.08, 2.7, x + 0.3 + Math.sin(a) * 1.15, h - 0.15, z + 0.1 + Math.cos(a) * 1.15, i % 2 ? '#4f9a55' : '#3b8350', 0.42, a, 0); } for (const q of [-0.2, 0.2]) b.ball(0.18, x + 0.3 + q, h - 0.3, z + 0.2, '#8f9a3a', 0); };
const bushes = (b, r, n) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI; b.ball(0.42, Math.cos(a) * r, 0.42, Math.sin(a) * r, i % 2 ? '#4f9a55' : '#3b8350', 1); if (i % 3 === 0) b.ball(0.13, Math.cos(a) * (r + 0.2), 0.82, Math.sin(a) * (r + 0.2), i % 2 ? '#f58fb0' : '#fff3dc', 0); } };

// ---- everything that stands up, as [batch, template, uv cell] moved to its place
function standOf(j, F, street) {
  const out = [], rects = [], z = j.zone, C = j.c, E = j.end, r = (n) => hash(n + Math.round(j.S0) * 7), paint = street.bat.get(paintMat), sea = WATER.has(z);
  const move = (t, x, zz, h) => { const c = Math.cos(h), s = Math.sin(h), o = { ...t, position: new Float32Array(t.position), normal: new Float32Array(t.normal) }; for (let i = 0; i < t.n * 3; i += 3) { const a = t.position[i], b = t.position[i + 2]; o.position[i] = x + a * c - b * s; o.position[i + 2] = zz + a * s + b * c; const p = t.normal[i], q = t.normal[i + 2]; o.normal[i] = p * c - q * s; o.normal[i + 2] = p * s + q * c; } return o; };
  const put = (parts, x, zz, h) => { for (const [b, t, uv] of parts) out.push([b, move(t.normal ? t : { ...t, normal: new Float32Array(t.n * 3) }, x, zz, h), uv]); }, build = (fn, x = 0, zz = 0, h = 0) => { const b = new Builder(); fn(b); put([[paint, flat(b.build(), paint.attrs)]], x, zz, h); };
  const endX = (x, y) => [(x - E.x) * Math.cos(E.h) + (y - E.z) * Math.sin(E.h), (x - E.x) * Math.sin(E.h) - (y - E.z) * Math.cos(E.h)], outside = (x, y) => { const e = endX(x, y); return (y > -0.4 && Math.abs(x) < 13) || (e[1] > -0.4 && Math.abs(e[0]) < 13) || Math.hypot(x - C.x, y - C.z) > 76; };
  const hit = (a) => rects.some((b) => { for (const [p, q] of [[a, b], [b, a]]) for (let i = 0; i < 2; i++) { const ux = p[i + 1][0] - p[i][0], uy = p[i + 1][1] - p[i][1], l = Math.hypot(ux, uy), f = (v) => ((v[0] - p[i][0]) * ux + (v[1] - p[i][1]) * uy) / l, B = q.map(f); if (Math.min(...B) > l - 0.12 || Math.max(...B) < 0.12) return false; } return true; });
  // a spot beside a road: x0..x1 sideways, len along it. free if no road, no strip and nobody else is there
  const spot = (x, y, h, x0, x1, len, gap) => { const c = Math.cos(h), s = Math.sin(h), P = [[x0, -len / 2], [x1, -len / 2], [x1, len / 2], [x0, len / 2]].map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]); for (const [a, b] of [...P, [(P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2], [(P[0][0] + P[3][0]) / 2, (P[0][1] + P[3][1]) / 2]]) if (F(a, b) < gap || outside(a, b)) return false; if (hit(P)) return false; rects.push(P); return true; };
  // the barrier straight ahead of every corner you must take: water-filled blocks, red and white, and arrow boards that point the way out
  for (const c of j.corners) { const w = wallOf(j, c), n = Math.max(3, Math.round((w.w * 2) / 1.5)), u = (w.w * 2 + 0.6) / n; build((b) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * u, k = i % 2 ? '#f7f3ec' : '#d8342b', o = i % 2 ? '#d8342b' : '#f7f3ec'; b.rbox(u - 0.08, 0.5, 0.62, x, 0.27, 0, k, 0.08, 1, 0, 0, 0); b.rbox(u - 0.14, 0.62, 0.4, x, 0.78, 0, k, 0.08, 1, 0, 0, 0); b.box(u - 0.3, 0.16, 0.03, x, 0.82, 0.215, o); }
      const m = w.w > 4 ? 3 : 2; for (let i = 0; i < m; i++) { const x = (i - (m - 1) / 2) * ((w.w * 2) / m); for (const e of [-0.8, 0.8]) b.box(0.09, 2.5, 0.09, x + e, 1.25, -0.42, '#6f747c'); b.box(2.3, 1.25, 0.08, x, 2.3, -0.36, '#17151c'); b.box(2.16, 1.11, 0.04, x, 2.3, -0.31, '#ffcb1f'); for (const q of [-0.52, 0.52]) for (const e of [-1, 1]) b.box(0.66, 0.24, 0.05, x + q, 2.3 + e * 0.21, -0.27, '#17151c', 0, 0, e * w.dir * -0.72); }
      for (const e of [-1, 1]) { b.cyl(0.06, 1.5, e * (w.w + 0.15), 1.6, 0, '#8d8d92', 'y', 6); b.ball(0.17, e * (w.w + 0.15), 2.4, 0, '#ff9a1f', 1); } }, w.x, w.z, w.h);
    const C1 = Math.cos(w.h), S1 = Math.sin(w.h); rects.push([[-w.w - 0.5, -2.5], [w.w + 0.5, -2.5], [w.w + 0.5, 0.6], [-w.w - 0.5, 0.6]].map(([a, e]) => [w.x + a * C1 - e * S1, w.z + a * S1 + e * C1])); }
  if (j.ring) { MID[j.mid] && build((b) => MID[j.mid](b, j.ring.r - HALF - 0.3), C.x, C.z); }
  if (j.over) { let best = 0, val = -9; const at = [16, 30, 46, 62]; for (let a = 0; a < 180; a += 10) { const h = (a * PI) / 180, v = Math.min(...at.flatMap((q) => [q, -q]).map((q) => F(C.x + q * Math.sin(h), C.z - q * Math.cos(h)))); if (v > val) { val = v; best = h; } } // the highway overhead
    build((b) => { for (let q = -75; q < 75; q += 7.5) { const m = q + 3.75; b.box(10, 0.9, 7.5, 0, 9.0, m, '#a7a297'); for (const e of [-1, 1]) { b.box(0.35, 1.0, 7.5, e * 4.9, 9.8, m, '#c9c4b8'); b.box(0.5, 0.35, 7.5, e * 5.0, 8.7, m, '#837f78'); } } for (const q of [...(j.ring ? [0] : []), ...at.flatMap((v) => [v, -v])]) { const p = [C.x + q * Math.sin(best), C.z - q * Math.cos(best)]; if (F(...p) < 1.2 && !(j.ring && !q)) continue; b.cyl(0.75, 8.2, 0, 4.1, -q, '#a9a499', 'y', 14); b.box(7.4, 0.7, 1.6, 0, 8.25, -q, '#969187'); rects.push([[p[0] - 1, p[1] - 1], [p[0] + 1, p[1] - 1], [p[0] + 1, p[1] + 1], [p[0] - 1, p[1] + 1]]); } }, C.x, C.z, best); }
  if (j.beside === 'clock') { for (const a of [0.5, -0.5, 0.8, -0.8, 1.1, -1.1, 1.5, -1.5]) { let q = 12; for (; q < 34; q++) if (spot(C.x + q * Math.sin(a), C.z - q * Math.cos(a), 0, -3.9, 3.9, 7.8, 1.2)) break; if (q < 34) { build((b) => clockTower(b), C.x + q * Math.sin(a), C.z - q * Math.cos(a)); break; } } } // Queen Victoria's clock tower stands beside the junction these days
  const dense = BUILT[z] ?? 1, trees = TREES[z] || ['tree'], o = {}; let n = 0;
  const row = (x, y, h, side, dx) => { const k = n++, wet = sea && near(j, x + side * 9 * Math.cos(h), y + side * 9 * Math.sin(h), -90, j.len + 90, 6).x < 0; if (wet) return; const c = Math.cos(h) * dx, s = Math.sin(h) * dx, X = x - side * c, Y = y - side * s; // houses stand 6.6 m from the middle of a wide road, dx nearer on a side road
    if (r(k * 3) < dense && spot(X, Y, h, side * 6.75, side * 15.5, 6.2, 1.35)) put(street.front(z, side, Math.floor(r(k) * 1e4)), X, Y, h);
    else if (dense < 1 && r(k * 5 + 1) < 0.75 && spot(X, Y, h, side * 8.4, side * 11.4, 3, 1.6)) put(street.bits(trees[k % trees.length], side), X + side * Math.cos(h) * 3.4, Y + side * Math.sin(h) * 3.4, h); };
  if (j.type !== 'hairpin') for (const side of [-1, 1]) for (let s = 3.2; s < j.len; s += 3.2) { walk(j.arcs, s, o); row(o.x, o.z, o.h, side, 0); }
  j.legs.forEach((l) => { for (let q = l.r + 3; q < 74; q += 6.42) for (const side of [-1, 1]) row(C.x + q * Math.sin(l.h), C.z - q * Math.cos(l.h), l.h, side, HALF - SIDE_HALF); });
  for (let i = 0; i < (dense < 1 ? 90 : 60); i++) { const a = r(i + 200) * 6.28, q = 14 + r(i + 400) * 56, x = C.x + Math.cos(a) * q, y = C.z + Math.sin(a) * q; if (sea && near(j, x, y, -90, j.len + 90, 6).x < 0) continue; if (spot(x, y, a, -2.2, 2.2, 4.4, 3)) build((b) => { const g = 1.5 + r(i + 7) * 1.2, k = ['#5f9d58', '#3c8052', '#6aa556'][i % 3]; b.cyl(0.24, 2.6, 0, 1.3, 0, '#7a5a44', 'y', 7, 0.16); b.ball(g, 0, 2.6 + g * 0.6, 0, k, 1); b.ball(g * 0.65, g * 0.5, 2.4 + g * 1.2, 0.3, '#76b565', 1); }, x, y, a); }
  if (j.type === 'hairpin') { let s = 0; for (const [len, a] of j.arcs) { if (Math.abs(a) > 0.8) { const g = -Math.sign(a); for (let i = 1; i < 6; i++) { walk(j.arcs, s + (len * i) / 6, o); const x = o.x + g * 6.1 * Math.cos(o.h), y = o.z + g * 6.1 * Math.sin(o.h); build((b) => { b.box(0.1, 2.0, 0.1, 0, 1.1, 0, '#8d8d92'); b.box(1.15, 1.15, 0.08, 0, 1.85, 0.06, '#ffcb1f'); for (const e of [-1, 1]) b.box(0.62, 0.2, 0.05, 0, 1.85 + e * 0.2, 0.12, '#17151c', 0, 0, e * -g * -0.72); }, x, y, o.h); } // chevrons on the outside
    for (let q = 1.5; q < len; q += 3) { walk(j.arcs, s + q, o); build((b) => { b.box(0.08, 0.34, 3.2, g * 5.75, 0.78, 0, '#dfe3e6'); b.cyl(0.06, 0.8, g * 5.82, 0.45, 0, '#aeb6bc', 'y', 5); }, o.x, o.z, o.h); } } s += len; } }
  // traffic lights and the cars that wait at them
  if (j.lights) { const L = [[street.bat.get(signMat), flat(new SignGeo().bar(0.2, 6.4, 0.2, 0, 3.2, 0).bar(3.6, 0.14, 0.14, 1.8, 6.2, 0).panel('head', 3.2, 5.4, 0.16, 0.66).panel('head', 0, 2.6, 0.2, 0.56).build(), street.bat.get(signMat).attrs)]], back = (b) => { b.box(0.62, 1.5, 0.14, 3.2, 5.4, 0, '#24262e'); b.cyl(0.1, 6.4, 0, 3.2, 0, '#8f979f', 'y', 6); b.box(3.6, 0.13, 0.13, 1.8, 6.2, 0, '#8f979f'); };
    put(L, -5.7, -1.6, 0); j.legs.forEach((l, i) => { const h = l.h + PI, q = l.r + 3.2, x = C.x + q * Math.sin(l.h) - 5.2 * Math.cos(h), y = C.z - q * Math.cos(l.h) - 5.2 * Math.sin(h); put(L, x, y, h); build(back, x, y, h); }); }
  j.legs.forEach((l, i) => { const h = l.h + PI, busy = j.mouths.find((m) => Math.abs(m.h - l.h) < 0.01) ? 7.5 : 0; for (let k = 0; k < (j.lights ? 3 : 1); k++) { if (r(i * 9 + k) > 0.8) break; const m = ['hatch', 'sedan', 'mpv'][Math.floor(r(i * 5 + k + 40) * 3)], q = l.r + 6.6 + busy + k * 5.4; if (q > 60) break; put([[paint, flat(vehicleGeo(m, Math.floor(r(i + k * 3 + 60) * 9))[0], paint.attrs)]], C.x + q * Math.sin(l.h) - 2.15 * Math.cos(h), C.z - q * Math.cos(l.h) - 2.15 * Math.sin(h), h); } });
  return out;
}

// ---- the blue board before it: the junction from above with your way in white, and the names of the roads
function board(g, j) {
  g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(4, 4, 504, 248, 22); g.fill(); g.fillStyle = '#1257a8'; g.beginPath(); g.roundRect(12, 12, 488, 232, 16); g.fill();
  const X = 116, Y = 134, k = j.ring ? 46 / j.ring.r : 1; g.lineCap = 'butt'; g.lineJoin = 'round';
  const line = (h, a, b, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(X + Math.sin(h) * a, Y - Math.cos(h) * a); g.lineTo(X + Math.sin(h) * b, Y - Math.cos(h) * b); g.stroke(); }, r = j.ring ? 38 : 0;
  for (const l of j.legs) line(l.h, r, 84, 15, '#8fb6e0'); if (r) { g.strokeStyle = '#8fb6e0'; g.lineWidth = 15; g.beginPath(); g.arc(X, Y, r, 0, 7); g.stroke(); }
  line(PI, r, 92, 20, '#fff'); line(j.A, r, 74, 20, '#fff'); g.strokeStyle = '#fff'; g.lineWidth = 20; g.beginPath(); if (r) g.arc(X, Y, r, PI / 2, j.A - PI / 2 + 2 * PI); else g.arc(X, Y, 1, 0, 7); g.stroke();
  g.save(); g.translate(X + Math.sin(j.A) * 80, Y - Math.cos(j.A) * 80); g.rotate(j.A); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -22); g.lineTo(24, 10); g.lineTo(-24, 10); g.fill(); g.restore();
  const N = j.roads.slice(0, 3); N.forEach((t, i) => text(g, t, 226, 128 + (i - (N.length - 1) / 2) * 62, 262, i ? 40 : 46, i ? '#ffe08a' : '#ffffff', 'left', i ? 700 : 800));
}

export class Crossings {
  constructor(street) {
    this.street = street; this.list = []; this.on = [null, null]; this.gap = { value: new THREE.Vector4(1e6, 1e6, 1e6, 1e6) };
    const M = (o) => bendy(new THREE.MeshLambertMaterial(o)); this.mats = [0, 1].map(() => ({ tar: M({}), pave: M({}), kerb: M({}) })); this.paint = M({ vertexColors: true, transparent: true, opacity: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.sign = bendy(new THREE.MeshLambertMaterial({ emissive: 0xffffff, emissiveIntensity: 0.25 })); this.tars = {}; this.ms = 0;
  }
  place(trip) {
    for (let i = 0; i < 2; i++) this.#off(i); if (this.boards) { this.boards.geometry.dispose(); this.boards.material.map?.dispose(); this.boards.removeFromParent(); this.boards = null; } this.list = []; this.trip = trip;
    const t0 = performance.now(), J = (trip?.junctions || []).filter((j) => !j.bend); if (!J.length) return; for (const z in this.tars) if (!J.some((j) => j.zone === z)) { this.tars[z].dispose(); delete this.tars[z]; }
    J.forEach((j, i) => this.list.push({ j, i }));
    const named = J.filter((j) => j.roads.length), g = new SignGeo(); if (named.length) { this.sign.map = this.sign.emissiveMap = canvasTex(1024, 256 * Math.ceil(named.length / 2), (c) => named.forEach((j, i) => { c.save(); c.translate((i % 2) * 512, (i >> 1) * 256); board(c, j); c.restore(); })); const H = 256 * Math.ceil(named.length / 2);
      named.forEach((j, i) => { const z = -(j.S0 - 46), y = 3.5, x = 6.5, w = 1.75, h = 0.875, u = (i % 2) * 512, v = (i >> 1) * 256; g.quad([x - w, y - h, z], [x + w, y - h, z], [x + w, y + h, z], [x - w, y + h, z], [u, v, 512, 256], 1024, H); for (const e of [-1.2, 1.2]) g.quad([x + e - 0.07, 0, z - 0.05], [x + e + 0.07, 0, z - 0.05], [x + e + 0.07, y, z - 0.05], [x + e - 0.07, y, z - 0.05], [u + 20, v + 230, 4, 4], 1024, H); });
      this.boards = new THREE.Mesh(g.build(), this.sign); this.boards.frustumCulled = false; this.street.root.add(this.boards); }
    this.ms = performance.now() - t0;
  }
  #ready(e) { // worked out once, when it is still far off in the haze or already at the start
    const j = e.j, F = makeField(j); e.tar = this.tars[j.zone] ||= tar(j.zone); const g = groundOf(j, F), bare = j.type === 'hairpin'; e.ground = bare ? null : g; if (!bare) e.paint = paintOf(j, F); e.stand = standOf(j, F, this.street); e.stand.unshift([this.street.bat.get(paintMat), g.land.tpl()]); // a hairpin keeps the street's own road, only the land beside it is new
  }
  #show(e, n) {
    if (!e.stand) this.#ready(e); const lift = STILL * (n + 1), M = this.mats[n], S = this.street; this.on[n] = e; e.n = n; e.lift = lift; e.held = []; e.next = 0; e.mesh = [];
    if (e.ground) { const [, pave, kerb] = ground(e.j.zone); for (const [k, t] of [['tar', e.tar], ['pave', pave], ['kerb', kerb]]) { const m = M[k]; if (m.map && m.own) m.map.dispose(); m.own = k !== 'tar'; m.map = t; if (m.own) { m.map = t.clone(); m.map.repeat.set(1, 1); m.map.offset.set(0, 0); m.map.needsUpdate = true; } m.needsUpdate = true; const q = new THREE.Mesh(e.ground[k].geo(lift), m); e.mesh.push(q); } const q = new THREE.Mesh(e.paint.geo(lift), this.paint); q.renderOrder = -2; e.mesh.push(q); for (const q of e.mesh) { q.frustumCulled = false; S.root.add(q); } }
    still.uMid.value[n].set(e.j.c.x, e.j.c.z, 0, 0);
  }
  #off(n) { const e = this.on[n]; if (!e) return; for (const m of e.mesh) { m.geometry.dispose(); m.removeFromParent(); } for (const [b, h] of e.held) if (h) b.del(h); e.mesh = e.held = null; this.on[n] = null; }
  redo() { for (const e of this.list) e.stand = null; for (let i = 0; i < 2; i++) this.#off(i); } // time of day: other shutters
  shut(k, W) { const a = k * W, b = a + W; return this.list.some(({ j }) => b > j.S0 + 0.3 && a < j.S1 - 0.3); } // this slot of the street lies in a junction
  by(k, W, m, sharp = m) { const a = k * W, b = a + W; return this.list.some(({ j }) => { const q = j.type === 'hairpin' ? sharp : m; return b > j.S0 - q && a < j.S1 + q; }); } // sharp: in a hairpin the two ends of the road run close together
  update(S, dt) {
    for (const e of this.list) { const { j } = e, want = S > j.S0 - 150 && S < j.S1 + 75, n = this.on.indexOf(e); if (!want && n >= 0) this.#off(n); else if (want && n < 0) { const free = this.on.indexOf(null); if (free >= 0) this.#show(e, free); } }
    const G = [1e6, 1e6, 1e6, 1e6]; for (let n = 0; n < 2; n++) { const e = this.on[n]; if (!e) continue; pose(e.j.S0, P); still.uStill.value[n].set(P[0], P[1], P[2], 0); if (e.ground) { G[n * 2] = e.j.S0 - S + 0.05; G[n * 2 + 1] = e.j.S1 - S - 0.05; } // a hand's width over each other, or the sky shines through the seam
      const some = S > e.j.S0 - 118 ? 1e9 : 10; for (let i = 0; i < some && e.next < e.stand.length; i++, e.next++) { const [b, t, uv] = e.stand[e.next]; e.held.push([b, b.add(t, 0, e.lift, 0, uv)]); } } // a few pieces a frame
    this.gap.value.set(...G);
  }
}
const P = [0, 0, 0, 0];
