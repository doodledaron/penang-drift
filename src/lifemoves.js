import { HIP, TH, SH, ANK, ARM, SHO } from './lifecast.js';
import { motion } from './motion.js';
// How the cast moves. Every function only writes angles (a.rot), offsets (a.off) and scales (a.scl) of one actor; life.js decides who does what.
// Turning about x: plus = a hanging arm or leg goes BACK, the chest leans FORWARD, a tail goes UP. About z: plus lifts the right arm or wing.
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), smooth = (t) => (t = clamp(t, 0, 1)) * t * (3 - 2 * t), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), fr = (v) => v - Math.floor(v);
const BLEND = 0.28;
// two bones reaching for a point (z forward, y up, both from the joint). bend = +1 knee forward, -1 elbow back
const K = { a: 0, b: 0 };
function reach(z, y, l1, l2, bend) { let d = Math.hypot(z, y); const m = (l1 + l2) * 0.998; if (d > m) { z *= m / d; y *= m / d; d = m; } const c = clamp((d * d - l1 * l1 - l2 * l2) / (2 * l1 * l2), -0.95, 1), k = Math.acos(c); K.a = -(Math.atan2(z, -y) + bend * Math.atan2(l2 * sin(k), l1 + l2 * c)); K.b = bend * k; return K; }
function leg(R, i, z, y, foot = 0) { reach(z, y, TH, SH, 1); R[i * 3] = K.a; R[i * 3 + 3] = K.b; R[i * 3 + 6] = -K.a - K.b + foot; }
const arm = (R, i, z, y) => { reach(z, y, ARM, ARM, -1); R[i * 3] = K.a; R[i * 3 + 3] = K.b; };
// one foot of a step: on the ground it goes back at the speed of the body, in the air it swings forward
const F = { z: 0, y: 0, r: 0 };
function foot(p, s, duty, lift) { p = fr(p); if (p < duty) { const u = p / duty; F.z = s * (0.5 - u); F.y = 0; F.r = u > 0.72 ? (u - 0.72) * 1.7 : u < 0.12 ? (u - 0.12) * 3 : 0; } else { const u = (p - duty) / (1 - duty); F.z = s * (smooth(u) - 0.5); F.y = lift * sin(PI * u); F.r = 0.48 * (1 - u) - 0.36 * u; } return F; }
export const act = (a, name) => { if (a.act === name) return; a.act = name; a.t = 0; if (a.from) { const n = a.n * 3; a.from.set(a.rot, 0); a.from.set(a.off, n); a.bl = 0; } };
function blend(a, dt) { if (a.bl >= 1 || !a.from) return; a.bl = Math.min(1, a.bl + dt / BLEND); const k = smooth(a.bl), n = a.n * 3, f = a.from; for (let i = 0; i < n; i++) { a.rot[i] = f[i] + (a.rot[i] - f[i]) * k; a.off[i] = f[n + i] + (a.off[i] - f[n + i]) * k; } }

