import * as THREE from 'three';
import { bendy, paintMat } from './lib.js';
import { fixLook, makeAvatar, TONE } from './characters.js';
import { IN, OUT, boarding } from './board.js';
import { motion } from './motion.js';
import { softTex } from './vehicles.js';
import { LIFT, TOOL, eatOf, propGeo, satayChunk } from './eatfood.js';
// The food stop: the car pulls in, the camera swings down to the stall, they get out (board.js), trot round the nose, order, eat this very dish, trot back, get in and drive off.
// const eat = createEatScene({ scene, camera, car, avatar, look, stop, stall, secs: EAT, on });
//   scene, camera, car   the game's own. The driving camera is worked out first, every frame; this only blends away from it and back.
//   avatar, look         the player's person and their look. Borrowed: always put back hidden, at rest and still in the scene.
//   stop, stall          the trip.stops entry and its group from stops.js (userData.cook, userData.kind)
//   secs                 how long the car stands (sim.js EAT)
//   on(what)             'door_open' 'door' 'order' 'cook' 'bite' 'yum' 'seat': sounds and words, at the moment they belong to
// update(dt, { left, from, v, eatT, S }) every frame after the camera is placed. All timing follows the sim's own clock, so pause and slow motion just work.
//   left = metres still to roll, from / v = the same at the start of the stop, eatT = seconds at the stall (null once the car drives off), S = metres driven.
//   Returns true when the stall is behind the car and everything is given back.
// hides(n) true while a road user would stand in the picture: main.js leaves it undrawn.
// skip()    they are back in the car at once (a puff of dust hides it) and the camera returns. dispose() gives everything back right now.
const { sin, cos, PI, max, min, abs, atan2, sqrt, exp } = Math;
const sat = (t) => max(0, min(1, t)), seg = (t, a, b) => sat((t - a) / (b - a)), ease = (t) => t * t * (3 - 2 * t), soft = (t) => t * t * t * (t * (t * 6 - 15) + 10), E = (t, a, b) => ease(seg(t, a, b)), hump = (t, a, b) => sin(seg(t, a, b) * PI), mix = (a, b, k) => a + (b - a) * k;
const back = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; // arrives with a small overshoot
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const SIZE = 1.2, PAVE = 0.18, STALL = V3(-5.42, 0, -3.8); // the spot in front of the cart, metres from the stop
// Seconds since the car stood still. The way back ends when the car leaves (secs), so that part counts from the end.
// out = [when they reach for the door, how fast it is played], feet = standing beside the car, back = [run back, hand on the handle, door shut], both measured from secs
// Slow on purpose: a stroll to the stall, a good look at the dish (show), two unhurried bites, a happy moment (JOY), a stroll back. Whoever is in a hurry has the Skip button.
const T = { out: [-0.34, 1.13], shut: [0.8, 1.0], run: [0.58, 2.2], call: [2.2, 2.95], nod: [2.6, 3.15], give: [3.0, 3.5], pass: [4.0, 4.6], turn: [4.0, 4.6], show: [4.45, 5.3, 6.2, 7.1], eat: 6.3, back: [-2.2, -0.85, 0.1] }, JOY = 1.15;
const PEOPLE = { // the person at the stall, dressed like the one stops.js draws there
  uncle: { base: 'slim', skin: 'honey', hair: 'bald', top: 'singlet', color: 'blue', bottom: 'shorts', extra: 'towel' }, auntie: { base: 'round', skin: 'light', hair: 'perm', top: 'batik', color: 'pink', bottom: 'slacks', extra: 'none' },
  boss: { base: 'round', skin: 'tan', hair: 'bald', top: 'apron', color: 'white', bottom: 'slacks', extra: 'glasses' }, hawker: { base: 'sturdy', skin: 'honey', hair: 'cap', top: 'apron', color: 'tomato', bottom: 'slacks', extra: 'none' },
  makcik: { base: 'round', skin: 'tan', hair: 'tudung', top: 'bajukurung', color: 'teal', bottom: 'skirt', extra: 'none' }, nenek: { base: 'petite', skin: 'light', hair: 'greybun', top: 'batik', color: 'purple', bottom: 'slacks', extra: 'glasses' },
};
const WHO = { ckt: 'uncle', kopi: 'uncle', wantan: 'boss', kandar: 'boss', koaykak: 'nenek', tst: 'nenek', apom: 'makcik', laksa: 'makcik', lok: 'hawker', cendol: 'hawker', rojak: 'hawker' };
let puffMat = null;
const F = V3(), D = V3(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P1 = V3(), P2 = V3(), DOWN = V3(0, -1, 0), D2 = V3();
// Point an arm (rest: hanging from its shoulder, hand 0.33 below) at a place given in body units. k = how far it follows, 0..1
function reach(U, i, p, k) {
  if (k <= 0) return; const a = U.arms[i]; U.torso.updateMatrix(); U.root.updateMatrix(); M.multiplyMatrices(U.root.matrix, U.torso.matrix).invert(); D.copy(p).applyMatrix4(M).sub(a.position); const L = D.length(), c = max(0.6, min(1.42, sqrt(max(0.02, L * L - 0.0125)) / 0.33));
  F.set(i ? 0.1 : -0.1, -0.33 * c, 0.05).normalize(); Q.setFromUnitVectors(F, D.normalize()); a.quaternion.slerp(Q, k); a.scale.y = mix(a.scale.y, c, k);
}
const handAt = (U, i, out) => { U.torso.updateMatrix(); U.root.updateMatrix(); U.arms[i].updateMatrix(); return out.set(i ? 0.1 : -0.1, -0.33, 0.05).applyMatrix4(U.arms[i].matrix).applyMatrix4(U.torso.matrix).applyMatrix4(U.root.matrix); };

export function createEatScene({ scene, camera, car, avatar, look, stop, stall, secs, on = () => {}, puff }) {
  const food = eatOf(stop.food), style = food.style, calm = motion.calm, A = calm ? 0.25 : 1, X = -4.1, seat = boarding(car), R0 = secs + T.back[0], R1 = secs + T.back[1], RATE = IN.slam / (T.back[2] - T.back[1]), DONE = R1 + IN.end / RATE; // a bag in the hand stays in the car
  const me = avatar, U = me.userData, own = [], add = (parent, fn, mat = paintMat) => { const g = propGeo(fn), m = new THREE.Mesh(g, mat), o = new THREE.Group(); m.position.y = -LIFT; m.frustumCulled = false; o.add(m); parent.add(o); own.push(g); return o; };
  scene.add(me); me.visible = false;
  // ---- the stall person
  const world = new THREE.Group(); scene.add(world); const kind = stall?.userData.kind, who = PEOPLE[WHO[kind] || 'auntie'], cook = makeAvatar(who), C = cook.userData; world.add(cook); cook.position.set(...(kind === 'tst' ? [-6.88, 0.3, -6.1] : kind === 'kopi' ? [-6.75, 0.3, -6.16] : [-6.9, 0.32, -6.16])); cook.scale.setScalar(1.43); cook.children[0].visible = false;
  const ladle = add(C.body, TOOL.ladle.make), still = stall?.userData.cook, halo = stall?.userData.glow; if (still) still.visible = false;
  // ---- the dish and what goes with it, all in the player's own body units
  const kit = new THREE.Group(); kit.scale.x = -1; U.body.add(kit); const dish = add(kit, food.dish), tool = add(kit, ({ noodle: TOOL.chop, bite: TOOL.chop, rice: TOOL.spoon, soup: TOOL.spoon, cold: TOOL.spoon, stick: TOOL.stick }[style] || { make: (k) => k.ball(0.001, 0, 0, 0, '#fff', 0) }).make), len = { noodle: 0.27, bite: 0.27, stick: 0.25 }[style] || 0.21;
  const body = dish.children[0].geometry, ware = body.userData.ware || 0, full = body.index.count;
  const bit = food.bit ? add(kit, food.bit) : null, chunks = style === 'stick' ? [0, 1, 2, 3].map(() => { const o = add(kit, satayChunk); return o; }) : [];
  const skin = TONE[fixLook(look).skin], tone = new THREE.Color(skin).lerp(new THREE.Color('#ff5a4a'), food.react === 'spicy' ? 0.62 : 0.34).getStyle(), face = new THREE.Group(); U.head.add(face);
  const mouth = add(face, (k) => { k.orb(0.052, 0.05, 0.02, 0, 0, 0, '#5a1c1c', 10); k.orb(0.032, 0.02, 0.014, 0, -0.022, 0.012, '#e8604f', 7); }), cheek = [-1, 1].map((e) => add(face, (k) => k.orb(0.066, 0.052, 0.03, 0, 0, 0, tone, 9, 0, e * 0.62))); mouth.position.set(0, -0.15, 0.318); cheek.forEach((c, i) => c.position.set((i ? 1 : -1) * 0.205, -0.1, 0.262));
  puffMat ||= bendy(new THREE.MeshBasicMaterial({ map: softTex, color: '#fff8ea', transparent: true, depthWrite: false, opacity: 0.3 })); const quad = new THREE.PlaneGeometry(1, 1); own.push(quad); const steam = food.hot ? [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(quad, puffMat); m.frustumCulled = false; m.renderOrder = 4; scene.add(m); return m; }) : [];
  // ---- the way round the nose, and the camera
  const nose = -(car.half?.[1] || 1.8), SK = seat.c.skin, tip = seat.tip(seat.wide, [0, 0, 0]), edge = [0, 0, 0], at = (x, z) => V3(X + x, 0, z), curve = (l) => new THREE.CatmullRomCurve3(l, false, 'centripetal');
  const wayOut = curve([at(...seat.out), at(tip[0] - 0.02, tip[2] + 0.42), at(tip[0] + 0.4, tip[2] - 0.02), at(SK + 0.78, seat.c.door[0] - 0.55), at(0.9, nose - 0.55), at(-0.1, nose - 1.05), STALL.clone()]), wayIn = curve([STALL.clone(), at(0.2, nose - 0.8), at(SK + 0.45, nose - 0.1), at(SK + 0.86, -0.3), at(SK + 0.84, seat.at[1] - 0.12), at(...seat.at)]);
  const runs = [wayOut, wayIn].map((c) => { const far = c.getLength(), hop = U.step * SIZE * (U.step < 0.4 ? 2 : 1.5), n = Math.round(far / hop); return { c, far, hop: far / n, n }; }); // they run: both feet leave the ground, so a step carries further than a walking one. A whole number of steps, so they end on both feet
  const tall = camera.aspect < 0.8, wide = camera.aspect > 1.5, turn = tall ? 0.98 : 1.06, beside = (a, d, y, look, fov) => ({ pos: V3(STALL.x + sin(a) * d, y, STALL.z + cos(a) * d), look, fov });
  const ASK = beside(tall ? 1.2 : 1.22, tall ? 4.9 : wide ? 5.1 : 4.8, 2.3, V3(STALL.x + (tall ? -0.4 : -0.45), tall ? 1.25 : wide ? 1.36 : 1.25, STALL.z - (tall ? 0.42 : 0.5)), tall ? 48 : wide ? 36 : 40); // both of them: the person at the stall beside your head
  const SEE = beside(turn, tall ? 4.3 : wide ? 4.3 : 4.3, 2.12, V3(STALL.x + (tall ? 0.02 : -0.2), tall ? 1.14 : wide ? 1.14 : 1.12, STALL.z - (tall ? 0.05 : 0.2)), tall ? 45 : wide ? 36 : 40); // you and the dish
  const high = seat.c.hip[0] - 0.57, CAR = { pos: V3(X + (tall ? 4.9 : 4.3), 2.35 + high, tall ? 3.0 : 2.5), look: V3(X + 1.0, 0.82 + high, 0.12), fov: tall ? 50 : 34 }, BACK = { pos: V3(X + (tall ? 4.7 : 4.2), 2.3 + high, tall ? 2.6 : 2.2), look: V3(X + 0.9, 0.85 + high, 0.2), fov: tall ? 48 : 33 }; // the open door: seat and steering wheel
  const pos = V3(), eye = V3(), up = V3(), base = V3(), q0 = new THREE.Quaternion(), look4 = new THREE.Matrix4(), home = turn; // home = facing the camera
  const HOLD = V3(0, 0.6, 0.5), MOUTH = V3(0, 0.965, 0.375), cues = [[T.out[0] + OUT.open / T.out[1], 'door_open'], [T.shut[1] - 0.06, 'door'], [T.call[0] + 0.02, 'order'], [T.give[0] - 0.1, 'cook'], [T.eat + 0.5, 'bite'], [T.eat + (R0 - T.eat) * 0.36 + 0.5, 'bite'], [R0 - JOY + 0.2, 'yum'], [R1 + IN.open / RATE, 'door_open'], [R1 + IN.sit / RATE, 'seat'], [secs + T.back[2] - 0.06, 'door']];
  let t = -9, clock = 0, last = 0, skipAt = null, given = false, fov = camera.fov, W = 0, z = 0, gone = false; const heading = { y: 0 };

  function giveBack() { // the person and the car, exactly as the drive expects them
    if (given) return; given = true; kit.removeFromParent(); face.removeFromParent(); U.body.position.set(0, 0, 0); U.body.scale.set(1, 1, 1); U.rest?.(); for (const s of steam) s.visible = false;
    avatar.visible = false; avatar.position.set(0, 0, 0); avatar.rotation.set(0, 0, 0); avatar.scale.setScalar(1); scene.add(avatar); car.setDoor?.(0); if (car.driver) car.driver.visible = true; car.hold?.(0);
  }
  function dispose() {
    if (gone) return; giveBack(); gone = true; camera.fov = fov; camera.updateProjectionMatrix(); for (const s of steam) s.removeFromParent(); ladle.removeFromParent(); C.free(); world.removeFromParent(); own.forEach((g) => g.dispose()); if (still) still.visible = true; if (halo) halo.position.z = 0;
  }
  const dirAt = (c, w) => { c.getTangentAt(sat(w), D2); return atan2(D2.x, D2.z); };
  const swing = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k; };

  function person(e0) {
    const tau = (t - T.out[0]) * T.out[1], out = t < T.run[0], inn = t >= R1, home2 = !out && t > R0, there = t >= DONE; let load = out ? 1 - E(tau, 0.5, 0.7) : inn ? E((t - R1) * RATE, 0.98, 1.2) : 0;
    // springs: the car comes up as they leave it, sinks when they drop into the seat, and rocks when the door slams
    const slam = max(0, t < R1 ? t - T.shut[1] : t - secs - T.back[2]), hit = slam > 0 ? sin(slam * 22) * exp(-slam * 6) : 0; car.body.position.y -= (0.028 * load + 0.01 * hit) * A; car.body.rotation.z += (-0.02 * load + (inn || !out ? 0.022 * hit : 0) + 0.02 * hump(tau, 0.45, 0.9)) * A;
    me.visible = !out && !inn; if (car.driver) car.driver.visible = out || inn;
    if (out) { if (tau > 0) seat.exit(tau); return; } if (inn) { if (!there) seat.enter((t - R1) * RATE, true); car.driver.userData.blink(clock, 1); return; }
    const q = seg(t, ...T.shut); car.doorTo?.(home2 ? 0 : seat.wide * (1 - q * q)); // a flick with the left hand on the way past
    const { c, n } = runs[home2 ? 1 : 0], w0 = home2 ? seg(t, R0, R1) : seg(t, ...T.run), pace = (u) => (u < 0.16 ? (u * u) / 0.2688 : u > 0.84 ? 1 - ((1 - u) * (1 - u)) / 0.2688 : 0.0952 + (u - 0.16) * 1.1905), go = pace(w0);
    const run = w0 <= 0 || w0 >= 1 ? 0 : E(w0, 0, 0.1) * (1 - E(w0, 0.9, 1)), feet = go * n, bounce = abs(sin(feet * PI)) * 0.05 * run * A;
    U.walk((feet + 0.5) * U.step, run); U.blink(clock, 1); U.carry.scale.setScalar(U.held ? 0.001 : 1);
    c.getPointAt(sat(go), P1); me.position.set(P1.x, PAVE * ease(sat((-P1.x - 4.72) / 0.3)), P1.z); me.position.y += bounce; me.scale.setScalar(mix(1, SIZE, home2 ? 1 - E(go, 0.2, 0.85) : E(go, 0.2, 0.85))); // the picture is closer at the stall, so they may be a little bigger there
    const tan = dirAt(c, go), toCook = atan2(cook.position.x - STALL.x, cook.position.z - STALL.z);
    let y; if (home2) { y = swing(home, tan, E(t, R0 - 0.02, R0 + 0.14)); y = swing(y, seat.face, E(t, R1 - 0.2, R1)); } else { y = swing(toCook, tan, 1 - E(t, T.run[1] - 0.25, T.run[1])); y = swing(seat.off, y, E(t, T.run[0], T.run[0] + 0.14)); y = swing(y, home, E(t, ...T.turn)); } me.rotation.set(0, y, 0);
    if (!home2 && t < T.shut[1] + 0.05) { const k = E(t, T.shut[0] - 0.1, T.shut[0]) * (1 - E(t, T.shut[0] + 0.08, T.shut[0] + 0.18)); if (k > 0) { seat.tip(seat.wide * (1 - q * q), edge); me.updateMatrix(); reach(U, 1, F.set(X + edge[0], seat.c.belt, edge[2]).applyMatrix4(M2.copy(me.matrix).invert()), k); } }
    // ---- order
    const call = E(t, ...[T.call[0], T.call[0] + 0.16]) * (1 - E(t, T.call[1], T.call[1] + 0.2)); if (call > 0) { U.arms[0].rotation.z -= (2.2 + sin(clock * 15) * 0.22 * A) * call; U.arms[0].rotation.x -= 0.35 * call; U.torso.rotation.z -= 0.06 * call; U.torso.scale.y = 1 + 0.03 * call; U.body.position.y = abs(sin(seg(t, 1.5, 1.95) * PI * 2)) * 0.05 * A; } else U.body.position.y = 0;
    eating(e0);
  }
  // Where the dish is: over the counter in the cook's hands, through the air, in front of the player, and back again.
  // Everything in the kit is worked out as if the tool hand were at +x, then mirrored: people here eat with the RIGHT hand, and that is arm 0
  const hold = (i, p, k) => reach(U, 1 - i, D2.set(-p.x, p.y, p.z), k), grip = (o) => { handAt(U, 0, o); o.x *= -1; return o; };
  function eating(e) {
    const stay = R0 - T.eat, pass = seg(t, ...T.pass), ret = seg(t, R0 - 0.2, R0 + 0.16), bare = ['finger', 'cone', 'stick', 'cup', 'glass'].includes(style); kit.visible = t > T.give[0] && t < R0 + 0.55;
    const got = E(t, T.pass[0] - 0.12, T.pass[1]) * (1 - E(t, R0 - 0.2, R0)); // 1 = both hands are busy with it
    const n = sat(e / stay), BITE = [[0.02, 0.36], [0.36, 0.68]], joy = E(e, stay - JOY, stay - JOY + 0.25) * (1 - E(e, stay - 0.1, stay + 0.05)), H = HOLD, lean = got * (1 - joy);
    let dip = 0, lift = 0, chew = 0, open = 0, tilt = 0; for (const [a, b] of BITE) { const u = seg(n, a, b); if (u > 0 && u < 1) { dip = u; lift = E(u, 0.12, 0.42) * (1 - E(u, 0.84, 1)); open = E(u, 0.28, 0.42) * (1 - E(u, 0.7, 0.8)); } chew += hump(n, a + (b - a) * 0.72, b + 0.1) * 0.8; }
    const second = n > BITE[1][0], mood = food.react, tremble = mood === 'cold' ? sin(clock * 52) * 0.02 * joy * A : 0;
    // ---- body: leans in to eat, straightens up when it is good
    U.torso.rotation.x += 0.05 * lean + 0.1 * lift * got; U.head.rotation.x += (0.12 * (1 - lift) + 0.02) * lean; U.torso.scale.y *= 1 + 0.012 * sin(clock * 5);
    U.body.rotation.z = 0; if (joy > 0) {
      if (mood === 'cold') { U.torso.rotation.z += tremble * 1.6; U.head.rotation.z += tremble * 2.4; U.head.rotation.x += 0.12 * joy; U.torso.scale.y *= 1 - 0.05 * joy; } else if (mood === 'spicy') { U.head.rotation.z += sin(clock * 19) * 0.09 * joy * A; U.body.position.y += abs(sin(clock * 15)) * 0.045 * joy * A; } else if (mood === 'awake') { U.torso.scale.y *= 1 + 0.07 * joy; U.head.rotation.x -= 0.12 * joy; U.body.position.y += hump(e, stay - 0.5, stay - 0.2) * 0.1 * A; }
      else { U.body.position.y += abs(sin(seg(e, stay - JOY, stay - 0.06) * PI * 3)) * 0.09 * A; U.head.rotation.z += sin(clock * 10) * 0.08 * joy * A; U.head.rotation.x -= 0.1 * joy; } }
    const shut = mood === 'awake' ? 1 + 0.75 * joy : 1 - 0.95 * joy; if (joy > 0) U.blink(mood === 'awake' ? 1 : clock, max(0.1, shut)); else if (lift > 0.6 && !open) U.blink(1, 0.5);
    mouth.scale.setScalar(max(0.001, max(open, joy * (mood === 'cold' ? 0.55 : 0.8)) * (t < R0 + 0.1 ? 1 : 0))); if (joy > 0 && mood !== 'cold') mouth.scale.x *= 1.35; const ch = max(sat(chew) * (0.75 + 0.3 * sin(clock * 24)), joy * 1.0, mood === 'spicy' && second ? 0.8 : 0) * (t < R0 + 0.3 ? 1 : 0); cheek.forEach((c) => c.scale.setScalar(max(0.001, ch)));
    if (!kit.visible) return;
    // ---- the dish
    me.updateMatrix(); M2.multiplyMatrices(me.matrix, M.makeTranslation(0, U.body.position.y, 0)).invert(); const Y = U.body.position.y, tip = 0.36;
    P1.set(-6.62, 1.3 + 0.62 * back(seg(t, ...T.give)), -5.45 + z).applyMatrix4(M2), P1.x *= -1; if (ret > 0) { P1.set(-6.5, 1.62, -4.95 + z).applyMatrix4(M2); P1.x *= -1; } // from the cook's hands; the empty one lands on the counter
    const two = style === 'cup' || style === 'glass' || style === 'cone', h = P2.copy(H); if (two) h.set(-0.13, 0.6, 0.4); if (stop.food === 'icekacang') h.y -= 0.1; /* a tall one: keep the mouth in view */ if (style === 'soup' && second) { h.y += 0.22 * lift; h.z -= 0.07 * lift; tilt = -0.85 * lift; }
    const k = ret > 0 ? 1 - ease(ret) : ease(pass), fly = sin(k * PI) * (ret > 0 ? 0.45 : 0.4), size = (two && style !== 'cone' ? 1.0 : 1) * (t < T.give[1] ? mix(0.5, 1, back(seg(t, ...T.give))) : 1); dish.position.lerpVectors(P1, h, k); dish.position.y += fly; dish.scale.setScalar(size); if (ware) { const rest = n <= 0 ? 1 : max(0, 1 - 0.4 * E(n, 0.1, 0.36) - 0.35 * E(n, 0.42, 0.68) - 0.25 * E(n, 0.68, 0.8)); body.setDrawRange(0, 3 * Math.round((ware + (full - ware) * rest) / 3)); } // toppings first, the empty plate goes back
    dish.rotation.set((tip + tilt) * k * (style === 'cone' ? 0.3 : 1), (1 - k) * (-y0()), sin(k * PI) * 0.25 * A); dish.visible = style !== 'cone';
    const Dp = dish.position, top = ['noodle', 'soup', 'cold'].includes(style) ? 0.19 : 0.12;
    // ---- left hand under the rim, right hand with the tool
    const L = V3(two ? -0.13 : -0.2, h.y - (two ? 0.05 : 0.015), h.z - (two ? 0.04 : 0.15)); hold(0, L, got);
    const wait = V3(0.2, h.y - 0.01, h.z - 0.14), hand = V3(0, 0, 0), aim = V3(0, 0, 0), IN = V3(0.05, h.y + top, h.z), M0 = MOUTH; tool.visible = bit ? got > 0.05 : got > 0.05; if (bit) bit.visible = false;
    if (['noodle', 'bite', 'rice', 'soup', 'cold'].includes(style)) {
      const drink = style === 'soup' && second, q = ease(sat(lift)), sc = E(t, T.pass[1] - 0.1, T.pass[1] + 0.06) * (1 - E(t, R0 - 0.28, R0 - 0.16)); aim.lerpVectors(IN, M0, drink ? 0 : q); aim.y += sin(q * PI) * 0.03 + (dip > 0 && dip < 0.14 ? -0.03 * sin((dip / 0.14) * PI) : 0); aim.z += sin(q * PI) * 0.07; if (style !== 'noodle' && style !== 'bite') aim.x += 0.01;
      const a = V3(mix(0.62, 0.86, q), mix(0.78, -0.12, q), mix(-0.02, 0.34, q)).normalize(); hand.copy(aim).addScaledVector(a, len); if (drink) hand.copy(V3(0.2, h.y - 0.01, h.z - 0.13)); hold(1, hand, got * (1 - joy * (mood === 'cold' ? 1 : 0.4))); grip(F); tool.position.copy(F); tool.quaternion.setFromUnitVectors(DOWN, D.copy(aim).sub(F).normalize()); tool.scale.setScalar(max(0.001, sc * (drink ? 1 - q : 1))); if (drink) tool.quaternion.setFromUnitVectors(DOWN, D.set(-0.5, -0.8, 0.1).normalize());
      if (joy > 0 && !drink) { tool.position.copy(F); }
      if (!drink && dip > 0.1 && dip < 0.82) { bit.visible = true; bit.position.copy(aim); if (style === 'noodle') { const s = max(0.02, aim.y - (Dp.y + top - 0.02)), slurp = E(dip, 0.48, 0.8); bit.scale.set(1.7, s * (1 - slurp) + 0.02, 1.7); bit.rotation.set(sin(clock * 21) * 0.05 * A, 0, sin(clock * 17) * 0.07 * A); bit.position.y += 0.01; } else { bit.scale.setScalar(max(0.001, E(dip, 0.1, 0.18) * (1 - E(dip, 0.62, 0.76)))); bit.rotation.set(0.1, 0.3, 0); bit.position.y += style === 'bite' ? 0 : 0.012; bit.position.z += 0.015; } }
    } else if (style === 'finger') {
      const pc = E(dip, 0.02, 0.12), q = ease(sat(lift)), sauce = food.hot && stop.food !== 'apom' ? 1 : 0; aim.set(mix(0.17 * sauce, 0, q), mix(h.y + 0.15, M0.y - 0.02, q), mix(h.z + 0.02, M0.z + 0.05, q)); aim.y += sin(q * PI) * 0.02; aim.z += sin(q * PI) * 0.08; hand.copy(aim).add(D.set(0.085, -0.03, -0.01)); hold(1, hand, got * (1 - 0.5 * joy) * (dip > 0 ? 1 : 0.9)); grip(F); tool.visible = false; bit.visible = dip > 0.04 && dip < 0.86; bit.position.copy(F).add(D.set(-0.1, 0.035, 0.035)); bit.scale.setScalar(max(0.001, pc * (1 - 0.35 * E(dip, 0.48, 0.52) - 0.6 * E(dip, 0.66, 0.72) - 0.05 * E(dip, 0.8, 0.85)))); bit.rotation.set(0.3 * q, -0.3, 0.12);
    } else if (style === 'stick') {
      const q = ease(sat(lift)), pull = E(dip, 0.44, 0.8); aim.set(mix(0.12, -0.1 + 0.24 * pull, q), mix(h.y + 0.12, M0.y - 0.01, q), mix(h.z + 0.04, M0.z + 0.055, q)); aim.z += sin(q * PI) * 0.07; const a = V3(mix(0.5, 1, q), mix(0.75, -0.1, q), mix(-0.1, 0.05, q)).normalize(); hand.copy(aim).addScaledVector(a, len + 0.02); hold(1, hand, got * (1 - 0.4 * joy)); grip(F); D.copy(aim).sub(F).normalize(); tool.position.copy(F); tool.quaternion.setFromUnitVectors(DOWN, D); tool.scale.setScalar(max(0.001, E(t, T.pass[1] - 0.1, T.pass[1] + 0.06) * (1 - E(t, R0 - 0.28, R0 - 0.16))));
      chunks.forEach((c, i) => { const eaten = (second ? [2, 3] : [0, 1]).includes(i) ? E(dip, i % 2 ? 0.66 : 0.5, i % 2 ? 0.76 : 0.6) : second || n >= 1 ? 1 : 0; c.visible = tool.visible && (second || i > -1); c.position.copy(F).addScaledVector(D, 0.26 - i * 0.055); c.quaternion.copy(tool.quaternion); c.scale.setScalar(max(0.001, (i < 2 && second ? 0 : 1 - eaten) * tool.scale.x)); if (n >= BITE[1][1]) c.scale.setScalar(0.001); });
    } else if (style === 'cone') {
      const lick = sin(sat((n - 0.06) / 0.6) * PI * 4), q = E(n, 0, 0.1) * (1 - joy * 0.5); aim.set(0.03, mix(0.66, 0.67 + 0.035 * lick, q), mix(0.46, 0.49, q)); hand.copy(aim).add(D.set(0.06, -0.06, -0.05)); const f = E(t, ...T.pass) * (1 - 0); hold(1, hand, got); grip(F); tool.visible = false; const c = k; dish.visible = true; dish.position.lerpVectors(P1, D.copy(F).add(P2.set(-0.05, 0.07, 0.06)), c); dish.position.y += fly; dish.rotation.set(-0.28 * c * f, 0, 0.12 * c); dish.scale.setScalar(size * 0.86);
      bit.visible = true; bit.position.copy(dish.position).add(D.set(0, 0.07, -0.02)); bit.rotation.copy(dish.rotation); bit.scale.setScalar(size * 0.86 * (1 - 0.32 * E(n, 0.1, 0.68))); U.head.rotation.x += (0.1 + 0.1 * lick) * got * (1 - joy); if (n > 0.08 && n < 0.68) { mouth.scale.setScalar(0.45 + 0.3 * max(0, lick)); } hold(0, V3(-0.34, 0.62 + 0.3 * joy, 0.16), got * 0.8); if (ret > 0) bit.scale.multiplyScalar(1 - ret); if (ret > 0) dish.scale.multiplyScalar(max(0.001, 1 - ret));
    } else { // a cup by its ear, a tall glass with a straw
      const glass = style === 'glass', q = ease(sat(lift)); aim.set(mix(-0.02, 0, q), mix(h.y + (glass ? 0.2 : 0.14), glass ? 0.74 : 0.86, q), mix(h.z + 0.08, glass ? 0.47 : 0.49, q)); aim.z += sin(q * PI) * 0.05; hand.copy(aim).add(D.set(glass ? 0.11 : 0.15, -0.02, -0.03)); hold(1, hand, got * (1 - (mood === 'awake' ? 0 : joy))); grip(F); tool.visible = false; bit.visible = kit.visible;
      grip(F); P2.set(glass ? -0.1 : -0.142, 0.02, 0.03).add(F); const c = k; bit.position.lerpVectors(D.copy(P1).add(M0.clone().set(0, 0.13, 0)), P2, c); bit.position.y += fly * c; if (c > 0 && c < 1) bit.position.y = mix(P1.y + 0.13, P2.y, c) + fly; bit.rotation.set((glass ? -0.12 : -0.55) * q, 0, 0); bit.scale.setScalar(size); U.head.rotation.x -= (glass ? 0 : 0.2) * q; if (glass && q > 0.7) mouth.scale.setScalar(0.35);
    }
    if (mood === 'cold' && joy > 0 && style !== 'cone') { hold(1, V3(0.4, 1.14, 0.14), joy); tool.visible = false; } // brain freeze: hand to the head
    if (mood === 'spicy' && joy > 0) hold(1, V3(0.24, 0.94 + sin(clock * 30) * 0.05 * A, 0.4), joy); // fans the mouth
    if (style === 'cone' && joy > 0) { grip(F); dish.position.copy(F).add(D.set(-0.04, 0.09, 0.05)); bit.position.copy(dish.position).add(D.set(0, 0.07, -0.02)); }
    kit.position.y = 0; if (Y) kit.updateMatrix();
    // ---- steam off the dish
    if (steam.length) { const show = min(E(t, T.give[0], T.pass[1]), 1 - E(t, R0 - 0.2, R0 + 0.1)); me.updateMatrixWorld(true); const src = (style === 'cup' ? bit : dish).getWorldPosition(P1); steam.forEach((m, i) => { const u = (clock * 0.75 + i / 4) % 1; m.visible = show > 0.02; m.position.set(src.x + (i % 2 ? 0.2 : -0.2) * (1 + u * 0.5) + sin(clock * 1.8 + i * 2) * 0.05, src.y + 0.16 + u * 0.55, src.z - (i % 2 ? 0.2 : -0.2)); m.quaternion.copy(camera.quaternion); m.scale.setScalar(max(0.001, (0.16 + u * 0.36) * sin(u * PI) * show)); }); }
  }
  const y0 = () => me.rotation.y;
  function server() { // stirs, nods, holds it out, watches them eat, waves
    C.rest(); const nod = seg(t, ...T.nod), give = E(t, T.give[0] - 0.12, T.give[1]) * (1 - E(t, T.pass[0] + 0.05, T.pass[1] + 0.1)), busy = 1 - E(t, T.nod[0] - 0.25, T.nod[0]) * (1 - E(t, T.pass[1] + 0.2, T.pass[1] + 0.6)), bye = E(t, R0 + 0.3, R0 + 0.5) * (1 - E(t, secs + 0.5, secs + 0.8)); C.blink(clock + 1.3, 1);
    const see = E(t, 0.9, 1.4), at = atan2(STALL.x - cook.position.x, STALL.z - cook.position.z); cook.rotation.y = at * 0.75 * see; C.torso.rotation.z = sin(clock * 3.2) * 0.025 * A; C.head.rotation.x = (0.22 * busy * (1 - see * 0.7) + abs(sin(nod * PI * 2)) * 0.38) * (0.6 + 0.4 * A); C.head.rotation.y = -at * 0.1 * see; C.root.position.y = (abs(sin(clock * 5)) * 0.012 + hump(t, T.nod[0], T.nod[1]) * 0.03) * A;
    const s = clock * 7; reach(C, 1, P1.set(0.16 + sin(s) * 0.06, 0.8, 0.36 + cos(s) * 0.05), busy * (1 - give) * (1 - bye)); reach(C, 0, P1.set(-0.18, 0.68, 0.33), busy * (1 - give)); if (give > 0) { C.torso.rotation.x = 0.2 * give; reach(C, 0, P1.set(-0.05, 1.03, 0.42), give); reach(C, 1, P1.set(0.32, 1.03, 0.42), give); }
    if (bye > 0) { C.arms[1].rotation.set(-0.3 * bye, 0, (2.1 + sin(clock * 12) * 0.25 * A) * bye); } handAt(C, 1, F); ladle.position.copy(F); ladle.rotation.set(-0.5, 0, 0.25); ladle.visible = busy > 0.6 && give < 0.1 && bye < 0.1;
  }

  return {
    stop, get t() { return t; }, get fov() { return fov; }, get gone() { return gone; }, get busy() { return !given; },
    tris: () => { let n = 0; const count = (o) => o.traverse((m) => { const g = m.geometry; if (g) n += (g.index ? g.index.count : g.attributes.position.count) / 3; }); count(cook); count(kit); count(face); return Math.round(n); },
    head: (o) => { if (given) return null; o.set(me.position.x, me.position.y + 1.58 * SIZE, me.position.z); return o; }, // where a speech bubble hangs
    hides: (n) => W > 0.5 && t > 0.2 && n.x < 3.4 && n.d > -9 && n.d < 10, // somebody on the road between the camera and the stall
    skip() { if (given || skipAt !== null) return; if (me.visible) { puff?.(me.position.x, 0.9, me.position.z); } skipAt = clock; giveBack(); }, dispose,
    update(dt, { left = 0, from = 32, v = 25, eatT = null, S = stop.S } = {}) {
      if (gone) return true; clock += dt; z = S - stop.S; world.position.z = z;
      if (eatT === null) t = max(t, secs) + dt; else t = max(t, eatT > 0 ? eatT : (-2 * sqrt(max(0, left) * from)) / max(5, v));
      if (skipAt === null) while (last < cues.length && t >= cues[last][0]) on(cues[last++][1]);
      if (halo) halo.position.z = -1.4 * E(t, -1.6, 0); /* the lamp glow steps behind the stall person, or it washes them out */ server(); if (skipAt === null && !given) { person(t - T.eat); if (t >= DONE) giveBack(); }
      // ---- camera: driving view -> beside the car -> the stall -> driving view, one curve without a stop
      fov = camera.fov; const w1 = soft(seg(t, -1.25, 0.1)), w2 = soft(seg(t, calm ? -0.6 : 0.62, calm ? 1.62 : 2.3)), out = skipAt === null ? (calm ? soft(seg(t, R0 + 0.1, R0 + 1)) : soft(seg(t, secs - 0.12, secs + 0.62))) : soft(seg(clock - skipAt, 0, 0.62)); W = (calm ? w2 : w1) * (1 - out);
      if (W > 0.0005) {
        const w3 = soft(seg(t, T.pass[0] - 0.3, T.pass[1] + 0.3)), wS = calm ? 0 : soft(seg(t, T.show[0], T.show[1])) * (1 - soft(seg(t, T.show[2], T.show[3]))), w4 = calm ? 0 : soft(seg(t, R0 - 0.1, R1 + 0.02));
        if (calm) { pos.copy(SEE.pos); eye.copy(SEE.look); } else { pos.lerpVectors(CAR.pos, ASK.pos, w2); eye.lerpVectors(CAR.look, ASK.look, w2); if (w3 > 0) { pos.lerp(SEE.pos, w3); eye.lerp(SEE.look, w3); } const near = seg(t, T.eat, R0 - 0.1); pos.lerp(SEE.look, 0.07 * ease(near)); if (w4 > 0) { pos.lerp(BACK.pos, w4); pos.y += sin(w4 * PI) * 0.5; eye.lerp(BACK.look, w4); }
          const go = me.visible && !given ? max(E(t, 0.62, 0.95) * (1 - E(t, 1.5, 2.3)), hump(t, R0, R1)) : 0; if (go > 0) eye.lerp(P1.set(me.position.x, 0.95, me.position.z), go * 0.6); }
        if (wS > 0) { // close to the dish, drifting slowly round it
          dish.getWorldPosition(P2).applyMatrix4(M2.makeTranslation(0, 0, -z)); if (style === 'cone') bit.getWorldPosition(P2).z -= z; const a = turn - 0.3 + 0.5 * seg(t, T.show[0], T.show[3]), d = tall ? 1.75 : 1.5;
          pos.lerp(P1.set(P2.x + sin(a) * d, P2.y + 0.72, P2.z + cos(a) * d), wS); eye.lerp(P1.set(P2.x, P2.y + (tall ? -0.02 : 0.02), P2.z), wS); }
        const f = calm ? SEE.fov : mix(mix(mix(mix(CAR.fov, ASK.fov, w2), SEE.fov, w3), tall ? 44 : 34, wS), BACK.fov, w4); base.copy(camera.position); q0.copy(camera.quaternion); pos.lerpVectors(base, pos, W); pos.y += sin(W * PI) * (out > 0 ? 0.6 : 0); look4.lookAt(pos, eye, up.set(0, 1, 0)); Q.setFromRotationMatrix(look4); camera.position.copy(pos); camera.quaternion.copy(q0).slerp(Q, W); camera.fov = mix(fov, f, W); camera.updateProjectionMatrix();
      }
      if ((given && W <= 0.0005 && z > 22) || z > 60) { dispose(); return true; } return false;
    },
  };
}
