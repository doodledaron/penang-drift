import * as THREE from 'three';
import { Builder, shadowMat, toy, bendy } from './lib.js';
import { SKIN } from './characters.js';
import { softTex } from './vehicles.js';
// The cast of the street life: people, animals, birds and the few things they use.
// All of them live in ONE mesh. Every vertex knows its bone, all bones sit in one small texture that is written once a frame, and the index list
// holds only who is on stage. So the whole cast is one draw call, plus one for shadows and one for steam (see life.js).
// Nothing is created after load: an actor is taken from the troupe, put somewhere, and given back.
const INK = '#2a1f22', WHITE = '#fbf7ec', ROW = 32;
const smooth = (t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };

// ---- low-poly helpers
function limb(b, A, B, r0, r1, c, seg = 6) { // a sausage of 24 triangles: two rings and two poles, shaded round
  const d = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), v = new THREE.Vector3(), p = [], n = [], ix = [];
  const put = (x, y, z, a, h, e) => { v.set(x, y, z).applyQuaternion(q); p.push(v.x + A[0], v.y + A[1], v.z + A[2]); v.set(a, h, e).applyQuaternion(q); n.push(v.x, v.y, v.z); };
  put(0, -r0 * 0.7, 0, 0, -1, 0); for (const [y, r, h] of [[0, r0, -0.25], [L, r1, 0.25]]) for (let i = 0; i < seg; i++) { const a = (i / seg) * 6.28318, s = Math.sin(a), k = Math.cos(a); put(s * r, y, k * r, s, h, k); } put(0, L + r1 * 0.7, 0, 0, 1, 0);
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg, a = 1 + i, e = 1 + j, u = a + seg, w = e + seg; ix.push(0, e, a, a, e, u, e, w, u, u, w, 1 + seg * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); return b.add(g, c);
}
function plate(b, pts, c, up = [0, 1, 0]) { // flat fan: wings, tails, cloth. Seen from both sides
  const g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pts.flatMap(() => up), 3)); for (let i = 1; i < pts.length - 1; i++) ix.push(0, i, i + 1); g.setIndex(ix); return b.add(g, c);
}
const cone = (b, r, h, x, y, z, c, seg = 5, rx = 0, rz = 0) => b.add(new THREE.ConeGeometry(r, h, seg, 1), c, x, y, z, rx, 0, rz);

// ---- people. Feet on y = 0, facing +z, 1.45 m tall at scale 1 (a vinyl toy: the head is a third of it)
export const HIP = 0.38, TH = 0.18, SH = 0.16, ANK = 0.04, SHO = 0.72, ARM = 0.17;
const MAN = { // bone: parent, resting place
  par: [-1, 0, 1, 1, 3, 1, 5, 0, 7, 8, 0, 10, 11],
  piv: [[0, HIP, 0], [0, HIP + 0.03, 0], [0, 0.8, 0], [-0.19, SHO, 0], [-0.19, SHO - ARM, 0], [0.19, SHO, 0], [0.19, SHO - ARM, 0], [-0.095, HIP, 0], [-0.095, HIP - TH, 0], [-0.095, ANK, 0], [0.095, HIP, 0], [0.095, HIP - TH, 0], [0.095, ANK, 0]],
};
function man(P, o) { // o: skin hair hc top shirt pants shoe lady glasses belt pack belly beard
  const c = SKIN[o.skin ?? 1], R = 0.335, y = 1.12, hc = o.hc || '#2f2528', H = R * 1.07, w = 0.185 * (o.belly || 1), long = o.long, sleeve = o.top === 'singlet' ? c : o.shirt, wide = o.lady ? 0.9 : 1;
  P(2, (b) => { b.orb(R, R * 0.98, R * 0.96, 0, y, 0, c, 10); });
  P(2, (b) => { const h = o.hair;
    if (h === 'bald') b.shell(H, 0, y, 0, hc, { gap: 1.2, from: 1.08, to: 2.32, ws: 12, hs: 3 });
    if (h === 'short' || h === 'bun' || h === 'tail' || h === 'bob') b.shell(H, 0, y + R * 0.03, -R * 0.02, hc, { to: h === 'bob' ? 1.8 : 1.66, ws: 10, hs: 4, rx: -0.5 });
    if (h === 'bob') b.shell(H * 1.04, 0, y, 0, hc, { gap: 0.9, from: 0.8, to: 2.2, ws: 9, hs: 2 });
    if (h === 'bun') b.orb(R * 0.36, R * 0.36, R * 0.36, 0, y + R * 0.8, -R * 0.75, hc, 6);
    if (h === 'perm') { b.shell(H * 1.1, 0, y + R * 0.08, -R * 0.04, hc, { to: 1.75, ws: 10, hs: 4, rx: -0.5 }); for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; b.orb(R * 0.36, R * 0.34, R * 0.36, Math.sin(a) * R * 0.72, y + R * (0.66 + 0.1 * Math.cos(a)), Math.cos(a) * R * 0.55 - R * 0.22, hc, 6); } }
    if (h === 'tail') limb(b, [0, y + 0.1, -R * 1.05], [0, y - 0.22, -R * 1.25], 0.085, 0.04, hc, 5);
    if (h === 'tudung') { b.shell(H * 1.05, 0, y, -R * 0.03, hc, { gap: 0.84, from: 0.62, to: 2.62, ws: 10, hs: 4 }); b.shell(H * 1.05, 0, y, -R * 0.03, hc, { to: 0.66, ws: 10, hs: 1 }); b.orb(R * 0.86, R * 0.42, R * 0.78, 0, y - R * 0.98, 0, hc, 8); }
    if (h === 'cap') { b.shell(H * 1.02, 0, y + R * 0.08, 0, o.hatc || '#d8402f', { to: 1.42, ws: 10, hs: 3, rx: -0.12 }); b.orb(R * 0.62, R * 0.07, R * 0.5, 0, y + R * 0.3, R * 0.92, o.hatc || '#d8402f', 7, 0.18); }
    if (h === 'hat') { b.shell(H, 0, y, 0, hc, { gap: 1.05, from: 1.0, to: 2.0, ws: 8, hs: 2 }); b.cyl(R * 1.36, 0.045, 0, y + R * 0.52, 0, '#e9d3a0', 'y', 12); b.shell(R * 0.98, 0, y + R * 0.42, 0, '#e9d3a0', { to: 1.5, ws: 9, hs: 3 }); }
    if (h === 'cone') b.add(new THREE.ConeGeometry(R * 1.45, R * 0.95, 12, 1, true), '#e2c688', 0, y + R * 0.95, 0);
  });
  P(2, (b) => { // the face goes first when they are far away
    for (const e of [-1, 1]) { if (o.hair !== 'tudung') b.orb(R * 0.14, R * 0.2, R * 0.15, e * R * 0.98, y - R * 0.06, 0, c, 4); b.orb(R * 0.17, R * 0.06, R * 0.05, e * R * 0.36, y - R * 0.02, R * 0.9, INK, 5, 0, e * 0.38); b.orb(R * 0.19, R * 0.05, R * 0.05, e * R * 0.36, y + R * 0.24, R * 0.89, o.grey ? '#a09a94' : INK, 5, -0.2, e * 0.38, e * -0.1); if (o.glasses) b.ring(R * 0.235, R * 0.03, e * R * 0.36, y - R * 0.03, R * 0.99, '#5a5a62', 0, e * 0.3, 8); if (o.lady || o.kid) b.orb(R * 0.13, R * 0.08, R * 0.04, e * R * 0.56, y - R * 0.26, R * 0.77, '#e8836f', 4, 0, e * 0.65); }
    b.orb(R * 0.13, R * 0.12, R * 0.12, 0, y - R * 0.15, R * 0.97, c, 5); b.orb(R * 0.17, R * 0.045, R * 0.05, 0, y - R * 0.42, R * 0.86, '#6b2f2a', 5, 0.4); if (o.beard) b.orb(R * 0.24, R * 0.06, R * 0.07, 0, y - R * 0.3, R * 0.93, hc, 5);
  }, 1);
  P(1, (b) => { limb(b, [0, HIP + 0.05, 0], [0, 0.69, 0], w * 1.04, w * 0.8 * wide, o.shirt, 9); if (o.apron) b.box(0.27, 0.36, 0.05, 0, 0.5, w * 0.95, o.apron, -0.06); if (o.pack) b.box(0.3, 0.34, 0.16, 0, 0.6, -w - 0.06, o.pack); });
  P(1, (b) => { if (o.stripe) for (const e of [0.5, 0.6]) b.cyl(w * 1.06, 0.045, 0, e, 0, o.stripe, 'y', 9, w * 1.0); if (o.top === 'singlet') for (const e of [-1, 1]) b.orb(0.07, 0.06, 0.09, e * 0.15, 0.73, 0, c, 5); if (o.tie) b.box(0.05, 0.2, 0.02, 0, 0.6, w * 0.96, o.tie, -0.1); }, 1);
  P(0, (b) => { if (long) b.add(new THREE.CylinderGeometry(w * 0.98, long === 2 ? 0.2 : 0.245, long === 2 ? 0.36 : 0.26, 9, 1, true), o.pants, 0, long === 2 ? 0.27 : 0.33, 0); else b.orb(w * 1.03, 0.12, w * 1.03, 0, HIP + 0.02, 0, o.pants, 7); });
  for (const e of [-1, 1]) { const x = e * 0.19, l = e * 0.095, a = e < 0 ? 3 : 5, g = e < 0 ? 7 : 10, pl = o.short && !long;
    P(a, (b) => limb(b, [x, SHO - 0.02, 0], [x, SHO - ARM, 0], 0.066, 0.056, sleeve, 5)); P(a + 1, (b) => limb(b, [x, SHO - ARM, 0], [x, SHO - ARM * 2 + 0.02, 0], 0.054, 0.05, o.sleeves ? sleeve : c, 5)); P(a + 1, (b) => b.orb(0.07, 0.07, 0.07, x, SHO - ARM * 2, 0, c, 5));
    P(g, (b) => limb(b, [l, HIP - 0.02, 0], [l, HIP - TH, 0], 0.085, 0.072, o.pants, 6)); P(g + 1, (b) => limb(b, [l, HIP - TH, 0], [l, ANK + 0.03, 0], 0.066, 0.052, pl ? c : o.pants, 5)); P(g + 2, (b) => b.orb(0.075, 0.052, 0.125, l, 0.045, 0.045, o.shoe || '#7a4a30', 6)); }
}