// ---- PEOPLE. bones: 0 hips 1 chest 2 head 3,4 left arm 5,6 right arm 7,8,9 left leg 10,11,12 right leg
export function person(a, dt, t) {
  const R = a.rot, O = a.off, w = t + a.ph, still = motion.calm ? 0.35 : 1; R.fill(0); O.fill(0); a.t += dt; const k = a.act, g = a.scale;
  R[3] = sin(w * 1.7) * 0.02; // breath
  if (k === 'walk' || k === 'run') {
    const run = k === 'run', s = (run ? 0.46 : a.long ? 0.22 : 0.36), duty = run ? 0.4 : 0.6; a.p += (a.v * dt * duty) / (s * g); const p = a.p, c = cos(TAU * p), up = cos(2 * TAU * (p - duty / 2));
    O[1] = run ? -0.02 - up * 0.028 : -0.034 + up * 0.014; const hy = HIP + O[1]; foot(p, s, duty, run ? 0.13 : 0.075); leg(R, 7, F.z, F.y + ANK - hy, F.r); foot(p + 0.5, s, duty, run ? 0.13 : 0.075); leg(R, 10, F.z, F.y + ANK - hy, F.r);
    R[1] = -c * 0.13; R[2] = sin(TAU * p) * 0.035; R[3] += run ? 0.17 : 0.05; R[4] = c * 0.24; R[5] = -sin(TAU * p) * 0.075; R[7] = -c * 0.11; R[6] = up * 0.035; const A = run ? 0.85 : 0.52; // the head stays level, the chest turns against the hips
    R[9] = c * A; R[12] = (run ? -1.5 : -0.28) - Math.max(0, -c) * 0.35; R[15] = -c * A; R[18] = (run ? -1.5 : -0.28) - Math.max(0, c) * 0.35; R[11] = -0.1; R[17] = 0.1;
    if (a.pack0) { R[9] *= 0.6; R[15] *= 0.6; }
  } else if (k === 'ride') { const d = (a.p += (a.v * dt) / 2.3) * TAU, hy = 0.6 / g, sy = hy - HIP; O[1] = sy; R[3] = 0.5; R[6] = -0.38; for (const [i, e] of LEGS) leg(R, i, (0.17 + 0.1 * sin(d + e)) / g, (0.31 + 0.1 * cos(d + e)) / g - hy, 0.1); arm(R, 3, 0.31, -0.13); arm(R, 5, 0.31, -0.13); R[9] -= 0.5; R[15] -= 0.5; R[5] = sin(d) * 0.05; }
  else if (a.seat) { const hy = (a.seat + 0.1) / g; O[1] = hy - HIP; O[2] = -0.03; const sw = a.act2 === 'swing' ? sin(w * 4) * 0.4 : 0; R[21] = -1.42; R[24] = 1.25 + sw; R[30] = -1.38; R[33] = 1.2 - sw; R[23] = -0.12; R[32] = 0.12; R[3] += 0.06; hands(a, k, w, still); }
  else { // standing: the weight goes from one leg to the other now and then
    const q = smooth(sin(w * 0.55 + a.ph) * 1.6 + 0.5) - 0.5; O[0] = q * 0.05; O[1] = -0.012; R[2] = q * 0.09; R[5] = -q * 0.14; for (const [i, e] of LEGS) { const fr2 = e ? 1 : -1; leg(R, i, fr2 * q > 0 ? 0 : 0.035, ANK - HIP + 0.014); R[i * 3 + 2] = -q * 0.12 + fr2 * 0.05; } hands(a, k, w, still);
  }
  // what the hands hold wins over the swing of the arms
  const h = a.hold; if (h === 'brolly') { arm(R, 5, 0.17, -0.12); R[17] = -0.25; } else if (h === 'bag') { R[15] *= 0.3; R[18] = -0.12; R[17] = 0.12; } else if (h === 'bags') { R[15] *= 0.3; R[18] = -0.12; R[17] = 0.14; R[9] *= 0.3; R[12] = -0.12; R[11] = -0.14; } else if (h === 'cart') { arm(R, 5, 0.22, -0.2); arm(R, 3, 0.22, -0.2); }
  a.hy = damp(a.hy, clamp(a.look, -1.25, 1.25), 7, dt); a.hx = damp(a.hx, a.nod || 0, 6, dt); R[7] += a.hy * 0.78; R[4] += a.hy * 0.22; R[6] += a.hx; if (Math.abs(a.hy) > 0.2) R[8] = a.hy * 0.09;
  blend(a, dt);
}
const LEGS = [[7, 0], [10, PI]];
function hands(a, k, w, still) {
  const R = a.rot, O = a.off; R[11] = -0.12; R[17] = 0.12; R[12] = R[18] = -0.22; R[9] = R[15] = sin(w * 1.1) * 0.03;
  if (k === 'talk') { const b = sin(w * 5.2) * 0.35 * still, c = sin(w * 3.1 + 1) * 0.4 * still; R[15] = -0.75 + c * 0.6; R[18] = -1.25 + b; R[17] = 0.25 + c * 0.5; R[9] = -0.45 - c * 0.4; R[12] = -1.15 - b * 0.7; R[3] += 0.05 + sin(w * 2.6) * 0.04 * still; R[6] = sin(w * 5.2) * 0.07 * still; R[8] = c * 0.12; }
  else if (k === 'listen') { R[6] = Math.max(0, sin(w * 3.3)) * 0.12 * (sin(w * 0.8) > 0 ? 1 : 0); R[9] = 0.25; R[12] = -0.95; R[11] = -0.35; R[8] = 0.07; }
  else if (k === 'laugh') { const q = Math.abs(sin(w * 9)) * still; R[3] = -0.12 + q * 0.07; R[6] = -0.22; O[4] = q * 0.012; R[15] = -0.7; R[18] = -1.7; }
  else if (k === 'photo') { arm(R, 5, 0.27, 0.17); arm(R, 3, 0.27, 0.17); R[17] = -0.35; R[11] = 0.35; R[3] = 0.04 + sin(w * 0.9) * 0.03; R[4] = sin(w * 0.6) * 0.1; }
  else if (k === 'pose') { arm(R, 5, 0.16, 0.1 + sin(w * 5) * 0.012); R[17] = 0.35; R[20] = 0.3 + sin(w * 6) * 0.12 * still; R[11] = -0.55; R[14] = 1.0; R[8] = 0.16 + sin(w * 2.2) * 0.08 * still; R[5] = 0.08 + sin(w * 2.2) * 0.05 * still; }
  else if (k === 'cheer') { const q = sin(w * 9) * 0.35 * still; R[17] = 2.45 + q; R[11] = -2.45 + q; R[18] = R[12] = -0.2; O[1] += Math.abs(sin(w * 6.5)) * 0.07 * still; R[8] = q * 0.25; }
  else if (k === 'sweep') { const q = sin(w * 3.4) * still, l = sin(w * 3.4 - 0.5) * still; R[3] = 0.3; R[4] = q * 0.42; R[1] = q * 0.12; arm(R, 5, 0.23, -0.16); arm(R, 3, 0.2, -0.24); R[17] = -0.3; R[11] = 0.4; R[6] = 0.22; R[7] = -l * 0.3; }
  else if (k === 'read') { const turn = smooth(sin(w * 0.7) * 6 - 5); arm(R, 5, 0.25, -0.08); arm(R, 3, 0.25, -0.08); R[17] = 0.12 - turn * 0.5; R[11] = -0.12; R[3] = 0.1; R[6] = 0.2; R[7] = sin(w * 0.9) * 0.16; }
  else if (k === 'sip') { const q = smooth(sin(w * 1.25) * 2.2); arm(R, 5, 0.2 - q * 0.04, -0.17 + q * 0.3); R[17] = -0.3 * q; R[3] = 0.1 - q * 0.08; R[6] = 0.1 - q * 0.22; R[9] = -0.5; R[12] = -1; }
  else if (k === 'eat') { const q = smooth(sin(w * 3.6) * 1.4 + 0.3) * still; arm(R, 5, 0.22, -0.2 + q * 0.27); R[17] = -0.28 * q; arm(R, 3, 0.2, -0.2); R[3] = 0.2; R[6] = 0.16 - q * 0.1; }
  else if (k === 'phone') { arm(R, 5, 0.2, -0.04); R[17] = -0.32; R[6] = 0.34; R[18] += sin(w * 7) * 0.02; }
  else if (k === 'move') { const q = smooth(sin(w * 0.9) * 3 - 1.4); arm(R, 5, 0.18 + q * 0.12, -0.22 + q * 0.1); R[17] = -0.2 * q; R[3] = 0.14 + q * 0.16; R[6] = 0.24; arm(R, 3, 0.12, -0.05); R[11] = 0.5; } // a chess move, chin on the other hand
  else if (k === 'fan') { arm(R, 5, 0.17, 0.0); R[17] = -0.1; R[20] = sin(w * 9) * 0.4 * still; }
  else if (k === 'bend') { const q = 0.5 + 0.5 * sin(w * 1.9) * still; O[1] = -0.06; R[3] = 1.0 + q * 0.18; R[6] = -0.4; R[15] = -0.95 - q * 0.2; R[18] = -0.1; R[9] = -0.8 + q * 0.2; R[12] = -0.1; }
  else if (k === 'kite') { const q = sin(w * 2.3) * still; arm(R, 5, 0.16, 0.12 + q * 0.06); arm(R, 3, 0.2, -0.02 - q * 0.05); R[3] = -0.13 + q * 0.05; R[6] = -0.42; }
  else if (k === 'row') { const q = sin(w * 1.7) * still; R[3] = 0.16 + q * 0.2; arm(R, 5, 0.22 + q * 0.08, -0.1); arm(R, 3, 0.22 + q * 0.08, -0.1); }
  else if (k === 'pull') { arm(R, 5, a.hz, a.hiY); arm(R, 3, a.hz, a.loY); R[17] = -0.45; R[11] = 0.45; R[3] = 0.05; R[6] = a.nod2; }
  else if (k === 'pray') { arm(R, 5, 0.19, -0.02 + sin(w * 2.4) * 0.03 * still); arm(R, 3, 0.19, -0.02 + sin(w * 2.4) * 0.03 * still); R[17] = -0.55; R[11] = 0.55; R[3] = 0.1 + Math.max(0, sin(w * 1.2)) * 0.3 * still; R[6] = 0.18; }
  else if (k === 'kick') { const q = a.f; R[30] = -q * 1.1; R[33] = q > 0 ? 0.1 : -q * 0.9; R[3] = -q * 0.15; R[9] = -q * 0.9; R[15] = q * 0.7; R[11] = -0.5; R[17] = 0.5; }
}

