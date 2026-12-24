import * as THREE from 'three';
import { motion } from './motion.js';
// The hop-in: hello, a little crouch, a trot to the driver's door (right side), pull it open, duck in, the car sinks on its springs, door shut, engine on, and the camera swings round
// to the driving camera. It ends exactly on cam = { pos, look, fov } (arrays or Vector3), so the game can take over without a jump.
// Sounds: door opens 1.32, sits 2.05, door shuts 2.42, engine catches 2.62.
// update(t) takes seconds since the start and returns true when finished. skip() jumps to the end state.
const clamp01 = (t) => Math.max(0, Math.min(1, t)), seg = (t, a, b) => clamp01((t - a) / (b - a)), ease = (t) => t * t * (3 - 2 * t), soft = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const V = (v, d) => (v?.isVector3 ? v.clone() : new THREE.Vector3(...(Array.isArray(v) ? v : d)));
export function createIntro({ scene, camera, car, avatar, cam = {} }) {
  const dur = 3.7, X = car.position.x, Z = car.position.z, end = { pos: V(cam.pos, [X * 0.7, 6.4, 10.3]), look: V(cam.look, [X * 0.6, 1.6, -12]), fov: cam.fov || 60 };
  const tall = camera.aspect < 0.8, door = new THREE.Vector3(X + 1.5, 0, Z + 0.35), from = new THREE.Vector3(X + 2.5, 0, Z + 2.3), way = Math.atan2(door.x - from.x, door.z - from.z);
  const A = { pos: new THREE.Vector3(X + (tall ? 3.4 : 4.4), 2.1, Z + (tall ? 10.6 : 8.4)), look: new THREE.Vector3(X + (tall ? 1.75 : 1.4), 1.0, Z + 1.4), fov: tall ? 46 : 36 };
  const B = { pos: new THREE.Vector3(X + (tall ? 3.0 : 4.0), 2.6, Z + (tall ? 9.4 : 7.4)), look: new THREE.Vector3(X + 0.7, 0.95, Z), fov: tall ? 44 : 35 };
  const p = new THREE.Vector3(), l = new THREE.Vector3(), far = from.distanceTo(door), beam = car.beam?.visible, U = avatar.userData; let done = false;
  scene.add(avatar); if (car.driver) car.driver.visible = false;
  function finish() {
    if (done) return; done = true; avatar.removeFromParent(); avatar.scale.setScalar(1); avatar.rotation.set(0, 0, 0); U.rest?.(); if (car.driver) car.driver.visible = true; if (car.beam) car.beam.visible = beam;
    car.setDoor?.(0); car.lean?.(0); car.luggage?.(0, 0); car.body.position.y = 0; car.body.rotation.set(0, 0, 0); car.body.scale.set(1, 1, 1); car.lights(0, false, false, 0); car.setHeadlamps?.(0);
    camera.position.copy(end.pos); camera.up.set(0, 1, 0); camera.lookAt(end.look); camera.fov = end.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  return {
    dur, skip: finish, dispose: finish,
    update(t) {
      if (done || t >= dur) { finish(); return true; }
      const w0 = seg(t, 0.52, 1.28), inside = t >= 2.05, go = w0 < 0.2 ? w0 * w0 * 2.7778 : w0 < 0.65 ? 0.1111 + (w0 - 0.2) * 1.1111 : 1 - (1 - w0) * (1 - w0) * 3.1746, calm = motion.calm ? 0.25 : 1; // sets off, trots, slows to a stop
      const face = ease(seg(t, 0.4, 0.62)), turn = ease(seg(t, 1.1, 1.36)), reach = ease(seg(t, 1.12, 1.32)), pull = ease(seg(t, 1.32, 1.66)), get = seg(t, 1.62, 2.05), k = ease(get);
      if (!inside) {
        if (t < 0.4) { U.wave?.(t + 0.2); } else {
          U.walk?.(go * far, ease(seg(t, 0.5, 0.64)) * (1 - ease(seg(t, 1.14, 1.3)))); const crouch = Math.sin(seg(t, 0.38, 0.6) * Math.PI) * calm; U.body.scale.y = 1 - crouch * 0.09; if (U.torso) { U.torso.rotation.x += crouch * 0.16; U.blink?.(t); }
          if (U.arms && t < 0.62) U.arms[1].rotation.z += 2.3 * (1 - ease(seg(t, 0.4, 0.6)));
          if (reach > 0 && U.torso) { const hand = reach * (1 - ease(seg(t, 1.6, 1.8))), up = Math.sin(get * Math.PI); U.arms[0].rotation.x += -1.45 * hand + 0.5 * pull * hand; U.arms[1].rotation.x += -0.5 * hand; U.torso.rotation.x += (0.14 - 0.24 * pull) * hand + 0.62 * up; U.head.rotation.x += 0.45 * up + 0.1 * hand; U.arms[0].rotation.z -= 0.6 * up; U.arms[1].rotation.x -= 1.1 * up; U.legs[0].rotation.x = -1.35 * ease(seg(get, 0, 0.45)); U.legs[1].rotation.x = -1.35 * ease(seg(get, 0.45, 0.95)); U.root.position.y -= 0.1 * up; }
        }
        avatar.position.lerpVectors(from, door, go); avatar.position.x += 0.16 * pull * (1 - k) - 0.95 * k; avatar.position.y = 0.42 * k; avatar.position.z += 0.35 * k; avatar.scale.setScalar(1 - k * 0.3);
        avatar.rotation.set(0, -0.1 + (way + 0.1) * face + (-Math.PI / 2 - way) * turn - (Math.PI / 2) * ease(seg(get, 0.25, 1)), 0);
      }
      avatar.visible = !inside; if (car.driver) car.driver.visible = inside;
      const shut = seg(t, 2.2, 2.42); car.setDoor?.(t < 2.2 ? pull : 1 - shut * shut);
      // springs: the car takes their weight and settles low, rocks when the door slams, then shivers as the engine catches
      const sat = t - 2.0, slam = t - 2.42, start = t - 2.62, low = sat > 0 ? (1 - Math.exp(-6 * sat) * Math.cos(14 * sat)) * (1 - ease(seg(t, 3.0, 3.6))) : 0, hit = slam > 0 ? Math.sin(slam * 22) * Math.exp(-slam * 6) : 0, eng = start > 0 ? 0.12 + Math.exp(-start * 3.2) : 0;
      car.body.position.y = (-0.05 * low - 0.012 * hit + Math.sin(t * 61) * 0.007 * eng) * calm; car.body.rotation.z = (-0.035 * low + 0.03 * hit + Math.sin(t * 47) * 0.016 * eng) * calm; car.body.rotation.x = (start > 0 ? Math.sin(start * 13) * Math.exp(-start * 5) * 0.03 : 0) * calm; car.lean?.((0.06 * low - 0.05 * hit) * calm); car.luggage?.(-car.body.rotation.z * 1.2, 0);
      const on = t > 2.6; car.lights(t > 2.6 && t < 3.05 ? 2 : 0, on && t < 3.2, false, 0.1 + (t > 2.8 && t < 2.88 ? 0.2 : 0)); if (car.beam) car.beam.visible = on; 
      const m = soft(seg(t, 0.6, 1.9)), w = soft(seg(t, 2.25, dur)); p.lerpVectors(A.pos, B.pos, m); l.lerpVectors(A.look, B.look, m); const f = A.fov + (B.fov - A.fov) * m;
      camera.position.lerpVectors(p, end.pos, w); camera.position.y += Math.sin(w * Math.PI) * 0.5; l.lerp(end.look, w); camera.lookAt(l); camera.fov = f + (end.fov - f) * w; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); return false;
    },
  };
}
