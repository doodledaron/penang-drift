// Motion maths. No scene, no three.js: it only writes numbers onto the objects you hand in.
//
// EVERY FRAME, in this order, after main.js has placed the player's car and the traffic:
//   const ride = carStart();                                        // once
//   if (state !== 'intro') carStep(ride, dt, { x, vx, v, brake, low }, car);   // sets car.body (roll, pitch, heave), wheels, luggage
//   if (crash && crashStep(crash, dt, car, hitVehicle)) crash = null;  // ADDS on top. true = settled (a 'final' keeps its last pose, so keep calling it)
// carStep replaces the lines that set car.body.rotation.x / .z. Reuse one input object. v = road speed in m/s, brake = true or 0..1,
// low = energy low. ax is optional. Call it on every screen but the intro (v = 0 there gives the idle shake): it is also the clock for traffic and people.
//
// ON A HIT ('hit' event with a cause, or 'over' with cause 'crash'):
//   crash = crashStart({ x: sim.x, vx: sim.vx, v: sim.v, dx: n.x - sim.x, dz: n.d, model: n.model, side, kind });
//   side = true when it touched while alongside. kind = 'bump' | 'swipe' | 'crash' | 'final', or leave it out and it is worked out
//   from side and model. Use 'final' when the trip is over: the car spins, stays where it ends and the suitcase comes off.
//   hitVehicle = pool.live.get(n.id) (may be undefined). It is moved with the same step.
//   For 'final' drop the old spin / hop / z lines in main.js. On a new trip: crash = null and crashClear(car).
//
// Reduced motion: motion.calm is true when the system asks for it. Settings may change it. Everything then moves about a fifth as much and nothing spins.
// The crash is a formula of time, so 30 and 60 fps give the same picture.
export const motion = { calm: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches };
export const road = { t: 0, v: 0, on: false }; // shared clock and speed, written by carStep, read by the traffic
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sat = (v) => clamp(v, 0, 1), out3 = (t) => { const q = 1 - sat(t); return 1 - q * q * q; }, smooth = (t) => { t = sat(t); return t * t * (3 - 2 * t); };
const ring = (t, w, k) => (t <= 0 ? 0 : Math.exp(-k * t) * Math.sin(w * t)); // struck spring
const kick = (t, a, k) => (t <= 0 ? 0 : t < a ? smooth(t / a) : Math.exp(-k * (t - a))); // fast up, slow back
const arc = (t, T) => (t <= 0 || t >= T ? 0 : 4 * (t / T) * (1 - t / T));

// Exact step of a damped spring towards a target that holds still during dt. s[i] = value, s[i + 1] = speed. Same path at any frame rate.
export function spring(s, i, to, w, z, dt) {
  const a = s[i] - to, b = s[i + 1], e = Math.exp(-w * z * dt), r = w * Math.sqrt(Math.max(1e-6, 1 - z * z)), c = Math.cos(r * dt), n = Math.sin(r * dt), k = (b + w * z * a) / r;
  s[i] = to + e * (a * c + k * n); s[i + 1] = e * ((k * r - w * z * a) * c - (a * r + w * z * k) * n); return s[i];
}