// ---- FOUR LEGS. bones: 0 body 1 head 2,3 ears 4,5,6 tail 7,8 front left 9,10 front right 11,12 back left 13,14 back right
const TROT = [0, 0.5, 0.5, 0], WALK = [0.75, 0.25, 0, 0.5];
function paws(a, dt, trot) {
  const R = a.rot, O = a.off, { h } = a.rig, l1 = h * 0.5 - 0.02, l2 = h * 0.5 - 0.02, duty = trot ? 0.48 : 0.66, s = h * (trot ? 0.86 : 0.62); a.p += (a.v * dt * duty) / (s * a.scale); const c2 = cos(2 * TAU * (a.p - duty / 2));
  O[1] = (trot ? -0.045 : -0.04) * h * 2 + c2 * h * (trot ? 0.05 : 0.02); for (let i = 0; i < 4; i++) { foot(a.p + (trot ? TROT : WALK)[i], s, duty, h * (trot ? 0.34 : 0.22)); reach(F.z, F.y - (h - 0.04 + O[1]), l1, l2, i < 2 ? -1 : 1); R[21 + i * 6] = K.a; R[24 + i * 6] = K.b; }
  R[0] = trot ? sin(2 * TAU * a.p) * 0.045 : 0; R[1] = cos(TAU * a.p) * 0.05; R[2] = sin(TAU * a.p) * (trot ? 0.03 : 0.05); R[3] = -c2 * 0.09; O[4] = -c2 * 0.012; R[4] = -R[1]; // the head works against the back
  R[6] = R[9] = -0.2 + sin(2 * TAU * a.p - 1.1) * 0.24; // ears come after
}
const stand4 = (a) => { const R = a.rot, h = a.rig.h, l = h * 0.5 - 0.02; for (let i = 0; i < 4; i++) { reach(i < 2 ? 0 : -0.03, -(h - 0.045 + a.off[1]), l, l, i < 2 ? -1 : 1); R[21 + i * 6] = K.a; R[24 + i * 6] = K.b; } };
export function beast(a, dt, t) {
  const R = a.rot, O = a.off, k = a.act, h = a.rig.h, w = t + a.ph, cat = a.role === 'cat', ape = a.role === 'ape', still = motion.calm ? 0.3 : 1; R.fill(0); O.fill(0); a.t += dt; let up = cat ? 0.5 : 0.75, wag = 0.25, sp = 2.1, curl = cat ? 0.35 : 0.5;
  if (k === 'trot' || k === 'walk') { paws(a, dt, k === 'trot'); up = cat ? 1.15 : ape ? 0.9 : 0.85; wag = 0.22; sp = k === 'trot' ? 7 : 3; }
  else if (k === 'sit' || k === 'scratch' || k === 'groom') { const q = ape ? 1.05 : 0.72; R[0] = -q; O[1] = -h * (ape ? 0.36 : 0.3); O[2] = -0.02; for (const i of [21, 27]) { R[i] = q - 0.12; R[i + 3] = 0.1; } for (const i of [33, 39]) { R[i] = -0.72 + q * 0.2; R[i + 3] = 1.35; } R[3] = q; O[4] = -0.02; up = 0.66; curl = 0.03; wag = cat ? 0.5 : 0.55; sp = cat ? 1.7 : 6;
    if (ape) { R[21] = q - 1.0 - 0.15 * sin(w * 6) * still; R[24] = -1.1; R[27] = q - 0.6; R[30] = -0.7; up = a.y > 0.5 ? -0.1 : 0.95; wag = 0.2; sp = 1.2; R[4] = sin(w * 0.8) * 0.35; }
    if (k === 'scratch') { const s = sin(w * 26) * still; R[33] = -1.65 + s * 0.22; R[36] = 1.25 - s * 0.35; R[35] = -0.5; R[5] = -0.42; R[3] = q + 0.12; R[2] = 0.12; O[3] = -0.03; R[8] = s * 0.14; } // hind leg goes like a drum
    if (k === 'groom') { const s = sin(w * 5) * still; R[21] = q - 1.55; R[24] = -1.1 + s * 0.12; R[3] = q + 0.42 + s * 0.14; R[5] = 0.28; } }
  else if (k === 'lie' || k === 'sleep') { O[1] = -h * 0.66; for (const i of [21, 27]) { R[i] = -1.42; R[i + 3] = -0.1; } for (const i of [33, 39]) { R[i] = -1.15; R[i + 3] = 2.35; } R[23] = -0.12; R[29] = 0.12; up = 0.05; curl = 0.1; wag = 0.6; sp = 5; O[1] += sin(w * 1.6) * 0.006;
    if (k === 'sleep') { R[3] = 0.55; O[4] = -h * 0.18; R[5] = 0.35; wag = 0.12; sp = 0.8; } }
  else if (k === 'stretch') { const q = smooth(sin(w * 1.1) * 2 + 0.6); R[0] = 0.52 * q; O[1] = -h * 0.24 * q; const l = h * 0.5 - 0.02; for (let i = 0; i < 4; i++) { const f = i < 2; reach(f ? 0.2 * q : -0.04 * q, -(h - 0.045 - (f ? h * 0.52 : h * -0.06) * q), l, l, f ? -1 : 1); R[21 + i * 6] = K.a - 0.52 * q; R[24 + i * 6] = K.b; } R[3] = -0.5 * q; up = 1.0 * q; curl = 0.4; }
  else if (k === 'sniff') { O[1] = -0.01; stand4(a); R[3] = 0.85 + sin(w * 11) * 0.05 * still; O[4] = -0.07; R[4] = sin(w * 1.4) * 0.4; wag = 0.45; sp = 8; }
  else { O[1] = -0.012 + sin(w * 2) * 0.004; stand4(a); R[3] = -0.05; wag = cat ? 0.2 : 0.5; sp = cat ? 1.6 : 8; if (cat) up = 1.1; }
  const tw = a.act2 === 'happy' ? 1.5 : 1; wag *= still; for (let i = 0; i < 3; i++) { R[12 + i * 3] = (i ? curl : up) + sin(w * sp * 0.5 - i * 0.7) * 0.05; R[13 + i * 3] = sin(w * sp * tw - i * 0.75) * wag * (0.5 + i * 0.3) * tw; } // each piece of the tail follows the one before
  const e = smooth(sin(w * 0.9 + a.ph) * 9 - 7.6); R[8] += e * 0.5; R[6] -= e * 0.35; if (k === 'sleep') { R[6] = R[9] = -0.25; } // an ear flicks now and then
  a.hy = damp(a.hy, clamp(a.look, -1.3, 1.3), 8, dt); if (k !== 'sniff' && k !== 'sleep' && k !== 'groom') { R[4] += a.hy * (k === 'sit' || k === 'scratch' ? 0.8 : 1); if (Math.abs(a.hy) > 0.15) { R[6] -= 0.12; R[9] -= 0.12; } }
  blend(a, dt);
}