// ---- four legs. Bones: body, head, ears, three tail pieces, then upper and lower leg for front left, front right, back left, back right
const quad = (h, L, w, neck, tail, tl) => { const par = [-1, 0, 1, 1, 0, 4, 5], piv = [[0, h, 0], neck, [-0.09, neck[1] + 0.16, neck[2] + 0.06], [0.09, neck[1] + 0.16, neck[2] + 0.06], tail, [tail[0], tail[1], tail[2] - tl], [tail[0], tail[1], tail[2] - tl * 2]]; for (const [z, s] of [[L, -1], [L, 1], [-L, -1], [-L, 1]]) { par.push(0, par.length); piv.push([s * w, h - 0.02, z], [s * w, h * 0.5, z]); } return { par, piv, h, L }; };
const DOG = quad(0.42, 0.21, 0.09, [0, 0.52, 0.27], [0, 0.5, -0.29], 0.12), CAT = quad(0.27, 0.13, 0.06, [0, 0.34, 0.18], [0, 0.31, -0.19], 0.13), APE = quad(0.34, 0.14, 0.08, [0, 0.42, 0.18], [0, 0.36, -0.2], 0.2);
const tails = (P, k, r, c, tip = c) => { const [, , , , t, u, v] = k.piv, d = t[2] - u[2]; P(4, (b) => limb(b, t, u, r, r * 0.85, c, 5)); P(5, (b) => limb(b, u, v, r * 0.85, r * 0.7, c, 5)); P(6, (b) => limb(b, v, [v[0], v[1], v[2] - d * 0.9], r * 0.7, r * 0.4, tip, 5)); };
const legs4 = (P, k, r, c, paw) => { for (let i = 0; i < 4; i++) { const u = k.piv[7 + i * 2], l = k.piv[8 + i * 2]; P(7 + i * 2, (b) => limb(b, u, l, r * (i > 1 ? 1.45 : 1.2), r, c, 5)); P(8 + i * 2, (b) => { limb(b, l, [l[0], r * 0.8, l[2]], r, r * 0.85, c, 5); b.orb(r * 1.15, r * 0.75, r * 1.5, l[0], r * 0.7, l[2] + r * 0.5, paw, 5); }); } };
function dog(P, { c, belly = c, ear = c, tip = c, patch }) {
  P(0, (b) => { b.orb(0.145, 0.15, 0.19, 0, 0.46, 0.15, c, 8); b.orb(0.125, 0.125, 0.2, 0, 0.445, -0.14, patch || c, 8); limb(b, [0, 0.4, 0.2], [0, 0.4, -0.15], 0.09, 0.08, belly, 6); limb(b, [0, 0.52, 0.2], [0, 0.64, 0.31], 0.1, 0.085, c, 6); });
  P(1, (b) => { b.orb(0.17, 0.16, 0.17, 0, 0.7, 0.36, c, 8); limb(b, [0, 0.655, 0.44], [0, 0.645, 0.58], 0.085, 0.066, belly, 6); b.orb(0.035, 0.03, 0.03, 0, 0.68, 0.645, INK, 5); });
  P(1, (b) => { for (const s of [-1, 1]) b.orb(0.024, 0.03, 0.02, s * 0.07, 0.735, 0.515, INK, 4); b.orb(0.035, 0.012, 0.05, 0, 0.585, 0.58, '#e8707a', 4); }, 1);
  for (const s of [-1, 1]) P(s < 0 ? 2 : 3, (b) => cone(b, 0.062, 0.16, s * 0.1, 0.87, 0.34, ear, 4, -0.1, s * -0.25)); tails(P, DOG, 0.042, c, tip); legs4(P, DOG, 0.042, c, belly);
}
function cat(P, { c, belly = c, stripe }) {
  P(0, (b) => { b.orb(0.095, 0.1, 0.13, 0, 0.29, 0.09, c, 7); b.orb(0.1, 0.105, 0.14, 0, 0.285, -0.1, c, 7); if (stripe) for (const z of [-0.14, -0.05, 0.04]) b.ring(0.098, 0.014, 0, 0.29, z, stripe, 0, 0, 7); });
  P(1, (b) => { b.orb(0.135, 0.12, 0.12, 0, 0.45, 0.25, c, 8); b.orb(0.06, 0.045, 0.04, 0, 0.415, 0.35, belly, 6); });
  P(1, (b) => { for (const s of [-1, 1]) b.orb(0.024, 0.026, 0.014, s * 0.055, 0.465, 0.36, '#8fbf3f', 5); b.orb(0.014, 0.01, 0.01, 0, 0.432, 0.385, '#e8707a', 4); }, 1);
  for (const s of [-1, 1]) P(s < 0 ? 2 : 3, (b) => cone(b, 0.05, 0.1, s * 0.085, 0.565, 0.24, c, 4, 0, s * -0.2)); tails(P, CAT, 0.03, c, stripe || c); legs4(P, CAT, 0.03, c, belly);
}
function ape(P, { c, face, belly, ring }) { // macaque, or the grey leaf monkey with white rings round its eyes
  P(0, (b) => { b.orb(0.12, 0.13, 0.16, 0, 0.36, 0.09, c, 7); b.orb(0.13, 0.13, 0.15, 0, 0.34, -0.1, c, 7); limb(b, [0, 0.3, 0.1], [0, 0.29, -0.1], 0.08, 0.08, belly, 6); });
  P(1, (b) => { b.orb(0.15, 0.145, 0.14, 0, 0.54, 0.24, c, 8); b.orb(0.1, 0.095, 0.05, 0, 0.525, 0.345, face, 7); if (ring) for (const s of [-1, 1]) b.ring(0.042, 0.014, s * 0.05, 0.55, 0.385, ring, 0, s * 0.2, 7); b.orb(0.055, 0.04, 0.045, 0, 0.485, 0.385, ring || face, 6); });
  P(1, (b) => { for (const s of [-1, 1]) b.orb(0.02, 0.022, 0.014, s * 0.05, 0.55, 0.395, INK, 4); }, 1);
  for (const s of [-1, 1]) P(s < 0 ? 2 : 3, (b) => b.orb(0.05, 0.055, 0.03, s * 0.155, 0.55, 0.24, face, 5)); tails(P, APE, 0.03, c); legs4(P, APE, 0.036, c, face);
}