// ---- the player's car while driving
export const carStart = () => ({ s: new Float64Array(14), t: 0, vx: 0, v: 0, ax: 0, av: 0, spin: 0, first: true });
export function carStep(o, dt, i, car) {
  const s = o.s, A = motion.calm ? 0.25 : 1; if (dt > 0.1) dt = 0.1; if (dt <= 0) return o; o.t += dt; road.t += dt; road.v = i.v || 0; road.on = true;
  if (o.first) { o.vx = i.vx || 0; o.v = i.v || 0; o.first = false; }
  const ax = i.ax ?? clamp(((i.vx || 0) - o.vx) / dt, -160, 160), av = clamp(((i.v || 0) - o.v) / dt, -40, 40), f = 1 - Math.exp(-dt * 18); o.ax += (ax - o.ax) * f; o.av += (av - o.av) * f; o.vx = i.vx || 0; o.v = i.v || 0;
  const t = o.t, v = Math.abs(o.v), brake = +i.brake || 0, run = sat(v / 6), rough = sat(v / 28), still = 1 - run;
  // springs: 0 roll, 2 pitch, 4 heave, 6 steer, 8 luggage roll, 10 luggage pitch, 12 driver's head
  const roll = spring(s, 0, clamp(o.ax * 0.0011 + o.vx * 0.0065, -0.13, 0.13), 15, 0.42, dt), pitch = spring(s, 2, clamp(o.av * 0.0035 - brake * 0.05, -0.085, 0.07), 11, 0.4, dt), sink = spring(s, 4, -Math.abs(o.vx) * 0.0028 - brake * 0.012, 16, 0.45, dt);
  const steer = spring(s, 6, clamp(-o.vx * 0.045, -0.5, 0.5), 24, 0.8, dt), br = spring(s, 8, clamp(o.ax * 0.0014, -0.12, 0.12), 19, 0.22, dt), bp = spring(s, 10, clamp(-o.av * 0.004 - brake * 0.05, -0.1, 0.1), 17, 0.24, dt), hd = spring(s, 12, clamp(o.ax * 0.0009 + o.vx * 0.004, -0.09, 0.09), 9, 0.5, dt);
  const cough = i.low ? Math.max(0, Math.sin(t * 5.3) * Math.sin(t * 2.1 + 1)) ** 3 : 0; // an engine that is giving up
  o.roll = (roll + (still * 0.0035 + rough * 0.004) * Math.sin(t * 31) * (i.low ? 2 : 1) + rough * 0.005 * Math.sin(t * 9.1)) * A;
  o.pitch = (pitch + rough * 0.004 * Math.sin(t * 13.3 + 1) - cough * 0.035 + still * 0.0015 * Math.sin(t * 27)) * A;
  o.heave = clamp((sink + still * 0.004 * Math.sin(t * 43) + rough * 0.007 * Math.sin(t * 17.7) + cough * 0.02) * A, -0.07, 0.07);
  o.steer = steer; o.spin = (o.spin - clamp(o.v, -40, 40) * dt) % 1000; o.bagRoll = (br + rough * 0.012 * Math.sin(t * 21)) * A; o.bagPitch = bp * A; o.head = hd * A;
  if (car) {
    const b = car.body; b.rotation.x = o.pitch; b.rotation.z = o.roll; b.position.y = o.heave; b.scale.set(1, 1, 1);
    car.wheels?.(o.spin, o.steer, o.v); car.luggage?.(o.bagRoll, o.bagPitch); car.lean?.(o.head);
  }
  return o;
}
export const leanStep = carStep, idleStep = (o, dt, car) => carStep(o, dt, STOPPED, car);
const STOPPED = { x: 0, vx: 0, v: 0, brake: 0, low: false };