// ---- BIRDS. bones: 0 body 1 head 2,3 left wing 4,5 right wing 6 tail 7,8 legs
const fold = (a) => { const R = a.rot, Kk = a.scl; R[7] = -1.42; R[13] = 1.42; R[8] = 0.16; R[14] = -0.16; R[10] = -0.1; R[16] = 0.1; Kk[2] = Kk[4] = 0.72; };
export function bird(a, dt, t) {
  const R = a.rot, O = a.off, k = a.act, w = t + a.ph, still = motion.calm ? 0.4 : 1, hen = a.role === 'hen' || a.role === 'rooster' || a.role === 'chick'; R.fill(0); O.fill(0); a.t += dt; const Kk = a.scl;
  if (k === 'fly') { // beats while climbing, then glides between beats
    Kk[2] = Kk[4] = 1; const f = a.f, A = a.amp; a.cyc += f * dt * TAU; const c = a.cyc, q = sin(c), l = sin(c - 0.95); R[14] = A * (q * 0.95 + 0.18) + (1 - A) * 0.14; R[8] = -R[14]; R[17] = A * l * 0.85 - (1 - A) * 0.08; R[11] = -R[17]; R[7] = 0.12; R[13] = -0.12; O[1] = -q * 0.05 * A * a.rig.k; R[0] = a.pitch; R[2] = a.roll; R[3] = -a.pitch * 0.7; R[18] = -a.pitch * 0.3 + sin(w * 2) * 0.05; R[21] = R[24] = 1.25; if (a.role === 'egret') { R[21] = R[24] = 1.45; } }
  else if (k === 'ready') { fold(a); const q = smooth(a.t / 0.09); O[1] = -0.045 * q * a.rig.k; R[0] = -0.3 * q; R[3] = -0.2 * q; R[14] = 0.6 * q; R[8] = -R[14]; } // crouch before the jump
  else { fold(a); const d = hen ? 1.5 : 2.3, q = fr(w * 0.5 * d + a.ph), run = k === 'walk';
    if (run) { a.p += a.v * dt * 7 / a.rig.k; const c = sin(a.p * TAU); R[21] = c * 0.6; R[24] = -c * 0.6; O[5] = (fr(a.p * 2) - 0.5) * -0.04 * a.rig.k; O[1] = Math.abs(c) * 0.008; R[19] = c * 0.12; }
    else if (k === 'crow') { const c = smooth(sin(w * 1.6) * 2); R[0] = -0.6 * c; R[21] = R[24] = 0.6 * c; R[3] = -0.35 * c; O[4] = 0.05 * c; R[14] = 0.5 * c + sin(w * 20) * 0.12 * c; R[8] = -R[14]; }
    else if (k === 'perch') { R[0] = -0.25; R[4] = (Math.floor(w * 0.9) % 3 - 1) * 0.6; R[18] = -0.2 + Math.max(0, sin(w * 2.7) * 4 - 3) * 0.3; R[21] = R[24] = 0.25; }
    else if (k === 'fish') { R[3] = 0.1 + smooth(sin(w * 0.8) * 6 - 5) * 1.1; R[0] = smooth(sin(w * 0.8) * 6 - 5) * 0.4; R[21] = R[24] = -R[0]; }
    else if (q < 0.55) { const c = smooth(sin((q / 0.55) * PI * 3) * 1.6) * still; R[0] = 0.62 * c + 0.18; R[21] = R[24] = -R[0]; R[3] = 0.75 * c; R[18] = 0.2 * c; } // three quick pecks, then a look round
    else { R[4] = (Math.floor(w * 1.7) % 3 - 1) * 0.7 * still; R[0] = -0.08; R[21] = R[24] = 0.08; } }
  if (k !== 'fly' && a.look) R[4] = a.look * 0.6; blend(a, dt);
}