// ---- birds. Bones: body, head, left wing in/out, right wing in/out, tail, legs. Built with the wings spread
const birdRig = (h, k, span) => ({ par: [-1, 0, 0, 2, 0, 4, 0, 0, 0], piv: [[0, h, 0], [0, h + 0.05 * k, 0.12 * k], [-0.05 * k, h + 0.05 * k, 0.03 * k], [-0.05 * k - span * 0.42, h + 0.05 * k, 0.03 * k], [0.05 * k, h + 0.05 * k, 0.03 * k], [0.05 * k + span * 0.42, h + 0.05 * k, 0.03 * k], [0, h, -0.13 * k], [-0.04 * k, h - 0.05 * k, -0.02 * k], [0.04 * k, h - 0.05 * k, -0.02 * k]], h, k, span });
function wing(P, r, o, chord = 0.17) { const { h, k, span } = r, y = h + 0.05 * k, c = chord * k, a = span * 0.42; for (const s of [-1, 1]) { const x = s * 0.05 * k, i = s < 0 ? 2 : 4; P(i, (b) => { plate(b, [[x, y, c * 0.5], [x + s * a, y, c * 0.62], [x + s * a, y, -c * 0.45], [x, y, -c * 0.6]], o.wing); if (o.bar) plate(b, [[x + s * a * 0.45, y + 0.004, c * 0.1], [x + s * a, y + 0.004, c * 0.16], [x + s * a, y + 0.004, -c * 0.2], [x + s * a * 0.45, y + 0.004, -c * 0.26]], o.bar); }); P(i + 1, (b) => plate(b, [[x + s * a, y, c * 0.62], [x + s * span * 0.78, y, c * 0.36], [x + s * span, y, -c * 0.2], [x + s * span * 0.8, y, -c * 0.42], [x + s * a, y, -c * 0.45]], o.tipc || o.wing)); } }
function bird(P, r, o) {
  const { h, k } = r, t = o.tail || 0.16; P(0, (b) => { b.orb(0.075 * k, 0.078 * k, 0.15 * k, 0, h, 0, o.c, 7, -0.12); if (o.belly) b.orb(0.06 * k, 0.06 * k, 0.11 * k, 0, h - 0.025 * k, 0.02 * k, o.belly, 6); if (o.neck) limb(b, [0, h + 0.02 * k, 0.09 * k], [0, h + 0.09 * k, 0.13 * k], 0.055 * k, 0.045 * k, o.neck, 5); });
  P(1, (b) => { b.orb(0.055 * k, 0.055 * k, 0.06 * k, 0, h + 0.12 * k, 0.15 * k, o.head || o.c, 6); cone(b, 0.022 * k, (o.beak || 0.06) * k, 0, h + 0.11 * k, (0.2 + (o.beak || 0.06) * 0.45) * k, o.bc || '#4a3a38', 4, 1.57); if (o.comb) { for (let i = 0; i < 3; i++) b.orb(0.012 * k, 0.03 * k * o.comb, 0.022 * k, 0, h + 0.18 * k, (0.115 + i * 0.035) * k, '#e0332a', 4); b.orb(0.018 * k, 0.035 * k, 0.02 * k, 0, h + 0.05 * k, 0.2 * k, '#e0332a', 4); } });
  if (o.eye) P(1, (b) => { for (const s of [-1, 1]) b.orb(0.014 * k, 0.014 * k, 0.014 * k, s * 0.045 * k, h + 0.13 * k, 0.17 * k, o.eye, 4); }, 1);
  wing(P, r, o, o.chord); P(6, (b) => { if (o.plume) for (let i = 0; i < 4; i++) limb(b, [0, h + 0.02 * k, -0.12 * k], [0.02 * (i - 1.5) * k, h + (0.2 - i * 0.045) * k, (-0.24 - i * 0.03) * k], 0.035 * k, 0.012 * k, i % 2 ? '#1f6a55' : '#2b2f3a', 4); else plate(b, o.fork ? [[0, h, -0.12 * k], [0.02 * k, h, -0.16 * k], [0.07 * k, h, -0.34 * k], [0, h, -0.2 * k], [-0.07 * k, h, -0.34 * k], [-0.02 * k, h, -0.16 * k]] : [[-0.035 * k, h, -0.11 * k], [0.035 * k, h, -0.11 * k], [0.065 * k, h, (-0.12 - t) * k], [-0.065 * k, h, (-0.12 - t) * k]], o.tailc || o.wing); });
  if (h > 0.02) for (const s of [-1, 1]) P(s < 0 ? 7 : 8, (b) => { b.box(0.014 * k, h - 0.05 * k, 0.014 * k, s * 0.04 * k, (h - 0.05 * k) / 2, -0.02 * k, o.leg || '#e07a5a'); b.box(0.03 * k, 0.01, 0.07 * k, s * 0.04 * k, 0.006, 0, o.leg || '#e07a5a'); });
}