// ---- crashes
const MASS = { bicycle: 0.3, moto: 0.4, flymoto: 0.4, uncle: 0.4, trishaw: 0.55, tiny: 0.85, hatch: 0.95, sedan: 1, mpv: 1.15, van: 1.3, lorry: 2.6, bus: 3 };
// size of each part of the motion per kind: dive, roll, yaw, hop, squash, shove sideways, bounce back, luggage
const KIND = {
  bump: { dive: 0.05, roll: 0.05, yaw: 0.07, hop: 0.05, sq: 0.03, x: 0.12, z: 0.1, bag: 0.1, T: 1.0 },
  swipe: { dive: 0.012, roll: 0.12, yaw: 0.15, hop: 0.02, sq: 0.02, x: 0.34, z: 0, bag: 0.2, T: 1.3 },
  crash: { dive: 0.15, roll: 0.06, yaw: 0.22, hop: 0.04, sq: 0.1, x: 0.22, z: 0.5, bag: 0.3, T: 1.6 },
  final: { dive: 0.2, roll: 0.12, yaw: 0.85, hop: 0.07, sq: 0.16, x: 0.75, z: 1.7, bag: 0.35, T: 2.4 },
};
export function crashStart({ x = 0, vx = 0, v = 20, dx = 0, dz = 3, model = 'sedan', side = false, kind } = {}) {
  const m = MASS[model] ?? 1, k = kind || (side ? 'swipe' : m < 0.6 ? 'bump' : 'crash'), s = dx ? Math.sign(dx) : vx ? Math.sign(vx) : 1;
  const hard = clamp(0.55 + Math.abs(v) / 50, 0.6, 1.15) * (k === 'bump' || k === 'swipe' ? 1 : clamp(0.8 + m * 0.18, 0.85, 1.2));
  return { t: 0, k, final: k === 'final', x, s, m, hard, off: clamp(Math.abs(dx) / 1.7, 0, 1), push: clamp(1 / (0.45 + m), 0.25, 1.25), drift: clamp(vx * 0.03, -0.4, 0.4), light: m < 0.6, dz, done: false,
    px: 0, py: 0, pz: 0, yaw: 0, tilt: 0, rx: 0, rz: 0, sy: 1, sz: 1, bagZ: 0, nx: 0, ny: 0, nz: 0, nyaw: 0, nrx: 0, nrz: 0 };
}
export function crashStep(o, dt, car, npc) {
  o.t += dt; const t = o.t, K = KIND[o.k], h = o.hard, s = o.s, F = o.final, C = motion.calm ? 0.2 : 1, G = C * h, w = 1 - smooth((t - K.T * 0.6) / (K.T * 0.4)); // everything that must return to rest is faded out by T
  // nose down on contact, then up, then smaller each time
  const dive = kick(t, 0.055, 9) * 1.15 - ring(t - 0.07, 15, 5) * 0.45, hop = arc(t - 0.03, 0.42) + arc(t - 0.45, 0.24) * 0.28 + arc(t - 0.69, 0.15) * 0.08;
  o.rx = -K.dive * G * dive * w; o.rz = s * K.roll * G * (o.k === 'swipe' ? ring(t, 14, 3.6) * 1.35 : ring(t, 12, 4)) * w;
  const q = kick(t, 0.04, 16) - ring(t - 0.09, 26, 8) * 0.5; o.sz = 1 - K.sq * G * q * w; o.sy = 1 + K.sq * G * q * 0.55 * w;
  o.py = K.hop * G * hop; const land = ring(t - 0.45, 24, 7) * K.hop * G; o.rx += land * 0.08 * w; o.sy -= Math.max(0, land) * 0.3 * w;
  if (F) { // it stays where it ends up
    const e = out3(t / 0.95), a = 0.4 + 0.6 * o.off; o.yaw = -s * K.yaw * a * G * (e + ring(t - 0.7, 9, 6) * 0.06); o.pz = K.z * G * out3(t / 0.85); o.px = clamp(o.x + (-s * K.x * a * G + o.drift * C) * e, -4, 4) - o.x; o.tilt = -s * 0.2 * G * arc(t - 0.05, 0.5);
  } else {
    o.yaw = (o.k === 'swipe' ? s : -s) * K.yaw * G * (kick(t, 0.09, 5.5) - ring(t - 0.12, 11, 4.5) * 0.35) * w; o.px = -s * K.x * G * kick(t, 0.1, 4.5) * w; o.pz = K.z * G * kick(t, 0.12, 4.2) * w; o.tilt = o.k === 'swipe' ? s * 0.05 * G * arc(t, 0.4) : 0;
  }
  // the other one: light things fly further, a bus hardly notices
  const p = o.push * G, N = F ? out3(t / 0.7) : kick(t, 0.12, 3.6) * w, soft = o.k === 'bump' ? 0.5 : 1;
  o.nx = F ? s * p * 0.35 * (0.3 + o.off) * N : 0; o.nz = F ? -p * 1.3 * N : 0; /* on a trip the rules move him (knock in sim.js) */ o.nyaw = -s * p * (F ? 0.3 * o.off : 0.1 * soft) * N;
  o.nrx = p * (o.k === 'swipe' ? 0.02 : 0.09 * soft) * ring(t - 0.02, 13, 3.8) * w; o.nrz = -s * p * (o.k === 'swipe' ? 0.14 : 0.06) * ring(t - 0.02, o.light ? 9 : 12, 3.4) * w; o.ny = p * 0.03 * soft * arc(t - 0.02, 0.3);
  if (car) {
    car.position.x += o.px; car.position.y += o.py; car.position.z += o.pz; car.rotation.y += o.yaw; car.rotation.z = o.tilt; if (o.tilt) car.position.y += Math.abs(Math.sin(o.tilt)) * 0.85; // tips over its outer wheels, never into the road
    const b = car.body, lim = o.rx < -0.09 ? -0.09 : o.rx > 0.09 ? 0.09 : o.rx, tip = o.rx - lim; car.rotation.x = tip; car.position.y += Math.abs(Math.sin(tip)) * 1.1; b.rotation.x += lim; // the springs take the first part, then the far wheels leave the road
     b.rotation.z += o.rz; b.scale.set(1 + (1 - o.sz) * 0.35, o.sy, o.sz); floor(b, 0.85, 1.76);
    const lurch = K.bag * G * (kick(t, 0.07, 7) - ring(t - 0.09, 17, 4) * 0.7) * w; car.luggage?.(s * lurch * (o.k === 'swipe' ? 1.4 : 0.35), -lurch * (o.k === 'swipe' ? 0.2 : 1));
    if (F && C === 1 && car.loose) bag(o, car); if (F) car.wheels?.(null, -s * 0.42 * out3(t / 0.3), 0);
  }
  if (npc) { npc.position.x += o.nx; npc.position.y += o.ny; npc.position.z += o.nz; npc.rotation.y += o.nyaw; npc.body.rotation.x += o.nrx; npc.body.rotation.z += o.nrz; if (npc.half) floor(npc.body, npc.half[0], npc.half[1]); }
  o.done = t >= K.T; return !F && o.done;
}
// keep the lowest corner of the hull (0.24 m clearance) above the road however it dives or rolls
function floor(b, hw, hl) { b.position.y = Math.max(b.position.y, Math.abs(Math.sin(b.rotation.x)) * hl + Math.abs(Math.sin(b.rotation.z)) * hw - 0.2); }
// The suitcase: thrown forward against its strap, then off the side away from the hit, two bounces, a short slide, flat on the road.
function bag(o, car) {
  const t = o.t - 0.12; if (t <= 0) return; let s = -o.s; const wide = Math.abs(o.x + s * 2.7) > 5; if (wide) s = -s; const T1 = 0.62, T2 = 0.3, T3 = 0.16, e = Math.min(t, T1 + T2 + T3), u = e / (T1 + T2 + T3), go = 1 - (1 - u) ** 1.6, G = 0.17;
  const y = t < T1 ? 2.0 + (G - 2.0) * (t / T1) ** 2 + arc(t, T1) * 0.75 : G + arc(t - T1, T2) * 0.34 + arc(t - T1 - T2, T3) * 0.09, k = smooth(t / 0.1), turn = out3(t / (T1 + T2));
  car.loose(k, o.x - 0.22 + (s * (wide ? 2.75 : 3.45) + 0.22) * go, y, 0.5 + (wide ? 2.2 : 0.5) * go, 0.5 * Math.sin(turn * Math.PI), 0.8 * go * s, -s * Math.PI * 2 * turn);
}
export function crashClear(car) { if (!car) return; car.rotation.x = car.rotation.z = 0; car.body.scale.set(1, 1, 1); car.body.position.y = 0; car.body.rotation.set(0, 0, 0); car.loose?.(0); car.luggage?.(0, 0); }
