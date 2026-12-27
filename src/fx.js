import * as THREE from 'three';
import { bend, bendy, Builder, canvasTex, paintMat } from './lib.js';
import { softTex, plane } from './vehicles.js';
import { LX } from './sim.js';
import { place } from './path.js';

const _m = new THREE.Matrix4(), _c = new THREE.Color(), _v = new THREE.Vector3(), _r = {};
// world point -> screen pixels, with the same road curve the shaders use
export function project(camera, x, y, z, w, h, out) {
  place(x, -z, _r); _v.set(_r.x, y, _r.z).applyMatrix4(camera.matrixWorldInverse); const b = Math.max(0, -_v.z - 14); _v.y += bend.value.y * b * b; const depth = -_v.z;
  _v.applyMatrix4(camera.projectionMatrix); out.x = (_v.x * 0.5 + 0.5) * w; out.y = (-_v.y * 0.5 + 0.5) * h; out.ok = depth > 1; return out;
}
export class Smoke {
  constructor(scene, n = 110) {
    this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ life: 0 }));
    this.mesh = new THREE.InstancedMesh(plane, bendy(new THREE.MeshBasicMaterial({ map: softTex, transparent: true, opacity: 0.5, depthWrite: false }), 'face'), n);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; for (let i = 0; i < n; i++) this.mesh.setColorAt(i, _c.set('#fff')); scene.add(this.mesh);
  }
  puff(x, y, z, { color = '#f4ece6', size = 0.5, life = 0.55, vx = 0, vy = 1, vz = 0, spread = 0.3 } = {}) {
    const q = this.p[this.i]; const r = () => (Math.random() - 0.5) * 2 * spread; Object.assign(q, { x: x + r(), y, z: z + r(), vx: vx + r() * 2, vy: vy + r(), vz, size, life, max: life }); this.mesh.setColorAt(this.i, _c.set(color)); this.mesh.instanceColor.needsUpdate = true; this.i = (this.i + 1) % this.n;
  }
  burst(x, y, z, colors, n = 12) { for (let i = 0; i < n; i++) this.puff(x, y, z, { color: colors[i % colors.length], size: 0.22, life: 0.6, vx: (Math.random() - 0.5) * 9, vy: 2 + Math.random() * 5, vz: (Math.random() - 0.5) * 7, spread: 0.2 }); }
  update(dt, wz) { // wz: how fast the ground slides toward the camera
    this.p.forEach((q, i) => { if (q.life > 0) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy *= 1 - dt * 2; q.z += (q.vz + wz) * dt; const k = 1 - q.life / q.max, s = q.life > 0 ? q.size * (0.6 + k * 2.2) * (1 - k * k) : 0; _m.makeScale(s, s, s).setPosition(q.x, q.y, q.z); } else _m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, _m); }); this.mesh.instanceMatrix.needsUpdate = true;
  }
}
// kopi-o mind reading: shows what each driver is really going to do
const glyph = (t, c) => bendy(new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, fog: false, map: canvasTex(128, 128, (g) => { g.fillStyle = c; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = '900 84px Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; if (t.length === 1) g.fillText(t, 64, 70); else { g.save(); g.translate(64, 64); g.rotate({ up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 }[t]); g.beginPath(); g.moveTo(0, -40); g.lineTo(36, 2); g.lineTo(14, 2); g.lineTo(14, 38); g.lineTo(-14, 38); g.lineTo(-14, 2); g.lineTo(-36, 2); g.fill(); g.restore(); } }) }), 'face');
export class Minds {
  constructor(scene) { this.m = { left: glyph('left', '#e8392b'), right: glyph('right', '#e8392b'), up: glyph('up', '#1f8a5b'), down: glyph('down', '#e8392b'), '?': glyph('?', '#d98a12'), '!': glyph('!', '#e8392b') }; this.p = Array.from({ length: 14 }, () => { const x = new THREE.Mesh(plane, this.m.up); x.frustumCulled = false; x.renderOrder = 20; x.visible = false; scene.add(x); return x; }); }
  update(sim, on) {
    let i = 0; if (on) for (const n of sim.npcs) { if (i >= 14 || n.d < 1 || n.d > 80 || n.model === 'moto' && n.role !== 'hog') continue;
      const k = n.role === 'cut' ? (n.acted && n.yaw === 0 ? 'up' : n.t === undefined ? '!' : n.t < n.L ? 'left' : 'right') : n.role === 'maybe' ? '?' : n.role === 'gostan' ? 'down' : n.role === 'hog' ? '!' : 'up';
      const q = this.p[i++]; q.visible = true; q.material = this.m[k]; const s = 1.3 + n.d * 0.018; q.scale.set(s, s, 1); q.position.set(n.x, (n.model === 'bus' ? 4 : n.model === 'lorry' ? 3.4 : 2.7) + s * 0.3, -n.d); }
    for (; i < 14; i++) this.p[i].visible = false;
  }
}