// ---- things people use. Bone 0 is the thing itself; it is held by a hand or stands on the ground
const one = { par: [-1], piv: [[0, 0, 0]] };
const tube = (b, r, h, x, y, z, c, seg = 8, r2 = r) => b.add(new THREE.CylinderGeometry(r2, r, h, seg), c, x, y, z), disc = (b, r, x, y, z, c, seg = 6) => { const p = []; for (let i = 0; i < seg; i++) { const a = (-i / seg) * 6.28318; p.push([x + Math.cos(a) * r, y, z + Math.sin(a) * r]); } plate(b, p, c); };
const cupOf = (b, x, y, z, tea = '#2b1710') => { disc(b, 0.09, x, y + 0.012, z, WHITE); tube(b, 0.05, 0.085, x, y + 0.055, z, WHITE, 6, 0.062); disc(b, 0.055, x, y + 0.101, z, tea); };
const stool = (b, x, z, c) => { tube(b, 0.17, 0.34, x, 0.17, z, c, 8, 0.13); };
const THINGS = {
  brolly: [one, (P, c) => P(0, (b) => { b.cyl(0.014, 1.3, 0, 0.55, 0, '#4a3a38', 'y', 4); const g = new THREE.ConeGeometry(0.58, 0.3, 8, 1, true); b.add(g, c, 0, 1.12, 0); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.39, e = a + 0.785, r = 0.578; plate(b, [[0, 1.277, 0], [Math.sin(a) * r, 0.975, Math.cos(a) * r], [Math.sin(e) * r, 0.975, Math.cos(e) * r]], '#fff3dc', [Math.sin(a) * 0.4, 0.9, Math.cos(a) * 0.4]); } })],
  bag: [one, (P, c) => P(0, (b) => { for (const s of [-1, 1]) limb(b, [0, 0, 0], [0, -0.12, s * 0.06], 0.008, 0.008, c, 3); b.box(0.12, 0.2, 0.2, 0, -0.21, 0, c); b.orb(0.07, 0.06, 0.08, 0, -0.11, 0, '#6fae4a', 5); })],
  broom: [one, (P) => P(0, (b) => { limb(b, [0, 0.35, -0.05], [0, -0.42, 0.18], 0.014, 0.014, '#a9743f', 4); b.add(new THREE.ConeGeometry(0.13, 0.36, 7, 1, true), '#d9b05a', 0, -0.55, 0.23, -0.28); })],
  phone: [one, (P) => P(0, (b) => { b.box(0.1, 0.17, 0.02, 0, 0.04, 0.03, '#24262e'); plate(b, [[-0.04, -0.03, 0.045], [0.04, -0.03, 0.045], [0.04, 0.11, 0.045], [-0.04, 0.11, 0.045]], '#cfe9ff', [0, 0, 1]); })],
  paper: [one, (P) => { P(0, (b) => { for (const s of [-1, 1]) { plate(b, [[0, 0.17, 0], [s * 0.29, 0.16, 0.05], [s * 0.29, -0.2, 0.05], [0, -0.19, 0]], '#f1ede2', [0, 0.3, 1]); for (let i = 0; i < 4; i++) plate(b, [[s * 0.03, 0.1 - i * 0.07, -0.012], [s * 0.26, 0.095 - i * 0.07, 0.03], [s * 0.26, 0.065 - i * 0.07, 0.03], [s * 0.03, 0.07 - i * 0.07, -0.012]], i ? '#a8a29c' : '#3a3640', [0, 0, -1]); } }); }],
  cart: [one, (P) => P(0, (b) => { b.box(0.34, 0.46, 0.26, 0, 0.42, 0.04, '#c8372d'); b.box(0.36, 0.1, 0.28, 0, 0.66, 0.04, '#2f6fb5'); for (const s of [-1, 1]) { limb(b, [s * 0.14, 0.2, -0.1], [s * 0.14, 0.92, -0.26], 0.014, 0.014, '#aeb6bc', 4); b.cyl(0.1, 0.04, s * 0.18, 0.1, 0, '#24262e', 'x', 8); } b.box(0.3, 0.03, 0.03, 0, 0.92, -0.26, '#aeb6bc'); limb(b, [0.08, 0.68, 0.08], [0.16, 1.0, 0.12], 0.045, 0.02, '#5fa84a', 5); b.orb(0.07, 0.07, 0.07, -0.08, 0.74, 0.06, '#f0913a', 5); })], // market trolley
  bike: [{ par: [-1, 0, 0, 0], piv: [[0, 0, 0], [0, 0.28, 0.48], [0, 0.28, -0.46], [0, 0.27, -0.02]] }, (P, c) => { P(0, (b) => { for (const [A, B] of [[[0, 0.28, 0.48], [0, 0.88, 0.3]], [[0, 0.7, 0.35], [0, 0.27, -0.02]], [[0, 0.62, -0.2], [0, 0.27, -0.02]], [[0, 0.66, 0.34], [0, 0.55, -0.18]], [[0, 0.28, -0.46], [0, 0.27, -0.02]], [[0, 0.28, -0.46], [0, 0.55, -0.18]]]) limb(b, A, B, 0.022, 0.022, c, 4); b.box(0.42, 0.03, 0.03, 0, 0.9, 0.28, '#8f979f'); b.box(0.13, 0.05, 0.22, 0, 0.63, -0.22, '#5a2f1a'); b.box(0.28, 0.2, 0.2, 0, 0.78, 0.5, '#b98a4a'); });
    for (const [i, z] of [[1, 0.48], [2, -0.46]]) P(i, (b) => { b.ring(0.25, 0.026, 0, 0.28, z, '#24262e', 0, 1.571, 12); for (let q = 0; q < 3; q++) { const a = q * 1.047; b.box(0.008, 0.48, 0.012, 0, 0.28, z, '#c8ced3', a); } }); P(3, (b) => { b.box(0.03, 0.2, 0.03, 0.05, 0.18, -0.02, '#8f979f'); b.box(0.03, 0.2, 0.03, -0.05, 0.36, -0.02, '#8f979f'); }); }],
  ball: [one, (P) => P(0, (b) => { b.orb(0.14, 0.14, 0.14, 0, 0, 0, WHITE, 8); for (const [x, y, z] of [[0, 0.1, 0.09], [0.1, 0, 0.09], [-0.1, -0.03, 0.08], [0, 0.08, -0.1], [0.05, -0.1, -0.08]]) b.orb(0.045, 0.045, 0.045, x, y, z, '#2f6fb5', 4); })],
  // round marble table, dark wood legs, cups, toast and half-boiled eggs; four stools
  table: [one, (P) => { P(0, (b) => { b.cyl(0.5, 0.05, 0, 0.62, 0, '#f1ede6', 'y', 14); tube(b, 0.42, 0.05, 0, 0.575, 0, '#6b3f28', 10); tube(b, 0.07, 0.56, 0, 0.29, 0, '#5a3524', 6); tube(b, 0.26, 0.04, 0, 0.02, 0, '#5a3524', 8); for (const [x, z] of [[0, 0.72], [0.72, 0], [0, -0.72]]) stool(b, x, z, '#8a5230'); cupOf(b, 0.05, 0.645, 0.3); cupOf(b, -0.05, 0.645, -0.3, '#a8683a'); cupOf(b, 0.3, 0.645, -0.04, '#a8683a'); }); P(0, (b) => { b.cyl(0.13, 0.015, -0.24, 0.655, 0.1, '#8fc3d8', 'y', 8); for (let i = 0; i < 3; i++) b.box(0.15, 0.03, 0.06, -0.24, 0.675 + i * 0.012, 0.05 + i * 0.05, i % 2 ? '#d99a4a' : '#b8702f'); b.box(0.1, 0.12, 0.08, 0.05, 0.7, 0.02, '#e23b2e'); }, 1); }],
  // the counter: glazed tiles in front, steel boiler, long-spout kettles, a row of cups. fan, falling tea, two mugs are moving parts
  bar: [{ par: [-1, 0, 0, 0, 0], piv: [[0, 0, 0], [0, 3.02, 0.5], [0, 1, -0.4], [0, 0, 0], [0, 0, 0]] }, (P) => {
    P(0, (b) => { b.box(1.5, 0.84, 0.5, 0, 0.42, 0, '#2f8f7a'); b.box(1.6, 0.06, 0.6, 0, 0.87, 0, '#f1ede6'); for (let i = 0; i < 5; i++) b.box(0.2, 0.2, 0.02, -0.56 + i * 0.28, 0.48, 0.255, i % 2 ? '#ffd25c' : '#fff6e2', 0, 0, 0.785); b.cyl(0.17, 0.42, -0.5, 1.1, -0.04, '#c8ced3', 'y', 10); b.cyl(0.18, 0.05, -0.5, 1.33, -0.04, '#8f979f', 'y', 10, 0.06); for (const x of [-0.16, 0.08]) { b.cyl(0.095, 0.26, x, 1.03, -0.08, '#d5dade', 'y', 8, 0.075); limb(b, [x + 0.07, 1.0, 0], [x + 0.17, 1.2, 0.08], 0.022, 0.014, '#d5dade', 4); } for (let i = 0; i < 4; i++) cupOf(b, 0.28 + (i % 2) * 0.17, 0.9, 0.08 + (i >> 1) * 0.15, i % 2 ? '#a8683a' : '#2b1710'); });
    P(0, (b) => { b.cyl(0.02, 0.3, 0, 3.2, 0.5, '#8f979f', 'y', 5); for (const x of [0.46, 0.58, 0.7]) b.cyl(0.05, 0.2, x, 1.0, -0.14, ['#e0a23a', '#c4303a', '#6b4a35'][Math.round((x - 0.46) / 0.12)], 'y', 6); }, 1);
    P(1, (b) => { b.cyl(0.1, 0.12, 0, 3.02, 0.5, '#e9e4d8', 'y', 8); for (let i = 0; i < 4; i++) { const a = i * 1.571; b.box(0.13, 0.015, 0.62, Math.sin(a) * 0.4, 3.0, 0.5 + Math.cos(a) * 0.4, '#a9743f', 0.12, a); } });
    P(2, (b) => b.cyl(0.018, 1, 0, 0.5, -0.4, '#c98a54', 'y', 5)); for (const i of [3, 4]) P(i, (b) => { b.cyl(0.07, 0.13, 0, 0, 0, '#d5dade', 'y', 8, 0.085); b.cyl(0.075, 0.006, 0, 0.066, 0, '#b87842', 'y', 8); });
  }],
  chess: [{ par: [-1, 0], piv: [[0, 0, 0], [0, 0.6, 0]] }, (P) => { P(0, (b) => { b.box(0.72, 0.05, 0.72, 0, 0.54, 0, '#c98a54'); for (const [x, z] of [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]]) b.box(0.06, 0.52, 0.06, x, 0.26, z, '#8a5a33'); b.box(0.58, 0.012, 0.58, 0, 0.572, 0, '#f6e3b4'); for (const z of [-0.95, 0.95]) stool(b, 0, z, '#d8402f');  }); P(0, (b) => { for (let i = 0; i < 11; i++) b.cyl(0.036, 0.03, ((i * 5) % 7) * 0.075 - 0.22, 0.593, ((i * 3) % 8) * 0.07 - 0.24, i % 2 ? '#fff6e2' : '#e9d3a0', 'y', 6); }, 1); P(1, (b) => b.cyl(0.04, 0.035, 0, 0.6, 0, '#c8372d', 'y', 6)); }],
  // clothes line: two posts, six pieces that swing on their own
  line: [{ par: [-1, 0, 0, 0, 0, 0, 0], piv: [[0, 0, 0], ...[-1.35, -0.8, -0.25, 0.3, 0.85, 1.35].map((x) => [x, 1.72, 0])] }, (P) => { P(0, (b) => { for (const x of [-1.8, 1.8]) { b.cyl(0.035, 1.8, x, 0.9, 0, '#8a6a4a', 'y', 5); b.box(0.05, 0.05, 0.5, x, 1.74, 0, '#8a6a4a'); } b.box(3.6, 0.015, 0.015, 0, 1.73, 0, '#e8e4da'); });
    [[-1.35, '#5fb0d0', 0], [-0.8, '#fff3dc', 1], [-0.25, '#e8707a', 0], [0.3, '#8fc3b4', 2], [0.85, '#ffc93c', 0], [1.35, '#b48fd0', 1]].forEach(([x, c, k], i) => P(i + 1, (b) => { const y = 1.72; if (k === 0) { b.box(0.3, 0.42, 0.03, x, y - 0.24, 0, c); for (const s of [-1, 1]) b.box(0.13, 0.15, 0.028, x + s * 0.2, y - 0.12, 0, c, 0, 0, s * 0.5); } else if (k === 1) b.box(0.44, 0.72, 0.016, x, y - 0.37, 0, c); else for (const s of [-1, 1]) b.box(0.13, 0.46, 0.03, x + s * 0.07, y - 0.26, 0, c, 0, 0, s * 0.06); })); }],
  // bamboo pole out of an upstairs window with the washing on it
  pole: [{ par: [-1, 0, 0, 0], piv: [[0, 0, 0], [0.35, 0, 0], [0.8, 0, 0], [1.2, 0, 0]] }, (P) => { P(0, (b) => limb(b, [-0.4, -0.06, 0], [1.55, 0.05, 0], 0.025, 0.02, '#c9a45a', 5)); [[0.35, '#fff3dc', 0.36, 0.6], [0.8, '#e8707a', 0.32, 0.46], [1.2, '#5fb0d0', 0.3, 0.4]].forEach(([x, c, w, h], i) => P(i + 1, (b) => { b.box(w, h, 0.02, x, -h / 2 + 0.01, 0, c); if (i) for (const s of [-1, 1]) b.box(0.12, 0.15, 0.02, x + s * w * 0.62, -0.1, 0, c, 0, 0, s * 0.5); })); }],
  lamp: [{ par: [-1, 0], piv: [[0, 0, 0], [0, -0.32, 0]] }, (P, c) => { P(0, (b) => { b.box(0.012, 0.16, 0.012, 0, -0.06, 0, '#3a2430'); b.orb(0.2, 0.17, 0.2, 0, -0.27, 0, c, 7); b.cyl(0.09, 0.05, 0, -0.11, 0, '#ffc23d', 'y', 7); b.cyl(0.09, 0.05, 0, -0.43, 0, '#ffc23d', 'y', 7); }); P(1, (b) => { b.cyl(0.03, 0.24, 0, -0.56, 0, '#ffc23d', 'y', 5); }); }], // red lantern under the awning
  // wau: the crescent kite of the north, with streamers
  kite: [{ par: [-1, 0, 1, 2, -1], piv: [[0, 0, 0], [0, -0.75, 0], [0, -1.3, 0], [0, -1.85, 0], [0, 0, 0]] }, (P, c) => { P(0, (b) => { plate(b, [[0, 0.75, 0], [0.95, 0.28, 0], [0.5, 0.05, 0], [0, 0.12, 0], [-0.5, 0.05, 0], [-0.95, 0.28, 0]], c, [0, 0.2, 1]); plate(b, [[0, 0.62, 0.01], [0.45, 0.3, 0.01], [0, 0.2, 0.01], [-0.45, 0.3, 0.01]], '#ffd25c', [0, 0.2, 1]); plate(b, [[0, 0.12, 0], [0.13, -0.4, 0], [0, -0.45, 0], [-0.13, -0.4, 0]], c, [0, 0.2, 1]); plate(b, [[0, -0.38, 0], [0.62, -0.3, 0], [0.34, -0.72, 0], [0, -0.75, 0], [-0.34, -0.72, 0], [-0.62, -0.3, 0]], '#2a9d8f', [0, 0.2, 1]); }); for (let i = 0; i < 3; i++) P(1 + i, (b) => { const y = -0.75 - i * 0.55; for (const s of [-1, 1]) plate(b, [[s * 0.1, y, 0], [s * 0.2, y, 0], [s * 0.2, y - 0.55, 0], [s * 0.1, y - 0.55, 0]], i % 2 ? c : '#ffd25c', [0, 0.2, 1]); }); P(4, (b) => b.box(0.02, 1, 0.02, 0, -0.5, 0, '#fff6e2')); }],
  sampan: [one, (P, c) => P(0, (b) => { b.prof([[-2.3, 0.75], [-1.7, 0.1], [1.6, 0.1], [2.1, 0.55], [2.05, 0.62], [-2.35, 0.85]], 1.0, c, 0, 0); b.box(0.86, 0.06, 3.4, 0, 0.42, 0, '#a9743f'); b.box(1.04, 0.1, 3.7, 0, 0.6, 0.05, '#fff3dc'); b.box(0.2, 0.34, 0.24, 0, 0.78, 1.95, '#3a3640'); b.orb(0.3, 0.12, 0.35, 0, 0.55, -0.9, '#2a9d8f', 6); })],
  bucket: [one, (P) => P(0, (b) => { b.cyl(0.1, 0.18, 0, 0.09, 0, '#e8402c', 'y', 8, 0.13); b.add(new THREE.ConeGeometry(0.22, 0.26, 8), '#e9cf98', 0.36, 0.12, 0.05); b.add(new THREE.ConeGeometry(0.17, 0.2, 8), '#e9cf98', 0.62, 0.09, -0.1); })],
};

