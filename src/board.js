import * as THREE from 'three';
import { CAB } from './cabin.js';
import { ARM, LEG, SOLE, limb } from './joints.js';
import { motion } from './motion.js';
// Getting into the car, sitting in it, getting out. Used by the opening scene, the food stop and the drive itself.
//   const way = boarding(car)            the same for every car: all places come from CAB (cabin.js)
//   way.enter(t, running)  t = 0: standing at way.at, facing way.face, feet together, car shut.  Shut again at IN.slam, key turned at IN.key, over at IN.end
//   way.exit(t)       t = 0: sitting, hands on the wheel.                                    OUT.stand: on both feet at way.out, facing way.off. The door stays open at way.wide
//   Both move car.driver (a person makeAvatar built, child of car.body) and the door. They return how much of the weight the springs carry, 0..1
//   seatPose(car, person, steer, lean)   hands on the wheel
// How it is made: hips, trunk and head follow curves; feet and hands are PLACES (the road, the sill, the pedals, the handle, the pillar, the rim), and legs and arms are worked out from them. So a foot
// on the ground stays there, and a hand on the door goes where the door goes. The two scenes are written separately: getting out is not getting in played backwards.
const { sin, cos, PI, max, min, abs, atan2, hypot } = Math, sat = (t) => max(0, min(1, t)), E = (t, a, b) => { t = sat((t - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k, HIP = 0.36;
export const IN = { grab: 0.12, open: 0.16, sit: 1.17, slam: 1.72, key: 1.9, end: 2.12 }, OUT = { pull: 0.12, open: 0.18, foot: 0.44, off: 0.66, stand: 1.04 };
// A smooth curve through keys [t, a, b, ...]. It stops where two keys are equal and never swings past a key by itself: every overshoot is drawn on purpose.
export function track(keys) {
  const n = keys.length, m = keys[0].length - 1, sl = keys.map(() => new Float64Array(m)), d = (i, j) => (keys[i + 1][j] - keys[i][j]) / (keys[i + 1][0] - keys[i][0]);
  for (let j = 1; j <= m; j++) for (let i = 1; i < n - 1; i++) { const a = d(i - 1, j), b = d(i, j), ha = keys[i][0] - keys[i - 1][0], hb = keys[i + 1][0] - keys[i][0]; sl[i][j - 1] = a * b <= 0 ? 0 : (3 * (ha + hb)) / ((2 * hb + ha) / a + (hb + 2 * ha) / b); }
  return (t, out) => { let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], h = b[0] - a[0], u = sat((t - a[0]) / h), u2 = u * u, u3 = u2 * u, p = 2 * u3 - 3 * u2 + 1, q = u3 - 2 * u2 + u, r = 3 * u2 - 2 * u3, s = u3 - u2, at = (j) => p * a[j + 1] + q * h * sl[i][j] + r * b[j + 1] + s * h * sl[i + 1][j]; if (!out) return at(0); for (let j = 0; j < m; j++) out[j] = at(j); return out; };
}
const V = () => new THREE.Vector3(), hipT = [0, 0, 0], _a = [0, 0, 0], _b = [0, 0, 0], tq = V(), pole = V(), P = V(), Q = V(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), qC = new THREE.Quaternion(), eu = new THREE.Euler(), UPV = V().set(0, 1, 0);
const st = { S: 1, hip: hipT, yaw: 0, pitch: 0, roll: 0, twist: 0, hp: 0, hy: 0, hr: 0, squash: 1, foot: [0, 1].map(() => ({ p: [0, 0, 0], yaw: 0, pitch: 0 })), hand: [0, 1].map(() => ({ p: [0, 0, 0], k: 0, out: 0.5 })), bag: 0, bagAt: [0, 0, 0] }; // index 0 = the person's right
const clear = () => { st.pitch = st.roll = st.twist = st.hp = st.hy = st.hr = st.bag = 0; st.squash = 1; for (const h of st.hand) { h.k = 0; h.out = 0.5; } for (const f of st.foot) f.pitch = f.yaw = 0; };
// Puts person g (inside car.body, or in the car's place when body is null) into st. The ground does not move with the springs, so places on it are turned back.
function apply(g, body, ground) {
  const U = g.userData, S = st.S, c = cos(st.yaw), s = sin(st.yaw), [hx, hy, hz] = st.hip; U.rest(); g.scale.setScalar(S); g.rotation.set(0, st.yaw, 0); g.position.set(hx, hy - HIP * S, hz);
  U.torso.rotation.set(st.pitch, st.twist, st.roll); U.torso.scale.set(1 + (1 - st.squash) * 0.4, st.squash, 1 + (1 - st.squash) * 0.4); U.head.rotation.set(st.hp, st.hy, st.hr); U.head.scale.y = 1 / st.squash;
  if (body) { body.updateMatrix(); M2.copy(body.matrix).invert(); }
  const local = (p, k, o) => { o.set(p[0], p[1], p[2]); if (body && k > 0) { Q.copy(o).applyMatrix4(M2); o.lerp(Q, k); } const x = o.x - g.position.x, y = o.y - g.position.y, z = o.z - g.position.z; return o.set((x * c - z * s) / S, y / S, (x * s + z * c) / S); };
  let up = 0; for (let i = 0; i < 2; i++) { const f = st.foot[i]; local(f.p, ground[i], tq); if (f.pitch > 0 && ground[i] > 0) { const q = sin(f.pitch), w = 1 - cos(f.pitch); tq.y += (TOE * q - SOLE * w) * ground[i]; tq.z += (SOLE * q + TOE * w) * ground[i]; } /* heel up: the toes stay where they are */ limb(U.legs[i], U.shin[i], LEG[0], LEG[1], tq, pole.set((i ? 1 : -1) * 0.12, 0, 1), 1, 1.3); P.set(0, -1, 0).applyQuaternion(U.legs[i].quaternion); up = max(up, atan2(P.z, -P.y)); qB.setFromEuler(eu.set(f.pitch, f.yaw, 0)); qA.copy(U.legs[i].quaternion).multiply(U.shin[i].quaternion).invert(); U.foot[i].quaternion.copy(qA).multiply(qB); }
  const a = max(0, min(1.5, up * 0.92)); U.lap.rotation.x = -a - st.pitch * 0.9; U.lap.scale.z = 1 - 0.6 * sin(a); // skirts follow the higher knee and lie flat over a lap
  U.torso.updateMatrix(); U.root.updateMatrix(); M.multiplyMatrices(U.root.matrix, U.torso.matrix).invert(); // hands, seen from the shoulders
  for (let i = 0; i < 2; i++) { const h = st.hand[i]; if (h.k > 0) { local(h.p, 0, tq).applyMatrix4(M); limb(U.arms[i], U.fore[i], ARM[i][0], ARM[i][1], tq, pole.set((i ? 1 : -1) * h.out, -1, -0.25), min(1, h.k), 1.5); } }
  if (U.held) { // the shopping hangs straight down from the hand, then lies on the seat beside them; a backpack comes off on the way in
    const b = U.carry, p = b.parent; if (!U.pack) { qA.setFromRotationMatrix(M.identity()); g.updateMatrixWorld(true); b.parent.getWorldQuaternion(qA).invert(); g.getWorldQuaternion(qB); b.quaternion.copy(qA).multiply(qB); }
    if (st.bag > 0) { p.updateWorldMatrix(true, false); P.set(...st.bagAt); (g.parent || g).localToWorld(P); M.copy(p.matrixWorld).invert(); P.applyMatrix4(M); b.position.lerp(P, st.bag); b.scale.setScalar(U.pack ? 1 - 0.3 * st.bag : 1); if (U.pack) { b.parent.getWorldQuaternion(qA).invert(); g.getWorldQuaternion(qB); qA.multiply(qB); b.quaternion.slerp(qA, st.bag); } } }
}
const rim = (c, a, o, i = 0) => { const R = c.rim, s = sin(a), k = cos(a), T = c.tilt; o[0] = c.wheel[0] + s * R; o[1] = c.wheel[1] + k * R * cos(T) + 0.012; o[2] = c.wheel[2] - k * R * sin(T) + 0.02; return o; };
const GRIP = 1.18, NONE = [0, 0];
// legs and trunk of somebody sitting: heels by the pedals
const TOE = 0.175; // from the ankle to the tip of the shoe
const sizeIn = (c, U) => min(c.S, (c.top - 0.05 - c.hip[0]) / (U.top - HIP)); // tall hair and hats: a little smaller, so nobody wears the roof
function sitting(c, U) { const s = c.S / 0.84, [hy, hz] = c.hip; st.S = sizeIn(c, U); st.yaw = -PI; hipT[0] = c.x; hipT[1] = hy; hipT[2] = hz; st.pitch = -0.07; st.hp = 0.08; st.foot.forEach((f, i) => { f.p[0] = c.x + (i ? -1 : 1) * 0.075 * s; f.p[1] = hy - 0.105 * s; f.p[2] = hz - 0.205 * s; f.pitch = -0.5; f.yaw = 0; }); st.bag = 1; st.bagAt[0] = -c.x; st.bagAt[1] = hy + (0.1) * s; st.bagAt[2] = hz + 0.02; }
export function seatPose(car, g, steer = 0, lean = 0) {
  const c = CAB[car.model]; clear(); sitting(c, g.userData); const a = steer * 2.1; for (let i = 0; i < 2; i++) { const h = st.hand[i]; rim(c, (i ? -GRIP : GRIP) - a, h.p); h.k = 1; h.out = 0.7; }
  st.roll = -lean * 1.4 + steer * 0.05; st.twist = steer * 0.12; st.hr = -lean * 0.8; st.hy = steer * 0.35; st.hp = 0.1; apply(g, null, NONE); g.children[0].visible = false;
}
const doorAt = (c, th, s, inset, y, o) => { o[0] = c.skin - inset * cos(th) + s * sin(th); o[1] = y; o[2] = c.door[0] + inset * sin(th) + s * cos(th); return o; };
const to = (h, p, k) => { for (let j = 0; j < 3; j++) h.p[j] = h.k > 0 ? mix(h.p[j], p[j], k) : p[j]; h.k = max(h.k, k); };

export function boarding(car) {
  const c = CAB[car.model], [hy, hz] = c.hip, [d0, d1] = c.door, L = d1 - d0, D = c.skin, s = c.S / 0.84, x = c.x, belt = c.wheel[1] + 0.12, G = SOLE, FL = hy - 0.105 * s, HZ = hz - 0.205 * s, sill = c.sill + 0.13;
  const at = [D + 0.5, d1 + 0.34], hand = [D + 0.05, c.belt - 0.12, d1 - 0.17], face = atan2(hand[0] - at[0], hand[2] - at[1]), out = [D + 0.44, hz + 0.04], off = -PI * 1.5 + 0.12, body = car.body, g = () => car.driver, wide = 1.0;
  const side = (yaw, lx, i) => [(i ? 1 : -1) * lx * cos(yaw), -(i ? 1 : -1) * lx * sin(yaw)]; // where foot i stands beside the middle
  let IN1 = null, OUT1 = null;
  function enterKeys(lx, U) {
    const SZ = sizeIn(c, U), room = c.top - 0.07 - (U.top - HIP) * SZ * 0.95, R0 = side(face, lx, 0), L0 = side(face, lx, 1), a = [at[0] + R0[0], at[1] + R0[1]], b = [at[0] + L0[0], at[1] + L0[1]], pl = [D + 0.24, hz + 0.16], pr = [D + 0.4, hz + 0.0];
    return { lx, hip: track([[0, at[0], 0.36, at[1]], [0.12, at[0] - 0.05, 0.352, at[1] - 0.05], [0.28, at[0] + 0.05, 0.345, at[1] + 0.07], [0.42, at[0] + 0.02, 0.36, at[1] - 0.05], [0.58, D + 0.4, 0.342, hz + 0.24], [0.74, D + 0.35, 0.355, hz + 0.1], [0.84, D + 0.29, 0.335, hz + 0.05], [0.98, D + 0.0, min(max(hy, 0.42) + 0.06, room), hz + 0.0], [1.09, x + 0.13, min(hy + 0.05, room), hz], [1.2, x, hy - 0.03, hz], [1.32, x + 0.01, hy + 0.01, hz], [1.46, x + 0.05, hy, hz], [1.6, x + 0.035, hy, hz], [1.76, x - 0.012, hy, hz], [1.9, x, hy, hz]]),
      yaw: track([[0, face], [0.28, face + 0.16], [0.5, face - 0.1], [0.74, -2.72], [1.0, -2.8], [1.22, -PI + 0.05], [1.42, -PI - 0.06], [1.8, -PI]]),
      S: track([[0, 1], [0.6, 1], [1.02, SZ], [3, SZ]]),
      R: track([[0, a[0], G, a[1]], [0.53, a[0], G, a[1]], [0.61, (a[0] + pr[0]) / 2, G + 0.08, (a[1] + pr[1]) / 2], [0.7, pr[0], G, pr[1]], [1.02, pr[0], G, pr[1]], [1.11, D + 0.2, sill + 0.02, hz - 0.1], [1.21, D - 0.08, sill + 0.1, hz - 0.18], [1.36, x + 0.075 * s, FL, HZ], [3, x + 0.075 * s, FL, HZ]]),
      Rp: track([[0, 0], [0.5, 0], [0.56, 0.5], [0.68, 0], [0.9, 0.1], [1.02, 0.75], [1.16, 0.5], [1.36, -0.5], [3, -0.5]]),
      Lf: track([[0, b[0], G, b[1]], [0.38, b[0], G, b[1]], [0.46, (b[0] + pl[0]) / 2, G + 0.08, (b[1] + pl[1]) / 2], [0.55, pl[0], G, pl[1]], [0.72, pl[0], G, pl[1]], [0.84, D + 0.07, sill + 0.06, hz - 0.08], [0.94, D - 0.18, sill + 0.03, hz - 0.17], [1.06, x - 0.075 * s, FL, HZ], [3, x - 0.075 * s, FL, HZ]]),
      Lp: track([[0, 0], [0.34, 0], [0.4, 0.5], [0.54, 0], [0.7, 0.1], [0.76, 0.6], [0.88, -0.1], [1.06, -0.5], [3, -0.5]]) };
  }
  const inn = { pitch: track([[0, 0], [0.12, 0.2], [0.3, -0.17], [0.5, 0.06], [0.72, 0.1], [0.84, 0.28], [0.98, 0.4], [1.1, 0.3], [1.21, 0.04], [1.33, -0.12], [1.47, 0.14], [1.6, 0.1], [1.74, -0.13], [1.88, 0.03], [2.05, -0.07]]), roll: track([[0, 0], [0.28, 0.1], [0.5, 0], [0.8, -0.06], [0.97, -0.34], [1.12, -0.16], [1.24, 0.02], [1.46, 0.17], [1.58, 0.15], [1.74, -0.1], [1.88, 0.03], [2.05, 0]]), hp: track([[0, 0.1], [0.2, 0.18], [0.5, 0.05], [0.8, 0.22], [0.97, 0.5], [1.1, 0.42], [1.24, 0.0], [1.4, 0.05], [1.8, 0.24], [1.95, 0.2], [2.1, 0.08]]), hy: track([[0, 0], [0.3, 0.1], [0.7, 0.3], [1.0, 0.1], [1.25, 0], [1.42, -0.5], [1.62, -0.4], [1.8, 0.2], [2.0, 0]]), hr: track([[0, 0], [0.8, 0], [1.0, -0.2], [1.2, 0.05], [1.44, -0.16], [1.74, 0.1], [1.95, 0]]), sq: track([[0, 1], [0.76, 1], [0.85, 0.94], [1.0, 1.03], [1.12, 1], [1.21, 0.9], [1.33, 1.03], [1.46, 1]]) };
  const doorIn = track([[0, 0], [0.15, 0], [0.21, 0.07], [0.34, 0.8], [0.43, 1.1], [0.5, 1.16], [0.6, 1.08], [0.7, 1.1], [1.0, 1.08], [1.18, 0.98], [1.42, 0.5], [1.5, 0.54]]);
  function enter(t, running = false) {
    if (!IN1) IN1 = enterKeys(g().userData.legs[1].position.x, g().userData); const K = IN1, held = g().userData.held && !running; clear(); let th = t < 1.5 ? doorIn(t) : 0.54 * (1 - sat((t - 1.5) / (IN.slam - 1.5)) ** 2.3); if (t >= IN.slam) th = 0; car.doorTo(th);
    K.hip(t, hipT); st.yaw = K.yaw(t); st.S = K.S(t); st.pitch = inn.pitch(t); st.roll = inn.roll(t); st.hp = inn.hp(t); st.hy = inn.hy(t); st.hr = inn.hr(t); st.squash = inn.sq(t);
    K.R(t, st.foot[0].p); K.Lf(t, st.foot[1].p); st.foot[0].pitch = K.Rp(t); st.foot[1].pitch = K.Lp(t); for (const f of st.foot) f.yaw = 0;
    const [h0, h1] = st.hand; // right: outside handle, then the edge of the door until it is shut, the key, the wheel
    to(h0, doorAt(c, th, L - 0.17, held ? -0.13 : -0.05, c.belt - 0.12, _a), E(t, 0.0, IN.grab)); to(h0, doorAt(c, th, L * 0.86, held ? 0.19 : 0.03, c.belt + 0.03, _a), E(t, 0.4, 0.56)); to(h0, doorAt(c, th, L * 0.66, D - c.w0 + 0.1, c.belt - 0.13, _a), E(t, 1.3, 1.46));
    _b[0] = c.wheel[0] + 0.13 * s; _b[1] = c.wheel[1] - 0.05; _b[2] = c.wheel[2] - 0.05; to(h0, _b, running ? 0 : E(t, IN.slam + 0.02, IN.key - 0.05)); h0.out = 0.6; to(h0, rim(c, GRIP, _a), running ? E(t, IN.slam + 0.03, IN.end - 0.02) : E(t, IN.key + 0.07, IN.end - 0.02));
    // left: balance, the pillar behind the door, then the wheel, which it pulls on
    h1.k = 0; _b[0] = D + 0.2; _b[1] = c.belt + 0.06; _b[2] = d1 + 0.12; to(h1, _b, E(t, 0.42, 0.58)); _b[0] = c.w0 + 0.07; _b[1] = c.belt + 0.12; _b[2] = d1 + 0.0; to(h1, _b, E(t, 0.56, 0.72)); to(h1, rim(c, -GRIP, _a), E(t, 0.95, 1.12));
    const w = E(t, 0.98, 1.2); st.bag = running ? 1 : E(t, 1.05, 1.34); /* at a food stop the bag never left the car */ st.bagAt[0] = -x; st.bagAt[1] = hy + 0.1 * s + (running ? 0 : sin(PI * st.bag) * 0.12); st.bagAt[2] = hz + 0.02;
    apply(g(), body, [1 - E(t, 1.02, 1.2), 1 - E(t, 0.74, 0.9)]); shade(1 - E(t, 0.95, 1.15)); return w;
  }
  // Getting out. The door is pushed, not pulled; the near leg goes first; then the weight comes forward over the feet, the hand pushes off, and they stand up and turn away.
  function exitKeys(lx, U) {
    const SZ = sizeIn(c, U), room = c.top - 0.07 - (U.top - HIP) * SZ * 0.95, r = 0.075 * s, pr = [D + 0.27, hz - 0.1], pl = [D + 0.3, hz + 0.13], up = min(hy + 0.03, room), a = side(off, lx, 0), b = side(off, lx, 1);
    return { hip: track([[0, x, hy, hz], [0.14, x + 0.02, hy, hz], [0.26, x + 0.05, hy + 0.012, hz], [0.44, x + 0.2, up, hz - 0.01], [0.56, D - 0.2, up + 0.01, hz], [0.68, D + 0.02, mix(hy, 0.36, 0.35) + 0.04, hz], [0.8, D + 0.24, 0.335, hz + 0.01], [0.93, D + 0.38, 0.372, hz + 0.035], [OUT.stand, out[0], 0.36, out[1]]]),
      yaw: track([[0, -PI], [0.12, -PI - 0.06], [0.24, -PI - 0.22], [0.46, -PI - 1.0], [0.66, -PI - 1.42], [0.85, -PI - 1.46], [OUT.stand, off]]), S: track([[0, SZ], [0.62, SZ], [1.0, 1], [2, 1]]),
      R: track([[0, x + r, FL, HZ], [0.15, x + r, FL, HZ], [0.24, D - 0.16, sill + 0.15, hz - 0.21], [0.33, D + 0.14, sill + 0.1, hz - 0.17], [OUT.foot, pr[0], G, pr[1]], [0.86, pr[0], G, pr[1]], [0.95, (pr[0] + out[0] + a[0]) / 2, G + 0.07, (pr[1] + out[1] + a[1]) / 2], [OUT.stand, out[0] + a[0], G, out[1] + a[1]]]), Rp: track([[0, -0.5], [0.17, -0.5], [0.3, 0.35], [OUT.foot, -0.05], [0.5, 0], [0.8, 0], [0.88, 0.5], [OUT.stand, 0]]),
      Lf: track([[0, x - r, FL, HZ], [0.42, x - r, FL, HZ], [0.53, D - 0.2, sill + 0.09, hz - 0.12], [0.62, D + 0.08, sill + 0.05, hz + 0.0], [0.74, pl[0], G, pl[1]], [0.92, pl[0], G, pl[1]], [0.98, (pl[0] + out[0] + b[0]) / 2, G + 0.05, (pl[1] + out[1] + b[1]) / 2], [OUT.stand, out[0] + b[0], G, out[1] + b[1]]]), Lp: track([[0, -0.5], [0.4, -0.5], [0.55, 0.45], [0.73, 0], [0.86, 0.1], [0.93, 0.4], [OUT.stand, 0]]) };
  }
  const ex = { pitch: track([[0, -0.07], [0.13, 0.04], [0.24, 0.08], [0.4, 0.16], [0.56, 0.38], [0.68, 0.42], [0.8, 0.24], [0.93, -0.07], [OUT.stand, 0]]), roll: track([[0, 0], [0.13, -0.04], [0.26, 0.2], [0.4, 0.1], [0.56, 0], [2, 0]]), hp: track([[0, 0.08], [0.14, 0.05], [0.44, 0.16], [0.6, 0.42], [0.72, 0.2], [0.86, -0.05], [OUT.stand, 0.02]]), hy: track([[0, 0], [0.1, -0.25], [0.24, -0.7], [0.44, -0.45], [0.66, 0], [0.86, 0.25], [OUT.stand, 0]]), sq: track([[0, 1], [0.54, 1], [0.64, 1.03], [0.79, 0.9], [0.92, 1.035], [OUT.stand, 1]]) };
  const doorOut = track([[0, 0], [OUT.open, 0], [0.24, 0.1], [0.36, 0.72], [0.48, 1.0], [0.56, 1.04], [0.66, wide - 0.05], [0.74, wide]]);
  function exit(t) {
    if (!OUT1) OUT1 = exitKeys(g().userData.legs[1].position.x, g().userData); const K = OUT1; clear(); const th = doorOut(t); car.doorTo(th);
    K.hip(t, hipT); st.yaw = K.yaw(t); st.S = K.S(t); st.pitch = ex.pitch(t); st.roll = ex.roll(t); st.hp = ex.hp(t); st.hy = ex.hy(t); st.squash = ex.sq(t); K.R(t, st.foot[0].p); K.Lf(t, st.foot[1].p); st.foot[0].pitch = K.Rp(t); st.foot[1].pitch = K.Lp(t);
    const [h0, h1] = st.hand; h0.out = 0.6; to(h0, rim(c, GRIP, _a), 1); to(h0, doorAt(c, th, L * 0.62, D - c.w0 + 0.1, c.belt - 0.13, _a), E(t, 0, OUT.pull)); h0.k = 1 - E(t, 0.36, 0.56); // pulls the catch, shoves, lets it swing
    to(h1, rim(c, -GRIP, _a), 1); _b[0] = x + 0.02; _b[1] = hy - 0.06; _b[2] = hz + 0.17; to(h1, _b, E(t, 0.24, 0.42)); _b[0] = c.w0 + 0.05; _b[1] = c.belt + 0.06; _b[2] = d1 - 0.0; to(h1, _b, E(t, 0.5, 0.62)); h1.k = 1 - E(t, 0.76, 0.92); // off the wheel, down on the seat to push, then the pillar
    st.bag = 1; st.bagAt[0] = -x; st.bagAt[1] = hy + 0.1 * s; st.bagAt[2] = hz + 0.02;
    apply(g(), body, [E(t, 0.3, OUT.foot), E(t, 0.6, 0.74)]); shade(E(t, 0.55, 0.8)); return 1 - E(t, 0.5, 0.7);
  }
  function shade(k) { const m = g().children[0]; m.visible = k > 0.02; if (m.visible) { const q = g(); m.position.y = (0.0 - q.position.y) / st.S; m.scale.setScalar(k); } }
  return { at, face, out, off, wide, enter, exit, c, g, tip: (th, o) => doorAt(c, th, L, 0, 0, o) };
}
