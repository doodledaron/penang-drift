import * as THREE from 'three';
import { motion } from './motion.js';
import { IN, boarding } from './board.js';
// The hop-in: hello, a little crouch, a trot to the driver's door (right side), then board.js: handle, door, one leg, hips and head, the other leg, door shut, key. The car sinks on its springs, the engine
// catches and the camera swings round to the driving camera. It ends exactly on cam = { pos, look, fov } (arrays or Vector3), so the game can take over without a jump.
// CUES = [seconds, sound]: main.js plays them.
// update(t) takes seconds since the start and returns true when finished. skip() jumps to the end state.
const clamp01 = (t) => Math.max(0, Math.min(1, t)), seg = (t, a, b) => clamp01((t - a) / (b - a)), ease = (t) => t * t * (3 - 2 * t), soft = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const V = (v, d) => (v?.isVector3 ? v.clone() : new THREE.Vector3(...(Array.isArray(v) ? v : d)));
const GO = 0.42, T0 = 1.04, SIT = T0 + IN.sit, SLAM = T0 + IN.slam, KEY = T0 + IN.key; // sets off, hand on the handle, weight in the seat, door shut, key turned
export const CUES = [[T0 + IN.open - 0.03, 'door_open'], [SIT - 0.02, 'seat'], [SLAM - 0.07, 'door'], [KEY, 'engine_start']];
export function createIntro({ scene, camera, car, avatar, cam = {} }) {
  car.position.set(car.position.x, 0, 0); car.rotation.set(0, 0, 0); const dur = 4.4, X = car.position.x, Z = 0, end = { pos: V(cam.pos, [X * 0.7, 6.4, 10.3]), look: V(cam.look, [X * 0.6, 1.6, -12]), fov: cam.fov || 60 };
  const way = boarding(car), U = avatar.userData, step = U.step, n = Math.round(1.85 / step), far = n * step, dir = way.face - 0.12, at = new THREE.Vector3(X + way.at[0], 0, Z + way.at[1]), from = new THREE.Vector3(at.x - Math.sin(dir) * far, 0, at.z - Math.cos(dir) * far); // a whole number of steps, so both feet end up under them and none slides
  const tall = camera.aspect < 0.8, high = way.c.hip[0] - 0.57, A = { pos: new THREE.Vector3(X + (tall ? 4.4 : 4.6), 2.0, Z + (tall ? 7.6 : 6.4)), look: new THREE.Vector3(X + (tall ? 1.6 : 1.4), 0.95, Z + 1.2), fov: tall ? 46 : 36 };
  const B = { pos: new THREE.Vector3(X + (tall ? 4.7 : 4.2), 2.15 + high, Z + (tall ? 2.7 : 2.3)), look: new THREE.Vector3(X + 0.85, 0.85 + high, Z + 0.22), fov: tall ? 47 : 31 };
  const p = new THREE.Vector3(), l = new THREE.Vector3(), beam = car.beam?.visible; let done = false;
  scene.add(avatar); if (car.driver) car.driver.visible = false;
  function finish() {
    if (done) return; done = true; avatar.removeFromParent(); avatar.scale.setScalar(1); avatar.rotation.set(0, 0, 0); U.rest?.(); if (car.driver) car.driver.visible = true; if (car.beam) car.beam.visible = beam;
    car.setDoor?.(0); car.lean?.(0); car.hold?.(0); car.luggage?.(0, 0); car.body.position.y = 0; car.body.rotation.set(0, 0, 0); car.body.scale.set(1, 1, 1); car.lights(0, false, false, 0); car.setHeadlamps?.(0);
    camera.position.copy(end.pos); camera.up.set(0, 1, 0); camera.lookAt(end.look); camera.fov = end.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  return {
    dur, skip: finish, dispose: finish,
    update(t) {
      if (done || t >= dur) { finish(); return true; }
      const w0 = seg(t, GO, T0), go = w0 < 0.2 ? w0 * w0 * 2.7778 : w0 < 0.65 ? 0.1111 + (w0 - 0.2) * 1.1111 : 1 - (1 - w0) * (1 - w0) * 3.1746, calm = motion.calm ? 0.25 : 1; // sets off, trots, slows to a stop
      const out = t < T0; avatar.visible = out; car.driver.visible = !out;
      if (out) {
        if (t < 0.36) U.wave?.(t + 0.2); else {
          U.walk?.((0.5 + go * n) * step, ease(seg(t, GO - 0.02, GO + 0.08)) * (1 - ease(seg(t, T0 - 0.14, T0 - 0.01)))); const crouch = Math.sin(seg(t, 0.34, 0.54) * Math.PI) * calm; U.body.scale.y = 1 - crouch * 0.09; U.torso.rotation.x += crouch * 0.16; U.blink?.(t);
          if (t < 0.58) U.arms[1].rotation.z += 2.3 * (1 - ease(seg(t, 0.36, 0.56)));
        }
        avatar.position.lerpVectors(from, at, go); avatar.scale.setScalar(1); avatar.rotation.set(0, -0.1 + (dir + 0.1) * ease(seg(t, 0.36, 0.6)) + (way.face - dir) * ease(seg(t, T0 - 0.2, T0)), 0);
      }
      // springs: the car takes their weight and settles low, rocks when the door slams, then shivers as the engine catches
      const on = t > KEY + 0.1, sat = t - SIT, slam = t - SLAM, start = t - KEY - 0.1, low = sat > 0 ? (1 - Math.exp(-6 * sat) * Math.cos(14 * sat)) * (1 - ease(seg(t, 3.6, 4.3))) : 0, hit = slam > 0 ? Math.sin(slam * 22) * Math.exp(-slam * 6) : 0, eng = start > 0 ? 0.12 + Math.exp(-start * 3.2) : 0;
      car.body.position.y = (-0.045 * low - 0.012 * hit + Math.sin(t * 61) * 0.007 * eng) * calm; car.body.rotation.z = (-0.03 * low + 0.026 * hit + Math.sin(t * 47) * 0.014 * eng) * calm; car.body.rotation.x = (start > 0 ? Math.sin(start * 13) * Math.exp(-start * 5) * 0.03 : 0) * calm; car.luggage?.(-car.body.rotation.z * 1.2, 0);
      if (!out) { if (t < T0 + IN.end) way.enter(t - T0); else { car.doorTo(0); car.lean((0.05 * hit) * calm); car.hold(0); } car.driver.userData.blink(t, 1); }
      car.lights(on && t < KEY + 0.55 ? 2 : 0, on && t < KEY + 0.7, false, 0.1 + (t > KEY + 0.28 && t < KEY + 0.36 ? 0.2 : 0)); if (car.beam) car.beam.visible = on;
      const m = soft(seg(t, 0.3, 1.45)), w = soft(seg(t, SLAM - 0.12, dur)); p.lerpVectors(A.pos, B.pos, m); l.lerpVectors(A.look, B.look, m); const f = A.fov + (B.fov - A.fov) * m;
      camera.position.lerpVectors(p, end.pos, w); camera.position.y += Math.sin(w * Math.PI) * 0.5; l.lerp(end.look, w); camera.lookAt(l); camera.fov = f + (end.fov - f) * w; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); return false;
    },
  };
}