// ---- who is in the troupe
const PEOPLE = [ // role, looks. Roles are picked by scenes in life.js
  ['uncle', { skin: 1, hair: 'bald', hc: '#8b8784', grey: 1, glasses: 1, top: 'singlet', shirt: WHITE, pants: '#34405c', short: 1, belly: 1.15, shoe: '#2f6fb5' }],
  ['uncle', { skin: 0, hair: 'short', hc: '#a8a29c', grey: 1, shirt: '#8fc3b4', pants: '#6b5a4a', belly: 1.12 }],
  ['uncle', { skin: 3, hair: 'short', hc: '#3a3033', beard: 1, shirt: '#e9d9b0', pants: '#3f4a5c', belly: 1.1, sleeves: 1 }],
  ['uncle', { skin: 1, hair: 'cap', hatc: '#2f7f74', shirt: '#d98d5a', pants: '#4a4a56' }],
  ['uncle', { skin: 2, hair: 'bald', hc: '#8b8784', grey: 1, shirt: '#c9d7e4', pants: '#7a6a55', short: 1, belly: 1.18, glasses: 1 }],
  ['uncle', { skin: 0, hair: 'hat', hc: '#a8a29c', grey: 1, shirt: '#e8b04a', pants: '#4a5a80', belly: 1.1 }],
  ['uncle', { skin: 4, hair: 'short', hc: '#cfcac4', grey: 1, beard: 1, shirt: '#f4efe2', pants: '#7a5a3a', belly: 1.12 }],
  ['uncle', { skin: 1, hair: 'short', hc: '#5a5250', shirt: '#c8372d', pants: '#34384a', short: 1, belly: 1.2, stripe: '#f4efe2' }],
  ['auntie', { skin: 0, hair: 'perm', hc: '#33282b', shirt: '#e85a8a', pants: '#5a3f6a', lady: 1, shoe: '#e0a23a' }],
  ['auntie', { skin: 1, hair: 'perm', hc: '#5a3a2a', shirt: '#ffc93c', pants: '#2f6f6a', lady: 1, belly: 1.1 }],
  ['auntie', { skin: 0, hair: 'bun', hc: '#cfcac4', grey: 1, glasses: 1, shirt: '#9f86c0', pants: '#4a4460', lady: 1 }],
  ['auntie', { skin: 1, hair: 'bob', hc: '#2f2528', shirt: '#5fd0c4', pants: '#34405c', lady: 1 }],
  ['makcik', { skin: 2, hair: 'tudung', hc: '#4aa394', shirt: '#f0c65a', pants: '#b5613c', lady: 1, long: 2, sleeves: 1 }],
  ['auntie', { skin: 1, hair: 'perm', hc: '#7a3a34', shirt: '#7fb84f', pants: '#6a3f5a', lady: 1, glasses: 1 }],
  ['makcik', { skin: 1, hair: 'tudung', hc: '#e8a0b8', shirt: '#7b5aa0', pants: '#5a3f80', lady: 1, long: 2, sleeves: 1 }],
  ['akka', { skin: 4, hair: 'bun', hc: '#241b1e', shirt: '#e0533d', pants: '#d18a1f', lady: 1, long: 2 }],
  ['tourist', { skin: 0, hair: 'hat', hc: '#a8703a', shirt: '#4c9bd0', pants: '#cdb07c', pack: '#e07b35', short: 1 }],
  ['tourist', { skin: 0, hair: 'tail', hc: '#d9a550', shirt: '#fff3dc', pants: '#e0707a', short: 1, lady: 1, pack: '#2f7f74' }],
  ['tourist', { skin: 4, hair: 'cap', hatc: '#ffc93c', shirt: '#e0533d', pants: '#5a6a8a', short: 1, belly: 1.1 }],
  ['tourist', { skin: 1, hair: 'hat', hc: '#2f2528', shirt: '#f58fb0', pants: '#fbf7ec', lady: 1, long: 1 }],
  ['office', { skin: 1, hair: 'short', shirt: '#dfe9f2', pants: '#34384a', tie: '#c4303a', sleeves: 1, glasses: 1 }],
  ['office', { skin: 3, hair: 'bob', shirt: '#f6ead0', pants: '#4a5a80', lady: 1, long: 1 }],
  ['jogger', { skin: 1, hair: 'cap', hatc: '#3f7fd0', shirt: '#7ad84f', pants: '#2b2b38', short: 1, shoe: '#ff6a3c' }],
  ['jogger', { skin: 0, hair: 'tail', hc: '#2f2528', shirt: '#ff5a8f', pants: '#3a3a55', lady: 1, shoe: '#fff3dc' }],
  ['jogger', { skin: 3, hair: 'short', shirt: '#ffb03c', pants: '#24405c', short: 1, shoe: '#fff3dc' }],
  ['student', { skin: 1, hair: 'short', shirt: WHITE, pants: '#5f7a4a', pack: '#c8372d', shoe: WHITE, kid: 1 }],
  ['student', { skin: 2, hair: 'tail', shirt: WHITE, pants: '#3fa7b8', long: 1, pack: '#7b5aa0', shoe: WHITE, lady: 1, kid: 1 }],
  ['student', { skin: 0, hair: 'bob', shirt: WHITE, pants: '#2f4d86', long: 1, pack: '#ffc93c', shoe: WHITE, lady: 1, kid: 1 }],
  ['kid', { skin: 1, hair: 'short', shirt: '#e8402c', pants: '#2f4d86', short: 1, kid: 1, stripe: '#ffd25c' }],
  ['kid', { skin: 3, hair: 'short', hc: '#241b1e', shirt: '#ffc93c', pants: '#2f7f74', short: 1, kid: 1 }],
  ['kid', { skin: 0, hair: 'tail', shirt: '#5fb4e0', pants: '#e85a8a', long: 1, kid: 1, lady: 1 }],
  ['kopi', { skin: 1, hair: 'bald', hc: '#6b6462', grey: 1, top: 'singlet', shirt: WHITE, pants: '#5a5a66', short: 1, belly: 1.15, apron: '#2f6fb5' }],
  ['kopi', { skin: 0, hair: 'short', shirt: '#f4efe2', pants: '#3a3a45', apron: '#c8372d', belly: 1.05 }],
  ['farmer', { skin: 3, hair: 'cone', shirt: '#6f8fae', pants: '#5a5046', sleeves: 1 }],
];
const PIGEON = birdRig(0.17, 1.5, 0.5), MYNAH = birdRig(0.17, 1.35, 0.42), CROW = birdRig(0.2, 1.8, 0.72), HEN = birdRig(0.23, 2.0, 0.34), EGRET = birdRig(0.5, 2.0, 0.95), EAGLE = birdRig(0, 4.4, 2.1), SWIFT = birdRig(0, 1.35, 0.62), CHICK = birdRig(0.08, 0.8, 0.1);
const BIRDS = [
  ['pigeon', 12, PIGEON, (i) => ({ c: i % 4 === 3 ? '#e9e4dc' : '#8d95a3', neck: i % 4 === 3 ? '#e9e4dc' : '#4f7f78', head: i % 4 === 3 ? '#e9e4dc' : '#6d7789', wing: i % 4 === 3 ? '#f6f2ea' : '#aab1bc', tipc: i % 4 === 3 ? '#cfc8bd' : '#6b7280', bar: '#4a5060', tailc: '#6b7280', bc: '#5a4a48', leg: '#e0605a', eye: '#f0913a' })],
  ['mynah', 8, MYNAH, () => ({ c: '#5a4038', head: '#241c20', neck: '#241c20', wing: '#4a342e', bar: '#ffffff', tipc: '#2f2422', tailc: '#2f2422', bc: '#ffc21f', leg: '#ffc21f', eye: '#ffd23a' })], // white wing patch and yellow face: you know it at once
  ['crow', 5, CROW, () => ({ c: '#2b2a33', head: '#24232b', neck: '#5d5a66', wing: '#2f2e38', tipc: '#1f1e26', bc: '#1f1e26', leg: '#1f1e26', beak: 0.09 })], // house crow, grey collar
  ['egret', 6, EGRET, () => ({ c: '#fffaf0', head: '#fffaf0', wing: '#ffffff', tipc: '#f1ede4', bc: '#f0a92a', beak: 0.12, leg: '#3a3230', tail: 0.06, long: 1 })],
  ['eagle', 3, EAGLE, (i) => (i === 2 ? { c: '#a8552c', belly: '#a8552c', head: '#fbf7ec', wing: '#a8552c', tipc: '#3a2a2a', bc: '#e8d9a0', chord: 0.2, tail: 0.13 } : { c: '#fbf7ec', head: '#fbf7ec', wing: '#8f979f', tipc: '#33363f', bc: '#6b7280', chord: 0.21, tail: 0.1, tailc: '#fbf7ec' })], // white-bellied sea eagle, and a brahminy kite in rust and white
  ['swift', 9, SWIFT, () => ({ c: '#2f3550', belly: '#e9d9c4', wing: '#2b3048', bc: '#241c20', fork: 1, chord: 0.12 })],
  ['hen', 4, HEN, (i) => ({ c: ['#b5653a', '#e9d9b8', '#6b4030', '#d98a3a'][i], belly: '#e0a86a', head: ['#c9743f', '#fff3dc', '#8a5030', '#e09a4a'][i], wing: ['#8f4a2a', '#cfb88f', '#4a2c22', '#b8702f'][i], bc: '#ffc23d', leg: '#e0a23a', comb: 0.8, chord: 0.14, eye: INK })],
  ['rooster', 1, birdRig(0.27, 2.3, 0.36), () => ({ c: '#c8402a', belly: '#2b2f3a', head: '#e8902a', neck: '#f0a93a', wing: '#8f2f22', tipc: '#1f6a55', bc: '#ffc23d', leg: '#e0a23a', comb: 1.7, plume: 1, chord: 0.14, eye: INK })],
  ['chick', 4, CHICK, () => ({ c: '#ffd84f', head: '#ffd84f', wing: '#f0bf3a', bc: '#f08a2a', leg: '#f08a2a', beak: 0.05 })],
];

