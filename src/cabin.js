import * as THREE from 'three';
import { PART } from './characters.js';
import { chamferBox } from './lib.js';
// The inside of the cars you can drive: front seats, rear bench, dashboard, steering wheel, gear lever, pedals, a door that is really cut out of the body.
// Malaysia drives on the left, so the wheel and the driver are on the RIGHT (x > 0; the car looks along -z). Everything goes into the car's own mesh, so it costs no draw call.
//   fitCabin(b, G, model, paint, riders)   after the body is built: hollows it out, takes the driver's door out of the skin and hangs it on its own bone, puts the furniture in
//   CAB[model]    where things are, in metres from the middle of the car on the ground. board.js moves people with these numbers:
//     x = driver's middle, hip = [height, z] of the hip joint, S = how big a person is when they sit, floor, sill, door = [front z, rear z], skin = outside of the door
const C = (x, hip, S, floor, sill, door, skin, seat, dash, more) => ({ x, hip, S, floor, sill, door, skin, seat, dash, ...more });
export const CAB = {
  player: C(0.36, [0.57, 0.32], 0.84, 0.33, 0.37, [-0.55, 0.62], 0.855, '#f0d9b0', '#5a4650', { arch: 0.72, pipe: '#e8402c' }),
  tiny: C(0.32, [0.58, 0.18], 0.84, 0.33, 0.37, [-0.62, 0.48], 0.775, '#fff0d6', '#e9dcc0', { arch: 0.66, pipe: '#ff9fb0' }),
  sedan: C(0.37, [0.53, 0.16], 0.82, 0.32, 0.36, [-0.68, 0.46], 0.88, '#c9b79a', '#3f4a5e', { arch: 0.9, pipe: '#8c7a60' }),
  mpv: C(0.38, [0.68, -0.1], 0.86, 0.44, 0.48, [-0.94, 0.2], 0.9, '#b9adc6', '#4c4258', { arch: 0.95, pipe: '#7a55a8' }),
  taxi: C(0.37, [0.53, 0.16], 0.82, 0.32, 0.36, [-0.68, 0.46], 0.88, '#a8744a', '#3a3434', { arch: 0.9, pipe: '#6e4526' }),
  vintage: C(0.31, [0.58, 0.24], 0.82, 0.35, 0.39, [-0.44, 0.54], 0.735, '#b8503f', '#fff0d6', { arch: 0.72, pipe: '#fff0d6', slim: 0.09 }),
  ev: C(0.35, [0.57, 0.36], 0.84, 0.32, 0.36, [-0.4, 0.66], 0.86, '#dfe6e2', '#2c3440', { arch: 0.7, pipe: '#6fd6bd' }),
  defender: C(0.38, [0.8, 0.2], 0.86, 0.56, 0.6, [-0.58, 0.5], 0.845, '#8a6a4a', '#33323a', { arch: 0.68, pipe: '#5e4630', step: 0.42 }),
  racer: C(0.34, [0.43, 0.28], 0.78, 0.23, 0.29, [-0.5, 0.58], 0.875, '#33303a', '#2b2830', { arch: 0.78, pipe: '#ff4d2e' }),
};
for (const c of Object.values(CAB)) { // the steering wheel: middle, radius, lean; hands sit at ten and two
  c.wheel = [c.x, c.hip[0] + 0.24 * (c.S / 0.84), c.hip[1] - 0.31 * (c.S / 0.84)]; c.rim = 0.145 * (c.S / 0.84); c.tilt = 0.38; c.rim *= 1.06;
}
const A = new THREE.Vector3(), B = new THREE.Vector3();
// Cuts the triangles of g at an axis-aligned box. -> [what is outside, what is inside], either may be null
function cut(g, lo, hi) {
  const P = g.attributes.position, N = g.attributes.normal, K = g.attributes.color, ix = g.index.array; g.computeBoundingBox(); const bb = g.boundingBox; if (bb.min.x >= hi[0] || bb.max.x <= lo[0] || bb.min.y >= hi[1] || bb.max.y <= lo[1] || bb.min.z >= hi[2] || bb.max.z <= lo[2]) return [g, null];
  const V = (i) => [P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), K.getX(i), K.getY(i), K.getZ(i)], out = [], ins = [];
  const split = (poly, ax, at, s) => { const a = [], b = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], d = (p[ax] - at) * s, e = (q[ax] - at) * s; if (d <= 0) a.push(p); if (d >= 0) b.push(p); if (d < 0 && e > 0 || d > 0 && e < 0) { const t = d / (d - e), m = p.map((v, k) => v + (q[k] - v) * t); a.push(m); b.push(m); } } return [a, b]; }; // a = keeps to the inner side
  for (let i = 0; i < ix.length; i += 3) { let poly = [V(ix[i]), V(ix[i + 1]), V(ix[i + 2])]; for (let ax = 0; ax < 3 && poly.length > 2; ax++) for (const [at, s] of [[lo[ax], -1], [hi[ax], 1]]) { const [a, b] = split(poly, ax, at, s); if (b.length > 2) out.push(b); poly = a; if (poly.length < 3) break; } if (poly.length > 2) ins.push(poly); }
  const make = (list) => { if (!list.length) return null; const p = [], n = [], c = [], I = [], seen = new Map(), id = (v) => { const k = v.map((q) => Math.round(q * 2e4)).join(); let j = seen.get(k); if (j === undefined) { seen.set(k, j = p.length / 3); p.push(v[0], v[1], v[2]); n.push(v[3], v[4], v[5]); c.push(v[6], v[7], v[8]); } return j; };
    for (const q of list) for (let j = 1; j < q.length - 1; j++) { const a = id(q[0]), b = id(q[j]), d = id(q[j + 1]); if (a !== b && b !== d && a !== d) I.push(a, b, d); }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); o.setIndex(I); o.userData.bone = g.userData.bone; return o; };
  return [make(out), make(ins)];
}
const glassCut = (g, lo, hi) => { const c = new Float32Array(g.attributes.position.count * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const [o] = cut(g, lo, hi); o.deleteAttribute('color'); return o; };

export function fitCabin(b, G, model, paint, riders = []) {
  const c = CAB[model], { hw, belt, top, zf, zr, zrt, w0, w1, frame } = b.cab, [d0, d1] = c.door, [hy, hz] = c.hip, S = c.S / 0.84, ci = w0 - 0.045, dz = hz - 0.47 * S, foot = Math.max(zf + 0.06, hz - 0.72), back = zr - 0.16, TRIM = c.dash, sx = c.x;
  c.belt = belt; c.top = top; c.w0 = w0; c.w1 = w1; c.shell = b.cab;
  // ---- hollow it out
  const holes = [[[-ci, c.floor, dz], [ci, belt + 0.2, back]], [[-ci, c.floor, foot], [ci, belt - 0.16, dz + 0.001]]], door = [], lo = [ci - 0.004, c.sill, d0], hi = [hw + 0.14, belt + 0.12, d1], keep = [];
  for (const g of b.parts) { if (g.userData.bone) { keep.push(g); continue; } let o = g; for (const [p, q] of holes) if (o) o = cut(o, p, q)[0]; if (o) { const [r, d] = cut(o, lo, hi); o = r; if (d) door.push(d); } if (o) keep.push(o); }
  b.parts = keep; G.forEach((g, i) => { G[i] = glassCut(g, [w1 - 0.05, belt - 0.02, d0 - 0.3], [hw + 0.1, top - 0.02, d1 + 0.02]); }); // the driver's window is rolled down
  // ---- shell: floor, walls, door frame
  const lin = '#8d7a70', mat = '#4b4048', wall = '#b9a08c', H = belt - 0.03 - c.floor, my = c.floor + H / 2, t = 0.024, slab = (x0, x1, y0, y1, z0, z1, col, see) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); if (see) g.setIndex([...see].flatMap((f) => { const i = 'RLUDBF'.indexOf(f) * 6; return [...g.index.array.slice(i, i + 6)]; })); return b.add(g, col, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); }; // see = only the sides anyone can see: Right Left Up Down Back Front
  slab(-ci, ci, c.floor - 0.02, c.floor, foot, back, mat, 'U'); slab(-ci, ci, c.floor, belt - 0.16, foot - 0.02, foot, mat, 'B'); slab(-ci, ci, c.floor, belt + 0.03, back, back + 0.02, lin, 'F');
  slab(-ci - t, -ci, c.floor, belt + 0.03, foot, back, wall, 'R'); slab(ci, ci + t, c.floor, belt + 0.03, d1, back, wall, 'L'); slab(ci, ci + t, c.floor, belt - 0.1, foot, d0, wall, 'L');
  const ox = c.skin - 0.035; slab(ci - 0.01, ox, c.sill - 0.05, c.sill, d0, d1, lin, 'U'); slab(ci, ox, c.sill, belt - 0.07, d0 - 0.02, d0, lin, 'B'); slab(ci, ox, c.sill, belt - 0.07, d1, d1 + 0.02, lin, 'F'); slab(-ci, -ci + 0.05, belt - 0.3, belt - 0.2, dz + 0.14, hz + 0.3, TRIM, 'RUB'); // the far door's arm rest
  slab(ci - 0.02, ci + 0.02, c.floor, c.sill, d0, d1, lin, 'L'); const arch = c.arch; for (const s of [-1, 1]) if (arch < back) slab(s > 0 ? ci - 0.26 : -ci, s > 0 ? ci : 0.26 - ci, c.floor, c.floor + 0.42, arch, back, mat, s > 0 ? 'UFL' : 'UFR'); // boxes over the rear wheels
  // ---- dashboard, instruments, gear lever, pedals
  const dy = belt - 0.05; b.box(ci * 2, 0.2, 0.16, 0, dy - 0.02, dz - 0.04, TRIM, -0.12); slab(-ci, ci, dy - 0.2, dy - 0.1, dz - 0.1, dz - 0.02, TRIM, 'DB'); b.box(0.36 * S, 0.1, 0.13, sx, dy + 0.1, dz - 0.03, TRIM, 0.2); // hood over the dials
  for (const s of [-1, 1]) b.cyl(0.05 * S, 0.012, sx + s * 0.07 * S, dy + 0.045, dz + 0.045, '#fff6da', 'z', 8); slab(-0.1, 0.1, dy - 0.07, dy + 0.03, dz + 0.03, dz + 0.05, '#2a262c', 'BU'); slab(-0.085, 0.085, dy - 0.01, dy + 0.015, dz + 0.05, dz + 0.054, '#ffb52e', 'B'); slab(-sx - 0.15, -sx + 0.15, dy - 0.1, dy + 0.0, dz + 0.045, dz + 0.058, lin, 'BU'); // radio, glove box
  slab(-0.07, 0.07, c.floor, hy - 0.16, dz - 0.05, hz + 0.24, mat, 'ULR'); b.cap(0.014, [0, hy - 0.17, dz + 0.17], [0, hy + 0.02, dz + 0.12], '#c9ccd2', 5); b.ball(0.038, 0, hy + 0.04, dz + 0.115, c.pipe, 0); // between the seats
  for (const s of [-1, 1]) slab(sx + s * 0.07 - 0.04, sx + s * 0.07 + 0.04, hy - 0.2 * S, hy - 0.11 * S, hz - 0.345 * S, hz - 0.33 * S, '#2a262c', 'BU');
  // ---- seats: cushion, leaning back, open head rest
  const lean = 0.2, soft = (w, h, l, x, y, z, r, a = 0) => b.add(chamferBox(w, h, l, r), c.seat, x, y, z, a), seat = (x, z, w, me = 0) => { const y = hy - 0.105 * S; soft(w, 0.13, 0.34 * S, x, y - 0.065, z + 0.05, 0.05); slab(x - w * 0.4, x + w * 0.4, c.floor, y - 0.1, z - 0.02, z + 0.18, mat, 'LRFB'); if (me) { soft(w, 0.3 * S, 0.1, x, y + 0.14 * S, z + 0.255 * S, 0.045, lean); b.box(w * 0.62, 0.2 * S, 0.07, x, y + 0.13 * S, z + 0.232 * S, c.pipe, lean); return; } /* the driver's seat has a low back and no head rest: from the high camera behind the car those hid the person at the wheel */ soft(w, 0.5 * S, 0.1, x, y + 0.24 * S, z + 0.275 * S, 0.045, lean); b.box(w * 0.62, 0.34 * S, 0.07, x, y + 0.22 * S, z + 0.25 * S, c.pipe, lean);
    const h = y + 0.52 * S, q = z + 0.345 * S; for (const s of [-1, 1]) b.box(0.035, 0.17, 0.045, x + s * 0.13, h + 0.05, q, c.seat, lean); b.box(0.3, 0.07, 0.07, x, h + 0.145, q + 0.02, c.seat, lean); };
  const w = Math.min(0.46, (ci - 0.09) * 1) * (S > 1 ? 1 : S); seat(sx, hz, w, 1); seat(-sx, hz, w);
  const rz = hz + 0.6 * S, room = back - rz; if (room > 0.2) { const L = Math.min(0.42, room - 0.06); b.box(ci * 1.5, 0.15, L, 0, hy - 0.15, back - 0.1 - L / 2, c.seat); slab(-ci, ci, c.floor, hy - 0.2, back - 0.1 - L, back, mat, 'F'); b.box(ci * 1.7, belt - hy + 0.16, 0.12, 0, (belt + hy) / 2, back - 0.09, c.seat, 0.16); slab(-0.012, 0.012, hy - 0.05, belt + 0.03, back - 0.165, back - 0.15, c.pipe, 'F'); }
  else slab(-ci, ci, c.floor, hy - 0.05, rz - 0.06, back, mat, 'UF');
  // ---- steering wheel: turns about its own column
  const [wx, wy, wz] = c.wheel, R = c.rim, T = c.tilt; b.cap(0.022, [wx, wy - Math.sin(T) * 0.03, wz - 0.03], [wx, wy - 0.1, dz + 0.0], '#2a262c', 6);
  b.tag(PART.steer, [wx, wy, wz], () => { b.ring(R, 0.017, wx, wy, wz, '#2f2830', -T, 0, 18); for (const a of [0, 2.2, -2.2]) b.box(0.028, R, 0.014, wx - Math.sin(a) * R * 0.5, wy + Math.cos(a) * R * -0.5 * Math.cos(T), wz + Math.cos(a) * R * 0.5 * Math.sin(T), '#5a525c', -T, 0, 0); b.add(new THREE.CylinderGeometry(0.042, 0.05, 0.035, 8).rotateX(Math.PI / 2 - T), c.pipe, wx, wy, wz + 0.004); });
  // ---- the door: the piece of skin that was cut out, a lining, an arm rest, a window frame, handles
  const L = d1 - d0; b.tag(PART.door, [c.skin, 0, d0], () => {
    for (const g of door) b.parts.push(g); const y0 = c.sill + 0.015, y1 = belt - 0.01, m = (y0 + y1) / 2, zc = (d0 + d1) / 2; const li = Math.min(ci, c.skin - (c.slim || 0) - 0.04); slab(li + 0.012, li + 0.04, y0, y1, d0 + 0.012, d1 - 0.012, wall, c.slim ? 'L' : 'LR'); b.box(0.03, (y1 - y0) * 0.44, L * 0.74, li + 0.004, m - 0.02, zc, c.seat);
    slab(ci + 0.02, ox, y0, belt - 0.07, d1 - 0.03, d1 - 0.012, paint, 'B'); slab(ci + 0.02, ox, y0, y0 + 0.016, d0 + 0.012, d1 - 0.012, paint, 'D'); slab(ci + 0.02, ox, y0, belt - 0.07, d0 + 0.012, d0 + 0.03, paint, 'F'); slab(ci + 0.012, c.skin - 0.1, belt - 0.02, belt + 0.004, d0 + 0.012, d1 - 0.012, lin, 'UB');
    b.box(0.07, 0.05, L * 0.4, ci - 0.03, m + 0.06, d0 + L * 0.62, TRIM); slab(ci - 0.012, ci, y1 - 0.13, y1 - 0.09, d0 + L * 0.3, d0 + L * 0.42, '#c9ccd2'); // arm rest, inside handle
    const zt = Math.max(b.cab.zft + 0.07, d0 + 0.18), f = 0.024; b.cap(f, [w0, belt, d0 + 0.05], [w1 + 0.02, top - 0.045, zt], frame, 5); b.cap(f, [w1 + 0.02, top - 0.045, zt], [w1 + 0.02, top - 0.045, d1 - 0.05], frame, 5); b.cap(f, [w1 + 0.02, top - 0.045, d1 - 0.05], [w0, belt, d1 - 0.04], frame, 5);
    b.box(0.045, 0.045, 0.17, c.skin + 0.012, belt - 0.14, d1 - 0.17, '#e9e6df'); b.box(0.11, 0.08, 0.04, c.skin + 0.04, belt + 0.05, d0 + 0.07, TRIM);
  });
  // ---- people already inside: bodies to go with their heads
  riders.forEach(([x, z, st, sk, r, head], i) => { const cl = ['#fbf7ec', '#e07b35', '#5f8f6a', '#d8587a'][sk % 4], zz = Math.abs(z - hz) < 0.6 ? hz : Math.min(z, back - 0.34), y = head - r * 2.05, X0 = Math.sign(x) * (zz === hz ? sx : Math.abs(x)); b.cap(r * 0.6, [X0, y - 0.02, zz], [X0, y + r * 0.55, zz + 0.03], cl, 9, r * 0.5); for (const s of [-1, 1]) { b.cap(0.066, [X0 + s * 0.08, y - 0.06, zz - 0.02], [X0 + s * 0.09, y - 0.1, zz - 0.22], '#4a5570', 6); b.cap(0.045, [X0 + s * r * 0.6, y + r * 0.6, zz], [X0 + s * 0.12, y + 0.02, zz - 0.2], cl, 6); } riders[i].at = [X0, zz + 0.03]; });
  b.piv[PART.door] = new THREE.Vector3(c.skin, 0, d0); b.piv[PART.steer] = new THREE.Vector3(wx, wy, wz);
}
export const pivots = (model, piv) => { const c = CAB[model]; if (c) { piv[PART.door] ||= new THREE.Vector3(c.skin, 0, c.door[0]); piv[PART.steer] ||= new THREE.Vector3(...c.wheel); } };