export class Troupe {
  constructor(scene) {
    const T = (this.t = { p: [], n: [], c: [], b: [] }); this.all = []; this.free = {}; this.on = []; this.bones = 0; this.dirty = true; this.lod = 26;
    const DYES = ['#e8b04a', '#5fa8d0', '#e0705a', '#7fb87a', '#b48fd0', '#f4efe2', '#3f8f86', '#f0a0b8'], WEAR = ['#4a5a80', '#6b5a4a', '#3a3a48', '#8a6a4a', '#5a4a70'];
    PEOPLE.forEach(([role, o0], i) => { for (let j = 0; j < (role === 'farmer' || role === 'jogger' || role === 'kopi' ? 1 : 2); j++) { const o = j ? { ...o0, skin: (o0.skin + 1 + (i % 2)) % 5, shirt: role === 'student' ? o0.shirt : DYES[(i * 3) % 8], pants: role === 'student' ? o0.pants : WEAR[(i * 2) % 5], hc: o0.hair === 'tudung' ? DYES[(i * 5 + 2) % 8] : o0.hc, hatc: o0.hatc && DYES[(i + 4) % 8], top: undefined } : o0; this.#make(role, 'man', MAN, (P) => man(P, o), { hw: o.hair === 'hat' || o.hair === 'cone' ? 0.54 : o.kid ? 0.33 : 0.43, hl: 0.45, size: o.kid ? 0.86 : 1.16, sh: 0.42, long: o.long, kid: o.kid }); } });
    for (const o of [{ c: '#b9824a', belly: '#e9d0a0', ear: '#8a5a33', tip: '#fff3dc' }, { c: '#3a3038', belly: '#d9a566', ear: '#241c20' }, { c: '#efe3cc', belly: '#fffaf0', ear: '#b9824a', patch: '#c98a54' }, { c: '#8f8378', belly: '#cfc4b4', ear: '#5a5048', tip: '#fff3dc' }, { c: '#c96f3a', belly: '#fff3dc', ear: '#a3522a' }]) this.#make('dog', 'quad', DOG, (P) => dog(P, o), { hw: 0.26, hl: 0.74, size: 1.25, sh: 0.44 });
    for (const o of [{ c: '#f0913a', belly: '#fff3dc', stripe: '#c9682a' }, { c: '#3a3640', belly: '#fffaf0' }, { c: '#a8a29c', belly: '#e9e4dc', stripe: '#6b6560' }, { c: '#fffaf0', belly: '#ffd9c4' }, { c: '#d9b48a', belly: '#6b4a3a', stripe: '#8a6248' }]) this.#make('cat', 'quad', CAT, (P) => cat(P, o), { hw: 0.2, hl: 0.62, size: 1.3, sh: 0.28 });
    for (const o of [{ c: '#a08a6a', face: '#e0b494', belly: '#d9cbb0' }, { c: '#a08a6a', face: '#e0b494', belly: '#d9cbb0', small: 1 }, { c: '#4a4a55', face: '#5f5f6b', belly: '#8d8d98', ring: '#fff6ec' }, { c: '#4a4a55', face: '#5f5f6b', belly: '#8d8d98', ring: '#fff6ec' }]) this.#make('ape', 'quad', APE, (P) => ape(P, o), { hw: 0.3, hl: 0.6, size: o.small ? 1.0 : 1.35, sh: 0.32 });
    for (const [role, n, rig, look] of BIRDS) for (let i = 0; i < n; i++) this.#make(role, 'bird', rig, (P) => { const o = look(i); bird(P, rig, o); if (role === 'egret') { P(0, (b) => { limb(b, [0, 0.52, 0.2], [0, 0.78, 0.3], 0.05, 0.035, '#fffaf0', 5); }); } }, { hw: 0.35 * rig.k, hl: 0.9 * rig.k, size: rig.k < 1.6 && role !== 'chick' ? 1.18 : 1, sh: rig.h ? 0.16 * rig.k : 0 });
    const N = { brolly: ['#c8372d', '#2f6fb5', '#2f8f5a', '#8f62b8'], bag: ['#e23b2e', '#ff8fb0', '#e23b2e', '#5fb4e0', '#ffc93c', '#e23b2e', '#f4efe2', '#e23b2e', '#7fb84f', '#ff8fb0'], broom: [0, 0], phone: [0, 0, 0, 0], paper: [0, 0, 0], cart: [0, 0, 0], bike: ['#2f8f6a', '#c8372d', '#2f6fb5'], ball: [0, 0], table: [0, 0, 0, 0, 0, 0], bar: [0, 0, 0], chess: [0, 0, 0], line: [0, 0], pole: [0, 0, 0, 0, 0, 0], lamp: Array(14).fill('#e8372c'), kite: ['#e8402c', '#8f3fb0'], sampan: ['#2c6bb0', '#e0533d', '#2f8f5a'], bucket: [0] };
    for (const [role, list] of Object.entries(N)) for (const c of list) this.#make(role, 'thing', THINGS[role][0], (P) => THINGS[role][1](P, c), { size: 1, sh: { cart: 0.36, bike: 0.5, table: 1.0, bar: 0.9, chess: 0.9, bucket: 0.4 }[role] || 0 });
    this.#build(scene);
  }
  #make(role, kind, rig, draw, o) {
    const n = rig.par.length, a = { role, kind, base: this.bones, n, par: rig.par, rig, size: 1, sh: 0, ...o, live: false, scale: o.size, x: 0, y: 0, z: 0, yaw: 0, far: false, rot: new Float32Array(n * 3), off: new Float32Array(n * 3), scl: new Float32Array(n).fill(1), sty: new Float32Array(n).fill(1), rest: new Float32Array(n * 3), from: null, tie: null, ix: [], ix2: [] };
    if (kind !== 'thing') a.from = new Float32Array(n * 6); rig.piv.forEach((p, i) => { const q = rig.par[i] < 0 ? [0, 0, 0] : rig.piv[rig.par[i]]; for (let k = 0; k < 3; k++) a.rest[i * 3 + k] = p[k] - q[k]; });
    const { p, n: nn, c, b } = this.t, tall = kind === 'man' ? 0.55 : 0.3; this.bones += n;
    draw((bone, fn, detail) => { const B = new Builder(), v = rig.piv[bone], out = detail ? a.ix2 : a.ix; fn(B); for (const g of B.parts) { const at = p.length / 3, P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array; for (let i = 0; i < P.length; i += 3) { const k = kind === 'bird' ? 1 : 0.74 + 0.26 * smooth((P[i + 1] + 0.05) / tall); p.push(P[i] - v[0], P[i + 1] - v[1], P[i + 2] - v[2]); nn.push(N[i], N[i + 1], N[i + 2]); c.push(C[i] * k, C[i + 1] * k, C[i + 2] * k); b.push(a.base + bone); } for (const q of g.index.array) out.push(q + at); g.dispose(); } });
    this.all.push(a); (this.free[role] ||= []).push(a);
  }
  #build(scene) {
    const { p, n, c, b } = this.t, g = (this.g = new THREE.BufferGeometry()), rows = Math.ceil(this.bones / ROW); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aBone', new THREE.Float32BufferAttribute(b, 1)); this.verts = p.length / 3; this.t = null;
    const cap = this.all.reduce((s, a) => s + a.ix.length + a.ix2.length, 0), Ix = this.verts > 65535 ? Uint32Array : Uint16Array; for (const a of this.all) { a.ix = Ix.from(a.ix); a.ix2 = Ix.from(a.ix2); }
    this.index = new THREE.BufferAttribute(new Ix(cap), 1).setUsage(THREE.DynamicDrawUsage); g.setIndex(this.index); g.setDrawRange(0, 0);
    this.data = new Float32Array(rows * ROW * 12); this.tex = new THREE.DataTexture(this.data, ROW * 3, rows, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true;
    const m = toy(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 22, specular: 0x2c2824, side: THREE.DoubleSide })), base = m.onBeforeCompile; m.customProgramCacheKey = () => 'life';
    m.onBeforeCompile = (s, r) => { base(s, r); s.uniforms.uBones = { value: this.tex };
      s.vertexShader = 'attribute float aBone; uniform highp sampler2D uBones;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', `int bi = int(aBone + 0.5); ivec2 bq = ivec2((bi % ${ROW}) * 3, bi / ${ROW}); vec4 b0 = texelFetch(uBones, bq, 0), b1 = texelFetch(uBones, bq + ivec2(1, 0), 0), b2 = texelFetch(uBones, bq + ivec2(2, 0), 0);
        vec3 objectNormal = vec3(dot(b0.xyz, normal), dot(b1.xyz, normal), dot(b2.xyz, normal));`).replace('#include <begin_vertex>', 'vec4 bp = vec4(position, 1.0); vec3 transformed = vec3(dot(b0, bp), dot(b1, bp), dot(b2, bp));').replace('#include <project_vertex>', 'vGnd = 1.0;\n#include <project_vertex>'); };
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; scene.add(this.mesh);
    // soft shadows, one instanced quad each. Same stretch away from the sun as everybody else's
    const q = new THREE.BufferGeometry(), k = shadowMat(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1], 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); q.setIndex([0, 1, 2, 0, 2, 3]);
    const sm = new THREE.MeshBasicMaterial({ color: k.color, map: k.map, transparent: true, opacity: k.opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); sm.onBeforeCompile = k.onBeforeCompile; sm.customProgramCacheKey = () => 'lifeshade'; this.shade = new THREE.InstancedMesh(q, sm, 120); this.shade.frustumCulled = false; this.shade.renderOrder = -1; this.shade.count = 0; this.shade.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.shade.instanceMatrix.array.fill(0); for (let i = 0; i < 120; i++) this.shade.instanceMatrix.array[i * 16 + 15] = 1; scene.add(this.shade); this.like = k;
  }
  take(role, pick) { // somebody free with that role, or null
    const f = this.free[role]; if (!f || !f.length) return null; const i = pick === undefined ? 0 : Math.floor(pick * f.length), a = f[i]; f[i] = f[f.length - 1]; f.pop(); a.live = true; a.out = false; a.act = ''; a.act2 = ''; a.t = 0; a.bl = 1; a.p = 0; a.v = 0; a.look = 0; a.hx = 0; a.hy = 0; a.tie = null; a.hold = ''; a.seat = 0; a.ph = 0; a.scale = a.size; a.roll = 0; a.pitch = 0; a.noshade = false; a.lift = 0; a.dir = 0; a.go = 0; a.want = 0; a.look0 = 0; a.mate = null; a.wait = 0; a.st = 0; a.vx = a.vy = a.vz = 0; a.f = 0; a.amp = 0; a.cyc = 0; a.off.fill(0); a.rot.fill(0); a.scl.fill(1); a.sty.fill(1); this.on.push(a); this.dirty = true; return a;
  }
  people() { let n = 0; for (const a of this.on) if (a.kind === 'man') n++; return n; }
  give(a) { if (!a.live) return; a.live = false; const i = this.on.indexOf(a); this.on.splice(i, 1); this.free[a.role].push(a); this.dirty = true; }
  clear() { while (this.on.length) this.give(this.on[this.on.length - 1]); }
  // who is in the picture (the camera of the frame before, with room to spare)? Others cost no triangles
  cull(cam, S) { if (!cam) return; const m = cam.matrixWorldInverse.elements, w = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect * 1.08; for (const a of this.on) { if (a.tie) { a.out = a.tie.a.out; continue; } const z = a.z + S, q = -(m[2] * a.x + m[6] * a.y + m[10] * z + m[14]), x = m[0] * a.x + m[4] * a.y + m[8] * z + m[12], pad = a.kind === 'thing' ? 2.6 : 1.7, o = q < -pad || Math.abs(x) > Math.max(0, q) * w + pad; if (o !== a.out) { a.out = o; this.dirty = true; } } }
  solve(S) { // every bone of everybody on stage -> the texture. Things in a hand come after the hand
    const D = this.data; let far = 0;
    for (let pass = 0; pass < 2; pass++) for (const a of this.on) {
      if (!!a.tie !== !!pass) continue; const { rot: R, off: O, rest: V, par: U, scl: K, sty: Y, n, base } = a;
      let p00, p01, p02, p03, p10, p11, p12, p13, p20, p21, p22, p23; const t = a.tie;
      if (t) { const o = t.a.live ? (t.a.base + t.bone) * 12 : -1, q = a.scale; if (o < 0) { for (let i = 0; i < n * 12; i++) D[base * 12 + i] = 0; continue; } const hx = D[o] * t.x + D[o + 1] * t.y + D[o + 2] * t.z + D[o + 3], hy = D[o + 4] * t.x + D[o + 5] * t.y + D[o + 6] * t.z + D[o + 7], hz = D[o + 8] * t.x + D[o + 9] * t.y + D[o + 10] * t.z + D[o + 11];
        a.x = hx; a.y = hy; a.z = hz - S; const cy = Math.cos(a.yaw + t.a.yaw), sy = Math.sin(a.yaw + t.a.yaw); p00 = cy * q; p01 = 0; p02 = sy * q; p10 = 0; p11 = q; p12 = 0; p20 = -sy * q; p21 = 0; p22 = cy * q; p03 = hx; p13 = hy; p23 = hz;
      } else { const q = a.scale, cy = Math.cos(a.yaw) * q, sy = Math.sin(a.yaw) * q; p00 = cy; p01 = 0; p02 = sy; p03 = a.x; p10 = 0; p11 = q; p12 = 0; p13 = a.y; p20 = -sy; p21 = 0; p22 = cy; p23 = a.z + S; const f = -p23 > this.lod; if (f !== a.far) { a.far = f; this.dirty = true; } }
      for (let i = 0; i < n; i++) {
        const e = i * 3, o = (base + i) * 12, x = R[e], y = R[e + 1], z = R[e + 2], cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z), k = K[i], h = k * Y[i], w = U[i];
        const m0 = cy * cz * k, m1 = -cy * sz * h, m2 = sy * k, m4 = (cx * sz + sx * cz * sy) * k, m5 = (cx * cz - sx * sz * sy) * h, m6 = -sx * cy * k, m8 = (sx * sz - cx * cz * sy) * k, m9 = (sx * cz + cx * sz * sy) * h, m10 = cx * cy * k, tx = V[e] + O[e], ty = V[e + 1] + O[e + 1], tz = V[e + 2] + O[e + 2];
        let q0 = p00, q1 = p01, q2 = p02, q3 = p03, q4 = p10, q5 = p11, q6 = p12, q7 = p13, q8 = p20, q9 = p21, q10 = p22, q11 = p23; if (w >= 0) { const u = (base + w) * 12; q0 = D[u]; q1 = D[u + 1]; q2 = D[u + 2]; q3 = D[u + 3]; q4 = D[u + 4]; q5 = D[u + 5]; q6 = D[u + 6]; q7 = D[u + 7]; q8 = D[u + 8]; q9 = D[u + 9]; q10 = D[u + 10]; q11 = D[u + 11]; }
        D[o] = q0 * m0 + q1 * m4 + q2 * m8; D[o + 1] = q0 * m1 + q1 * m5 + q2 * m9; D[o + 2] = q0 * m2 + q1 * m6 + q2 * m10; D[o + 3] = q0 * tx + q1 * ty + q2 * tz + q3;
        D[o + 4] = q4 * m0 + q5 * m4 + q6 * m8; D[o + 5] = q4 * m1 + q5 * m5 + q6 * m9; D[o + 6] = q4 * m2 + q5 * m6 + q6 * m10; D[o + 7] = q4 * tx + q5 * ty + q6 * tz + q7;
        D[o + 8] = q8 * m0 + q9 * m4 + q10 * m8; D[o + 9] = q8 * m1 + q9 * m5 + q10 * m9; D[o + 10] = q8 * m2 + q9 * m6 + q10 * m10; D[o + 11] = q8 * tx + q9 * ty + q10 * tz + q11;
      }
    }
    if (this.dirty) { const A = this.index.array; let n = 0; for (const a of this.on) { if (a.out || (a.tie && a.tie.a.out)) continue; A.set(a.ix, n); n += a.ix.length; const f = a.tie ? a.tie.a.far : a.far; if (!f) { A.set(a.ix2, n); n += a.ix2.length; } } this.g.setDrawRange(0, n); this.index.clearUpdateRanges(); if (n) { this.index.addUpdateRange(0, n); this.index.needsUpdate = true; } this.dirty = false; }
    this.tex.needsUpdate = true; this.mesh.visible = this.on.length > 0;
    const M = this.shade.instanceMatrix.array; let c = 0; for (const a of this.on) { if (!a.sh || a.out || a.tie || a.noshade || c >= 120) continue; const r = a.sh * a.scale, h = a.lift || 0, k = r * Math.max(0, 1 - h * 0.35); if (k <= 0) continue; const o = c++ * 16; M[o] = k; M[o + 5] = 1; M[o + 10] = k; M[o + 12] = a.x; M[o + 13] = a.y - h + 0.025; M[o + 14] = a.z + S; } this.shade.count = c; if (c) { this.shade.instanceMatrix.clearUpdateRanges(); this.shade.instanceMatrix.addUpdateRange(0, c * 16); this.shade.instanceMatrix.needsUpdate = true; } this.shade.visible = c > 0; this.shade.material.opacity = this.like.opacity;
  }
}

// ---- steam over a cup, smoke off a joss stick: soft puffs that rise, curl and fade, all worked out on the graphics chip
export class Curls {
  constructor(scene, n = 10, m = 7) {
    this.n = n; this.m = m; this.i = 0; const g = (this.g = new THREE.InstancedBufferGeometry()), a = new Float32Array(n * m), s = new Float32Array(n * m * 4); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); for (let i = 0; i < n * m; i++) a[i] = (i % m) / m; g.setAttribute('aPh', new THREE.InstancedBufferAttribute(a, 1)); this.src = new THREE.InstancedBufferAttribute(s, 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aSrc', this.src); g.instanceCount = 0;
    const mat = bendy(new THREE.MeshBasicMaterial({ map: softTex, color: '#fff8ec', transparent: true, opacity: 0.55, depthWrite: false })), base = mat.onBeforeCompile; this.t = { value: 0 }; mat.customProgramCacheKey = () => 'curl';
    mat.onBeforeCompile = (q, r) => { base(q, r); q.uniforms.uT = this.t; q.vertexShader = 'attribute float aPh; attribute vec4 aSrc; uniform float uT; varying float vA;\n' + q.vertexShader.replace('#include <begin_vertex>', // w = kind: below 1 thin joss smoke, 1 and more steam
      `float st = step(1.0, aSrc.w), lt = fract(aPh + uT * mix(0.22, 0.4, st) + aSrc.w * 7.3), sw = aSrc.w * 40.0 + lt * mix(9.0, 4.0, st) - uT * 1.6, sz = mix(0.05 + 0.2 * lt, 0.1 + 0.26 * lt, st);
      vec3 transformed = vec3(aSrc.x + sin(sw) * lt * mix(0.24, 0.14, st) + position.x * sz, aSrc.y + lt * mix(1.7, 0.8, st) + position.y * sz * 1.3, aSrc.z + cos(sw * 0.8) * lt * 0.12); vA = smoothstep(0.0, 0.12, lt) * (1.0 - lt) * (1.0 - lt * 0.4);`);
      q.fragmentShader = 'varying float vA;\n' + q.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vA;'); };
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; scene.add(this.mesh);
  }
  begin() { this.i = 0; }
  at(x, y, z, kind) { if (this.i >= this.n) return; const a = this.src.array; for (let p = 0, o = this.i * this.m * 4; p < this.m; p++) { a[o++] = x; a[o++] = y; a[o++] = z; a[o++] = kind; } this.i++; }
  end(time) { this.t.value = time % 1000; this.g.instanceCount = this.i * this.m; this.mesh.visible = this.i > 0; if (this.i) { this.src.clearUpdateRanges(); this.src.addUpdateRange(0, this.i * this.m * 4); this.src.needsUpdate = true; } }
}
